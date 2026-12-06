<div align="center">

# Mark

A paginated desktop word processor and Markdown studio with WYSIWYG editing, mixed HTML/CSS support, KaTeX math, and direct PDF export.

[![License: MIT](https://img.shields.io/badge/License-MIT-14532D.svg?style=flat-square)](LICENSE)
[![Release](https://img.shields.io/github/v/release/cbladeOfficial/mark?style=flat-square&color=B45309)](https://github.com/cbladeOfficial/mark/releases)
[![Documentation](https://img.shields.io/badge/Docs-User%20Guide-14532D.svg?style=flat-square)](docs/index.html)
[![Platforms](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android-374151.svg?style=flat-square)](https://github.com/cbladeOfficial/mark/releases)

</div>

---

Mark combines a desktop ribbon interface with a live Markdown, HTML, CSS, and LaTeX document engine. Write directly on paginated sheets in WYSIWYG mode, paste raw source in Markdown mode, or inspect discrete pages side-by-side in Split view.

All projects save automatically to local storage, and documents export directly to PDF, standalone HTML, Markdown, or native print with headers, footers, page breaks, and live page counters.

## Screenshots

| WYSIWYG Editor & Ribbon | Split View & Find Highlighting |
| :---: | :---: |
| ![Mark WYSIWYG Editor](docs/screenshots/mark-wysiwyg.png) | ![Mark Split View and Find Highlighting](docs/screenshots/mark-split-find.png) |

| Full-Screen Print Preview (2-Up Spread) | Mobile & Android Interface |
| :---: | :---: |
| ![Mark Print Preview](docs/screenshots/mark-print-preview.png) | <img src="docs/screenshots/mark-mobile.png" alt="Mark Mobile Interface" width="260" /> |

| Built-in Documentation Reference |
| :---: |
| ![Mark Documentation Site](docs/screenshots/mark-docs.png) |

## Table of contents

- [Screenshots](#screenshots)
- [Editor modes](#editor-modes)
- [Supported markup and layout](#supported-markup-and-layout)
- [Installation](#installation)
  * [Desktop installers](#desktop-installers)
  * [Build from source](#build-from-source)
- [Automatic OTA Updates](#automatic-ota-updates)
- [Ribbon and customization](#ribbon-and-customization)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [License](#license)

---

## Editor modes

- **WYSIWYG** — Paginated editing surface with a centimeter ruler, margin and overflow guides, inline selection formatting, and click-to-edit LaTeX equations and page counter fields.
- **Split** — Monospaced Markdown, HTML, and LaTeX source editor paired with a live paginated page viewer.
- **Markdown** — Full-width source editor with line numbers, snippet bar, find and replace, and paste support for external documents.
- **Pages** — Multi-page reader and print preview showing discrete physical sheets (`A4`, `Letter`, `Legal`, `A5`) with running headers and footers.

## Supported markup and layout

- **GitHub Flavored Markdown** — Headings, nested lists, task checkboxes, single-Enter line breaks (`breaks: true`), tables, blockquotes, horizontal rules, inline code, `==highlight==`, and fenced code blocks with syntax highlighting.
- **HTML tags and inline CSS attributes** — Supports `<tab>` (`<tab/>`, `<tab count="2">`, `<tab width="48px">`), `<div align="center">`, `<p align="center">`, `<kbd>`, `<figure>`, `<figcaption>`, inline `<svg>`, and `<font family="arial" size="18pt" style="bold underline" color="#...">`, alongside `bgcolor`, `border-color`, `border-radius`, `padding`, and standard `style="..."` CSS.
- **LaTeX math (KaTeX)** — Inline `$...$` and `\(...\)`, display `$$...$$` and `\[...\]`, and environments such as `equation`, `align`, `gather`, and `bmatrix`.
- **Page breaks and overflow pagination** — Press `Ctrl+Enter` or insert `<!-- pagebreak -->`, `\pagebreak`, `\newpage`, or `<pagebreak />` to start a new physical page. Long sections flow onto subsequent pages based on page dimensions and margins.
- **Customizable Headers & Footers** — Edit or disable `Mark Document`, configure Left/Center/Right tokens (`{{page}}`, `{{totalPages}}`, `{{title}}`, `{{date}}`), and save preferences as the default for all new documents.
- **Shapes, Interactive Diagrams & Mouse Resizing** — Draw quick vector shapes and multi-node connected diagrams (`Insert -> Shapes`), and drag 8 MS-Word-style handles to resize images and SVG graphics interactively.
- **AI Document Copilot** — Run free-form editing instructions or 1-click "Enhance Whole Document" (`Home -> AI Copilot`) to fix headings/spacing, add balanced page breaks, style callouts, summarize content, generate a Table of Contents, or convert bullet lists into tables (offline or via custom OpenAI-compatible/Ollama LLM endpoints).
- **AI Image Finder & Diagram Generator** — Right-click selected text (or open `Insert -> AI Media`) to find context-relevant images, generate images from custom prompts, or synthesize vector diagrams offline.
- **Android Mobile App & Phone UI** — Packaged for Android (`Mark-1.0.0-android.apk`) using Capacitor with a responsive phone menu drawer, quick-action bottom formatting dock, vertically stacked Split view, and native file sharing.
- **Right-click selection context menu** — Rich context menu for selected text (mini format strip, case conversion, alignment, `Copy as Markdown`, LaTeX/callout wrapping, table operations) and graphics.
- **Stock images, SVG, and clipart** — Insert local PNG, JPG, or SVG files, search online stock photography, or insert color-customizable vector illustrations and clipart badges.
- **Full Documentation Website** — Complete offline and repository reference available in [docs/index.html](docs/index.html), also installed locally with desktop builds (`File -> Documentation & Guide`, `View -> User Guide`).
- **Automatic OTA Updates** — Built-in GitHub Release update checker and SHA-256 verified installer across Desktop (Windows, macOS, Linux) and Android, with user-controlled toggles under **Settings & OTA Updates**.
- **English spell checking** — Uses the system locale (with automatic regional detection for `en-US`, `en-GB`, `en-AU`, `en-CA`, and `en-IN`) across both WYSIWYG and Markdown editors, with right-click spelling suggestions and custom dictionary support in the desktop app.

## Installation

### Desktop installers

Prebuilt desktop installers and mobile builds for Windows (NSIS Setup `.exe` and portable `.exe`), macOS (`.dmg` / `.zip`), Linux (`.AppImage` / `.deb`), and Android (`.apk`) are published on the [Releases page](https://github.com/cbladeOfficial/mark/releases).

### Build from source

Requires Node.js 20+ and npm.

```bash
git clone https://github.com/cbladeOfficial/mark.git
cd mark
npm install
```

Run in development mode:

```bash
# Web dev server
npm run dev

# Electron desktop app (dev mode)
npm run electron:dev
```

Compile production executables:

```bash
# Build web bundle and launch desktop app
npm run electron:start

# Package desktop installer for your current OS
npm run desktop:dist
```

## Automatic OTA Updates

Mark includes a cross-platform Over-The-Air (OTA) updater powered by the repository's GitHub Releases (`cbladeOfficial/mark`) with SHA-256 verification and full user control:

- **Where to configure**: Open **Settings & OTA Updates** from the Title Bar gear icon, **View -> Settings**, **File -> Settings & Updates**, **About Mark -> Settings & Updates**, or **Mark Menu -> Settings & OTA Updates** on Android phones.
- **Configurable toggles** (enabled by default, persisted locally):
  - **Enable Automatic OTA Updates** — Checks for newer versions or updated builds on startup and every 6 hours in the background. Uncheck at any time to switch to manual checks only (`Auto-Updates Off`).
  - **Auto-Download & Stage Verified Updates** — Automatically downloads the matching platform binary in the background, verifies its SHA-256 digest against the release metadata, and stages it so you can install with one click (or automatically on app exit on Desktop).
- **Platform behavior**:
  - **Desktop (Windows, macOS, Linux)** — Detects both Setup and portable Windows `.exe` builds, macOS `.dmg` / `.zip`, and Linux `.AppImage` / `.deb`. On Windows Setup builds, choosing **Install & Relaunch** (or quitting while staged) runs a silent NSIS upgrade and relaunches Mark automatically; macOS and Linux open the verified package for installation.
  - **Android** — Downloads and SHA-256 verifies `Mark-1.0.0-android.apk` in the app's cache via the native `MarkUpdater` Capacitor plugin, checks Android's **Install unknown apps** permission if needed, and launches the system package installer.
  - **Web Studio** — Checks GitHub Releases for newer desktop/mobile packages and provides direct manual download links plus a **Check for Updates** trigger at any time.

## Ribbon and customization

- **Quick Access Toolbar and Ribbon** — Use the toolbar settings button to toggle visible ribbon tabs (`Home`, `Insert`, `Layout`, `View`) and customize Quick Access shortcuts (`Outline`, `Undo`, `Redo`, `New Blank Document`, `Export .md`, `Page Break`, `Print`, `Print Preview`).
- **System Font Chooser** — Lists document web fonts and fonts installed on your operating system, rendering each entry in its own typeface inside the dropdown.
- **Design and Theme Studio** — Switch between curated light and dark palettes or set custom colors for the ribbon, desk, surfaces, text, borders, corner radius style, and base document typography.

## Keyboard shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Tab` / `Shift+Tab` | Insert / remove `<tab>` stop in WYSIWYG or Markdown prose |
| `Ctrl++` / `Ctrl+=` | Zoom in (+10%) |
| `Ctrl+-` | Zoom out (-10%) |
| `Ctrl+0` | Reset zoom to 100% |
| `Ctrl+Shift+>` / `Ctrl+]` | Increase font size |
| `Ctrl+Shift+<` / `Ctrl+[` | Decrease font size |
| `Ctrl+B` / `Cmd+B` | Bold selection |
| `Ctrl+I` / `Cmd+I` | Italic selection |
| `Ctrl+U` / `Cmd+U` | Underline selection |
| `Ctrl+Shift+X` | Strikethrough selection |
| `Ctrl+E` / `Ctrl+L` / `Ctrl+R` / `Ctrl+J` | Align center / left / right / justify |
| `Ctrl+Alt+1` / `2` / `3` / `0` | Heading 1 / 2 / 3 / Normal paragraph |
| `Ctrl+Shift+L` / `Ctrl+Shift+O` | Bulleted list / Numbered list |
| `Ctrl+Shift+Q` | Blockquote |
| `Ctrl+K` / `Ctrl+Shift+K` | Insert hyperlink / `<kbd>` key tag |
| `` Ctrl+` `` / `Ctrl+\` | Inline code / Clear formatting |
| `Ctrl+Alt+M` | Open LaTeX equation composer |
| `Ctrl+Enter` / `Cmd+Enter` | Insert explicit page break |
| `Ctrl+D` | Open Design and Theme dialog |
| `Ctrl+Z` / `Cmd+Z` | Undo |
| `Ctrl+Y` / `Cmd+Shift+Z` | Redo |
| `Ctrl+S` / `Ctrl+Shift+S` | Save project / Export Markdown |
| `Ctrl+Alt+N` | New blank document |
| `Ctrl+F` / `Cmd+F` | Find and replace across WYSIWYG, Pages, Split, and Markdown views |
| `Ctrl+P` / `Ctrl+Shift+P` | Open Print Preview (`Print Now`, 1-Page / 2-Up spreads, and PDF export) |

---

## License

MIT License. Copyright (c) 2026 BladeWorks. See [LICENSE](LICENSE).
