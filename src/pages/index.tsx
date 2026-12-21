import type { ReactNode } from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Translate, {translate} from '@docusaurus/Translate';

import { platformCopy } from '@site/src/components/platformCopy';
import comparison from '@site/src/data/competitors.json';
import { OTHER_PLATFORMS } from '@site/src/data/platforms';
import pluginVersion from '@site/plugin-version.json';
import { ChoiceSections, HelpSections, SetupSections } from '@site/src/components/HomeGuide';
import styles from './index.module.css';

const SITE = 'https://nativeupdate.aoneahsan.com';
/** The day this page's words last changed. Change it with the words, never alone. */
const UPDATED = '2026-12-22';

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
        <p className={styles.heroTagline}>{translate({id: 'home.tagline', message: 'Signed live updates for Capacitor, React Native, Flutter and native Android apps.'})}</p>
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

/** What the product does and what each stack can update, with the links a first-time reader wants. */
function Introduction(): ReactNode {
  return (
    <section className={styles.section}>
      <div className={clsx('container', styles.prose)}>
        <Heading as="h2" id="what-native-update-does">{translate({id: 'home.intro.title', message: 'What Native Update does'})}</Heading>
        <p>{translate({id: 'home.intro.what', message: 'Native Update changes an app that is already on people’s phones. You publish a signed release. The app downloads it, checks the signature with a key you built in, and runs it the next time it opens. No store review sits in between, as long as the change is one the store rules let you deliver this way.'})}</p>
        <p>{translate({id: 'home.intro.stacks', message: 'What can travel depends on your stack. A Capacitor app replaces its whole web bundle, and a React Native app its JavaScript. Flutter and native Android or iOS apps replace the files they read, such as images, configuration and text. New native code always ships through the store, and each guide here says where that line is.'})}</p>
        <p>{translate({id: 'home.intro.service', message: 'The same package can ask for a store update or a review, and look for a release while the app is closed. Run it against our hosted service, with its dashboard, channels and rollouts, or against your own server that follows the documented API.'})}</p>
        <p>
          <Translate
            id="home.intro.links"
            values={{
              home: <Link href={SITE}><Translate id="home.intro.links.home">product site</Translate></Link>,
              plans: <Link href={`${SITE}/pricing`}><Translate id="home.intro.links.plans">plans page</Translate></Link>,
              apps: <Link href={`${SITE}/apps`}><Translate id="home.intro.links.apps">download page</Translate></Link>,
            }}
          >
            {'The {home} shows the dashboard at work, the {plans} lists limits and prices, and the {apps} has every SDK in one place. These docs cover version 5.'}
          </Translate>
        </p>
      </div>
    </section>
  );
}

type Entry = { to: string; title: string; body: string };

function startSteps(): Entry[] {
  return [
    { to: '/getting-started/installation', title: translate({id: 'home.start.install.title', message: 'Install the package'}), body: translate({id: 'home.start.install.body', message: 'Add it to a Capacitor app, sync the native projects and call initialize() once at start.'}) },
    { to: '/reference/cli/keys-generate', title: translate({id: 'home.start.keys.title', message: 'Make a signing key'}), body: translate({id: 'home.start.keys.body', message: 'One command writes the pair. The public key goes in the app; the private one stays with you.'}) },
    { to: '/tutorials/first-ota-update', title: translate({id: 'home.start.first.title', message: 'Send your first update'}), body: translate({id: 'home.start.first.body', message: 'Change a line of text, build, sign, upload, and watch it arrive on a phone.'}) },
    { to: '/how-to/roll-back-bundle', title: translate({id: 'home.start.rollback.title', message: 'Practise a rollback'}), body: translate({id: 'home.start.rollback.body', message: 'Take that release back once while nothing is at stake, so you know the steps.'}) },
    { to: '/how-to/ci-cd-github-actions', title: translate({id: 'home.start.ci.title', message: 'Move it into CI'}), body: translate({id: 'home.start.ci.body', message: 'Let your build sign and publish each release, with the keys kept as secrets.'}) },
  ];
}

