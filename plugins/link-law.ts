import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ownerProfile from '../src/data/owner-profile.json';

/**
 * The link law (rules/seo-aeo-ranking.md, SA-P23): a link to our own products, docs sites, store listings or the
 * owner's profiles is followed; every other absolute link carries `nofollow`. The owned list is vendored from
 * projects-finalization-record into `src/data/owner-profile.json`; refresh it there, never here.
 */
const OWNED_LINKS: readonly string[] = ownerProfile.ownedLinks;

/** The `rel` every third-party link carries. */
export const THIRD_PARTY_REL = 'nofollow noopener noreferrer';

/**
 * Whether a link points at something we own. A pattern is a host (`aoneahsan.com`), a host family (`*.zaions.com`),
 * a host with a path or query prefix that ends at a `/` or `?` boundary (`github.com/aoneahsan`), or a raw prefix
 * ending in `*` (`play.google.com/store/apps/details?id=com.aoneahsan.*`).
 *
 * @param href - the link's address; anything that is not an absolute http(s) URL counts as ours (it stays on the site)
 * @returns true when the link is followed under the link law
 */
export function isOwnedUrl(href: string): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return true;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  const target = `${url.host}${url.pathname.replace(/\/$/, '')}${url.search}`;
  return OWNED_LINKS.some((pattern) => {
    if (pattern.startsWith('*.')) return url.host.endsWith(pattern.slice(1));
    if (pattern.endsWith('*')) return target.startsWith(pattern.slice(0, -1));
    if (!/[/?]/.test(pattern)) return url.host === pattern;
    return target === pattern || target.startsWith(`${pattern}/`) || target.startsWith(`${pattern}?`);
  });
}

interface MdxAttribute {
  readonly type: string;
  readonly name?: string;
  readonly value?: unknown;
}

interface TreeNode {
  type: string;
  tagName?: string;
  name?: string;
  properties?: Record<string, unknown>;
  attributes?: MdxAttribute[];
  children?: TreeNode[];
}

/** Whether a link target is a third-party absolute URL. */
const isThirdParty = (href: unknown): boolean => typeof href === 'string' && /^https?:\/\//i.test(href) && !isOwnedUrl(href);

/**
 * Rehype plugin for docs, blog and MDX pages: every third-party link, written in Markdown or as a JSX `<a>`, gets
 * {@link THIRD_PARTY_REL}. Docusaurus's `Link` lets a `rel` given here replace its own `noopener noreferrer`.
 *
 * @returns the tree transformer
 */
export function rehypeLinkLaw(): (tree: TreeNode) => void {
  const visit = (node: TreeNode): void => {
    if (node.type === 'element' && node.tagName === 'a' && isThirdParty(node.properties?.href)) {
      node.properties = { ...node.properties, rel: THIRD_PARTY_REL.split(' ') };
    } else if ((node.type === 'mdxJsxTextElement' || node.type === 'mdxJsxFlowElement') && node.name === 'a') {
      const attributes = node.attributes ?? [];
      const href = attributes.find((attribute) => attribute.type === 'mdxJsxAttribute' && attribute.name === 'href')?.value;
      if (isThirdParty(href)) {
        node.attributes = [
          ...attributes.filter((attribute) => attribute.name !== 'rel'),
          { type: 'mdxJsxAttribute', name: 'rel', value: THIRD_PARTY_REL },
        ];
      }
    }
    node.children?.forEach(visit);
  };
  return visit;
}

/**
 * Fails the build when a rendered page breaks the link law: a third-party anchor without `nofollow`, or one of our own
 * links marked `nofollow`, `ugc` or `sponsored`. Script contents are skipped: they are not links.
 *
 * @param outDir - this locale's build output
 * @param skipDirs - top-level folders of `outDir` that belong to other locales
 * @throws listing up to 30 offending anchors with their pages
 */
export function assertLinkLaw(outDir: string, skipDirs: readonly string[]): void {
  const problems = new Set<string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (dir !== outDir || !skipDirs.includes(entry.name)) walk(full);
        continue;
      }
      if (!entry.name.endsWith('.html')) continue;
      const html = readFileSync(full, 'utf8').replace(/<script\b[\s\S]*?<\/script>/gi, '');
      for (const [tag] of html.matchAll(/<a\b[^>]*>/gi)) {
        const href = /\shref="(https?:\/\/[^"]+)"/i.exec(tag)?.[1]?.replace(/&amp;/g, '&');
        if (!href) continue;
        const rel = (/\srel="([^"]*)"/i.exec(tag)?.[1] ?? '').toLowerCase().split(/\s+/);
        const owned = isOwnedUrl(href);
        const unfollowed = rel.some((token) => token === 'nofollow' || token === 'ugc' || token === 'sponsored');
        if (owned === unfollowed) {
          problems.add(`${path.relative(outDir, full)}: ${owned ? 'our link marked nofollow' : 'third-party link followed'}: ${href}`);
        }
      }
    }
  };
  walk(outDir);
  if (problems.size > 0) {
    throw new Error(`Link law (rules/seo-aeo-ranking.md, SA-P23):\n${[...problems].slice(0, 30).join('\n')}`);
  }
}
