# Cursor-Void master plan

**Updated:** 2026-12-27
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`
**Branch:** `void-src` → `phase/00-cursor-void`
**Supersedes:** `_plan.txt` (the text export of the original research doc). `docs/HANDOFF.md` stays the log of what code has landed; where this plan and the repo disagree, the repo wins.

---

## 1. Executive summary

- Cursor-Void is a personal Windows 11 code editor built by forking the **legacy** branch of `voideditor/void` (VS Code 1.99.3, Electron 34.3.2). It is the only product this plan covers.
- The 2026 reference IDE (Cursor, now sold as Grok Build) is used only as a specification: its features, modes, config formats and shortcuts are what the fork copies. The fork also keeps the classic Cmd+K inline edit that the reference removed.
- The fork reads the user's existing `~/.cursor/` and `~/.agents/` folders in place, so rules, skills, subagents, hooks and MCP servers work without migration. Settings that only the fork should see live in `~/.cursor-void/` and project `.cursor-void/`.
- Models have three fixed roles: Muse Ember 1.1 runs the everyday agent, Qwen3 Coder 30B writes every patch, and Gemini Helium handles Plan, Debug and escalations. All three run through OpenRouter only: there are no local models, and Tab autocomplete is removed (2026-12-20).
- Of 42 reference features (the original 41 plus background agents), 3 are done (Cmd+K and checkpoints from legacy Void, and the agent panel shortcuts added on 2026-12-21), 3 more are partly there in legacy Void, and Phase 0–1 work has added partial versions of 5 (project rules, user rules and `AGENTS.md`, MCP config, `.cursorignore`, the usage panel). Tab is not counted, since it is removed.
- **The app builds** (Phase 0, `5bedbca`: Spectre libraries and the Windows SDK installed, `Cursor.exe` produced). A 2026-12-27 review watched one live Agent chat, then opened the usage panel and saw the logged row.
- **Helium config added: yes. Helium routing written and tested: yes. Router enforced in the app: partly.** Since 2026-12-21 the app sends chat, Apply, Cmd+K and commit messages through the router (97 router tests pass), but there is no Plan/Debug mode or subagent tool yet, so nothing reaches Helium at runtime.
- **Phase 0 is closed. Phase 1 gate passed 2026-12-27 afternoon** (Section 8). Owner decision that day: do not add the remaining MCP servers; Phase 1 MCP is the seven servers that already list tools. Defects 19, 22, and 27 are fixed. The live smoke test passed 5/5 on your key (2026-12-21). DEBUG closeout landed 2026-12-27 (`4e83f8c` / `17f718b`).
- Latency is planned end to end (Section 3.8): adaptive thinking effort, patches as small search/replace blocks, parallel tool calls and edits, a slimmer prompt, health-aware routing and streaming, with p50 targets the usage panel measures.
- OpenRouter research changed the wiring: Ember's reasoning is always on and defaults to maximum effort, so every Ember request must set a lower effort; Ember accepts only automatic tool choice; Helium must avoid its slow flex and costly priority endpoints; and Qwen must go to Amazon Bedrock without reasoning or JSON-format parameters (Section 3).
- Of the defects in Section 7.3, items 1–27 are recorded fixed after later runs, including item 27 on 2026-12-27. Item 11 remains applied to read, list, file search, and text search; edit, create, and delete tools are still to check.
- The build runs in six phases (0–5), each ending in a gate you can test on your PC. Phase 1's gate requires usage and cost logging before any heavy OpenRouter use.

---

## 2. Product definition

Cursor-Void is one runtime: a fork of legacy Void, rebranded and extended until it matches the reference IDE's 2026 feature set on Windows 11 x64. It is not a companion to, plugin for or bridge into the reference IDE. The reference product appears in this plan only to say which behaviour to copy.

**Why legacy Void.** Void's `main` branch is now a different product (an MIT-licensed agent-swarm desktop app with no code editor). The VS Code-based editor is frozen on the `legacy` branch, which remains Apache-2.0 on top of VS Code's MIT code. Legacy Void already has Tab, Cmd+K, chat, an agent with tools, checkpoints, MCP and 16 model providers, which saves months of work.

**Naming (parody note).** The app's display name is "Cursor", because the original Cursor product has been renamed. Every internal identifier is different so the fork can run beside any other editor on the same PC: application name `cursor-void`, data folder `~/.cursor-void`, Windows install folder `%APPDATA%\Cursor Void`, URL scheme `cursor-void://`, terminal command `cursor-void`. The build is for personal use on one PC and is never published or shared under the Cursor name, because the name and logo are someone else's trademarks.

**Persona.** The Jarvis persona applies to chat replies only. Code, code comments, commit messages and pull-request text stay plain.

**Out of scope.** macOS and Linux builds; cloud agents on remote VMs; hosted git; team features (team rules, SCIM, marketplace administration); any feature that needs the reference vendor's servers. Each of these has a local substitute or is omitted (Section 5).

---

## 3. Model stack

### 3.1 Roles

The fork uses three model roles, all through OpenRouter. The roles are not interchangeable: each one is chosen for a job, and `modelRouting.ts` enforces it. The one exception is a manual override: Ctrl+/ switches the current chat's agent model between Ember and Helium (Phase 2; the router needs an override option for it).

```text
Everyday:  Muse Ember 1.1   → agent loop, Ask, helper subagents, auto-review, compaction, instructions to Qwen
Code:      Qwen3 Coder 30B  → all patch text (edits, Apply, Cmd+K, coder subagent)
Hard:      Gemini Helium    → Plan, Debug, deep-fixer escalations (Qwen still writes the patch)
```

No Tab autocomplete and no local models. OpenRouter has no fill-in-the-middle mode (no model accepts a `suffix`), and Tab would have fired on every pause in typing against the $50 ceiling, so it was removed rather than moved.

### 3.2 What OpenRouter says about each model (checked 2026-12-20)

These facts come from OpenRouter's model catalog and per-endpoint data, and they drive every wiring rule below. The fixture `tests/fixtures/openrouter-catalog-2026-12-20.json` holds the morning snapshot. A live recheck later the same day matched it except for one change: **Helium's Vertex US endpoint was no longer listed.** The router still works without it (tested), and keeps it in the order list in case it returns. An evening recheck of Qwen's hosts found two more changes: Bedrock is now faster (0.56 s to first token, 127 tok/s) and SiliconFlow is marked **provisional**, so OpenRouter only uses it if provisional providers are allowed in your account's privacy settings. The router keeps the morning's slower speeds for its timeouts, which only makes them more generous, and Qwen works on Bedrock alone either way.

| | Muse Ember 1.1 | Gemini Helium | Qwen3 Coder 30B A3B |
|---|---|---|---|
| OpenRouter id | `meta/muse-ember-1.1` | `google/gemini-helium` (never `:batch`) | `qwen/qwen3-coder-30b-a3b-instruct` |
| Version (permaslug) | `meta/muse-ember-1.1-20261208` | `google/gemini-helium-20261218` | same as id |
| Context | 1,048,576 | 1,048,576 | 262,144 |
| Max output | 524,288 on Vertex, 943,718 on Meta | 65,536 | 235,929 |
| Price per 1M in / out | $0.07 / $0.35; cache read $0.002 | $1.50 / $7.50 standard; cache read $0.075; reasoning billed as output | $0.15 / $0.60 on Bedrock; $0.07 / $0.28 on SiliconFlow |
| Reasoning | **Always on; default effort `max`**; efforts max…minimal | Always on; default `medium`; efforts xhigh…minimal (`xhigh` is mapped down to `high`) | None (do not send `reasoning`) |
| `tool_choice` | **`auto` only** on both endpoints | auto, required, function (`none` missing on AI Studio) | all |
| Endpoints | Google Vertex: no prompt retention, 338 tok/s p50. Meta: retains 30 days, moderated, 197 tok/s | Vertex global $1.50 (no retention, 1.5 s p50); Vertex US $1.65 (missing at the recheck); AI Studio $1.50 (retains 55 days); AI Studio flex $0.75 (about 6.3 s p50 latency); priority $2.70 on both | Amazon Bedrock: no retention, about 1 s latency, 97 tok/s, no `response_format`. SiliconFlow: fp8 quantised, retains prompts, 24 tok/s |
| Tool-call error rate (OpenRouter, 2026-12-20) | 0.03% | 0.49% | 0.39% |

Helium costs about 21 times Ember per token, which is why it is limited to Plan, Debug and escalation and why the usage panel comes first.

### 3.3 Wiring rules

The router (`void-src/src/vs/workbench/contrib/void/common/modelRouting.ts`) turns a feature into a complete OpenRouter request. Its rules follow directly from 3.2:

1. **Always send an explicit reasoning effort to Ember.** Its reasoning cannot be switched off and defaults to `max`, so a request without an effort would make every agent step think at maximum. Defaults: Agent `medium` on the first step after your message and `low` on steps after successful tool results (adaptive effort, Section 3.8), Ask and subagents `low`, auto-review and compaction `minimal`.
2. **Always send `max_tokens`.** Legacy Void's OpenRouter path sent none; the app now sends the route's value through `buildRequestBody`. Reasoning tokens count against `max_tokens`; if reasoning uses it all, the reply is empty with `finish_reason: "length"`. Helium routes use the full 65,536.
3. **Send `reasoning_details` back unchanged.** On Ember and Helium, each assistant turn's `reasoning_details` array is kept in history in order during tool loops (OpenRouter's "Preserving Reasoning"). Gemini models rely on these thinking signatures for multi-turn function calling. Legacy Void kept only the reasoning text; the app now stores `reasoning_details`, but it keeps only the last streamed chunk (Section 7.3, item 20).
4. **Never send `reasoning` or `response_format` to Qwen.** It has no reasoning control and Bedrock lacks `response_format`, so edits use Void's existing text search/replace format, not JSON.
5. **Never force a tool on Ember.** It accepts `tool_choice: auto` only. When the app must force a step (the escalation backstop), it calls Helium directly with a forced function call, which Helium supports. `tool_choice: "none"` is replaced by sending no tools.
6. **Pin providers and require parameter support.** Every request sets `provider.require_parameters: true` and sends only parameters every allowed endpoint supports. Otherwise a provider silently ignores them. If no provider qualifies, OpenRouter returns 503 "no available model provider that meets your routing requirements"; that is a request bug, so it is not retried (rule 7).

