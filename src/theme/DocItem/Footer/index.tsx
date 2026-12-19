import type { ReactNode } from 'react';
import Footer from '@theme-original/DocItem/Footer';
import RelatedPages from '@site/src/components/RelatedPages';

/** Every doc's foot: its related pages, then the theme's edit link and date. */
export default function DocItemFooterWrapper(): ReactNode {
  return (
    <>
      <RelatedPages />
      <Footer />
    </>
  );
}
