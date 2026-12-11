import type { ReactNode } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Translate, {translate} from '@docusaurus/Translate';

import { platformCopy } from '@site/src/components/platformCopy';
import { OTHER_PLATFORMS } from '@site/src/data/platforms';
import styles from './index.module.css';

type Feature = {
  title: string;
  body: string;
};

const FEATURES: Feature[] = [
  {
    title: translate({id: 'home.feature.ota.title', message: 'Live OTA bundle updates'}),
    body: translate({id: 'home.feature.ota.body', message: 'Deliver eligible JavaScript and asset changes to installed Capacitor apps through signed bundles. Channels, rollback and integrity checks are included.'}),
  },
  {
    title: translate({id: 'home.feature.store.title', message: 'In-app store updates'}),
    body: translate({id: 'home.feature.store.body', message: 'Check for a newer store version on Android and iOS. Android can request a Play immediate or flexible update; iOS opens the App Store.'}),
  },
  {
    title: translate({id: 'home.feature.review.title', message: 'In-app review prompts'}),
    body: translate({id: 'home.feature.review.body', message: 'Request the native review sheet after a completed task. The plugin applies a local cooldown; the store decides whether to show the prompt.'}),
  },
  {
    title: translate({id: 'home.feature.background.title', message: 'Background update checks'}),
    body: translate({id: 'home.feature.background.body', message: 'WorkManager on Android and Background App Refresh on iOS can check availability at system-chosen times. Download and installation stay in the foreground flow.'}),
  },
  {
    title: translate({id: 'home.feature.signing.title', message: 'Bundle integrity & signing'}),
    body: translate({id: 'home.feature.signing.body', message: 'SHA-256 / SHA-512 checksums and RSA-SHA256 signatures. Public-key verification on device. Optional certificate pinning. Signing CLI included.'}),
  },
  {
    title: translate({id: 'home.feature.hosted.title', message: 'Hosted service or your own server'}),
    body: translate({id: 'home.feature.hosted.body', message: 'Use the hosted Native Update service, with its dashboard, rollouts and analytics, or point the plugin at your own server that implements the documented HTTP contract.'}),
  },
];

function HomepageHeader(): ReactNode {
  const copy = platformCopy();
  return (
    <header className={clsx('hero', styles.heroBanner)}>
      <div className="container">
        <h1 className={styles.heroTitle}>{translate({id: 'home.brand', message: 'Native Update Docs'})}</h1>
        <p className={styles.heroTagline}>{translate({id: 'home.tagline', message: 'OTA updates, in-app store updates and review prompts for Capacitor, React Native, Flutter and Android apps.'})}</p>
        <div className={styles.buttons}>
          <Link
            className="button button--primary button--lg"
            to="/getting-started/quick-start"
          >
            <Translate id="home.quickStart">Quick Start — 5 min</Translate>
          </Link>
          <Link
            className="button button--secondary button--lg"
            to="/getting-started/installation"
          >
            <Translate id="home.installation">Installation</Translate>
          </Link>
          <Link
            className="button button--outline button--lg"
            href="https://www.npmjs.com/package/native-update"
          >
            <Translate id="home.npm">View on npm</Translate>
          </Link>
        </div>
        <p className={styles.also}>
          <code>npm install native-update</code>
          {OTHER_PLATFORMS.filter((platform) => !platform.primary).map((platform) => (
            <Link key={platform.id} href={platform.href}>{copy[platform.id].name}</Link>
          ))}
          <Link to="/apps"><Translate id="home.allApps">All places →</Translate></Link>
        </p>
      </div>
    </header>
  );
}

function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.featuresWrap}>
      <div className="container">
        <div className="row">
          {FEATURES.map((f) => (
            <div key={f.title} className="col col--4" style={{ marginBottom: '1.5rem' }}>
              <div className={styles.featureCard}>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureBody}>{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AuthorStrip(): ReactNode {
  return (
    <section className={styles.authorStrip}>
      <div className="container">
        <p>
          <Translate id="home.builtBy">Built and maintained by the Native Update team —</Translate>{' '}
          <Link to="/about"><Translate id="home.about">About Native Update</Translate></Link> ·{' '}
          <Link href="https://nativeupdate.aoneahsan.com/contact"><Translate id="home.contact">Contact</Translate></Link> ·{' '}
          <Link href="https://www.npmjs.com/package/native-update">npm</Link>
        </p>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title={translate({id: 'home.meta.title', message: 'Native Update Docs — OTA + In-App Updates for Capacitor, React Native, Flutter and Android'})}
      description={translate({id: 'home.meta.description', message: 'Documentation for Native Update: OTA updates, in-app store update prompts and review prompts for Capacitor apps, and for React Native, Flutter and native Android apps on Android.'})}
    >
      <HomepageHeader />
      <main>
        <HomepageFeatures />
        <AuthorStrip />
      </main>
    </Layout>
  );
}
