# Native Update Docs — CLAUDE.md

**Last Updated:** 2026-12-22

Public Docusaurus documentation for the `native-update` Capacitor plugin. This is a separate public Git repository on `main`; the private product repository is at `../native-update/`.

## Context and ownership

- Context review (the workspace tracker is authoritative; a material tree change or a proven stale instruction may trigger an earlier one):

| Context | Value |
|---|---|
| Last optimized | 2026-12-22 |
| Next routine optimization eligible | 2027-01-21 |
| Guide bytes | 5,875 B |
| Covered subtree | this repository's root pair |
| Method | stale versions replaced by their source file; nothing moved out |
| Fleet record | /home/ahsan/Documents/01-code/docs/tracking/project-context-budget-tracker.json |

- Read `../native-update/docs/docs-site/tracker.json` for the completed ten-batch authoring flow. That seven-day batch cooldown is separate from this fleet context review.
- Verify API descriptions against the sibling product's source. Never invent a capability, method, version, or statistic.
- This repository uses Yarn 4.18.1, Node 26.13.1 LTS (`.nvmrc`, `engines >=26.13.1`), and `yarn.lock`. `package.json` pins the package manager. Packages: `docs/PACKAGES.md` (excluded from the site).

<!-- fleet:node-26-13-1 v1 --> Node 26.13.1 LTS (.nvmrc), packages latest — 2026-11-16

## Release and deploy

- The product `package.json` is the version source. After a plugin release, run `yarn sync:from-plugin` here and commit its generated version and page changes. The checked-in `plugin-version.json` says which release the pages describe.
- Release notes are the default blog, `blog/` at `/blog`. Posts from the team are a second blog instance, `posts/` at `/posts` (author `team` in `posts/authors.yml`, marker `<!-- truncate -->`, no tags). That instance, its `/posts/rss.xml` and `/posts/atom.xml`, its search entries, its `/feed` and `/sitemap` sections and the Posts links load only once `posts/` holds a post. Commit a post before building: its git date is its sitemap `lastmod`. `/feed.xml` stays the release notes.
- URLs end in a slash (`trailingSlash: true`). Link a docs page by its file (`./installation.md`), never by its URL; the build fails on a broken link. A moved or deleted page gets a redirect in `plugins/redirects.ts` in the same commit. Tag pages are off: `docs/tags.yml`, `blog/tags.yml` and `posts/tags.yml` stay empty, so any `tags` line fails the build, and so does deleting one of those files. Every `404.html` gets a not-found head in `postBuild` (`plugins/not-found-head.ts`): `noindex, follow`, no canonical, `og:url` or hreflang; the build fails if the theme ever writes those tags in a form the strip misses.
- A page's "last updated" line and its sitemap `lastmod` come from the last commit that changed its words. A commit whose page edits are only link targets, URL forms or front-matter keys carries `[no-lastmod]` in its message, and `plugins/words-vcs.ts` skips it. Put the marker on no other commit.
- "More from Zaions" (the band above every footer, `/ecosystem`, `/ecosystem/<id>`) and `/about-developer` read `src/data/ecosystem/`, which `yarn sync:ecosystem` copies from the product website: the Zaions roster, its logos and the words in ten locales. Change those words on the website, never here; run the sync when they or the roster change, then build. `plugins/ecosystem-pages.ts` fails the build on a missing word or page. Each `/ecosystem/<id>` page names the website's page as its canonical and stays out of the sitemap.
- The header globe and the footer language button list the same ten locales (`src/components/LocaleChoice/`); a locale link is a full page load. A footer link carrying `hreflang` fails the 404 head gate.
- Run `yarn typecheck` and `yarn build`. The build refuses a locale with a missing key or copied English prose (`plugins/translation-gate.ts`). Preview the built site with `yarn serve` before pushing visible changes.
- Deploy is manual: publish the local `build/` to the `gh-pages` branch (GitHub Pages serves it; no Actions). Steps in `DEPLOY.md`. The custom domain is carried by `static/CNAME`; see `DEPLOY.md`. Confirm the live site serves the new build before calling the deploy complete.
- Main context only: no sub-agent unless the owner approves it in the current session, and never a default one (2026-12-16).
- Do not put secrets in this public repository.
- `plugins/diagram-gate.ts` fails the build on a Mermaid block that does not parse or still holds English words in a translation (`;` ends a Mermaid statement: never write one inside a label).

**Last updated:** 2026-12-22: 5.2.3 docs live, every diagram drawn in ten languages, the Swift SDK on `/apps`.

## Stop-work Git gate

<!-- RULE:stop-work-git-gate v2026-10-20 -->

Before stopping, commit every legitimate change and work-progress checkpoint in this repository and each independent nested repository, fetch and merge the designated upstream, push the documented working branch, then verify an empty worktree and `0 0` ahead/behind. Never stash, discard, reset, rebase, or force-push. If synchronization is blocked, report the exact repository, branch, blocker, and next action instead of calling the work complete. The full workflow remains authoritative in `~/.claude/rules/git-workflow.md`.

## Owner-typed exceptions

| Date | His words (verbatim) | Thing | Exception |
| --- | --- | --- | --- |
| 2026-12-21 | "DEPLOY EACH AS YOU FINISH IT AS BEST AS POSSIBLE, I APPROVE" | The long home pages (site and docs home, 3,000+ words) written in the SEO + AEO programme on 21 December 2026 (projects-finalization-record#4, `seo-aeo-fix/home-content-brief.md`) | GATE 4 (owner sign-off before publishing new reader-facing words) is waived for these home pages: each deploys as it is finished. Approved words elsewhere stay as they are. |
