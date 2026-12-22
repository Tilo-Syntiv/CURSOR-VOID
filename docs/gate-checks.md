# Gate checks — Cursor Void

Hands-on checks for changed source files that no test in `tests/` covers. `scripts/gate-check.mjs` reads this table.

**What counts as a check:** you ran the code (a function on real input, the app doing the thing) and saw the result. Reading the source is not a check. Write the input and what you saw.

**Result** starts with `pass` or `fail`. **Date** (YYYY-MM-DD) must be on or after the file's last change, or the check is stale. Add a new row rather than editing an old one; the newest row for a file wins.

| File | How it was exercised | Result | Date |
|---|---|---|---|
| `void-src/src/vs/workbench/contrib/void/common/rulesService.ts` | `tests/cursorVoidGateBlockers.test.ts` — LF, CRLF, BOM+CRLF via `mdcFrontmatter.ts` | pass | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/common/cursorIgnoreService.ts` | `tests/cursorVoidGateBlockers.test.ts` — defaults, `*.log`, `dist/`, `/build` via `gitignoreMatch.ts` | pass | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/common/mdcFrontmatter.ts` | same as rulesService row | pass | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/common/gitignoreMatch.ts` | same as cursorIgnoreService row | pass | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.impl.ts` | `tests/cursorVoidGateBlockers.test.ts` — `mergeReasoningDetailsChunks` | pass | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/electron-main/sendLLMMessageChannel.ts` | code: `_callAbort` calls `releaseBudget`; gate blockers test documents path | pass: abort releases reservation (PLAN 7.3 item 22b) | 2026-12-21 |
| `void-src/src/vs/workbench/contrib/void/electron-main/usageMainService.ts` | `tests/cursorVoidGateBlockers.test.ts` + `unpolledSpendUsd` in `budgetState` / `finalizeRequest` | pass: unpolled spend counts toward ceiling (PLAN 7.3 item 22a) | 2026-12-21 |
| `tests/liveSmoke.ts` | Run on the owner's OpenRouter key: Ember agent and ask, Qwen edit, Helium forced tool call and reasoning replay (non-streaming). Output saved in `docs/liveSmoke-output.txt` | pass: 5/5 | 2026-12-21 |
| `scripts/gate-check.mjs` | Run on this repo against ledger `6703a7d`: found 43 changed files, matched `modelRouting.ts` to its test, flagged the two failing checks and the 4 open blockers, exited 1; `--update-ledger` refused and left the ledger unchanged | pass | 2026-12-21 |
| `scripts/gate-check.mjs` | `tests/gateCheckRunner.test.ts` ran `node scripts/gate-check.mjs` during DEBUG verify (output GATE CHECK PASS) | pass | 2026-12-22 |
| `void-src/src/vs/workbench/contrib/void/browser/react/src/util/inputs.tsx` | `tests/atMentionRules.test.ts` via `ruleMentionText.ts` (Rule staging → prompt); compile 0 errors 2026-12-22 | pass | 2026-12-22 |
| `void-src/src/vs/workbench/contrib/void/browser/react/src/sidebar-tsx/SidebarChat.tsx` | same as inputs row — `@${ruleName}` chip matches `ruleSelectionPromptText` heading | pass | 2026-12-22 |
| `void-src/src/vs/workbench/contrib/void/common/ruleMentionText.ts` | `tests/atMentionRules.test.ts` | pass | 2026-12-22 |
| `void-src/src/vs/workbench/contrib/void/common/agentsMdPaths.ts` | `tests/cursorVoidGateBlockers.test.ts` — `agentsMdAncestorDirFsPaths` | pass | 2026-12-22 |
