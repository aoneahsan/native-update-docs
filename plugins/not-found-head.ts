/**
 * The head of every `404.html` this site builds (the root one and one per locale).
 *
 * GitHub Pages answers every unknown address with the root `404.html` and a 404 status, and serves each locale's copy
 * at `/<locale>/404.html` with a 200. The theme gives that page the head of an ordinary page: a canonical and an
 * `og:url` naming `/404.html/`, an address that does not exist, eleven hreflang alternates pointing at it, and the
 * site-wide `index, follow` robots meta (search audit SA-NATIVEUPDATE-007, pattern SA-P11). Those three tags go, and
 * the robots meta says `noindex, follow`. The check after the strip looks for the words, not the exact tags removed,
 * so a theme upgrade that writes them differently fails the build instead of shipping them.
 */

const STRIPPED: readonly RegExp[] = [
  /<link\b[^>]*\brel="canonical"[^>]*>/g,
  /<meta\b[^>]*\bproperty="og:url"[^>]*>/g,
  /<link\b[^>]*\bhreflang="[^"]*"[^>]*>/g,
];

const MUST_NOT_REMAIN: readonly RegExp[] = [/rel=["']?canonical/i, /og:url/i, /hreflang/i];

const ROBOTS = /(<meta\b[^>]*\bname="robots"[^>]*\bcontent=")[^"]*(")/;

/**
 * Rewrites a built not-found page's head.
 *
 * @param html - the page as Docusaurus wrote it
 * @returns the page with no canonical, no `og:url`, no hreflang alternates, and `noindex, follow`
 * @throws when the page has no robots meta to change, or one of the removed tags is still there after the strip
 */
export function notFoundHead(html: string): string {
  if (!ROBOTS.test(html)) throw new Error('not-found-head: 404.html has no robots meta to change.');
  const cleaned = STRIPPED.reduce((out, tag) => out.replace(tag, ''), html.replace(ROBOTS, '$1noindex, follow$2'));
  const left = MUST_NOT_REMAIN.filter((word) => word.test(cleaned)).map(String);
  if (left.length > 0) {
    throw new Error(`not-found-head: 404.html still carries ${left.join(', ')} after the strip; the theme's head changed.`);
  }
  return cleaned;
}
