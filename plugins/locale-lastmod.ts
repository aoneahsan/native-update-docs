import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/** Dates newly translated pages before their first commit; Git dates take precedence after publication. */
export function provisionalLocaleDates(root: string, locales: readonly string[]): Map<string, string> {
  const dates = new Map<string, string>();

  for (const locale of locales) {
    if (locale === 'en') continue;
    for (const [folder, base] of [
      ['docusaurus-plugin-content-docs/current', ''],
      ['docusaurus-plugin-content-blog', '/blog'],
    ] as const) {
      const translated = path.join(root, 'i18n', locale, folder);
      if (!existsSync(translated)) continue;

      for (const relative of readdirSync(translated, { recursive: true, encoding: 'utf8' }).map(String).filter((file) => /\.mdx?$/.test(file))) {
        const file = path.join(translated, relative);
        const content = readFileSync(file, 'utf8');
        const explicitSlug = /^slug:\s*([^\n]+)/m.exec(content)?.[1]?.trim();
        const stem = relative.replace(/\.mdx?$/, '').replace(/\/index$/, '');
        const slug = explicitSlug ?? stem;
        const route = `${base}/${slug.replace(/^\//, '')}`.replace(/\/$/, '') || '/';
        const date = statSync(file).mtime.toISOString().slice(0, 10);
        for (const pathname of [route, `/${locale}${route}`]) {
          const prior = dates.get(pathname);
          if (!prior || date > prior) dates.set(pathname, date);
        }
      }
    }
  }

  return dates;
}
