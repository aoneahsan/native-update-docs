import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import { translate } from '@docusaurus/Translate';
import { usePluginData } from '@docusaurus/useGlobalData';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import type { RelatedPagesData } from '@site/plugins/related-pages';
import styles from './styles.module.css';

/** The pages to read next, at the foot of a doc (plugins/related-pages.ts picks them from the sidebar). */
export default function RelatedPages(): ReactNode {
  const { metadata } = useDoc();
  const data = usePluginData('related-pages') as RelatedPagesData;
  const pages = (data.related[metadata.id] ?? []).map((index) => data.pages[index]);
  if (pages.length === 0) return null;
  const title = translate({ id: 'docs.related.title', message: 'Related pages' });
  return (
    <nav className={styles.related} aria-label={title}>
      <p className={styles.title}>{title}</p>
      <ul className={styles.list}>
        {pages.map((page) => (
          <li key={page.permalink}>
            <Link to={page.permalink}>{page.title}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
