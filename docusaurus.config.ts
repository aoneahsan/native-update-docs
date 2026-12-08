import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { themes as prismThemes } from 'prism-react-renderer';
import type { Config, PluginConfig } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import type { Options as BlogPluginOptions } from '@docusaurus/plugin-content-blog';
// Plugin version single source of truth: the ROOT native-update package.json,
// mirrored into this committed file by `yarn sync:from-plugin` (CI cannot read
// the private plugin repo). Never hardcode the version anywhere in this repo.
import pluginVersion from './plugin-version.json';
import sitePages, { withLastmod } from './plugins/site-pages';
import { provisionalLocaleDates } from './plugins/locale-lastmod';
import { withAlternates } from './plugins/locale-alternates';
import { rehypeLinkLaw } from './plugins/link-law';
import { wordsVcs } from './plugins/words-vcs';
import ownerProfile from './src/data/owner-profile.json';
import { OTHER_PLATFORMS } from './src/data/platforms';
import { POSTS_DESCRIPTION, POSTS_PATH, POSTS_TITLE } from './src/data/posts';

/** The blog's route: the blog plugin's `routeBasePath` below, with its leading slash. */
const BLOG_PATH = '/blog';

// The posts blog (posts/, served at /posts) loads only once posts/ holds a post, so the site never ships an empty
// posts page, feed or Posts link. The release notes stay the default blog instance, in blog/ at /blog.
const POSTS_DIR = path.join(__dirname, 'posts');
const HAS_POSTS = existsSync(POSTS_DIR) && readdirSync(POSTS_DIR).some((name) => name.endsWith('.md') || name.endsWith('.mdx'));

const LOCALES = ['en', 'zh-Hans', 'hi', 'es', 'ar', 'fr', 'pt-BR', 'ru', 'ja', 'ur'] as const;

// The owner and Zaions entity every page states (aoneahsan-cccs-seo-aeo-standard, owner-entity-keywords): values come
// from the vendored src/data/owner-profile.json, never typed here.
const { person, organization } = ownerProfile;
const PERSON_ID = `${person.url}/#person`;
const ORGANIZATION_ID = `${organization.url}/#organization`;

// Generated tag pages were retired on 2026-12-08: each was a thin list page repeated in ten locales (SA-P32). Topic
// labels moved to `topics` front matter, which only the /sitemap cards read. Every old tag URL, in each locale's
// spelling, now points at the page that covered the topic.
const RETIRED_TAG_PAGES: Record<string, readonly string[]> = {
  '/developers': ['', 'developers', 'desarrolladores', 'desenvolvedores', 'developpeurs', '开发者'],
  '/developers/api': ['api', 'openapi'],
  '/developers/access-tokens': [
    'access-tokens', 'tokens-de-acceso', 'tokens-de-acesso', 'app-keys', 'claves-de-aplicacion', 'chaves-de-aplicativo',
    'security', 'seguridad', 'seguranca',
  ],
  '/developers/assistants': ['mcp', 'ai', 'ia', 'oauth'],
  '/developers/changelog': ['changelog', 'cambios', 'historico-de-alteracoes'],
  '/developers/webhooks': ['webhooks', 'webhook', 'standard-webhooks'],
  '/developers/two-step-sign-in': [
    '2-fa', 'two-step-sign-in', 'dos-pasos', 'inicio-de-sesion-en-dos-pasos', 'entrada-em-duas-etapas',
    'verificacao-em-duas-etapas',
  ],
};
const PROVISIONAL_LOCALE_DATES = provisionalLocaleDates(__dirname, LOCALES);
const SOURCE_DOCS = path.join(__dirname, 'docs');
const SOURCE_BLOG = path.join(__dirname, 'blog');
const SOURCE_I18N = path.join(__dirname, 'i18n', 'en');
const comparisonData = JSON.parse(readFileSync(path.join(__dirname, 'src', 'data', 'competitors.json'), 'utf8')) as {
  competitors: { slug: string; prices: { id: string; plan: string; note?: string }[] }[];
};
const englishCode = JSON.parse(readFileSync(path.join(SOURCE_I18N, 'code.json'), 'utf8')) as Record<string, { message: string }>;
const comparisonFactIds = new Set<string>();
for (const rival of comparisonData.competitors) {
  for (const price of rival.prices) {
    const fields: Array<'plan' | 'note'> = ['plan'];
    if (price.note) fields.push('note');
    for (const field of fields) {
      const id = `docs.compare.${field}.${rival.slug}.${price.id}`;
      comparisonFactIds.add(id);
      if (englishCode[id]?.message !== price[field]) {
        throw new Error(`Comparison fact translation source is stale: ${id}`);
      }
    }
  }
}
for (const id of Object.keys(englishCode).filter((key) => /^docs\.compare\.(note|plan)\./.test(key))) {
  if (!comparisonFactIds.has(id)) throw new Error(`Comparison fact no longer exists in source data: ${id}`);
}
const UI_TRANSLATIONS = [
  'code.json',
  'docusaurus-theme-classic/navbar.json',
  'docusaurus-theme-classic/footer.json',
  'docusaurus-plugin-content-blog/options.json',
  'docusaurus-plugin-content-docs/current.json',
] as const;
const docFiles = readdirSync(SOURCE_DOCS, { recursive: true, encoding: 'utf8' }).map(String).filter((name) =>
  /\.mdx?$/.test(name) && name !== 'MANUAL-TASKS.md' && name !== 'PACKAGES.md');
