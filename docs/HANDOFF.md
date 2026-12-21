# Handoff — Cursor Void

**Updated:** 2026-12-21 (evening, handoff — new chat)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`

---

## Commits (landed)

| Repo | Branch | Commit | Notes |
|------|--------|--------|--------|
| `void-src/` | `phase/00-cursor-void` | `4a43ae0` | Phase 1: `usageService`, panel, budget gate, rules/MCP/reasoning_details, ignore on tools |
| Root `CURSOR-VOID/` | `main` | (after push) | HANDOFF, `.cursor` void gate rules, `void-src` gitlink |

Phase 1 usage + config work committed locally (see commits table); root push updates `void-src` gitlink.

---

## Where you are now

### Phase 0 gate — **closed**

### Phase 1 — in progress (`docs/PLAN.md` §8)

**Gate before heavy OpenRouter:** `usageService` + usage panel (**Ctrl+Alt+U**), strict **$50** ceiling + 80% alert.

---

## Agent continuation — **start next chat here**

### Done this session (local, uncommitted)

| Area | Notes |
|------|--------|
| **reasoning_details** | Stream/store on OpenRouter; replay via `convertToLLMMessageService` + `chatThreadService` |
| **rulesService** §7.3 1–6 | YAML frontmatter, `fetch_rules`, agent-selectable catalog |
| **cursorIgnore** | `.cursorignore` on all path tools + search filter (`toolsService.ts`) |
| **MCP / OpenRouter send** | Prior session + `buildRequestBody`, client options (see void-src) |
| **Cursor config** | Copied `SITE` rules/skills; added `step-gate.mdc`, `git-manual-closeout.mdc`, `cursor-void-skills-and-verify.mdc`, `cursor-void-verify` skill |
| **Owner shorthand** | **debug** → `debug` skill → step gate (two passes → commit/merge/push); removed `root-cause-debug` from personal store |
| **usageService + panel** | SQLite log, `/api/v1/key` + `/api/v1/credits` poll, budget reserve/finalize on OpenRouter sends, **Ctrl+Alt+U**, status-bar `$(graph)` |

### Exact next step

1. **`modelRoutingService`** — chat wired (budget + health + sticky); extend to Apply/Cmd+K/SCM; then **`tests/liveSmoke.ts`**; keybinds **Ctrl+I**, **Ctrl+L**, **Ctrl+E** (`docs/PLAN.md` §8 Step B #3–5).

### Verify (every debug pass for this repo)

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
node --experimental-strip-types --test tests/modelRouting.test.ts
# expect: 97 pass (Node 22.6+)
```

Void gate docs: `.cursor/rules/cursor-void-skills-and-verify.mdc`, `.cursor/rules/step-gate.mdc`. Filter Hero `pnpm verify:*` skills are for SITE-style work only.

### Uncommitted paths (summary)

- **`void-src/`** submodule: LLM send, rules, tools, MCP, onboarding, `.tools` scripts, etc.
- **Root:** `docs/HANDOFF.md`, `.cursor/` (rules + skills), `.cursorignore` (from MISC/SITE copy)

### Owner actions

- **`npm run watch`** on Node 20 in `void-src`; **Ctrl+R** Cursor Dev after electron-main/browser edits.
- Last **debug** closeout: commit + push on `main` (root); `void-src` on `phase/00-cursor-void`.

---

## Exact next steps (PLAN §8 Step B checklist)

1. **§7.3 defects** — [x] MCP, OpenRouter send, reasoning_details, rulesService, cursorIgnore on all tools (2026-12-21). Remaining: nested `AGENTS.md`, user-rules settings field.
2. **`usageService`** + panel — [x] (2026-12-21)
3. **`modelRoutingService`** — in progress (chat path done locally)
4. **`tests/liveSmoke.ts`**
5. Keybinds **Ctrl+I**, **Ctrl+L**, **Ctrl+E**

---

## Rules for agents

| Shorthand | Meaning |
|-----------|---------|
| **next** | Next step in this file / `docs/PLAN.md` §8 |
| **debug** | `debug` skill → `.cursor/rules/step-gate.mdc` → `project-step-gate` (not the next PLAN task) |
| **Context ≥70%** | Update this section + `%TEMP%\cursor-void-phase1-continuation-prompt.txt`; `new-agent-chat` with `link ok` |

**Always read:** `docs/PLAN.md`, `docs/HANDOFF.md` (this section), `void-src/AGENTS.md`, `%USERPROFILE%\.cursor\rules\global-core.mdc`.

**Router tests:** Node 22+ from repo root, 97 pass.

---

## Owner pitfall: PowerShell vs CMD for PATH

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
npm run watch
```

Router tests use **system Node 22+**, not portable 20.

---

## Pass log (archive)

| Pass | Result |
|------|--------|
| Phase 0 | Build, smoke, Spectre, compile 0 errors |