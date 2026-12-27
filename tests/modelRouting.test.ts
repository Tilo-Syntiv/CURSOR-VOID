// Cursor-Void model routing tests.
// Run from the CURSOR-VOID folder (Node 22.6+):
//   node --experimental-strip-types --test tests/modelRouting.test.ts
// The fixture is OpenRouter's catalog as observed on 2026-12-20. If OpenRouter changes a model's
// endpoints, refresh the fixture and these tests show exactly which routing rule broke.

import { test, suite } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	MODEL_FACTS, ROUTING_TABLE, providerPrefsFor, resolveRoute, buildRequestBody, normaliseEffort,
	parseModelSpec, featureForSubagentModel, assistantMessageForHistory, checkTurn, effortOneStepLower, shouldRetry, MAX_ATTEMPTS, budgetStatus, DEFAULT_BUDGET,
	worstCaseCostUsd, checkBudgetBeforeSend, isBudgetError, BudgetCeilingError, slugFamily, PROVIDER_NAME_TO_SLUG,
	ENDPOINT_SPEED, timingFor, agentStepEffort, HEALTH_MIN_SAMPLES, PARALLEL, healthKey, healthSample, openRouterClientOptions, retryDelayMs, RETRY_AFTER_CAP_S, QWEN_FALLBACK_MAX_TOKENS,
	type Feature, type ModelKey, type ProviderPrefs, type BodyInput, type Effort,
} from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';

const catalog = JSON.parse(readFileSync(new URL('./fixtures/openrouter-catalog-2026-12-20.json', import.meta.url), 'utf8'));
type Endpoint = { permaslug: string; slug: string; prompt_usd_per_m: number; completion_usd_per_m: number; supported_parameters: string[]; retains_prompts: boolean | null; max_completion_tokens: number | null };
const endpoints: Endpoint[] = catalog.endpoints;

const ALL_FEATURES = Object.keys(ROUTING_TABLE) as Feature[];
const REMOTE_FEATURES = ALL_FEATURES;
const MODEL_KEYS: ModelKey[] = ['ember', 'helium', 'qwen'];

function slugMatches(slug: string, pattern: string): boolean {
	return slug === pattern || slug.startsWith(pattern + '/');
}

/** Endpoints OpenRouter can route to under these preferences (provider-selection doc semantics). */
function eligible(model: ModelKey, prefs: ProviderPrefs): Endpoint[] {
	const mine = endpoints.filter(e => e.permaslug === MODEL_FACTS[model].permaslug);
	return mine.filter(e => {
		if (prefs.ignore?.some(p => slugMatches(e.slug, p))) { return false; }
		if (prefs.max_price && (e.prompt_usd_per_m > prefs.max_price.prompt || e.completion_usd_per_m > prefs.max_price.completion)) { return false; }
		if (prefs.zdr && e.retains_prompts !== false) { return false; }
		if (!prefs.allow_fallbacks && !prefs.order.some(p => slugMatches(e.slug, p))) { return false; }
		return true;
	});
}

suite('catalog facts match OpenRouter', () => {
	test('model ids, context and reasoning config', () => {
		for (const k of MODEL_KEYS) {
			const f = MODEL_FACTS[k];
			const m = catalog.models.find((x: any) => x.id === f.id);
			assert.ok(m, `${f.id} missing from catalog`);
			assert.equal(m.canonical_slug, f.permaslug);
			assert.equal(m.context_length, f.contextLength);
			if (m.reasoning) {
				assert.ok(f.reasoning, `${k} must declare reasoning`);
				assert.equal(f.reasoning!.mandatory, m.reasoning.mandatory);
				assert.equal(f.reasoning!.defaultEffort, m.reasoning.default_effort);
				assert.deepEqual([...f.reasoning!.supportedEfforts], m.reasoning.supported_efforts);
			} else {
				assert.equal(f.reasoning, null, `${k} has no reasoning control`);
			}
		}
	});

	test('Ember reasoning is mandatory and defaults to max, so every Ember route sets an explicit lower effort', () => {
		assert.equal(MODEL_FACTS.ember.reasoning!.defaultEffort, 'max');
		for (const f of REMOTE_FEATURES) {
			const r = resolveRoute(f);
			if (r.modelKey === 'ember') {
				assert.ok(r.effort && r.effort !== 'max', `${f} must not fall back to Ember's max default`);
			}
		}
	});

	test('the Helium id is the live API, never the :batch variant', () => {
		assert.equal(MODEL_FACTS.helium.id, 'google/gemini-helium');
		assert.ok(!JSON.stringify(ROUTING_TABLE).includes(':batch'));
	});

	for (const k of MODEL_KEYS) {
		for (const strictPrivacy of [false, true]) {
			test(`${k}${strictPrivacy ? ' (strict privacy)' : ''}: every reachable endpoint supports every parameter the router may send`, () => {
				const prefs = providerPrefsFor(k, { strictPrivacy });
				const pool = eligible(k, prefs);
				assert.ok(pool.length > 0, 'no endpoint left: requests would fail with 503');
				for (const e of pool) {
					for (const p of MODEL_FACTS[k].safeParams) {
						assert.ok(e.supported_parameters.includes(p), `${e.slug} lacks "${p}"`);
					}
				}
			});
		}
	}

	test('tool_choice values allowed per model are supported by every endpoint of that model', () => {
		for (const k of MODEL_KEYS) {
			const rows = catalog.tool_choice.filter((t: any) => t.model === MODEL_FACTS[k].id);
			assert.ok(rows.length > 0);
			const prefs = providerPrefsFor(k);
			for (const row of rows) {
				// priority endpoints are excluded by max_price; skip rows above the cap
				if (prefs.max_price && row.prompt_usd_per_m > prefs.max_price.prompt) { continue; }
				for (const kind of MODEL_FACTS[k].toolChoice) {
					assert.equal(row.supports_tool_choice[kind], true, `${k} via ${row.provider} @ $${row.prompt_usd_per_m} lacks tool_choice "${kind}"`);
				}
			}
		}
	});

	test('max_tokens never exceeds what the reachable endpoints accept', () => {
		for (const f of REMOTE_FEATURES) {
			const r = resolveRoute(f);
			const pool = eligible(r.modelKey as ModelKey, r.provider!);
			for (const e of pool) {
				if (e.max_completion_tokens) {
					assert.ok(r.maxTokens! <= e.max_completion_tokens, `${f}: ${r.maxTokens} > ${e.slug} limit ${e.max_completion_tokens}`);
				}
			}
		}
	});
});

