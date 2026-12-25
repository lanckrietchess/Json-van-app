#!/usr/bin/env node
/* Lanckriet Chess: the address that search engines, link previews and the legal pages name (one command).
     node tools/set-domain.mjs https://lanckrietchess.com [folder]
   9.129.0: the app itself needs nothing any more. Every page and every link the app makes already works on both addresses (window.__lcSite in LC87), the server uses the
   secret SITE_URL and the database setting app_url (owner function lc176_move). What is left is what a page says about itself:
     the <head> of every page (canonical, og:url, og:image, twitter:image, JSON-LD), sitemap.xml, robots.txt, and the link to the website in terms.html / privacy.html.
   Scripts are never touched: they hold both addresses on purpose. Running it twice changes nothing. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const OLD = 'https://lanckrietchesstrainerhub.vercel.app';   /* the live address since 9.26.0 */
export function switchPage(html, next, from) {
  from = from || OLD; let n = 0;
  const one = (s) => { const k = s.split(from).length - 1; n += k; return k ? s.split(from).join(next) : s; };
  html = html.replace(/<link\b[^>]*\brel="canonical"[^>]*>|<meta\b[^>]*\b(?:property|name)="(?:og|twitter):[a-z:_]+"[^>]*>|<script\b[^>]*\btype="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, one);
  /* the website named in the text of a legal page: the link and the words in it */
  html = html.replace(/<a href="([^"]*)">([^<]*)<\/a>/g, (m, h, t) => { const a = from.replace(/^https:\/\//, ''), b = next.replace(/^https:\/\//, ''); if (!(h === from + '/' && t.trim() === a)) return m; n++; return `<a href="${next}/">${b}</a>`; });
  return { html, n };
}
export function run(next, root, log) {
  let total = 0; const say = log || (() => {});
  for (const f of fs.readdirSync(root).filter((x) => x.endsWith('.html')).sort().concat(['sitemap.xml', 'robots.txt'])) {
    const p = path.join(root, f); if (!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p, 'utf8'); let r;
    if (f.endsWith('.html')) r = switchPage(s, next); else { const k = s.split(OLD).length - 1; r = { html: s.split(OLD).join(next), n: k }; }
    if (!r.n) continue; fs.writeFileSync(p, r.html); total += r.n; say(`  ${f}: ${r.n}`);
  }
  return total;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const next = String(process.argv[2] || '').replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(next)) { console.error('Usage: node tools/set-domain.mjs https://yourdomain.com [folder]   (https, no path)'); process.exit(1); }
  const n = run(next, path.resolve(process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..')), (x) => console.log(x));
  console.log(`${n} places now say ${next}`);
  console.log('Next: the secret SITE_URL of the Edge Functions, and  select public.lc176_move(\'' + next + '\');  in the database.');
}
