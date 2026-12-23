import { themes, type PrismTheme } from 'prism-react-renderer';

/**
 * GitHub's light and Dracula's dark code colours, with the shades too faint to read moved to at least 4.5:1 on the
 * code background (WCAG 1.4.3) and no part of a word faded (`android:` in XML was). The others stay as they are.
 */
function readable(theme: PrismTheme, swaps: Record<string, string>): PrismTheme {
  return {
    ...theme,
    styles: theme.styles.map((entry) => {
      const { opacity: _faded, ...style } = entry.style;
      const next = style.color ? swaps[style.color] : undefined;
      return { ...entry, style: next ? { ...style, color: next } : style };
    }),
  };
}

export const codeLight = readable(themes.github, {
  '#999988': '#6b6b5c',
  '#e3116c': '#c90f60',
  '#36acaa': '#1c7674',
  '#00a4db': '#0072a0',
  '#d73a49': '#c42b3a',
});

export const codeDark = readable(themes.dracula, { 'rgb(98, 114, 164)': '#97a3cc' });
