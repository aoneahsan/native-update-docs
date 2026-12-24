import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';

/** Starts the built site in parts (src/start-in-parts.js). `yarn start` keeps Docusaurus's own entry and its live reload. */
export default function startInParts({ siteDir }: LoadContext): Plugin {
  return {
    name: 'start-in-parts',
    configureWebpack: (_config, isServer) =>
      isServer || process.env.NODE_ENV !== 'production'
        ? {}
        : { mergeStrategy: { entry: 'replace' }, entry: path.join(siteDir, 'src/start-in-parts.js') },
    async postBuild({ outDir }) {
      const { readdir, readFile } = await import('node:fs/promises');
      const folder = `${outDir}/assets/js`;
      const main = (await readdir(folder)).filter((name) => /^main\.[0-9a-f]+\.js$/.test(name));
      const sources = await Promise.all(main.map((name) => readFile(`${folder}/${name}`, 'utf8')));
      if (sources.length === 0 || sources.some((source) => !source.includes('nu:first-part'))) {
        throw new Error('start-in-parts: the main script does not start through src/start-in-parts.js');
      }
    },
  };
}
