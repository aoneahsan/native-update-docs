/**
 * Counts page views with Google Analytics, without its script competing with the page.
 *
 * Views are kept here from the first page on. Google's script loads at the reader's first tap, click, key or wheel turn,
 * never at a scroll (a link to a section scrolls by itself). Search words stay here: addresses go without their query, and
 * nothing is sent while a search is on screen, because the page's title repeats the word.
 */
import siteConfig from '@generated/docusaurus.config';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

interface Settings {
  id?: string;
  /** This Google property always sends the first view itself, with the whole address. */
  sendsFirstView?: boolean;
}
interface View {
  page_location: string;
  page_title: string;
}

const {id = '', sendsFirstView = false} = (siteConfig.customFields?.pageCount ?? {}) as Settings;
const FIRST_TOUCH = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
const host = (ExecutionEnvironment.canUseDOM ? window : {}) as unknown as Record<string, unknown> & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
};

let waiting: View[] = [];
let touched = false;
let started = false;

/** The search page (`?q=`), or a page opened from it with the word marked (`?_highlight=`). */
function showsSearch(): boolean {
  const query = new URLSearchParams(window.location.search);
  return query.has('q') || query.has('_highlight');
}

function send(view: View): void {
  host.gtag?.('set', {page_location: view.page_location});
  host.gtag?.('event', 'page_view', view);
}

function start(): void {
  if (started || !touched || waiting.length === 0) return;
  if (showsSearch()) return;
  started = true;
  const layer = (host.dataLayer ??= []);
  // gtag.js reads `arguments` objects and passes over a plain array in silence.
  host.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
  host.gtag('js', new Date());
  host.gtag('config', id, {
    send_page_view: false,
    anonymize_ip: true,
    page_location: window.location.origin + window.location.pathname,
    page_referrer: document.referrer.split('?')[0],
  });
  (sendsFirstView ? waiting.slice(0, -1) : waiting).forEach(send);
  waiting = [];
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);
}

if (ExecutionEnvironment.canUseDOM && id !== '') {
  const onTouch = (): void => {
    for (const name of FIRST_TOUCH) window.removeEventListener(name, onTouch, true);
    touched = true;
    start();
  };
  for (const name of FIRST_TOUCH) window.addEventListener(name, onTouch, {capture: true, passive: true});
}

export function onRouteDidUpdate({location, previousLocation}: {
  location: {pathname: string};
  previousLocation: {pathname: string} | null;
}): void {
  if (id === '') return;
  host[`ga-disable-${id}`] = showsSearch();
  if (previousLocation?.pathname === location.pathname || showsSearch()) return;
  // The new page's title is in place a moment after the route changes.
  window.setTimeout(() => {
    const view = {page_location: window.location.origin + location.pathname, page_title: document.title};
    if (started) send(view);
    else {
      waiting.push(view);
      start();
    }
  });
}
