import React, { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import MDXComponents from '@theme-original/MDXComponents';

/**
 * A markdown table cell keeps the reading measure: a long description wraps at about 69 characters a line however wide
 * the docs column grows, and a short cell keeps its own width.
 */
function MDXTd({ children, ...props }: ComponentProps<'td'>): ReactNode {
  return (
    <td {...props}>
      <span className="nu-cell">{children}</span>
    </td>
  );
}

/** A table wider than the page scrolls inside itself; it takes keyboard focus then, so the arrow keys can move it. */
function MDXTable(props: ComponentProps<'table'>): ReactNode {
  const ref = useRef<HTMLTableElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const table = ref.current;
    if (!table) return undefined;
    const sizes = new ResizeObserver(() => setScrolls(table.scrollWidth > table.clientWidth + 1));
    // The rows too: a late font widens what is inside and leaves the table's own box as it was.
    [table, ...table.children].forEach((part) => sizes.observe(part));
    return () => sizes.disconnect();
  }, []);
  return <table {...props} ref={ref} tabIndex={scrolls ? 0 : undefined} />;
}

export default { ...MDXComponents, table: MDXTable, td: MDXTd };
