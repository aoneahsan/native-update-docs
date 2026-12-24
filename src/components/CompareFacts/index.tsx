import React, { type ReactNode, useId } from 'react';
import Link from '@docusaurus/Link';
import { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import data from '@site/src/data/competitors.json';
import styles from './styles.module.css';

/**
 * The dated facts on a moving page, from `src/data/competitors.json`: the product repo's comparison file, copied by
 * `yarn sync:compare` (CI cannot read the private repo). Every third-party link here carries `nofollow`, so a page
 * links to a rival only through `RivalLink`.
 */
type Status = 'yes' | 'no' | 'partial' | 'not-stated';
interface Feature { readonly status: string; readonly source?: string }
interface Price { readonly id: string; readonly plan: string; readonly amount: number | null; readonly currency: string; readonly period: string; readonly note?: string; readonly source: string }
interface Rival { readonly slug: string; readonly name: string; readonly officialUrl: string; readonly lastChecked: string; readonly prices: readonly Price[]; readonly features: Readonly<Record<string, Feature>> }
interface OurPlan { readonly key: string; readonly name: string; readonly currency: string; readonly price_month_cents: number | null; readonly is_per_seat: boolean; readonly seat_min: number | null; readonly limits: { readonly apps: number | null; readonly mau: number | null } }

const rivals = data.competitors as unknown as readonly Rival[];
const ourFeatures = data.ours.features as Readonly<Record<string, { readonly status: string }>>;
const ourPlans = (data.ours.plans as readonly OurPlan[]).filter((plan) => plan.key !== 'enterprise');

/** Our plans page in the reader's language: English has no prefix on the product site either. */
const pricingUrl = (locale: string) => `https://nativeupdate.aoneahsan.com${locale === 'en' ? '' : `/${locale}`}/pricing`;

function words() {
  return {
    checked: (date: string) => translate({ id: 'docs.compare.checked', message: 'Last checked {date}' }, { date }),
    plan: translate({ id: 'docs.compare.col.plan', message: 'Plan' }),
    price: translate({ id: 'docs.compare.col.price', message: 'Price' }),
    terms: translate({ id: 'docs.compare.col.terms', message: 'Terms' }),
    source: translate({ id: 'docs.compare.source', message: 'Source' }),
    feature: translate({ id: 'docs.compare.col.feature', message: 'Feature' }),
    ours: translate({ id: 'docs.compare.ours', message: 'Native Update' }),
    none: translate({ id: 'docs.compare.price.none', message: 'No price listed' }),
    status: {
      yes: translate({ id: 'docs.compare.status.yes', message: 'Yes' }),
      no: translate({ id: 'docs.compare.status.no', message: 'No' }),
      partial: translate({ id: 'docs.compare.status.partial', message: 'Partly' }),
      'not-stated': translate({ id: 'docs.compare.status.not_stated', message: 'Not stated on the pages we checked' }),
    } satisfies Record<Status, string>,
    short: translate({ id: 'docs.compare.sum.title', message: 'In short' }),
    both: translate({ id: 'docs.compare.sum.both', message: 'Both have' }),
    oursOnly: (name: string) => translate({ id: 'docs.compare.sum.ours', message: 'Native Update has it, {name} says no' }, { name }),
    theirsMore: (name: string) => translate({ id: 'docs.compare.sum.theirs', message: '{name} has it, Native Update in part' }, { name }),
    lowest: translate({ id: 'docs.compare.sum.price', message: 'Lowest paid monthly price listed' }),
    costsTitle: (name: string) => translate({ id: 'docs.compare.costs', message: '{name} prices' }, { name }),
    ourCostsTitle: translate({ id: 'docs.compare.costs.ours', message: 'Native Update prices' }),
    freePlan: translate({ id: 'docs.compare.ours.free', message: 'See what the Free plan includes' }),
    featuresTitle: translate({ id: 'docs.compare.features', message: 'Feature by feature' }),
    perMonth: (amount: string) => translate({ id: 'docs.compare.price.month', message: '{amount} a month' }, { amount }),
    perSeat: (amount: string, min: number) => translate({ id: 'docs.compare.price.seat', message: '{amount} per seat a month, {min} seats minimum' }, { amount, min }),
    once: (amount: string) => translate({ id: 'docs.compare.price.once', message: '{amount} once' }, { amount }),
    apps: (count: string) => translate({ id: 'docs.compare.ours.apps', message: '{count} apps' }, { count }),
    appsUnlimited: translate({ id: 'docs.compare.ours.apps.unlimited', message: 'Unlimited apps' }),
    mau: (count: string) => translate({ id: 'docs.compare.ours.mau', message: '{count} monthly active users' }, { count }),
    mauPerMember: (count: string) => translate({ id: 'docs.compare.ours.mau.member', message: '{count} monthly active users per member' }, { count }),
  };
}

function featureLabels(): Readonly<Record<string, string>> {
  return {
    'ota-updates': translate({ id: 'docs.compare.feature.ota', message: 'Over-the-air web bundle updates' }),
    'signed-bundles': translate({ id: 'docs.compare.feature.signing', message: 'Signed bundles, verified on the device' }),
    'auto-rollback': translate({ id: 'docs.compare.feature.auto_rollback', message: 'Automatic rollback when a bundle fails to start' }),
    'manual-rollback': translate({ id: 'docs.compare.feature.manual_rollback', message: 'Roll back from the dashboard or CLI' }),
    'percentage-rollout': translate({ id: 'docs.compare.feature.rollout', message: 'Rollout to a percentage of devices' }),
    channels: translate({ id: 'docs.compare.feature.channels', message: 'Channels (development, staging, production)' }),
    'delta-updates': translate({ id: 'docs.compare.feature.delta', message: 'Delta updates' }),
    'own-server': translate({ id: 'docs.compare.feature.own_server', message: 'Your own server or self-hosting' }),
    'store-update-prompt': translate({ id: 'docs.compare.feature.store_update', message: 'In-app store update flow' }),
    'in-app-review': translate({ id: 'docs.compare.feature.review', message: 'In-app review prompt' }),
    'background-checks': translate({ id: 'docs.compare.feature.background', message: 'Background update checks' }),
    'cli-and-api': translate({ id: 'docs.compare.feature.cli_api', message: 'CLI plus HTTP management API' }),
    capacitor: translate({ id: 'docs.compare.feature.capacitor', message: 'Capacitor apps' }),
    'react-native': translate({ id: 'docs.compare.feature.react_native', message: 'React Native apps' }),
    flutter: translate({ id: 'docs.compare.feature.flutter', message: 'Flutter apps' }),
    'native-android-ios': translate({ id: 'docs.compare.feature.native', message: 'Native Android and iOS apps' }),
    'free-plan': translate({ id: 'docs.compare.feature.free_plan', message: 'Free plan' }),
  };
}

const money = (amount: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);

const shortDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

/** A link to a third party's page, there so a reader can check us: new tab, `noopener noreferrer nofollow`. */
export function RivalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  );
}