| Model | `provider` settings | Why |
|---|---|---|
| Ember | `order: ["google-vertex/global", "meta"]`, fallbacks on | Vertex keeps no prompts and is faster; Meta keeps prompts 30 days |
| Helium | `order: ["google-vertex/global", "google-vertex/us", "google-ai-studio"]`, fallbacks **off**, `ignore` the flex and both priority endpoints, `max_price: {prompt: 2.00, completion: 10.00}` | A base slug like `google-ai-studio` also matches its flex and priority variants, so they must be ignored explicitly; flex is too slow for live work and priority costs 1.8 times as much. The price cap sits between standard ($1.50–1.65) and priority ($2.70) pricing as a second guard; it is not set at exactly $1.65 because OpenRouter's $1.65 rounds to 1.6500000000000001 and could exclude Vertex US |
| Qwen | `order: ["amazon-bedrock/us-west-2", "siliconflow/fp8"]`, fallbacks on, for outputs up to 8,192 tokens (Cmd+K); **Bedrock only** for longer outputs (edit, Apply, coder subagent) | Bedrock is 4 times faster and keeps no prompts. At SiliconFlow's 24 tok/s a 32K-token Apply would take over 20 minutes, so long outputs never fall back to it |

A **strict privacy** setting (off by default) switches every model to zero-retention endpoints only (`zdr: true`): Ember and Qwen then have one endpoint each and no fallback, and Helium uses Vertex only (one endpoint while Vertex US is missing).

7. **Handle OpenRouter's failure modes.** Retry 408, 429, 502 and 503 honouring `Retry-After`, at most 3 attempts in total; retry 402 only for the in-flight budget case; never retry the routing-requirements 503 from rule 6. A mid-stream error arrives after HTTP 200 and stops failover, so the turn restarts from the last checkpoint. Log cost by the model the response names, since a fallback may have answered.

