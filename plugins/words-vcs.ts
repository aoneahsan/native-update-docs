import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { VcsChangeInfo, VcsConfig } from '@docusaurus/types';

/**
 * The commit-message marker for a commit that changes no page's words: link targets, URL forms, front-matter keys.
 * Such a commit leaves every page's "last updated" line and sitemap lastmod where they were, because a truthful
 * lastmod is the day the page's words last changed, never the day its file was touched (aoneahsan-cccs-sitemap).
 * Put it only on a commit whose page edits are all of that kind.
 */
export const NO_WORDS_MARKER = '[no-lastmod]';

const run = promisify(execFile);
const MAX_GIT = 8;
let active = 0;
const waiting: Array<() => void> = [];

/** Runs at most {@link MAX_GIT} git processes at once, as Docusaurus's own git queue does. */
async function limited<T>(task: () => Promise<T>): Promise<T> {
  while (active >= MAX_GIT) await new Promise<void>((resolve) => waiting.push(resolve));
  active += 1;
  try {
    return await task();
  } finally {
    active -= 1;
    waiting.shift()?.();
  }
}

/** The one commit `git log` picks for the file with these extra arguments; null when git has none (untracked). */
async function commit(filePath: string, args: readonly string[]): Promise<VcsChangeInfo | null> {
  return limited(async () => {
    try {
      const { stdout } = await run(
        'git',
        ['-c', 'log.showSignature=false', 'log', '--max-count=1', '--format=RESULT:%ct,%an', ...args, '--', path.basename(filePath)],
        { cwd: path.dirname(filePath) }
      );
      const match = /(?:^|\n)RESULT:(\d+),(.+)/.exec(stdout.trim());
      return match ? { timestamp: Number(match[1]) * 1000, author: match[2] } : null;
    } catch {
      return null;
    }
  });
}

const development = (): boolean => process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

/**
 * Docusaurus's own git dates (the `git-ad-hoc` strategy its default uses for builds), except that a commit marked
 * {@link NO_WORDS_MARKER} is not a page update. A file whose every commit is marked keeps its newest commit date. The
 * dev server shows no dates, as it never reads git.
 */
export const wordsVcs: VcsConfig = {
  initialize: () => undefined,
  getFileCreationInfo: async (filePath) => (development() ? null : commit(filePath, ['--follow', '--diff-filter=A'])),
  getFileLastUpdateInfo: async (filePath) => {
    if (development()) return null;
    return (await commit(filePath, ['--fixed-strings', '--invert-grep', `--grep=${NO_WORDS_MARKER}`])) ?? commit(filePath, []);
  },
};
