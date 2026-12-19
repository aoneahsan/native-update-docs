import type { ReactNode } from 'react';
import { TitleFormatterProvider } from '@docusaurus/theme-common/internal';
import { fitTitle } from '@site/src/data/seo-title';

type Formatter = React.ComponentProps<typeof TitleFormatterProvider>['formatter'];

const formatter: Formatter = (params) => fitTitle(params.defaultFormatter(params), ` ${params.titleDelimiter} ${params.siteTitle}`);

/** Every page's document title, cut to what a search result shows (src/data/seo-title.ts). */
export default function ThemeProviderTitleFormatter({ children }: { readonly children: ReactNode }): ReactNode {
  return <TitleFormatterProvider formatter={formatter}>{children}</TitleFormatterProvider>;
}