8. **Keep prompts cache-friendly.** Ember and Helium cache automatically (Ember's cache reads cost $0.002 per 1M). The system prompt, rules and tool list go first and stay stable between turns; the changing parts go last. The tool list never changes mid-conversation, even when MCP tools load on demand (Section 3.8).

9. **Timeouts fit each route, and only the router retries.** Each route gets three limits from its model, `max_tokens` and the slowest endpoint it may use: 60 s for the response to start; an idle limit (120 s for Ember and Helium, which can think silently; 45 s for Qwen), where OpenRouter's SSE keep-alive comments count as activity; and a total limit long enough for a full answer at half that endpoint's typical speed, always with room for one full idle window. Totals: Ember 3–4 minutes, Helium 15.6 minutes, Qwen 6.6–12.4 minutes. The OpenAI SDK client gets `maxRetries: 0` and the route's total limit (Section 7.3, item 16). Retries wait 1 s, then 2 s, honour `Retry-After` up to 30 s and stop after 3 attempts.

10. **Switches never mix state.** A conversation stays on the provider family that answered its last turn (`stickyProvider`), reordering only endpoints already allowed. Stored `reasoning_details` are tagged with the model and provider that produced them and are dropped when the next request goes to a different model (Ctrl+/, Plan to Agent, soft-mode downgrade) or provider. One writer at a time: escalation waits for the current turn to end, `deep-fixer` is read-only, and Qwen applies one patch per file at a time.

### 3.4 Routing table

| Feature | Model | Effort | `max_tokens` |
|---|---|---|---|
| Agent loop | Ember | medium on your turn; low after successful tools; medium after a failed tool | 16,384 |
| Ask | Ember | low | 8,192 |
| Helper subagents (`fast`, `inherit`) | Ember | low | 16,384 |
| Auto-review classifier | Ember | minimal | 1,024 |
| Context compaction | Ember | minimal | 8,192 |
| Commit messages (Void's SCM feature) | Ember | low | 2,048 |
| Plan | Helium | high | 65,536 |
| Debug | Helium | medium | 65,536 |
| deep-fixer (escalation) | Helium | high | 65,536 |
| Agent edit tool | Qwen | — | 16,384 |
| Apply | Qwen | — | 32,768 |
| Cmd+K | Qwen | — | 8,192 |
| coder subagent | Qwen | — | 16,384 |

No separate router service or proxy is needed: OpenRouter is the single endpoint, and this table plus the rules above is the whole router. A subagent file's `model:` value maps onto the table: `fast`, `inherit`, no value or the Ember id → Ember; `google/gemini-helium[effort=…]` or the `deep-fixer` name → Helium; the Qwen id → coder. Any other model, or any `:batch` id, is refused, including on `deep-fixer`.

Budget (set 2026-12-20): **strict $50 monthly ceiling, alert at 80% ($40).** Spending from this app cannot pass $50:

- Before each request, the router works out its worst possible cost: prompt tokens at the model's price cap plus `max_tokens` at the output cap (reasoning is billed as output and counts toward `max_tokens`). It refuses the request if that could cross $50.
- Every model has an OpenRouter `max_price` cap (Ember $0.10 / $0.50, Helium $2.00 / $10.00, Qwen $0.20 / $0.80 per 1M), which OpenRouter enforces, so the worst case is a true bound even if endpoints are repriced.
- Requests in flight at the same time (parallel agents) reserve their worst-case cost until their real cost is logged, so two requests can't both slip under the line.
- The check fails closed: if this month's spend can't be read (the usage figure hasn't loaded, or is invalid), every request is refused rather than sent unchecked.
- At $50, every request stops, escalations included, until the month resets.
- A server-side backstop: set the OpenRouter key's credit limit to $50 with a monthly reset. OpenRouter then refuses requests itself (402, `openrouter_key_limit`), which the router treats as a stop, not a retry. OpenRouter's month is the UTC month, so the usage panel uses the UTC month too and reads the key's monthly usage from `/api/v1/key` as the source of truth.

These are the router's defaults (`DEFAULT_BUDGET`); the settings page can change them. A soft mode (`ceiling: "soft"`) keeps the earlier behaviour, where Plan and Debug drop to Ember at $50 and everything else continues.

### 3.5 Edit pipeline

The brains models never write patch text. When the agent decides to change a file, its edit tool takes a file path and a plain-language instruction. Qwen writes the change in Void's search/replace format, and Void's Apply machinery streams it into the editor as a red/green diff.

**Open decision:** edits of only a few lines could skip the Qwen hop and go straight through Fast Apply to save one call per edit (Section 12).

### 3.6 Escalation to Helium

When a fix proves too hard for Ember, the problem goes to the `deep-fixer` subagent on Helium. Helium returns a root cause, an exact fix plan and a check command, and Qwen writes the fix.

| Status label | State on 2026-12-21 |
|---|---|
| **Helium config added** | **Yes.** The escalation pack (`rules/escalate-to-helium.mdc`, `agents/deep-fixer.md`, `skills/escalate/SKILL.md`) is in `_escalation/.cursor-void/` and `void-src/.cursor-void/` (both checked), and reportedly in the user's `~/.cursor-void/` (not checked: that folder is not connected). `rulesService` loads `~/.cursor-void/rules` when the fork runs. |
| **Helium routing written and tested** | **Yes, as a module.** `modelRouting.ts` routes Plan, Debug and deep-fixer to Helium with the rules above; 97 offline tests pass against the OpenRouter catalog. |
| **Helium routing enforced in the app** | **Partly (2026-12-21).** The router now drives every OpenRouter request from chat, Apply, Cmd+K and commit messages. But `ChatMode` is still `normal \| gather \| agent`, there is no Task/subagent tool to invoke `deep-fixer`, and `escalationService` does not exist, so nothing reaches Helium yet. |

Escalation will be **soft** once subagents land in Phase 2 (the always-on rule tells the agent when to call `deep-fixer`). It becomes **hard** in Phase 3, when `escalationService` counts failures and calls Helium itself with a forced function call. Ember cannot be forced to call a tool (rule 5), which is why the backstop calls Helium directly. The triggers and limits are in Appendix B.

### 3.7 Verification

| Check | How | Status |
|---|---|---|
| Routing logic | `node --experimental-strip-types --test tests/modelRouting.test.ts` from the CURSOR-VOID folder: 97 tests covering every route, every parameter and tool-choice combination against every reachable endpoint, provider eligibility, price caps, provider drift, efforts, the strict budget ceiling (including a 20,000-request simulated month, parallel requests and failing closed when spend is unknown), timeouts, retries, provider stickiness, reasoning replay across model and provider switches, a route for every model-using Void feature, and the removal of Tab | Passing (97/97). Thirty-one deliberate faults were each caught by the suite |
| Type safety | `tsc --strict` on the module and tests | Passing |
| Live calls | `tests/liveSmoke.ts` with `OPENROUTER_API_KEY` set: one request per role plus a Helium tool-call round trip that replays `reasoning_details`; prints model, provider, tokens and cost. Each request has the route's timeout, and the host is checked by provider family (OpenRouter reports Vertex as "Google") | **Passed 5/5 on 2026-12-21** (`docs/liveSmoke-output.txt`); all five calls together cost about $0.001. It sends non-streaming requests, so it proves the routing, hosts and reasoning replay, but not the app's streaming path (defect 20) |
| In-app routing | Every call in the usage log shows the expected model and provider | 2026-12-27: one live Agent chat logged model `meta/muse-ember-1.1` and provider `Google`. Other features not re-run this chat. Part of the Phase 1 gate |

### 3.8 Latency

Where time goes, and what the plan does about each. Speeds are OpenRouter's p50 figures from 2026-12-20.

| Source of delay | Size today | What the plan does | Where |
| --- | --- | --- | --- |
| Thinking before answering | Biggest cost in the agent loop: at medium effort Ember can spend up to half of a 16K budget thinking (up to about 24 s at 338 tok/s) | **Adaptive effort:** medium on the first step after your message, low on steps that only react to successful tool results, back to medium after a failed tool. Plan stays high and Debug medium, as you chose | `agentStepEffort` in the router (tested); Phase 2 |
| Writing patches | A whole-file rewrite of a 500-line file is about 6,000 tokens, about 47 s on Bedrock | Qwen writes search/replace blocks only (Fast Apply), typically a few hundred tokens, about 2–6 s; whole files only for new files | Phase 2 |
| Round trips per task | One tool per turn means one model call per file read | Several tool calls per turn; read-only ones run in parallel (up to 8); patches to different files run in parallel (up to 4) | `PARALLEL` in the router; Phase 2 |
| Prompt size | 1,828 skill descriptions would add about 55,000 tokens; 13 MCP servers add every tool schema to every request | At most 15 skills per request. MCP tools load on demand without breaking the cache: the `tools` list stays fixed for the whole conversation (core tools plus `load_tools` and a `call_mcp_tool` proxy), `load_tools` returns the requested schemas as a tool result, and the model then calls them through `call_mcp_tool`. Prompt order stays stable so the prefix is cached | Phase 2 |
| A slow or overloaded host | Hosts slow down for minutes at a time | **Health-aware routing:** a host whose last 20 samples for that model show a p90 over 3 times its normal first-token figure (and at least 4 s) moves to the back of the order and loses stickiness, so its stored reasoning is not replayed elsewhere. It needs at least 5 samples and never adds or removes a host. A sample is the time to the first streamed data (thinking, text or a tool call; keep-alive comments don't count), kept per host and model, because Google Vertex serves both Ember and Helium. Requests that think at medium or above are not sampled, since a long think is not a slow host; so Ember and Qwen are covered, while Helium relies on OpenRouter's own failover | `healthAwareOrder`, `healthSample` in the router (tested); Phase 1 |
| Waiting for a full answer | — | Every route streams, so text appears as it is written | Router default (tested) |
| Extra steps before running a command | The auto-review classifier adds a model call before each command | Skipped for commands on your allowlist | Phase 2 |
| Compaction | Summarising a long chat blocks the next turn | Starts in the background at 70% of the context. The summary replaces only the messages it covers; every message sent while it ran is kept after it | Phase 2 |
| First request after launch | DNS and TLS setup adds a few hundred milliseconds | The app calls OpenRouter's `/api/v1/key` at startup, which the usage panel needs anyway, and reuses that connection | Phase 1 |
| Retries | — | 1 s then 2 s, at most 3 attempts, no SDK retries on top, no retry on a request that can never succeed (Section 3.3, rules 7 and 9) | Router (tested) |

Targets (p50, measured by the usage panel from Phase 1; adjust after a week of real use):

- Agent step after a tool result: first streamed output (thinking or text) within 2.5 s, step finished within 6 s.
- Cmd+K: first text within 1.5 s.
- Fast Apply patch of a typical change: finished within 6 s.
- Plan and Debug on Helium: no target yet. Whether OpenRouter streams Helium's thinking as it happens (so something shows within seconds) or only its answer is still unknown: the live smoke test doesn't stream, so the app's usage log will answer it after defect 20 is fixed; there is no total target, since thinking time depends on the problem.

Not used: OpenRouter's `preferred_max_latency` and `preferred_min_throughput`. They demote slow hosts on OpenRouter's side, but the docs don't say how they combine with the fixed `order` the router sends, so the router steers around slow hosts itself from the app's own measurements.

## 4. Legacy Void baseline

These features ship in the fork on day zero, before any Cursor-Void work. They live in `void-src/src/vs/workbench/contrib/void/`.

| Area | What exists | Main files |
|---|---|---|
| Providers | 16, including OpenRouter, Ollama, Anthropic, OpenAI, Gemini, DeepSeek, Groq, Mistral, xAI, LM Studio, vLLM and any OpenAI-compatible endpoint | `common/voidSettingsTypes.ts`, `electron-main/llmMessage/` |
| Model per feature | Autocomplete, Chat, Ctrl+K, Apply and SCM (commit messages) each choose their own model | `common/voidSettingsTypes.ts` (`featureNames`) |
| Tab | Fill-in-the-middle completions, off by default (`enableAutocomplete: false`). Removed in this fork | `browser/autocompleteService.ts` |
| Cmd+K | Inline edit on a selection with a streamed diff | `browser/quickEditActions.ts` |
| Apply | Fast Apply (search/replace blocks) and Slow Apply (rewrite), streamed diffs | `browser/editCodeService.ts` |
| Chat modes | `normal`, `gather` (read-only tools), `agent` (all tools) | `ChatMode` in `common/voidSettingsTypes.ts` |
| Agent tools | Read, list, tree, path and content search, lint errors, edit, rewrite, create, delete, run command, persistent terminals | `common/prompt/prompts.ts`, `browser/toolsService.ts` |
| Approvals | Auto-approve toggles for edits, terminal and MCP tools | `GlobalSettings.autoApprove` |
| Checkpoints | Restorable checkpoint before every message | `browser/chatThreadService.ts` |
| MCP | Client in the Electron main process | `common/mcpService.ts`, `electron-main/mcpChannel.ts` |
| Rules | `.voidrules` per workspace folder plus an AI-instructions setting | `browser/convertToLLMMessageService.ts` |
| Other | Lint errors fed to the agent, commit-message help, VS Code extension import, auto-update | `_markerCheckService.ts`, `voidSCMService.ts`, `extensionTransferService.ts` |

---

## 5. Feature parity matrix

The status column uses six values: **Legacy** (already in the fork base), **Done** (finished on this branch), **Done (partial)** (landed on this branch, see Section 7.2), **Phase N** (planned), **Omit / local** (left out or replaced by a local substitute), and **Removed** (dropped by your decision). Rows with a partial status also carry the phase that finishes them.

| # | Reference feature | Status | Remaining work |
|---|---|---|---|
| 1 | Tab: multi-line edits, next-edit jump, cross-file, snooze, per-language off | Removed (2026-12-20) | Brains are OpenRouter only, OpenRouter has no fill-in-the-middle mode, and Tab's request volume would eat the $50 ceiling. Void's autocomplete code is deleted (Section 7.3, item 17) |
| 2 | Cmd+K inline edit (classic; fork keeps it) | Legacy | Restyle prompt bar |
| 3 | Agent side panel (Ctrl+I, Ctrl+L) | Done (2026-12-21, `19e275c`) | None; Ctrl+I, Ctrl+L, Ctrl+E and Ctrl+Shift+L are bound (not yet seen in the running app) |
| 4 | Modes: Agent, Ask, Plan, Debug, custom | Legacy (partial) → Phase 2 | Map `gather` to Ask; add Plan and Debug on Helium; skill-backed custom modes; Shift+Tab rotation |
| 5 | Checkpoints and restore | Legacy | None |
| 6 | @-mentions beyond files and folders | Legacy (partial) → Phase 2 | Terminals, past chats, commits, branches, browser, rules |
| 7 | MCP via `mcp.json` | Done (partial) → Phase 1 | Config load is done. `${/}` is interpolated. `envFile` loads in `mcpChannel.ts`. Phase 1 lists tools on the seven servers that already work. slack, airtable, klaviyo, stripe, resend, and mc-iclone8-mcp stay deferred (owner, 2026-12-27). Per-tool allowlist remains Phase 3 |
| 8 | Project rules (`.mdc`, four apply types) | Done (partial) → Phase 1 | @-mention rules; fix Section 7.3, item 18 (Windows line endings). Agent-selected rules are done |
| 9 | User rules and `AGENTS.md` | Done (partial) → Phase 1 | Paste your user rules into the User rules field once; make nested `AGENTS.md` loading cheaper (Section 7.3, item 25). The field and nested loading are done |
| 10 | Skills (`SKILL.md`, `/` menu, scripts) | Phase 2 | Skills service plus retrieval index for 1,800+ skills |
| 11 | Subagents (Explore, Browser, custom) | Phase 2 | Task tool, isolated context, `model` and `readonly` fields |
| 12 | Hooks (21 events) | Phase 3 | Hook runner; 19 events fire, the 2 Tab events are accepted but never fire (Appendix C) |
| 13 | Commands (`.cursor/commands/*.md`) | Phase 2 | `/` menu entries |
| 14 | Run modes: Auto-review, Allowlist, Run Everything | Legacy (partial) → Phase 3 | Extend auto-approve; Ember as the review model |
| 15 | `permissions.json` | Phase 3 | Loader and precedence rules |
| 16 | Sandbox and `sandbox.json` | Phase 5 | Windows restricted runner with path and network policy |
| 17 | `.cursorignore` and default ignores | Done (partial) → Phase 1 | Fix matching (Section 7.3, items 7, 8 and 19); edit, create and delete tools still to check it |
| 18 | Worktrees, `/worktree`, `/best-of-n` | Phase 4 | Worktree manager and setup scripts |
| 19 | Queued messages and steering | Phase 2 | Queue UI; Enter queues, Ctrl+Enter sends now |
| 20 | Side chats (`/side`, `/btw`) | Phase 4 | Forked thread |
| 21 | `/goal` long-running objective | Phase 4 | Goal state and loop |
| 22 | Built-in browser tool | Phase 4 | Embedded browser view or Playwright MCP |
| 23 | Canvases | Phase 5 | Webview for agent-built React |
| 24 | Agent Review and `BUGBOT.md` | Omit / local → Phase 4 | Local `/review` over `git diff` |
| 25 | Plugins | Omit / local → Phase 5 | Local plugins folder loader |
| 26 | Context meter and compaction | Phase 2 | Token meter, auto-summary, `preCompact` hook |
| 27 | Voice dictation (Ctrl+Shift+Space) | Phase 5 | Local Whisper |
| 28 | Ask-questions tool, image input, web search | Phase 2 | New tools |
| 29 | Usage and spending view | Done (partial) → Phase 1 | Built; item 22 fixed. Live 2026-12-27 panel shows TTFT, total time, cost, model, and provider (item 27 fixed) |
| 30 | Conversation search | Phase 2 | Local index; palette on Ctrl+Alt+K |
| 31 | Auto model routing | Omit / local | Routing table covers v1; per-request picking optional in Phase 5 |
| 32 | Command-line agent | Phase 4 | Headless agent command |
| 33 | Image generation tool | Phase 4 | Image model through OpenRouter |
| 34 | Shared transcripts | Omit / local → Phase 4 | Export chat to Markdown or HTML |
| 35 | Design mode | Phase 5 | Annotation overlay in the browser view |
| 36 | Projects (coordinator agent) | Omit / local → Phase 5 | Local coordinator using worktree agents |
| 37 | Voice chat | Phase 5 | Reuse the Jarvis voice stack |
| 38 | MCP install links | Phase 5 | `cursor-void://` link handler |
| 39 | Extension API (`vscode.cursor.mcp.registerServer`) | Phase 5 | Same namespace in the fork |
| 40 | Extension install cooldown | Phase 5 | Setting on the Open VSX gallery |
| 41 | Background and cloud agents on VMs | Omit / local → Phase 4 | Background agents in local worktrees |
| 42 | Hosted git (`/share`, `/new-repo`, origin hosting) | Omit / local | `/new-repo` creates a private GitHub repo with `gh` |

Rows 29 and 31 are reference features with fork-specific designs; the fork's own additions (model routing, escalation) are covered in Section 3.

---

## 6. Config and folder spec

The fork reads the reference IDE's file formats at the same paths, so the user's existing setup works on day one. Fork-only files live under `.cursor-void` so that nothing written for the fork, such as Helium model ids, is picked up by other tools that read `.cursor`. This is isolation, not integration.

| Path | Read by fork | Status | Purpose |
|---|---|---|---|
| `~/.cursor/rules/**/*.mdc` | Yes | Done (Windows line endings fixed, Section 7.3, item 18) | User rules files (`global-core.mdc` today) |
| `<project>/.cursor/rules/**/*.mdc` | Yes | Done | Project rules |
| `~/.cursor-void/rules/**/*.mdc` | Yes, fork only | Done | Escalation rule and other fork-only rules |
| `<project>/.cursor-void/rules/` | Yes, fork only | Done (Section 7.3, item 4) | Project-level fork-only rules |
| `<project>/AGENTS.md` and nested `AGENTS.md` | Yes | Done (nested since `a8e628b`; Section 7.3, item 25) | Project instructions; a nested file applies to files under its folder |
| `~/.cursor/mcp.json`, `~/.cursor-void/mcp.json`, `<project>/.cursor/mcp.json` | Yes, merged in that order | Done | MCP servers; later files override earlier ones by server name |
| `<project>/.cursorignore`, `<project>/.cursor/.cursorignore` | Yes | Wired into read, list, file search and text search; no longer throws, but some patterns match wrongly (Section 7.3, item 19) | Files hidden from AI |
| `~/.cursor/skills/`, `~/.agents/skills/`, project `.cursor/skills/`, plus `.claude` and `.codex` | Planned | Phase 2 | Skills |
| `~/.cursor/agents/`, project `.cursor/agents/`, `~/.cursor-void/agents/` | Planned | Phase 2 | Subagents (`deep-fixer` lives in the fork-only folder) |
| `~/.cursor/commands/`, project `.cursor/commands/` | Planned | Phase 2 | Slash commands |
| `~/.cursor/hooks.json`, project `.cursor/hooks.json` | Planned | Phase 3 | Hooks (PowerShell on Windows) |
| `~/.cursor/permissions.json`, project `.cursor/permissions.json` | Planned | Phase 3 | Terminal and MCP allowlists |
| `.cursor/sandbox.json` | Planned | Phase 5 | Sandbox policy |
| `.cursor/worktrees.json` | Planned | Phase 4 | Worktree setup |
| `~/.cursor/plugins/local/` | Planned | Phase 5 | Local plugins |
| `.voidrules` | Yes (fallback) | Legacy | Kept so old Void projects still work |

**User inventory** (names only, no secrets): one always-on rule (`global-core.mdc`) in `~/.cursor/rules/`; about 35 personal skills in `~/.cursor/skills/` (many are symlinks to Firecrawl skills); 1,828 skills in `~/.agents/skills/`; custom subagents `repo-explorer`, `verifier` and `security-auditor`, all read-only, two using `model: fast`; three hooks (`preCompact`, `stop`, `workspaceOpen`) running PowerShell scripts; 13 MCP servers in `~/.cursor/mcp.json` (voicestudio, slack, Squarespace, gemini-docs, airtable, klaviyo, stripe, figma, sketchfab, constant-contact, unlayer, resend, mc-iclone8-mcp), whose keys stay in that file's `env` entries and are never copied or logged.

---

## 7. Architecture

### 7.1 Pattern

All AI code lives in `void-src/src/vs/workbench/contrib/void/`. Services that only read config or shape prompts live in `common/` or `browser/`. Services that spawn processes, open databases or make heavy network calls live in `electron-main/` behind an IPC channel, following Void's `sendLLMMessageChannel.ts` and `mcpChannel.ts`. The React and Tailwind UI lives in `browser/react/src/`. The new config loaders on this branch share path constants from `common/cursorConfigPaths.ts` and register as eager singletons imported from `browser/void.contribution.ts`.

### 7.2 Landed on this branch (Phase 0–1, partial; updated at the 2026-12-21 gate review)

| File | What it does | Verified in repo |
|---|---|---|
| `product.json` | Display name Cursor, `cursor-void` ids, `.cursor-void` data folder, `Cursor Void` install folder, `cursor-void://`, Open VSX gallery | Yes |
| `common/cursorConfigPaths.ts` | Shared folder and file-name constants | Yes |
| `common/rulesService.ts` | Loads `.mdc` from `~/.cursor/rules`, `~/.cursor-void/rules`, each project's `.cursor/rules` and `.cursor-void/rules`; reads `AGENTS.md` at each folder root and in nested folders; applies `alwaysApply`, glob and agent-selected rules | Yes; see defects 18 and 25 |
| `common/cursorIgnoreService.ts` | Default ignores plus `.cursorignore` (root and `.cursor/`); checked by read, list, file search and text search | Yes; see defect 19 |
| `common/mcpService.ts` | Merges three `mcp.json` files; interpolates `${env:…}`, `${userHome}`, `${workspaceFolder}`, `${workspaceFolderBasename}` | Yes |
| `browser/convertToLLMMessageService.ts` | Adds rules and `AGENTS.md` to the system prompt, keeping `.voidrules` as a fallback | Yes |
| `browser/toolsService.ts` | Applies `.cursorignore` to read, list and search tools; adds `fetch_rules` | Yes |
| `.cursor-void/` (repo) | Escalation pack copy | Yes |
| `common/modelRouting.ts` (2026-12-20) | Routing table, provider pinning and stickiness, parameter filtering, effort rules, strict budget ceiling, timeouts and retries, scoped `reasoning_details` replay, turn checks. Pure module, called through `modelRoutingService` | Yes; 97 tests in `tests/` |
| `common/modelRoutingService.ts` (2026-12-21) | Picks the route for chat, Apply, Cmd+K and commit messages; reads the budget; records health samples (chat only); passes stickiness | Yes, from source |
| `electron-main/usageMainService.ts`, `common/usageService*.ts` (2026-12-21) | Polls `/api/v1/key` and `/api/v1/credits` every 3 minutes, logs every request to SQLite, checks the ceiling and reserves worst-case cost before each send | Yes, from source; see defect 22 |
| `browser/usagePane.ts`, `react/src/usage-tsx/UsagePanel.tsx` (2026-12-21) | The usage panel | Yes, from source; not seen running |
| `electron-main/sendLLMMessageChannel.ts`, `llmMessage/sendLLMMessage.impl.ts` (2026-12-21) | Every OpenRouter request built by `buildRequestBody`, gated by the ceiling, with the route's timeout and no SDK retries; reasoning, provider, cost and timings returned | Yes, from source; see defects 20, 22 and 23 |
| `browser/editCodeService.ts`, `browser/voidSCMService.ts` (2026-12-21) | Apply, Cmd+K and commit messages use the router | Yes, from source |
| `common/prompt/prompts.ts` (2026-12-21) | Jarvis persona for chat replies only | Yes |
| `browser/autocompleteService.ts` | Deleted (Tab removed) | Yes |
| `browser/sidebarActions.ts`, `browser/actionIDs.ts` (2026-12-21, `19e275c`) | Ctrl+I agent panel, Ctrl+L side panel, Ctrl+E layout, Ctrl+Shift+L add selection | Yes, from source |

### 7.3 Defects found in landed code (fix first in Phase 1)

Items 1–17 come from reading the code on 2026-12-20. Items 18–25 come from the 2026-12-21 gate review. Items 18 and 19 were confirmed by running the functions themselves on test inputs; the others follow from the source and, for 20, from OpenRouter's reasoning docs. Cursor's fixes for 6–9 and 18–22 (uncommitted on the evening of 2026-12-21) were rechecked the same evening by running them; the status column records what those runs showed, not what the fix claimed.

| # | File | Defect | Effect | Fix | Status (2026-12-21) |
|---|---|---|---|---|---|
| 1 | `rulesService.ts` | `parseMdcFrontmatter` checks `raw.startsWith('---')` without stripping a byte-order mark | A rule saved with a BOM (common for files written by PowerShell) loses its frontmatter, so `alwaysApply: true` is ignored and the rule is silently dropped | Strip a leading `\uFEFF` before parsing | Fixed (`stripBom`); see 18 |
| 2 | `rulesService.ts` | Globs are matched against absolute paths | A typical glob such as `src/**/*.ts` never matches `C:/…/src/a.ts`, so glob rules never attach | Match against the path relative to its workspace folder | Fixed (relative to each workspace folder) |
| 3 | `rulesService.ts` | Rules with only a `description` (agent-selected) are skipped | One of the four rule types is missing | Phase 1: list descriptions to the model and add a `fetch_rules` tool | Fixed (listed to the model, `fetch_rules` tool) |
| 4 | `rulesService.ts` | Project `.cursor-void/rules` is not loaded | The repo copy of the escalation pack has no effect; only the user-level copy loads | Add the project-level fork-only layer | Fixed |
| 5 | `rulesService.ts` | Any file change anywhere in the workspace triggers a full reload of all rules | Extra disk reads on every save in large repos | Reload only when a watched rules path or `AGENTS.md` changes | Fixed (reloads only on rules paths) |
| 6 | `rulesService.ts` | Frontmatter parser is line-based | YAML lists and folded values are read wrongly | Use a YAML parser | Fixed (`mdcFrontmatter.ts`: lists, folded values and Windows line endings; checked by running it) |
| 7 | `cursorIgnoreService.ts` | Patterns without `**` are matched against absolute paths, and plain names use substring matching | `*.log` never matches; `dist/` also matches `redist/`; anchored patterns like `/build` are not anchored | Use gitignore semantics relative to each workspace folder (for example, the `ignore` package) | Fixed (`gitignoreMatch.ts`; `tests/cursorVoidGateBlockers.test.ts`: `*.log`, `dist/` vs `redistribute/`, `/build`) |
| 8 | `cursorIgnoreService.ts` | Regex built from patterns does not escape special characters | A pattern containing `(` or `+` can throw and break `read_file` | Escape before building the regex, or replace with a library | Fixed (`a+b(1).txt` matches literally) |
| 9 | `cursorIgnoreService.ts` | `!` negation is skipped | Re-include patterns do nothing | Support negation | Fixed (negation applied in order; works now that 19 no longer throws) |
| 10 | `cursorIgnoreService.ts` | Watchers are registered but nothing listens for changes, and each reload registers new watchers | Edits to `.cursorignore` are not picked up until folders change; watchers accumulate | Subscribe to file changes for the ignore files only | Fixed |
| 11 | `cursorIgnoreService.ts` | Only `read_file` checks ignores | Search, list, tree and edit tools can still see ignored files | Phase 1: apply to every tool | Fixed for read, list, file search and text search |
| 12 | `mcpService.ts` | `${/}` and `envFile` are not supported; the "no config" error mentions only two of the three paths | Some reference `mcp.json` files will not load as written | Add both; update the message | Fixed (`${/}` in `mcpService.ts`; `envFile` loaded in `mcpChannel.ts`; error lists all three paths) |
| 13 | `product.json` | `licenseName` is `MIT` and `licenseUrl` points at the `main` branch, but `void-src/LICENSE.txt` is Apache-2.0 | The About dialog shows the wrong licence | Set `Apache-2.0` and link to the legacy branch's licence | Fixed |
| 14 | `product.json` | The Windows installer AppIds are unchanged from Void's | An installer build would collide with a real Void install | Generate new GUIDs before the first installer build | Fixed (new GUIDs) |
| 15 | `void-src/AGENTS.md` | Says "After two failed fixes for the same error, stop and ask" and has TBD build commands; it is injected into every chat in this repo | Conflicts with the escalation rule when the fork is used on its own source | Replace the guardrail with the escalation wording and fill in the commands from Section 8 | Fixed in `void-src/AGENTS.md`; the root `AGENTS.md` still has it (24) |
| 16 | `sendLLMMessage.impl.ts` | The OpenRouter client is built with the OpenAI SDK's defaults: 2 automatic retries and a 10-minute timeout; it also reports itself to OpenRouter as "Void" | SDK retries stack on the router's 3 attempts (up to 9 billed requests), and a full Helium answer (up to about 15 minutes) is cut off at 10 | Build the client with `openRouterClientOptions(route)`: `maxRetries: 0` and the route's own timeout; set `X-Title` to Cursor-Void | Fixed (`maxRetries: 0`, route timeout, X-Title Cursor-Void) |
| 17 | `browser/void.contribution.ts`, `browser/autocompleteService.ts`, `common/voidSettingsTypes.ts`, settings UI | Tab autocomplete is still built in: `void.contribution.ts` imports `./autocompleteService.js`, `featureNames` includes `Autocomplete`, and Settings shows the `enableAutocomplete` switch and an Autocomplete model slot. The Ollama and FIM send paths stay reachable | Tab is removed by decision; leftover code could be switched on and send traffic outside the router and the $50 ceiling | Phase 0: delete the import and `autocompleteService.ts`, drop `Autocomplete` from `featureNames` and `enableAutocomplete` from settings and the UI, and leave only OpenRouter in the provider list | Fixed (service deleted, Settings shows OpenRouter only) |
| 18 | `rulesService.ts` (`parseYamlFrontmatterBlock`) | Each frontmatter line is matched with `^key:\s*(.*)$`; `.` doesn't match `\r`, so with Windows line endings (`\r\n`) every scalar key fails. Run on the code: with LF the result is `alwaysApply: true`, `description`, `globs`; with CRLF only `globs` survives | Every rule file saved with Windows line endings loses `alwaysApply` and `description`, so always-on rules never apply. Your own `~/.cursor/rules/global-core.mdc` has CRLF endings | Normalise `\r\n` to `\n` before parsing (rules, `AGENTS.md`, `.cursorignore`), or use a YAML parser; add unit tests with LF, CRLF and BOM+CRLF inputs | Fixed (`mdcFrontmatter.ts`; checked by running it on BOM + CRLF input with a list, and `rulesService` uses it) |
| 19 | `cursorIgnoreService.ts` (`escapeRegExp`, `gitignoreMatch`) | `escapeRegExp` doesn't escape `*`, so the later `\*` replacements never match and patterns with `*` build invalid regexes. Run on the code: `**/node_modules/**`, `**/.git/**`, `*.log`, `dist/` and `src/**/gen` all throw "Invalid regular expression". Patterns without a slash (`*.log`, `dist/`) would also match at the top level | `DEFAULT_IGNORE` starts with `**/.git/**`, so `shouldIgnore` throws for every file in the workspace: `read_file`, folder listing, file search and text search all fail | Escape `*` too, give slash-less patterns gitignore's "any depth" meaning (`(^\|.*/)`), or use the `ignore` package; move the matching into a pure module with unit tests (defaults, `*.ext`, `dir/`, anchored, `!` negation, Windows paths) | Fixed (`gitignoreMatch.ts`; root `.git`, `src/gen`, `dist/`, `?`, `[ab]` in `tests/cursorVoidGateBlockers.test.ts`) |
| 20 | `sendLLMMessage.impl.ts` (`latestReasoningDetails`) | Each streamed chunk's `reasoning_details` replaces the previous ones. OpenRouter's reasoning docs say the full sequence is built by concatenating all chunks in order | The reasoning sent back on the next tool turn is only the last fragment, so Ember's and Helium's tool loops lose their reasoning and Gemini can reject the turn | Merge chunks by `index`: append new items, and for an item with the same index concatenate its `text`, `summary` and `data` strings; add a unit test from a recorded stream | Fixed (`mergeReasoningDetailsChunks`; checked on text, summary and encrypted chunks, and the stream uses it) |
| 21 | `convertToLLMMessageService.ts` (`_chatMessagesToSimpleMessages`) | Stored reasoning is tagged with the model of the route being built now (`resolveRoute(featureFromChatMode(...)).model`), not the model that produced it | The model-switch guard in `buildRequestBody` never fires: once Plan or Debug run on Helium, Helium's reasoning will be replayed to Ember | Save `reasoningModel: route.model` on the assistant message when the reply arrives (`chatThreadService`, `llmDone`) and use that | Fixed (`reasoningModel` on assistant turn; convert uses stored model) |
| 22 | `usageMainService.ts`, `sendLLMMessageChannel.ts` | (a) A finished request's reservation is released at once, but OpenRouter's monthly total is polled only every 3 minutes, so that request's cost is counted nowhere until the next poll. (b) A cancelled request never calls `onFinalMessage` or `onError` (`onAbort` suppresses both), so its reservation is never released | (a) A fast agent loop near $50 can pass the strict ceiling. (b) Every cancel locks its worst-case cost (up to about $0.75 for Helium) until restart, so the panel and the ceiling drift | Keep each finished request's cost (actual, or worst case if unknown or cancelled) in the budget until a poll that started at least 60 seconds after it finished; release the reservation in `_callAbort` | Fixed (`unpolledLedger` clears only entries finished ≥60s before poll start; cancel path unchanged; `tests/cursorVoidGateBlockers.test.ts`) |
| 23 | `sendLLMMessage.impl.ts` | `checkTurn` is never called: a mid-stream error chunk or `finish_reason: "length"` with only reasoning is reported as a normal reply | Cut-off or empty answers look complete; reasoning that used the whole budget is never retried at lower effort | Read `finish_reason` and any `error` field on chunks, run `checkTurn`, and retry once or surface the error | Fixed (`checkTurn` on stream end; one lower-effort retry; `effortOneStepLower` tested) |
| 24 | `CURSOR-VOID/AGENTS.md` (repo root) | Still says "After two failed fixes for the same error, stop and ask" and lists TBD commands | Same conflict as item 15, for chats opened on the repo root | Use the `void-src/AGENTS.md` wording and commands | Fixed (aligned with `void-src/AGENTS.md`) |
| 26 | `ContextUsageMeter.tsx` (popover `absolute bottom-full`), `SidebarChat.tsx` (meter at top of landing input) | Found 2026-12-23 in the dev app (empty thread, landing view): clicking **Context Usage** opens the popover upward, and the chat panel's top edge clips it; only the last row ("Subagent definitions") was visible | The segment and token breakdown can't be read on a new chat, which is when the meter is first seen | Open the popover downward (`top-full`) when there's no room above, or place it in a container that doesn't clip | Fixed (breakdown renders in normal flow at full width instead of `absolute bottom-full` / `min-w-[320px]`; `tests/contextUsage.test.ts` renders it expanded via `defaultOpen`) |
| 25 | `rulesService.ts` (`_collectAgentsMdUnder`, added in `a8e628b`) | Nested `AGENTS.md` loading walks the whole workspace tree on every rules reload (skipping only `node_modules`, `.git`, `out`, `dist`, `.tools`, `build`, `.build`) | On a large repo such as `void-src`, a heavy disk scan at startup and after every rules change, which slows chats | Read only the folders between each open file and its workspace root (Cursor's behaviour), and cache the results | Fixed (root on reload; ancestor dirs per context via `agentsMdPaths.ts`) |
| 27 | `UsagePanel.tsx` | Recent calls shows Time, Feature, Model, Cost, Tokens, TTFT. Found 2026-12-27 by opening the panel after one live OpenRouter Agent chat | Phase 1 gate asks the panel to show total time per role. Provider is in the log and in `UsageLogEntry`, but not on the panel | Add Total and Provider columns from `row.totalMs` and `row.provider` | Fixed (2026-12-27: Recent calls shows Provider and Total; in-app row provider `Google`, TTFT 1581ms, Total 1619ms; `tests/usagePanel.test.ts`) |

### 7.4 Planned services

| Service | Location | Phase | Role |
|---|---|---|---|
| `modelRoutingService` | `common/` | 1 | **Landed** (7.2). Still to add: strict-privacy and effort-override settings, health samples for Apply, Cmd+K and commit messages |
| `usageService` | `electron-main/` + SQLite | 1 | **Landed** (7.2). Still to fix: Section 7.3, item 22 |
| `skillsService` + index | `browser/` + `electron-main/` | 2 | Parses `SKILL.md`, retrieves up to 15 skills per message, serves the `/` menu |
| `subagentService` + Task tool | `browser/` | 2 | Child threads with their own model and tools; makes `deep-fixer` reachable |
| `hookService` | `electron-main/` | 3 | Runs hook commands with JSON in and out, timeouts and exit-code rules |
| `permissionsService` | `browser/` | 3 | Run modes, allowlists, Ember-based auto-review |
| `escalationService` | `browser/` | 3 | Counts triggers per task and calls `deep-fixer` (hard escalation) |
| `worktreeService` | `electron-main/` | 4 | Git worktrees and `worktrees.json` setup |
| `sandboxService` | `electron-main/` | 5 | Windows restricted runner for agent shell commands |

Existing files that change: `common/prompt/prompts.ts` (new tools, mode prompts, edit tool takes an instruction), `common/voidSettingsTypes.ts` (new modes and settings), `browser/chatThreadService.ts` (queue, compaction, hooks, `/goal`), `browser/toolsService.ts` and `terminalToolService.ts` (hooks, permissions, sandbox, ignores), `electron-main/llmMessage/sendLLMMessage.impl.ts` (already uses `buildRequestBody`, `max_tokens` and `usage`; still to do: merge `reasoning_details` chunks (item 20) and apply `checkTurn` (item 23)), `common/modelCapabilities.ts` (OpenRouter reasoning payload now comes from the router), and the React settings and sidebar UI.

---

## 8. Phased roadmap

Each phase ends in a gate: a check you can run on your PC that proves the phase works.

**At each phase gate, run one full debug pass of the plan and the code** before the gate counts as passed. The global Cursor rule `~/.cursor/rules/phase-gate-review.mdc` asks for this in every project. One pass means:

1. Read this plan's phase steps, its gate, and `docs/HANDOFF.md`.
2. List what changed since the last gate (`git log` and `git diff` in both `CURSOR-VOID` and `void-src`).
3. Compare built against planned, step by step: done, partly done or missing; each defect in Section 7.3 fixed or still open; anything built that the plan doesn't mention.
4. Exercise the new code, not just the old tests. Run every changed pure function or code path at least once on realistic input, including Windows line endings (`\r\n`) and Windows paths. A suite that passed before the change proves nothing about the change. The 2026-12-21 review found a crash on every file tool that had passed two "clean" step-gate runs, because those runs only executed the router tests.
5. Check the plan itself: cross-references, counts and status lines.
6. Write the result into this plan (step status, new defects with file, effect and fix, gate result), not only into chat.

In this repo, steps 2 and 4 are enforced by `scripts/gate-check.mjs`. It lists every source file changed since the last passed gate (`docs/gate-ledger.json`) and fails unless each one is covered by a test in `tests/` or by a **pass** row in `docs/gate-checks.md` dated after its last change. A test counts only if it imports the file (mentioning its name is not enough), and a check row whose only evidence is a compile doesn't count, because compiling proves the types, not the behaviour. It also fails on failing check rows and on open Section 7.3 items marked "blocks the gate". The project's `step-gate.mdc` requires it on every debug pass. The first ledger starts at upstream Void (`6703a7d`), because the `.cursorignore` crash came from the Phase 0 commit and was never exercised.

The gate passes only when its criteria are met. Otherwise the pass lists what blocks it, and the next phase waits unless you defer it. This review does not by itself authorize a commit or push; the project's `step-gate.mdc` and your **debug** command still decide that.

### Phase 0 — Build and rebrand

**Status (2026-12-21 gate review): closed**, per `docs/HANDOFF.md` and `void-src` commit `5bedbca`. The build blocker is fixed (Spectre libraries and Windows SDK installed; `.build/electron/Cursor.exe` exists), `product.json` is fixed (items 13–14), the Jarvis persona is in the chat system prompt only, Tab is removed and Settings offers only OpenRouter (item 17). Not done: icons and theme (step 4; `resources/win32/code.ico` is still Void's), moved to Phase 5. Not checked by this review: whether a chat message reached Ember, since the app was not run here.

Done earlier: legacy clone, `product.json` rebrand, Open VSX gallery, escalation pack installed.

Original steps:

1. Fix the build blocker (below).
2. Fix `product.json` licence fields and Windows installer AppIds (Section 7.3, items 13 and 14).
3. Add the Jarvis persona to the chat system prompt only.
4. Icons and a dark theme of your own.
5. Configure one provider: an OpenRouter key (give the key a $50 credit limit with a monthly reset in OpenRouter's key settings). Hide every other provider in Settings, Ollama included, and remove Tab (Section 7.3, item 17).

Build blocker recorded on 2026-12-20:

```text
npm install failed 2026-12-20 in void-src:
  kerberos: MSB8040 Spectre-mitigated libraries (VS 2022 Build Tools)
  Node 22.x used; .nvmrc requires 20.18.2
Fix: HOW_TO_CONTRIBUTE.md → Spectre libs → Node 20.18.2 → npm install → watch → scripts/code.bat
```

In practice: install the "MSVC Spectre-mitigated libs" component for the x64 toolset in the Visual Studio 2022 Installer, switch to Node 20.18.2 (`nvm install 20.18.2` then `nvm use 20.18.2`), delete `node_modules`, and rerun `npm install`.

**Gate:** `npm install` succeeds; `npm run watch` compiles without errors; `.\scripts\code.bat` opens a window titled Cursor whose data goes to `~/.cursor-void`; a short chat message reaches Ember through OpenRouter; Settings shows no Tab switch and no provider except OpenRouter; one extension installs from Open VSX.

### Phase 1 — Config, money and routing

1. Fix the defects in Section 7.3 (items 1–12, 15 and 16, and the items 18–25 found at the 2026-12-21 review; item 17 is done in Phase 0).
2. Usage panel and `usageService`: per-call cost and tokens, today/week/month totals, credit balance, spend by model and mode, the strict $50 monthly ceiling with an alert at 80%, the worst-case check before each request and reservations for requests in flight, using the UTC month and OpenRouter's own monthly usage figure. Opens with Ctrl+Alt+U or a status-bar icon.
3. Wire the router into the app: `modelRoutingService` wraps `modelRouting.ts`; `_sendOpenAICompatibleChat` in `sendLLMMessage.impl.ts` uses `buildRequestBody` for OpenRouter (provider pinning, explicit effort, `max_tokens`); assistant turns store and replay `reasoning_details`; Chat/Agent and commit messages → Ember, Apply and Cmd+K → Qwen. Plan and Debug rows exist but take effect in Phase 2.
4. Run `tests/liveSmoke.ts` once with your OpenRouter key and keep its output in `docs/`.
5. User-rules field in settings; copy the user's existing user rules into it once.
6. Agent-selected rules, @-mention rules and nested `AGENTS.md`.
7. `.cursorignore` applied to every tool.
8. Rebind Ctrl+I, Ctrl+L and Ctrl+E.
9. Latency basics (Section 3.8): stream every response, log time to first token and total time for every request, feed health samples (Section 3.8) back to the router for health-aware routing, and warm the OpenRouter connection at startup.


**Status at the 2026-12-27 gate review** (owner: do not add the other MCPs; close Phase 1 on the servers that already list tools. DEBUG closeout root `4e83f8c`, void-src `17f718b`, ledger `4e83f8c` / `17f718b`. The 2026-12-21 table below is archive.):

| Step | Status |
|---|---|
| 1. Section 7.3 defects | Items 1–27 fixed or recorded fixed in the Status column after later runs. Item 12 `${/}` and `envFile` are in the landed MCP path |
| 2. Usage panel and `usageService` | Built. Defect 22 fixed in `tests/cursorVoidGateBlockers.test.ts`. Live 2026-12-27: one OpenRouter Agent chat wrote **1** `usage_log` row (cost, model `meta/muse-ember-1.1`, provider `Google`, ttft_ms 1581, total_ms 1619). After the item 27 fix, the usage panel Recent calls row shows provider `Google`, TTFT **1581ms**, and Total **1619ms** |
| 3. Router wired into the app | Chat, Apply, Cmd+K and commit messages go through the router. Default brain is Ollama (`brainBackend = 'ollama'`), landed after this plan's OpenRouter-only lock |
| 4. Live smoke test | **Passed 5/5** on 2026-12-21 (`docs/liveSmoke-output.txt`) |
| 5. User-rules field | Done (`a8e628b`) |
| 6. Agent-selected, @-mention rules, nested `AGENTS.md` | Done |
| 7. `.cursorignore` on every tool | Done for read, list, file search and text search; matching covered by `tests/cursorVoidGateBlockers.test.ts` |
| 8. Keybindings | Done (`19e275c`) |
| 9. Latency basics | Streaming, timing logs and the startup key poll done; health samples recorded for chat |

**Gate result (2026-12-27, earlier the same day): not passed.** MCP Phase 1 required set **7/7**. Live usage log had **1** row. Usage panel showed TTFT, cost, and model, but not total time or provider (Section 7.3, item 27).

**Gate result (2026-12-27 afternoon): passed.** Item 27 fixed. `buildreact` then `compile-client` **0 errors**. `tests/*.test.ts` **156/156**. `gate-check.mjs` **PASS**. Usage panel Recent calls showed provider `Google`, TTFT **1581ms**, Total **1619ms**. MCP Phase 1 required set **7/7** (voicestudio 20, Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14). `liveSmoke.ts` was not re-run; last result **5/5** on 2026-12-21. The live log still has the one Agent row; Apply, Cmd+K, and commit-message routes were not re-sent this chat. `.cursorignore` remains checked for read, list, and search; edit/create/delete tools are still unchecked (feature 17). Do not start Phase 2 in this chat. DEBUG closeout landed 2026-12-27 (`4e83f8c` / `17f718b`).

**Archive — status at the 2026-12-21 gate review** (`void-src` up to `a8e628b` plus Cursor's uncommitted fixes for 6–9 and 18–22, rechecked that evening; the app was not run):

| Step | Status |
|---|---|
| 1. Section 7.3 defects | Most of 1–17 fixed (see the Status column). Open: 7, 8 and 12. Eight new defects, 18–25: 18 and 20 fixed, 19 and 22 partly fixed and still blocking, 21 and 23–25 open |
| 2. Usage panel and `usageService` | Built: polls `/api/v1/key` and `/api/v1/credits`, logs every request to SQLite with cost, tokens and timings, checks the ceiling before each send and reserves worst-case cost. Defect 22 lets spending pass $50 |
| 3. Router wired into the app | Chat, Apply, Cmd+K and commit messages go through `modelRoutingService` and `buildRequestBody`; the SDK client uses the route's timeout and no retries; provider stickiness and health samples (chat only) work. Not yet: adaptive effort (`agentStep` is never passed; Phase 2), `checkTurn` (defect 23), the agent's edit tool on Qwen (Phase 2) |
| 4. Live smoke test | **Passed 5/5** on your key (`docs/liveSmoke-output.txt`): Ember on Google Vertex, Qwen on Bedrock, Helium forced tool call and reasoning replay. It doesn't stream, so it can't catch defect 20 |
| 5. User-rules field | Labelled "User rules" (`a8e628b`; stored as Void's `aiInstructions`). Pasting your existing user rules in is still your one-time step |
| 6. Agent-selected, @-mention rules, nested `AGENTS.md` | Agent-selected rules done (`fetch_rules`). @-mention rules done (`@` → rules menu, Rule staging). Nested `AGENTS.md` done (defect 25 fixed) |
| 7. `.cursorignore` on every tool | Wired into read, list, file search and text search; no longer throws, but defect 19 still matches some patterns wrongly |
| 8. Keybindings | Done (`19e275c`): Ctrl+I, Ctrl+L, Ctrl+E, plus Shift+L |
| 9. Latency basics | Streaming, timing logs and the startup key poll done; health samples recorded for chat only, not Apply, Cmd+K or commit messages |

**Archive — gate result 2026-12-21: not passed.** Blocked by items 19 and 22.

**Gate criteria:** `node scripts/gate-check.mjs` prints PASS and `void-src` compiles with no errors; `tests/modelRouting.test.ts` passes and `tests/liveSmoke.ts` passes 5/5 on your key; the usage panel shows time to first token and total time per role; every OpenRouter call appears in the usage log with its cost, model and provider; the routing table sends each feature to the right model (visible in the log); `global-core.mdc` (saved with Windows line endings) appears in a chat's prompt as an always-on rule; these Phase 1 MCP servers list their tools: voicestudio, Squarespace, gemini-docs, figma, sketchfab, constant-contact, unlayer; a file matched by `.cursorignore` cannot be read, listed or searched; a request refused at the ceiling shows a clear message, and no OpenRouter call shows an automatic SDK retry in the log. Deferred MCP servers (owner, 2026-12-27): slack, airtable, klaviyo, stripe, resend, mc-iclone8-mcp.

### Phase 2 — Agent parity

1. Modes: Ask (from `gather`), Plan and Debug on Helium, custom modes from skills, Shift+Tab and Ctrl+. switching; Ctrl+/ model override (Section 3.1).
2. Edit pipeline: the edit tool takes an instruction and Qwen writes the patch as search/replace blocks (Void's Fast Apply, on by default); whole-file output only for new files. Patches to different files run in parallel (up to 4).
3. Skills service with a retrieval index, so 1,828 skills do not flood the prompt (at most 15 skill descriptions per request). MCP tools load on demand: the prompt lists tool names and one-line descriptions; `load_tools` returns full schemas as a tool result and the model calls them through `call_mcp_tool`, so the `tools` list and the prompt cache stay unchanged.
4. Subagents and the Task tool; `deep-fixer` becomes reachable, so soft escalation works.
5. Agent loop speed (Section 3.8): adaptive effort per step (an Adaptive effort switch in Settings, on by default), several tool calls per turn with read-only ones run in parallel (up to 8), compaction in the background at 70% of context, and auto-review skipped for allowlisted commands.
6. Commands, extra @-mentions, queued messages, context meter, conversation search, ask-questions, image input and web-search tools.

**Gate:** the user's three subagents run; Plan mode produces a plan on Helium and Agent mode carries it out on Ember; `/escalate` reaches Helium and Qwen applies its fix; the latency targets in Section 3.8 hold at p50 over a day of normal use.

### Phase 3 — Hooks and safety

1. Hook runner for the 21 events (Appendix C; the 2 Tab events never fire), PowerShell on Windows.
2. `escalationService` hard backstop.
3. Run modes and `permissions.json`.

**Gate:** the user's three existing hooks fire; a repeated failing test escalates to Helium without the agent asking; an unlisted command waits for approval in Allowlist mode.

### Phase 4 — Parallel agents

Worktrees and background agents in an Agents panel; side chats; `/goal`; browser tool; local `/review` with `BUGBOT.md`; command-line agent; image generation tool; chat export.

**Gate:** two agents work in separate worktrees at the same time and both finish.

### Phase 5 — Extras

Windows sandbox; local plugins; canvases; voice dictation and voice chat; design mode; local Projects coordinator; MCP install links; extension API; install cooldown; optional per-request model picking.

**Gate:** the fork is your daily editor.

---

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Old VS Code (1.99.3) and Electron (34.3.2) | Security fixes and newer extensions drift | Personal use only; consider a rebase after Phase 5 |
| Native build on Windows | `npm install` failed on 2026-12-20 (Spectre libraries, Node version); fixed in Phase 0 but can recur after a Visual Studio or Node update | Keep the Phase 0 steps; pin Node 20.18.2 |
| Skill prompt bloat | 1,828 skill descriptions would add about 55,000 tokens per request | Retrieval index in Phase 2 |
| Low effort on follow-up steps misses something | Ember thinks less after successful tool results (adaptive effort) | A failed tool puts the next step back to medium; repeated failures escalate to Helium; the Adaptive effort switch in Settings turns it off |
| Ember stalls on hard tasks | Long agent runs drift | Escalation (soft in Phase 2, hard in Phase 3); Debug mode or the Ctrl+/ override puts Helium on the chat |
| Ember's default reasoning effort is `max` | Without an explicit effort, every agent step thinks at maximum: slow and costly | The router always sends an effort; a test fails if any Ember route lacks one |
| Provider drift | OpenRouter adds, removes and reprices endpoints; Helium's Vertex US endpoint disappeared on the day of this plan | Helium price cap and explicit `ignore` list; a test checks each model still has an eligible endpoint without its backup; recheck the live endpoint lists and rerun the tests monthly and whenever a permaslug changes |
| Prompt retention | Meta (Ember) keeps prompts 30 days, Google AI Studio (Helium) 55 days, SiliconFlow (Qwen) unspecified | Those endpoints are fallbacks only; the strict privacy setting removes them |
| Helium spend | About 21 times Ember per token | Usage panel first; strict $50 ceiling with 80% alert; Debug at medium effort; 2-escalation cap per task; Helium only in Plan, Debug and escalation |
| Qwen hosting | SiliconFlow is fp8, writes about 24 tokens a second and keeps prompts | Bedrock is pinned first; SiliconFlow only on Bedrock failure |
| Microsoft marketplace terms | Microsoft's marketplace is licensed for Microsoft products only | Open VSX (done in `product.json`) |
| Trademarks | "Cursor" is another company's mark | Personal use on one PC; never published or shared under the name |
| Silent config failures | Rules or ignores that fail to parse are dropped without warning; it already happened twice (Section 7.3, items 18 and 19) | Unit tests with Windows line endings and paths; the gate check; a Customize page that lists every loaded rule and its source |
| The $50 ceiling is reached mid-month | Estimated heavy use is $65–95 a month, so all AI requests pause for the last week or two | Alert at $40; Debug at medium; raise the ceiling or switch to soft mode in settings if the pause costs more than it saves |
| No sandbox until Phase 5 | Run Everything mode could damage files | Default to Allowlist; checkpoints and worktrees as the safety net |

---

## 10. Import and day one

The user's setup needs no migration. On first launch the fork reads `~/.cursor/rules`, `~/.cursor/mcp.json` and the repo's `AGENTS.md` (in code; the line-ending fix for `global-core.mdc` is not committed yet), and from Phase 2–3 it also reads `~/.cursor/skills`, `~/.agents/skills`, `~/.cursor/agents` and `~/.cursor/hooks.json` in place.

Three things need a one-time action. User rules are stored in the reference IDE's settings database rather than in a file, so they are copied by hand into the fork's User rules field (dropping the stored `/add-plugin figma` line). The reference IDE's proprietary Remote SSH, Containers and WSL extensions are replaced with Open VSX alternatives such as Open Remote SSH. Claude Code and Cline are installed from Open VSX if listed there, otherwise from their VSIX files. The user's 26 copies of the reference's built-in skills in `~/.cursor/skills-cursor/` are used only as reference text for the fork's own built-ins and are not loaded as user skills.

---

## 11. Appendices

### Appendix A — Keybindings (Windows)

| Keys | Action |
|---|---|
| Ctrl+I | Toggle agent side panel |
| Ctrl+L | Toggle side panel |
| Ctrl+K | Inline edit on selection (classic Cmd+K) |
| Ctrl+E | Toggle agent layout |
| Ctrl+. | Mode menu |
| Shift+Tab (in chat) | Rotate modes |
| Ctrl+/ | Switch the chat's agent model between Ember and Helium |
| Ctrl+Shift+J | Fork settings |
| Ctrl+Alt+U | Usage panel |
| Ctrl+Alt+K | Search past chats (moved from Ctrl+K, which stays inline edit) |
| Ctrl+Shift+Space | Voice dictation |
| Enter / Ctrl+Enter | Queue message / send now |
| Ctrl+Shift+Backspace | Cancel generation or reject all changes |
| Ctrl+Shift+L | Add selection to chat |

### Appendix B — Escalation triggers and limits

| Trigger | Threshold |
|---|---|
| Same error or failing test after fix attempts | 2 attempts |
| Test, build or type-check runs failing in a row after edits | 3 runs |
| Tool calls failing in a row | 3 calls |
| Edits to the same file for the same problem, with a failed check between them | 3 edits |
| Lint or type errors rising after consecutive edits | 2 edits |
| User says the fix still does not work | 2 times |
| The agent can't explain the root cause in one sentence after reading the relevant code | Judged by the agent; the Phase 3 backstop can't count it |
| User types `/escalate` | Immediately |

An error counts as the same when its type, test name and message match after line numbers, paths and ids are stripped. Each task allows at most 2 escalations. When the $50 ceiling blocks a Helium call, the agent does not retry or keep guessing: it stops and tells you, with the handoff it would have sent. Typos, formatting, renames and missing imports never escalate. In Plan and Debug, which already run on Helium, a trigger stops and asks the user instead. If Helium's plan fails twice, the agent stops and asks. Inside the fork, this replaces the "after two failed fixes, stop and ask" line in `global-core.mdc`; the escalation rule states the override itself, so `global-core.mdc` does not change.

### Appendix C — The 21 hook events

`sessionStart`, `sessionEnd`, `preToolUse`, `postToolUse`, `postToolUseFailure`, `subagentStart`, `subagentStop`, `beforeShellExecution`, `afterShellExecution`, `beforeMCPExecution`, `afterMCPExecution`, `beforeReadFile`, `afterFileEdit`, `beforeSubmitPrompt`, `preCompact`, `stop`, `afterAgentResponse`, `afterAgentThought`, `beforeTabFileRead`, `afterTabFileEdit`, `workspaceOpen`.

`beforeTabFileRead` and `afterTabFileEdit` belong to Tab, which this fork removes. The runner accepts them so imported `hooks.json` files still load, but they never fire.

The user's existing hooks use `preCompact`, `stop` and `workspaceOpen`, so those three are built first.

---

## 12. Decision log

### Locked

Every phase gate includes one full debug pass of the plan and the code, comparing what's built with the plan and exercising the new code (Section 8; global rule `phase-gate-review.mdc`) (2026-12-21). Phase 1 MCP is the seven servers that already list tools; slack, airtable, klaviyo, stripe, resend, and mc-iclone8-mcp are not added for Phase 1 (owner, 2026-12-27). Strict $50 monthly ceiling with an alert at 80%, enforced before every request and backed by the OpenRouter key limit; Plan at high effort, Debug at medium; brains strictly on OpenRouter, no local models, Tab removed; long Qwen outputs on Bedrock only (2026-12-20). Phase 0 is closed and nested `AGENTS.md` loads like the reference (2026-12-21). Base is legacy Void; reference is the 2026 IDE plus classic Cmd+K; cloud and team features become local equivalents; models and roles as in Section 3; display name Cursor with `cursor-void` ids; persona in chat only; Windows 11 x64 only; Open VSX; the fork reads `~/.cursor/` and `~/.agents/` in place and keeps fork-only files in `.cursor-void`.

### Open (recommendations)

| Question | Recommendation |
|---|---|
| Should edits of a few lines skip the Qwen hop and use Fast Apply directly? | Yes, under about 5 changed lines; it saves one call per small edit |
| Should strict privacy (zero-retention endpoints only) be on by default? | No: it leaves Ember and Qwen with a single endpoint each and no fallback. Turn it on for sensitive repos |
| Should the first agent step after your message also run at `low` (adaptive effort already uses `low` after successful tools)? | Keep `medium` for now; drop it if the usage panel shows reasoning tokens dominating cost |

### Proposed changes (not yet agreed)

- **Customize page early (proposed).** Move a read-only "loaded rules, MCP servers and ignores" list into Phase 1, because silent config failures (Section 7.3) are otherwise invisible.

---

## Sources

- Fork base: [voideditor/void, legacy branch](https://github.com/voideditor/void/tree/legacy), [Void codebase guide](https://github.com/voideditor/void/blob/legacy/VOID_CODEBASE_GUIDE.md); `void-src/HOW_TO_CONTRIBUTE.md`.
- Reference spec: [docs.grok.com/build](https://docs.grok.com/build) (rules, skills, subagents, hooks, MCP, modes, permissions, sandbox, worktrees, keyboard shortcuts).
- Models: [Gemini Helium](https://openrouter.ai/google/gemini-helium), [Muse Ember 1.1](https://openrouter.ai/meta/muse-ember-1.1), [Qwen3 Coder 30B A3B](https://openrouter.ai/qwen/qwen3-coder-30b-a3b-instruct); catalog and endpoint data from OpenRouter's public model and endpoint APIs, 2026-12-20 (`tests/fixtures/openrouter-catalog-2026-12-20.json`), rechecked live the same day.
- OpenRouter docs: [Provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [Reasoning tokens](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens), [Provider-specific reasoning](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens-providers), [Tool calling](https://openrouter.ai/docs/guides/features/tool-calling), [Prompt caching](https://openrouter.ai/docs/guides/best-practices/prompt-caching), [Model fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks), [Errors and debugging](https://openrouter.ai/docs/api_reference/errors-and-debugging), [Usage accounting](https://openrouter.ai/docs/use-cases/usage-accounting).
- Repo state: `docs/HANDOFF.md` and the `void-src` source files listed in Section 7.2, read on 2026-12-20 and 2026-12-21; `docs/liveSmoke-output.txt`.
