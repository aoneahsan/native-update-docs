import type { ReactNode } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { TitleFormatterProvider } from '@docusaurus/theme-common/internal';
import { fitTitle } from '@site/src/data/seo-title';

type Formatter = React.ComponentProps<typeof TitleFormatterProvider>['formatter'];

/** Every page's document title, cut to what a search result shows in the page's language (src/data/seo-title.ts). */
export default function ThemeProviderTitleFormatter({ children }: { readonly children: ReactNode }): ReactNode {
  const { i18n } = useDocusaurusContext();
  const formatter: Formatter = (params) =>
    fitTitle(params.defaultFormatter(params), ` ${params.titleDelimiter} ${params.siteTitle}`, i18n.currentLocale);
  return <TitleFormatterProvider formatter={formatter}>{children}</TitleFormatterProvider>;
}
