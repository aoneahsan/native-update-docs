import React, { type ComponentProps, type ReactNode } from 'react';
import { Prism } from 'prism-react-renderer';
import Content from '@theme-original/CodeBlock/Content';
import prismIncludeLanguages from '@theme/prism-include-languages';

// The extra languages register here, beside the code that uses them (plugins/highlighter-with-code.ts says why).
prismIncludeLanguages(Prism);

export default function CodeBlockContent(props: ComponentProps<typeof Content>): ReactNode {
  return <Content {...props} />;
}
