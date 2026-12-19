/**
 * The site-pages plugin: the pages people use to find everything on the site (`/sitemap`, `/feed`), and the feed
 * file machines read at the site root (`/feed.xml`).
 *
 * - `allContentLoaded` reads what the docs and blog plugins loaded (each page's title, description and topics, the
 *   sidebar's order, the posts), writes it once as JSON and adds both routes. Docusaurus prerenders them, so every
 *   card and post is in the built HTML before any script runs.
 * - `postBuild` copies the blog's RSS feed to `/feed.xml` with its own self link, so the two never disagree, fails
 *   the build when a page breaks the link law (`link-law.ts`), and gives `404.html` a not-found head
 *   (`not-found-head.ts`).
 * - `withLastmod` gives every sitemap URL a date; the sitemap plugin's `createSitemapItems` calls it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { access, copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { BlogContent } from '@docusaurus/plugin-content-blog';
import type { LoadedContent as DocsContent } from '@docusaurus/plugin-content-docs';
import type { AllContent, LoadContext, Plugin, PluginModule } from '@docusaurus/types';
import { APPS_LASTMOD } from '../src/data/platforms.ts';
import { assertLinkLaw } from './link-law.ts';
import { notFoundHead } from './not-found-head.ts';

/**
 * Docusaurus writes every route module's path into the client bundle, so the absolute path createData returns
 * would publish this machine's folders and give each machine different chunk names. addRoute gets the alias.
 */
export function generatedModule(generatedFilesDir: string, file: string): string {
  return `@generated/${path.relative(generatedFilesDir, file).split(path.sep).join('/')}`;
}

/** Fails the build when any client bundle still carries this site's absolute path. */
function assertNoLocalPaths(outDir: string, siteDir: string): void {
  const jsDir = path.join(outDir, 'assets', 'js');
  const forms = [siteDir.split(path.sep).join('/'), siteDir.split(path.sep).join('\\\\')];
  for (const file of readdirSync(jsDir).filter((name) => name.endsWith('.js'))) {
    const text = readFileSync(path.join(jsDir, file), 'utf8');
    const found = forms.find((form) => text.includes(form));
    if (found) throw new Error(`${file} carries the local path ${found}: pass createData paths to addRoute through generatedModule()`);
  }
}

/** One page as its `/sitemap` card shows it: its own title, description and topic labels. */
export interface SitePage {
  readonly permalink: string;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
}

/** A blog post, with the day it was published (`YYYY-MM-DD`, UTC). */
export interface SitePost extends SitePage {
  readonly date: string;
}

/**
 * Pages in sidebar order. The sidebar's top-level pages share one group (`kind: 'docs'`); each top-level category
 * is its own group and carries the category's own label.
 */
export type SiteGroup =
  | { readonly kind: 'docs'; readonly key: string; readonly pages: readonly SitePage[] }
  | {
      readonly kind: 'category';
      readonly key: string;
      readonly label: string;
      readonly pages: readonly SitePage[];
    };

/** A blog instance as both pages show it: its list page and its listed posts, newest first. */
export interface SiteBlog {
  readonly page: SitePage;
  readonly posts: readonly SitePost[];
}

/** What `/sitemap` and `/feed` draw, written once per build. */
export interface SitePagesData {
  readonly groups: readonly SiteGroup[];
  /** The release notes blog's list page. */
  readonly blog: SitePage;
  /** Every listed release post, newest first. */
  readonly posts: readonly SitePost[];
  /** The posts blog (`id: 'posts'`), or null until it has a post and is loaded. */
  readonly postsBlog: SiteBlog | null;
}

export interface SitePagesOptions {
  /** The blog's route from the site root, with a leading slash: the blog plugin's `routeBasePath`. */
  readonly blogPath: string;
  /** The posts blog's route, with a leading slash, when that instance is loaded. */
  readonly postsPath?: string;
}

