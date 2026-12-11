import type { ReactNode } from 'react';
import type { Props } from '@theme/Icon/Language';

/**
 * The language control's icon, a globe (the i18n standard, 2026-12-05). The header's language menu, the phone
 * sidebar's "Languages" entry and the footer's language button all draw it.
 */
export default function IconLanguage({ width = 20, height = 20, ...props }: Props): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      width={width}
      height={height}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}
