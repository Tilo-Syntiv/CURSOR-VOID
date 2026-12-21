# Handoff — Cursor Void

**Updated:** 2026-12-21 (liveSmoke 5/5; keybinds ready to land on **debug** push)  
**Plan (only roadmap):** `docs/PLAN.md`  
**Workspace:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID`  
**Prior transcript:** `C:\Users\lazar\.cursor\hooks\state\transcripts\28dc105c-b74e-4fe3-bc39-0a3c228242c3.jsonl`

---

## Commits (landed)

| Repo | Branch | HEAD | Remote |
|------|--------|------|--------|
| Root `CURSOR-VOID/` | `main` | `c255b33` | `origin` → `Tilo-Syntiv/CURSOR-VOID` (`main` = local = remote) |
| `void-src/` | `phase/00-cursor-void` | `7014feb` | `syntiv` → `Tilo-Syntiv/void` (fork); `origin` stays `voideditor/void` (read-only) |

**2026-12-21:** `gh auth switch -u Tilo-Syntiv` (active); `git push -u origin main` OK (`c255b33`); `git push syntiv phase/00-cursor-void` OK (`7014feb`). Router **97/97**.

---

## Agent continuation — **start next chat here**

### Exact next step

**PLAN §8:** nested `AGENTS.md` walk + relabel settings **User rules** (`aiInstructions`); @-mention rules (Phase 1 item 6 partial). Optional: wire agent **edit tool** sends to Qwen (`edit` route). Owner one-time: paste Cursor user rules into **User rules** (drop `/add-plugin figma` per PLAN §10).

`modelRoutingService` is wired for **Chat/Agent, Apply, Cmd+K, SCM**.

**Done:** liveSmoke **5/5** → `docs/liveSmoke-output.txt`; Appendix A keybinds (local until pushed).  
**Do not redo** auth/routing/liveSmoke unless regression.

**Failing tests:** router **97 pass**; liveSmoke **5/5** (owner key, 2026-12-21).

Root may show untracked `.cursor/rules`, `.cursor/skills`, `scripts/` from propagate — ignore unless owner commits.

---

## Where you are (PLAN)

### Phase 0 — **closed**

### Phase 1 — in progress (`docs/PLAN.md` §8)

| Step | Status |
|------|--------|
| §7.3 defects (most) | [x] 2026-12-21 |
| `usageService` + panel | [x] 2026-12-21 |
| `modelRoutingService` | [x] Chat, Apply, Cmd+K, SCM |
| `tests/liveSmoke.ts` | [x] 5/5 (`docs/liveSmoke-output.txt`) |
| Keybinds Ctrl+I / L / E | [x] (push with **debug** commit) |
| Nested `AGENTS.md` | In progress |
| User rules field (label + copy) | Pending |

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
| **next** | nested AGENTS + user-rules UI; @-mention rules |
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
| Auth verify 2026-12-21 | `Tilo-Syntiv` active; pushes up-to-date; router 97/97 |
| Compaction 2026-12-21 | HANDOFF refreshed; router 97/97; next = liveSmoke + keybinds |
| §8 keybinds 2026-12-21 | Ctrl+I/L/E + Shift+L; router 97/97; liveSmoke deferred (no key) |
| Debug 2026-12-21 | liveSmoke 5/5; router 97/97 ×2; keybinds + output committed |