import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
	DEFAULT_OLLAMA_MODELS,
	effectiveBrainBackend,
	ollamaModelForKey,
	resolveRoute,
	settingsProviderNamesForBrain,
} from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';

describe('brainBackend', () => {
	test('env overrides preference', () => {
		assert.equal(effectiveBrainBackend('ollama', { CURSOR_VOID_BRAIN: 'openrouter' }), 'openrouter');
		assert.equal(effectiveBrainBackend('openrouter', { CURSOR_VOID_BRAIN: 'ollama' }), 'ollama');
		assert.equal(effectiveBrainBackend('ollama', {}), 'ollama');
	});

	test('default Ollama model tags per role', () => {
		assert.equal(ollamaModelForKey('ember', undefined, {}), DEFAULT_OLLAMA_MODELS.ember);
		assert.equal(
			ollamaModelForKey('helium', undefined, { CURSOR_VOID_OLLAMA_HELIUM: 'llama3.1:latest' }),
			'llama3.1:latest',
		);
	});

	test('settings provider list follows backend', () => {
		assert.deepEqual([...settingsProviderNamesForBrain('ollama')], ['ollama']);
		assert.deepEqual([...settingsProviderNamesForBrain('openrouter')], ['openRouter']);
	});

	test('resolveRoute uses Ollama provider when brainBackend is ollama', () => {
		const route = resolveRoute('agent', { brainBackend: 'ollama' });
		assert.equal(route.providerName, 'ollama');
		assert.equal(route.model, DEFAULT_OLLAMA_MODELS.ember);
		assert.equal(route.model, 'qwen3.5:9b');
		assert.equal(route.modelKey, 'ember');
		const code = resolveRoute('apply', { brainBackend: 'ollama' });
		assert.equal(code.model, 'qwen2.5-coder:14b');
	});

	test('resolveRoute skips budget hard-stop for Ollama', () => {
		const route = resolveRoute('agent', {
			brainBackend: 'ollama',
			budget: {
				monthlyBudgetUsd: 50,
				spentThisMonthUsd: 99,
				reservedUsd: 0,
				alertAt: 0.8,
				strict: true,
				hardStop: true,
			},
		});
		assert.equal(route.providerName, 'ollama');
	});
});