suite('provider routing', () => {
	test('Helium: standard tiers only — flex (slow) and priority (expensive) can never be reached', () => {
		const pool = eligible('helium', providerPrefsFor('helium')).map(e => e.slug).sort();
		assert.deepEqual(pool, ['google-ai-studio', 'google-vertex/global', 'google-vertex/us']);
		assert.equal(providerPrefsFor('helium').allow_fallbacks, false);
	});
	test('Helium strict privacy: Vertex only (AI Studio retains prompts 55 days)', () => {
		const pool = eligible('helium', providerPrefsFor('helium', { strictPrivacy: true })).map(e => e.slug).sort();
		assert.deepEqual(pool, ['google-vertex/global', 'google-vertex/us']);
	});
	test('Ember: Vertex first (no retention, faster), Meta as fallback', () => {
		assert.deepEqual(providerPrefsFor('ember').order, ['google-vertex/global', 'meta']);
		assert.deepEqual(eligible('ember', providerPrefsFor('ember', { strictPrivacy: true })).map(e => e.slug), ['google-vertex/global']);
	});
	test('Qwen: Bedrock first (97 tok/s, no retention), SiliconFlow fp8 only as fallback', () => {
		assert.deepEqual(providerPrefsFor('qwen').order, ['amazon-bedrock/us-west-2', 'siliconflow/fp8']);
		assert.deepEqual(eligible('qwen', providerPrefsFor('qwen', { strictPrivacy: true })).map(e => e.slug), ['amazon-bedrock/us-west-2']);
	});
	test('require_parameters is on for every model', () => {
		for (const k of MODEL_KEYS) { assert.equal(providerPrefsFor(k).require_parameters, true); }
	});
});

suite('routing table (locked decisions)', () => {
	const expected: Record<Feature, string> = {
		agent: 'meta/muse-ember-1.1', ask: 'meta/muse-ember-1.1', subagent: 'meta/muse-ember-1.1',
		autoReview: 'meta/muse-ember-1.1', compaction: 'meta/muse-ember-1.1',
		plan: 'google/gemini-helium', debug: 'google/gemini-helium', deepFixer: 'google/gemini-helium',
		edit: 'qwen/qwen3-coder-30b-a3b-instruct', apply: 'qwen/qwen3-coder-30b-a3b-instruct',
		quickEdit: 'qwen/qwen3-coder-30b-a3b-instruct', coderSubagent: 'qwen/qwen3-coder-30b-a3b-instruct',
		commitMessage: 'meta/muse-ember-1.1',
	};
	for (const f of ALL_FEATURES) {
		test(`${f} → ${expected[f]}`, () => {
			const r = resolveRoute(f);
			assert.equal(r.model, expected[f]);
			assert.equal(r.providerName, 'openRouter');
		});
	}
	test('Plan and deep-fixer run Helium at high effort, Debug at medium, all with the full 65,536-token output budget', () => {
		const want: Record<string, Effort> = { plan: 'high', debug: 'medium', deepFixer: 'high' };
		for (const f of ['plan', 'debug', 'deepFixer'] as Feature[]) {
			const r = resolveRoute(f);
			assert.equal(r.modelKey, 'helium');
			assert.equal(r.effort, want[f], f);
			assert.equal(r.maxTokens, 65_536);
		}
	});
	test('brains never write patches: every code feature is Qwen', () => {
		for (const f of ['edit', 'apply', 'quickEdit', 'coderSubagent'] as Feature[]) {
			assert.equal(resolveRoute(f).modelKey, 'qwen');
		}
	});
});

