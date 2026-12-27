# Handoff — Cursor Void

**Updated:** 2026-12-27 13:40 (debug closeout still open; owner asked for a handoff to finish; tests 156/156 and gate-check PASS reconfirmed; no commit)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`

**Start here.** Follow **Current handoff — 2026-12-27 13:40**. Older **Exact next step** blocks below are archive.

---

## Commits (landed)

| Repo | Branch | HEAD | Remote |
|------|--------|------|--------|
| Root `CURSOR-VOID/` | `main` | `be69823` | `origin` is `Tilo-Syntiv/CURSOR-VOID`; `origin/main` matches `be69823` |
| `void-src/` | `phase/00-cursor-void` | `75f9905` | Lives as the `CURSOR-VOID` gitlink. Do not treat `syntiv` (`Tilo-Syntiv/void`) as this project. `origin` (`voideditor/void`) 403 deferred |

**Ledger:** `docs/gate-ledger.json` → root **`c830c8b`**, void-src **`75f9905`**, passed **2026-12-26**.

**Working tree (2026-12-27 13:40):** root `main...origin/main` at `be69823`. Local uncommitted edits: `docs/HANDOFF.md`, `docs/PLAN.md`, `docs/gate-checks.md`, `tests/mcpListToolsGate.ts`, `.cursor/rules/step-gate.mdc`, untracked `tests/usagePanel.test.ts`. `void-src` dirty: `UsagePanel.tsx` at `75f9905`, tracking `syntiv/phase/00-cursor-void`. Untracked inherited rules/skills and Hermes scripts left untracked. Owner already said **debug** in the prior chat; this handoff is so the next chat can finish that closeout.

---

## Current handoff — 2026-12-27 13:40

Owner asked this chat: continue where you left off but create a handoff to finish. Prior chat in this thread was authorized with **debug**. Debug closeout was not completed here: no two paired clean passes, no ledger bump, no commit, no merge, no push. Restated the 13:39 handoff and `docs/PLAN.md` §8 before this rewrite. Re-ran root tests and gate-check. Re-read the live usage SQLite. SITE secrets were not copied. Do not print secret values. `void-src` was not pushed to `syntiv`. Phase 2 was not started.

**Done**
- Root `main` `be69823` = `origin/main`. `void-src` `75f9905`. Ledger `c830c8b` / `75f9905`, passed 2026-12-26.
- PLAN 7.3 item **27** is marked **Fixed**. PLAN §8 afternoon gate result is **passed**. `UsagePanel.tsx` exports `RecentCallsTable` with Provider and Total columns. Untracked `tests/usagePanel.test.ts` covers the live-style row and null dashes.
- Live log `%APPDATA%\code-oss-dev\usage\openrouter-usage.sqlite` still has **1** `usage_log` row: feature `agent`, model `meta/muse-ember-1.1`, provider `Google`, cost `0.00024157`, TTFT **1581**, total **1619**. No duplicate retry rows.
- `docs/gate-checks.md` has a later **pass** row: in-app Recent calls showed provider `Google`, TTFT **1581ms**, Total **1619ms**. MCP Phase 1 required set recorded **7/7**.
- This chat, 2026-12-27 13:40: `tests/*.test.ts` **156/156**, including UsagePanel **2/2**. `node scripts/gate-check.mjs` printed **GATE CHECK: PASS** (`1 changed source files; 1 covered`). Exit 0.

**Half done**
- Debug closeout is unfinished. The prior **debug** authorization still stands for the next chat: two clean passes, ledger update, commit, merge if needed, push `CURSOR-VOID` `origin` only, confirm local `main` = `origin/main`.
- `void-src` changed (`UsagePanel.tsx`). Pass 1 needs a full verify: `npm run buildreact`, then `compile-client` with **0 errors**. A previous `compile-client` run of `clean-out` left `out/` incomplete (`userDataPath.js` missing, `ERR_MODULE_NOT_FOUND` on launch). If `out/` is incomplete, run full `npm run compile` in `void-src` with Node 20.18.2.
- This agent did not personally screenshot the post-fix panel. The pass row and PLAN item 27 status came from a later concurrent chat. If the panel check is reopened, Computer Use is last resort because the panel has no CLI path. Do not let Ctrl+Alt+U hit Grok Build instead of Cursor Dev.
- Ledger still `c830c8b` / `75f9905`. Do not run `--update-ledger` until two clean passes are in a row.
- Uncommitted files listed above must stay until the debug commit. Do not commit inherited untracked rules/skills, `docs/CURSOR-RULES-SOURCES.md`, or Hermes scripts (`scripts/merge-hermes-cursor-void-config.py`, `scripts/setup-hermes-cursor-void.mjs`).
- `liveSmoke.ts` was not re-run; last **5/5** on 2026-12-21. Skip unless OpenRouter regression.
- Live usage log still has the one Agent row. Apply, Cmd+K, and commit-message routes were not re-sent. PLAN leftovers, not current gate blockers.
- `.cursorignore` is checked for read, list, file search, and text search. Edit/create/delete tools are still unchecked (PLAN feature 17 / defect 11).
- Health samples recorded for chat only.
- Pasting existing user rules into the User rules field is still the owner's one-time step.
- Deferred MCP servers stay off: slack, airtable, klaviyo, stripe, resend, mc-iclone8-mcp. Do not add or OAuth them unless the owner asks.
- Do not start Phase 2 unless the owner asks.

**Exact next step**
1. Read this file and `docs/PLAN.md` §8. Restate before editing. This chat was opened from the handoff.
2. Finish the already-authorized **debug** closeout. Load `debug` → `.cursor/rules/step-gate.mdc` → `project-step-gate`.
3. Pass 1, full verify because `void-src` changed:
   - Root tests: `node --experimental-strip-types --test tests/*.test.ts` (Node 22 from `C:\Program Files\nodejs`).
   - `node scripts/gate-check.mjs` must print **GATE CHECK: PASS**.
   - `node --experimental-strip-types tests/mcpListToolsGate.ts` must keep Phase 1 required **7/7**. Do not add deferred MCPs.
   - In `void-src`, Node 20.18.2 on PATH: `npm run buildreact`, then `node ./node_modules/gulp/bin/gulp.js compile-client` with **0 errors**. If launch files are missing under `out/`, run full `npm run compile`.
   - Re-read the usage SQLite only if a new live check is needed. Do not print secrets.
4. Fix any fail, then restart pass 1. Pass 2: same full set with **no edits** between the passes. Fast pass 2 may skip compile only if `void-src` SHA is unchanged after pass 1 and the HANDOFF debug table allows it; `UsagePanel.tsx` is still dirty, so pass 1 compile stays required.
5. After two clean passes: `node scripts/gate-check.mjs --update-ledger`, then commit `docs/gate-ledger.json` with the closeout. Commit root on `main`. Commit `void-src` on `phase/00-cursor-void` locally so the gitlink can move. Merge is not needed if root is already `main`.
6. Push **only** `CURSOR-VOID` `origin` (`Tilo-Syntiv/CURSOR-VOID`). Do not push `void-src` to `syntiv`, `Tilo-Syntiv/void`, or `voideditor/void`. Confirm local `main` = `origin/main`.
7. Update this file after the closeout. Do not start Phase 2. When you stop, update `docs/HANDOFF.md`.

**Commands**

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
node --experimental-strip-types --test tests/*.test.ts
node scripts/gate-check.mjs
node --experimental-strip-types tests/mcpListToolsGate.ts
```

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
npm run buildreact
node ./node_modules/gulp/bin/gulp.js compile-client
```

If `out/` is incomplete after `compile-client`:

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
npm run compile
```

After two clean passes only:

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
node scripts/gate-check.mjs --update-ledger
```

Usage log path: `%APPDATA%\code-oss-dev\usage\openrouter-usage.sqlite`

**Failing tests / checks (last verified)**
- No failing automated tests. This chat, 2026-12-27 13:40: `tests/*.test.ts` **156/156**, `gate-check.mjs` **PASS**.
- PLAN §8 Phase 1 gate: **passed** 2026-12-27 afternoon. Item 27 **Fixed**.
- Debug closeout itself is the open work: two clean passes, ledger, commit, push `origin` only. Not a failing test.
- `tests/mcpListToolsGate.ts`: last recorded Phase 1 required **7/7** (2026-12-27 afternoon). Not re-run in this 13:40 handoff chat.
- `void-src` compile: last recorded `compile-client` **0 errors** after `buildreact` (2026-12-27 13:23). A later full `npm run compile` restored `out/` after a broken `clean-out`. Re-run compile on debug pass 1 because `UsagePanel.tsx` is still dirty.
- Unverified leftovers, not currently failing tests: live Apply/Cmd+K/commit log rows; `.cursorignore` on edit/create/delete; health samples outside chat; `liveSmoke.ts` not re-run (last **5/5** on 2026-12-21).
- Ollama smokes: 9b **232 s**; 30b unfinished. Do not swap defaults without the owner's OK.

---

## Archive — previous chats

Older **Exact next step** blocks in this archive are superseded by **Current handoff — 2026-12-27 13:40**.

### Compaction handoff — 2026-12-27 13:38 — **archive**

Context compaction ran at 93%. Previous task stopped. That chat finished PLAN 7.3 item 27, marked the Phase 1 gate passed, then listed remaining leftovers. No **debug**, **commit**, or **push**. SITE secrets were not copied.

**Done at that time**
- Restated the 11:36 handoff before edits. Root `main` `be69823` = `origin/main`. `void-src` `75f9905`. Ledger `c830c8b` / `75f9905`.
- `UsagePanel.tsx` Recent calls now has Provider and Total columns. `tests/usagePanel.test.ts` renders the live-style row and null timings.
- `npm run buildreact` succeeded. First `compile-client` failed because Cursor Dev locked `out/`; after that app was closed, a retry compiled with **0 errors** at 13:23.
- Cursor Dev launched on CURSOR-VOID (`scripts\code.bat`, exit 0). Usage panel opened. Recent calls row: `12/27/2026, 11:30:57 AM`, feature `agent`, model `meta/muse-ember-1.1`, provider `Google`, cost `$0.0002`, tokens `1231/444`, TTFT **1581ms**, Total **1619ms**. Window still titled `Usage and spending - CURSOR-VOID - Cursor Dev [Administrator]` at 13:37.
- MCP gate Phase 1 required **7/7** after VoiceStudio came up: voicestudio 20, Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14.
- `tests/*.test.ts` **156/156**. `gate-check.mjs` **PASS**. Targeted Phase 1 tests **120/120**.
- PLAN 7.3 item **27** marked fixed. Phase 1 gate result written into `docs/PLAN.md`: **passed**.
- Owner asked what is left to finish Phase 1. Answer given: closeout needs **debug**; leftovers below were not treated as gate blockers.

**Exact next step (superseded)**
1. Wait for the owner. **debug** for closeout. Finish Phase 1 leftovers only if asked. Do not start Phase 2 unless the owner asks.

### What landed (now on `origin/main`)

| Area | Files / behavior |
|------|------------------|
| **Ollama brain (pre-launch)** | `modelRouting.ts` (`brainBackend`, default Ollama tags), `modelRoutingService`, `sendLLMMessageChannel` (no budget on `ollama`), Settings/Onboarding **Brain** toggle, `defaultGlobalSettings.brainBackend = 'ollama'` |
| **Context meter (Cursor-style)** | `contextUsage.ts`, `ContextUsageMeter.tsx`, `SidebarChat.tsx`, `convertToLLMMessageService.estimateChatContextUsage`, `tests/contextUsage.test.ts` |
| **Tests** | `tests/brainBackend.test.ts`, `tests/contextUsage.test.ts`, updates to `gateCoveragePhase1.test.ts`, `modelRouting.test.ts` |
| **Docs** | `README.md` (brain section), this HANDOFF |

**Default Ollama tags** (env overrides in `README.md`): agent → `qwen3.5:9b`, plan/debug → `qwen3.5:9b`, coder → `qwen2.5-coder:14b`.

### Ollama models — status (2026-12-23)

| Model | Pulled | Smoke via `http://127.0.0.1:11434/v1/chat/completions` (`"Reply with the single word: ready"`, non-stream) |
|-------|--------|------|
| `qwen3.5:9b` (6.6 GB) | **Yes** | **PASS** — replied `ready`, but took **232 s** (includes cold load) |
| `qwen3-coder:30b` (18 GB) | **Yes** | **Not finished** — still running after ~350 s; owner interrupted |

**Open problem: local latency.** 232 s for one word, and no answer from the 30B model in ~6 min, is too slow for agent use. Likely causes (not yet checked): the 18 GB model doesn't fit in GPU VRAM and runs on CPU, or `qwen3.5:9b` spends the time thinking before it answers. Next agent should:

1. `ollama ps` while a request runs — check `PROCESSOR` (GPU % vs CPU) and `CONTEXT`.
2. Re-run the `qwen3.5:9b` smoke warm (second call) to separate load time from answer time.
3. If the 30B model runs on CPU, ask the owner before changing tags. Options are a smaller coder tag (for example `qwen3-coder` at a lower quant) set via `CURSOR_VOID_OLLAMA_QWEN`, or keeping 30B and accepting slow Apply. Do not swap defaults without the owner's OK; the owner chose `qwen3.5:9b` + `qwen3-coder:30b` on 2026-12-22.
4. Note: there's also `qwen3.5:9b-64k` installed (larger context variant); not used by default.

Smoke command (PowerShell; run one model at a time, timeout 300 s):

```powershell
$b = @{ model='qwen3.5:9b'; messages=@(@{role='user';content='Reply with the single word: ready'}); stream=$false } | ConvertTo-Json -Depth 5
Measure-Command { Invoke-RestMethod -Uri http://127.0.0.1:11434/v1/chat/completions -Method Post -Body $b -ContentType 'application/json' -TimeoutSec 300 }
```

**Owner said "handoff to debug" (2026-12-23 22:36):** that DEBUG later landed 2026-12-26. Ollama latency diagnosis does **not** block DEBUG or Phase 1; do it after closeout.

### DEBUG pass 1 attempt (2026-12-23 ~22:30–23:00) — **not closed at that time**

- **ContextUsageMeter.tsx — covered.** `tests/tsxLoader.mjs` (esbuild `.tsx` hooks + `.js`→`.ts` resolve for `void-src/src`) lets `tests/contextUsage.test.ts` import the real `.tsx` and `renderToStaticMarkup` it (CRLF/BOM/Windows-path snapshot → summary text, 2 bar segments; loading `…`; null → empty). 5/5 pass.
- **Found:** `compile-client` does **not** rebuild the React bundles. `react/out/sidebar-tsx/index.js` was from 2026-12-21 (no meter) → the app could not show the meter. Ran `npm run buildreact` (Node 20.18.2), then `compile-client` again → **0 errors**; `out/.../sidebar-tsx/index.js` now contains the meter.
- **SidebarChat.tsx — still stale at that time.** Needs workbench DI; no Node path. Computer Use refused (`sidecar_unavailable`: sidecar Authenticode check timed out). Dev app was launched (`scripts\code.bat`), Ollama up (`qwen3.5:9b`, `qwen3-coder:30b`), **not visually checked**.
- **Concurrent session:** another agent ran `compile-client` (22:49, cleaned `out/` mid-run → transient `out/vs/nls.js` missing failures) and added `mcpRemoteTransport.ts`, `mcpChannel.ts`, `tests/mcpRemoteTransport.test.ts`. Pass 2 needs **no edits in between** → run only after that session stops.
- **Pass 1 result (Node 22.23.4):** tests **145/146** (only `gateCheckRunner.test.ts`, expected while gate fails); gate-check **FAIL** 16/17 (SidebarChat only).

### 2026-12-26 fix pass — **archive**

Done:
- MCP gate helper now sends `mcp.json` headers and retries Content-Length stdio. Constant Contact lists **5** tools. Figma needed `--stdio` (added in `~/.cursor/mcp.json`). Gemini docs URL is now `https://gemini-api-docs-mcp.dev` (the `/mcp` path 404s).
- VoiceStudio is running; **voicestudio** lists **19** tools.
- `tests/mcpListToolsGate.ts`: **7/13** — Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14, voicestudio 19.
- `buildreact` + `compile-client`: **0 errors** (2026-12-26 20:15).
- Root tests: **151/152**. The one fail is `gateCheckRunner.test.ts` while gate-check fails.

Still blocked at that time:
- **MCP 6 left:** slack, airtable, klaviyo, stripe, resend need a completed OAuth login (tokens would live in `~/.cursor-void/mcp-oauth.json`). Resend OAuth was started and timed out with no callback. **mc-iclone8-mcp** needs iClone open and Plugins → mc-iclone8-mcp → Start (`127.0.0.1:8766`).
- **SidebarChat.tsx** gate row was stale then. Later in-app **Context Usage** click passed 2026-12-26.
- No commit/push: owner said fix, not **debug**.

### Context handoff — 2026-12-26 20:21 — **archive**

**Done**
- MCP listTools last full run: **7/13**. PASS: voicestudio 19, Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14.
- `~/.cursor/mcp.json` (user config, not the repo): Figma `--stdio`; Gemini docs URL `https://gemini-api-docs-mcp.dev`.
- Stdio Content-Length fallback in `mcpStdioTransport.ts`. Gate helper sends `mcp.json` headers.
- `tests/mcpOAuth.test.ts` **4/4** after the discovery fix. `oauthServerUrl` now keeps the MCP URL when that origin already publishes authorization-server metadata, and only follows the protected-resource server when it does not. Live targets: Slack/Airtable/Klaviyo/Stripe stay on the MCP host; Resend goes to `api.resend.com`.
- OAuth callback waiter can cancel, so a failed start no longer leaves port **18787** stuck.
- Last compile before that OAuth edit: `buildreact` + `compile-client` **0 errors** at 20:15. The 20:15 compile did **not** include the later `mcpOAuth.ts` discovery/cancel change. Later compile-client **0 errors** at 20:25.

**Half done at that time**
- OAuth store `~/.cursor-void/mcp-oauth.json`: Resend and Airtable have client registration and a code verifier, **no access token**. Slack, Klaviyo, and Stripe have no store entry.
- Airtable browser login was opened (`authorize host airtable.com`, `client_id` present) and then **stopped** for this handoff. Port 18787 is free. No token was saved.
- Resend login reached `api.resend.com` with `client_id`, then timed out at 180s with no callback.
- Owner said SITE has the API keys. SITE `.env` has `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, `KLAVIYO_PRIVATE_API_KEY`. Slack there is webhook URLs only. No Airtable key name was found. **Do not copy SITE `.env` or those values into CURSOR-VOID or `~/.cursor/mcp.json`.** Cross-project secret isolation: SITE owns them. This Void environment does not have those key names set, and CURSOR-VOID has no `.env`.
- iClone MCP `127.0.0.1:8766` was not listening. VoiceStudio `3900` was listening.
- Computer Use was stopped earlier by the owner (`user_aborted`). Do not resume GUI control unless the owner starts a new control session.

**Exact next step (superseded)**
1. Read this file and restate it before editing.
2. Recompile void-src after the uncompiled `mcpOAuth.ts` change.
3. Finish MCP auth without copying SITE secrets.
4. Re-run `mcpListToolsGate.ts` to **13/13**.
5. In-app **Context Usage** click.
6. Two clean passes. Commit only if the owner says **debug**.

### Continuation — 2026-12-26 22:01 — **archive**

This chat followed the 20:21 exact next step. Owner did not say **debug**. No commit, merge, or push. SITE secrets were not copied.

**Done**
- Restated the 20:21 handoff before edits.
- `tests/mcpOAuth.test.ts` **4/4**.
- `compile-client` **0 errors** at 20:25. React sources were not newer than 20:15, so `buildreact` was not re-run. `out/.../sidebar-tsx/index.js` still contains **Context Usage**.
- iClone.exe launched. Process is running. Port **8766** is still down.
- `tests/mcpListToolsGate.ts` without `--oauth`: **7/13**. Same PASS set as 20:21. FAIL: slack, airtable, klaviyo, stripe, resend (401); mc-iclone8-mcp (`ECONNREFUSED 127.0.0.1:8766`).
- Root tests **153/154**. Sole fail: `tests/gateCheckRunner.test.ts` while gate-check fails.
- `node scripts/gate-check.mjs`: **FAIL**, only `SidebarChat.tsx` stale.
- OAuth store still has Resend and Airtable entries with no access token. Port **18787** is free. VoiceStudio **3900** is listening.
- Computer Use was not resumed (`user_aborted` earlier). No `--oauth` browser logins were started.

**Exact next step (superseded)**
1. Owner completes OAuth, then Plugins → mc-iclone8-mcp → Start.
2. Re-run MCP gate to **13/13**.
3. In-app Context Usage click.
4. Two clean passes. Commit only if **debug**.

### Continuation — 2026-12-26 22:07 — **MCP skipped; gate-check PASS; not committed at that time**

Owner said skip the MCP part and continue. No commit, merge, or push (owner did not say **debug**). SITE secrets were not copied.

**Done**
- Restated the 22:01 handoff before edits.
- Launched `void-src\scripts\code.bat` on `CURSOR-VOID`. Empty thread, Agent mode.
- In-app **Context Usage** click: meter **~17K / 33K · 51%**. Breakdown fully visible: System prompt 2.5K, Tool definitions 1.9K, Rules 3.2K, MCP & dynamic tools 8.7K, Subagent definitions 381. PLAN 7.3 #26 clipping gone. `docs/gate-checks.md` pass row dated 2026-12-26.
- Two clean passes, no edits in between: `tests/*.test.ts` **154/154** and `node scripts/gate-check.mjs` **GATE CHECK: PASS** (20/20 covered).

**Skipped this chat**
- MCP OAuth, iClone plugin start, and `mcpListToolsGate.ts`. Last run remains **7/13**. PLAN §8 Phase 1 gate still wants **13/13**.

**Exact next step (superseded)**
1. Phase 1 remains open until MCP **13/13**.
2. Ollama latency diagnosis after closeout.
3. Push target is `Tilo-Syntiv/CURSOR-VOID`. Do not treat `syntiv` as this project.

### DEBUG verify (fast vs full)

| Tier | When | Commands | ~Time |
|------|------|----------|--------|
| **Fast** | Docs/tests only; void-src SHA still ledger SHA | `tests/*.test.ts` ×2 + `gate-check.mjs` ×2 | **~4–11 s** |
| **Full** | void-src changed | Above + **`npm run buildreact`** then **`node ./node_modules/gulp/bin/gulp.js compile-client`** once on pass 1 (compile-client alone leaves stale React bundles) | **+~7 min** |

Use **Node 22+** on PATH for root tests (`C:\Program Files\nodejs`). void-src compile uses **Node 20.18.2** under `void-src\.tools\`.

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
node --experimental-strip-types --test tests/*.test.ts
node scripts/gate-check.mjs
```

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
node ./node_modules/gulp/bin/gulp.js compile-client
```

### Failing checks (current — 2026-12-27)

| Check | Result |
|-------|--------|
| `tests/*.test.ts` | **156/156** (2026-12-27 13:35) |
| `node scripts/gate-check.mjs` | **PASS** (2026-12-27 13:35) |
| `void-src` `compile-client` | **PASS** 0 errors (2026-12-27 13:23, after `buildreact`) |
| `tests/brainBackend.test.ts` | **PASS** |
| `tests/contextUsage.test.ts` | **PASS** 6/6 (incl. ContextUsageMeter render) |
| `tests/mcpListToolsGate.ts` | Phase 1 required **7/7** (2026-12-27). Deferred servers stay off the Phase 1 gate |
| Ollama `qwen3.5:9b` smoke | **PASS** but **232 s** (too slow — see Ollama status) |
| Ollama `qwen3-coder:30b` smoke | **Not finished** (> ~350 s, interrupted) |
| **In-app Phase 1 gate** | **Passed** 2026-12-27 13:35 — panel shows TTFT, total time, and provider |
| `liveSmoke` | **PASS** 5/5 (2026-12-21); skip unless OpenRouter regression |

---

## Where you are (PLAN)

| Step | Status |
|------|--------|
| Phase 0 | **Closed** |
| Phase 1 in-app | **Passed** 2026-12-27 13:35 — MCP 7/7, live usage row, panel shows TTFT and total time |
| Pre-launch Ollama + context meter | **Landed** `c830c8b` / `75f9905` |

---

## Rules for agents

| Shorthand | Meaning |
|-----------|---------|
| **debug** / **run debug** | Two clean passes → gate rows → commit → merge → push `origin` (`Tilo-Syntiv/CURSOR-VOID`) (`step-gate.mdc`) |
| **next** | Wait for the owner. **debug** still required to commit. Finish Phase 1 leftovers only if asked. Do not start Phase 2 unless the owner asks |

---

## Pass log (archive)

| Pass | Result |
|------|--------|
| DEBUG 2026-12-22 terminal-first | `a63fe67`, ledger `4ea5897` |
| DEBUG 2026-12-22 Phase 1 slice | `2bd4976`, 123/123 |
| **2026-12-23** Ollama + context meter | Uncommitted; gate-check **FAIL** until coverage rows |
| **2026-12-23 ~23:00** DEBUG pass 1 | Meter covered by render test; buildreact gap fixed; 145/146; gate **FAIL** (SidebarChat in-app); pass 2 blocked by concurrent session edits |
| **2026-12-23** Ollama models | `qwen3.5:9b` + `qwen3-coder:30b` pulled; 9b smoke 232 s; 30b smoke unfinished |
| **2026-12-26** fix pass | MCP 7/13; compile 0 errors; tests 151/152; gate FAIL SidebarChat; OAuth + iClone still open |
| **2026-12-26 20:21** context handoff | Stopped mid OAuth. Airtable login opened, no token. SITE keys not copied. Next: recompile mcpOAuth, finish OAuth/iClone, SidebarChat row, two clean passes |
| **2026-12-26 22:01** continuation | mcpOAuth 4/4; compile-client 0 errors; MCP 7/13; tests 153/154; gate FAIL SidebarChat; iClone launched, 8766 down; OAuth not started |
| **2026-12-26 22:07** MCP skipped | In-app Context Usage pass; tests 154/154 ×2; gate-check PASS ×2; uncommitted |
| **2026-12-26 22:13** DEBUG | Pass 1: buildreact + compile-client 0 errors; 154/154; GATE CHECK PASS. Pass 2: 154/154; GATE CHECK PASS. Commits `c830c8b` / `75f9905`; ledger bumped. Pushed root `4e00fbf` to `origin/main`; void-src `75f9905` to `syntiv`. MCP 13/13 still open. |
| **2026-12-26 22:15** remote correction | Owner: `syntiv` / `Tilo-Syntiv/void` is not this project. Correct repo is `Tilo-Syntiv/CURSOR-VOID`. |
| **2026-12-27 11:06** handoff | DEBUG landed `be69823` / `75f9905`. HANDOFF local edit uncommitted. Next: MCP 13/13 if owner wants Phase 1 closed. Do not push `syntiv`. |
| **2026-12-27 11:07** handoff chat | Restated 11:06. Git SHAs confirmed. Owner did not ask to close Phase 1 or say debug. No MCP re-run, OAuth, iClone start, commit, merge, or push. Phase 1 still open. |
| **2026-12-27 11:07** compaction handoff | Compaction at 93%. Same SHA and tree as 11:06. Previous task stopped. Continue from this current handoff. |
| **2026-12-27 11:20** Phase 1 MCP plan | Owner: do not add the other MCPs. Required 7/7. Tests 154/154. gate-check PASS. Phase 1 still open on live usage log. No commit. |
| **2026-12-27 11:27** handoff to execute | Owner asked to hand off the remaining Phase 1 live usage-log check. Next chat executes that. No commit. |
| **2026-12-27 11:36** live usage check | One OpenRouter chat wrote 1 `usage_log` row. Panel showed TTFT/cost/model. Total time and provider missing on the panel. Phase 1 still open. Brain restored to Ollama. No commit. |
| **2026-12-27 13:35** usage panel columns | Item 27 fixed. Panel shows Provider `Google`, TTFT 1581ms, Total 1619ms. MCP 7/7. Tests 156/156. gate-check PASS. Phase 1 gate passed. No commit. |
| **2026-12-27 13:38** compaction handoff | Compaction at 93%. Same SHA and uncommitted tree. Owner asked what Phase 1 leftovers remain. Previous task stopped. Next chat waits for the owner. |
| **2026-12-27 13:39** handoff chat | Restated 13:38. Git SHAs confirmed. Owner did not say **debug** or ask to finish Phase 1 leftovers. No leftover checks, Phase 2, commit, merge, or push. Waiting for the owner. |
| **2026-12-27 13:40** handoff to finish | Owner asked to continue leftover debug and create a handoff to finish. Tests 156/156. gate-check PASS. Usage log still 1 Agent row. No two-pass debug closeout, ledger bump, commit, merge, or push. Next chat finishes authorized debug. |
