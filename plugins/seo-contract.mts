import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import roster from '../src/data/ecosystem/roster.json' with { type: 'json' };
import { MAX_TITLE } from '../src/data/seo-title.ts';

/**
 * The SEO contract, read from the pages `docusaurus build` wrote: `yarn build` ends with it and fails on the first run
 * that breaks it. It opens what a crawler would: each language's sitemap, then every page the sitemap lists.
 */
const HOST = 'https://nativeupdate-docs.aoneahsan.com';
const PRODUCT = 'https://nativeupdate.aoneahsan.com';
const PROJECT_PAGE = 'https://aoneahsan.com/projects/com.aoneahsan.nativeupdate';
const ENTITIES = ['https://aoneahsan.com/#person', 'https://zaions.com/#organization', `${PRODUCT}/#software`];
/** The fewest words the home page serves, and the fewest other pages whose served HTML must link a doc. */
const HOME_WORDS = 500;
const LINKED_FROM = 3;
/** Names of private places: none may reach a page or a script. */
const PRIVATE = /\/home\/[a-z]+\/|projects-finalization|ahsan-notebook/;

const root = path.resolve(import.meta.dirname, '..', 'build');
/** The languages the site ships: English and every translated tree. */
const LOCALES = ['en', ...readdirSync(path.resolve(root, '..', 'i18n')).filter((locale) => locale !== 'en')];
const problems: string[] = [];
const fail = (page: string, what: string): void => void problems.push(`${page}: ${what}`);

/** One built page: its address, its HTML, and the parts the checks read. */
interface Page {
  readonly url: string;
  readonly html: string;
  readonly links: readonly { readonly href: string; readonly tag: string }[];
  readonly title: string;
  readonly schemas: readonly Record<string, unknown>[];
}

const decode = (text: string): string =>
  text
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&');

/** The text a reader sees: no scripts, styles, noscript or tags. An inline tag (`<code>` in a sentence) adds no space, as in the browser. */
const visible = (html: string): string =>
  decode(
    html
      .replace(/<(script|style|noscript|head)\b[\s\S]*?<\/\1>/g, ' ')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/?(?:a|abbr|b|code|em|i|kbd|mark|q|s|small|span|strong|sub|sup|u|var)\b[^>]*>/g, '')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ');

/** The file an address of this site is served from; GitHub Pages redirects an address that needs its slash added. */
const fileOf = (url: string): string => {
  const at = decodeURIComponent(new URL(url).pathname);
  return path.join(root, at.endsWith('/') ? `${at}index.html` : at);
};

/** Every JSON-LD node on a page, graphs opened. */
function schemasOf(url: string, html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
    try {
      const parsed = JSON.parse(json) as Record<string, unknown>;
      return Array.isArray(parsed['@graph']) ? (parsed['@graph'] as Record<string, unknown>[]) : [parsed];
    } catch {
      fail(url, 'a JSON-LD block does not parse');
      return [];
    }
  });
}

function read(url: string): Page | undefined {
  const file = fileOf(url);
  if (!url.startsWith(`${HOST}/`) || !existsSync(file) || !statSync(file).isFile()) {
    fail(url, 'is in the sitemap, but the build has no page that answers 200 at that exact address');
    return undefined;
  }
  const html = readFileSync(file, 'utf8');
  return {
    url,
    html,
    links: [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>/g)].map(([tag, href]) => ({ href: decode(href), tag })),
    title: decode(/<title[^>]*>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? ''),
    schemas: schemasOf(url, html),
  };
}

