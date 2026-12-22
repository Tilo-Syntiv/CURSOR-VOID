#!/usr/bin/env node
// Cursor-Void step gate: every source file changed since the last passed gate must be exercised.
//
// Usage (from the CURSOR-VOID folder, Node 18+):
//   node scripts/gate-check.mjs                 report; exit 1 if anything is uncovered, failing or blocking
//   node scripts/gate-check.mjs --update-ledger after two clean passes: record the current commits as the new gate
//
// A changed file counts as covered when either
//   (a) a test in tests/*.test.ts imports it (static or dynamic import; a JSON file may be read by path), or
//   (b) docs/gate-checks.md has a row for it whose Result starts with "pass" and whose Date is on or after
//       the file's last change. A row whose Result starts with "fail" fails the gate. A row whose only
//       evidence is a compile doesn't count: compiling proves types, not behaviour.
// Open Section 7.3 defects in docs/PLAN.md marked "blocks the gate" also fail it.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const LEDGER = join(ROOT, 'docs', 'gate-ledger.json');
const CHECKS = join(ROOT, 'docs', 'gate-checks.md');
const PLAN = join(ROOT, 'docs', 'PLAN.md');
const TESTS = join(ROOT, 'tests');

// What counts as source code that a gate must exercise.
const SCOPES = [
	{ repo: 'void-src', prefix: 'void-src/', include: ['src/vs/workbench/contrib/void/', 'src/vs/code/electron-main/', 'product.json'], exts: ['.ts', '.tsx', '.js', '.mjs', '.json'] },
	{ repo: '.', prefix: '', include: ['tests/liveSmoke.ts', 'scripts/gate-check.mjs'], exts: ['.ts', '.mjs'] },
];

