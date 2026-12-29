// Who may list the walk in search results: https://und.tours and nobody else.
// The same files are served from workers.dev and from every preview link, so
// those are told apart by address, in the headers. A build made for any other
// address (SITE_URL) is kept out altogether.
export const home='https://und.tours';
export const listed=site=>new URL(site).origin===home;
export const robotsMeta=site=>listed(site)?'':'<meta name="robots" content="noindex">';
// Header rules, in Cloudflare's _headers form. A name in the host stops at a dot, so
// this covers name.account.workers.dev and version-name.account.workers.dev.
export const robotsRules=site=>listed(site)?`https://:worker.:account.workers.dev/*
  X-Robots-Tag: noindex
`:`/*
  X-Robots-Tag: noindex
`;
// Nothing is closed to crawlers. An address that must stay out of search has to be
// readable too, or its noindex would never be seen.
export const robotsTxt='User-agent: *\nAllow: /\n';