function guides(): Entry[] {
  return [
    { to: '/frameworks/react-native', title: 'React Native', body: translate({id: 'home.guide.reactNative', message: 'Load a signed JavaScript bundle before React starts, on Android and iOS.'}) },
    { to: '/frameworks/flutter', title: 'Flutter', body: translate({id: 'home.guide.flutter', message: 'Update the files your app reads, and when Dart code can travel too.'}) },
    { to: '/frameworks/native-android', title: translate({id: 'home.guide.android.title', message: 'Native Android'}), body: translate({id: 'home.guide.android', message: 'The Kotlin library for apps without a cross-platform framework.'}) },
    { to: '/frameworks/native-ios', title: translate({id: 'home.guide.ios.title', message: 'Native iOS'}), body: translate({id: 'home.guide.ios', message: 'The Swift package for UIKit and SwiftUI apps.'}) },
    { to: '/reference', title: translate({id: 'home.guide.reference.title', message: 'SDK and CLI reference'}), body: translate({id: 'home.guide.reference', message: 'Every method, type, event, setting and command, on one list.'}) },
    { to: '/how-to/manage-channels', title: translate({id: 'home.guide.channels.title', message: 'Channels'}), body: translate({id: 'home.guide.channels', message: 'Give testers a release before everyone else gets it.'}) },
    { to: '/how-to/rotate-signing-keys', title: translate({id: 'home.guide.rotate.title', message: 'Change a signing key'}), body: translate({id: 'home.guide.rotate', message: 'Replace a key without locking out the apps already installed.'}) },
    { to: '/how-to/migrate-from-codepush', title: translate({id: 'home.guide.codepush.title', message: 'Leaving CodePush'}), body: translate({id: 'home.guide.codepush', message: 'Which call replaces which, and what changes when you switch.'}) },
    { to: '/backend/node-express-minimal', title: translate({id: 'home.guide.server.title', message: 'Your own server'}), body: translate({id: 'home.guide.server', message: 'A small Express server that answers the calls the package makes.'}) },
    { to: '/how-to/troubleshooting', title: translate({id: 'home.guide.trouble.title', message: 'Troubleshooting'}), body: translate({id: 'home.guide.trouble', message: 'An update that never arrives, a signature that fails, and what to look at.'}) },
  ];
}

