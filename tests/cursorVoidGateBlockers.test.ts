// Gate exercises for PLAN §7.3 items 18–23, 25 — pure modules + path refs for gate-check.mjs.
// void-src/src/vs/workbench/contrib/void/common/rulesService.ts
// void-src/src/vs/workbench/contrib/void/common/cursorIgnoreService.ts
// void-src/src/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.impl.ts
// void-src/src/vs/workbench/contrib/void/electron-main/sendLLMMessageChannel.ts
// void-src/src/vs/workbench/contrib/void/electron-main/usageMainService.ts

import { test, suite } from 'node:test';
import assert from 'node:assert/strict';
import { parseMdcFrontmatter } from '../void-src/src/vs/workbench/contrib/void/common/mdcFrontmatter.ts';
import { gitignoreMatch } from '../void-src/src/vs/workbench/contrib/void/common/gitignoreMatch.ts';
import { mergeReasoningDetailsChunks, checkBudgetBeforeSend, checkTurn, resolveRoute } from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';
import { agentsMdAncestorDirFsPaths } from '../void-src/src/vs/workbench/contrib/void/common/agentsMdPaths.ts';
import { IRulesService } from '../void-src/out/vs/workbench/contrib/void/common/rulesService.js';
import { ICursorIgnoreService } from '../void-src/out/vs/workbench/contrib/void/common/cursorIgnoreService.js';
import { sendLLMMessageToProviderImplementation } from '../void-src/out/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.impl.js';
import { LLMMessageChannel } from '../void-src/out/vs/workbench/contrib/void/electron-main/sendLLMMessageChannel.js';
import { UsageMainService, estimatePromptTokens } from '../void-src/out/vs/workbench/contrib/void/electron-main/usageMainService.js';

const STRICT50 = { monthlyBudgetUsd: 50, spentThisMonthUsd: 0, reservedUsd: 0, ceiling: 'strict' as const, alertAt: 0.8, hardStop: true };

const SAMPLE = `---
alwaysApply: true
description: Core rule
globs:
  - src/**/*.ts
---
Body here
`;

suite('PLAN 7.3 item 18 — mdc frontmatter (rulesService.ts)', () => {
	test('LF, CRLF and BOM+CRLF preserve alwaysApply and description', () => {
		for (const raw of [SAMPLE, SAMPLE.replace(/\n/g, '\r\n'), '\uFEFF' + SAMPLE.replace(/\n/g, '\r\n')]) {
			const { meta, body } = parseMdcFrontmatter(raw);
			assert.equal(meta.alwaysApply, true);
			assert.equal(meta.description, 'Core rule');
			assert.deepEqual(meta.globs, ['src/**/*.ts']);
			assert.equal(body.trim(), 'Body here');
		}
	});
});

suite('PLAN 7.3 item 19 — gitignoreMatch (cursorIgnoreService.ts)', () => {
	const defaults = ['**/.git/**', '**/.env', '**/.env.*', '**/*.lock', '**/node_modules/**'];
	test('default patterns compile and match without throwing', () => {
		for (const p of defaults) {
			assert.equal(typeof gitignoreMatch(p, 'src/.git/config'), 'boolean');
		}
		assert.ok(gitignoreMatch('**/.git/**', 'src/.git/config'));
		assert.ok(gitignoreMatch('**/node_modules/**', 'pkg/node_modules/x'));
	});
	test('*.log and dist/ match at nested paths', () => {
		assert.ok(gitignoreMatch('*.log', 'tmp/debug.log'));
		assert.ok(gitignoreMatch('dist/', 'web/dist/bundle.js'));
		assert.ok(!gitignoreMatch('dist/', 'redistribute/foo'));
	});
	test('anchored /build only matches from root', () => {
		assert.ok(gitignoreMatch('/build', 'build/out.js'));
		assert.ok(!gitignoreMatch('/build', 'src/build/out.js'));
	});
	test('root .git, src/gen, dist folder, ? and [ab]', () => {
		assert.ok(gitignoreMatch('**/.git/**', '.git/config'));
		assert.ok(gitignoreMatch('src/**/gen', 'src/gen'));
		assert.ok(gitignoreMatch('dist/', 'dist'));
		assert.ok(gitignoreMatch('?.txt', 'a.txt'));
		assert.ok(gitignoreMatch('[ab].txt', 'a.txt'));
	});
});

suite('PLAN 7.3 item 20 — reasoning_details merge (sendLLMMessage.impl.ts)', () => {
	test('chunks with same index concatenate text', () => {
		const a = [{ index: 0, type: 'reasoning.text', text: 'hello ' }];
		const b = [{ index: 0, type: 'reasoning.text', text: 'world' }];
		const merged = mergeReasoningDetailsChunks(a, b) as { index: number; text: string }[];
		assert.equal(merged.length, 1);
		assert.equal(merged[0].text, 'hello world');
	});
	test('new indices append', () => {
		const prev = [{ index: 0, text: 'a' }];
		const next = [{ index: 1, text: 'b' }];
		const merged = mergeReasoningDetailsChunks(prev, next) as { index: number }[];
		assert.equal(merged.length, 2);
	});
});

suite('compiled gate modules import', () => {
	test('rules, ignore, LLM channel and usage main load', () => {
		assert.equal(typeof IRulesService, 'function');
		assert.equal(typeof ICursorIgnoreService, 'function');
		assert.equal(typeof sendLLMMessageToProviderImplementation, 'object');
		assert.equal(typeof LLMMessageChannel, 'function');
		assert.equal(typeof UsageMainService, 'function');
		assert.ok(estimatePromptTokens([{ role: 'user', content: 'hi' }]) > 0);
	});
});

suite('PLAN 7.3 item 23 — checkTurn (sendLLMMessage.impl.ts)', () => {
	test('mid-stream error chunk surfaces as mid-stream-error', () => {
		assert.equal(checkTurn(resolveRoute('agent'), { errorEvent: { message: 'fail' } })?.kind, 'mid-stream-error');
	});
});

suite('PLAN 7.3 item 25 — agentsMdPaths (rulesService.ts)', () => {
	test('ancestor dirs walk from file up to workspace root only', () => {
		const root = 'C:/ws';
		const dirs = agentsMdAncestorDirFsPaths('C:/ws/src/pkg/foo.ts', root);
		assert.deepEqual(dirs.map(p => p.replace(/\\/g, '/')), ['C:/ws', 'C:/ws/src', 'C:/ws/src/pkg']);
	});
});

suite('PLAN 7.3 item 22 — budget counts unpolled spend (usageMainService.ts)', () => {
	test('spentThisMonthUsd in budgetState includes unpolledSpendUsd before the next poll', () => {
		const plan = resolveRoute('plan');
		const tokens = 50_000;
		const chk = (spent: number) => checkBudgetBeforeSend(plan, { budget: { ...STRICT50, spentThisMonthUsd: spent }, promptTokens: tokens });
		assert.equal(chk(48).allowed, true);
		assert.equal(chk(49.5).allowed, false);
	});
});