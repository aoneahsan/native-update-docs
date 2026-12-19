import type { ReactNode } from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useIsBrowser from '@docusaurus/useIsBrowser';
import { useQueryString } from '@docusaurus/theme-common';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import { DetailsLink, EcoLogo, PlaceChips, VisitLink } from '@site/src/components/Ecosystem/parts';
import { productType, useEcosystem } from '@site/src/components/Ecosystem/useEcosystem';
import ownerProfile from '@site/src/data/owner-profile.json';
import styles from '@site/src/components/Ecosystem/styles.module.css';

const PERSON_ID = `${ownerProfile.person.url}/#person`;
const ZAIONS_ID = `${ownerProfile.organization.url}/#organization`;

const VIEWS = ['grid', 'list', 'table'] as const;
type View = (typeof VIEWS)[number];

function isView(value: string): value is View {
  return (VIEWS as readonly string[]).includes(value);
}

/**
 * `/ecosystem`: every other Zaions product as a grid (the default), a list or a table. The view lives in the address
 * (`?view=list`, replaced, never pushed; the grid leaves the address bare), so a link opens the same view. The prerender
 * draws the grid; the browser switches after hydration, so the two never disagree.
 */
export default function EcosystemList(): ReactNode {
  const { products, eco, shell, count, locale } = useEcosystem();
  const isBrowser = useIsBrowser();
  const [param, setParam] = useQueryString('view');
  const view: View = isBrowser && isView(param) ? param : 'grid';
  const pageUrl = useBaseUrl('/ecosystem/', { absolute: true });
  const homeUrl = useBaseUrl('/', { absolute: true });
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        url: pageUrl,
        name: eco('list.title'),
        description: eco('list.seo.description'),
        inLanguage: locale,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: { ...productType(product.id, PERSON_ID), name: product.name, url: product.url, creator: { '@id': PERSON_ID }, publisher: { '@id': ZAIONS_ID } },
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: shell('nav.home'), item: homeUrl },
          { '@type': 'ListItem', position: 2, name: eco('list.crumb') },
        ],
      },
    ],
  };
  return (
    <Layout title={eco('list.seo.title')} description={eco('list.seo.description')}>
      <Head>
        <script type="application/ld+json">{JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
      </Head>
      <main className={clsx('container margin-vert--lg', styles.page)}>
        <nav aria-label={eco('detail.crumbs')}>
          <ol className={styles.crumbs}>
            <li>
              <Link to="/">{shell('nav.home')}</Link>
            </li>
            <li aria-current="page">{eco('list.crumb')}</li>
          </ol>
        </nav>
        <Heading as="h1">{eco('list.title')}</Heading>
        <p className={styles.lede}>{eco('list.lede')}</p>
        <div className={styles.viewBar}>
          <div className={styles.viewGroup} role="group" aria-label={eco('view.label')}>
            {VIEWS.map((option) => (
              <button
                key={option}
                type="button"
                className={styles.viewButton}
                aria-pressed={view === option}
                onClick={() => setParam(option === 'grid' ? null : option)}
              >
                {eco(`view.${option}`)}
              </button>
            ))}
          </div>
          <p className={styles.count}>{count(products.length)}</p>
        </div>
        {view === 'grid' ? (
          <ul className={styles.grid}>
            {products.map((product, index) => (
              <li key={product.id}>
                <article className={styles.card}>
                  <div className={styles.identity}>
                    <EcoLogo product={product} eager={index < 6} />
                    <div className={styles.identityText}>
                      <h2>{product.name}</h2>
                      <span className={styles.category}>{eco(`category.${product.category}`)}</span>
                    </div>
                  </div>
                  <p>{eco(`card.${product.id}`)}</p>
                  <div className={styles.cardButtons}>
                    <VisitLink product={product} className="button button--primary" />
                    <DetailsLink product={product} className="button button--outline button--primary" />
                  </div>
                </article>
              </li>
            ))}
          </ul>
        ) : null}
        {view === 'list' ? (
          <ul className={styles.rows}>
            {products.map((product) => (
              <li key={product.id} className={styles.row}>
                <div className={styles.identity}>
                  <EcoLogo product={product} />
                  <div className={styles.identityText}>
                    <h2>{product.name}</h2>
                    <span className={styles.category}>{eco(`category.${product.category}`)}</span>
                  </div>
                </div>
                <p>{eco(`card.${product.id}`)}</p>
                <div className={styles.cardButtons}>
                  <VisitLink product={product} className="button button--primary" />
                  <DetailsLink product={product} className="button button--outline button--primary" />
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {view === 'table' ? (
          <div className={styles.tableWrap} role="region" aria-label={eco('table.region')} tabIndex={0}>
            <table className={styles.table}>
              <caption className="sr-only">{eco('table.caption')}</caption>
              <thead>
                <tr>
                  <th scope="col">{eco('table.product')}</th>
                  <th scope="col">{eco('table.what')}</th>
                  <th scope="col">{eco('table.where')}</th>
                  <th scope="col">{eco('table.links')}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <th scope="row">
                      <span className={styles.tableName}>
                        <EcoLogo product={product} />
                        {product.name}
                      </span>
                    </th>
                    <td>{eco(`card.${product.id}`)}</td>
                    <td>
                      <PlaceChips product={product} />
                    </td>
                    <td>
                      <div className={styles.tableLinks}>
                        <VisitLink product={product} className="button button--primary" />
                        <DetailsLink product={product} className="button button--outline button--primary" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </main>
    </Layout>
  );
}