const blogFiles = readdirSync(SOURCE_BLOG, { recursive: true, encoding: 'utf8' }).map(String).filter((name) => /\.mdx?$/.test(name));

/** Ignore fenced examples, then catch source paragraphs left inside a partial translation. */
function hasCopiedProse(source: string, translation: string): boolean {
  const prose = (value: string): string => value
    .replace(/^---[\s\S]*?---\s*/u, '')
    .replace(/^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[^\n]*$/gmu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  const translated = prose(translation);
  return source
    .replace(/^---[\s\S]*?---\s*/u, '')
    .replace(/^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[^\n]*$/gmu, '')
    .split(/\n\s*\n/u)
    .map(prose)
    .some((paragraph) => paragraph.length >= 120 && /[A-Za-z]{5}/u.test(paragraph) && translated.includes(paragraph));
}

/** Docusaurus otherwise serves English source pages at untranslated locale URLs. */
function localeDocsComplete(locale: string): boolean {
  if (locale === 'en') return true;
  const folder = path.join(__dirname, 'i18n', locale, 'docusaurus-plugin-content-docs', 'current');
  const blogFolder = path.join(__dirname, 'i18n', locale, 'docusaurus-plugin-content-blog');
  const uiRoot = path.join(__dirname, 'i18n', locale);
  const translated = (source: string, target: string, file: string): boolean => {
    const translation = path.join(target, file);
    if (!existsSync(translation)) return false;
    const sourceText = readFileSync(path.join(source, file), 'utf8');
    const translatedText = readFileSync(translation, 'utf8');
    return translatedText.trim() !== sourceText.trim() && !hasCopiedProse(sourceText, translatedText);
  };
  const uiComplete = UI_TRANSLATIONS.every((file) => {
    const sourcePath = path.join(SOURCE_I18N, file);
    const targetPath = path.join(uiRoot, file);
    if (!existsSync(sourcePath) || !existsSync(targetPath)) return false;
    const source = JSON.parse(readFileSync(sourcePath, 'utf8')) as Record<string, {message: string}>;
    const target = JSON.parse(readFileSync(targetPath, 'utf8')) as Record<string, {message: string}>;
    return Object.keys(source).length === Object.keys(target).length
      && Object.keys(source).every((key) => typeof target[key]?.message === 'string' && target[key].message.trim())
      && (file !== 'code.json' || Object.keys(source).every((key) =>
        !key.startsWith('docs.compare.note.') || source[key].message !== target[key]?.message))
      && Object.keys(source).some((key) => source[key].message !== target[key].message);
  });
  return uiComplete && docFiles.every((file) => translated(SOURCE_DOCS, folder, file))
    && blogFiles.every((file) => translated(SOURCE_BLOG, blogFolder, file));
}

const COMPLETE_LOCALES = LOCALES.filter(localeDocsComplete);
if (process.env.NU_DOCS_TRANSLATIONS_REQUIRED === '1' && COMPLETE_LOCALES.length !== LOCALES.length) {
  throw new Error(`Docs translations incomplete: ${LOCALES.filter((locale) => !COMPLETE_LOCALES.includes(locale)).join(', ')}`);
}

const POSTS_BLOG: PluginConfig = [
  '@docusaurus/plugin-content-blog',
  {
    id: 'posts',
    path: 'posts',
    routeBasePath: POSTS_PATH.slice(1),
    blogTitle: POSTS_TITLE,
    blogDescription: POSTS_DESCRIPTION,
    blogSidebarTitle: 'Recent posts',
    blogSidebarCount: 10,
    postsPerPage: 10,
    showReadingTime: false,
    // A post's last update comes from git: shown under the post, and its sitemap lastmod.
    showLastUpdateTime: true,
    showLastUpdateAuthor: false,
    // Every author is defined once, in posts/authors.yml. No tag pages (SA-P32): posts/tags.yml stays empty, so a
    // `tags` line is an undefined tag and stops the build; a missing posts/tags.yml stops it too.
    onInlineAuthors: 'throw',
    tags: 'tags.yml',
    onInlineTags: 'throw',
    onUntruncatedBlogPosts: 'throw',
    rehypePlugins: [rehypeLinkLaw],
    feedOptions: {
      type: ['rss', 'atom'],
      xslt: true,
      title: POSTS_TITLE,
      description: POSTS_DESCRIPTION,
      copyright: `Copyright © ${new Date().getFullYear()} Native Update.`,
      language: 'en-US',
    },
  } satisfies BlogPluginOptions,
];

// ---------------------------------------------------------------------------
// Native Update — Documentation site config
// Maintained by the Native Update team (https://nativeupdate.aoneahsan.com)
// Source plugin: https://www.npmjs.com/package/native-update
// ---------------------------------------------------------------------------

const config: Config = {
  title: 'Native Update Docs',
  tagline: 'OTA updates, in-app store updates and review prompts for Capacitor, React Native, Flutter and Android apps.',
  favicon: 'img/favicon.svg',

  // Production URL — served from GitHub Pages (custom domain).
  // Update if you fork this repo to a different domain.
  url: 'https://nativeupdate-docs.aoneahsan.com',
  baseUrl: '/',

  // GitHub metadata (drives docusaurus deploy + OG tags + edit-this-page links)
  organizationName: 'aoneahsan',
  projectName: 'native-update-docs',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  // SEO + AI-citability head tags. Injected into <head> of every page on
  // top of the per-page metadata Docusaurus already emits. The JSON-LD
  // payloads (WebSite, Organization, TechArticle template) help Google
  // Rich Results, Perplexity, ChatGPT, and Claude extract structured
  // entity data when citing this documentation.
  headTags: [
    { tagName: 'meta', attributes: { name: 'yandex-verification', content: 'bfb02722189028cf' } },
    // NOTE: no global rel=canonical here — Docusaurus already emits a correct
    // per-page canonical from `url`; a global one would override it on every
    // page (pre-existing SEO bug removed 2026-07-14).
    // The RSS and Atom <link rel="alternate"> tags come from the blog plugin's feedOptions below.
    {
      tagName: 'meta',
      attributes: {
        name: 'application-name',
        content: 'Native Update Docs',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'apple-mobile-web-app-title',
        content: 'Native Update Docs',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'theme-color',
        content: '#0ea5e9',
      },
    },
    {
      tagName: 'script',
      attributes: {
        type: 'application/ld+json',
      },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': 'https://nativeupdate-docs.aoneahsan.com/#website',
            name: 'Native Update Documentation',
            url: 'https://nativeupdate-docs.aoneahsan.com/',
            description:
              'Documentation for Native Update: the Capacitor plugin, the React Native, Flutter and native Android SDKs, and the hosted service for over-the-air updates, in-app store update checks and review prompts.',
            inLanguage: COMPLETE_LOCALES,
            publisher: { '@id': ORGANIZATION_ID },
            author: { '@id': PERSON_ID },
          },
          {
            '@type': 'SoftwareApplication',
            name: 'Native Update',
            alternateName: 'native-update',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Android, iOS, Web',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
            url: 'https://www.npmjs.com/package/native-update',
            sameAs: 'https://nativeupdate.aoneahsan.com/',
            author: { '@id': PERSON_ID },
            creator: { '@id': PERSON_ID },
            publisher: { '@id': ORGANIZATION_ID },
            description:
              'Capacitor plugin for over-the-air bundle updates, in-app store update checks, and platform-native review prompts.',
            softwareVersion: pluginVersion.version,
            license: 'https://nativeupdate.aoneahsan.com/terms',
          },
          {
            '@type': 'Organization',
            '@id': ORGANIZATION_ID,
            name: organization.name,
            alternateName: organization.alternateName,
            url: organization.url,
            logo: organization.logo,
            sameAs: organization.sameAs,
            founder: { '@id': PERSON_ID },
          },
          {
            '@type': 'Person',
            '@id': PERSON_ID,
            name: person.name,
            alternateName: person.alternateName,
            url: person.url,
            jobTitle: person.jobTitle,
            sameAs: person.sameAs,
            worksFor: { '@id': ORGANIZATION_ID },
          },
        ],
      }),
    },
  ],

  i18n: {
    defaultLocale: 'en',
    locales: [...LOCALES],
    localeConfigs: {
      ar: { direction: 'rtl' },
      ur: { direction: 'rtl' },
    },
  },

  // GitHub Pages 301s `/page` to `/page/` only when the build writes `page/index.html`; with `false`, every slashed
  // address answered 404 (SA-P26).
  trailingSlash: true,
  // The site's baseUrl is fixed; the banner only added a hidden followed docusaurus.io link to every page.
  baseUrlIssueBanner: false,
  // Page dates come from git, minus commits marked `[no-lastmod]` (link, URL and front-matter passes): plugins/words-vcs.ts.
  future: { experimental_vcs: wordsVcs },

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        indexBlog: true,
        docsRouteBasePath: '/',
        // The posts blog joins the index once it is loaded (HAS_POSTS).
        blogDir: HAS_POSTS ? ['blog', 'posts'] : 'blog',
        blogRouteBasePath: HAS_POSTS ? [BLOG_PATH, POSTS_PATH] : BLOG_PATH,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          // `docs/` is BOTH the published content dir and the home of the
          // fixed-path internal files docs/MANUAL-TASKS.md and docs/PACKAGES.md. Keep the paths (the
          // global rule fixes it) but never publish it — this repo is public.
          // NOTE: `exclude` REPLACES the plugin defaults, so they are restated.
          exclude: [
            '**/_*.{js,jsx,ts,tsx,md,mdx}',
            '**/_*/**',
            '**/*.test.{js,jsx,ts,tsx}',
            '**/__tests__/**',
            'MANUAL-TASKS.md',
            'PACKAGES.md',
          ],
          routeBasePath: '/',
          editUrl: 'https://github.com/aoneahsan/native-update-docs/edit/main/',
          showLastUpdateTime: true,
          showLastUpdateAuthor: false,
          breadcrumbs: true,
          // No generated tag pages (SA-P32): docs/tags.yml stays empty, so a `tags` line is an undefined tag and
          // stops the build at content load; a missing docs/tags.yml stops it too. Topic labels go in `topics`.
          tags: 'tags.yml',
          onInlineTags: 'throw',
          rehypePlugins: [rehypeLinkLaw],
        },
        // Release notes: one post per published release, its body the changelog entry for that version.
        blog: {
          path: 'blog',
          routeBasePath: 'blog',
          blogTitle: 'Native Update releases',
          blogDescription: 'Release notes for each published version of native-update, newest first.',
          blogSidebarTitle: 'Recent releases',
          showReadingTime: false,
          // A post's last update comes from git: shown under the post, and its sitemap lastmod.
          showLastUpdateTime: true,
          showLastUpdateAuthor: false,
          onInlineAuthors: 'throw',
          // No tag pages (SA-P32): blog/tags.yml stays empty, so a `tags` line is an undefined tag and stops the
          // build at content load; a missing blog/tags.yml stops it too.
          tags: 'tags.yml',
          onInlineTags: 'throw',
          onUntruncatedBlogPosts: 'throw',
          rehypePlugins: [rehypeLinkLaw],
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
            title: 'Native Update releases',
            description: 'Release notes for each published version of native-update, newest first.',
            copyright: `Copyright © ${new Date().getFullYear()} Native Update.`,
            language: 'en-US',
          },
        },
        pages: {
          rehypePlugins: [rehypeLinkLaw],
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          // Every URL carries a truthful lastmod and nothing else: search engines ignore changefreq and priority.
          lastmod: 'date',
          changefreq: null,
          priority: null,
          ignorePatterns: LOCALES.flatMap((locale) => {
            const prefix = locale === 'en' ? '' : `/${locale}`;
            return [
              '/tags/**',
              `${BLOG_PATH}/tags/**`,
              `${BLOG_PATH}/archive`,
              `${BLOG_PATH}/authors/**`,
              `${POSTS_PATH}/tags`,
              `${POSTS_PATH}/tags/**`,
              `${POSTS_PATH}/archive`,
              `${POSTS_PATH}/authors`,
              `${POSTS_PATH}/authors/**`,
              `${POSTS_PATH}/page/**`,
              '/search',
            ].flatMap((route) => (route.endsWith('**') ? [`${prefix}${route}`] : [`${prefix}${route}`, `${prefix}${route}/`]));
          }),
          // A page git cannot date (a blog list, a category index, /sitemap, /feed) takes the newest date it lists. Each
          // entry also lists its page in every locale (`<xhtml:link rel="alternate">`), as the page's own head does.
          createSitemapItems: async ({ defaultCreateSitemapItems, ...params }) =>
            withAlternates(
              withLastmod(await defaultCreateSitemapItems(params), BLOG_PATH, HAS_POSTS ? POSTS_PATH : undefined, PROVISIONAL_LOCALE_DATES, LOCALES),
              LOCALES,
              'en'
            ),
        },
      } satisfies Preset.Options,
    ],
  ],

  // `/sitemap` and `/feed` for people, and `/feed.xml` beside `/sitemap.xml` for machines.
  plugins: [
    sitePages({ blogPath: BLOG_PATH, postsPath: HAS_POSTS ? POSTS_PATH : undefined }),
    ...(HAS_POSTS ? [POSTS_BLOG] : []),
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Pages removed or moved on 2026-10-26: the backend is a hosted service, not self-hostable.
        redirects: [
          { from: '/backend/laravel-nova-self-host', to: '/backend/overview' },
          { from: '/backend/nova-admin-overview', to: '/backend/overview' },
          { from: '/tutorials/backend-first-walkthrough', to: '/tutorials/first-ota-update' },
          { from: '/about-the-author', to: '/about' },
          ...Object.entries(RETIRED_TAG_PAGES).flatMap(([to, slugs]) =>
            slugs.map((slug) => ({ from: slug ? `/tags/${slug}` : '/tags', to }))),
          { from: `${BLOG_PATH}/tags`, to: BLOG_PATH },
          { from: `${BLOG_PATH}/tags/release`, to: BLOG_PATH },
        ],
      },
    ],
  ],

  themeConfig: {
    image: 'img/social-card.png',
    metadata: [
      { name: 'description', content: 'Documentation for Native Update — the Capacitor plugin and the React Native, Flutter and native Android SDKs for over-the-air updates, in-app store update checks, and review prompts. Maintained by the Native Update team.' },
      { name: 'keywords', content: `capacitor ota updates, capacitor live updates, native-update, in-app update prompts, app review prompts, code-push alternative, ${ownerProfile.keywords}` },
      // The form the owner-entity standard fixes: name, then handle.
      { name: 'author', content: `${person.name} (aoneahsan)` },
      { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:creator', content: '@aoneahsan' },
      { name: 'twitter:site', content: '@aoneahsan' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Native Update Docs' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
    ],
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    docs: {
      sidebar: {
        hideable: true,
        autoCollapseCategories: true,
      },
    },
    navbar: {
      title: 'Native Update',
      logo: {
        alt: 'Native Update logo',
        src: 'img/logo.svg',
        srcDark: 'img/logo.svg',
        width: 32,
        height: 32,
      },
      items: [
        { type: 'localeDropdown', position: 'right' },
        {
          type: 'docSidebar',
          sidebarId: 'mainSidebar',
          position: 'left',
          label: 'Docs',
        },
        {
          to: '/getting-started/quick-start',
          label: 'Quick Start',
          position: 'left',
        },
        ...(HAS_POSTS ? [{ to: POSTS_PATH, label: 'Posts', position: 'left' as const }] : []),
        {
          to: '/about',
          label: 'About',
          position: 'right',
        },
        {
          type: 'dropdown',
          label: 'Get Native Update',
          position: 'right',
          items: [
            ...OTHER_PLATFORMS.map((platform) => ({ label: platform.name, href: platform.href })),
            { label: 'All apps', to: '/apps' },
          ],
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Get Native Update',
          items: [
            ...OTHER_PLATFORMS.map((platform) => ({ label: platform.name, href: platform.href })),
            { label: 'All apps', to: '/apps' },
          ],
        },
        {
          title: 'Documentation',
          items: [
            { label: 'Introduction', to: '/intro' },
            { label: 'Installation', to: '/getting-started/installation' },
            { label: 'Quick Start', to: '/getting-started/quick-start' },
            { label: 'Developers', to: '/developers' },
            { label: 'Two-step sign-in', to: '/developers/two-step-sign-in' },
          ],
        },
        {
          title: 'Site',
          // Files written after the pages are built (feeds, sitemap, llms.txt) are invisible to the link checker,
          // so they use `pathname://`, which links to the file as it is without routing.
          items: [
            { label: 'Releases', to: BLOG_PATH },
            ...(HAS_POSTS ? [{ label: 'Posts', to: POSTS_PATH }] : []),
            { label: 'Feed', to: '/feed' },
            { label: 'Sitemap', to: '/sitemap' },
            { label: 'feed.xml', href: 'pathname:///feed.xml' },
            { label: 'sitemap.xml', href: 'pathname:///sitemap.xml' },
            { label: 'llms.txt', href: 'pathname:///llms.txt' },
          ],
        },
        {
          title: 'Native Update team',
          items: [
            { label: 'About Native Update', to: '/about' },
            { label: 'Contact', href: 'https://nativeupdate.aoneahsan.com/contact' },
            { label: 'Terms of Service', href: 'https://nativeupdate.aoneahsan.com/terms' },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Native Update. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'typescript', 'kotlin', 'swift', 'php', 'yaml', 'diff'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
