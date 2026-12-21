# CURSOR-VOID

## Stack

Package manager: **TBD** (see lockfile).

| Action | Command |
|--------|---------|
| Dev | TBD |
| Build | TBD |
| Lint | TBD |
| Test | TBD |

## Token-saving guardrails

- Prefer grep/glob before full-file reads; use line ranges on large files.
- One targeted test file unless the user asks for the full suite.
- Quiet CLI flags (-q, --silent, --reporter=dot).
- After two failed fixes for the same error, stop and ask.
- Terse replies unless asked otherwise.

## Baseline

Always-on **only**: `~/.cursor/rules/global-core.mdc` (do not duplicate those rules in this repo).
Project rules: project-specific `.cursor/rules/*.mdc` only (`alwaysApply: false`).
Bulk rollout: `scripts/propagate-all.ps1` from MISC.