type DocsVersion = DocsContent['loadedVersions'][number];
type DocMetadata = DocsVersion['docs'][number];
type SidebarItem = DocsVersion['sidebars'][string][number];
type SidebarCategory = Extract<SidebarItem, { type: 'category' }>;

const DOCS_PLUGIN = 'docusaurus-plugin-content-docs';
const BLOG_PLUGIN = 'docusaurus-plugin-content-blog';
const ATOM_NAMESPACE = 'http://www.w3.org/2005/Atom';

/** How long `postBuild` waits for the blog plugin's RSS file, and how often it looks. */
const RSS_WAIT_MS = 30_000;
const RSS_POLL_MS = 25;

/**
 * A doc as its card shows it.
 *
 * @param doc - the docs plugin's metadata for one page
 * @returns the page's permalink, title, description and topic labels
 */
function docPage(doc: DocMetadata): SitePage {
  return {
    permalink: doc.permalink,
    title: doc.title,
    description: doc.description,
    tags: topicsOf(doc.frontMatter),
  };
}

/**
 * A page's topic labels, from its `topics` front matter. They are chips on its `/sitemap` card and words its search
 * matches; the docs plugin's own `tags` stay unused, because each tag became a thin generated page (SA-P32).
 *
 * @param frontMatter - the page's front matter
 * @returns the labels, or none
 */
function topicsOf(frontMatter: { readonly [key: string]: unknown }): string[] {
  const topics = frontMatter.topics;
  return Array.isArray(topics) ? topics.filter((topic): topic is string => typeof topic === 'string') : [];
}

/**
 * Reads the sidebar into groups in the order a reader meets them: the top-level pages together, each top-level
 * category apart (its index page first, then its pages, nested categories included). A listed doc that no sidebar
 * shows still joins the top-level group, so every doc in `sitemap.xml` has a card.
 *
 * @param version - the docs version the site shows
 * @returns the non-empty groups, each page once
 */
function docsGroups(version: DocsVersion): SiteGroup[] {
  const docsById = new Map(version.docs.filter((doc) => !doc.unlisted).map((doc) => [doc.id, doc]));
  const seen = new Set<string>();
  const groups: SiteGroup[] = [];
  let topLevel: SitePage[] | undefined;

  const topLevelPages = (): SitePage[] => {
    if (topLevel === undefined) {
      topLevel = [];
      groups.push({ kind: 'docs', key: 'docs', pages: topLevel });
    }
    return topLevel;
  };
  const add = (page: SitePage, into: SitePage[]): void => {
    if (seen.has(page.permalink)) return;
    seen.add(page.permalink);
    into.push(page);
  };
  const addDoc = (id: string, into: SitePage[]): void => {
    const doc = docsById.get(id);
    if (doc !== undefined) add(docPage(doc), into);
  };
  const addCategory = (category: SidebarCategory, into: SitePage[]): void => {
    const { link } = category;
    if (link?.type === 'generated-index') {
      add(
        {
          permalink: link.permalink,
          title: link.title ?? category.label,
          description: link.description ?? '',
          tags: [],
        },
        into
      );
    } else if (link?.type === 'doc') {
      addDoc(link.id, into);
    }
    for (const item of category.items) {
      if (item.type === 'doc') addDoc(item.id, into);
      else if (item.type === 'category') addCategory(item, into);
    }
  };

  for (const sidebar of Object.values(version.sidebars)) {
    for (const item of sidebar) {
      if (item.type === 'doc') {
        addDoc(item.id, topLevelPages());
      } else if (item.type === 'category') {
        const pages: SitePage[] = [];
        addCategory(item, pages);
        const first = pages[0];
        if (first !== undefined) {
          groups.push({ kind: 'category', key: first.permalink, label: item.label, pages });
        }
      }
    }
  }
  for (const doc of docsById.values()) {
    if (!seen.has(doc.permalink)) add(docPage(doc), topLevelPages());
  }
  return groups.filter((group) => group.pages.length > 0);
}

