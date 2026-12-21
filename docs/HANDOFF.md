# Handoff — Cursor Void (finish Phase 0 build gate)

**Updated:** 2026-12-20 (evening)  
**Branch:** `void-src` → `phase/00-cursor-void` (uncommitted code changes)  
**Plan:** `docs/PLAN.md` (**single source of truth**)  
**Blocking task:** Finish **Phase 0 build gate** — `npm run watch` (0 errors) + `scripts\code.bat`  
**Done 2026-12-21:** Spectre libs present; `npm-install-devcmd.cmd` exit **0** (~11m).

### Code landed this session (PLAN Phase 0 + early Phase 1 defects)

| Item | Status |
|------|--------|
| §7.3 #13–14 `product.json` licence + new Win AppIds | Done |
| §7.3 #17 Tab autocomplete removed | Done (`autocompleteService.ts`, settings/onboarding UI) |
| §8 Phase 0 OpenRouter-only Settings + onboarding | Done (`cursorVoidSettingsProviderNames`) |
| §8 Phase 0 Jarvis persona (chat system prompt) | Done (`prompts.ts`) |
| `void-src/AGENTS.md` escalation + build commands | Done |
| §7.3 #1–2,4–5 `rulesService` BOM, relative globs, `.cursor-void/rules`, scoped reload | Done |
| §7.3 #6–10 `cursorIgnoreService` relative gitignore-ish match, negation, watch fixes | Partial (no `ignore` npm pkg yet) |
| Icons / custom dark theme (Phase 0 #4) | Not started |
| Build gate (Spectre + `npm install`) | **Still blocked** — see below |

---

## Goal for the next agent

Get **legacy Void** building on this machine so Cursor-Void dev work can continue:

1. **MSVC Spectre-mitigated libs** installed (real folder, not CLI no-op).
2. **`npm install`** completes in `void-src` using **Node 20.18.2**.
3. **`npm run watch`** (or Ctrl+Shift+B) compiles with **0 errors**.
4. **`.\scripts\code.bat`** opens Developer Mode window.

Only after that: resume Phase 1 features (usage panel, model routing, etc.).

---

## What went wrong (build environment)

| Issue | What happened |
|-------|----------------|
| **291-package VS update** | Installer hung on *Uninstalling Win11SDK_10.0.26100* (~14%). Likely combined with **USB H: at 100%** disk active time → system felt frozen. |
| **SDK vs node-gyp** | After abort, `node-gyp` reported **missing Windows SDK** even though `C:\Program Files (x86)\Windows Kits\10\Include\10.0.26100.0` exists on disk — SDK **not registered** on the Build Tools instance (`vswhere -requires Windows11SDK.26100` returned nothing). |
| **Spectre (MSB8040)** | Still **no** `...\MSVC\14.44.35207\lib\spectre`. This is the **current** `npm install` blocker when using `vcvars64`. |
| **CLI `setup modify`** | `Microsoft.VisualStudio.Component.VC.14.44.17.14.x86.x64.Spectre` often returns **exit 87**. `VC.Runtimes.x86.x64.Spectre` returned **0** but did **not** create `lib\spectre` (false success). |

**Latest failed command:** `void-src\.tools\npm-install-devcmd.cmd` → **MSB8040** on `@vscode/windows-registry`.  
**SpectreMitigation=false** via `npm_config_msbuild_args` did **not** bypass MSB8040 (msbuild still requires Spectre libs for these vcxproj defaults).

---

## What is already done

### Repo / product (Phase 0–1 code, not verified in app)

- Clone: `void-src/` from `voideditor/void` legacy.
- `product.json` rebrand (Cursor name, `cursor-void`, Open VSX, etc.).
- Phase 1 loaders: `rulesService`, `cursorIgnoreService`, MCP merge, `.cursor-void` escalation copied.
- Escalation: `~/.cursor-void/` + `void-src/.cursor-void/`.

### Node 20.18.2 (no global nvm)

- Portable Node: `void-src\.tools\node-v20.18.2-win-x64\`
- **Always** put that on `PATH` before `npm` (scripts below do this).

### Helper scripts (`void-src\.tools\`)

| Script | Purpose |
|--------|---------|
| `npm-install-devcmd.cmd` | **Use this** — `vcvars64.bat` + Node 20 + `npm install` |
| `npm-install.cmd` | Node 20 only (fails without vcvars / Spectre) |
| `install-spectre-admin.cmd` | Admin Spectre (primary IDs + Runtimes fallback) |
| `install-spectre-only-admin.cmd` | Single component `VC.14.44.17.14.x86.x64.Spectre` |
| `install-windows-sdk-admin.cmd` | `Windows11SDK.26100` component |
| `install-vs-build-prereqs-admin.cmd` | SDK + Spectre bundle |
| `stop-stale-installer.cmd` | Kill stuck `setup.exe` / `msiexec` after closing UI |
| `fix-and-build.cmd` | Spectre check → admin install → npm |
| `scripts\cursor-void-build-gate.ps1` | Full gate orchestration |

---

## Exact finish procedure (next agent)

### 0. Prep (once)

1. **Unplug or eject USB H:** if Task Manager shows **Disk H: 100%** (reduces hangs).
2. **Reboot** if any VS install was cancelled mid-flight.
3. Close all **Visual Studio Installer** windows; run `void-src\.tools\stop-stale-installer.cmd` if needed.

### 1. Repair Build Tools + Spectre (GUI — preferred when CLI returns 87)

1. Open **Visual Studio Installer**.
2. **Build Tools 2022** → **More** → **Repair** (if offered) — wait until done.
3. **Modify** → **Individual components** → search **Spectre** → enable **only**:
   - **MSVC v143 – VS 2022 C++ x64/x86 Spectre-mitigated libs (v14.44-17.14)**  
     Component ID: `Microsoft.VisualStudio.Component.VC.14.44.17.14.x86.x64.Spectre`
   - **C++ v14.44 ATL … Spectre Mitigations (x86 & x64)** — optional but in `HOW_TO_CONTRIBUTE.md`
   - **C++ v14.44 MFC … Spectre Mitigations (x86 & x64)** — optional
4. Also confirm **Windows 11 SDK (10.0.26100)** is checked under SDK section.
5. **Modify** — should be **tens** of packages, **not** 291. If it tries a full channel update again, **cancel** and use Repair first.

### 2. Verify prerequisites

```powershell
Test-Path "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\14.44.35207\lib\spectre"
# Must be True

& "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.Windows11SDK.26100 -property installationPath
# Should print Build Tools path
```

### 3. npm install

```cmd
cd /d c:\Users\lazar\Downloads\Github\CURSOR-VOID\void-src
.tools\npm-install-devcmd.cmd
```

**Done when:** exit code **0**, no `MSB8040`, no `missing any Windows SDK`.

### 4. Compile + run

```cmd
cd void-src
set PATH=%CD%\.tools\node-v20.18.2-win-x64;%PATH%
npm run watch
```

Wait for `Finished compilation with 0 errors` (can take several minutes first time).

New terminal:

```cmd
cd void-src
scripts\code.bat
```

Reload window inside dev app with Ctrl+R if needed.

### 5. Phase 0 gate checklist

- [ ] `lib\spectre` exists  
- [ ] `npm install` clean  
- [ ] `npm run watch` 0 errors  
- [ ] `code.bat` launches  
- [ ] Product shows **Cursor** / `cursor-void` identity (smoke)

Then update this HANDOFF and continue Phase 1 per `docs/PLAN.md`.

---

## Pass log (build gate attempts)

| Pass | Command | Result |
|------|---------|--------|
| 1 | `npm install` (Node 22) | Fail MSB8040 kerberos |
| 2 | `cursor-void-build-gate.ps1` | Node 20 OK; Spectre fail; npm fail |
| 3 | `npm-install-devcmd.cmd` | VS found; **MSB8040** windows-registry |
| 4 | `npm-install-devcmd.cmd` + SpectreMitigation=false | Still **MSB8040** |
| 5 | Admin `install-spectre-only` / SDK scripts | **exit 87** (CLI); Spectre folder still false |
| 6 | `install-spectre-gui.cmd` / `--focusedUi` | Installer opened; **`lib\spectre` still false** after session |
| 7 | `setup repair` (passive) | **exit 0** (~102s); Spectre CLI modify still **87** |
| 8 | `--focusedUi` Spectre + `Windows11SDK.26100` | Running — complete **Modify** in UI (may be on 2nd monitor) |

**Next pass:** when `lib\spectre` is True and vswhere sees `Windows11SDK.26100` → `npm-install-devcmd.cmd` → watch → `code.bat`.

---

## Rules for next agent

- **Global:** `%USERPROFILE%\.cursor\rules\global-core.mdc` (always apply).
- **Project:** `void-src/AGENTS.md`, scoped `.cursor/rules` if added.
- **Secrets:** never log or commit `.env`, MCP env values, keys.
- **Commits:** only when user asks.
- **Do not** start Phase 1 feature code until build gate checklist is green.

---

## Continue in new chat

Full prompt file: `%TEMP%\cursor-void-build-gate-prompt.txt` (created with this handoff).

Say **`link ok`** in the new chat after pressing Enter on the deeplink prompt.