import { createRequire } from 'node:module';
import type { LoadContext, Plugin } from '@docusaurus/types';

/**
 * Keeps the code highlighter out of the script every page starts with.
 *
 * The classic theme registers its languages in a client module, so the whole highlighter ran before any page answered a
 * tap: half of the docs home's start, and the home shows no code. That module is left out here, and
 * `src/theme/CodeBlock/Content` registers the languages when a page brings a code block. The build stops if the theme
 * moves the module, or if the highlighter comes back into the main script.
 */
export default function highlighterWithCode({ siteDir }: LoadContext): Plugin {
  const clientModule = createRequire(`${siteDir}/package.json`)
    .resolve('@docusaurus/theme-classic/lib/prism-include-languages')
    .replace(/\.js$/, '');
  return {
    name: 'highlighter-with-code',
    configureWebpack: () => ({ resolve: { alias: { [`${clientModule}$`]: false } } }),
    async postBuild({ outDir }) {
      const { readdir, readFile } = await import('node:fs/promises');
      const folder = `${outDir}/assets/js`;
      for (const file of (await readdir(folder)).filter((name) => /^main\.[0-9a-f]+\.js$/.test(name))) {
        if ((await readFile(`${folder}/${file}`, 'utf8')).includes('languages.insertBefore')) {
          throw new Error(`highlighter-with-code: ${file} carries the code highlighter again.`);
        }
      }
    },
  };
}
