// Live smoke test for Cursor-Void model routing against OpenRouter.
// Makes 5 small real requests (a few cents at most). Reads the key from the OPENROUTER_API_KEY
// environment variable; never prints it.
//
// PowerShell, from the CURSOR-VOID folder (Node 22.6+):
//   $env:OPENROUTER_API_KEY = "<your key>"
//   node --experimental-strip-types tests/liveSmoke.ts            # live
//   node --experimental-strip-types tests/liveSmoke.ts --dry-run  # print request bodies only
//
// What it proves: each role reaches the intended model on an allowed provider, explicit efforts are
// accepted, Qwen accepts its stripped body, and Helium completes a tool call when the assistant turn is
// replayed with its reasoning_details.

import { resolveRoute, buildRequestBody, assistantMessageForHistory, checkTurn, type Feature, type ChatMessage, type ResolveOptions, slugFamily } from '../void-src/src/vs/workbench/contrib/void/common/modelRouting.ts';

const DRY = process.argv.includes('--dry-run');
const KEY = process.env.OPENROUTER_API_KEY;
if (!DRY && !KEY) {
	console.error('Set OPENROUTER_API_KEY first (or pass --dry-run).');
	process.exit(2);
}

// Smaller budgets keep the smoke test cheap; the routing itself is unchanged.
const SMOKE: ResolveOptions = { maxTokens: 4_096 };

type Result = { name: string; ok: boolean; detail: string };
const results: Result[] = [];

async function call(feature: Feature, messages: ChatMessage[], extra: Parameters<typeof buildRequestBody>[1] extends infer T ? Partial<T> : never = {}, opts: ResolveOptions = SMOKE) {
	const route = resolveRoute(feature, opts);
	const { body, dropped, warnings } = buildRequestBody(route, { messages, stream: false, ...extra });
	if (DRY) {
		console.log(`\n--- ${feature} ---\n${JSON.stringify(body, null, 2)}`);
		if (dropped.length || warnings.length) { console.log({ dropped, warnings }); }
		return { route, json: null as any };
	}
	const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
		method: 'POST',
		headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Cursor-Void smoke test' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(route.timing!.totalTimeoutMs),
	});
	const json: any = await res.json().catch(() => ({}));
	if (!res.ok) {
		throw new Error(`${feature}: HTTP ${res.status} ${JSON.stringify(json?.error ?? json).slice(0, 400)}`);
	}
	return { route, json };
}

function summarise(feature: string, route: ReturnType<typeof resolveRoute>, json: any): Result {
	const choice = json.choices?.[0];
	const msg = choice?.message ?? {};
	const problem = checkTurn(route, { finishReason: choice?.finish_reason, content: msg.content, toolCalls: msg.tool_calls, returnedModel: json.model });
	const u = json.usage ?? {};
	const allowed = route.provider!.order;
	// OpenRouter names the provider ("Google", "Amazon Bedrock"); compare slug families, not substrings.
	const providerOk = !json.provider || allowed.some(p => slugFamily(p) === slugFamily(String(json.provider)));
	const detail = `model=${json.model} provider=${json.provider ?? '?'} effort=${route.effort ?? '-'} tokens in/out/reasoning=${u.prompt_tokens}/${u.completion_tokens}/${u.completion_tokens_details?.reasoning_tokens ?? 0} cost=$${u.cost ?? '?'}${problem ? ` PROBLEM=${problem.kind}` : ''}${providerOk ? '' : ' UNEXPECTED-PROVIDER'}`;
	return { name: feature, ok: !problem && providerOk && String(json.model).startsWith(route.model), detail };
}

const tools = [{
	type: 'function',
	function: {
		name: 'get_build_status',
		description: 'Returns whether the project build passes.',
		parameters: { type: 'object', properties: {}, additionalProperties: false },
	},
}];

async function main() {
	// 1. Ember everyday agent turn (auto tool choice)
	{
		const { route, json } = await call('agent', [{ role: 'user', content: 'Reply with the single word: ready' }]);
		if (json) { results.push(summarise('agent (Ember)', route, json)); }
	}
	// 2. Ember Ask
	{
		const { route, json } = await call('ask', [{ role: 'user', content: 'What is 2+2? Answer with a number.' }]);
		if (json) { results.push(summarise('ask (Ember)', route, json)); }
	}
	// 3. Qwen edit (no reasoning param, no response_format)
	{
		const { route, json } = await call('edit', [
			{ role: 'system', content: 'You rewrite code. Output only the new code.' },
			{ role: 'user', content: 'Rename variable x to total:\nlet x = 1;\nconsole.log(x);' },
		]);
		if (json) { results.push(summarise('edit (Qwen)', route, json)); }
	}
	// 4 + 5. Helium tool-call round trip with reasoning_details replay
	{
		const first: ChatMessage[] = [{ role: 'user', content: 'Check the build status with the tool, then tell me in one sentence whether it passes.' }];
		const { route, json } = await call('deepFixer', first, { tools, toolChoice: 'required' }, { ...SMOKE, effort: 'low' });
		if (json) {
			results.push(summarise('deepFixer turn 1 (Helium, forced tool call)', route, json));
			const m = json.choices?.[0]?.message ?? {};
			const calls = m.tool_calls ?? [];
			if (!calls.length) {
				results.push({ name: 'deepFixer turn 2', ok: false, detail: 'Helium did not call the tool' });
			} else {
				const history: ChatMessage[] = [
					...first,
					assistantMessageForHistory(route, { content: m.content ?? '', toolCalls: calls, reasoningDetails: m.reasoning_details }),
					...calls.map((c: any) => ({ role: 'tool' as const, tool_call_id: c.id, content: JSON.stringify({ passes: true }) })),
				];
				const second = await call('deepFixer', history, { tools }, { ...SMOKE, effort: 'low' });
				const r = summarise('deepFixer turn 2 (Helium, reasoning_details replayed)', second.route, second.json);
				r.detail += ` replayed_reasoning_details=${Array.isArray(m.reasoning_details) ? m.reasoning_details.length : 0}`;
				results.push(r);
			}
		}
	}

	if (DRY) { return; }
	console.log('\nCursor-Void live smoke test');
	for (const r of results) { console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}\n      ${r.detail}`); }
	const failed = results.filter(r => !r.ok).length;
	console.log(`\n${results.length - failed}/${results.length} passed`);
	process.exit(failed ? 1 : 0);
}

main().catch(e => { console.error('FAIL ', e.message); process.exit(1); });
