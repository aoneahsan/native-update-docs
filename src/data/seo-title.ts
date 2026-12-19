/** The longest document title a page may carry; plugins/seo-contract.mts reads it back from the built pages. */
export const MAX_TITLE = 70;

/**
 * A page's title for the browser tab and the search result. The site name ends it when there is room; when there is not,
 * the site name is what gives way, never the page's own words.
 *
 * @param title - the whole title, site name included
 * @param suffix - the delimiter and the site name, as they end the title
 * @returns the title, without the suffix when the whole is longer than {@link MAX_TITLE}
 */
export function fitTitle(title: string, suffix: string): string {
  return [...title].length > MAX_TITLE && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}
