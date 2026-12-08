/** One `<xhtml:link rel="alternate">` of a sitemap entry, in the shape the sitemap library writes. */
export interface SitemapAlternate {
  readonly lang: string;
  readonly url: string;
}

/**
 * Gives every sitemap entry the hreflang alternates its page already carries in `<head>`: the same route under each
 * locale, plus `x-default` for the default locale. Every locale serves every route (the build fails on a missing
 * translation), so the alternates can be derived from the entry's own URL.
 *
 * @param items - the sitemap plugin's entries for one locale's build
 * @param locales - every locale the site builds
 * @param defaultLocale - the locale served at the site root, without a path prefix
 * @returns the same entries, each with `links` (written as `<xhtml:link>` by the sitemap plugin)
 */
export function withAlternates<Item extends { readonly url: string }>(
  items: readonly Item[],
  locales: readonly string[],
  defaultLocale: string
): Array<Item & { readonly links: SitemapAlternate[] }> {
  return items.map((item) => {
    const url = new URL(item.url);
    const current = locales.find(
      (code) => code !== defaultLocale && (url.pathname === `/${code}` || url.pathname.startsWith(`/${code}/`))
    );
    const route = current ? url.pathname.slice(current.length + 1) || '/' : url.pathname;
    const at = (code: string): string => new URL(code === defaultLocale ? route : `/${code}${route}`, url.origin).href;
    return {
      ...item,
      links: [...locales.map((code) => ({ lang: code, url: at(code) })), { lang: 'x-default', url: at(defaultLocale) }],
    };
  });
}