suite('request bodies', () => {
	const msgs: BodyInput['messages'] = [{ role: 'user', content: 'hi' }];
	const tools = [{ type: 'function', function: { name: 'read_file', parameters: {} } }];
	const toolChoices: BodyInput['toolChoice'][] = [undefined, 'auto', 'required', 'none', { type: 'function', function: { name: 'read_file' } }];
	const extras: Partial<BodyInput>[] = [{}, { temperature: 0.2 }, { stop: ['END'] }, { seed: 1 }, { topK: 20 }, { responseFormat: { type: 'json_object' } }, { temperature: 0.1, stop: ['x'], seed: 3, topK: 5, topP: 0.9, responseFormat: { type: 'json_object' } }];

	for (const f of REMOTE_FEATURES) {
		test(`${f}: all ${toolChoices.length * extras.length * 2} input combinations produce a body every reachable endpoint accepts`, () => {
			for (const strictPrivacy of [false, true]) {
				const r = resolveRoute(f, { strictPrivacy });
				const facts = MODEL_FACTS[r.modelKey as ModelKey];
				const pool = eligible(r.modelKey as ModelKey, r.provider!);
				for (const tc of toolChoices) {
					for (const ex of extras) {
						const { body } = buildRequestBody(r, { messages: msgs, tools, toolChoice: tc, ...ex });
						const sent = Object.keys(body).filter(k => !['model', 'messages', 'provider', 'stream'].includes(k));
						for (const p of sent) {
							for (const e of pool) {
								assert.ok(e.supported_parameters.includes(p), `${f} sent "${p}" but ${e.slug} lacks it`);
							}
						}
						if (body.tool_choice !== undefined) {
							const kind = typeof body.tool_choice === 'string' ? body.tool_choice : 'function';
							assert.ok(facts.toolChoice.has(kind as any), `${f} sent tool_choice ${kind}`);
						}
						assert.equal(body.model, r.model);
						assert.deepEqual(body.provider, r.provider);
					}
				}
			}
		});
	}

	test('Qwen never receives a reasoning parameter (no reasoning control; require_parameters would 503)', () => {
		for (const f of ['edit', 'apply', 'quickEdit', 'coderSubagent'] as Feature[]) {
			const { body } = buildRequestBody(resolveRoute(f), { messages: msgs });
			assert.equal(body.reasoning, undefined);
		}
	});
	test('Qwen drops response_format (Bedrock lacks it), so edits must use Void\'s text search/replace format', () => {
		const out = buildRequestBody(resolveRoute('edit'), { messages: msgs, responseFormat: { type: 'json_object' } });
		assert.equal(out.body.response_format, undefined);
		assert.ok(out.dropped.includes('response_format'));
	});
	test('Ember: forced tool_choice falls back to auto with a warning (Ember supports auto only)', () => {
		const out = buildRequestBody(resolveRoute('agent'), { messages: msgs, tools, toolChoice: 'required' });
		assert.equal(out.body.tool_choice, undefined);
		assert.ok(out.body.tools);
		assert.match(out.warnings.join(' '), /unsupported/);
	});
	test('tool_choice "none" on Ember or Helium omits tools instead', () => {
		for (const f of ['agent', 'plan'] as Feature[]) {
			const out = buildRequestBody(resolveRoute(f), { messages: msgs, tools, toolChoice: 'none' });
			assert.equal(out.body.tools, undefined);
			assert.equal(out.body.tool_choice, undefined);
		}
	});
	test('Helium accepts a forced function call (used by the escalation backstop)', () => {
		const tc = { type: 'function' as const, function: { name: 'report_fix_plan' } };
		const out = buildRequestBody(resolveRoute('deepFixer'), { messages: msgs, tools, toolChoice: tc });
		assert.deepEqual(out.body.tool_choice, tc);
	});
	test('every Ember and Helium body carries an explicit reasoning effort and max_tokens', () => {
		for (const f of REMOTE_FEATURES) {
			const r = resolveRoute(f);
			const { body } = buildRequestBody(r, { messages: msgs });
			assert.ok(body.max_tokens, `${f} missing max_tokens`);
			if (r.modelKey !== 'qwen') { assert.ok((body.reasoning as any)?.effort, `${f} missing effort`); }
		}
	});
});

suite('effort normalisation', () => {
	test('"none" becomes "minimal" on mandatory-reasoning models', () => {
		assert.equal(normaliseEffort('ember', 'none'), 'minimal');
		assert.equal(normaliseEffort('helium', 'none'), 'minimal');
	});
	test('"max" on Helium maps to the nearest supported level', () => {
		assert.equal(normaliseEffort('helium', 'max'), 'xhigh');
	});
	test('Qwen takes no effort', () => {
		assert.equal(normaliseEffort('qwen', 'high'), undefined);
	});
	test('unset effort uses the model default (why routes always set one for Ember)', () => {
		assert.equal(normaliseEffort('ember', undefined), 'max');
		assert.equal(normaliseEffort('helium', undefined), 'medium');
	});
});

