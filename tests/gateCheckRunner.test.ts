import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// scripts/gate-check.mjs — exercised by spawning (import would run the CLI and exit).
test('gate-check script reports PASS when gate is clean', () => {
	const out = execFileSync('node', [join(root, 'scripts', 'gate-check.mjs')], { cwd: root, encoding: 'utf8' });
	assert.match(out, /GATE CHECK: PASS/);
});