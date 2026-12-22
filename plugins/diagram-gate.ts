import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';
import mermaid from 'mermaid';

const DIAGRAM = /```mermaid\n([\s\S]*?)```/g;

/** Every Mermaid block of a page, in order. */
const diagramsOf = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(DIAGRAM)].map((match) => match[1]);

const pagesOf = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => /\.mdx?$/.test(name))
    : [];

/**
 * What is wrong with a locale's diagrams. Mermaid draws in the reader's browser, so a diagram it can't parse used to
 * build cleanly and show an error box instead (2026-12-22: a `;` in a message, which ends a statement).
 *
 * @param sourceFolder - the English pages
 * @param folder - the locale's pages; the English ones for `en`
 * @returns one line per diagram that doesn't parse or still reads exactly like the English one
 */
export async function diagramErrors(sourceFolder: string, folder: string): Promise<string[]> {
  const errors: string[] = [];
  for (const page of pagesOf(folder)) {
    const file = path.join(folder, page);
    const source = path.join(sourceFolder, page);
    const english = folder !== sourceFolder && existsSync(source) ? diagramsOf(source) : [];
    for (const [index, diagram] of diagramsOf(file).entries()) {
      const name = `${file}, diagram ${index + 1}`;
      if (diagram === english[index]) errors.push(`${name}: still in English`);
      try {
        await mermaid.parse(diagram);
      } catch (error) {
        errors.push(`${name}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
      }
    }
  }
  return errors;
}

/** Fails the build when a diagram of the locale being built can't be drawn, or was left untranslated. */
export default function diagramGate({ siteDir, i18n }: LoadContext): Plugin {
  return {
    name: 'diagram-gate',
    async loadContent() {
      const locale = i18n.currentLocale;
      const errors: string[] = [];
      for (const [source, translated] of [['docs', 'docusaurus-plugin-content-docs/current'], ['blog', 'docusaurus-plugin-content-blog']]) {
        const english = path.join(siteDir, source);
        errors.push(...await diagramErrors(english, locale === 'en' ? english : path.join(siteDir, 'i18n', locale, translated)));
      }
      if (errors.length > 0) throw new Error(`diagram-gate (${locale}):\n${errors.join('\n')}`);
    },
  };
}