suite('model specs and subagent files', () => {
	test('parses "google/gemini-helium[effort=high]"', () => {
		assert.deepEqual(parseModelSpec('google/gemini-helium[effort=high]'), { id: 'google/gemini-helium', params: { effort: 'high' } });
	});
	test('parses multiple params and plain ids', () => {
		assert.deepEqual(parseModelSpec('meta/muse-ember-1.1[effort=low, context=200k]').params, { effort: 'low', context: '200k' });
		assert.deepEqual(parseModelSpec('qwen/qwen3-coder-30b-a3b-instruct').params, {});
	});
	test('rejects malformed specs', () => {
		assert.throws(() => parseModelSpec('google/gemini-helium[effort]'));
		assert.throws(() => parseModelSpec('not a model'));
	});
	test('deep-fixer.md (model: google/gemini-helium[effort=high]) routes to Helium at high', () => {
		const s = featureForSubagentModel('google/gemini-helium[effort=high]', 'deep-fixer');
		assert.equal(s.feature, 'deepFixer');
		assert.equal(resolveRoute(s.feature, { effort: s.effort }).effort, 'high');
	});
	test('the user\'s fast/inherit subagents (repo-explorer, verifier, security-auditor) route to Ember', () => {
		for (const m of ['fast', 'inherit', undefined]) {
			assert.equal(resolveRoute(featureForSubagentModel(m).feature).model, 'meta/muse-ember-1.1');
		}
	});
	test('a :batch id or an outside model is refused', () => {
		assert.throws(() => featureForSubagentModel('google/gemini-helium:batch'), /Batch/);
		assert.throws(() => featureForSubagentModel('openai/gpt-x'), /not in the Cursor-Void stack/);
		assert.throws(() => featureForSubagentModel('google/gemini-helium:batch', 'deep-fixer'), /Batch/);
		assert.throws(() => featureForSubagentModel('openai/gpt-x', 'deep-fixer'), /not in the Cursor-Void stack/);
		assert.equal(featureForSubagentModel(undefined, 'deep-fixer').feature, 'deepFixer');
		assert.equal(featureForSubagentModel('meta/muse-ember-1.1[effort=low]').effort, 'low');
	});
});

