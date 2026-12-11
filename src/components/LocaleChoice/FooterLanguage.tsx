import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import IconLanguage from '@theme/Icon/Language';
import { useLanguageName, useLocaleChoices } from './useLocaleChoices';
import styles from './styles.module.css';

/**
 * The footer's language button, first on its last line: the globe, the language in use in its own script and a
 * chevron. It opens the header's list upward, as a native disclosure, so a tap, a click, Enter and Space all work
 * without script; script only closes it on Escape and on a click or focus outside. Each entry is a full page load,
 * because a locale is its own build.
 */
export default function FooterLanguage(): ReactNode {
  const choices = useLocaleChoices();
  const name = useLanguageName();
  const ref = useRef<HTMLDetailsElement>(null);
  const current = choices.find((choice) => choice.current) ?? choices[0];

  useEffect(() => {
    const details = ref.current;
    if (!details) return undefined;
    const outside = (event: Event): void => {
      if (details.open && !details.contains(event.target as Node | null)) details.open = false;
    };
    const escape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !details.open) return;
      details.open = false;
      details.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  if (!current) return null;
  return (
    <details ref={ref} className={styles.language}>
      <summary className={styles.button} aria-label={name}>
        <IconLanguage width={18} height={18} />
        <span lang={current.lang} dir="auto">
          {current.label}
        </span>
        <svg className={styles.chevron} viewBox="0 0 16 16" width={14} height={14} aria-hidden="true">
          <path d="m4 10 4-4 4 4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <ul className={styles.list}>
        {choices.map((choice) => (
          <li key={choice.locale}>
            <a
              className={clsx(styles.choice, choice.current && styles.chosen)}
              href={choice.href}
              lang={choice.lang}
              dir="auto"
              aria-current={choice.current ? 'true' : undefined}
            >
              {choice.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
