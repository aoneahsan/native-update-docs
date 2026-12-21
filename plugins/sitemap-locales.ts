/**
 * One `/sitemap.xml` that lists every page in every language. Each locale's build writes its own sitemap with its own
 * dates (the translated file's git date, plugins/words-vcs.ts), and robots.txt names all ten; a crawler that reads only
 * the root file still has to find the other nine languages there. After the last locale is built, this plugin copies
 * every locale's `<url>` entries, dates and alternates unchanged, into the root sitemap beside the English ones.
 *
 * Docusaurus builds the default locale first and the others in config order, and runs every plugin's `postBuild` at
 * the same time, so the last locale's own sitemap is read once it is written in full.
 */
import { stat, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { LoadContext, Plugin } from '@docusaurus/types';

const WAIT_MS = 30_000;
const POLL_MS = 25;

/** The sitemap at this path once the sitemap plugin has finished writing it; '' when it never appears. */
async function writtenSitemap(file: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const text = await readFile(file, 'utf8').catch(() => '');
    if (text.trimEnd().endsWith('</urlset>')) return text;
    if (Date.now() >= deadline) return '';
    await delay(POLL_MS);
  }
}

/** The `<url>` entries of a sitemap, as written. */
const entries = (xml: string): string[] => xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];

/**
 * The plugin: a no-op in every locale's build but the last.
 *
 * @param context - Docusaurus's load context for the locale being built
 * @returns the plugin
 * @throws when a locale's sitemap from this build is missing, so the root file can never list a stale language
 */
export default function sitemapLocales(context: LoadContext): Plugin {
  return {
    name: 'sitemap-locales',
    async postBuild({ outDir }) {
      const { defaultLocale, locales, currentLocale } = context.i18n;
      const others = locales.filter((locale) => locale !== defaultLocale);
      if (others.length === 0 || currentLocale !== others[others.length - 1]) return;
      const root = path.dirname(outDir);
      const started = Date.now() - process.uptime() * 1000;
      const rootFile = path.join(root, 'sitemap.xml');
      const english = await readFile(rootFile, 'utf8');
      const translated: string[] = [];
      for (const locale of others) {
        const file = path.join(root, locale, 'sitemap.xml');
        const xml = await writtenSitemap(file);
        const fresh = xml !== '' && (await stat(file)).mtimeMs >= started;
        // A single-locale build (`--locale`) leaves the other locales' sitemaps from an older build: never merge those.
        if (!fresh) {
          if (locale === currentLocale) throw new Error(`sitemap-locales: ${file} was not written by this build.`);
          return;
        }
        translated.push(...entries(xml));
      }
      const prefixes = others.map((locale) => `/${locale}/`);
      const own = entries(english).filter((entry) => {
        const loc = /<loc>([^<]+)<\/loc>/.exec(entry)?.[1] ?? '';
        return !prefixes.some((prefix) => new URL(loc).pathname.startsWith(prefix));
      });
      const head = english.slice(0, english.indexOf('<url>'));
      await writeFile(rootFile, `${head}${[...own, ...translated].join('')}</urlset>\n`, 'utf8');
    },
  };
}
