<p align="center">
  <img src="docs/assets/banner-en.png?v=2.6.10" alt="DSH UI Enhance v2.6.10 | Workspace groups, tree hierarchy, live subagent work steps, computer-use app-name shimmer, icon-fold navigation, native right sidebar, floating panel sweep, balance and usage, text fade-in, and ambient dot-matrix whale" />
</p>

<div align="center">

<b>English</b>

<br>

<div>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/v/@moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=CB3837" alt="npm version" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/releases"><img src="https://img.shields.io/github/v/release/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=2088FF" alt="release" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/commits/main"><img src="https://img.shields.io/github/last-commit/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=2088FF" alt="last commit" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/blob/main/LICENSE"><img src="https://img.shields.io/github/license/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=3DA639" alt="license MIT" /></a>
<a href="#installation" title="Compatible with DSH ^0.3.0-rc.3"><img src="https://img.shields.io/badge/DSH-%5E0.3.0--rc.3-2088FF?style=flat-square&labelColor=161b22" alt="DSH compatibility" /></a>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/dm/@moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=3DA639" alt="downloads" /></a>
<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance"><img src="https://img.shields.io/npm/dt/@moyuer233/dsh-ui-enhance?style=flat-square&label=total%20downloads&labelColor=161b22&color=CB3837" alt="total downloads" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/stargazers"><img src="https://img.shields.io/github/stars/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=F5B301" alt="stars" /></a>
<a href="https://github.com/moyuer233/dsh-ui-enhance/forks"><img src="https://img.shields.io/github/forks/moyuer233/dsh-ui-enhance?style=flat-square&labelColor=161b22&color=8957E5" alt="forks" /></a>
<a href="https://github.com/deepseek-ai/deepseek-harness"><img alt="DeepSeek Harness plugin" src="https://img.shields.io/badge/DeepSeek%20Harness-plugin-4D6BFE.svg?style=flat-square&labelColor=161b22&logo=deepseek&logoColor=white"/></a>
</div>

