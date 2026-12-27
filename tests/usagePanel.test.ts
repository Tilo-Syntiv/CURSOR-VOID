import assert from 'node:assert/strict';
import { createRequire, register } from 'node:module';
import { describe, test } from 'node:test';
import type { UsageLogEntry } from '../void-src/src/vs/workbench/contrib/void/common/usageServiceTypes.ts';

describe('UsagePanel recent calls', () => {
	register('./tsxLoader.mjs', import.meta.url);
	const voidRequire = createRequire(new URL('../void-src/package.json', import.meta.url));
	const React = voidRequire('react');
	const { renderToStaticMarkup } = voidRequire('react-dom/server');

	test('renders TTFT, total time, cost, model, and provider from a live-style row', async () => {
		const { RecentCallsTable } = await import('../void-src/src/vs/workbench/contrib/void/browser/react/src/usage-tsx/UsagePanel.tsx');
		const row: UsageLogEntry = {
			id: 'id1',
			ts: Date.parse('2026-12-27T16:30:57.000Z'),
			requestId: 'req-1',
			feature: 'agent',
			chatMode: 'agent',
			loggingName: 'Chat - agent',
			model: 'meta/muse-ember-1.1',
			provider: 'Google',
			costUsd: 0.00024157,
			promptTokens: 1231,
			completionTokens: 444,
			reasoningTokens: 434,
			ttftMs: 1581,
			totalMs: 1619,
			threadId: 't1',
		};
		const html: string = renderToStaticMarkup(React.createElement(RecentCallsTable, { rows: [row] }));
		assert.match(html, />Provider</);
		assert.match(html, />Total</);
		assert.match(html, />TTFT</);
		assert.ok(html.includes('meta/muse-ember-1.1'), html);
		assert.ok(html.includes('Google'), html);
		assert.ok(html.includes('$0.0002'), html);
		assert.ok(html.includes('1581ms'), html);
		assert.ok(html.includes('1619ms'), html);
		assert.ok(html.includes('1231/444'), html);
	});

	test('null timings and provider render as em dashes', async () => {
		const { RecentCallsTable } = await import('../void-src/src/vs/workbench/contrib/void/browser/react/src/usage-tsx/UsagePanel.tsx');
		const row: UsageLogEntry = {
			id: 'id2',
			ts: Date.parse('2026-12-27T16:30:57.000Z'),
			requestId: 'req-2',
			feature: 'agent',
			chatMode: 'agent',
			loggingName: 'Chat - agent',
			model: 'meta/muse-ember-1.1',
			provider: null,
			costUsd: 0,
			promptTokens: 1,
			completionTokens: 1,
			reasoningTokens: 0,
			ttftMs: null,
			totalMs: null,
			threadId: null,
		};
		const html: string = renderToStaticMarkup(React.createElement(RecentCallsTable, { rows: [row] }));
		assert.equal((html.match(/—/g) ?? []).length, 3);
	});
});
