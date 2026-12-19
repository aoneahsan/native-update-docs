import { usePluginData } from '@docusaurus/useGlobalData';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type { EcosystemCard, EcosystemGlobalData, EcosystemMessage } from '@site/plugins/ecosystem-pages';
import { platformHref } from '@site/src/data/platforms';

type Values = Readonly<Record<string, string | number>>;

/**
 * Puts values into a message's `{name}` placeholders, the website catalogue's form.
 *
 * @param message - the message
 * @param values - a value per placeholder
 * @returns the message, filled; an unknown placeholder stays as written
 */
export function fill(message: string, values: Values = {}): string {
  return message.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/**
 * A page's address on the website, in the form the website writes it: no prefix for English, no trailing slash.
 *
 * @param pathname - the path from the site root, with a leading slash
 * @param locale - the reader's locale
 * @returns the absolute address
 */
export function websiteUrl(pathname: string, locale: string): string {
  return `${platformHref('web')}${locale === 'en' ? '' : `/${locale}`}${pathname}`;
}

/** The roster's one person's site: a website about its owner, never an application. */
const PORTFOLIO_ID = 'aoneahsan-portfolio';

/**
 * A roster entry as the schema type it is.
 *
 * @param id - the product's id
 * @param personId - the owner's `@id`
 * @returns the type and, for the owner's own site, whom it is about
 */
export function productType(id: string, personId: string): Record<string, unknown> {
  return id === PORTFOLIO_ID ? { '@type': 'WebSite', about: { '@id': personId } } : { '@type': 'SoftwareApplication' };
}

/** The roster and the website's words in the reader's language, with the helpers every ecosystem surface uses. */
export interface Ecosystem {
  readonly products: readonly EcosystemCard[];
  readonly locale: string;
  readonly year: number;
  readonly vendored: string;
  /** "(opens in a new tab)", for a link that does. */
  readonly newTab: string;
  /** A word from the website's `ecosystem` namespace, filled. */
  eco(key: string, values?: Values): string;
  /** A word from the website's `site` namespace (`aboutDev.*`, `sitemap.*`), filled. */
  site(key: string, values?: Values): string;
  /** A word from the website's `shell` namespace (`footer.credit`, `nav.home`). */
  shell(key: string): string;
  /** "22 products", in the plural form the reader's language takes for that number. */
  count(total: number): string;
  /** A day the pages print, as the build formatted it for this locale. */
  day(iso: string): string;
}

/**
 * Reads the roster and the words the `ecosystem-pages` plugin gave every page.
 *
 * @returns the ecosystem words and helpers for the current locale
 * @throws naming the key, when a word the code asks for is not in the catalogue
 */
export function useEcosystem(): Ecosystem {
  const data = usePluginData('ecosystem-pages') as EcosystemGlobalData;
  const {
    i18n: { currentLocale },
  } = useDocusaurusContext();
  const message = (table: Readonly<Record<string, EcosystemMessage>>, key: string): EcosystemMessage => {
    const found = table[key];
    if (found === undefined) throw new Error(`ecosystem: no word "${key}" in the copied catalogue`);
    return found;
  };
  const text = (value: EcosystemMessage): string => (typeof value === 'string' ? value : value.other);
  return {
    products: data.products,
    locale: currentLocale,
    year: data.year,
    vendored: data.vendored,
    newTab: data.words.common['link.newTab'],
    eco: (key, values) => fill(text(message(data.words.ecosystem, key)), values),
    site: (key, values) => fill(text(message(data.words.site, key)), values),
    shell: (key) => text(message(data.words.shell, key)),
    count: (total) => {
      const forms = message(data.words.ecosystem, 'count');
      const form = typeof forms === 'string' ? forms : (forms[new Intl.PluralRules(currentLocale).select(total)] ?? forms.other);
      return fill(form, { count: total });
    },
    day: (iso) => data.days[iso] ?? iso,
  };
}
