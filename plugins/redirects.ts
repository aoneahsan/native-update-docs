/** One old address and where it now leads. */
export interface Redirect {
  readonly from: string;
  readonly to: string;
}

// Generated tag pages were retired on 2026-12-08: each was a thin list page repeated in ten locales (SA-P32). Topic
// labels moved to `topics` front matter, which only the /sitemap cards read. Every old tag URL, in each locale's
// spelling, now points at the page that covered the topic.
const RETIRED_TAG_PAGES: Record<string, readonly string[]> = {
  '/developers': ['', 'developers', 'desarrolladores', 'desenvolvedores', 'developpeurs', '开发者'],
  '/developers/api': ['api', 'openapi'],
  '/developers/access-tokens': [
    'access-tokens', 'tokens-de-acceso', 'tokens-de-acesso', 'app-keys', 'claves-de-aplicacion', 'chaves-de-aplicativo',
    'security', 'seguridad', 'seguranca',
  ],
  '/developers/assistants': ['mcp', 'ai', 'ia', 'oauth'],
  '/developers/changelog': ['changelog', 'cambios', 'historico-de-alteracoes'],
  '/developers/webhooks': ['webhooks', 'webhook', 'standard-webhooks'],
  '/developers/two-step-sign-in': [
    '2-fa', 'two-step-sign-in', 'dos-pasos', 'inicio-de-sesion-en-dos-pasos', 'entrada-em-duas-etapas',
    'verificacao-em-duas-etapas',
  ],
};

/**
 * Every redirect the site serves (`@docusaurus/plugin-client-redirects`). A moved or deleted page gets its line here
 * in the same commit.
 *
 * @param blogPath - the release-notes blog's route, with its leading slash
 * @returns the redirects
 */
export function siteRedirects(blogPath: string): Redirect[] {
  return [
    // Pages removed or moved on 2026-10-26: the backend is a hosted service, not self-hostable.
    { from: '/backend/laravel-nova-self-host', to: '/backend/overview' },
    { from: '/backend/nova-admin-overview', to: '/backend/overview' },
    { from: '/tutorials/backend-first-walkthrough', to: '/tutorials/first-ota-update' },
    // The author's page is /about-developer since 2026-12-11.
    { from: '/about-the-author', to: '/about-developer' },
    ...Object.entries(RETIRED_TAG_PAGES).flatMap(([to, slugs]) =>
      slugs.map((slug) => ({ from: slug ? `/tags/${slug}` : '/tags', to }))),
    { from: `${blogPath}/tags`, to: blogPath },
    { from: `${blogPath}/tags/release`, to: blogPath },
  ];
}
