# Handoff — Cursor Void

**Updated:** 2026-12-26 22:14 (DEBUG closeout pushed; root `4e00fbf` = `origin/main`; void-src `75f9905` on `syntiv`; MCP 13/13 still open)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`  

---

## Commits (landed)

| Repo | Branch | HEAD | Remote |
|------|--------|------|--------|
| Root `CURSOR-VOID/` | `main` | `4e00fbf` | `origin/main` matches `4e00fbf` |
| `void-src/` | `phase/00-cursor-void` | `75f9905` | `syntiv/phase/00-cursor-void` matches; `origin` (`voideditor/void`) 403 deferred |

**Ledger:** `docs/gate-ledger.json` → root **`c830c8b`**, void-src **`75f9905`**.

**Working tree:** DEBUG slice committed. Untracked inherited rules/skills and Hermes scripts left untracked.

---

## Agent continuation — **start next chat with DEBUG**

### What landed in the working tree (not on `origin/main` yet)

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

**Owner said "handoff to debug" (2026-12-23 22:36):** next chat runs **DEBUG** end-to-end (two clean passes → commit → merge → push). The Ollama latency diagnosis (see "Ollama models — status") does **not** block DEBUG; do it after closeout.

### DEBUG pass 1 attempt (2026-12-23 ~22:30–23:00) — **not closed**

- **ContextUsageMeter.tsx — covered.** `tests/tsxLoader.mjs` (esbuild `.tsx` hooks + `.js`→`.ts` resolve for `void-src/src`) lets `tests/contextUsage.test.ts` import the real `.tsx` and `renderToStaticMarkup` it (CRLF/BOM/Windows-path snapshot → summary text, 2 bar segments; loading `…`; null → empty). 5/5 pass.
- **Found:** `compile-client` does **not** rebuild the React bundles. `react/out/sidebar-tsx/index.js` was from 2026-12-21 (no meter) → the app could not show the meter. Ran `npm run buildreact` (Node 20.18.2), then `compile-client` again → **0 errors**; `out/.../sidebar-tsx/index.js` now contains the meter.
- **SidebarChat.tsx — still stale.** Needs workbench DI; no Node path. Computer Use refused (`sidecar_unavailable`: sidecar Authenticode check timed out). Dev app was launched (`scripts\code.bat`), Ollama up (`qwen3.5:9b`, `qwen3-coder:30b`), **not visually checked**.
- **Concurrent session:** another agent ran `compile-client` (22:49, cleaned `out/` mid-run → transient `out/vs/nls.js` missing failures) and added `mcpRemoteTransport.ts`, `mcpChannel.ts`, `tests/mcpRemoteTransport.test.ts`. Pass 2 needs **no edits in between** → run only after that session stops.
- **Pass 1 result (Node 22.23.4):** tests **145/146** (only `gateCheckRunner.test.ts`, expected while gate fails); gate-check **FAIL** 16/17 (SidebarChat only).

### 2026-12-26 fix pass — **not 100%**

Done:
- MCP gate helper now sends `mcp.json` headers and retries Content-Length stdio. Constant Contact lists **5** tools. Figma needed `--stdio` (added in `~/.cursor/mcp.json`). Gemini docs URL is now `https://gemini-api-docs-mcp.dev` (the `/mcp` path 404s).
- VoiceStudio is running; **voicestudio** lists **19** tools.
- `tests/mcpListToolsGate.ts`: **7/13** — Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14, voicestudio 19.
- `buildreact` + `compile-client`: **0 errors** (2026-12-26 20:15).
- Root tests: **151/152**. The one fail is `gateCheckRunner.test.ts` while gate-check fails.

