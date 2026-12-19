# Search fix log

Newest first. One entry per issue. "Pending deploy" means the change is in the source and the built pages, and has not
been seen live.

## 2026-12-20: aoneahsan/native-update-docs#1

State: done in source and in the build, not deployed. Page addresses are unchanged and nothing is `noindex`.

| Item | Change | Where | Live proof |
|---|---|---|---|
| Reference pages Google never fetched | Five related pages in the HTML at the foot of every doc, and a list of every SDK and CLI page at `/reference/`, linked from the footer and the sidebar | `plugins/related-pages.ts:50`, `src/theme/DocItem/Footer/index.tsx:6`, `docs/reference/index.mdx:1`, `sidebars.ts:29` | pending deploy |
| A page no sidebar listed | `/backend/plans-and-limits/` added; the build now stops when a doc is in no sidebar | `sidebars.ts:148`, `plugins/related-pages.ts:114` | pending deploy |
| Home, and part (A) | Introduction, five first steps, ten guides, five questions with FAQPage data, the date; links to the product site, plans and downloads | `src/pages/index.tsx:91` | pending deploy |
| 14 compare pages | A short answer on each page, computed from its own comparison rows; React Native and Flutter statements corrected, since both SDKs run on iOS | `src/components/CompareFacts/index.tsx:117`, `docs/compare/` | pending deploy |
| 6 white-label pages | The two thinnest gained product facts: how a release reaches customers, and what to check before inviting them | `docs/white-label/updates.md`, `docs/white-label/setup.md` | pending deploy |
| The other pages | Related links, titles of 70 characters or fewer, one set of entity data with the plan prices | `src/data/seo-title.ts:12`, `plugins/entity-graph.ts:38` | pending deploy |
| Stray `/pricing/` link | `/pricing`, in ten languages | `docs/developers/index.md:30` | pending deploy |
| (B) More from Zaions, footer links | 19 products in the band and 24 on `/ecosystem/`, each with a line written for this site; footer links to the product home, plans, downloads and the project page | `src/components/Ecosystem/Band.tsx:25`, `plugins/ecosystem-pages.ts:105`, `docusaurus.config.ts:407` | pending deploy |
| Prevention | `yarn build` ends with a contract over every sitemap page in ten languages | `plugins/seo-contract.mts` | not applicable |

Comparison facts were last checked on 2026-12-04 and are unchanged.

### Pending

- Live proof of each row, after the deploy.
- Search Console, Bing and Yandex: resubmit the sitemaps after the deploy. Indexing is the search engines' decision.