suite('budget', () => {
	test('status thresholds', () => {
		assert.equal(budgetStatus({ monthlyBudgetUsd: 100, spentThisMonthUsd: 79 }), 'ok');
		assert.equal(budgetStatus({ monthlyBudgetUsd: 100, spentThisMonthUsd: 80 }), 'alert');
		assert.equal(budgetStatus({ monthlyBudgetUsd: 100, spentThisMonthUsd: 100 }), 'over');
		assert.equal(budgetStatus(undefined), 'ok');
	});
	test('defaults: strict $50 ceiling, alert at 80%', () => {
		assert.deepEqual({ ...DEFAULT_BUDGET }, { monthlyBudgetUsd: 50, alertAt: 0.8, ceiling: 'strict', hardStop: true });
		assert.equal(budgetStatus({ spentThisMonthUsd: 39.99 }), 'ok');
		assert.equal(budgetStatus({ spentThisMonthUsd: 40 }), 'alert');
		assert.equal(budgetStatus({ spentThisMonthUsd: 50 }), 'over');
		assert.equal(resolveRoute('plan', { budget: { spentThisMonthUsd: 49.99 } }).modelKey, 'helium');
	});
	test('strict: at $50 every feature is refused, including escalations', () => {
		const spent = { spentThisMonthUsd: 50 };
		for (const f of REMOTE_FEATURES) {
			assert.throws(() => resolveRoute(f, { budget: spent }), BudgetCeilingError, f);
		}
	});
	test('strict: a request whose worst case would cross $50 is refused before sending', () => {
		const plan = resolveRoute('plan');
		const wc = worstCaseCostUsd(plan, 50_000); // 50K x $1.65 + 65,536 x $8.25 per 1M
		assert.ok(Math.abs(wc - (50_000 * 2.0 + 65_536 * 10.0) / 1e6) < 1e-12); // Helium price cap
		assert.equal(checkBudgetBeforeSend(plan, { budget: { spentThisMonthUsd: 49.5 }, promptTokens: 50_000 }).allowed, false);
		assert.equal(checkBudgetBeforeSend(resolveRoute('agent'), { budget: { spentThisMonthUsd: 49.5 }, promptTokens: 40_000 }).allowed, true);
	});
	test('strict: simulated month never exceeds $50, whatever the mix of requests', () => {
		let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
		const feats = REMOTE_FEATURES;
		for (let run = 0; run < 50; run++) {
			let spent = 0, sent = 0;
			for (let i = 0; i < 20_000; i++) {
				const f = feats[Math.floor(rnd() * feats.length)];
				const budget = { spentThisMonthUsd: spent };
				let route;
				try { route = resolveRoute(f, { budget }); } catch (e) { assert.ok(e instanceof BudgetCeilingError); break; }
				const promptTokens = Math.floor(rnd() * 200_000);
				const chk = checkBudgetBeforeSend(route, { budget, promptTokens });
				if (!chk.allowed) { continue; }
				spent += chk.worstCaseUsd * rnd(); // actual cost is at most the worst case
				sent++;
			}
			assert.ok(spent <= 50, `run ${run}: spent ${spent}`);
			assert.ok(sent > 0);
		}
	});
	test('soft mode keeps the old hard stop: Plan and Debug to Ember, escalations stay on Helium', () => {
		const over = { monthlyBudgetUsd: 50, spentThisMonthUsd: 60, ceiling: 'soft' as const };
		assert.equal(resolveRoute('plan', { budget: { ...over, hardStop: false } }).modelKey, 'helium');
		const r = resolveRoute('plan', { budget: { ...over, hardStop: true } });
		assert.equal(r.modelKey, 'ember');
		assert.equal(r.downgradedFrom, 'helium');
		assert.equal(resolveRoute('debug', { budget: { ...over, hardStop: true } }).modelKey, 'ember');
		assert.equal(resolveRoute('deepFixer', { budget: { ...over, hardStop: true } }).modelKey, 'helium');
		assert.equal(checkBudgetBeforeSend(resolveRoute('plan'), { budget: over, promptTokens: 10_000 }).allowed, true);
	});
	test('every model has a price cap, every allowed endpoint is under it, so the worst case is a true bound', () => {
		for (const k of MODEL_KEYS) {
			const cap = providerPrefsFor(k).max_price!;
			assert.ok(cap, k);
			const mine = endpoints.filter((e: any) => e.permaslug === MODEL_FACTS[k].permaslug);
			const allowed = eligible(k, providerPrefsFor(k));
			assert.ok(allowed.length >= 1, k);
			for (const e of allowed) { assert.ok(e.prompt_usd_per_m <= cap.prompt && e.completion_usd_per_m <= cap.completion, e.slug); }
			for (const e of mine) {
				const preferred = providerPrefsFor(k).order.some(p => e.slug === p);
				if (preferred) { assert.ok(allowed.some(x => x.slug === e.slug), `${e.slug} must stay reachable under the cap`); }
			}
		}
	});
	test('parallel requests: reserved worst-case costs count as spent', () => {
		const plan = resolveRoute('plan');
		const one = worstCaseCostUsd(plan, 50_000);
		let reserved = 0, admitted = 0;
		for (let i = 0; i < 1000; i++) {
			const c = checkBudgetBeforeSend(plan, { budget: { spentThisMonthUsd: 45, reservedUsd: reserved }, promptTokens: 50_000 });
			if (c.allowed) { reserved += c.worstCaseUsd; admitted++; }
		}
		assert.ok(45 + reserved <= 50);
		assert.equal(admitted, Math.floor(5 / one));
		assert.throws(() => resolveRoute('agent', { budget: { spentThisMonthUsd: 30, reservedUsd: 20 } }), BudgetCeilingError);
	});
	test('strict ceiling fails closed when the spend figure is missing or invalid', () => {
		const agent = resolveRoute('agent');
		for (const bad of [undefined, NaN, -1, Infinity]) {
			const c = checkBudgetBeforeSend(agent, { budget: { spentThisMonthUsd: bad as any }, promptTokens: 1000 });
			assert.equal(c.allowed, false, String(bad));
		}
		assert.equal(checkBudgetBeforeSend(agent, { budget: undefined as any, promptTokens: 1000 }).allowed, false);
		assert.equal(checkBudgetBeforeSend(agent, { budget: { spentThisMonthUsd: 0 }, promptTokens: NaN }).allowed, false);
		assert.equal(checkBudgetBeforeSend(agent, { budget: { spentThisMonthUsd: 0 }, promptTokens: 1000 }).allowed, true);
	});
	test('OpenRouter provider names map onto the slug families the router pins', () => {
		assert.equal(slugFamily('Google'), 'google-vertex');
		assert.equal(slugFamily('Google AI Studio'), 'google-ai-studio');
		assert.equal(slugFamily('Amazon Bedrock'), 'amazon-bedrock');
		assert.equal(slugFamily('google-vertex/global'), 'google-vertex');
		for (const k of MODEL_KEYS) {
			for (const slug of providerPrefsFor(k).order) { assert.ok(Object.values(PROVIDER_NAME_TO_SLUG).includes(slugFamily(slug)), slug); }
		}
	});
	test('OpenRouter key-limit and balance 402s are budget stops, not retries', () => {
		assert.equal(isBudgetError(402, 'openrouter_key_limit'), true);
		assert.equal(isBudgetError(402, 'openrouter_credits'), true);
		assert.equal(isBudgetError(402, 'openrouter_in_flight_budget'), false);
		assert.equal(shouldRetry(402, 'openrouter_key_limit'), false);
	});
});

