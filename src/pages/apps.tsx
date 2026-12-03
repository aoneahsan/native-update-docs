import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Translate, {translate} from '@docusaurus/Translate';
import {CURRENT_SURFACE, PLATFORMS} from '@site/src/data/platforms';
import styles from './apps.module.css';

/** `/apps` — "Get {Product}": every released surface, from `src/data/platforms.ts`. */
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
  return (
    <Layout title={title} description={description}>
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
