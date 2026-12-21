---
name: cursor-void-verify
description: Run Cursor Void gate checks — router tests and HANDOFF/PLAN alignment. Use on every debug pass for this repo.
disable-model-invocation: true
---

# Cursor Void verify

Run from repo root (`CURSOR-VOID`, not only `void-src`):

```powershell
node --experimental-strip-types --test tests/modelRouting.test.ts
```

Expect **97 pass** (Node 22.6+).

Before calling Phase 1 app work done:

1. Read `docs/HANDOFF.md` **Exact next steps** — must match `docs/PLAN.md` §8 (no skipped gates, e.g. usage panel before heavy OpenRouter).
2. After `void-src` edits: follow `void-src/AGENTS.md` (watch compile, reload Cursor Dev for electron-main).

Issues: Grep `docs/HANDOFF.md`; do not invent a second handoff policy.

On fail: fix, then restart the debug pass from the top (see `step-gate.mdc`).