Still blocked:
- **MCP 6 left:** slack, airtable, klaviyo, stripe, resend need a completed OAuth login (tokens would live in `~/.cursor-void/mcp-oauth.json`). Resend OAuth was started and timed out with no callback. **mc-iclone8-mcp** needs iClone open and Plugins → mc-iclone8-mcp → Start (`127.0.0.1:8766`).
- **SidebarChat.tsx** gate row is stale (checked 2026-12-23, dirty file counts as 2026-12-26). Needs a fresh in-app click of **Context Usage**. Computer Use was stopped by the owner (`user_aborted`).
- No commit/push: owner said fix, not **debug**.

### Context handoff — 2026-12-26 20:21 — **stopped; not 100%**

Previous chat was stopped at context compaction. Do not treat the slice as closed.

**Done**
- MCP listTools last full run: **7/13**. PASS: voicestudio 19, Squarespace 27, gemini-docs 2, figma 2, sketchfab 4, constant-contact 5, unlayer 14.
- `~/.cursor/mcp.json` (user config, not the repo): Figma `--stdio`; Gemini docs URL `https://gemini-api-docs-mcp.dev`.
- Stdio Content-Length fallback in `mcpStdioTransport.ts`. Gate helper sends `mcp.json` headers.
- `tests/mcpOAuth.test.ts` **4/4** after the discovery fix. `oauthServerUrl` now keeps the MCP URL when that origin already publishes authorization-server metadata, and only follows the protected-resource server when it does not. Live targets: Slack/Airtable/Klaviyo/Stripe stay on the MCP host; Resend goes to `api.resend.com`.
- OAuth callback waiter can cancel, so a failed start no longer leaves port **18787** stuck.
- Last compile before that OAuth edit: `buildreact` + `compile-client` **0 errors** at 20:15. The 20:15 compile does **not** include the later `mcpOAuth.ts` discovery/cancel change.
- Last root tests before the OAuth test additions: **151/152**. Sole fail was `tests/gateCheckRunner.test.ts` because gate-check failed.
- Last gate-check: **FAIL**, only `SidebarChat.tsx` stale (checked 2026-12-23, changed 2026-12-26). 20 changed source files, 19 covered.

