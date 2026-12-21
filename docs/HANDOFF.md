# Handoff — Cursor Void

**Updated:** 2026-12-21 (GitHub auth fixed; modelRouting wired for Apply/Cmd+K/SCM)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`

---

## Commits (landed)

| Repo | Branch | HEAD | Remote |
|------|--------|------|--------|
| Root `CURSOR-VOID/` | `main` | `f145afa` | `origin` → `Tilo-Syntiv/CURSOR-VOID` |
| `void-src/` | `phase/00-cursor-void` | `74f18e3` | `syntiv` → `Tilo-Syntiv/void` (fork); `origin` stays `voideditor/void` (read-only) |

**2026-12-21:** `gh auth switch -u Tilo-Syntiv`; root `main` pushed; fork `Tilo-Syntiv/void` created; `phase/00-cursor-void` pushed to `syntiv`.

---

## Agent continuation — **start next chat here**

### Exact next step

**PLAN §8:** `tests/liveSmoke.ts` (not run); keybinds **Ctrl+I / L / E**; optional agent **edit tool** → Qwen route (routing table already has `edit`).

`modelRoutingService` is wired for **Chat/Agent, Apply, Cmd+K, SCM** (`editCodeService.ts`, `voidSCMService.ts`, `chatThreadService.ts`).

---

## Where you are (PLAN)

### Phase 0 — **closed**

### Phase 1 — in progress (`docs/PLAN.md` §8)

| Step | Status |
|------|--------|
| §7.3 defects (most) | [x] 2026-12-21 |
| `usageService` + panel | [x] 2026-12-21 |
| `modelRoutingService` | [x] Chat, Apply, Cmd+K, SCM |
| `tests/liveSmoke.ts` | Not run |
| Keybinds Ctrl+I / L / E | Pending |

---

## Verify (every debug pass)

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID
node --experimental-strip-types --test tests/modelRouting.test.ts
```

Expect **97 pass** (Node 22.6+).

---

## void-src push (fork)

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
git push syntiv phase/00-cursor-void
```

Do **not** force-push `voideditor/void`. See `.cursor/rules/step-gate.mdc` **Deferred checks** if upstream push is deferred.

---

## Rules for agents

| Shorthand | Meaning |
|-----------|---------|
| **next** | PLAN §8: live smoke, keybinds |
| **debug** | `debug` skill → `step-gate.mdc` → two passes → commit → push |

---

## Owner pitfall: PowerShell vs CMD for PATH

```powershell
cd C:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
$env:PATH = "$PWD\.tools\node-v20.18.2-win-x64;$env:PATH"
npm run watch
```

Router tests: **system Node 22+**, not portable 20.

---

## Pass log (archive)

| Pass | Result |
|------|--------|
| Phase 0 | Build, smoke, Spectre, compile 0 errors |
| Debug 2026-12-21 | Router 97/97; push 403 → fixed Tilo-Syntiv |
| Auth + wire 2026-12-21 | Push OK; router 97/97; Apply/Cmd+K/SCM wired |
| Debug 2026-12-21 (gate) | Router 97/97 ×2; HANDOFF SHA fix; orphan import removed |