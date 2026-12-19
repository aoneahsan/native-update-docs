import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import sections from '@generated/related-pages/default/reference.json';

/** Every SDK and CLI reference page, by section, each with its own one-line description. */
export default function ReferenceIndex(): ReactNode {
  return (
    <>
      {sections.map((section) => (
        <section key={section.label}>
          <Heading as="h2">{section.label}</Heading>
          <dl>
            {section.pages.map((page) => (
              <div key={page.permalink} style={{ marginBottom: '0.75rem' }}>
                <dt>
                  <Link to={page.permalink}>{page.title}</Link>
                </dt>
                <dd style={{ marginInlineStart: 0 }}>{page.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}