// Local date, to match git's %cs (committer's local date) and the dates people write in gate-checks.md.
const today = (() => { const d = new Date(); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();

function git(repo, args) {
	try {
		return execFileSync('git', ['-C', join(ROOT, repo), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
	} catch {
		return '';
	}
}
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);

function changedFiles(scope, base) {
	const set = new Set();
	if (base) {
		lines(git(scope.repo, ['diff', '--name-only', `${base}`, 'HEAD'])).forEach(f => set.add(f));
	} else {
		lines(git(scope.repo, ['ls-files'])).forEach(f => set.add(f));
	}
	lines(git(scope.repo, ['diff', '--name-only', 'HEAD'])).forEach(f => set.add(f)); // staged + unstaged
	lines(git(scope.repo, ['ls-files', '--others', '--exclude-standard'])).forEach(f => set.add(f));
	return [...set]
		.filter(f => scope.include.some(p => f === p || f.startsWith(p)))
		.filter(f => scope.exts.some(e => f.endsWith(e)))
		.filter(f => existsSync(join(ROOT, scope.repo, f))) // deleted files need no check
		.map(f => ({ path: scope.prefix + f, repo: scope.repo, rel: f }));
}

function lastChangeDate(file) {
	const dirty = git(file.repo, ['status', '--porcelain', '--', file.rel]);
	if (dirty) {
		return today;
	}
	return git(file.repo, ['log', '-1', '--format=%cs', '--', file.rel]) || today;
}

function testReferences() {
	if (!existsSync(TESTS)) {
		return [];
	}
	return readdirSync(TESTS).filter(f => f.endsWith('.test.ts') || f.endsWith('.test.mjs')).map(f => ({ name: f, text: readFileSync(join(TESTS, f), 'utf8') }));
}

function coveredByTest(file, tests) {
	const base = file.path.split('/').pop().replace(/\.(tsx?|mjs|js|json)$/, '');
	const tail = file.path.replace(/\.(tsx?|mjs|js|json)$/, '');
	// Mentioning a file's name in a comment or string is not a test of it: the test must import it.
	// JSON (product.json) has no code to import, so reading it by path counts.
	const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const imp = new RegExp(`(?:from\\s+|import\\s*\\(\\s*)['"\`][^'"\`]*/${esc}(?:\\.(?:ts|tsx|js|mjs))?['"\`]`);
	return tests.find(t => imp.test(t.text) || (file.path.endsWith('.json') && t.text.includes(tail.split('/').pop() + '.json')));
}

function manualChecks() {
	if (!existsSync(CHECKS)) {
		return new Map();
	}
	const rows = new Map();
	for (const line of readFileSync(CHECKS, 'utf8').split(/\r?\n/)) {
		const m = line.match(/^\|\s*`?([^|`]+?)`?\s*\|([^|]*)\|\s*([^|]*?)\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|/);
		if (!m || m[1] === 'File') {
			continue;
		}
		const path = m[1].trim().replace(/\\/g, '/');
		const row = { how: m[2].trim(), result: m[3].trim(), date: m[4] };
		const prev = rows.get(path);
		if (!prev || row.date >= prev.date) {
			rows.set(path, row); // newest row for a file wins
		}
	}
	return rows;
}

function planBlockers() {
	if (!existsSync(PLAN)) {
		return [];
	}
	const plan = readFileSync(PLAN, 'utf8');
	const start = plan.indexOf('### 7.3');
	const end = plan.indexOf('### 7.4', start);
	if (start < 0) {
		return [];
	}
	return plan.slice(start, end < 0 ? undefined : end).split(/\r?\n/)
		.filter(l => /^\|\s*\d+\s*\|/.test(l) && /blocks the gate/i.test(l))
		.filter(l => !/\|\s*Fixed[^|]*\|\s*$/i.test(l))
		.map(l => `item ${l.match(/^\|\s*(\d+)/)[1]}: ${l.split('|')[2].trim()}`);
}

// ---------- run ----------

const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : { root: null, voidSrc: null };
const bases = { '.': ledger.root, 'void-src': ledger.voidSrc };
const tests = testReferences();
const checks = manualChecks();

const files = SCOPES.flatMap(s => changedFiles(s, bases[s.repo]));
const uncovered = [], failing = [], stale = [], covered = [];
for (const f of files) {
	const t = coveredByTest(f, tests);
	if (t) {
		covered.push(`${f.path}  (test: ${t.name})`);
		continue;
	}
	const row = checks.get(f.path);
	const changed = lastChangeDate(f);
	if (!row) {
		uncovered.push(f.path);
	} else if (/^fail/i.test(row.result)) {
		failing.push(`${f.path}  (${row.date}: ${row.result})`);
	} else if (!/^pass/i.test(row.result)) {
		uncovered.push(`${f.path}  (result "${row.result}" is neither pass nor fail)`);
	} else if (/compil/i.test(row.how) && !/\b(test|tests|exercised|ran|run the app|in the running app|clicked|opened|launched)\b/i.test(row.how)) {
		// A compile proves the code type-checks, not that it does what it should. Run it and say how.
		uncovered.push(`${f.path}  (check row only cites a compile: run the code and record what was done)`);
	} else if (row.date < changed) {
		stale.push(`${f.path}  (checked ${row.date}, changed ${changed})`);
	} else {
		covered.push(`${f.path}  (${row.date}: ${row.how})`);
	}
}
const blockers = planBlockers();

const section = (title, list) => { if (list.length) { console.log(`\n${title} (${list.length})`); list.forEach(x => console.log(`  - ${x}`)); } };
console.log(`Gate check against ledger: root ${ledger.root ?? '(all tracked files)'}, void-src ${ledger.voidSrc ?? '(all tracked files)'}`);
console.log(`${files.length} changed source files; ${covered.length} covered.`);
section('NOT EXERCISED: add a test, or run it and record a row in docs/gate-checks.md', uncovered);
section('CHECK IS OLDER THAN THE CHANGE: run it again', stale);
section('FAILING CHECKS', failing);
section('OPEN GATE BLOCKERS in docs/PLAN.md Section 7.3', blockers);
if (process.argv.includes('--verbose')) {
	section('Covered', covered);
}

const ok = !uncovered.length && !stale.length && !failing.length && !blockers.length;
if (process.argv.includes('--update-ledger')) {
	if (!ok) {
		console.log('\nLedger NOT updated: the gate is not clean.');
		process.exit(1);
	}
	const next = { root: git('.', ['rev-parse', '--short', 'HEAD']), voidSrc: git('void-src', ['rev-parse', '--short', 'HEAD']), passed: today, note: ledger.note ?? '' };
	writeFileSync(LEDGER, JSON.stringify(next, null, '\t') + '\n');
	console.log(`\nLedger updated: root ${next.root}, void-src ${next.voidSrc}. Commit docs/gate-ledger.json with the closeout.`);
}
console.log(ok ? '\nGATE CHECK: PASS' : '\nGATE CHECK: FAIL');
process.exit(ok ? 0 : 1);
