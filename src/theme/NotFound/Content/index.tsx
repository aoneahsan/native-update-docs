import type { ReactNode } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Translate from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import type { Props } from '@theme/NotFound/Content';
import styles from './styles.module.css';

/**
 * The not-found page's words (approved for publishing 2026-12-10, OD-039): what probably happened, then the two ways
 * on, search and the docs home. The head of every 404.html is rewritten after the build (plugins/not-found-head.ts).
 */
export default function NotFoundContent({ className }: Props): ReactNode {
  return (
    <main className={clsx('container margin-vert--xl', className)}>
      <div className={clsx('row', styles.row)}>
        <div className="col col--7">
          <Heading as="h1" className="hero__title">
            <Translate id="docs.notFound.title" description="The title of the not-found page">
              We can’t find that page
            </Translate>
          </Heading>
          <p className={styles.text}>
            <Translate id="docs.notFound.body" description="What probably happened, on the not-found page">
              The link may be old, or the page may have moved. Search the docs, or start again from the docs home.
            </Translate>
          </p>
          <div className={styles.actions}>
            <Link className="button button--primary" to="/search">
              <Translate id="docs.notFound.search" description="The not-found page's link to the search page">
                Search the docs
              </Translate>
            </Link>
            <Link className="button button--outline button--primary" to="/">
              <Translate id="docs.notFound.home" description="The not-found page's link to the docs home">
                Go to the docs home
              </Translate>
            </Link>
          </div>
        </div>
        <p className={clsx('col col--4 col--offset-1', styles.code)} aria-hidden="true">
          404
        </p>
      </div>
    </main>
  );
}
