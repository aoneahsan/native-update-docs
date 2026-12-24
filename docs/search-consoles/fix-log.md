# Search fix log

Newest first. One entry per issue. "Pending deploy" means the change is in the source and the built pages, and has not
been seen live.

## 2026-12-20: comparison guides, rival facts read again

State: live 2026-12-20. `yarn typecheck` passes; no build was run in this pass.

| Item | Change | Where | Live proof |
|---|---|---|---|
| Rival rows dated 2026-11-07 and 2026-12-04 | All 15 rivals read again on their own pages; every price and feature row carries 2026-12-20 | `src/data/competitors.json` (written by `yarn sync:compare`) | live 2026-12-20 |
| Shorebird plan notes out of date | Pro: $200 a year, 25,000 patch installs, $0.002 per extra install. Business: $4,000 a year, 500,000 patch installs. Ten languages | `i18n/*/code.json` | live 2026-12-20 |
| Three guides still dated 2026-11-07 or 2026-12-01 | Capgo, Capawesome Cloud and the Capawesome plugins guides carry today's date in every language, since their checked line changed | `docs/compare/`, `i18n/*/docusaurus-plugin-content-docs/current/compare/` | live 2026-12-20 |

Retest: open `/compare/shorebird/` and expect "$200 billed yearly; 25,000 patch installs/month" in the plan table.

## 2026-12-20: aoneahsan/native-update-docs#1

State: live since 2026-12-20 (commit `cb93b44c`, gh-pages `0a1ebaa4`). Page addresses are unchanged and nothing is `noindex`.

| Item | Change | Where | Live proof |
|---|---|---|---|
| Reference pages Google never fetched | Five related pages in the HTML at the foot of every doc, and a list of every SDK and CLI page at `/reference/`, linked from the footer and the sidebar | `plugins/related-pages.ts:50`, `src/theme/DocItem/Footer/index.tsx:6`, `docs/reference/index.mdx:1`, `sidebars.ts:29` | live 2026-12-20 |
| A page no sidebar listed | `/backend/plans-and-limits/` added; the build now stops when a doc is in no sidebar | `sidebars.ts:148`, `plugins/related-pages.ts:114` | live 2026-12-20 |
| Home, and part (A) | Introduction, five first steps, ten guides, five questions with FAQPage data, the date; links to the product site, plans and downloads | `src/pages/index.tsx:91` | live 2026-12-20 |
| 14 compare pages | A short answer on each page, computed from its own comparison rows; React Native and Flutter statements corrected, since both SDKs run on iOS | `src/components/CompareFacts/index.tsx:117`, `docs/compare/` | live 2026-12-20 |
| 6 white-label pages | The two thinnest gained product facts: how a release reaches customers, and what to check before inviting them | `docs/white-label/updates.md`, `docs/white-label/setup.md` | live 2026-12-20 |
| The other pages | Related links, titles of 70 characters or fewer, one set of entity data with the plan prices | `src/data/seo-title.ts:12`, `plugins/entity-graph.ts:38` | live 2026-12-20 |
| Stray `/pricing/` link | `/pricing`, in ten languages | `docs/developers/index.md:30` | live 2026-12-20 |
| (B) More from Zaions, footer links | 19 products in the band and 24 on `/ecosystem/`, each with a line written for this site; footer links to the product home, plans, downloads and the project page | `src/components/Ecosystem/Band.tsx:25`, `plugins/ecosystem-pages.ts:105`, `docusaurus.config.ts:407` | live 2026-12-20 |
| Prevention | `yarn build` ends with a contract over every sitemap page in ten languages | `plugins/seo-contract.mts` | not applicable |

Comparison facts were last checked on 2026-12-04 and are unchanged.

### Pending

- Search Console, Bing and Yandex: resubmit the sitemaps after the deploy. Indexing is the search engines' decision.

### 2026-12-21 · seo-submit · docs

- IndexNow: 1200 addresses, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-21 · seo-submit · docs

- IndexNow: 1200 addresses, 200
- Google sitemap: sc-domain:nativeupdate-docs.aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-22 · seo-submit · docs

- IndexNow: 1200 addresses, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-22 · seo-submit · docs

- IndexNow: 1210 addresses, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-22 · seo-submit · docs

- IndexNow: 1210 addresses, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-22 · seo-submit · docs

- IndexNow: 1210 new or changed addresses in groups of 100, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-23 · seo-submit · docs

- IndexNow: 3 new or changed addresses in groups of 100, 200
- Google sitemap: not sent, no service account
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: 1210 addresses in groups of 100, 200. A repeat: sent from a copy without the 23 December list; none was new or changed
- Google sitemap: sc-domain:nativeupdate-docs.aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: 3 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:nativeupdate-docs.aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)
