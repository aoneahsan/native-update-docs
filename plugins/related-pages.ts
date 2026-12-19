import type { LoadedContent as DocsContent } from '@docusaurus/plugin-content-docs';
import type { LoadContext, Plugin } from '@docusaurus/types';

/**
 * Links between docs pages that are in the served HTML. A collapsed sidebar category is not drawn until a reader opens
 * it, so a page inside one had only its previous and next page linking to it. From the sidebar's order this plugin gives:
 * - every doc its related pages: the ones that follow it in its own category, round to the start, then the ones of the
 *   category around it, so each page links {@link RELATED} others and is linked by as many;
 * - `/reference` the list of every SDK and CLI page, by section (src/components/ReferenceIndex).
 * A page added to sidebars.ts joins both without an edit here.
 */

/** How many related pages a doc shows. */
const RELATED = 5;

/** What `usePluginData('related-pages')` returns: each doc's address and title, and which docs it links, by position. */
export interface RelatedPagesData {
  readonly pages: readonly { readonly permalink: string; readonly title: string }[];
  readonly related: Readonly<Record<string, readonly number[]>>;
}

/** One section of the reference: a sidebar category that holds pages, and those pages. */
export interface ReferenceSection {
  readonly label: string;
  readonly pages: readonly { readonly permalink: string; readonly title: string; readonly description: string }[];
}

type DocsVersion = DocsContent['loadedVersions'][number];
type SidebarItem = DocsVersion['sidebars'][string][number];
type Category = Extract<SidebarItem, { type: 'category' }>;

/** The doc ids a category lists: its index page first, then its pages, nested categories included. */
function idsIn(category: Category): string[] {
  const own = category.link?.type === 'doc' ? [category.link.id] : [];
  return [...own, ...category.items.flatMap((item) => (item.type === 'doc' ? [item.id] : item.type === 'category' ? idsIn(item) : []))];
}

/** The ids after `id` in the list, then the ones before it. */
function after(ids: readonly string[], id: string): string[] {
  const at = ids.indexOf(id);
  return [...ids.slice(at + 1), ...ids.slice(0, at)];
}

/**
 * Each doc's related docs.
 *
 * @param sidebar - the sidebar's items
 * @returns by doc id, up to {@link RELATED} other ids, the nearest category's first
 */
export function relatedIds(sidebar: readonly SidebarItem[]): Map<string, string[]> {
  const related = new Map<string, string[]>();
  const whole = sidebar.flatMap((item) => (item.type === 'doc' ? [item.id] : item.type === 'category' ? idsIn(item) : []));
  const visit = (items: readonly SidebarItem[], around: readonly (readonly string[])[]): void => {
    for (const item of items) {
      if (item.type === 'category') {
        const inside = [idsIn(item), ...around];
        if (item.link?.type === 'doc') related.set(item.link.id, pick(item.link.id, inside));
        visit(item.items, inside);
      } else if (item.type === 'doc') related.set(item.id, pick(item.id, around));
    }
  };
  const pick = (id: string, lists: readonly (readonly string[])[]): string[] =>
    [...new Set(lists.flatMap((ids) => after(ids, id)))].filter((other) => other !== id).slice(0, RELATED);
  visit(sidebar, [whole]);
  return related;
}

/**
 * The reference, section by section: each category whose own pages all live under `reference/`.
 *
 * @param version - the docs version the site shows
 * @returns the sections in sidebar order
 */
export function referenceSections(version: DocsVersion): ReferenceSection[] {
  const docs = new Map(version.docs.map((doc) => [doc.id, doc]));
  const sections: ReferenceSection[] = [];
  const visit = (items: readonly SidebarItem[]): void => {
    for (const item of items) {
      if (item.type !== 'category') continue;
      const ids = item.items.flatMap((child) => (child.type === 'doc' ? [child.id] : []));
      if (ids.length > 0 && ids.every((id) => id.startsWith('reference/'))) {
        sections.push({
          label: item.label,
          pages: ids.flatMap((id) => {
            const doc = docs.get(id);
            return doc ? [{ permalink: doc.permalink, title: doc.title, description: doc.description }] : [];
          }),
        });
      }
      visit(item.items);
    }
  };
  for (const sidebar of Object.values(version.sidebars)) visit(sidebar);
  return sections;
}

/**
 * The plugin.
 *
 * @param _context - Docusaurus's load context
 * @returns the plugin
 * @throws at load, when a published doc is in no sidebar, since nothing would link it
 */
export default function relatedPages(_context: LoadContext): Plugin {
  return {
    name: 'related-pages',

    async allContentLoaded({ allContent, actions }) {
      const docs = allContent['docusaurus-plugin-content-docs']?.['default'] as DocsContent | undefined;
      const version = docs?.loadedVersions.find((loaded) => loaded.isLast) ?? docs?.loadedVersions[0];
      if (!version) throw new Error('related-pages: the docs plugin must be on.');
      const related = relatedIds(Object.values(version.sidebars).flat());
      const listed = version.docs.filter((doc) => !doc.unlisted);
      const lost = listed.filter((doc) => !related.has(doc.id)).map((doc) => doc.id);
      if (lost.length > 0) throw new Error(`related-pages: add to sidebars.ts, or no page links it: ${lost.join(', ')}`);
      const position = new Map(listed.map((doc, index) => [doc.id, index]));
      const data: RelatedPagesData = {
        pages: listed.map(({ permalink, title }) => ({ permalink, title })),
        related: Object.fromEntries(listed.map((doc) => [doc.id, (related.get(doc.id) ?? []).flatMap((id) => position.get(id) ?? [])])),
      };
      actions.setGlobalData(data);
      await actions.createData('reference.json', JSON.stringify(referenceSections(version)));
    },
  };
}
