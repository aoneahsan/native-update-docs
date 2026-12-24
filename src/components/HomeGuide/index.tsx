import type { ReactNode } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import Translate, {translate} from '@docusaurus/Translate';

import styles from '@site/src/pages/index.module.css';
import { beforeYouStart, firstRelease, settings, updateFlow } from './setup';
import { beforeProduction, fixes, serverChoice, stacks, terms, versionLine } from './reference';

/** A "read the full page" line under a section. */
function More({ to, children }: { to: string; children: ReactNode }): ReactNode {
  return <p className={styles.more}><Link to={to}>{children}</Link></p>;
}

/** What to have ready, then the first release from install to phone. */
export function SetupSections(): ReactNode {
  return (
    <section className={styles.section}>
      <div className={clsx('container', styles.prose, styles.pairs)}>
        <div>
          <Heading as="h2" id="before-you-install">{translate({id: 'home.setup.title', message: 'Before you install'})}</Heading>
          {beforeYouStart().map((line) => <p key={line}>{line}</p>)}
          <p className={styles.more}>
            <Link to="/getting-started/installation"><Translate id="home.setup.more">Every requirement, in the installation guide</Translate></Link>
            {' · '}
            <Link to="/how-to/migrate-from-codepush"><Translate id="home.setup.codepushLink">Moving from CodePush</Translate></Link>
          </p>
        </div>
        <div>
          <Heading as="h2" id="first-release">{translate({id: 'home.release.title', message: 'Your first release, from install to phone'})}</Heading>
          <p>{translate({id: 'home.release.lede', message: 'These seven steps take a Capacitor app from no updates to its first signed release on a phone. Each step links to the page with the detail. Do it once on a test phone before you need it for real.'})}</p>
          <ol className={styles.steps}>
            {firstRelease().map((step) => (
              <li key={step.id}>
                <Heading as="h3" id={`step-${step.id}`} className={styles.stepTitle}>
                  <Link to={step.to}>{step.title}</Link>
                </Heading>
                <p>{step.body}</p>
                {step.command ? <pre dir="ltr" className={styles.command}><code>{step.command}</code></pre> : null}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <Heading as="h2" id="initialize-settings">{translate({id: 'home.config.title', message: 'The settings you pass to initialize()'})}</Heading>
          <p>{translate({id: 'home.config.lede', message: 'Most apps set the same eight values. The configuration reference has the rest, with every default.'})}</p>
          <dl className={styles.terms}>
            {settings().map((setting) => (
              <div key={setting.key}>
                <dt id={`setting-${setting.key}`}><code>{setting.key}</code></dt>
                <dd>{setting.body}</dd>
              </div>
            ))}
          </dl>
          <More to="/reference/sdk/core/config"><Translate id="home.config.more">The full configuration reference</Translate></More>
        </div>
        <div>
          <Heading as="h2" id="how-an-update-moves">{translate({id: 'home.flow.title', message: 'How an update moves from your build to a phone'})}</Heading>
          <ol className={styles.steps}>
            {updateFlow().map((line) => <li key={line}><p>{line}</p></li>)}
          </ol>
          <More to="/concepts/how-ota-updates-work"><Translate id="home.flow.more">The same lifecycle, with a diagram</Translate></More>
        </div>
      </div>
    </section>
  );
}

/** What each stack may carry, where releases come from, and the version line. */
export function ChoiceSections({ freeApps, freeMau, version }: { freeApps: string; freeMau: string; version: string }): ReactNode {
  return (
    <section className={styles.section}>
      <div className={clsx('container', styles.prose, styles.pairs)}>
        <div>
          <Heading as="h2" id="what-each-stack-updates">{translate({id: 'home.stacks.title', message: 'What each stack can update'})}</Heading>
          <p>{translate({id: 'home.stacks.lede', message: 'The release steps are shared; what a release may carry is not. Store rules draw that line, and each guide says where it falls.'})}</p>
          {stacks().map((stack) => (
            <div key={stack.id}>
              <Heading as="h3" id={`stack-${stack.id}`}><Link to={stack.to}>{stack.title}</Link></Heading>
              <p>{stack.body}</p>
            </div>
          ))}
        </div>
        <div>
          <Heading as="h2" id="hosted-or-own-server">{translate({id: 'home.server.title', message: 'Hosted service or your own server'})}</Heading>
          {serverChoice(freeApps, freeMau).map((line) => <p key={line}>{line}</p>)}
          <p className={styles.more}>
            <Link to="/backend/overview"><Translate id="home.server.overview">How to choose</Translate></Link>
            {' · '}
            <Link to="/backend/api-contract"><Translate id="home.server.contract">The API contract</Translate></Link>
            {' · '}
            <Link to="/backend/node-express-minimal"><Translate id="home.server.example">The Express example</Translate></Link>
          </p>

          <Heading as="h2" id="versions-and-floor" className={styles.gap}>{translate({id: 'home.versions.title', message: 'Versions and the update floor'})}</Heading>
          {versionLine(version).map((line) => <p key={line}>{line}</p>)}
          <p className={styles.more}>
            <Link to="/how-to/set-an-update-floor"><Translate id="home.versions.floorLink">Set an update floor</Translate></Link>
            {' · '}
            <Link to="/changelog"><Translate id="home.versions.changelog">Changelog</Translate></Link>
          </p>
        </div>
      </div>
    </section>
  );
}

/** The checks before real users, the words the docs use, then a map from what you see to the fix. */
export function HelpSections(): ReactNode {
  return (
    <section className={styles.section}>
      <div className={clsx('container', styles.prose, styles.pairs)}>
        <div>
          <Heading as="h2" id="before-real-users">{translate({id: 'home.prod.title', message: 'Before real users get a release'})}</Heading>
          {beforeProduction().map((item) => (
            <div key={item.id}>
              <Heading as="h3" id={`check-${item.id}`}><Link to={item.to}>{item.title}</Link></Heading>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
        <div>
          <Heading as="h2" id="words-these-docs-use">{translate({id: 'home.terms.title', message: 'Words these docs use'})}</Heading>
          <dl className={styles.terms}>
            {terms().map((term) => (
              <div key={term.id}>
                <dt id={`term-${term.id}`}><bdi>{term.term}</bdi></dt>
                <dd>{term.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={styles.whole}>
          <Heading as="h2" id="when-something-goes-wrong">{translate({id: 'home.fix.title', message: 'When something goes wrong'})}</Heading>
          <p>{translate({id: 'home.fix.lede', message: 'Start from what you see. Each line points to the part of the guides that covers it.'})}</p>
          <div className={styles.fixes}>
            {fixes().map((fix) => (
              <div key={fix.id}>
                <Heading as="h3" id={`fix-${fix.id}`}>
                  <Link to={fix.to}>{fix.title}</Link>
                </Heading>
                <p>
                  {fix.code ? <><code>{fix.code}</code>{' '}</> : null}
                  {fix.body}
                </p>
              </div>
            ))}
          </div>
          <More to="/how-to/troubleshooting"><Translate id="home.fix.more">The full troubleshooting guide</Translate></More>
        </div>
      </div>
    </section>
  );
}
