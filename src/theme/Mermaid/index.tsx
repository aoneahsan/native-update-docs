import React, { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import Mermaid from '@theme-original/Mermaid';

/** The last heading with an id above `node` on the page, or null when the diagram opens the page. */
function headingAbove(node: Element): Element | null {
  const headings = document.querySelectorAll('article :is(h1, h2, h3, h4)');
  return [...headings].filter((h) => h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1) ?? null;
}

/**
 * A diagram a screen reader can name: mermaid draws an SVG with no name, so it takes the heading it sits under, in the
 * language of the page. It draws late and again on a theme change, hence the observer.
 */
export default function NamedMermaid(props: ComponentProps<typeof Mermaid>): ReactNode {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = frame.current;
    if (!box) return undefined;
    const name = () => {
      const svg = box.querySelector('svg');
      const title = headingAbove(box)?.textContent?.replace(/[\s\u200B]+$/u, '');
      if (svg && title && svg.getAttribute('aria-label') !== title) svg.setAttribute('aria-label', title);
    };
    name();
    const drawn = new MutationObserver(name);
    drawn.observe(box, { childList: true, subtree: true });
    return () => drawn.disconnect();
  }, []);
  return (
    <div ref={frame}>
      <Mermaid {...props} />
    </div>
  );
}
