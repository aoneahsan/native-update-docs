import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useIsBrowser from '@docusaurus/useIsBrowser';
import { useLocation } from '@docusaurus/router';
import { translate } from '@docusaurus/Translate';
import { useAlternatePageUtils } from '@docusaurus/theme-common/internal';

/** One entry of the language list: a locale, its name in its own script and this page in it. */
export interface LocaleChoice {
  readonly locale: string;
  readonly label: string;
  readonly lang: string;
  readonly href: string;
  readonly current: boolean;
}

/**
 * The ten languages in the site's order, each pointing at this page in that language, as the header's menu lists
 * them. The address's query and hash join the links after hydration, so the prerender and the browser agree.
 *
 * @returns one entry per locale
 */
export function useLocaleChoices(): readonly LocaleChoice[] {
  const {
    i18n: { currentLocale, locales, localeConfigs },
  } = useDocusaurusContext();
  const alternate = useAlternatePageUtils();
  const isBrowser = useIsBrowser();
  const { search, hash } = useLocation();
  const tail = isBrowser ? `${search}${hash}` : '';
  return locales.map((locale) => {
    const config = localeConfigs[locale];
    if (!config) throw new Error(`No locale config for ${locale}`);
    return {
      locale,
      label: config.label,
      lang: config.htmlLang,
      href: `${alternate.createUrl({ locale, fullyQualified: false })}${tail}`,
      current: locale === currentLocale,
    };
  });
}

/**
 * The language control's accessible name, "Language: English" in English, holding the visible name of the language
 * in use so speech input can say what it sees.
 *
 * @returns the name in the current locale
 */
export function useLanguageName(): string {
  const {
    i18n: { currentLocale, localeConfigs },
  } = useDocusaurusContext();
  const language = localeConfigs[currentLocale]?.label ?? currentLocale;
  return translate(
    {
      id: 'docs.language.current',
      message: 'Language: {language}',
      description: 'The accessible name of the header and footer language controls; {language} is the language in use',
    },
    { language }
  );
}