**Half done**
- OAuth store `~/.cursor-void/mcp-oauth.json`: Resend and Airtable have client registration and a code verifier, **no access token**. Slack, Klaviyo, and Stripe have no store entry.
- Airtable browser login was opened (`authorize host airtable.com`, `client_id` present) and then **stopped** for this handoff. Port 18787 is free. No token was saved.
- Resend login reached `api.resend.com` with `client_id`, then timed out at 180s with no callback.
- Owner said SITE has the API keys. SITE `.env` has `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, `KLAVIYO_PRIVATE_API_KEY`. Slack there is webhook URLs only. No Airtable key name was found. **Do not copy SITE `.env` or those values into CURSOR-VOID or `~/.cursor/mcp.json`.** Cross-project secret isolation: SITE owns them. This Void environment does not have those key names set, and CURSOR-VOID has no `.env`.
- iClone MCP `127.0.0.1:8766` was not listening. VoiceStudio `3900` was listening.
- SidebarChat in-app **Context Usage** check was not redone. Computer Use was stopped earlier by the owner (`user_aborted`). Do not resume GUI control unless the owner starts a new control session.
- No commit, merge, or push. Owner said fix / get MCPs up, not **debug**.

**Exact next step**
1. Read this file and restate it before editing.
2. Recompile void-src after the uncompiled `mcpOAuth.ts` change: `npm run buildreact` is only required if React sources changed; `mcpOAuth.ts` is main-process, so `compile-client` is enough unless React files changed again.
3. Finish MCP auth without copying SITE secrets: owner completes OAuth in the browser for slack, airtable, klaviyo, stripe, resend. Slack needs the pre-registered `auth.CLIENT_ID` already in `~/.cursor/mcp.json` (do not print it). Then start iClone and Plugins → mc-iclone8-mcp → Start.
4. Re-run `node --experimental-strip-types tests/mcpListToolsGate.ts`. Do not pass `--oauth` unless the owner is ready to approve each browser login. Target **13/13**.
5. In the dev app, open agent chat, click **Context Usage**, and add a `docs/gate-checks.md` pass row dated on or after the SidebarChat change date.
6. Two clean passes of `tests/*.test.ts` and `node scripts/gate-check.mjs`. Commit only if the owner says **debug**.

**Commands**

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
node --experimental-strip-types --test tests/mcpOAuth.test.ts
node --experimental-strip-types tests/mcpListToolsGate.ts
node --experimental-strip-types --test tests/*.test.ts
node scripts/gate-check.mjs
```

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
node ./node_modules/gulp/bin/gulp.js compile-client
```

One-shot OAuth, only when the owner will approve the browser tab. Does not print tokens:

```powershell
node --experimental-strip-types tests/mcpOAuthOnce.ts https://mcp.airtable.com/mcp
```

**Failing tests / checks (last verified)**
- `node scripts/gate-check.mjs`: **FAIL** — `SidebarChat.tsx` check older than the change.
- `tests/gateCheckRunner.test.ts`: fails while gate-check fails. Last suite **151/152**. Not re-run after the 4th `mcpOAuth` test or the handoff stop.
- `tests/mcpListToolsGate.ts`: **FAIL 7/13**. Still failing: slack, airtable, klaviyo, stripe, resend (401), mc-iclone8-mcp (connection refused on 8766).
- `compile-client` after the latest `mcpOAuth.ts` edit: **PASS** 0 errors at 20:25 (2.72 min). Compiled `mcpOAuth.js` is newer than the source and contains `oauthServerUrl` / callback cancel.

### Continuation — 2026-12-26 22:01 — **stopped; not 100%**

This chat followed the 20:21 exact next step. Owner did not say **debug**. No commit, merge, or push. SITE secrets were not copied.

**Done**
- Restated the 20:21 handoff before edits.
- `tests/mcpOAuth.test.ts` **4/4**.
- `compile-client` **0 errors** at 20:25. React sources were not newer than 20:15, so `buildreact` was not re-run. `out/.../sidebar-tsx/index.js` still contains **Context Usage**.
- iClone.exe launched. Process is running. Port **8766** is still down.
- `tests/mcpListToolsGate.ts` without `--oauth`: **7/13**. Same PASS set as 20:21. FAIL: slack, airtable, klaviyo, stripe, resend (401); mc-iclone8-mcp (`ECONNREFUSED 127.0.0.1:8766`).
- Root tests **153/154**. Sole fail: `tests/gateCheckRunner.test.ts` while gate-check fails.
- `node scripts/gate-check.mjs`: **FAIL**, only `SidebarChat.tsx` stale (checked 2026-12-23, dirty file counts as 2026-12-26). 20 changed source files, 19 covered.
- OAuth store still has Resend and Airtable entries with no access token. Port **18787** is free. VoiceStudio **3900** is listening.
- Computer Use was not resumed (`user_aborted` earlier). No `--oauth` browser logins were started.

**Half done / blocked on owner**
- OAuth: owner must approve browser login for slack, airtable, klaviyo, stripe, resend. Slack uses the pre-registered `auth.CLIENT_ID` already in `~/.cursor/mcp.json` (do not print it). Do not copy SITE `.env` keys.
- iClone is open; Plugins → mc-iclone8-mcp → Start is still required so `127.0.0.1:8766` listens.
- SidebarChat in-app **Context Usage** click is still undone. Add a `docs/gate-checks.md` pass row dated on or after the SidebarChat change date only after that click.

**Exact next step**
1. Read this file and restate it before editing.
2. Owner completes OAuth in the browser for slack, airtable, klaviyo, stripe, resend. Then Plugins → mc-iclone8-mcp → Start in the already-open iClone.
3. Re-run `node --experimental-strip-types tests/mcpListToolsGate.ts`. Pass `--oauth` only when the owner is ready to approve each browser login. Target **13/13**.
4. In the dev app, open agent chat, click **Context Usage**, and add a `docs/gate-checks.md` pass row dated on or after the SidebarChat change date.
5. Two clean passes of `tests/*.test.ts` and `node scripts/gate-check.mjs`. Commit only if the owner says **debug**.

### Continuation — 2026-12-26 22:07 — **MCP skipped; gate-check PASS; not committed**

Owner said skip the MCP part and continue. No commit, merge, or push (owner did not say **debug**). SITE secrets were not copied.

**Done**
- Restated the 22:01 handoff before edits.
- Launched `void-src\scripts\code.bat` on `CURSOR-VOID`. Empty thread, Agent mode.
- In-app **Context Usage** click: meter **~17K / 33K · 51%**. Breakdown fully visible: System prompt 2.5K, Tool definitions 1.9K, Rules 3.2K, MCP & dynamic tools 8.7K, Subagent definitions 381. PLAN 7.3 #26 clipping gone. `docs/gate-checks.md` pass row dated 2026-12-26.
- Two clean passes, no edits in between: `tests/*.test.ts` **154/154** and `node scripts/gate-check.mjs` **GATE CHECK: PASS** (20/20 covered).

**Skipped this chat**
- MCP OAuth, iClone plugin start, and `mcpListToolsGate.ts`. Last run remains **7/13**. PLAN §8 Phase 1 gate still wants **13/13**.

**Exact next step**
1. Read this file and restate it before editing.
2. Phase 1 remains open until MCP **13/13**: owner OAuth for slack/airtable/klaviyo/stripe/resend, iClone Plugins → mc-iclone8-mcp → Start, then `mcpListToolsGate.ts`. SITE secrets stay in SITE.
3. Ollama latency diagnosis from 2026-12-23 is still after closeout and does not block this DEBUG.

### DEBUG verify (fast vs full)

| Tier | When | Commands | ~Time |
|------|------|----------|--------|
| **Fast** | Docs/tests only; void-src SHA still `2bd4976` on ledger | `tests/*.test.ts` ×2 + `gate-check.mjs` ×2 | **~4–11 s** (140 tests) |
| **Full** | void-src changed (this slice) | Above + **`npm run buildreact`** then **`node ./node_modules/gulp/bin/gulp.js compile-client`** once on pass 1 (compile-client alone leaves stale React bundles) | **+~7 min** |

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

### Failing checks (as of 2026-12-23)

| Check | Result |
|-------|--------|
| `tests/*.test.ts` | **154/154** (2026-12-26 22:07, two clean passes) |
| `node scripts/gate-check.mjs` | **PASS** 20/20 (2026-12-26 22:07) |
| `void-src` `compile-client` | **PASS** 0 errors (2026-12-26 20:25); includes `mcpOAuth.ts` discovery/cancel |
| `tests/brainBackend.test.ts` | **PASS** |
| `tests/contextUsage.test.ts` | **PASS** 6/6 (incl. ContextUsageMeter render) |
| `tests/mcpListToolsGate.ts` | **FAIL** 7/13 — OAuth servers + iClone |
| Ollama `qwen3.5:9b` smoke | **PASS** but **232 s** (too slow — see Ollama status) |
| Ollama `qwen3-coder:30b` smoke | **Not finished** (> ~350 s, interrupted) |
| **In-app Phase 1 gate** | **Open** |
| `liveSmoke` | **PASS** 5/5 (2026-12-21); skip unless OpenRouter regression |

---

## Where you are (PLAN)

| Step | Status |
|------|--------|
| Phase 0 | **Closed** |
| Phase 1 in-app | **Next** — MCP 13/13 still open (owner skipped this chat). gate-check **PASS**. optional usage SQLite |
| Pre-launch Ollama + context meter | **Landed** `c830c8b` / `75f9905` |

---

## Rules for agents

| Shorthand | Meaning |
|-----------|---------|
| **debug** / **run debug** | Two clean passes → gate rows → commit → merge → push (`step-gate.mdc`) |
| **next** | Phase 1 gate + fix `gate-check.mjs` blockers above |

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