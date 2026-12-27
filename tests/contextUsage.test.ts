import assert from 'node:assert/strict';
import { createRequire, register } from 'node:module';
import { describe, test } from 'node:test';
import {
	buildContextUsageSnapshot,
	charsToTokens,
	formatTokenCount,
	CONTEXT_USAGE_CATEGORIES,
} from '../void-src/src/vs/workbench/contrib/void/common/contextUsage.ts';

describe('contextUsage', () => {
	test('charsToTokens uses 4 chars per token', () => {
		assert.equal(charsToTokens(0), 0);
		assert.equal(charsToTokens(4), 1);
		assert.equal(charsToTokens(5), 2);
	});

	test('formatTokenCount matches Cursor-style abbreviations', () => {
		assert.equal(formatTokenCount(686), '686');
		assert.equal(formatTokenCount(4600), '4.6K');
		assert.equal(formatTokenCount(112_000), '112K');
		assert.equal(formatTokenCount(132_200), '132.2K');
	});

	test('buildContextUsageSnapshot sums categories and percent', () => {
		const snap = buildContextUsageSnapshot(200_000, {
			systemPrompt: 686 * 4,
			conversation: 112_000 * 4,
		});
		assert.equal(snap.parts.systemPrompt, 686);
		assert.equal(snap.parts.conversation, 112_000);
		assert.equal(snap.usedTokens, 686 + 112_000);
		assert.equal(snap.contextWindowTokens, 200_000);
		assert.equal(snap.percentFull, Math.round(((686 + 112_000) / 200_000) * 100));
		assert.equal(CONTEXT_USAGE_CATEGORIES.length, 7);
	});
});

describe('ContextUsageMeter', () => {
	register('./tsxLoader.mjs', import.meta.url);
	const voidRequire = createRequire(new URL('../void-src/package.json', import.meta.url));
	const React = voidRequire('react');
	const { renderToStaticMarkup } = voidRequire('react-dom/server');

	test('renders summary and segmented bar from a CRLF conversation snapshot', async () => {
		const { ContextUsageMeter } = await import('../void-src/src/vs/workbench/contrib/void/browser/react/src/sidebar-tsx/ContextUsageMeter.tsx');
		const conversation = 'Read C:\\Users\\lazar\\repo\\src\\index.ts\r\n'.repeat(2000);
		const snap = buildContextUsageSnapshot(200_000, { systemPrompt: '\uFEFFYou are an agent.\r\n'.length * 100, conversation: conversation.length });
		const html: string = renderToStaticMarkup(React.createElement(ContextUsageMeter, { snapshot: snap }));
		assert.match(html, /aria-label="Context usage"/);
		assert.match(html, /aria-expanded="false"/);
		assert.ok(html.includes(`~${formatTokenCount(snap.usedTokens)} / 200K · ${snap.percentFull}%`), html);
		const segments = html.match(/<div style="width:[^"]+background-color:[^"]+"/g) ?? [];
		assert.equal(segments.length, 2);
	});

	test('expanded breakdown renders in flow (not absolutely positioned) with a legend row per non-empty category', async () => {
		const { ContextUsageMeter } = await import('../void-src/src/vs/workbench/contrib/void/browser/react/src/sidebar-tsx/ContextUsageMeter.tsx');
		const snap = buildContextUsageSnapshot(33_000, { systemPrompt: 686 * 4, conversation: 12_000 * 4 });
		const html: string = renderToStaticMarkup(React.createElement(ContextUsageMeter, { snapshot: snap, defaultOpen: true }));
		assert.match(html, /aria-expanded="true"/);
		assert.match(html, /% Full/);
		assert.doesNotMatch(html, /absolute|bottom-full|min-w-\[/);
		const legendSwatches = html.match(/<span class="w-2\.5 h-2\.5 rounded-sm shrink-0"/g) ?? [];
		assert.equal(legendSwatches.length, 2);
	});

	test('loading shows ellipsis; no snapshot and not loading renders nothing', async () => {
		const { ContextUsageMeter } = await import('../void-src/src/vs/workbench/contrib/void/browser/react/src/sidebar-tsx/ContextUsageMeter.tsx');
		const loading: string = renderToStaticMarkup(React.createElement(ContextUsageMeter, { snapshot: null, loading: true }));
		assert.match(loading, /Context Usage/);
		assert.match(loading, />…</);
		assert.equal(renderToStaticMarkup(React.createElement(ContextUsageMeter, { snapshot: null })), '');
	});
});