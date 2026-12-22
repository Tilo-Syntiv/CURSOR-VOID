# Handoff — Cursor Void

**Updated:** 2026-12-21 (Phase 1 gate coverage + blockers 19/22; `gate-check` PASS; ledger updated locally, uncommitted)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`  
**Prior transcript:** `C:\Users\lazar\.cursor\hooks\state\transcripts\fe4ef215-e456-49d3-a26a-662308420ce5.jsonl`

---

## Commits (landed)

| Repo | Branch | HEAD | Remote |
|------|--------|------|--------|
| Root `CURSOR-VOID/` | `main` | `6a5388d` | `origin` → `Tilo-Syntiv/CURSOR-VOID` |
| `void-src/` | `phase/00-cursor-void` | `a8e628b` | `syntiv` → `Tilo-Syntiv/void` |

**Not committed (working tree):** PLAN §7.3 fixes (18–20, 22), `mdcFrontmatter.ts`, `gitignoreMatch.ts`, gate docs, `tests/cursorVoidGateBlockers.test.ts`, rules-provenance docs, Hermes setup scripts, many `.cursor/*` and dirty `void-src/` edits. Owner must ask before commit.

---

## Agent continuation — **start next chat here**

### Done (this session)

- **DEBUG / step gate:** PLAN §7.3 **items 18, 19, 20, 22** implemented and marked Fixed in `docs/PLAN.md`.
  - **18:** `void-src/.../common/mdcFrontmatter.ts` — CRLF/BOM normalization; `rulesService.ts` imports it.
  - **19:** `void-src/.../common/gitignoreMatch.ts` — glob matching without invalid regex; `cursorIgnoreService.ts` imports it.
  - **20:** `mergeReasoningDetailsChunks()` in `modelRouting.ts`; `sendLLMMessage.impl.ts` uses it.
  - **22:** `unpolledSpendUsd` in `usageMainService.ts`; `releaseBudget` on `_callAbort` in `sendLLMMessageChannel.ts`.
- **Tests:** `tests/cursorVoidGateBlockers.test.ts` added; **`node --experimental-strip-types --test tests/*.test.ts` → 104/104 pass** (two clean passes run 2026-12-21).
- **`docs/gate-checks.md`:** pass rows for the above files; **no** fail rows for 18/19.
- **Earlier same thread (not necessarily committed):** Hermes OpenRouter brains scripts, Obsidian MCP disabled in Hermes config, `docs/CURSOR-RULES-SOURCES.md`.

### Half done

- **Coverage gate:** `node scripts/gate-check.mjs` → **GATE CHECK: PASS** (45/45 since ledger `6703a7d`). **`tests/gateCoveragePhase1.test.ts`** + existing tests; **`docs/gate-ledger.json`** updated locally (**not committed**).
- **§7.3 blockers 18–20, 19, 22:** fixed in tree; PLAN §7.3 status updated for 19/22.
- **§7.3 still open:** 21, 23, 24, 25 (and older 7, 8, 12 partial).
- **@-mention rules** (PLAN §8 step 6): not started.
- **Phase 1 gate criteria** (PLAN §8): coverage gate passes; **`void-src` `npm run compile`** **0 errors** (2026-12-21). Still to prove in-app: usage panel timings, MCP 13 servers, `.cursorignore` in UI, ceiling message (manual gate rows).

### Exact next step

1. Fix **§7.3 items 21, 23–25** per PLAN §8 order.
2. **@-mention rules** (PLAN §8 step 6).
3. Owner **commit** when ready (ledger + gate tests + void-src TS fixes); **no push** unless owner asks.

**Do not redo** liveSmoke 5/5 or router work unless regression.

### Commands to run

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
node --experimental-strip-types --test tests/*.test.ts
node scripts/gate-check.mjs
```

void-src compile (from `void-src/`, PATH to `.tools/node` per HANDOFF pitfall):

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
npm run compile
```

After gate PASS, two clean passes:

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
node scripts/gate-check.mjs --update-ledger
```

### Failing checks

| Check | Result |
|-------|--------|
| `tests/*.test.ts` | **PASS** 117/117 ×2 (2026-12-21) |
| `node scripts/gate-check.mjs` | **PASS** — 45/45 covered |
| `void-src` `npm run compile` | **PASS** — 0 errors (2026-12-21) |
| `liveSmoke` | **PASS** 5/5 (unchanged; non-streaming) |

**Unexercised sample (full list from last run):** `product.json`, `app.ts`, `chatThreadService.ts`, `convertToLLMMessageService.ts`, `editCodeService.ts`, React usage/settings/onboarding, `toolsService.ts`, `usagePane.ts`, `void.contribution.ts`, `modelRoutingService.ts`, `mcpService.ts`, `voidSettingsTypes.ts`, `mcpChannel.ts`, etc.

---

## Where you are (PLAN)

### Phase 0 — **closed**

### Phase 1 — in progress (`docs/PLAN.md` §8)

| Step | Status |
|------|--------|
| §7.3 defects 1–17 | Mostly fixed; 7, 8, 12 partly open |
| §7.3 defects 18–25 | **18–20, 22 fixed**; **21, 23–25 open** |
| `usageService` + panel | [x] |
| `modelRoutingService` | [x] Chat, Apply, Cmd+K, SCM |
| `tests/liveSmoke.ts` | [x] 5/5 |
| **Phase 1 gate** | **Coverage + compile pass**; §7.3 21, 23–25 + in-app criteria remain |

---

## Rules for agents

| Shorthand | Meaning |
|-----------|---------|
| **next** | Gate coverage for 34 files → PASS → items 21, 23–25 → @-mention rules |
| **debug** | `debug` skill → `step-gate.mdc` → two passes → commit/push only if owner asked |

Project: `docs/HANDOFF.md`, `docs/PLAN.md`, `.cursor/rules/step-gate.mdc`, `cursor-void-skills-and-verify.mdc`. User global rules: `%USERPROFILE%\.cursor\rules` (always apply).

---

## void-src push (fork)

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
git push syntiv phase/00-cursor-void
```

Do **not** force-push `voideditor/void`.

---

## Pass log (archive)

| Pass | Result |
|------|--------|
| DEBUG 2026-12-21 (compaction) | Tests **104/104 ×2**; gate-check **FAIL** (34 unexercised); blockers 18–20, 22 fixed in tree, uncommitted |
| DEBUG 2026-12-21 (continuation) | Tests **117/117 ×2**; gate-check **PASS** (45/45); compile **0 errors**; gitignore 19 + unpolled ledger 22; ledger updated, uncommitted |