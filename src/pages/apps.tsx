import type {ReactNode} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Translate, {translate} from '@docusaurus/Translate';
import pluginVersion from '@site/plugin-version.json';
import ownerProfile from '@site/src/data/owner-profile.json';
import {CURRENT_SURFACE, PLATFORMS, type Platform} from '@site/src/data/platforms';
import styles from './apps.module.css';

const PERSON_ID = `${ownerProfile.person.url}/#person`;
const ZAIONS_ID = `${ownerProfile.organization.url}/#organization`;

/** One released surface as the schema type it is. A new platform id fails the typecheck here until it has one. */
function surfaceSchema(platform: Platform, description: string): Record<string, unknown> {
  const credit = {author: {'@id': PERSON_ID}, publisher: {'@id': ZAIONS_ID}};
  switch (platform.id) {
    case 'npm':
      return {
        '@type': 'SoftwareApplication',
        name: 'native-update',
        url: platform.href,
        description,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Android, iOS, Web',
        softwareVersion: pluginVersion.version,
        offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'},
        ...credit,
      };
    case 'web':
      return {'@type': 'WebApplication', name: 'Native Update', url: `${platform.href}/`, description, applicationCategory: 'DeveloperApplication', ...credit};
    case 'docs':
      return {'@type': 'WebSite', '@id': `${platform.href}/#website`, name: 'Native Update Documentation', url: `${platform.href}/`, description, ...credit};
    default: {
      const unhandled: never = platform.id;
      throw new Error(`apps: no schema type for platform ${String(unhandled)}`);
    }
  }
}

/** `/apps` — "Get {Product}": every released surface, from `src/data/platforms.ts`, with one schema entry each. */
export default function Apps(): ReactNode {
  const title = translate({id: 'apps.title', message: 'Get Native Update'});
  const description = translate({id: 'apps.description', message: 'Every place Native Update is released: the npm package, the dashboard and these docs.'});
  const lead = translate({id: 'apps.lead', message: 'Install the plugin from npm, ship releases from the dashboard, and keep these docs a tab away.'});
  const platformCopy = {
    npm: {
      text: translate({id: 'apps.npm.text', message: 'The Capacitor plugin: signed over-the-air updates, Play in-app updates and in-app review in your app.'}),
      cta: translate({id: 'apps.npm.cta', message: 'View on npm'}),
    },
    web: {
      name: translate({id: 'apps.web.name', message: 'Native Update dashboard'}),
      title: translate({id: 'apps.web.title', message: 'The dashboard'}),
      text: translate({id: 'apps.web.text', message: 'Your apps, channels, bundles and releases, the plans, and your keys.'}),
      cta: translate({id: 'apps.web.cta', message: 'Open the dashboard'}),
    },
    docs: {
      name: translate({id: 'apps.docs.name', message: 'Documentation'}),
      title: translate({id: 'apps.docs.title', message: 'These docs'}),
      text: translate({id: 'apps.docs.text', message: 'A quick start, the SDK reference, and the CLI.'}),
    },
  } as const;
  const pageUrl = useBaseUrl('/apps/', {absolute: true});
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: pageUrl,
    name: title,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: PLATFORMS.map((platform, index) => {
        const copy = platformCopy[platform.id];
        return {
          '@type': 'ListItem',
          position: index + 1,
          name: 'name' in copy ? copy.name : platform.name,
          item: surfaceSchema(platform, copy.text),
        };
      }),
    },
  };
  return (
    <Layout title={title} description={description}>
      <Head>
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\u003c')}</script>
      </Head>
      <main className="container margin-vert--xl">
        <Heading as="h1">{title}</Heading>
        <p className={styles.lead}>{lead}</p>
        <div className={styles.grid}>
          {PLATFORMS.map((platform) => {
            const current = platform.id === CURRENT_SURFACE;
            const copy = platformCopy[platform.id];
            return (
              <article key={platform.id} className={styles.card}>
                <span className={styles.kicker}>{'name' in copy ? copy.name : platform.name}</span>
                <Heading as="h2" className={styles.title}>{'title' in copy ? copy.title : platform.title}</Heading>
                <p>{copy.text}</p>
                {current
                  ? <span className={styles.here}><Translate id="apps.current">You're reading it</Translate></span>
                  : <Link className={platform.primary ? 'button button--primary' : 'button button--secondary'} href={platform.href}>{'cta' in copy ? copy.cta : platform.cta}</Link>}
              </article>
            );
          })}
        </div>
      </main>
    </Layout>
  );
}