[![DSH Market](https://raw.githubusercontent.com/2BingLing/dsh-market/master/assets/readme/badge-listed-en.svg)](https://dsh.market/)

<br>

<a href="https://github.com/moyuer233/dsh-ui-enhance#-star-history">Star history</a>  |
<a href="#installation">Installation</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance/issues">Issues</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance#-contributing">Contributing</a>  |
<a href="https://github.com/moyuer233/dsh-ui-enhance#%EF%B8%8F-sponsorship">Buy the author some rice 🍚</a>  |
<a href="README.md">简体中文</a>

</div>

**DSH UI Enhance** (`@moyuer233/dsh-ui-enhance`) is a local interface enhancement plugin for DeepSeek Harness, formerly known as “Better Sidebar.” On top of the native interface it adds workspace groups, a collapsible icon rail, scroll-aware compact icon navigation, and a draggable floating session panel, then refines everyday use with ambient random dot-matrix whales, restrained glide motion, streaming ink fade-in, and DeepSeek balance and usage monitoring. **While a subagent works, its floating-panel name is replaced by the latest live work step: new glyphs fade in through the existing text ink animation, and hovering restores the native name immediately. While computer use is actively operating an app, that app’s name carries a blue-white shimmer and returns to static when idle.** All of its own feature toggles and balance settings live in the **UI Enhance Settings** tab in the right sidebar.

---

<p align="center">
  <a href="docs/assets/showcase-en.png" title="Click to view the full 2240 × 11610 high-resolution image">
    <img src="docs/assets/showcase-en.png?v=2.6.10" width="100%" alt="DSH UI Enhance · Interface Tour: overview, workspace groups and drag-and-drop, tree guides and session hierarchy, theme-colored insertion line, collapsible sidebar and post-scroll icon folding, floating session panel and running edge sweep, live subagent work steps with hover restoration, running computer-use app-name shimmer, whale code background, balance display in the chat header, streaming text fade-in, and the settings page" />
  </a>
</p>

<p align="center"><sub><b>The streaming text fade-in looks best when work steps are displayed as “Detailed”.</b></sub></p>

### ✨ What’s new in v2.6.10

- **Live subagent steps**: while a subagent works, its name in the session panel streams the latest work step. Hovering restores the native name, and finishing or going idle also brings it back. The preview follows the main conversation’s pacing, updates only when a paragraph’s first line completes, and reuses the existing text ink fade-in.
- **Running-only app-name shimmer**: the computer-use application name shimmers only while the app is actively working; idle and finished apps stay native and static.
- **Polish fixes**: the floating panel no longer stays blurry after release, its drag grip was removed, and the chat-header sliders icon was enlarged.
- Every feature or fix increments the patch version by `0.0.1`; see [GitHub Releases](https://github.com/moyuer233/dsh-ui-enhance/releases) for the detailed release notes.

## Installation

Current version: `2.6.10`. npm package: `@moyuer233/dsh-ui-enhance`. Requires `engines.dsh: ^0.3.0-rc.3`.

```bash
# Install from npm (recommended)
dsh plugin --profile web add @moyuer233/dsh-ui-enhance

# Or install directly from GitHub
dsh plugin --profile web add github:moyuer233/dsh-ui-enhance
```

Restart DSH after installing. Client-side changes hot-reload through HMR; refresh the page to pick them up.

### 🛠️ Verify from source

```bash
npm test
npm run benchmark
npm pack --dry-run
```

## 📁 Project layout

| Path | Description |
| --- | --- |
| `client.js` | Self-contained browser plugin: group state model, sidebar layout adaptation, React overlay, drag-and-drop, context menus, motion, streaming ink, and styles |
| `index.js` | Host entry: registers the local-only session deletion route; removes the JSONL directory through DSH persistence and its write lease, clears the projection cache, and retries unfinished staged cleanup |
| `cordis.patch.yml` | Registers the bundle row |
| `locale/*.json` | Plugin list titles and descriptions |
| `test/client.mjs`, `test/apply.mjs`, `test/host.mjs`, `test/whale.mjs`, `test/nav.mjs`, `test/monitor.mjs` | Regression tests. `npm test` covers the model, tree paths, indent restoration, undo boundaries, menu and ungrouped-session wiring, delete-dialog behavior, streaming budgets and style constraints, random scheduling and fallback of the dot-matrix whale, plus host injection, write leases, projection cache, rollback on failure, cleanup retries, and concurrency boundaries |
| `test/benchmark.mjs` | Hot-path benchmark for layout comparison; run with `npm run benchmark` |
| `icon.svg` | Original plugin icon |
| `docs/assets/banner-en.png` | Banner for the English README |

## 🧩 How it works

The host only exposes extension points for session rows; it has no public slot for custom workspace groups. The plugin does not replace the native workspace browser in `sidebar.workspaces`. Instead it draws group headers and the toolbar in `shell.overlay` and augments the native list non-destructively: CSS `order` clusters rows within each group, margins reserve space for headers, and collapsed groups hide their rows. Rows, sessions, hover cards, workspace dialogs, permission checks, and native menus remain managed by the host.

Context menu entries are contributed as data items through `contextMenus.register` (workspace menu `order: 160`, custom `workspaceGroup` target; session menu `order: 650` adds the destructive **Delete conversation** item). They automatically inherit the host menu’s keyboard navigation, submenus, disabled states, light and dark themes, and focus handling.

For performance, the sidebar layout uses adaptive sampling, shape-specialized comparators, and drag-label writes coalesced once per frame. The streaming layer uses a single root discovery at batch end, lazy takeover of historical roots, an O(1) path for appends to the same text node, incremental CSS Highlight, geometry sync only for changed roots, and a ResizeObserver that disconnects automatically.

## 📝 Notes

- Grouping, sidebar layout, and motion run in the browser. Local group assignments and panel positions are never uploaded or synced. Session deletion is handled by a local-only route on the host: it requires an authenticated same-origin JSON POST, resolves the real JSONL root directory through DSH `sessionPersistence`, acquires the same cross-process write lease used by writers, then clears the projection cache, moves the session directory aside, and deletes it. SQLite session persistence is currently unsupported; external backups are outside the cleanup scope.
- Streaming ink never intercepts the network and never modifies host Markdown, copied content, or React state. It only overlays the presentation layer; when streaming ends it restores native rendering and removes every temporary layer. Live subagent steps in the session panel reuse this same text ink fade-in, while the native name stays in the DOM for hover and screen readers.
- `.tools/` holds host references, screenshots, and debugging material. It is not part of the npm package.

## 📥 Download history

<a href="https://www.npmjs.com/package/@moyuer233/dsh-ui-enhance">
  <img src="docs/assets/npm-downloads.svg" alt="npm Download History — daily downloads of @moyuer233/dsh-ui-enhance" width="760" />
</a>

## ⭐ Star history

<a href="https://star-history.com/#moyuer233/dsh-ui-enhance&Date">
  <img src="https://api.star-history.com/svg?repos=moyuer233/dsh-ui-enhance&type=Date" alt="Star History Chart" width="640" />
</a>

## 🤝 Contributing

- **Bugs**: open an [Issue](https://github.com/moyuer233/dsh-ui-enhance/issues) with reproduction steps, your DSH version, plugin version, and the affected area.
- **Code**: please open an issue describing the change before submitting a PR. Before pushing, run `npm test`, `node --check client.js`, and `npm pack --dry-run --json`, then install the plugin in DSH and verify the interface.
- **Commit messages**: use one line describing the change. Do not commit build artifacts, temporary logs, machine-specific paths, or backup directories.
- **UI changes**: preserve native host semantics, keyboard access, and screen-reader experience. Motion should stay glide-first with restrained pop accents; no press-shrink or release-bounce effects.

## ❤️ Sponsorship

Any kind soul willing to chip in for a bowl of rice so I can keep maintaining the project… QAQ:

<a href="https://afdian.com/a/moyuer233">
  <img src="https://img.shields.io/badge/Afdian-Support-946CE6?style=flat-square&labelColor=161b22" alt="Afdian" />
</a>

## 📄 Licence

This project is released under the **MIT License**, copyright © moyuer233. See [LICENSE](LICENSE) for the full terms.

DSH (DeepSeek Harness), its name, interface, and trademarks belong to their respective owners. This is an unofficial extension with no affiliation or endorsement by DeepSeek.

## Listing authorization

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information on that site.
