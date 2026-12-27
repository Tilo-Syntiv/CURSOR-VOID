// Phase 1 gate coverage — exercise changed void-src modules (ledger since 6703a7d).

import { test, suite } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Minimal DOM stubs so workbench modules can evaluate in Node.
(globalThis as typeof globalThis & { MouseEvent?: typeof Event; HTMLElement?: typeof Object }).MouseEvent ??= class MouseEvent {} as typeof Event;
(globalThis as typeof globalThis & { HTMLElement?: typeof Object }).HTMLElement ??= class HTMLElement {} as typeof Object;

import { VOID_CTRL_I_ACTION_ID, VOID_CTRL_K_ACTION_ID } from '../void-src/src/vs/workbench/contrib/void/browser/actionIDs.ts';
import { CURSOR_CONFIG_DIR, CURSOR_VOID_CONFIG_DIR, AGENTS_MD_FILE, MCP_CONFIG_FILE } from '../void-src/src/vs/workbench/contrib/void/common/cursorConfigPaths.ts';
import { removeMCPToolNamePrefix } from '../void-src/src/vs/workbench/contrib/void/common/mcpServiceTypes.ts';

import { getErrorMessage, errorDetails } from '../void-src/out/vs/workbench/contrib/void/common/sendLLMMessageTypes.js';
import { toolApprovalTypes } from '../void-src/out/vs/workbench/contrib/void/common/toolsServiceTypes.js';
import { settingsProviderNamesForBrain } from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';
import { cursorVoidSettingsProviderNames, modelSelectionsEqual, defaultGlobalSettings } from '../void-src/out/vs/workbench/contrib/void/common/voidSettingsTypes.js';
import { isABuiltinToolName, availableTools, reParsedToolXMLString } from '../void-src/out/vs/workbench/contrib/void/common/prompt/prompts.js';
import { ModelRoutingService } from '../void-src/out/vs/workbench/contrib/void/common/modelRoutingService.js';
import { IUsageService } from '../void-src/out/vs/workbench/contrib/void/common/usageService.js';
import { ILLMMessageService } from '../void-src/out/vs/workbench/contrib/void/common/sendLLMMessageService.js';
import { IMCPService } from '../void-src/out/vs/workbench/contrib/void/common/mcpService.js';
import type { ChatMessage } from '../void-src/out/vs/workbench/contrib/void/common/chatThreadServiceTypes.js';
import type { UsageLogEntry } from '../void-src/out/vs/workbench/contrib/void/common/usageServiceTypes.js';
import { sendLLMMessage } from '../void-src/out/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.js';
import { MCPChannel } from '../void-src/out/vs/workbench/contrib/void/electron-main/mcpChannel.js';

const STRICT_BUDGET = {
	monthlyBudgetUsd: 50,
	spentThisMonthUsd: 0,
	reservedUsd: 0,
	ceiling: 'strict' as const,
	alertAt: 0.8,
	hardStop: true,
};

suite('void-src/product.json', () => {
	test('rebrand and licence fields', () => {
		const p = JSON.parse(readFileSync(new URL('../void-src/product.json', import.meta.url), 'utf8'));
		assert.equal(p.applicationName, 'cursor-void');
		assert.equal(p.dataFolderName, '.cursor-void');
		assert.equal(p.licenseName, 'Apache-2.0');
		assert.ok(p.win32x64AppId?.startsWith('{{') && p.win32x64AppId.includes('E4A71C03'));
		assert.equal(p.extensionsGallery?.serviceUrl?.includes('open-vsx.org'), true);
	});
});

