#!/usr/bin/env node
/**
 * Last build step of a public site: fills what seo/project.seo.json knows and the built pages lack.
 *
 *   node seo/finish.mjs <build folder> <product|docs>
 *
 * It only adds. A tag, JSON-LD type or file the build already makes is left as it is, except that the app node
 * takes its description and missing fields from the facts file. Visible words are never added here: they belong
 * in the product's own pages. The same file in every Zaions site, version 1.1.3.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const [folder, kind = 'product'] = process.argv.slice(2);
if (!folder || !existsSync(folder)) throw new Error(`seo finish: no build folder at ${folder}`);
const facts = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'project.seo.json'), 'utf8'));
const site = facts.sites[kind];
const origin = site.origin.replace(/\/$/, '');
const absolute = (path, base = origin) => new URL(path, `${base}/`).href;
const home = (facts.sites.product ?? site).origin.replace(/\/$/, '');
const image = facts.images?.og ? absolute(facts.images.og, home) : undefined;

const author = { '@type': 'Person', '@id': 'https://aoneahsan.com/#person', name: facts.author.name, url: facts.author.url, sameAs: facts.author.sameAs };
const publisher = { '@type': 'Organization', '@id': 'https://zaions.com/#org', name: facts.publisher.name, url: facts.publisher.url, logo: facts.publisher.logo };
const APP = ['SoftwareApplication', 'WebApplication', 'MobileApplication', 'VideoGame', 'Game'];

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unescape = (text) => text.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const INLINE = /<\/?(?:a|abbr|b|bdi|bdo|cite|code|data|dfn|em|i|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var)\b[^>]*>/gi;
const words = (html) => unescape(html.replace(INLINE, '').replace(/<[^>]+>/g, ' ')).replace(/[\u200b\ufeff]/g, '').replace(/[^\S\u00a0\u2009\u202f]+/g, ' ').trim(); // typographic spaces kept (1.1.3)
const script = (node) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...node }).replace(/</g, '\\u003c')}</script>`;

/** Date a docs page was first committed, read from the route list Docusaurus leaves behind. */
function firstDates() {
  const root = '.docusaurus/docusaurus-plugin-content-docs';
  const out = new Map();
  if (kind !== 'docs' || !existsSync(root)) return out;
  const born = new Map();
  try {
    const log = execFileSync('git', ['log', '--diff-filter=A', '--format=@%cs', '--name-only'], { encoding: 'utf8', maxBuffer: 2 ** 28 });
    let day = '';
    for (const line of log.split('\n')) { if (line[0] === '@') day = line.slice(1); else if (line) born.set(line, day); }
  } catch { return out; }
  for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.json'))) {
    const doc = JSON.parse(readFileSync(join(root, file), 'utf8'));
    if (doc?.permalink && doc?.source) out.set(doc.permalink.replace(/\/$/, '') || '/', born.get(doc.source.replace('@site/', '')));
  }
  return out;
}

