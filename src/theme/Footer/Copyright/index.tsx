import type { ReactNode } from 'react';
import type { Props } from '@theme/Footer/Copyright';
import { useEcosystem } from '@site/src/components/Ecosystem/useEcosystem';
import FooterLanguage from '@site/src/components/LocaleChoice/FooterLanguage';

/**
 * The footer's last line: the language button first (the i18n standard), then the credit every Zaions product
 * carries (aoneahsan-cccs-about-developer) and the product's copyright. The translated copyright holds a `{year}`
 * placeholder; the year is the build's, so the prerender and the browser print the same line.
 */
export default function FooterCopyright({ copyright }: Props): ReactNode {
  const { shell, year } = useEcosystem();
  return (
    <div className="footer__copyright">
      <FooterLanguage />
      <p className="margin-bottom--xs">{shell('footer.credit')}</p>
      <p className="margin-bottom--none">{copyright.replace('{year}', String(year))}</p>
    </div>
  );
}