function StartAndGuides(): ReactNode {
  return (
    <section className={styles.section}>
      <div className="container">
        <Heading as="h2" id="start-here">{translate({id: 'home.start.title', message: 'Start here'})}</Heading>
        <ol className={styles.steps}>
          {startSteps().map((step) => (
            <li key={step.to}>
              <Link to={step.to}>{step.title}</Link>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
        <Heading as="h2" id="popular-guides" className={styles.gap}>{translate({id: 'home.guides.title', message: 'Popular guides'})}</Heading>
        <ul className={styles.guides}>
          {guides().map((guide) => (
            <li key={guide.to}>
              <Link to={guide.to}>{guide.title}</Link>
              <p>{guide.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The questions, as the page shows them and as the FAQPage schema states them: one list for both. */
function questions(locale: string): { q: string; a: string }[] {
  const free = comparison.ours.plans.find((plan) => plan.key === 'free');
  const count = (value: number | null | undefined): string => new Intl.NumberFormat(locale).format(value ?? 0);
  return [
    { q: translate({id: 'home.faq.store.q', message: 'Do I still need store releases?'}), a: translate({id: 'home.faq.store.a', message: 'Yes, for native code: a new plugin, a new permission, or a change in Kotlin or Swift. Web bundles, JavaScript bundles and the files an app reads can go out without one.'}) },
    { q: translate({id: 'home.faq.broken.q', message: 'What if an update breaks my app?'}), a: translate({id: 'home.faq.broken.a', message: 'Your app calls notifyAppReady() once it has started. A bundle that never makes that call is dropped after two cold starts, and the app goes back to the last one that worked.'}) },
    { q: translate({id: 'home.faq.ios.q', message: 'Does it work on iOS?'}), a: translate({id: 'home.faq.ios.a', message: 'Yes. Capacitor and React Native apps update their bundle on iOS, and Flutter and native iOS apps update the files they read. Dart code updates are for Android apps shipped outside Google Play only. Flutter on iOS comes with 1.4.0, which isn\'t on pub.dev yet.'}) },
    { q: translate({id: 'home.faq.server.q', message: 'Can I run the server myself?'}), a: translate({id: 'home.faq.server.a', message: 'Yes. The package talks to any server that follows the API contract in these docs. The dashboard and rollouts belong to the hosted service.'}) },
    { q: translate({id: 'home.faq.cost.q', message: 'What does it cost to try?'}), a: translate({id: 'home.faq.cost.a', message: 'Nothing. The Free plan covers {apps} apps and {mau} monthly active users. Paid plans raise those limits, and Team adds seats.'}, {apps: count(free?.limits.apps), mau: count(free?.limits.mau)}) },
  ];
}

function Questions(): ReactNode {
  const { i18n: { currentLocale } } = useDocusaurusContext();
  const faq = questions(currentLocale);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: currentLocale,
    mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const day = new Intl.DateTimeFormat(currentLocale === 'ar' ? 'ar-u-nu-latn' : currentLocale === 'ur' ? 'ur-PK-u-nu-latn' : currentLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${UPDATED}T00:00:00Z`));
  return (
    <section className={styles.section}>
      <Head>
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
      </Head>
      <div className={clsx('container', styles.prose)}>
        <Heading as="h2" id="questions-people-ask">{translate({id: 'home.faq.title', message: 'Questions people ask first'})}</Heading>
        {faq.map(({ q, a }, index) => (
          <div key={q}>
            <Heading as="h3" id={`question-${index + 1}`}>{q}</Heading>
            <p>{a}</p>
          </div>
        ))}
        <p className={styles.updated}>
          <time dateTime={UPDATED}>{translate({id: 'home.updated', message: 'Page last updated {date}'}, {date: day})}</time>
        </p>
      </div>
    </section>
  );
}

function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.featuresWrap}>
      <div className="container">
        <Heading as="h2" id="what-these-docs-cover">{translate({id: 'home.features.title', message: 'What these docs cover'})}</Heading>
        <div className="row">
          {FEATURES.map((f, index) => (
            <div key={f.title} className="col col--4" style={{ marginBottom: '1.5rem' }}>
              <div className={styles.featureCard}>
                <h3 id={`covers-${index + 1}`} className={styles.featureTitle}>{f.title}</h3>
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

/** The Free plan's limits as this locale writes numbers, for the hosted-or-own-server section. */
function FreeLimits(): ReactNode {
  const { i18n: { currentLocale } } = useDocusaurusContext();
  const free = comparison.ours.plans.find((plan) => plan.key === 'free');
  const count = (value: number | null | undefined): string => new Intl.NumberFormat(currentLocale).format(value ?? 0);
  return <ChoiceSections freeApps={count(free?.limits.apps)} freeMau={count(free?.limits.mau)} version={pluginVersion.version} />;
}

export default function Home(): ReactNode {
  return (
    <Layout
      title={translate({id: 'home.meta.title', message: 'Capacitor, React Native and Flutter updates'})}
      description={translate({id: 'home.meta.description', message: 'Install Native Update, sign a release, send it to phones and roll it back. Guides for Capacitor, React Native, Flutter and Android, plus SDK and CLI reference.'})}
    >
      <HomepageHeader />
      <main>
        <Introduction />
        <StartAndGuides />
        <SetupSections />
        <FreeLimits />
        <HomepageFeatures />
        <HelpSections />
        <Questions />
        <AuthorStrip />
      </main>
    </Layout>
  );
}
