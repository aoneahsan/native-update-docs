import type {ReactNode} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Translate, {translate} from '@docusaurus/Translate';
import pluginVersion from '@site/plugin-version.json';
import ownerProfile from '@site/src/data/owner-profile.json';
import {platformCopy} from '@site/src/components/platformCopy';
import {CURRENT_SURFACE, PLATFORMS, type Platform} from '@site/src/data/platforms';
import styles from './apps.module.css';

const PERSON_ID = `${ownerProfile.person.url}/#person`;
const ZAIONS_ID = `${ownerProfile.organization.url}/#organization`;
const FREE = {'@type': 'Offer', price: '0', priceCurrency: 'USD'} as const;
const APP_IMAGE = 'https://nativeupdate.com/og-image.png';

/**
 * One released surface as the schema type it is. A new platform id fails the typecheck here until it has one. The
 * Flutter and React Native SDKs run on Android and iOS, the Swift SDK on iOS; the framework pages say what each can update on which.
 */
function surfaceSchema(platform: Platform, description: string): Record<string, unknown> {
  const credit = {image: APP_IMAGE, author: {'@id': PERSON_ID}, publisher: {'@id': ZAIONS_ID}};
  const sdk = (name: string, operatingSystem = 'Android, iOS'): Record<string, unknown> => ({
    '@type': 'SoftwareApplication',
    name,
    url: platform.href,
    description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem,
    offers: FREE,
    ...credit,
  });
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
        offers: FREE,
        ...credit,
      };
    case 'flutter':
      return sdk('native_update');
    case 'react-native':
      return sdk('native-update-react-native');
    case 'swift':
      return sdk('NativeUpdateSDK', 'iOS');
    case 'client':
      return sdk('native-update-client', 'Windows, macOS, Linux, Chrome, Edge, Firefox');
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
  const description = translate({id: 'apps.description', message: 'Where to get Native Update: the Capacitor plugin and React Native SDK on npm, Flutter on pub.dev, Swift on GitHub, plus the dashboard and these docs.'});
  const lead = translate({id: 'apps.lead', message: 'Add the SDK for your stack with the package manager you already use, send releases from the dashboard, and read these docs for both.'});
  const copy = platformCopy();
  const pageUrl = useBaseUrl('/apps/', {absolute: true});
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: pageUrl,
    name: title,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: PLATFORMS.map((platform, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: copy[platform.id].name,
        item: surfaceSchema(platform, copy[platform.id].text),
      })),
    },
  };
  return (
    <Layout title={title} description={description}>
      <Head>
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
      </Head>
      <main className="container margin-vert--xl">
        <Heading as="h1">{title}</Heading>
        <p className={styles.lead}>{lead}</p>
        <div className={styles.grid}>
          {PLATFORMS.map((platform) => {
            const current = platform.id === CURRENT_SURFACE;
            const words = copy[platform.id];
            return (
              <article key={platform.id} className={styles.card}>
                <span className={styles.kicker}>{words.name}</span>
                <Heading as="h2" className={styles.title}>
                  {words.title ?? <code className={styles.install}>{platform.title}</code>}
                </Heading>
                <p>{words.text}</p>
                {current
                  ? <span className={styles.here}><Translate id="apps.current">You’re reading it</Translate></span>
                  : <Link className={platform.primary ? 'button button--primary' : 'button button--outline button--primary'} href={platform.href}>{words.cta ?? platform.cta}</Link>}
              </article>
            );
          })}
        </div>
      </main>
    </Layout>
  );
}