suite('reasoning replay and turn checks', () => {
	const details = [{ type: 'reasoning.encrypted', data: 'abc' }];
	test('Ember and Helium keep reasoning_details on assistant turns', () => {
		for (const f of ['agent', 'plan', 'deepFixer'] as Feature[]) {
			const m = assistantMessageForHistory(resolveRoute(f), { content: '', toolCalls: [{ id: '1' }], reasoningDetails: details });
			assert.deepEqual(m.reasoning_details, details);
		}
	});
	test('Qwen history never carries reasoning_details', () => {
		const r = resolveRoute('edit');
		assert.equal(assistantMessageForHistory(r, { content: 'x', reasoningDetails: details }).reasoning_details, undefined);
		const { body } = buildRequestBody(r, { messages: [{ role: 'assistant', content: 'x', reasoning_details: details }] });
		assert.equal((body.messages as any[])[0].reasoning_details, undefined);
	});
	test('empty content with finish_reason "length" is flagged as reasoning eating the budget', () => {
		assert.equal(checkTurn(resolveRoute('plan'), { finishReason: 'length', content: '' })?.kind, 'reasoning-ate-budget');
		assert.equal(checkTurn(resolveRoute('plan'), { finishReason: 'stop', content: 'ok' }), undefined);
	});
	test('effortOneStepLower steps down for budget retry (PLAN §7.3 item 23)', () => {
		assert.equal(effortOneStepLower('high'), 'medium');
		assert.equal(effortOneStepLower('none'), undefined);
	});
	test('mid-stream errors and silent fallbacks are flagged', () => {
		assert.equal(checkTurn(resolveRoute('agent'), { errorEvent: { code: 502 } })?.kind, 'mid-stream-error');
		assert.equal(checkTurn(resolveRoute('agent'), { returnedModel: 'other/model' })?.kind, 'wrong-model');
		assert.equal(checkTurn(resolveRoute('agent'), { returnedModel: 'meta/muse-ember-1.1-20261208', content: 'ok' }), undefined);
	});
	test('retry policy follows the OpenRouter errors doc', () => {
		for (const s of [408, 429, 502, 503]) { assert.equal(shouldRetry(s), true); }
		assert.equal(shouldRetry(402), false);
		assert.equal(shouldRetry(402, 'openrouter_in_flight_budget'), true);
		assert.equal(shouldRetry(400), false);
		assert.equal(shouldRetry(503, undefined, 'There is no available model provider that meets your routing requirements'), false);
		assert.equal(shouldRetry(503, undefined, 'Provider overloaded'), true);
		assert.equal(MAX_ATTEMPTS, 3);
	});
});

suite('provider drift (live recheck 2026-12-20: google-vertex/us no longer listed)', () => {
	test('Helium still has an eligible standard endpoint without Vertex US, normal and strict', () => {
		for (const strict of [false, true]) {
			const prefs = providerPrefsFor('helium', { strictPrivacy: strict });
			const left = eligible('helium', prefs).filter(e => e.slug !== 'google-vertex/us');
			assert.ok(left.length >= 1, `strict=${strict}`);
			for (const e of left) { assert.ok(!/flex|priority/.test(e.slug)); }
		}
	});
	test('price cap admits every standard Helium endpoint and refuses every priority one', () => {
		const prefs = providerPrefsFor('helium');
		for (const e of endpoints.filter((x: any) => x.permaslug === MODEL_FACTS.helium.permaslug)) {
			const underCap = e.prompt_usd_per_m <= prefs.max_price!.prompt && e.completion_usd_per_m <= prefs.max_price!.completion;
			assert.equal(underCap, !/priority/.test(e.slug), e.slug);
		}
	});
});

