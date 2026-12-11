import type { ReactNode } from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import { OwnLink } from '@site/src/components/Ecosystem/parts';
import { useEcosystem, websiteUrl } from '@site/src/components/Ecosystem/useEcosystem';
import ecoStyles from '@site/src/components/Ecosystem/styles.module.css';
import { JOURNEY } from '@site/src/data/journey';
import ownerProfile from '@site/src/data/owner-profile.json';
import styles from './about-developer.module.css';

const { person, organization } = ownerProfile;
const PERSON_ID = `${person.url}/#person`;

/** The four facts about how Native Update is built, in the website's order. */
const BUILT = ['signed', 'stack', 'ads', 'access'] as const;

/**
 * Ahsan's profile on one host, from the vendored owner profile.
 *
 * @param host - the profile's host, e.g. `github.com`
 * @returns the profile's address
 * @throws when the owner profile has no link on that host, so the page never ships a dead card
 */
function profileOn(host: string): string {
  const found = person.sameAs.find((href) => new URL(href).host === host);
  if (!found) throw new Error(`about-developer: the owner profile has no ${host} link`);
  return found;
}

/** "More from Ahsan and Zaions": this site's `/ecosystem`, then his own sites and profiles. */
const MORE: readonly ({ readonly key: string; readonly to: string } | { readonly key: string; readonly href: string })[] = [
  { key: 'ecosystem', to: '/ecosystem' },
  { key: 'projects', href: person.projectsUrl },
  { key: 'zaions', href: organization.url },
  { key: 'github', href: profileOn('github.com') },
  { key: 'linkedin', href: profileOn('www.linkedin.com') },
];

/**
 * `/about-developer`: who built Native Update, his plan for it, its dated journey and how it is built, in the website's
 * words. It speaks about Ahsan in the third person, as the team.
 */
export default function AboutDeveloper(): ReactNode {
  const { eco, site, shell, day, locale } = useEcosystem();
  const pageUrl = useBaseUrl('/about-developer/', { absolute: true });
  const homeUrl = useBaseUrl('/', { absolute: true });
  // The website's title ends "· Native Update"; this site's layout adds its own name after a bar.
  const title = site('aboutDev.seo.title').replace(/\s*·\s*Native Update\s*$/u, '');
  const description = site('aboutDev.seo.description');
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        url: pageUrl,
        name: title,
        description,
        inLanguage: locale,
        about: { '@id': PERSON_ID },
        mainEntity: { '@id': PERSON_ID },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: shell('nav.home'), item: homeUrl },
          { '@type': 'ListItem', position: 2, name: site('aboutDev.crumb') },
        ],
      },
    ],
  };
  return (
    <Layout title={title} description={description}>
      <Head>
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
      </Head>
      <main className={clsx('container margin-vert--lg', ecoStyles.page, styles.main)}>
        <nav aria-label={eco('detail.crumbs')}>
          <ol className={ecoStyles.crumbs}>
            <li>
              <Link to="/">{shell('nav.home')}</Link>
            </li>
            <li aria-current="page">{site('aboutDev.crumb')}</li>
          </ol>
        </nav>
        <header>
          <p className={styles.eyebrow}>{site('aboutDev.eyebrow')}</p>
          <Heading as="h1">{site('aboutDev.title')}</Heading>
          <p className={ecoStyles.lede}>{site('aboutDev.lede')}</p>
          <div className={ecoStyles.actions}>
            <OwnLink href={person.url} className="button button--primary button--lg">
              {site('aboutDev.portfolio')}
            </OwnLink>
            <OwnLink href={organization.url} className="button button--outline button--primary button--lg">
              {site('aboutDev.zaions')}
            </OwnLink>
          </div>
        </header>
        <section>
          <Heading as="h2">{site('aboutDev.vision.title')}</Heading>
          {(['p1', 'p2', 'p3'] as const).map((part) => (
            <p key={part} className={styles.prose}>
              {site(`aboutDev.vision.${part}`)}
            </p>
          ))}
        </section>
        <section>
          <Heading as="h2">{site('aboutDev.journey.title')}</Heading>
          <ol className={styles.journey}>
            {JOURNEY.map((step) => (
              <li key={step.key}>
                <time dateTime={step.day} className={styles.when}>
                  {day(step.day)}
                </time>
                <p>{site(`aboutDev.journey.${step.key}`)}</p>
              </li>
            ))}
          </ol>
          <p className={styles.note}>{site('aboutDev.journey.note')}</p>
        </section>
        <section>
          <Heading as="h2">{site('aboutDev.built.title')}</Heading>
          <ul className={styles.cards}>
            {BUILT.map((key) => (
              <li key={key} className={styles.card}>
                <h3>{site(`aboutDev.built.${key}.title`)}</h3>
                <p>{site(`aboutDev.built.${key}.body`)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <Heading as="h2">{site('aboutDev.more.title')}</Heading>
          <ul className={styles.cards}>
            {MORE.map((item) => (
              <li key={item.key} className={styles.card}>
                <h3>
                  {'to' in item ? (
                    <Link to={item.to}>{site(`aboutDev.more.${item.key}.title`)}</Link>
                  ) : (
                    <OwnLink href={item.href}>{site(`aboutDev.more.${item.key}.title`)}</OwnLink>
                  )}
                </h3>
                <p>{site(`aboutDev.more.${item.key}.body`)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.contact}>
          <Heading as="h2">{site('aboutDev.contact.title')}</Heading>
          <p>{site('aboutDev.contact.body')}</p>
          <OwnLink href={websiteUrl('/contact', locale)} className="button button--primary">
            {site('aboutDev.contact.cta')}
          </OwnLink>
        </section>
      </main>
    </Layout>
  );
}
