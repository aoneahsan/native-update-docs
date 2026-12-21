import { useCallback, useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import Link from '@docusaurus/Link';
import { CaretIcon, DetailsLink, EcoLogo, PauseIcon, PlayIcon, VisitLink } from './parts';
import { useEcosystem } from './useEcosystem';
import styles from './styles.module.css';

const SLIDE_MS = 10_000;

/** A reader's pause holds for the rest of the visit, page to page. This site keeps nothing on the device. */
let pausedThisVisit = false;

function motionReduced(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * "More from Zaions": the carousel above the footer of every page (the Footer wrapper renders it once), the website's
 * band in this site's colours, inverted: dark on the light theme, light on the dark one. A slide moves every 10 s and
 * stops on hover, on keyboard focus inside the band and on the pause button; it never moves with reduced motion or in
 * a hidden tab. It shows the main products only; `/ecosystem` lists them all. CSS scroll-snap does the moving, so a swipe works too, and the track runs right to left in Arabic and
 * Urdu.
 */
export default function EcosystemBand(): ReactNode {
  const { products: roster, eco } = useEcosystem();
  const products = roster.filter((product) => product.mainOrder !== undefined);
  const total = products.length;
  const trackRef = useRef<HTMLUListElement>(null);
  const frame = useRef(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [index, setIndex] = useState(0);

  /** One slide's width plus the gap; 0 before layout. */
  const step = useCallback((): number => {
    const track = trackRef.current;
    const first = track?.firstElementChild;
    if (!track || !first) return 0;
    return first.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
  }, []);

  const go = useCallback(
    (delta: number) => {
      const track = trackRef.current;
      if (!track) return;
      const behavior = motionReduced() ? 'auto' : 'smooth';
      const dir = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
      const atEnd = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 2;
      if (delta > 0 && atEnd) track.scrollTo({ left: 0, behavior });
      else if (delta < 0 && Math.abs(track.scrollLeft) < 2) track.scrollTo({ left: dir * (track.scrollWidth - track.clientWidth), behavior });
      else track.scrollBy({ left: dir * delta * step(), behavior });
    },
    [step]
  );

  const onScroll = (): void => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      const width = step();
      if (track && width > 0) setIndex(Math.min(total - 1, Math.round(Math.abs(track.scrollLeft) / width)));
    });
  };

  // A pause from an earlier page and reduced motion both start the band still; the prerender draws it playing.
  useEffect(() => {
    if (pausedThisVisit || motionReduced()) setPlaying(false);
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotion = (): void => {
      if (query?.matches) setPlaying(false);
    };
    query?.addEventListener('change', onMotion);
    return () => {
      query?.removeEventListener('change', onMotion);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    if (!playing || hovered || focused) return undefined;
    let timer = 0;
    const schedule = (): void => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      if (motionReduced()) {
        setPlaying(false);
        return;
      }
      // polling-exception: local-timer — a carousel slide every 10 s; nothing is fetched on it.
      timer = window.setTimeout(() => {
        go(1);
        schedule();
      }, SLIDE_MS);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [playing, hovered, focused, go]);

  const toggle = (): void => {
    pausedThisVisit = playing;
    setPlaying(!playing);
  };

  const onBlur = (event: FocusEvent<HTMLElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <section
      className={styles.band}
      aria-roledescription="carousel"
      aria-labelledby="eco-band-title"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      <div className="container">
        <div className={styles.bandHead}>
          <div className={styles.bandIntro}>
            <h2 id="eco-band-title" className={styles.bandTitle}>
              {eco('band.title')}
            </h2>
            <p className={styles.bandLede}>{eco('band.lede')}</p>
          </div>
          <div className={styles.controls} role="group" aria-label={eco('band.controls')}>
            <button type="button" className={styles.control} aria-label={eco('band.previous')} onClick={() => go(-1)}>
              <CaretIcon direction="previous" />
            </button>
            <p className={styles.position} dir="auto" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
              {eco('band.position', { current: index + 1, total })}
            </p>
            <button type="button" className={styles.control} aria-label={eco('band.next')} onClick={() => go(1)}>
              <CaretIcon direction="next" />
            </button>
            <button type="button" className={styles.control} aria-label={playing ? eco('band.pause') : eco('band.play')} onClick={toggle}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          </div>
        </div>
        <ul ref={trackRef} className={styles.track} onScroll={onScroll}>
          {products.map((product, i) => (
            <li key={product.id} className={styles.slide}>
              {/* The slide role sits on the card, so the list keeps its items. */}
              <article
                className={styles.bandCard}
                role="group"
                aria-roledescription="slide"
                aria-label={eco('band.position', { current: i + 1, total })}
              >
                <div className={styles.identity}>
                  <EcoLogo product={product} eager={i < 4} />
                  <div className={styles.identityText}>
                    <h3 className={styles.cardName}>{product.name}</h3>
                    <p className={styles.cardCategory}>{eco(`category.${product.category}`)}</p>
                  </div>
                </div>
                <p className={styles.cardLine}>{eco(`card.${product.id}`)}</p>
                <div className={styles.cardActions}>
                  <VisitLink product={product} className={styles.visit} />
                  <DetailsLink product={product} className={styles.details} />
                </div>
              </article>
            </li>
          ))}
        </ul>
        <Link to="/ecosystem" className={styles.seeAll}>
          {eco('seeAll')}
        </Link>
      </div>
    </section>
  );
}
