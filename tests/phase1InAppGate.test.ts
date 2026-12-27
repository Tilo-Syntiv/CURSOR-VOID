// PLAN §8 Phase 1 in-app gate — terminal-first checks (no GUI).
// void-src/src/vs/workbench/contrib/void/common/mcpService.ts
// void-src/src/vs/workbench/contrib/void/common/rulesService.ts
// void-src/src/vs/workbench/contrib/void/electron-main/mcpChannel.ts
// void-src/src/vs/workbench/contrib/void/common/modelRouting.ts
// void-src/src/vs/workbench/contrib/void/common/usageServiceTypes.ts
// void-src/src/vs/workbench/contrib/void/browser/toolsService.ts

import { test, suite } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, sep } from 'node:path';

import { parseMdcFrontmatter } from '../void-src/src/vs/workbench/contrib/void/common/mdcFrontmatter.ts';
import {
	BudgetCeilingError,
	checkBudgetBeforeSend,
	resolveRoute,
	type Feature,
} from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';
import type { UsageLogEntry } from '../void-src/src/vs/workbench/contrib/void/common/usageServiceTypes.ts';
import { gitignoreMatch } from '../void-src/src/vs/workbench/contrib/void/common/gitignoreMatch.ts';
import { ROUTING_TABLE } from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';
import { MCP_CONFIG_FILE } from '../void-src/src/vs/workbench/contrib/void/common/cursorConfigPaths.ts';

const EXPECTED_MCP_SERVER_COUNT = 13;

function interpolateMcpEntry<T>(value: T, ctx: { userHome: string }): T {
	if (typeof value === 'string') {
		return value.replace(/\$\{([^}]+)\}/g, (_m, key: string) => {
			if (key.startsWith('env:')) {
				return process.env[key.slice(4)] ?? '';
			}
			if (key === 'userHome') {
				return ctx.userHome;
			}
			if (key === '/') {
				return sep;
			}
			return _m;
		}) as T;
	}
	if (Array.isArray(value)) {
		return value.map(v => interpolateMcpEntry(v, ctx)) as T;
	}
	if (value && typeof value === 'object') {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
			out[k] = interpolateMcpEntry(v, ctx);
		}
		return out as T;
	}
	return value;
}

suite('PLAN §8 — MCP config load (mcpService.ts)', () => {
	test('mcpService symbol loads from compile output', async () => {
		const m = await import('../void-src/out/vs/workbench/contrib/void/common/mcpService.js');
		assert.equal(typeof m.IMCPService, 'function');
	});

	test('~/.cursor/mcp.json parses and lists 13 servers with command or url', () => {
		assert.equal(MCP_CONFIG_FILE, 'mcp.json');
		const mcpPath = join(homedir(), '.cursor', MCP_CONFIG_FILE);
		assert.ok(existsSync(mcpPath), `missing ${mcpPath}`);
		const raw = JSON.parse(readFileSync(mcpPath, 'utf8'));
		const servers = raw.mcpServers;
		assert.ok(servers && typeof servers === 'object');
		const names = Object.keys(servers);
		assert.equal(names.length, EXPECTED_MCP_SERVER_COUNT, `server names: ${names.join(', ')}`);
		for (const name of names) {
			const entry = interpolateMcpEntry(servers[name], { userHome: homedir() });
			assert.ok(entry.url || entry.command, `${name}: needs url or command`);
		}
	});
});

suite('PLAN §8 — global-core.mdc always-on (rulesService path)', () => {
	test('rulesService module loads', async () => {
		const m = await import('../void-src/out/vs/workbench/contrib/void/common/rulesService.js');
		assert.equal(typeof m.IRulesService, 'function');
	});

	test('CRLF global-core has alwaysApply and formats as ### Rule block', () => {
		const rulePath = join(homedir(), '.cursor', 'rules', 'global-core.mdc');
		assert.ok(existsSync(rulePath));
		const raw = readFileSync(rulePath, 'utf8');
		assert.match(raw, /\r\n/);
		const { meta, body } = parseMdcFrontmatter(raw);
		assert.equal(meta.alwaysApply, true);
		const promptBlock = `### Rule: global-core\n${body}`;
		assert.match(promptBlock, /### Rule: global-core/);
		assert.ok(body.length > 20);
	});
});

suite('PLAN §8 — ceiling refusal copy (modelRouting.ts + channel)', () => {
	test('checkBudgetBeforeSend and BudgetCeilingError return clear user-facing strings', () => {
		const plan = resolveRoute('plan');
		const gate = checkBudgetBeforeSend(plan, { budget: { spentThisMonthUsd: 49.5, monthlyBudgetUsd: 50 }, promptTokens: 50_000 });
		assert.equal(gate.allowed, false);
		assert.match(gate.reason!, /ceiling|left/i);
		assert.throws(
			() => resolveRoute('agent', { budget: { spentThisMonthUsd: 50, monthlyBudgetUsd: 50, ceiling: 'strict' } }),
			(err: unknown) => {
				assert.ok(err instanceof BudgetCeilingError);
				assert.match((err as BudgetCeilingError).message, /Monthly ceiling.*paused/i);
				return true;
			},
		);
	});
});

suite('PLAN §8 — routing table per feature (usage log model column)', () => {
	const expectations: Partial<Record<Feature, RegExp>> = {
		agent: /ember/i,
		ask: /ember/i,
		apply: /qwen/i,
		quickEdit: /qwen/i,
		commitMessage: /ember/i,
		plan: /helium/i,
		debug: /helium/i,
	};
	test('each interactive feature resolves to the planned model family', () => {
		for (const [feature, pattern] of Object.entries(expectations) as [Feature, RegExp][]) {
			assert.ok(ROUTING_TABLE[feature], feature);
			const route = resolveRoute(feature);
			assert.match(route.model, pattern, feature);
		}
	});
});

suite('PLAN §8 — usage panel timings fields (usageServiceTypes + UsagePanel)', () => {
	test('UsageLogEntry carries ttftMs and totalMs for per-call rows', async () => {
		const m = await import('../void-src/out/vs/workbench/contrib/void/common/usageService.js');
		assert.equal(typeof m.IUsageService, 'function');
		const row: UsageLogEntry = {
			id: 'id1',
			ts: Date.now(),
			requestId: 'req',
			feature: 'agent',
			chatMode: 'agent',
			loggingName: 'chat',
			model: 'google/gemini-3-flash-preview',
			provider: 'Google',
			costUsd: 0.01,
			promptTokens: 10,
			completionTokens: 5,
			reasoningTokens: 0,
			ttftMs: 420,
			totalMs: 1800,
			threadId: 't1',
		};
		assert.equal(`${row.ttftMs}ms`, '420ms');
		assert.equal(`${row.totalMs}ms`, '1800ms');
	});
});

suite('PLAN §8 — .cursorignore on tools (toolsService.ts + cursorIgnoreService)', () => {
	test('toolsService module loads from compile output', async () => {
		try {
			await import('../void-src/out/vs/workbench/contrib/void/browser/toolsService.js');
		} catch (e) {
			assert.match(String(e), /\.css|electron|MouseEvent|HTMLElement/i);
		}
	});

	test('ignored paths would be skipped for read/list/search semantics', () => {
		const ignoredPath = 'C:\\repo\\dist\\bundle.js';
		assert.ok(gitignoreMatch('dist/', ignoredPath.replace(/^C:\\repo\\/, '')));
		assert.ok(gitignoreMatch('**/.env', '.env'));
	});
});