# Handoff for Claude Desktop — rewrite CURSOR-VOID master plan

**Date:** 2026-12-20  
**Workspace:** `c:\Users\lazar\Downloads\Github\CURSOR-VOID`  
**Branch:** `void-src` → `phase/00-cursor-void`  
**Implementer handoff (code):** `docs/HANDOFF.md`

---

## 1. Your job

Produce a **single master plan** (Markdown) that **supersedes** `_plan.txt` in clarity and structure. You are **not** implementing code. You are rewriting the product/build plan for **one runtime only: Cursor-Void**.

**Output target filename (suggested):** `docs/PLAN.md`

---

## 2. Scope — read this first

| In scope | Out of scope |
|----------|--------------|
| **Cursor-Void** — the fork of legacy Void (`void-src/`) | Treating **Grok Build** (commercial Cursor) as a second product we operate or integrate |
| Windows 11 x64 personal editor | macOS / Linux builds |
| Feature **parity** with the 2026 reference IDE (docs formerly at docs.cursor.com / docs.grok.com/build) | Cloud agents, hosted git, team marketplace |
| Loading **existing** user config from standard paths (`~/.cursor/`, `~/.agents/`, etc.) | “What works today” in the user’s installed reference app |
| **Parody / naming** note in the plan: display name “Cursor”, distinct internal ids (`cursor-void`) | Publishing or distributing builds under others’ trademarks |

**Grok Build / Cursor 2026** appears in the plan only as:

- **Reference spec** — which features, modes, config file formats, and UX to copy.
- **Parody context** — why the app is named Cursor locally while ids differ.

Do **not** structure the plan around “Grok Build vs clone” or “bridge config into Grok for daily use.” The fork is the product.

---

## 3. What Cursor-Void is (one paragraph)

