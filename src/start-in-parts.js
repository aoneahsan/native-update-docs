/**
 * The browser's entry (plugins/start-in-parts.ts). Docusaurus runs its whole main script as one task, long enough to
 * hold up a tap on a mid-range phone. Here its large libraries run one at a time, with a turn for the visitor after each,
 * and Docusaurus's own entry last. `eager` keeps every part in the main file, so nothing more is downloaded.
 *
 * A part must bring no CSS: the stylesheet's order follows the imports, and Docusaurus's entry sets that order.
 */
const PARTS = [
  () => import(/* webpackMode: "eager" */ 'react-dom/client'),
  () => import(/* webpackMode: "eager" */ 'react-router-dom'),
  () => import(/* webpackMode: "eager" */ 'react-helmet-async'),
  () => import(/* webpackMode: "eager" */ '@generated/routes'),
  () => import(/* webpackMode: "eager" */ '@generated/docusaurus.config'),
  () => import(/* webpackMode: "eager" */ '@docusaurus/core/lib/client/clientEntry.js'),
];

/** Resolves in a task of its own. A message isn't held back the way a zero timeout is. */
const turn = () =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

(async () => {
  // The build looks for this name in the main script (plugins/start-in-parts.ts).
  performance.mark('nu:first-part');
  for (const part of PARTS) {
    await part();
    await turn();
  }
})();