/** What every public page owes. */
function checkPage(page: Page): void {
  const { url, html, links, title, schemas } = page;
  const count = (pattern: RegExp): number => [...html.matchAll(pattern)].length;
  if (/<meta[^>]*name="robots"[^>]*noindex/.test(html)) fail(url, 'is noindex');
  if (count(/<title[\s>]/g) !== 1) fail(url, `has ${count(/<title[\s>]/g)} titles`);
  if ([...title].length > MAX_TITLE) fail(url, `title is ${[...title].length} characters: ${title}`);
  if (count(/<meta[^>]*name="description"/g) !== 1) fail(url, 'needs exactly one description');
  if (count(/<h1[\s>]/g) !== 1) fail(url, `has ${count(/<h1[\s>]/g)} h1 headings`);
  const canonicals = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/g)].map(([, href]) => href);
  if (canonicals.length !== 1 || decodeURI(canonicals[0]) !== decodeURI(url)) fail(url, `canonical is ${canonicals.join(', ') || 'missing'}`);

  for (const id of ENTITIES) {
    if (!schemas.some((node) => node['@id'] === id && node['@type'])) fail(url, `JSON-LD does not state ${id}`);
  }
  const offers = schemas.find((node) => node['@id'] === ENTITIES[2])?.offers;
  if (!Array.isArray(offers) || offers.length < 3) fail(url, 'the software has no plan prices');
  const text = visible(html);
  for (const faq of schemas.filter((node) => node['@type'] === 'FAQPage')) {
    for (const item of faq.mainEntity as { name: string; acceptedAnswer: { text: string } }[]) {
      const shown = (words: string): boolean => text.includes(words.replace(/\s+/g, ' ').trim());
      if (!shown(item.name) || !shown(item.acceptedAnswer.text)) fail(url, `FAQPage states a question the page does not show: ${item.name}`);
    }
  }

  for (const product of roster.products.filter((entry) => 'mainOrder' in entry)) {
    const link = links.find(({ href }) => href.replace(/\/$/, '') === product.url.replace(/\/$/, ''));
    if (!link) fail(url, `"More from Zaions" does not link ${product.id}`);
    else if (/nofollow|ugc|sponsored/.test(link.tag)) fail(url, `the link to ${product.id} is not followed`);
  }
  if (!links.some(({ href, tag }) => href === PROJECT_PAGE && !tag.includes('nofollow'))) fail(url, 'the footer does not link the project page');
  for (const { href } of links) {
    if (href.startsWith(`${PRODUCT}/`) && href !== `${PRODUCT}/` && /\/(?:[?#]|$)/.test(href.slice(PRODUCT.length))) fail(url, `${href} redirects: the product site has no closing slash`);
    if (/^\/(?!\/)/.test(href) && !existsSync(fileOf(new URL(href.split(/[?#]/)[0], HOST).href))) fail(url, `${href} is not an address the build answers at`);
  }
}

/** What the home page owes: its words in the HTML, its questions, its date, and the ways into the product. */
function checkHome(page: Page, locale: string): void {
  const words = [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(visible(page.html.slice(page.html.indexOf('<main'), page.html.indexOf('</main>'))))].filter((part) => part.isWordLike).length;
  if (words < HOME_WORDS) fail(page.url, `serves ${words} words, not ${HOME_WORDS}`);
  if (!page.schemas.some((node) => node['@type'] === 'FAQPage')) fail(page.url, 'has no FAQPage');
  if (!/<time[^>]*dateTime="\d{4}-\d\d-\d\d"/i.test(page.html)) fail(page.url, 'shows no date');
  for (const href of [PRODUCT, `${PRODUCT}/pricing`, `${PRODUCT}/apps`]) {
    if (!page.links.some((link) => link.href === href)) fail(page.url, `does not link ${href}`);
  }
}

/** Reference pages are all on the reference list, and every doc is linked from other pages' served HTML. */
function checkLinks(pages: readonly Page[], base: string): void {
  const hub = pages.find((page) => page.url === `${base}reference/`);
  const listed = new Set(hub?.links.map(({ href }) => new URL(href, HOST).href));
  if (!hub) fail(`${base}reference/`, 'is not in the sitemap');
  const incoming = new Map<string, number>();
  for (const page of pages) {
    const targets = new Set(page.links.flatMap(({ href }) => (URL.canParse(href, page.url) ? [new URL(href, page.url).href.split('#')[0]] : [])));
    targets.delete(page.url);
    for (const url of targets) incoming.set(url, (incoming.get(url) ?? 0) + 1);
  }
  for (const { url, html } of pages) {
    if (hub && url.startsWith(hub.url) && url !== hub.url && !listed.has(url)) fail(url, 'is not on the reference list');
    if (html.includes('theme-doc-markdown') && (incoming.get(url) ?? 0) < LINKED_FROM) fail(url, `is linked from ${incoming.get(url) ?? 0} pages, not ${LINKED_FROM}`);
  }
}

/** No private path in anything the host serves as text. */
function checkPrivate(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory()) checkPrivate(at);
    else if (/\.(html|js|json|css|txt|xml|md|svg)$/.test(entry.name)) {
      const found = PRIVATE.exec(readFileSync(at, 'utf8'));
      if (found) fail(path.relative(root, at), `serves a private path: ${found[0]}`);
    }
  }
}

let checked = 0;
for (const locale of LOCALES) {
  const base = locale === 'en' ? `${HOST}/` : `${HOST}/${locale}/`;
  const sitemap = path.join(root, locale === 'en' ? '' : locale, 'sitemap.xml');
  if (!existsSync(sitemap)) {
    fail(base, 'has no sitemap.xml');
    continue;
  }
  // The root sitemap also lists every other locale (plugins/sitemap-locales.ts); each is checked under its own.
  const urls = [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, url]) => decode(url))
    .filter((url) => locale !== 'en' || !LOCALES.some((other) => other !== 'en' && url.startsWith(`${HOST}/${other}/`)));
  const pages = urls.flatMap((url) => read(url) ?? []);
  const titles = new Map<string, string>();
  for (const page of pages) {
    checkPage(page);
    const twin = titles.get(page.title);
    if (twin) fail(page.url, `has the same title as ${twin}: ${page.title}`);
    titles.set(page.title, page.url);
  }
  const home = pages.find((page) => page.url === base);
  if (home) checkHome(home, locale);
  else fail(base, 'is not in its sitemap');
  checkLinks(pages, base);
  checked += pages.length;
}
checkPrivate(root);

if (problems.length > 0) {
  process.stderr.write(`SEO contract: ${problems.length} problems in ${checked} pages\n${problems.slice(0, 60).map((line) => `  ${line}`).join('\n')}\n`);
  process.exitCode = 1;
} else process.stdout.write(`SEO contract: ${checked} pages in ${LOCALES.length} languages hold it\n`);
