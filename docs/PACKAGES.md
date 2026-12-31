# Packages — native-update-docs

**Last Updated:** 2026-12-31 (patch on `@docusaurus/theme-common`); 2026-12-22 (TypeScript 7.1.2); 2026-12-20 (type packages, lockfile refresh, advisories listed below); 2026-12-11 (the five Noto script faces, finding F40); 2026-12-01 (plugin 5.0.0 docs sync and latest compatible type packages; Node 26.13.1). Internal record: excluded from the site by `exclude` in `docusaurus.config.ts`. Vulnerable transitive pins that
Docusaurus still carries are tracked in `../native-update/docs/PACKAGES.md`.

| Package | Range | Kind |
|---|---|---|
| `@docusaurus/core` | ^3.10.2 | dependencies |
| `@docusaurus/plugin-client-redirects` | ^3.10.2 | dependencies |
| `@docusaurus/plugin-content-docs` | ^3.10.2 | dependencies |
| `@docusaurus/preset-classic` | ^3.10.2 | dependencies |
| `@docusaurus/theme-common` | ^3.10.2 | dependencies |
| `@docusaurus/theme-mermaid` | ^3.10.2 | dependencies |
| `@easyops-cn/docusaurus-search-local` | ^0.55.3 | dependencies |
| `mermaid` | ^13.0.0 | dependencies |
| `@fontsource/noto-nastaliq-urdu` | ^5.3.1 | dependencies |
| `@fontsource/noto-sans-arabic` | ^5.3.1 | dependencies |
| `@fontsource/noto-sans-devanagari` | ^5.3.2 | dependencies |
| `@fontsource/noto-sans-jp` | ^5.3.2 | dependencies |
| `@fontsource/noto-sans-sc` | ^5.3.2 | dependencies |
| `@mdx-js/react` | ^3.1.1 | dependencies |
| `clsx` | ^2.1.1 | dependencies |
| `prism-react-renderer` | ^2.4.1 | dependencies |
| `react` | ^19.3.1 | dependencies |
| `react-dom` | ^19.3.1 | dependencies |
| `@docusaurus/module-type-aliases` | ^3.10.2 | devDependencies |
| `@docusaurus/plugin-content-blog` | ^3.10.2 | devDependencies |
| `@docusaurus/types` | ^3.10.2 | devDependencies |
| `@types/node` | ^26.6.12 | devDependencies |
| `@types/react` | ^19.3.4 | devDependencies |
| `typescript` | ~7.1.2 | devDependencies |

`@docusaurus/theme-common` 3.10.2 carries one patch (`.yarn/patches/`, 2026-12-23): `useCodeWordWrap` returns early when its code
block is gone. Without it, resizing or turning a phone while the page is still starting throws `Cannot destructure property
'scrollWidth'`. 3.10.2 is the latest version and has no fix. **Recheck** on every Docusaurus update; **remove** the patch, the
`resolutions` line and the `patch:` range once the released hook checks for the missing block.

TypeScript is on `~7.1.2`: this site uses no typescript-eslint or Capacitor CLI, the two tools the fleet TypeScript 7 pin
protects. `yarn typecheck` passes on it.

The five `@fontsource` packages (OFL-1.1, self-hosted) give the zh-Hans, ja, hi, ar and ur builds their script face:
`src/css/script-faces/<locale>.css` imports it, and `docusaurus.config.ts` adds that file to its own locale's CSS only.
Chinese and Japanese come in Google's unicode-range slices, so a page downloads only the slices its text uses.

## 2026-12-31: every package at its latest

- **`package.json`:** 7 updated; majors: `@fontsource/noto-nastaliq-urdu` ^5.3.1 → ^6.0.1, `@fontsource/noto-sans-arabic` ^5.3.1 → ^6.0.1, `@fontsource/noto-sans-devanagari` ^5.3.2 → ^6.0.1, `@fontsource/noto-sans-jp` ^5.3.2 → ^6.0.2, `@fontsource/noto-sans-sc` ^5.3.2 → ^6.0.2.
- Node 26.15.1; indirect packages refreshed inside their ranges.
- `rtlcss` stays at 4.5: 4.6 silently drops the right-to-left layout in Docusaurus 3.10.
- This section replaces older notes below that say otherwise.

## `WEBPACK_URL_LOADER_LIMIT=0` in `build`

Docusaurus inlines every font under 10 KB into the stylesheet as base64. Fourteen CJK slices, each with its woff copy,
added 204 KB to the zh-Hans stylesheet, loaded on every page whether the text used them or not. With the limit at 0 each
slice stays a file the browser fetches only when needed. The docs import no image through that loader, so only fonts
change; the remaining data URIs in the build are written inside library code.
Changing the limit needs one `yarn clear` first: webpack's filesystem cache keys a module by its rule, not by
the loader's options, so a cached build keeps the fonts it inlined before.

## Workaround — `NODE_OPTIONS=--no-experimental-webstorage` in `build`

- **Why:** on Node 26, Docusaurus 3.10's SSG renderer loads through the `eval` package, which copies every global; reading
  Node's experimental `localStorage` getter prints an `ExperimentalWarning`. The build must print zero warnings. The flag
  removes that global; the docs never use it at build time.
- **Re-check when:** Docusaurus is upgraded, or Node's web storage leaves experimental status.
- **Remove:** drop the prefix from `build`, run `yarn build`, and confirm no `ExperimentalWarning` line.

## Open advisories (`yarn npm audit --recursive`, 2026-12-20)

Eighteen entries over six packages. Each is held by the range of a parent whose latest release still asks for it, and
each runs only in the build or the dev server; the published site is static files and ships none of them.

| Package | Held by | Where it runs |
|---|---|---|
| `tinypool` 1.1.1 | `@docusaurus/core` 3.10.2 | build workers, on this repo's own pages |
| `serialize-javascript` 6.0.2 | `copy-webpack-plugin` 11 (Docusaurus) | build |
| `css-what` 6.2.2 | `cheerio-select` 2.1.0 | build, reading our own HTML |
| `whatwg-encoding` 3.1.1 | `encoding-sniffer` 0.2.1 | build (deprecation notice) |
| `websocket-driver` 0.7.5, `uuid` 8.3.2 | `sockjs` 0.3.24 (webpack-dev-server) | `yarn start` on localhost only |

- **No `resolutions`:** every fixed version is a new major outside its parent's range, so forcing one would run
  Docusaurus on versions it was never tested with.
- **Re-check when:** Docusaurus releases a version after 3.10.2, or at the next package pass.
