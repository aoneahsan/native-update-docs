import type { ReactNode } from 'react';
import LocaleDropdownNavbarItem from '@theme-original/NavbarItem/LocaleDropdownNavbarItem';
import type LocaleDropdownNavbarItemType from '@theme/NavbarItem/LocaleDropdownNavbarItem';
import type { WrapperProps } from '@docusaurus/types';
import { useLanguageName } from '@site/src/components/LocaleChoice/useLocaleChoices';

type Props = WrapperProps<typeof LocaleDropdownNavbarItemType>;

/**
 * The header's language menu (the globe), named "Language: <the language in use>" for screen readers. The phone
 * sidebar's entry reads "Languages" on screen, so it keeps that text as its name.
 */
export default function LocaleDropdownNavbarItemWrapper(props: Props): ReactNode {
  const name = useLanguageName();
  return props.mobile ? <LocaleDropdownNavbarItem {...props} /> : <LocaleDropdownNavbarItem {...props} aria-label={name} />;
}
