# Packages — native-update-docs

**Last Updated:** 2026-12-11 (the five Noto script faces, finding F40); 2026-12-01 (plugin 5.0.0 docs sync and latest compatible type packages; Node 26.13.1). Internal record: excluded from the site by `exclude` in `docusaurus.config.ts`. Vulnerable transitive pins that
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
| `@types/node` | ^26.6.11 | devDependencies |
| `@types/react` | ^19.3.3 | devDependencies |
| `typescript` | ~7.0.2 | devDependencies |

TypeScript is on `~7.0.2`: this site uses no typescript-eslint or Capacitor CLI, the two tools the fleet TypeScript 7 pin
protects. `yarn typecheck` passes on it.

The five `@fontsource` packages (OFL-1.1, self-hosted) give the zh-Hans, ja, hi, ar and ur builds their script face:
`src/css/script-faces/<locale>.css` imports it, and `docusaurus.config.ts` adds that file to its own locale's CSS only.
Chinese and Japanese come in Google's unicode-range slices, so a page downloads only the slices its text uses.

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
