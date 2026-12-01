# Native Update Docs — CLAUDE.md

**Last Updated:** 2026-12-01

Public Docusaurus documentation for the `native-update` Capacitor plugin. This is a separate public Git repository on `main`; the private product repository is at `../native-update/`.

## Context and ownership

- Last fleet context review: 2026-10-14. Next routine review: 2026-11-13. The workspace tracker is authoritative; a material tree change or a proven stale instruction may trigger an earlier review.
- Read `../native-update/docs/docs-site/tracker.json` for the completed ten-batch authoring flow. That seven-day batch cooldown is separate from this fleet context review.
- Verify API descriptions against the sibling product's source. Never invent a capability, method, version, or statistic.
- This repository uses Yarn 4.18.1, Node 26.13.1 LTS (`.nvmrc`, `engines >=26.13.1`), and `yarn.lock`. `package.json` pins the package manager. Packages: `docs/PACKAGES.md` (excluded from the site).

<!-- fleet:node-26-13-1 v1 --> Node 26.13.1 LTS (.nvmrc), packages latest — 2026-11-16

## Release and deploy

- The product `package.json` is the version source. After a plugin release, run `yarn sync:from-plugin` here and commit its generated version and page changes. Current checked-in `plugin-version.json` follows the published product (5.0.0 on 2026-12-01).
- Release notes are the default blog, `blog/` at `/blog`. Posts from the team are a second blog instance, `posts/` at `/posts` (author `team` in `posts/authors.yml`, marker `<!-- truncate -->`, no tags). That instance, its `/posts/rss.xml` and `/posts/atom.xml`, its search entries, its `/feed` and `/sitemap` sections and the Posts links load only once `posts/` holds a post. Commit a post before building: its git date is its sitemap `lastmod`. `/feed.xml` stays the release notes.
- Run `yarn typecheck` and `yarn build`. Preview the built site with `yarn serve` before pushing visible changes.
- Deploy is manual: publish the local `build/` to the `gh-pages` branch (GitHub Pages serves it; no Actions). Steps in `DEPLOY.md`. The custom domain is carried by `static/CNAME`; see `DEPLOY.md`. Confirm the live site serves the new build before calling the deploy complete.
- Do not put secrets in this public repository.

**Last updated:** 2026-10-21. Package/docs release maintenance completed for plugin 4.1.1; local build and desktop/mobile Chrome gates passed. Next routine fleet maintenance is eligible 2026-11-20.

## Stop-work Git gate

<!-- RULE:stop-work-git-gate v2026-10-20 -->

Before stopping, commit every legitimate change and work-progress checkpoint in this repository and each independent nested repository, fetch and merge the designated upstream, push the documented working branch, then verify an empty worktree and `0 0` ahead/behind. Never stash, discard, reset, rebase, or force-push. If synchronization is blocked, report the exact repository, branch, blocker, and next action instead of calling the work complete. The full workflow remains authoritative in `~/.claude/rules/git-workflow.md`.
