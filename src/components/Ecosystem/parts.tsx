import type { ReactNode } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import type { EcosystemCard } from '@site/plugins/ecosystem-pages';
import { useEcosystem } from './useEcosystem';
import styles from './styles.module.css';

/** A 20-unit icon in the text's colour; decoration, since the control or link beside it carries the name. */
function Glyph({ children, className }: { readonly children: ReactNode; readonly className?: string }): ReactNode {
  return (
    <svg
      className={clsx(styles.glyph, className)}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Previous or next; it mirrors in Arabic and Urdu, where "next" points left. */
export function CaretIcon({ direction }: { readonly direction: 'previous' | 'next' }): ReactNode {
  return (
    <Glyph className={styles.flip}>
      <path d={direction === 'previous' ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5'} />
    </Glyph>
  );
}

export function PauseIcon(): ReactNode {
  return (
    <Glyph>
      <path d="M7.5 4.5v11M12.5 4.5v11" />
    </Glyph>
  );
}

export function PlayIcon(): ReactNode {
  return (
    <Glyph>
      <path d="M7 4.5v11l8.5-5.5z" />
    </Glyph>
  );
}

/** The product's own mark on a light tile, so every logo reads the same on the band and on a page. */
export function EcoLogo({ product, eager = false }: { readonly product: EcosystemCard; readonly eager?: boolean }): ReactNode {
  const src = useBaseUrl(`/img/ecosystem/${product.id}.svg`);
  return <img className={styles.logo} src={src} alt="" width={44} height={44} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}

/**
 * A link to one of our own products or sites: followed (link law), in a new tab, and saying so to a screen reader.
 * It sends the referrer, so the product we point to can see where its reader came from.
 */
export function OwnLink({
  href,
  className,
  children,
}: {
  readonly href: string;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactNode {
  const { newTab } = useEcosystem();
  return (
    <a href={href} target="_blank" rel="noopener" className={className}>
      {children}
      <Glyph className={styles.outward}>
        <path d="M7 13 13 7M8 7h5v5" />
      </Glyph>
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}

/** "Visit {Product}": the product's own site. */
export function VisitLink({ product, className }: { readonly product: EcosystemCard; readonly className?: string }): ReactNode {
  const { eco } = useEcosystem();
  return (
    <OwnLink href={product.url} className={className}>
      {eco('visit', { name: product.visitName ?? product.name })}
    </OwnLink>
  );
}

/** "Details": this site's page about the product. Its accessible name carries the product's name. */
export function DetailsLink({ product, className }: { readonly product: EcosystemCard; readonly className?: string }): ReactNode {
  const { eco } = useEcosystem();
  return (
    <Link to={`/ecosystem/${product.id}`} className={className} aria-label={eco('detailsAbout', { name: product.name })}>
      {eco('details')}
    </Link>
  );
}

/** Every place the roster lists for the product: its site, stores, packages and docs. */
export function PlaceChips({ product }: { readonly product: EcosystemCard }): ReactNode {
  const { eco } = useEcosystem();
  return (
    <ul className={styles.chips}>
      {product.places.map((place) => (
        <li key={place.id}>
          <OwnLink href={place.href} className={styles.chip}>
            {eco(`place.${place.id}`)}
          </OwnLink>
        </li>
      ))}
    </ul>
  );
}
