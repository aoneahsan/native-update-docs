import { readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';
import { JOURNEY } from '../src/data/journey.ts';
import { generatedModule } from './site-pages.ts';
import { wordsVcs } from './words-vcs.ts';

/**
 * "More from Zaions" and `/about-developer` on this docs site (aoneahsan-cccs-ecosystem-showcase, -about-developer).
 *
 * The page words are the website's own, copied per locale by `yarn sync:ecosystem` into src/data/ecosystem/. The band's
 * lede and each product's card line are this site's: src/data/ecosystem/lines/<locale>.json, which the sync never writes,
 * takes the place of the copied ones. This plugin:
 * - fails the build when a locale lacks a word or a product page that English has;
 * - gives every page the roster and the words the band, the footer credit, `/ecosystem` and `/about-developer` read;
 * - adds one `/ecosystem/<id>` route per product with its own data module. Each repeats the website's page about that
 *   product word for word, so it names that page as canonical (DetailPage) and stays out of this site's sitemap;
 * - dates `/ecosystem` and `/about-developer` in the sitemap by the newest change to their code or words.
 */

const DATA_DIR = ['src', 'data', 'ecosystem'] as const;

/** One product of the vendored Zaions roster. */
export interface EcosystemProduct {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly url: string;
  /** Set on the products the band shows, in this order; the roster lists them first. */
  readonly mainOrder?: number;
  /** The name a "Visit" link uses when it is not the product's (a person's site goes by its address). */
  readonly visitName?: string;
  readonly docs?: string;
  readonly logo: string;
  readonly places: readonly { readonly id: string; readonly href: string }[];
  readonly facts: readonly { readonly id: string; readonly text: string }[];
}

/** A product as the band and the list show it: everything but the roster's facts. */
export type EcosystemCard = Omit<EcosystemProduct, 'facts'>;

interface Roster {
  readonly sourceCommit: string;
  readonly vendored: string;
  readonly currentProductId: string;
  readonly products: readonly EcosystemProduct[];
}

/** One product's page, written from Native Update's side; `facts` names the roster facts it rests on. */
export interface EcosystemPage {
  readonly title: string;
  readonly intro: string;
  readonly sections: readonly { readonly heading: string; readonly body: string }[];
  readonly facts: readonly string[];
}

/** A message, or its plural forms keyed by CLDR category. */
export type EcosystemMessage = string | Readonly<Record<string, string>>;

/** The website catalogue words this site reuses, by namespace. */
export interface EcosystemWords {
  readonly ecosystem: Readonly<Record<string, EcosystemMessage>>;
  readonly site: Readonly<Record<string, string>>;
  readonly shell: Readonly<Record<string, string>>;
  readonly common: Readonly<Record<string, string>>;
}

interface LocaleFile {
  readonly words: EcosystemWords;
  readonly pages: Readonly<Record<string, EcosystemPage>>;
}

/** What every page reads with `usePluginData('ecosystem-pages')`. */
export interface EcosystemGlobalData {
  readonly products: readonly EcosystemCard[];
  readonly words: EcosystemWords;
  /** Days the pages print, formatted at build time, so the prerender and the browser show the same text. */
  readonly days: Readonly<Record<string, string>>;
  /** The day the roster was copied from the Zaions record (`YYYY-MM-DD`). */
  readonly vendored: string;
  /** The footer's copyright year: the build's year, the same in the prerender and the browser. */
  readonly year: number;
}

/** What one `/ecosystem/<id>` route reads. */
export interface EcosystemDetailData {
  readonly product: EcosystemProduct;
  readonly page: EcosystemPage;
}

function readData<T>(siteDir: string, file: string): T {
  return JSON.parse(readFileSync(path.join(siteDir, ...DATA_DIR, file), 'utf8')) as T;
}

/**
 * A locale's words and pages, with this site's own band lede and card lines in place of the website's.
 *
 * @param siteDir - the site's root
 * @param locale - the locale
 * @param roster - the vendored roster
 * @returns the locale's file, as every page reads it
 * @throws naming the keys, when the locale's own lines are not exactly the lede and one per product
 */
function readLocale(siteDir: string, locale: string, roster: Roster): LocaleFile {
  const file = readData<LocaleFile>(siteDir, `${locale}.json`);
  const lines = readData<Record<string, string>>(siteDir, path.join('lines', `${locale}.json`));
  const wanted = ['band.lede', ...roster.products.map((product) => `card.${product.id}`)];
  const wrong = [...wanted.filter((key) => !lines[key]?.trim()), ...Object.keys(lines).filter((key) => !wanted.includes(key))];
  if (wrong.length > 0) throw new Error(`ecosystem-pages: lines/${locale}.json must hold exactly the lede and a line per product: ${wrong.join(', ')}`);
  return { ...file, words: { ...file.words, ecosystem: { ...file.words.ecosystem, ...lines } } };
}

/**
 * A day as the reader's language writes it. Arabic and Urdu keep Western digits, as the website prints them.
 *
 * @param day - `YYYY-MM-DD`
 * @param locale - this site's locale code
 * @returns the formatted day, e.g. "Dec 10, 2026"
 */
export function formatDay(day: string, locale: string): string {
  const tag = locale === 'ar' ? 'ar-u-nu-latn' : locale === 'ur' ? 'ur-PK-u-nu-latn' : locale;
  return new Intl.DateTimeFormat(tag, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`)
  );
}

function filled(value: EcosystemMessage | undefined): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  return typeof value?.other === 'string' && value.other.trim() !== '';
}

/**
 * Fails the build unless every locale has each word English has, none empty and none extra, and a page with a title,
 * an intro and at least one section for every product in the roster.
 *
 * @param siteDir - the site's root
 * @param locales - every locale the site builds
 * @param roster - the vendored roster
 * @throws listing the first missing words, and how many more there are
 */
export function assertEcosystemWords(siteDir: string, locales: readonly string[], roster: Roster): void {
  const english = readLocale(siteDir, 'en', roster);
  const problems: string[] = [];
  for (const locale of locales) {
    const file = locale === 'en' ? english : readLocale(siteDir, locale, roster);
    for (const space of ['ecosystem', 'site', 'shell', 'common'] as const) {
      const source: Readonly<Record<string, EcosystemMessage>> = english.words[space];
      const target: Readonly<Record<string, EcosystemMessage>> = file.words[space];
      for (const key of Object.keys(source)) if (!filled(target[key])) problems.push(`${locale} ${space}.${key}`);
      for (const key of Object.keys(target)) if (!(key in source)) problems.push(`${locale} ${space}.${key} (not in en)`);
    }
    for (const product of roster.products) {
      const page = file.pages[product.id];
      const whole = page !== undefined && page.title.trim() !== '' && page.intro.trim() !== '' && page.sections.length > 0;
      if (!whole) problems.push(`${locale} page ${product.id}`);
    }
  }
  if (problems.length > 0) {
    const more = problems.length > 12 ? ` and ${problems.length - 12} more` : '';
    throw new Error(`ecosystem-pages: missing words: ${problems.slice(0, 12).join('; ')}${more}. Run yarn sync:ecosystem.`);
  }
}

/** The newest day any of these files changed: git, skipping `[no-lastmod]` commits, or before a first commit the mtime. */
async function newestDay(files: readonly string[]): Promise<string> {
  const days = await Promise.all(
    files.map(async (file) => {
      const info = await wordsVcs.getFileLastUpdateInfo(file);
      return new Date(info ? info.timestamp : (await stat(file)).mtimeMs).toISOString().slice(0, 10);
    })
  );
  return days.reduce((newest, day) => (day > newest ? day : newest));
}

/**
 * The sitemap's ecosystem entries. Each detail route leaves, since it repeats a website page and names that page as its
 * canonical. `/ecosystem` and `/about-developer` take the newest day their page file or their words changed, because
 * a sync can change their words without touching the page file.
 *
 * @param items - the sitemap plugin's entries for one locale
 * @param siteDir - the site's root
 * @param locales - every locale the site builds, `en` unprefixed
 * @returns the entries to keep, dated
 */
export async function ecosystemSitemapItems<Item extends { readonly url: string; readonly lastmod?: string | null }>(
  items: readonly Item[],
  siteDir: string,
  locales: readonly string[]
): Promise<Item[]> {
  const prefix = `(?:/(${locales.filter((locale) => locale !== 'en').join('|')}))?`;
  const detail = new RegExp(`^${prefix}/ecosystem/[^/]+/?$`);
  const dated = new RegExp(`^${prefix}/(ecosystem|about-developer)/?$`);
  const sources = (page: string, locale: string): string[] => [
    path.join(siteDir, 'src', 'pages', `${page}.tsx`),
    path.join(siteDir, ...DATA_DIR, `${locale}.json`),
    ...(page === 'ecosystem'
      ? [path.join(siteDir, ...DATA_DIR, 'roster.json'), path.join(siteDir, ...DATA_DIR, 'lines', `${locale}.json`)]
      : [path.join(siteDir, 'src', 'data', 'owner-profile.json')]),
  ];
  const kept = items.filter((item) => !detail.test(new URL(item.url).pathname));
  return Promise.all(
    kept.map(async (item) => {
      const match = dated.exec(new URL(item.url).pathname);
      if (!match) return item;
      const day = await newestDay(sources(match[2], match[1] ?? 'en'));
      return { ...item, lastmod: item.lastmod && item.lastmod > day ? item.lastmod : day };
    })
  );
}

/**
 * The plugin.
 *
 * @param context - Docusaurus's load context, for the current locale's build
 * @returns the plugin
 */
export default function ecosystemPages(context: LoadContext): Plugin {
  const dataDir = path.join(context.siteDir, ...DATA_DIR);
  return {
    name: 'ecosystem-pages',

    getPathsToWatch: () => [path.join(dataDir, '**', '*.json')],

    async contentLoaded({ actions }) {
      const { currentLocale, locales } = context.i18n;
      const roster = readData<Roster>(context.siteDir, 'roster.json');
      assertEcosystemWords(context.siteDir, locales, roster);
      const file = readLocale(context.siteDir, currentLocale, roster);
      // A product never shows itself: the sync leaves it out, and this filter holds if a roster ever carries it.
      const products = roster.products.filter((product) => product.id !== roster.currentProductId);
      const days = Object.fromEntries(
        [roster.vendored, ...JOURNEY.map((step) => step.day)].map((day) => [day, formatDay(day, currentLocale)])
      );
      const data: EcosystemGlobalData = {
        products: products.map(({ facts: _facts, ...card }) => card),
        words: file.words,
        days,
        vendored: roster.vendored,
        year: new Date().getUTCFullYear(),
      };
      actions.setGlobalData(data);
      const base = context.baseUrl.replace(/\/$/, '');
      for (const product of products) {
        const detail: EcosystemDetailData = { product, page: file.pages[product.id] };
        const created = await actions.createData(`ecosystem-${product.id}.json`, JSON.stringify(detail));
        actions.addRoute({
          path: `${base}/ecosystem/${product.id}`,
          component: '@site/src/components/Ecosystem/DetailPage',
          exact: true,
          modules: { detail: generatedModule(context.generatedFilesDir, created) },
        });
      }
    },
  };
}
