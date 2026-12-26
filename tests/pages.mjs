// Crawls a running build: BASE_URL=http://localhost:3100 npm run test:pages (add LIVE=1 for a production build)
import assert from 'node:assert/strict';
import { price, terms } from '../lib/offer.ts';
const base = process.env.BASE_URL || 'http://localhost:3000', site = 'https://agentixsquad.com';
const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const get = async (p) => { const r = await fetch(base + p, { redirect: 'manual' }); return { status: r.status, headers: r.headers, html: await r.text() }; };
const one = (h, re, what) => { const m = [...h.matchAll(re)]; assert.equal(m.length, 1, `${what}: expected 1, found ${m.length}`); return m[0][1]; };

const sitemap = [...(await get('/sitemap.xml')).html.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
assert(sitemap.length >= 8);
const titles = new Set(), descriptions = new Set(), links = new Map(), ids = new Map();
async function visit(path, index) {
  const { status, html } = await get(path);
  assert.equal(status, 200, path);
  one(html, /<h1[^>]*>([\s\S]*?)<\/h1>/g, `${path} h1`);
  const title = one(html.split('</head>')[0], /<title>(.*?)<\/title>/g, `${path} title`), description = one(html, /<meta name="description" content="(.*?)"/g, `${path} description`);
  assert(!titles.has(title), `duplicate title ${title}`); titles.add(title);
  assert(!descriptions.has(description), `duplicate description on ${path}`); descriptions.add(description);
  if (index) {
    const url = path === '/' ? site : site + path;
    assert.equal(one(html, /<link rel="canonical" href="(.*?)"/g, `${path} canonical`), url);
    assert.equal(one(html, /<meta property="og:url" content="(.*?)"/g, `${path} og:url`), url);
    assert.doesNotMatch(html, /name="robots" content="noindex/);
  } else assert.match(html, /name="robots" content="noindex/, `${path} must be noindex`);
  assert.doesNotMatch(html, /FAQPage|HowTo|AggregateRating|SearchAction|"Product"|"Offer"/, `${path} schema allowlist`);
  // Heading levels never skip.
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  levels.forEach((l, i) => assert(i === 0 || l <= levels[i - 1] + 1, `${path}: h${levels[i - 1]} followed by h${l}`));
  for (const m of html.matchAll(/<a [^>]*href="([^"]*)"/g)) { assert(m[1] && m[1] !== '#', `${path} has a dead link`); if (m[1].startsWith('/') || m[1].startsWith('#')) links.set(m[1].startsWith('#') ? path + m[1] : m[1], path); }
  ids.set(path, new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])));
  // Any price or guarantee on the page is worded exactly as in lib/offer.ts.
  const t = text(html);
  assert.equal(t.split('$1,000').length, t.split(price).length, `${path} words the price differently`);
  return t;
}
const pages = Object.fromEntries(await Promise.all(sitemap.map(async (u) => { const p = u.slice(site.length) || '/'; return [p, await visit(p, true)]; })));
pages['/apply'] = await visit('/apply', false);
await visit('/login', false); await visit('/weekly', false); await visit('/set-password', false);

const must = { '/': ['billing', 'guarantee', 'cancellation', 'renewal', 'scholarship'], '/faq': ['billing', 'guarantee', 'cancellation', 'renewal', 'scholarship'], '/terms': ['billing', 'guarantee', 'cancellation', 'renewal', 'scholarship'], '/refund-policy': ['guarantee', 'cancellation', 'renewal'], '/scholarship': ['scholarship', 'scholarshipPromise', 'scholarshipLength'], '/apply': ['billing', 'guarantee', 'scholarship'] };
for (const [p, keys] of Object.entries(must)) for (const k of keys) assert(pages[p].includes(terms[k]), `${p} is missing the exact ${k} wording`);

for (const [href, from] of links) {
  const u = new URL(href, base), r = await get(u.pathname + u.search);
  assert(r.status < 400, `${from} links to ${href}: ${r.status}`);
  if (u.hash && ids.has(u.pathname)) assert(ids.get(u.pathname).has(u.hash.slice(1)), `${from} links to missing anchor ${href}`);
}
// Addresses of the previous design still land somewhere useful.
for (const id of ['network', 'learning', 'plans', 'approach', 'faq', 'apply']) assert(ids.get('/').has(id), `old anchor /#${id}`);

assert.match((await get('/apply?path=annual')).html, /Applying for: (<!-- -->)?<strong>Annual plan/);
assert.match((await get('/apply?path=scholarship')).html, /Applying for: (<!-- -->)?<strong>Scholarship/);
assert.equal((await get('/no-such-page')).status, 404);
const robots = (await get('/robots.txt')).html; assert.match(robots, /Sitemap: https:\/\/agentixsquad\.com\/sitemap\.xml/); assert.doesNotMatch(robots, /Disallow: \/(\s|_next|images)/);
const robotsTag = (await get('/')).headers.get('x-robots-tag') || '';
if (process.env.LIVE) {
  assert.doesNotMatch(robotsTag, /noindex/, 'the live site must be indexed');
  for (const [p, t] of Object.entries(pages)) assert.doesNotMatch(t, /\[(VERIFY|PROOF COMING|DRAFT|HIDDEN)|\bfounder\b/i, `${p} shows a marker`);
} else assert.match(robotsTag, /noindex/, 'staging must not be indexed');
console.log(`Passed: ${ids.size} pages, ${links.size} internal links, titles, canonicals, headings, schema, trust wording, preselection.`);