/**
 * A blog instance's listed posts.
 *
 * @param blog - one blog plugin instance's loaded content
 * @returns its listed posts, newest first
 */
function listedPosts(blog: BlogContent): SitePost[] {
  return blog.blogPosts
    .filter((post) => !post.metadata.unlisted)
    .map(({ metadata }) => ({
      permalink: metadata.permalink,
      title: metadata.title,
      description: metadata.description,
      tags: metadata.tags.map((tag) => tag.label),
      date: metadata.date.toISOString().slice(0, 10),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Collects what both pages draw from the docs and blog plugins' content.
 *
 * @param allContent - every plugin's loaded content
 * @param blogPermalink - the release notes list page's permalink
 * @param postsPermalink - the posts blog's list page's permalink, when that instance is loaded
 * @returns the groups, the release notes' list page and posts, and the posts blog
 * @throws when the docs or blog plugin is off, or the posts blog is expected and missing: both pages list their pages
 */
function collect(allContent: AllContent, blogPermalink: string, postsPermalink: string | undefined): SitePagesData {
  const docs = allContent[DOCS_PLUGIN]?.['default'] as DocsContent | undefined;
  const blog = allContent[BLOG_PLUGIN]?.['default'] as BlogContent | undefined;
  if (docs === undefined || blog === undefined) {
    throw new Error('site-pages: /sitemap and /feed list the docs and the blog, so both plugins (id "default") must be on.');
  }
  const postsBlog =
    postsPermalink === undefined ? undefined : (allContent[BLOG_PLUGIN]?.['posts'] as BlogContent | undefined);
  if (postsPermalink !== undefined && postsBlog === undefined) {
    throw new Error('site-pages: postsPath is set, so the posts blog (blog plugin id "posts") must be on.');
  }
  const version = docs.loadedVersions.find((loaded) => loaded.isLast) ?? docs.loadedVersions[0];
  return {
    groups: version === undefined ? [] : docsGroups(version),
    blog: { permalink: blogPermalink, title: blog.blogTitle, description: blog.blogDescription, tags: [] },
    posts: listedPosts(blog),
    postsBlog:
      postsPermalink === undefined || postsBlog === undefined
        ? null
        : {
            page: {
              permalink: postsPermalink,
              title: postsBlog.blogTitle,
              description: postsBlog.blogDescription,
              tags: [],
            },
            posts: listedPosts(postsBlog),
          },
  };
}

/**
 * Whether an error is a missing file's.
 *
 * @param error - anything a file read rejected with
 * @returns true for `ENOENT`
 */
function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT';
}

/**
 * Reads the blog's RSS file once it is written in full. Docusaurus runs every plugin's `postBuild` at the same time,
 * so the blog plugin may still be writing it. The build starts by clearing its output folder, so a complete file
 * (one that ends with `</rss>`) is this build's.
 *
 * @param file - absolute path of the blog's `rss.xml` in the build output
 * @returns the file's text
 * @throws when the file is not complete within {@link RSS_WAIT_MS}
 */
async function readWrittenRss(file: string): Promise<string> {
  const deadline = Date.now() + RSS_WAIT_MS;
  for (;;) {
    const text = await readFile(file, 'utf8').catch((error: unknown) => {
      if (isMissingFile(error)) return '';
      throw error;
    });
    if (text.trimEnd().endsWith('</rss>')) return text;
    if (Date.now() >= deadline) {
      throw new Error(
        `site-pages: ${file} was not written within ${RSS_WAIT_MS / 1000} s. The blog's RSS feed (feedOptions.type) must stay on.`
      );
    }
    await delay(RSS_POLL_MS);
  }
}

/**
 * Escapes a value for an XML attribute in double quotes.
 *
 * @param value - the raw value
 * @returns the escaped value
 */
function escapeXmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

/**
 * The blog's RSS feed, made to live at the site root: a stylesheet reference relative to the blog folder (which would
 * miss from the root) made absolute, the Atom namespace declared, and one `atom:link rel="self"` naming the file's
 * own address. Items, dates and categories stay exactly as the blog plugin wrote them.
 *
 * @param params.rss - the blog's `rss.xml`
 * @param params.selfUrl - the root feed's absolute address
 * @param params.stylesheetDir - the blog folder's path from the site root, ending in `/`
 * @returns the root feed
 * @throws when the feed is not in the shape this copy expects, so a broken `feed.xml` is never written
 */
export function rootFeed({
  rss,
  selfUrl,
  stylesheetDir,
}: {
  readonly rss: string;
  readonly selfUrl: string;
  readonly stylesheetDir: string;
}): string {
  const selfLink = `<atom:link href="${escapeXmlAttribute(selfUrl)}" rel="self" type="application/rss+xml"/>`;
  const withStylesheet = rss.replace(
    /(<\?xml-stylesheet\b[^?]*?\bhref=)(["'])(.*?)\2/g,
    (_match, head: string, quote: string, href: string) =>
      `${head}${quote}${/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href) ? href : stylesheetDir + href}${quote}`
  );
  const withNamespace = /<rss\b[^>]*\bxmlns:atom=/.test(withStylesheet)
    ? withStylesheet
    : withStylesheet.replace(/<rss\b([^>]*)>/, `<rss$1 xmlns:atom="${ATOM_NAMESPACE}">`);
  const feed = withNamespace
    .replace(/\s*<atom:link\b[^>]*\brel="self"[^>]*\/>/g, '')
    .replace(/<channel>/, `<channel>\n        ${selfLink}`);
  const selfLinks = feed.match(/<atom:link\b[^>]*\brel="self"/g) ?? [];
  if (selfLinks.length !== 1 || !feed.includes(selfLink) || !/<rss\b[^>]*\bxmlns:atom=/.test(feed)) {
    throw new Error('site-pages: the blog RSS feed is not in the shape feed.xml is copied from; feed.xml was not written.');
  }
  return feed;
}

/** A sitemap URL's path as the dates are keyed: without the trailing slash (the site root stays `/`). */
function pathKey(url: string): string {
  const { pathname } = new URL(url);
  return pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
}

/**
 * Gives every sitemap URL a lastmod. A page dated by git keeps its own date; a page that lists others takes the newest
 * date of what it lists: `/sitemap` every page, each blog's list pages its own posts, `/feed` the posts of both, and
 * any other page (a category index) the pages under its path.
 *
 * @param items - the sitemap plugin's entries (`lastmod` as `YYYY-MM-DD`)
 * @param blogPath - the release notes' route from the site root, with a leading slash
 * @param postsPath - the posts blog's route, with a leading slash, when that instance is loaded
 * @returns the same entries, each with a lastmod
 * @throws naming the URL, when an entry is still undated
 */
export function withLastmod<Item extends { readonly url: string; readonly lastmod?: string | null }>(
  items: readonly Item[],
  blogPath: string,
  postsPath?: string,
  provisionalDates?: ReadonlyMap<string, string>,
  locales: readonly string[] = ['en']
): Item[] {
  const dated = items.flatMap((item) => {
    const pathname = pathKey(item.url);
    const lastmod = item.lastmod ?? provisionalDates?.get(pathname);
    return lastmod ? [{ path: pathname, lastmod }] : [];
  });
  const newest = (inside: (pathname: string) => boolean): string | undefined =>
    dated
      .filter((entry) => inside(entry.path))
      .reduce<string | undefined>((max, entry) => (max === undefined || entry.lastmod > max ? entry.lastmod : max), undefined);
  return items.map((item) => {
    if (item.lastmod) return item;
    const pathname = pathKey(item.url);
    const locale = locales.find((code) => code !== 'en' && (pathname === `/${code}` || pathname.startsWith(`/${code}/`)));
    const localized = (route: string): string => locale ? `/${locale}${route}` : route;
    const localBlogPath = localized(blogPath);
    const localPostsPath = postsPath ? localized(postsPath) : undefined;
    const isPost = (other: string): boolean => other.startsWith(`${localBlogPath}/`);
    const isPostsPost = (other: string): boolean => localPostsPath !== undefined && other.startsWith(`${localPostsPath}/`);
    let lastmod: string | undefined = provisionalDates?.get(pathname);
    if (lastmod) return { ...item, lastmod };
    if (pathname === localized('/sitemap')) lastmod = newest((other) => !locale || other.startsWith(`/${locale}/`));
    // `/apps` lists the released surfaces; it changes when their proof date does.
    else if (pathname === localized('/apps')) lastmod = APPS_LASTMOD;
    else if (pathname === localized('/feed')) lastmod = newest((other) => isPost(other) || isPostsPost(other));
    else if (pathname === localBlogPath || isPost(pathname)) lastmod = newest(isPost);
    else if (pathname === localPostsPath || isPostsPost(pathname)) lastmod = newest(isPostsPost);
    else lastmod = newest((other) => other.startsWith(`${pathname}/`));
    if (lastmod === undefined) {
      throw new Error(`site-pages: ${item.url} has no lastmod, and no page it lists has one.`);
    }
    return { ...item, lastmod };
  });
}

/**
 * The plugin, set up for this site's blog routes.
 *
 * @param options.blogPath - the release notes' route from the site root, e.g. `/blog`
 * @param options.postsPath - the posts blog's route, e.g. `/posts`, when that instance is loaded
 * @returns the plugin module Docusaurus loads
 */
export default function sitePages({ blogPath, postsPath }: SitePagesOptions): PluginModule {
  return function sitePagesPlugin(context: LoadContext): Plugin {
    const base = context.baseUrl.replace(/\/$/, '');
    let hasPosts = false;
    return {
      name: 'site-pages',

      async allContentLoaded({ allContent, actions }) {
        const data = collect(allContent, `${base}${blogPath}`, postsPath === undefined ? undefined : `${base}${postsPath}`);
        hasPosts = data.posts.length > 0;
        const site = generatedModule(context.generatedFilesDir, await actions.createData('site-pages.json', JSON.stringify(data)));
        actions.addRoute({
          path: `${base}/sitemap`,
          component: '@site/src/components/SitemapPage',
          exact: true,
          modules: { site },
        });
        actions.addRoute({
          path: `${base}/feed`,
          component: '@site/src/components/FeedPage',
          exact: true,
          modules: { site },
        });
      },

      async postBuild({ outDir, siteConfig }) {
        assertNoLocalPaths(outDir, context.siteDir);
        const { defaultLocale, locales } = context.i18n;
        assertLinkLaw(outDir, locales.filter((locale) => locale !== defaultLocale));
        // Each locale's build has its own 404.html: noindex, with no canonical, og:url or hreflang (not-found-head.ts).
        // This plugin is the one writer of 404.html, because every plugin's postBuild runs at the same time.
        const notFoundPath = path.join(outDir, '404.html');
        await writeFile(notFoundPath, notFoundHead(await readFile(notFoundPath, 'utf8')), 'utf8');
        // With no post the blog writes no feed, so there is nothing to copy.
        if (!hasPosts) return;
        const rss = await readWrittenRss(path.join(outDir, blogPath, 'rss.xml'));
        const feed = rootFeed({
          rss,
          selfUrl: new URL(`${base}/feed.xml`, siteConfig.url).href,
          stylesheetDir: `${base}${blogPath}/`,
        });
        await writeFile(path.join(outDir, 'feed.xml'), feed, 'utf8');
        // The feed's stylesheet loads its CSS by a relative address, which from the root feed reads the root: give it
        // the blog's copy there, so /feed.xml opened in a browser is styled as /blog/rss.xml is.
        const css = path.join(outDir, blogPath, 'rss.css');
        const hasCss = await access(css).then(() => true, () => false);
        if (hasCss) await copyFile(css, path.join(outDir, 'rss.css'));
      },
    };
  };
}
