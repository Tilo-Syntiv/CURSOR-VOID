# CURSOR-VOID

**This repo:** `C:\Users\lazar\Downloads\Github\CURSOR-VOID` — not Filter-Hero/SITE.

**Cursor rules from other repos:** [docs/CURSOR-RULES-SOURCES.md](docs/CURSOR-RULES-SOURCES.md) lists **MISC**, **SITE**, **JARVIS-FOREVER**, **voideditor/void**, and `~/.cursor`. Void work uses `cursor-void-skills-and-verify.mdc`; SITE/Filter Hero rules are inherited and apply only to shop tasks.

## Stack

Package manager: **npm** (root router tests); **void-src** uses npm per `void-src/AGENTS.md`.

| Action | Command |
|--------|---------|
| Router / gate tests | From repo root (Node 22.6+): `node --experimental-strip-types --test tests/*.test.ts` |
| Gate check | `node scripts/gate-check.mjs` |
| void-src compile | See `void-src/AGENTS.md` |
| Dev app | `void-src\scripts\code.bat` |

## Token-saving guardrails

- Prefer grep/glob before full-file reads; use line ranges on large files.
- One targeted test file unless the user asks for the full suite.
- Quiet CLI flags (-q, --silent, --reporter=dot).
- Repeated failures on the same issue: use the escalation pack (`escalate-to-helium`, `deep-fixer`) per `docs/PLAN.md` Appendix B — not a blind stop after two tries.
- Terse replies unless asked otherwise.

## Baseline

Always-on **only**: `~/.cursor/rules/global-core.mdc` (do not duplicate those rules in this repo).
Project rules: project-specific `.cursor/rules/*.mdc` only (`alwaysApply: false`).
Bulk rollout: `scripts/propagate-all.ps1` from MISC.