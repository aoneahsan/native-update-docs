import type { ReactNode } from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import type { EcosystemDetailData } from '@site/plugins/ecosystem-pages';
import ownerProfile from '@site/src/data/owner-profile.json';
import { EcoLogo, OwnLink, PlaceChips, VisitLink } from './parts';
import { productType, useEcosystem, websiteUrl } from './useEcosystem';
import styles from './styles.module.css';

const PERSON_ID = `${ownerProfile.person.url}/#person`;
const ZAIONS_ID = `${ownerProfile.organization.url}/#organization`;

/**
 * `/ecosystem/<id>`: one Zaions product, told from where a Native Update reader sits. The words are the website's
 * page about the product, so this page names that page as its canonical, in the same language; Helmet keeps the
 * innermost canonical and `og:url`, so the prerender and the browser agree. The plugin keeps it out of the sitemap.
 */
export default function EcosystemDetailPage({ detail }: { readonly detail: EcosystemDetailData }): ReactNode {
  const { product, page } = detail;
  const { eco, shell, locale, day, vendored } = useEcosystem();
  const canonical = websiteUrl(`/ecosystem/${product.id}`, locale);
  const homeUrl = useBaseUrl('/', { absolute: true });
  const listUrl = useBaseUrl('/ecosystem/', { absolute: true });
  const logoUrl = useBaseUrl(`/img/ecosystem/${product.id}.svg`, { absolute: true });
  const facts = product.facts.filter((fact) => page.facts.includes(fact.id));
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...productType(product.id, PERSON_ID),
        '@id': `${canonical}#software`,
        name: product.name,
        description: page.intro,
        url: product.url,
        image: logoUrl,
        sameAs: product.places.map((place) => place.href).filter((href) => href !== product.url),
        creator: { '@id': PERSON_ID },
        publisher: { '@id': ZAIONS_ID },
        inLanguage: locale,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: shell('nav.home'), item: homeUrl },
          { '@type': 'ListItem', position: 2, name: eco('list.crumb'), item: listUrl },
          { '@type': 'ListItem', position: 3, name: product.name },
        ],
      },
    ],
  };
  return (
    <Layout title={page.title} description={page.intro}>
      <Head>
        <link rel="canonical" href={canonical} />
        <meta property="og:url" content={canonical} />
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
      </Head>
      <main className={clsx('container margin-vert--lg', styles.page)}>
        <nav aria-label={eco('detail.crumbs')}>
          <ol className={styles.crumbs}>
            <li>
              <Link to="/">{shell('nav.home')}</Link>
            </li>
            <li>
              <Link to="/ecosystem">{eco('list.crumb')}</Link>
            </li>
            <li aria-current="page">{product.name}</li>
          </ol>
        </nav>
        <header className={styles.detailHead}>
          <div className={styles.identity}>
            <EcoLogo product={product} eager />
            <span className={styles.category}>{eco(`category.${product.category}`)}</span>
          </div>
          <Heading as="h1" className={styles.detailTitle}>
            {page.title}
          </Heading>
          <p className={styles.lede}>{page.intro}</p>
          <div className={styles.actions}>
            <VisitLink product={product} className="button button--primary" />
            {product.docs ? (
              <OwnLink href={product.docs} className="button button--outline button--primary">
                {eco('detail.docs')}
              </OwnLink>
            ) : null}
          </div>
        </header>
        <div className={styles.detailBody}>
          <div className={styles.sections}>
            {page.sections.map((section) => (
              <section key={section.heading}>
                <Heading as="h2">{section.heading}</Heading>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
          <aside className={styles.aside}>
            <h2 className={styles.asideTitle}>{eco('detail.where')}</h2>
            <PlaceChips product={product} />
            <h2 className={styles.asideTitle}>{eco('detail.sources')}</h2>
            <ul className={styles.facts} lang="en" dir="ltr">
              {facts.map((fact) => (
                <li key={fact.id}>{fact.text}</li>
              ))}
            </ul>
            <p className={styles.source}>{eco('detail.source', { date: day(vendored) })}</p>
          </aside>
        </div>
        <section className={styles.closing}>
          <p>{eco('detail.closing')}</p>
          <Link to="/ecosystem" className="button button--outline button--primary">
            {eco('seeAll')}
          </Link>
        </section>
      </main>
    </Layout>
  );
}
