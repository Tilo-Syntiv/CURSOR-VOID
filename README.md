# CURSOR-VOID

Personal **Cursor-on-Void** build workspace: legacy [voideditor/void](https://github.com/voideditor/void) (`legacy` branch) plus Cursor/Grok Build–compatible config loading and rebranding.

| Path | Purpose |
|------|---------|
| `void-src/` | VS Code 1.99 fork source (active development) |
| `_plan.txt` | Extracted research/build plan (from desktop docx) |
| `_escalation/` | Helium escalation pack (also installed to `~/.cursor-void/`) |
| `docs/HANDOFF.md` | Agent handoff / phase status |
| `docs/HANDOFF-CLAUDE-PLAN-REWRITE.md` | Brief for Claude Desktop to rewrite `docs/PLAN.md` |
| `docs/CURSOR-RULES-SOURCES.md` | **Which other repos** (MISC, SITE, JARVIS-FOREVER, void, `~/.cursor`) supplied `.cursor` rules/skills here |

## Build (Windows)

See `void-src/HOW_TO_CONTRIBUTE.md`: Node **20.18.2**, VS 2022 C++ workload, then in `void-src/`:

```powershell
npm install
# Ctrl+Shift+B in the repo, or: npm run watch
.\scripts\code.bat
```

## Identity (Phase 0)

- Display name: **Cursor**
- Side-by-side ids: `cursor-void`, `~/.cursor-void`, `%APPDATA%\Cursor Void`, `cursor-void://`
- Shared with Grok Build: `~/.cursor/` (rules, skills, MCP, hooks)
- Clone-only: `~/.cursor-void/` (escalation rule, deep-fixer, `/escalate`)

## Cursor rules provenance

`.cursor/rules` and `.cursor/skills` include copies from **[MISC](C:\Users\lazar\Downloads\Github\MISC)** (propagate + agent hygiene), **[Filter-Hero/SITE](C:\Users\lazar\Downloads\Github\SITE)** (shop — scoped, not for `void-src` work), **[JARVIS-FOREVER](C:\Users\lazar\Downloads\Github\JARVIS-FOREVER)** (escalation / persona), plus **`cursor-void-*`** rules native to this repo. Full index: [docs/CURSOR-RULES-SOURCES.md](docs/CURSOR-RULES-SOURCES.md).

## Local Hermes (OpenRouter brains)

Same Ember / Helium / Qwen routing as `modelRouting.ts`:

```powershell
node scripts/setup-hermes-cursor-void.mjs
hermes gateway restart
```

Hermes home on Windows: `%LOCALAPPDATA%\hermes`. In chat: `/model ember`, `/model helium`, `/model qwen`.