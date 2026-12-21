/** The longest document title a page may carry in any language; plugins/seo-contract.mts reads it back from the built pages. */
export const MAX_TITLE = 70;
/** The longest English title: what an English search result shows before it cuts (seo-aeo-standard SEO-15). */
export const MAX_ENGLISH_TITLE = 60;

/**
 * A page's title for the browser tab and the search result. The site name ends it when there is room; when there is not,
 * the site name is what gives way, never the page's own words.
 *
 * @param title - the whole title, site name included
 * @param suffix - the delimiter and the site name, as they end the title
 * @param locale - the page's locale: English is held to {@link MAX_ENGLISH_TITLE}, the others to {@link MAX_TITLE}
 * @returns the title, without the suffix when the whole is longer than the locale's limit
 */
export function fitTitle(title: string, suffix: string, locale = 'en'): string {
  const limit = locale === 'en' ? MAX_ENGLISH_TITLE : MAX_TITLE;
  return [...title].length > limit && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}