function find(slug: string): Rival {
  const rival = rivals.find((row) => row.slug === slug);
  if (!rival) throw new Error(`CompareFacts: no rival "${slug}" in src/data/competitors.json`);
  return rival;
}

/** The date and the rival's own link, for the top of a page. */
export function CheckedLine({ slug }: { slug: string }) {
  const { i18n: { currentLocale } } = useDocusaurusContext();
  const rival = find(slug);
  const w = words();
  return (
    <p className={styles.checked}>
      <time dateTime={rival.lastChecked}>{w.checked(shortDate(rival.lastChecked, currentLocale))}</time>
      {' · '}
      <RivalLink href={rival.officialUrl}>{rival.name}</RivalLink>
    </p>
  );
}

/**
 * The page's answer before its tables, read from the same rows: what both have, where each goes further, and the lowest
 * paid monthly plan on either side. A group with nothing in it is left out.
 */
function InShort({ rival }: { rival: Rival }) {
  const { i18n: { currentLocale } } = useDocusaurusContext();
  const w = words();
  const labels = featureLabels();
  const pick = (test: (theirs: string, ours: string) => boolean) =>
    data.features.filter((row) => test(rival.features[row.key].status, ourFeatures[row.key].status)).map((row) => labels[row.key]).join(' · ');
  const paid = rival.prices.filter((price) => price.period === 'month' && (price.amount ?? 0) > 0);
  const cheapest = paid.length > 0 ? paid.reduce((low, price) => ((price.amount ?? 0) < (low.amount ?? 0) ? price : low)) : undefined;
  const pro = ourPlans.find((plan) => plan.key === 'pro');
  const price = cheapest && pro
    ? `${rival.name} ${translate({ id: `docs.compare.plan.${rival.slug}.${cheapest.id}`, message: cheapest.plan })}: ${w.perMonth(money(cheapest.amount ?? 0, cheapest.currency, currentLocale))} · Native Update ${pro.name}: ${w.perMonth(money((pro.price_month_cents ?? 0) / 100, pro.currency, currentLocale))}, ${w.mau(new Intl.NumberFormat(currentLocale).format(pro.limits.mau ?? 0))}`
    : '';
  const rows = [
    [w.both, pick((theirs, ours) => theirs === 'yes' && ours === 'yes')],
    [w.oursOnly(rival.name), pick((theirs, ours) => theirs === 'no' && ours === 'yes')],
    [w.theirsMore(rival.name), pick((theirs, ours) => theirs === 'yes' && ours !== 'yes')],
    [w.lowest, price],
  ].filter(([, text]) => text);
  return (
    <>
      <p className={styles.label}>{w.short}</p>
      <dl className={styles.short}>
        {rows.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** A table wider than a phone scrolls inside its own named, focusable region, never the page. */
function Scroller({ labelId, children }: { labelId: string; children: ReactNode }) {
  return (
    <div className={styles.scroller} role="region" aria-labelledby={labelId} tabIndex={0}>
      {children}
    </div>
  );
}

/**
 * The dated fact table: their prices, ours from the plan rows, and the feature rows with their sources.
 * `hideNotStated` drops the rows the rival's pages did not state; the page then says once which those were.
 */
export function CompareFacts({ slug, hideNotStated = false }: { slug: string; hideNotStated?: boolean }) {
  const { i18n: { currentLocale } } = useDocusaurusContext();
  const id = useId();
  const rival = find(slug);
  const w = words();
  const labels = featureLabels();
  const priceText = (price: Price) => {
    if (price.amount === null) return w.none;
    const amount = money(price.amount, price.currency, currentLocale);
    if (price.amount === 0) return amount;
    return price.period === 'once' ? w.once(amount) : w.perMonth(amount);
  };
  return (
    <div className={styles.facts}>
      <InShort rival={rival} />
      <p className={styles.label} id={`${id}-theirs`}>{w.costsTitle(rival.name)}</p>
      <Scroller labelId={`${id}-theirs`}>
        <table>
          <thead>
            <tr>
              <th scope="col">{w.plan}</th>
              <th scope="col">{w.price}</th>
              <th scope="col">{w.terms}</th>
              <th scope="col">{w.source}</th>
            </tr>
          </thead>
          <tbody>
            {rival.prices.map((price) => (
              <tr key={price.id}>
                <td>{translate({ id: `docs.compare.plan.${rival.slug}.${price.id}`, message: price.plan })}</td>
                <td>{priceText(price)}</td>
                <td>{price.note ? translate({ id: `docs.compare.note.${rival.slug}.${price.id}`, message: price.note }) : null}</td>
                <td>
                  <RivalLink href={price.source}>{w.source}</RivalLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroller>
      <p className={styles.label} id={`${id}-ours`}>{w.ourCostsTitle}</p>
      <Scroller labelId={`${id}-ours`}>
        <table>
          <thead>
            <tr>
              <th scope="col">{w.plan}</th>
              <th scope="col">{w.price}</th>
              <th scope="col">{w.terms}</th>
            </tr>
          </thead>
          <tbody>
            {ourPlans.map((plan) => {
              const amount = money((plan.price_month_cents ?? 0) / 100, plan.currency, currentLocale);
              const count = (value: number) => new Intl.NumberFormat(currentLocale).format(value);
              return (
                <tr key={plan.key}>
                  <td>{plan.name}</td>
                  <td>{plan.price_month_cents === null ? amount : plan.is_per_seat ? w.perSeat(amount, plan.seat_min ?? 3) : w.perMonth(amount)}</td>
                  <td>
                    {plan.limits.apps === null ? w.appsUnlimited : w.apps(count(plan.limits.apps))}, {(plan.is_per_seat ? w.mauPerMember : w.mau)(count(plan.limits.mau ?? 0))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Scroller>
      <p>
        <Link href={pricingUrl(currentLocale)} className={styles.alone}>{w.freePlan}</Link>
      </p>
      <p className={styles.label} id={`${id}-features`}>{w.featuresTitle}</p>
      <Scroller labelId={`${id}-features`}>
        <table>
          <thead>
            <tr>
              <th scope="col">{w.feature}</th>
              <th scope="col">{rival.name}</th>
              <th scope="col">{w.ours}</th>
            </tr>
          </thead>
          <tbody>
            {data.features.map((feature) => {
              if (!labels[feature.key]) throw new Error(`CompareFacts: missing translated feature label for ${feature.key}`);
              const theirs = rival.features[feature.key];
              if (hideNotStated && theirs.status === 'not-stated') return null;
              return (
                <tr key={feature.key}>
                  <td>{labels[feature.key]}</td>
                  <td>
                    {w.status[theirs.status as Status]}
                    {theirs.source ? (
                      <>
                        {' · '}
                        <RivalLink href={theirs.source}>{w.source}</RivalLink>
                      </>
                    ) : null}
                  </td>
                  <td>{w.status[ourFeatures[feature.key].status as Status]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Scroller>
      <p className={styles.checked}>
        <time dateTime={rival.lastChecked}>{w.checked(shortDate(rival.lastChecked, currentLocale))}</time>
      </p>
    </div>
  );
}
