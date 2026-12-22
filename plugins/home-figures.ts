import comparison from '../src/data/competitors.json';

/** The day the docs home's words last changed. Change it with the words, never alone. */
export const HOME_UPDATED = '2026-12-22';

export interface HomeFigures {
  /** The Free plan's apps and monthly active users, as this language writes numbers. */
  readonly freeApps: string;
  readonly freeMau: string;
  readonly updated: string;
  readonly updatedDay: string;
}

/**
 * The docs home's few numbers and its date, written once at build. In the browser the first `Intl` call loads the
 * language data, 18 ms on a laptop and four times that on a phone, while the page is starting.
 */
export function homeFigures(locale: string): HomeFigures {
  const free = comparison.ours.plans.find((plan) => plan.key === 'free');
  if (!free?.limits.apps || !free.limits.mau) throw new Error('home-figures: the Free plan has no app or user limit in competitors.json');
  const dates = locale === 'ar' ? 'ar-u-nu-latn' : locale === 'ur' ? 'ur-PK-u-nu-latn' : locale;
  const count = new Intl.NumberFormat(locale);
  return {
    freeApps: count.format(free.limits.apps),
    freeMau: count.format(free.limits.mau),
    updated: HOME_UPDATED,
    updatedDay: new Intl.DateTimeFormat(dates, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${HOME_UPDATED}T00:00:00Z`)),
  };
}