Fork **legacy** [voideditor/void](https://github.com/voideditor/void) (VS Code **1.99.3**, Electron **34.3.2**, ~11k lines in `src/vs/workbench/contrib/void/`). Keep Void’s Tab, Cmd+K, chat, agent, checkpoints, MCP, Apply. Add the reference product’s 2026 layer: `.mdc` rules, skills, subagents, hooks, commands, plugins, permissions, sandbox, worktrees, Plan/Ask/Debug modes, context compaction, etc. Rebrand for side-by-side install (`cursor-void`, `~/.cursor-void`, `%APPDATA%\Cursor Void`). **Jarvis** persona in **chat replies only**; code, comments, commits, PR text stay plain.

---

## 4. Source documents (read order)

| # | Path | Use |
|---|------|-----|
| 1 | `_plan.txt` | Full current plan — feature matrix, phases, config spec, model stack, risks (~713 lines) |
| 2 | `docs/HANDOFF.md` | **Ground truth for code landed** and build blockers |
| 3 | `README.md` | Repo layout, build commands |
| 4 | `_escalation/.cursor-void/` | Escalation pack source (`escalate-to-helium.mdc`, `deep-fixer`, `/escalate` skill) |
| 5 | Desktop `Cursor clone on Void research and build plan.docx` | Original formatted plan (optional) |

**Rule:** If `_plan.txt` says something is done but `HANDOFF.md` or `void-src` disagree, **believe HANDOFF + repo**.

---

## 5. Locked decisions (preserve unless you document a formal change)

| Topic | Decision |
|-------|----------|
| Base | `voideditor/void` **legacy** branch, not main (main is swarm app, not editor) |
| Reference feature set | 2026 IDE (Agent, Ask, Plan, Debug, skills, hooks, …) **plus classic Cmd+K inline edit** (reference removed it; fork keeps it) |
| Cloud / team | Local equivalents only (worktrees, local review, `~/.cursor/plugins/local/`) |
| Models — thinking | **Plan + Debug:** `google/gemini-helium` (regular API; **not** `:batch`) — 1M ctx — $1.50 / $7.50 per 1M |
| Models — everyday | **Agent, Ask, fast alias:** `meta/muse-ember-1.1` — 1M — $0.07 / $0.35 |
| Models — code | **Edits, Apply, Cmd+K, coder subagent:** `qwen/qwen3-coder-30b-a3b-instruct` — 262K — $0.07 / $0.28. **Brains do not write patches**; edit tool = file + instruction → Qwen |
| Tab | Local Ollama `qwen2.5-coder` |
| Identity | Display **Cursor**; `applicationName` **cursor-void**; data **`.cursor-void`**; protocol **cursor-void://** |
| Config share | Read user’s **`~/.cursor/`** (rules, skills, agents, hooks, mcp) and **`~/.agents/skills/`** in place — no conversion |
| Fork-only config | **`~/.cursor-void/`** and project **`.cursor-void/`** — escalation, Helium ids; reference IDE must not load these (isolation, not integration) |
| Marketplace | **Open VSX** (not Microsoft marketplace) |
| Platform | **Windows 11 x64 only** |

### 5.1 Model architecture — explain clearly in the new plan

Three **roles** (not interchangeable):

```text
Everyday:  Ember  → tools, loop, instructions to Qwen
Code:      Qwen   → all patch text
Hard:      Helium → Plan, Debug, deep-fixer, escalations (then Qwen applies)
Tab:       local qwen2.5-coder
```

**Composer-class behavior** in the reference product is the **benchmark** for routine agent work; the fork targets similar outcomes via **Ember + Qwen** at lower token cost, with **Helium** for hard reasoning — not via Cursor’s Composer 2.5 SKU.

### 5.2 Helium — fix common confusion in the rewrite

Use two labels everywhere:

| Label | Status |
|-------|--------|
| **Helium config added** | Yes — escalation pack in `_escalation/`, `void-src/.cursor-void/`, and user `~/.cursor-void/` (`escalate-to-helium.mdc`, `agents/deep-fixer.md`, `skills/escalate/SKILL.md`). `rulesService` loads `~/.cursor-void/rules` when the **fork** runs. |
| **Helium routing enforced** | **No** — `modelRoutingService` missing; `ChatMode` still `agent \| gather \| normal` (not Plan/Debug); `escalationService` backstop not built (Phase 3). Plan/Debug on Helium and automatic counters are **roadmap**. |

Escalation today is **soft** (always-on rule tells the agent to call `deep-fixer`); **hard** enforcement is Phase 3.

---

## 6. Implementation status (fork only)

**Runnable app:** **No.** `npm install` failed 2026-12-20 (Spectre-mitigated libs MSB8040; Node 22 vs required **20.18.2**).

### 6.1 Done in `void-src` (partial Phase 0–1)

- `product.json` — rebrand, Open VSX gallery
- `rulesService.ts` — `~/.cursor/rules`, project `.cursor/rules`, **`~/.cursor-void/rules`**, workspace root `AGENTS.md`
- `cursorIgnoreService.ts` — `.cursorignore` + defaults on agent **`read_file`** only
- `mcpService.ts` — merge `~/.cursor`, **`~/.cursor-void`**, workspace `mcp.json` + `${env:}`, `${userHome}`, `${workspaceFolder}`
- `convertToLLMMessageService.ts` — inject rules + AGENTS.md (`.voidrules` fallback)
- Escalation pack copied into `void-src/.cursor-void/`

### 6.2 Not done (from `_plan.txt` phases 0–5)

Summarize from `docs/HANDOFF.md` table: usage panel, **model routing**, user rules UI import, full ignore on all tools + Tab, skills index, Task/subagents, Plan/Debug modes, hooks (21 events), escalationService, sandbox, worktrees, browser, CLI, canvases, voice, etc.

### 6.3 Void legacy baseline (still true)

16 providers, per-feature model picks, agent/gather/normal, full tool set, checkpoints, MCP main process — see `_plan.txt` “Legacy Void baseline” section. Rewrite should keep a **short** baseline table, not duplicate all line counts unless useful.

---

## 7. Config paths (fork behavior)

| Path | Fork reads? | Purpose |
|------|-------------|---------|
| `~/.cursor/rules/`, project `.cursor/rules/**/*.mdc` | Yes | Rules |
| `~/.cursor/skills/`, `~/.agents/skills/`, `.claude`, `.codex` compat | Yes (per plan) | Skills |
| `~/.cursor/agents/` | Yes | Subagents |
| `~/.cursor/mcp.json`, workspace `.cursor/mcp.json` | Yes | MCP |
| `~/.cursor/hooks.json` | Yes (when hooks implemented) | Hooks |
| `~/.cursor-void/rules/`, agents/, skills/ | Yes — **fork only** | Escalation / Helium |
| `~/.cursor-void/mcp.json` | Yes (merged) | Optional fork MCP overlay |

**User inventory (no secrets):** ~35 personal skills in `~/.cursor/skills/`, ~1828 in `~/.agents/skills/`, custom agents `repo-explorer`, `verifier`, `security-auditor`; MCP server names listed in `_plan.txt` § Importing.

---

## 8. Reference parity checklist (spec only)

Use this as a **gap list for the fork**, not as documentation of another product.

For each reference feature in `_plan.txt` “Feature parity map” (41 rows), mark:

- **Void legacy** — already in fork base
- **Handoff done** — partial implementation listed in §6.1
- **Phase N** — planned
- **Omit / local substitute** — e.g. hosted git → `gh`

Include: classic **Cmd+K inline edit** (fork keeps; reference routed Cmd+K to agent).

---

## 9. Required sections in `docs/PLAN.md`

1. **Executive summary** (≤10 bullets)
2. **Product definition** — single runtime, reference = spec only, parody/naming note
3. **Model stack** — Ember / Qwen / Helium / Tab; edit pipeline; escalation; cost note (~21× Helium vs Ember)
4. **Legacy Void baseline** — what ships on day zero of fork
5. **Feature parity matrix** — with status column (legacy / done / phase / omit)
6. **Config & folder spec** — `.cursor` vs `.cursor-void`
7. **Architecture** — services under `void-src/.../contrib/void/` (existing + planned); main vs browser IPC pattern
8. **Phased roadmap 0–5** — each phase ends with a **testable gate**
   - **Phase 0 gate:** `npm install`, watch, `scripts/code.bat`, Open VSX smoke
   - **Phase 1 gate:** usage logging before heavy OpenRouter; model routing table live
9. **Risks** — old VS Code/Electron, native build, skill prompt bloat (1800+ → retrieval), Ember stall, Helium spend, Microsoft marketplace terms
10. **Import / day-one** — user’s `~/.cursor` works without migration
11. **Appendix** — keybindings (Windows), escalation triggers, 21 hook events, build blocker text below

### 9.1 Build blocker (copy into Phase 0)

```text
npm install failed 2026-12-20 in void-src:
  kerberos: MSB8040 Spectre-mitigated libraries (VS 2022 Build Tools)
  Node 22.x used; .nvmrc requires 20.18.2
Fix: HOW_TO_CONTRIBUTE.md → Spectre libs → Node 20.18.2 → npm install → watch → scripts/code.bat
```

### 9.2 Style

- Complete sentences; no telegraphic lists in prose sections
- Secrets by **name only**
- Do not invent features not in `_plan.txt` without labeling **proposed**

---

## 10. Open decisions (optional decision log in plan)

Claude may recommend; user has not locked these in chat:

- Tiny edits skip Qwen hop (Fast Apply only) — `_plan.txt` suggests yes for a few lines
- Monthly budget hard-stop: downgrade Plan/Debug from Helium to Ember
- Phase ordering: strict build gate before Phase 2 vs parallel docs
- Nested `AGENTS.md` walk — handoff notes root-only today in `rulesService`

---

## 11. Prompt to paste in Claude Desktop

Attach: this file, `_plan.txt`, `docs/HANDOFF.md`.

```text
Rewrite the CURSOR-VOID master plan per docs/HANDOFF-CLAUDE-PLAN-REWRITE.md.
Output docs/PLAN.md. Cursor-Void is the only runtime; Grok Build is reference/parody only—not a second product chapter.
Separate “Helium config added” from “Helium routing enforced.”
Keep locked model IDs and Windows-only scope unless you add a labeled “proposed change” subsection.
No secret values.
```

---

## 12. Conversation context for the rewrite (optional)

These clarifications came from plan Q&A (2026-12-20):

- **Brains vs code brain:** same cost tier, different jobs; together aim at **Composer-class routine work**, weaker on single-thread long agent cohesion unless Helium engages.
- **Helium:** thinking layer for Plan/Debug/escalation; Qwen still writes code after Helium plans.
- User rejected handoff framing that mixed **operating** the reference IDE with building the fork.

---

*End of handoff.*