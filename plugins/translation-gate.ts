import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** The UI catalogues a locale must carry in full: every English key, each one translated. */
const UI_TRANSLATIONS = [
  'code.json',
  'docusaurus-theme-classic/navbar.json',
  'docusaurus-theme-classic/footer.json',
  'docusaurus-plugin-content-blog/options.json',
  'docusaurus-plugin-content-docs/current.json',
] as const;

type Catalogue = Record<string, { message: string }>;

const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;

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

/**
 * Each comparison fact's English catalogue entry must match src/data/competitors.json, both ways, so a price change
 * cannot leave a translation behind.
 *
 * @throws when an entry is stale or names a fact the data no longer has
 */
function assertComparisonFacts(siteDir: string, englishCode: Catalogue): void {
  const comparisonData = readJson<{ competitors: { slug: string; prices: { id: string; plan: string; note?: string }[] }[] }>(
    path.join(siteDir, 'src', 'data', 'competitors.json')
  );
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
}

/**
 * The locales whose docs, release notes and UI catalogues are all translated. Docusaurus otherwise serves English
 * source pages at untranslated locale URLs.
 *
 * @param siteDir - the site's root
 * @param locales - every configured locale; `en` is the source
 * @returns the complete locales, in their configured order
 * @throws when a comparison fact's English entry is stale or orphaned
 */
export function completeLocales<Locale extends string>(siteDir: string, locales: readonly Locale[]): Locale[] {
  const sourceDocs = path.join(siteDir, 'docs');
  const sourceBlog = path.join(siteDir, 'blog');
  const sourceI18n = path.join(siteDir, 'i18n', 'en');
  assertComparisonFacts(siteDir, readJson<Catalogue>(path.join(sourceI18n, 'code.json')));
  const docFiles = readdirSync(sourceDocs, { recursive: true, encoding: 'utf8' }).map(String).filter((name) =>
    /\.mdx?$/.test(name) && name !== 'MANUAL-TASKS.md' && name !== 'PACKAGES.md' && !name.startsWith('search-consoles'));
  const blogFiles = readdirSync(sourceBlog, { recursive: true, encoding: 'utf8' }).map(String).filter((name) => /\.mdx?$/.test(name));

  const localeDocsComplete = (locale: string): boolean => {
    if (locale === 'en') return true;
    const folder = path.join(siteDir, 'i18n', locale, 'docusaurus-plugin-content-docs', 'current');
    const blogFolder = path.join(siteDir, 'i18n', locale, 'docusaurus-plugin-content-blog');
    const uiRoot = path.join(siteDir, 'i18n', locale);
    const translated = (source: string, target: string, file: string): boolean => {
      const translation = path.join(target, file);
      if (!existsSync(translation)) return false;
      const sourceText = readFileSync(path.join(source, file), 'utf8');
      const translatedText = readFileSync(translation, 'utf8');
      return translatedText.trim() !== sourceText.trim() && !hasCopiedProse(sourceText, translatedText);
    };
    const uiComplete = UI_TRANSLATIONS.every((file) => {
      const sourcePath = path.join(sourceI18n, file);
      const targetPath = path.join(uiRoot, file);
      if (!existsSync(sourcePath) || !existsSync(targetPath)) return false;
      const source = readJson<Catalogue>(sourcePath);
      const target = readJson<Catalogue>(targetPath);
      return Object.keys(source).length === Object.keys(target).length
        && Object.keys(source).every((key) => typeof target[key]?.message === 'string' && target[key].message.trim())
        && (file !== 'code.json' || Object.keys(source).every((key) =>
          !key.startsWith('docs.compare.note.') || source[key].message !== target[key]?.message))
        && Object.keys(source).some((key) => source[key].message !== target[key].message);
    });
    return uiComplete && docFiles.every((file) => translated(sourceDocs, folder, file))
      && blogFiles.every((file) => translated(sourceBlog, blogFolder, file));
  };

  return locales.filter(localeDocsComplete);
}