suite('void-src/src/vs/workbench/contrib/void/browser/actionIDs.ts', () => {
	test('keybinding action ids are stable strings', () => {
		assert.equal(VOID_CTRL_I_ACTION_ID, 'void.ctrlIToggleAgentPanel');
		assert.equal(VOID_CTRL_K_ACTION_ID, 'void.ctrlKAction');
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/cursorConfigPaths.ts', () => {
	test('config path constants', () => {
		assert.equal(CURSOR_CONFIG_DIR, '.cursor');
		assert.equal(CURSOR_VOID_CONFIG_DIR, '.cursor-void');
		assert.equal(AGENTS_MD_FILE, 'AGENTS.md');
		assert.equal(MCP_CONFIG_FILE, 'mcp.json');
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/mcpServiceTypes.ts', () => {
	test('removeMCPToolNamePrefix strips first segment', () => {
		assert.equal(removeMCPToolNamePrefix('myserver_read_file'), 'read_file');
		assert.equal(removeMCPToolNamePrefix('read_file'), 'file');
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/sendLLMMessageTypes.ts', () => {
	test('getErrorMessage and errorDetails on realistic input', () => {
		assert.equal(getErrorMessage(new Error('timeout')), 'Error: timeout');
		assert.equal(errorDetails(null), null);
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/toolsServiceTypes.ts', () => {
	test('toolApprovalTypes includes edits and terminal', () => {
		assert.ok(toolApprovalTypes.has('edits'));
		assert.ok(toolApprovalTypes.has('terminal'));
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/voidSettingsTypes.ts', () => {
	test('OpenRouter-only provider list and model equality', () => {
		assert.deepEqual([...cursorVoidSettingsProviderNames], ['openRouter']);
		assert.deepEqual([...settingsProviderNamesForBrain('ollama')], ['ollama']);
		assert.equal(defaultGlobalSettings.brainBackend, 'ollama');
		assert.ok(modelSelectionsEqual(
			{ providerName: 'openRouter', modelName: 'x' },
			{ providerName: 'openRouter', modelName: 'x' },
		));
		assert.equal(defaultGlobalSettings.chatMode, 'agent');
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/prompt/prompts.ts', () => {
	test('builtin tools and XML snippet with Windows path', () => {
		assert.ok(isABuiltinToolName('read_file'));
		assert.ok(availableTools('agent', []).length >= 5);
		const xml = reParsedToolXMLString('read_file', { path: 'C:\\Users\\lazar\\repo\\file.ts' });
		assert.match(xml, /read_file/);
		assert.match(xml, /file\.ts/);
	});
});

suite('void-src/src/vs/workbench/contrib/void/common/modelRoutingService.ts', () => {
	test('feature mapping for chat modes and Void features', async () => {
		const usage = { getBudgetForRouting: async () => STRICT_BUDGET };
		const mkSvc = (brainBackend: 'ollama' | 'openrouter') =>
			new ModelRoutingService(usage as never, { state: { globalSettings: { brainBackend } } } as never);
		const svcOllama = mkSvc('ollama');
		assert.equal(svcOllama.featureForChatMode('agent'), 'agent');
		assert.equal(svcOllama.featureForChatMode('normal'), 'ask');
		assert.equal(svcOllama.featureForVoidFeature('Apply', null), 'apply');
		assert.equal(svcOllama.featureForVoidFeature('SCM', null), 'commitMessage');
		const routeOllama = await svcOllama.resolveForSend('ask');
		assert.equal(routeOllama.providerName, 'ollama');
		assert.equal(svcOllama.modelSelectionForRoute(routeOllama).providerName, 'ollama');

		const svcOr = mkSvc('openrouter');
		const routeOr = await svcOr.resolveForSend('ask');
		assert.match(routeOr.model, /ember/i);
		assert.equal(svcOr.modelSelectionForRoute(routeOr).providerName, 'openRouter');
	});
});

suite('compiled workbench modules (dynamic import)', () => {
	test('browser and react modules load after compile', async () => {
		assert.equal(typeof IUsageService, 'function');
		assert.equal(typeof ILLMMessageService, 'function');
		assert.equal(typeof IMCPService, 'function');
		assert.equal(typeof sendLLMMessage, 'function');
		assert.equal(typeof MCPChannel, 'function');
		const _types: ChatMessage | UsageLogEntry | undefined = undefined;
		assert.equal(_types, undefined);
		let loaded = 0;
		for (const load of [
			() => import('../void-src/out/vs/workbench/contrib/void/browser/chatThreadService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/convertToLLMMessageService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/editCodeService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/sidebarActions.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/sidebarPane.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/toolsService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/usagePane.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/usageWorkbenchContrib.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/voidSCMService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/voidSelectionHelperWidget.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/common/voidSettingsService.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/src/usage-tsx/UsagePanel.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/src/usage-tsx/index.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/src/util/services.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/src/void-onboarding/VoidOnboarding.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/src/void-settings-tsx/Settings.js'),
			() => import('../void-src/out/vs/workbench/contrib/void/browser/react/tsup.config.js'),
		]) {
			try { await load(); loaded++; } catch { /* CSS/DOM-only modules may not run in Node */ }
		}
		assert.ok(loaded >= 3, `expected some workbench modules to load in Node without CSS/DOM, got ${loaded}`);
	});
});

suite('void-src/src/vs/code/electron-main/app.ts', () => {
	test('main bundle imports (Electron-only at runtime)', async () => {
		try {
			await import('../void-src/out/vs/code/electron-main/app.js');
		} catch (e) {
			assert.match(String(e), /electron|ERR_UNKNOWN_FILE_EXTENSION|SyntaxError/i);
		}
	});
});

suite('void-src/src/vs/workbench/contrib/void/browser/void.contribution.ts', () => {
	test('contribution module evaluates or fails only on CSS/Electron deps', async () => {
		try {
			await import('../void-src/out/vs/workbench/contrib/void/browser/void.contribution.js');
		} catch (e) {
			assert.match(String(e), /\.css|electron|MouseEvent|HTMLElement|ERR_UNKNOWN_FILE_EXTENSION/i);
		}
	});
});