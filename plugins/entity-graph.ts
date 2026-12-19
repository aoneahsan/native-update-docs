// Plugin version single source of truth: the ROOT native-update package.json, mirrored into this committed file by
// `yarn sync:from-plugin`. Never hardcode the version anywhere in this repo.
import pluginVersion from '../plugin-version.json';
import comparison from '../src/data/competitors.json';
import ownerProfile from '../src/data/owner-profile.json';

/**
 * The entities every page states: this site, the product with its real plans, Zaions and its founder. The owner and
 * company values come from src/data/owner-profile.json and the prices from the plan rows `yarn sync:compare` copies;
 * none is typed here. The software, person and company ids are the product site's own, so both hosts name one thing.
 */
const { person, organization } = ownerProfile;
const PERSON_ID = `${person.url}/#person`;
const ORGANIZATION_ID = `${organization.url}/#organization`;
const DOCS_URL = 'https://nativeupdate-docs.aoneahsan.com';
const PRODUCT_URL = 'https://nativeupdate.aoneahsan.com';

/** Each plan with a listed price; Enterprise is priced on request, so it has none to state. */
function offers(): Record<string, unknown>[] {
  return comparison.ours.plans
    .filter((plan) => plan.key !== 'enterprise')
    .map((plan) => ({
      '@type': 'Offer',
      name: plan.name,
      price: ((plan.price_month_cents ?? 0) / 100).toFixed(2),
      priceCurrency: plan.currency,
      url: `${PRODUCT_URL}/pricing`,
      ...(plan.is_per_seat ? { description: `Per seat per month, ${plan.seat_min} seats minimum` } : {}),
    }));
}

/**
 * The JSON-LD graph for the head of every page.
 *
 * @param locales - the languages the site serves
 * @returns the graph, ready to serialise
 */
export function entityGraph(locales: readonly string[]): Record<string, unknown> {
  const credit = { author: { '@id': PERSON_ID }, publisher: { '@id': ORGANIZATION_ID } };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${DOCS_URL}/#website`,
        name: 'Native Update Documentation',
        url: `${DOCS_URL}/`,
        description:
          'Documentation for Native Update: the Capacitor plugin, the React Native, Flutter and native SDKs, and the hosted service for over-the-air updates, in-app store update checks and review prompts.',
        inLanguage: locales,
        about: { '@id': `${PRODUCT_URL}/#software` },
        ...credit,
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${PRODUCT_URL}/#software`,
        name: 'Native Update',
        alternateName: 'native-update',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Android, iOS, Web',
        offers: offers(),
        url: PRODUCT_URL,
        image: `${PRODUCT_URL}/og-image.png`,
        downloadUrl: 'https://www.npmjs.com/package/native-update',
        softwareHelp: `${DOCS_URL}/`,
        sameAs: 'https://www.npmjs.com/package/native-update',
        creator: { '@id': PERSON_ID },
        ...credit,
        description:
          'Over-the-air updates, in-app store update checks and review prompts for Capacitor, React Native, Flutter and native apps.',
        softwareVersion: pluginVersion.version,
        license: `${PRODUCT_URL}/terms`,
      },
      {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name: organization.name,
        alternateName: organization.alternateName,
        url: organization.url,
        logo: organization.logo,
        sameAs: organization.sameAs,
        founder: { '@id': PERSON_ID },
      },
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: person.name,
        alternateName: person.alternateName,
        url: person.url,
        jobTitle: person.jobTitle,
        sameAs: person.sameAs,
        worksFor: { '@id': ORGANIZATION_ID },
      },
    ],
  };
}
