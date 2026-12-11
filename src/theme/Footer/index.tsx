import type { ReactNode } from 'react';
import Footer from '@theme-original/Footer';
import type FooterType from '@theme/Footer';
import type { WrapperProps } from '@docusaurus/types';
import EcosystemBand from '@site/src/components/Ecosystem/Band';

type Props = WrapperProps<typeof FooterType>;

/** Every page's footer, with "More from Zaions" directly above it (aoneahsan-cccs-ecosystem-showcase). */
export default function FooterWrapper(props: Props): ReactNode {
  return (
    <>
      <EcosystemBand />
      <Footer {...props} />
    </>
  );
}
