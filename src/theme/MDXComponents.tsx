import React, { type ComponentProps, type ReactNode } from 'react';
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

export default { ...MDXComponents, td: MDXTd };