suite('latency and switching: no conflicts between models, router and client', () => {
	test('every route\'s total timeout covers a full answer at half the slowest allowed endpoint\'s speed', () => {
		for (const strict of [false, true]) {
			for (const f of REMOTE_FEATURES) {
				const r = resolveRoute(f, { strictPrivacy: strict });
				for (const slug of r.provider!.order) {
					const sp = ENDPOINT_SPEED[`${slug}|${r.modelKey}`];
					if (!sp) { continue; } // endpoint not in the catalog (e.g. Vertex US today)
					const worstGenMs = (r.maxTokens! / (sp.tokensPerS * 0.5)) * 1000;
					assert.ok(r.timing!.totalTimeoutMs >= r.timing!.connectTimeoutMs + worstGenMs - 1, `${f} on ${slug}`);
				}
				assert.ok(r.timing!.connectTimeoutMs >= 20 * Math.max(...r.provider!.order.map(s => ENDPOINT_SPEED[`${s}|${r.modelKey}`]?.latencyMs ?? 0)));
			}
		}
	});
	test('every endpoint the router can reach has speed data, so no route runs without a timeout', () => {
		for (const k of MODEL_KEYS) {
			for (const e of eligible(k, providerPrefsFor(k))) { assert.ok(ENDPOINT_SPEED[`${e.slug}|${k}`], `${e.slug}|${k}`); }
		}
	});
	test('speed table matches the catalog fixture', () => {
		for (const e of endpoints as any[]) {
			const k = MODEL_KEYS.find(m => MODEL_FACTS[m].permaslug === e.permaslug)!;
			const sp = ENDPOINT_SPEED[`${e.slug}|${k}`];
			if (!sp) { continue; } // flex and priority are ignored, so they need none
			assert.ok(Math.abs(sp.tokensPerS - e.p50_tokens_per_s) < 1 && Math.abs(sp.latencyMs - e.p50_latency_ms) < 1, e.slug);
		}
	});
	test('reasoning models get a longer idle timeout than Qwen; idle < total for every route', () => {
		for (const f of REMOTE_FEATURES) {
			const r = resolveRoute(f);
			assert.equal(r.timing!.idleTimeoutMs, MODEL_FACTS[r.modelKey as ModelKey].reasoning ? 120_000 : 45_000);
			assert.ok(r.timing!.idleTimeoutMs < r.timing!.totalTimeoutMs);
		}
	});
	test('the SDK client never retries on its own and never times out before the route does', () => {
		for (const f of REMOTE_FEATURES) {
			const r = resolveRoute(f);
			const o = openRouterClientOptions(r);
			assert.equal(o.maxRetries, 0);
			assert.equal(o.timeout, r.timing!.totalTimeoutMs);
		}
		// a full Helium answer needs longer than the SDK's 10-minute default
		assert.ok(resolveRoute('plan').timing!.totalTimeoutMs > 600_000);
	});
	test('retries: 1 s then 2 s, Retry-After honoured up to 30 s, never more than 3 attempts', () => {
		assert.equal(retryDelayMs(2), 1000);
		assert.equal(retryDelayMs(3), 2000);
		assert.equal(retryDelayMs(4), null);
		assert.equal(retryDelayMs(2, 12), 12_000);
		assert.equal(retryDelayMs(2, RETRY_AFTER_CAP_S + 1), null);
	});
	test('long Qwen outputs never fall back to the 24 tok/s host; Cmd+K still can', () => {
		for (const f of ['edit', 'apply', 'coderSubagent'] as Feature[]) {
			const r = resolveRoute(f);
			assert.ok(r.maxTokens! > QWEN_FALLBACK_MAX_TOKENS);
			assert.deepEqual(r.provider!.order, ['amazon-bedrock/us-west-2']);
			assert.equal(r.provider!.allow_fallbacks, false);
		}
		const k = resolveRoute('quickEdit');
		assert.ok(k.provider!.order.includes('siliconflow/fp8'));
	});
	test('sticky provider: reorders allowed endpoints only, never adds one', () => {
		assert.deepEqual(resolveRoute('agent', { stickyProvider: 'Meta' }).provider!.order, ['meta', 'google-vertex/global']);
		assert.deepEqual(resolveRoute('agent', { stickyProvider: 'Google' }).provider!.order, ['google-vertex/global', 'meta']);
		const strictHelium = resolveRoute('plan', { strictPrivacy: true, stickyProvider: 'Google AI Studio' });
		assert.ok(!strictHelium.provider!.order.includes('google-ai-studio'));
		assert.equal(strictHelium.stickyProvider, undefined);
		assert.deepEqual(resolveRoute('plan', { stickyProvider: 'Google AI Studio' }).provider!.order[0], 'google-ai-studio');
	});
	test('reasoning is replayed only to the model and provider that produced it', () => {
		const details = [{ type: 'reasoning.encrypted', data: 'x' }];
		const emberTurn = assistantMessageForHistory(resolveRoute('agent'), { content: '', toolCalls: [{ id: '1' }], reasoningDetails: details, provider: 'Google' });
		const send = (r: any) => (buildRequestBody(r, { messages: [{ role: 'user', content: 'hi' }, emberTurn] }).body.messages as any[])[1];
		// same model, same provider: kept, tags stripped
		const same = send(resolveRoute('agent', { stickyProvider: 'Google' }));
		assert.deepEqual(same.reasoning_details, details);
		assert.ok(!('_reasoningModel' in same) && !('_reasoningProvider' in same));
		// model switch (Ember -> Helium, e.g. Ctrl+/ or Plan): dropped
		assert.equal(send(resolveRoute('plan')).reasoning_details, undefined);
		// provider switch (Vertex -> Meta): dropped
		assert.equal(send(resolveRoute('agent', { stickyProvider: 'Meta' })).reasoning_details, undefined);
		// Qwen never gets it
		assert.equal(send(resolveRoute('edit')).reasoning_details, undefined);
	});
	test('every model-using feature in legacy Void has a route (Chat, Ctrl+K, Apply, SCM; Autocomplete removed)', () => {
		const voidFeatureToRoute: Record<string, Feature> = { 'Chat': 'agent', 'Ctrl+K': 'quickEdit', 'Apply': 'apply', 'SCM': 'commitMessage' };
		for (const [vf, f] of Object.entries(voidFeatureToRoute)) { assert.ok(ROUTING_TABLE[f], vf); }
		assert.equal(resolveRoute('commitMessage').effort, 'low');
	});
	test('Tab is gone; production OpenRouter backend is default when brainBackend omitted', () => {
		assert.ok(!('tab' in ROUTING_TABLE));
		assert.throws(() => resolveRoute('tab' as Feature), /Unknown feature/);
		for (const f of ALL_FEATURES) { assert.equal(resolveRoute(f).providerName, 'openRouter'); }
		for (const f of ALL_FEATURES) { assert.equal(resolveRoute(f, { brainBackend: 'ollama' }).providerName, 'ollama'); }
	});
});