const sitemap = existsSync(join(folder, 'sitemap.xml')) ? readFileSync(join(folder, 'sitemap.xml'), 'utf8') : '';
const changed = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map((m) => [m[1].trim(), (m[2].match(/<lastmod>([^<]+)/) ?? [])[1]?.slice(0, 10)]));
const born = firstDates();
const pages = [];
for (const name of readdirSync(folder, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(folder, name), 'utf8');
  const canonical = (html.match(/<link\b[^>]*rel=["']?canonical["']?[^>]*>/i)?.[0].match(/href=["']?([^"'\s>]+)/i) ?? [])[1];
  if (!canonical?.startsWith(origin) || /http-equiv=["']?refresh/i.test(html) || /<meta[^>]+name=["']?robots["']?[^>]+noindex/i.test(html) || /(^|\/)404\.html$/.test(name)) continue;
  const path = new URL(canonical).pathname.replace(/\/$/, '') || '/';
  pages.push({ name, html, canonical, path, heading: words((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ?? ['', ''])[1]) });
}
const byPath = new Map(pages.map((p) => [p.path, p]));
/** The public home: `/`, or the page the facts name (`pages.home`, e.g. AchatAI's `/about`). 1.1.2 */
const homePath = kind === 'product' ? (facts.pages?.home ?? '/').replace(/\/$/, '') || '/' : '/';

/** Completes the app node and Product images inside an existing JSON-LD value. */
function complete(node, page) {
  if (Array.isArray(node)) { node.forEach((n) => complete(n, page)); return node; }
  if (!node || typeof node !== 'object') return node;
  const types = [node['@type']].flat();
  if (types.includes('Product') && !node.image && image) node.image = image;
  if (kind === 'docs' && types.some((t) => ['Article', 'TechArticle', 'NewsArticle'].includes(t))) {
    const modified = changed.get(page.canonical) ?? facts.lastReviewed;
    if (!node.datePublished) node.datePublished = born.get(page.path) ?? site.publishedOn ?? node.dateModified ?? modified;
    if (!node.dateModified || node.dateModified < modified) node.dateModified = modified;
    if (!node.author) node.author = author;
  }
  if (page.path === homePath && kind === 'product' && types.some((t) => APP.includes(t)) && (node.name === facts.name || facts.alternateNames?.includes(node.name))) {
    node.name = facts.name;
    node.description = facts.definition;
    const known = {
      applicationCategory: facts.category, operatingSystem: facts.platforms.join(', '), image, screenshot: facts.images?.screenshots?.map((s) => absolute(s, home)), author, publisher,
      datePublished: facts.releaseDate, dateModified: changed.get(page.canonical) ?? facts.lastReviewed, softwareVersion: facts.version || undefined,
      downloadUrl: facts.pages?.download ? absolute(facts.pages.download, home) : undefined,
    };
    for (const [key, value] of Object.entries(known)) if (node[key] === undefined && value !== undefined && value.length !== 0) node[key] = value;
  }
  Object.values(node).forEach((value) => complete(value, page));
  return node;
}

function trail(page) {
  const steps = page.path.split('/').filter(Boolean);
  const items = [{ name: facts.name, item: `${origin}/` }];
  steps.forEach((_, i) => { const p = byPath.get(`/${steps.slice(0, i + 1).join('/')}`); if (p?.heading) items.push({ name: p.heading, item: p.canonical }); });
  return items.length > 1 ? { '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, ...it })) } : null;
}

const FAQ_HEADING = /^(faq|frequently asked questions|questions)\b|questions people ask|common questions/i;

/** Questions and answers a visible questions section already shows, word for word; null when there are none. */
function questions(html) {
  const flat = html.replace(/<a\b[^>]*hash-link[^>]*>[\s\S]*?<\/a>/gi, '').replace(/<(script|style|svg|nav|footer)\b[\s\S]*?<\/\1>/gi, '');
  /* Every heading that reads like a questions section is tried in order; the first that holds questions wins. A page can
     open a section called "Questions worth asking back." that holds none before its real "Questions." (1.1.1). */
  for (const open of [...flat.matchAll(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].filter((m) => FAQ_HEADING.test(words(m[2])))) {
    const found = sectionQuestions(flat, open);
    if (found.length) return { '@type': 'FAQPage', mainEntity: found.map((q) => ({ '@type': 'Question', name: q.name, acceptedAnswer: { '@type': 'Answer', text: q.text } })) };
  }
  return null;
}

/** The questions and answers under one heading, up to the next heading of its level or higher. */
function sectionQuestions(flat, open) {
  const level = Number(open[1]);
  const rest = flat.slice(open.index + open[0].length);
  const stop = level === 1 ? -1 : rest.search(new RegExp(`<h[1-${level}]\\b|</main>|</article>`, 'i'));
  const section = stop < 0 ? rest.replace(/<\/(main|article)>[\s\S]*/i, '') : rest.slice(0, stop);
  const found = [
    ...[...section.matchAll(/<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)],
    ...[...section.matchAll(/<h[2-5]\b[^>]*>([\s\S]*?)<\/h[2-5]>([\s\S]*?)(?=<h[1-5]\b|$)/gi)],
    ...[...section.matchAll(/<(?:p|dt)\b[^>]*>\s*(?:<strong>)?([^<]*\?)(?:<\/strong>)?\s*(?:<\/p>|<\/dt>|<br\s*\/?>)([\s\S]*?)(?=<(?:p|dt)\b[^>]*>\s*(?:<strong>)?[^<]*\?|$)/gi)],
  ].map((m) => ({ name: words(m[1]), text: words(m[2]).replace(/[ \t\r\n]+([,.?!;:)])/g, '$1') })).filter((q) => q.name.endsWith('?') && q.text);
  return found.filter((q, i) => found.findIndex((o) => o.name === q.name) === i);
}

const count = { pages: 0, files: 0 };
const lost = join(folder, '404.html');
if (existsSync(lost)) {
  const html = readFileSync(lost, 'utf8');
  const bare = html.replace(/<meta\b[^>]*name=["']?robots["'\s][^>]*>/gi, '').replace(/<\/head>/i, '<meta name="robots" content="noindex"></head>');
  const robots = html.match(/<meta\b[^>]*name=["']?robots["'\s][^>]*>/gi) ?? [];
  if (robots.length !== 1 || !/noindex/i.test(robots[0])) writeFileSync(lost, bare);
}
for (const page of pages) {
  let { html } = page;
  html = html.replace(/(<script\b[^>]*ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi, (all, open, body, close) => {
    const before = JSON.parse(body);
    const after = JSON.stringify(complete(structuredClone(before), page));
    return after === JSON.stringify(before) ? all : open + after.replace(/</g, '\\u003c') + close;
  });
  const head = html.slice(0, html.search(/<\/head>/i));
  const lacks = (pattern) => !pattern.test(head);
  const has = (type) => new RegExp(`"@type":\\s*(\\[[^\\]]*)?"${type}"`).test(html);
  const add = [];
  const file = (path) => path && existsSync(join(folder, path));
  if (lacks(/property=["']?og:site_name/i)) add.push(`<meta property="og:site_name" content="${escape(kind === 'docs' ? `${facts.name} Docs` : facts.name)}">`);
  if (lacks(/name=["']?author["'\s]/i)) add.push(`<meta name="author" content="${escape(facts.author.name)}">`);
  if (lacks(/name=["']?theme-color/i) && facts.themeColor) add.push(`<meta name="theme-color" content="${facts.themeColor}">`);
  if (lacks(/rel=["']?apple-touch-icon/i) && file(site.touchIcon)) add.push(`<link rel="apple-touch-icon" href="${site.touchIcon}">`);
  if (lacks(/rel=["']?manifest/i) && file(site.touchIcon)) add.push('<link rel="manifest" href="/site.webmanifest">');
  if (lacks(/href=["']?\/llms\.txt/i)) add.push('<link rel="alternate" type="text/plain" title="Summary for AI assistants" href="/llms.txt">');
  if (page.path !== '/' && !has('BreadcrumbList')) { const t = trail(page); if (t) add.push(script(t)); }
  if (!has('FAQPage')) { const asked = questions(html); if (asked) add.push(script(asked)); }
  if (kind === 'docs' && html.includes('theme-doc-markdown') && !/"@type":\s*"(Tech|News)?Article"|"BlogPosting"|"HowTo"/.test(html)) {
    const modified = changed.get(page.canonical) ?? facts.lastReviewed;
    add.push(script({ '@type': 'TechArticle', headline: page.heading, url: page.canonical, inLanguage: (html.match(/<html[^>]*\blang=["']?([\w-]+)/i) ?? [])[1] ?? 'en', image, datePublished: born.get(page.path) ?? site.publishedOn ?? modified, dateModified: modified, author, publisher }));
  }
  if (add.length) html = html.replace(/<\/head>/i, `${add.join('')}</head>`);
  {
    const taken = new Set([...html.matchAll(/\bid=["']?([^"'\s>]+)/g)].map((m) => m[1]));
    html = html.replace(/<h([23])\b(?![^>]*\sid=)([^>]*)>([\s\S]*?)<\/h\1>/gi, (all, level, rest, inner) => {
      const base = words(inner).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60);
      if (!base) return all;
      let id = base;
      for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
      taken.add(id);
      return `<h${level} id="${id}"${rest}>${inner}</h${level}>`;
    });
  }
  if (html !== page.html) { writeFileSync(join(folder, page.name), html); count.pages += 1; }
}

const write = (name, text) => {
  const to = join(folder, name);
  if (existsSync(to)) return;
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  count.files += 1;
};
const nextYear = new Date(Date.now() + 360 * 864e5).toISOString().replace(/\.\d+Z/, 'Z');
write('.well-known/security.txt', `Contact: https://aoneahsan.com/contact/\nExpires: ${nextYear}\nPreferred-Languages: en\nCanonical: ${origin}/.well-known/security.txt\n`);
if (site.touchIcon && existsSync(join(folder, site.touchIcon)) && pages[0] && !/rel=["']?manifest/i.test(pages[0].html)) write('site.webmanifest', `${JSON.stringify({ name: kind === 'docs' ? `${facts.name} Docs` : facts.name, short_name: facts.name, start_url: '/', display: 'browser', theme_color: facts.themeColor, background_color: facts.themeColor, icons: [{ src: site.touchIcon, type: 'image/png', sizes: site.touchIconSize ?? '180x180' }] })}\n`);

/** Readable Markdown of one page's own content. */
function markdown(page) {
  const body = (page.html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ?? page.html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i) ?? ['', ''])[1];
  const text = body.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript|template|nav|form|button)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<h1\b[\s\S]*?<\/h1>/i, ' ')
    .replace(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Number(n))} ${words(t)}\n\n`)
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, t) => `\n\n\`\`\`\n${unescape(t.replace(/<br\s*\/?>|<\/div>/gi, '\n').replace(/<[^>]+>/g, '')).trim()}\n\`\`\`\n\n`)
    .replace(/<li\b[^>]*>/gi, '\n- ').replace(/<\/t[dh]>/gi, ' | ').replace(/<\/(p|div|tr|ul|ol|table|section|dt|dd|summary|details)>|<br\s*\/?>/gi, '\n');
  return unescape(text.replace(/<(?!!)[^>]+>/g, ' ')).replace(/[ \t\u200b]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const prefix = new Set((site.locales ?? facts.locales ?? ['en']).slice(1).map((l) => l.toLowerCase()));
const own = pages.filter((p) => !prefix.has(p.path.split('/')[1]?.toLowerCase())).sort((a, b) => Number(b.path === homePath) - Number(a.path === homePath) || a.path.localeCompare(b.path));
const pagesText = (list) => list.map((p) => `# ${p.heading}\n\nSource: ${p.canonical}\n\n${markdown(p)}`).join('\n\n---\n\n').slice(0, 900000);
const readable = own.filter((p) => !/^\/(tags|search|sitemap|feed)/.test(p.path));
const full = join(folder, 'llms-full.txt');
if (existsSync(full)) {
  const given = readFileSync(full, 'utf8');
  const missing = readable.filter((p) => !given.includes(`\nSource: ${p.canonical}\n`) && !given.includes(`\nURL: ${p.canonical}\n`));
  if (missing.length) writeFileSync(full, `${given.trimEnd()}\n\n---\n\n${pagesText(missing)}\n`);
} else write('llms-full.txt', `# ${kind === 'docs' ? `${facts.name} docs` : facts.name}\n\n> ${facts.definition}\n\n${pagesText(readable)}\n`);
console.log(`seo finish: ${count.pages} of ${pages.length} pages completed, ${count.files} files added in ${relative(process.cwd(), folder) || '.'}`);