suite('latency optimisations', () => {
	test('adaptive agent effort: plan on the user turn, think less after successful tools, more after a failure', () => {
		assert.equal(agentStepEffort({ kind: 'userTurn' }), 'medium');
		assert.equal(agentStepEffort({ kind: 'afterTools', anyToolFailed: false }), 'low');
		assert.equal(agentStepEffort({ kind: 'afterTools', anyToolFailed: true }), 'medium');
		assert.equal(resolveRoute('agent', { agentStep: { kind: 'afterTools', anyToolFailed: false } }).effort, 'low');
		assert.equal(resolveRoute('agent').effort, 'medium');
		// only the agent loop adapts; Plan stays high, Debug medium, an explicit effort wins
		assert.equal(resolveRoute('plan', { agentStep: { kind: 'afterTools', anyToolFailed: false } }).effort, 'high');
		assert.equal(resolveRoute('agent', { effort: 'high', agentStep: { kind: 'afterTools', anyToolFailed: false } }).effort, 'high');
	});
	test('health-aware order: a provider measured slow moves to the end and loses stickiness', () => {
		const slow = Array(10).fill(9_000), fast = Array(10).fill(1_500);
		const r = resolveRoute('agent', { stickyProvider: 'Google', recentTtftMs: { 'google-vertex|ember': slow, 'meta|ember': fast } });
		assert.deepEqual(r.provider!.order, ['meta', 'google-vertex/global']);
		assert.equal(r.stickyProvider, 'meta');
	});
	test('health-aware order needs enough samples, ignores normal jitter, and never empties or widens the order', () => {
		const few = Array(HEALTH_MIN_SAMPLES - 1).fill(30_000);
		assert.deepEqual(resolveRoute('agent', { recentTtftMs: { 'google-vertex|ember': few } }).provider!.order, ['google-vertex/global', 'meta']);
		const jitter = [1400, 1600, 2100, 1800, 2500, 1700];
		assert.deepEqual(resolveRoute('agent', { recentTtftMs: { 'google-vertex|ember': jitter } }).provider!.order, ['google-vertex/global', 'meta']);
		const allSlow = { 'google-vertex|ember': Array(10).fill(20_000), 'meta|ember': Array(10).fill(20_000) };
		assert.deepEqual(resolveRoute('agent', { recentTtftMs: allSlow }).provider!.order, ['google-vertex/global', 'meta']);
		const bedrockOnly = resolveRoute('apply', { recentTtftMs: { 'amazon-bedrock|qwen': Array(10).fill(20_000) } });
		assert.deepEqual(bedrockOnly.provider!.order, ['amazon-bedrock/us-west-2']);
		const strict = resolveRoute('plan', { strictPrivacy: true, recentTtftMs: { 'google-vertex|helium': Array(10).fill(20_000) } });
		assert.ok(strict.provider!.order.every(s => s.startsWith('google-vertex')));
	});
	test('a demoted provider\'s stored reasoning is not replayed to the new provider', () => {
		const details = [{ type: 'reasoning.encrypted', data: 'x' }];
		const turn = assistantMessageForHistory(resolveRoute('agent'), { content: '', toolCalls: [{ id: '1' }], reasoningDetails: details, provider: 'Google' });
		const r = resolveRoute('agent', { stickyProvider: 'Google', recentTtftMs: { 'google-vertex|ember': Array(10).fill(9_000) } });
		const sent = (buildRequestBody(r, { messages: [{ role: 'user', content: 'hi' }, turn] }).body.messages as any[])[1];
		assert.equal(sent.reasoning_details, undefined);
	});
	test('parallelism caps are set; parallel_tool_calls is never sent (no endpoint lists it, and the body builder has no input for it)', () => {
		assert.ok(PARALLEL.readOnlyToolCalls >= 2 && PARALLEL.qwenEditsDifferentFiles >= 2);
		for (const e of endpoints as any[]) { assert.ok(!(e.supported_parameters ?? []).includes('parallel_tool_calls'), e.slug); }
		for (const f of ALL_FEATURES) {
			const b = buildRequestBody(resolveRoute(f), { messages: [{ role: 'user', content: 'x' }], tools: [{ type: 'function', function: { name: 'read_file' } }] }).body as any;
			assert.ok(!('parallel_tool_calls' in b), f);
		}
	});
	test('health samples are kept per model: slow Helium on Vertex does not demote Vertex for Ember', () => {
		assert.equal(healthKey('Google', 'ember'), 'google-vertex|ember');
		const r = resolveRoute('agent', { recentTtftMs: { 'google-vertex|helium': Array(10).fill(30_000) } });
		assert.deepEqual(r.provider!.order, ['google-vertex/global', 'meta']);
	});
	test('health samples skip requests that think at medium or above, and bad timings', () => {
		assert.equal(healthSample(resolveRoute('plan'), 'Google', 20_000), undefined);    // Helium high
		assert.equal(healthSample(resolveRoute('debug'), 'Google', 20_000), undefined);   // Helium medium
		assert.equal(healthSample(resolveRoute('agent'), 'Google', 20_000), undefined);   // Ember medium, user turn
		assert.deepEqual(healthSample(resolveRoute('agent', { agentStep: { kind: 'afterTools', anyToolFailed: false } }), 'Google', 1_600), { key: 'google-vertex|ember', ms: 1_600 });
		assert.deepEqual(healthSample(resolveRoute('apply'), 'Amazon Bedrock', 900), { key: 'amazon-bedrock|qwen', ms: 900 });
		assert.equal(healthSample(resolveRoute('ask'), 'Google', NaN), undefined);
		assert.equal(healthSample(resolveRoute('ask'), 'Google', -5), undefined);
	});
	test('every interactive route streams by default', () => {
		for (const f of ALL_FEATURES) { assert.equal((buildRequestBody(resolveRoute(f), { messages: [] }).body as any).stream, true, f); }
	});
});
