/* 9.129.0: the public site as a folder, for Cloudflare (Workers with static assets, wrangler.jsonc). Vercel does not need this: it reads vercel.json and .vercelignore.
     node tools/build-site.mjs            writes dist/ (never commit it)
   What goes in: every file that .vercelignore does not keep out. What comes with it, made from vercel.json so there is one list for both:
     dist/_headers     the cache rules, and four safety headers on every page
     dist/_redirects   the short addresses (/gift, /buy/pro, /l/<code> ...). html_handling is "none" in wrangler.jsonc: /app.html stays /app.html, so installed
                       apps, old links and the service worker keep working; "/" is index.html by a rule here.
   Test: node tests/site_build.test.mjs */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'dist'), MAX = 25 * 1024 * 1024;

/* .vercelignore, the part of the syntax that file uses: "dir/", "/lc[0-9]*.js", "name" */
export function ignore(text) {
  const rules = text.split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#').map((l) => {
    const dir = l.endsWith('/'), top = l.startsWith('/'), p = l.replace(/^\/|\/$/g, '').replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '[^/]*');
    return new RegExp((top ? '^' : '(^|/)') + p + (dir ? '/' : '(/|$)'));
  });
  return (path) => rules.some((r) => r.test(path));
}
/* "/(a\\.html|b\\.js)" and "/engine/(.*)" as Cloudflare paths */
export function paths(source) {
  const m = /^\/\(([^()*]+)\)$/.exec(source);
  if (m) return m[1].split('|').map((x) => '/' + x.replace(/\\/g, ''));
  return [source.replace(/\(\.\*\)/g, '*').replace(/\\/g, '')];
}
export function headersFile(v) {
  const out = ['/*', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin', "  Content-Security-Policy: frame-ancestors 'self'", '  Strict-Transport-Security: max-age=31536000'];
  for (const h of v.headers || []) for (const p of paths(h.source)) { out.push(p); for (const x of h.headers) out.push('  ' + x.key + ': ' + x.value); }
  return out.join('\n') + '\n';
}
/* 9.135.0: the rules without a star first, and never two rules with a star that fit the same address. Seen live on 26 Dec 2026: Cloudflare keeps the rules with a star
   sorted by name, not in the order of this file, so "/learn/*" won from "/learn/openings/*" and every lesson showed the general title and picture in a chat */
/* 9.142.0: "/guide/:slug" -> "/guide/:slug.html" is one rule per page here. Seen live on 1 Jan 2027: as "/guide/*" with the literal ":slug" in the address behind it, every
   guide page sent the browser round in circles (ERR_TOO_MANY_REDIRECTS). pages(dir) gives the names of the .html files in that folder of dist/ */
export function redirectsFile(v, lessons = [], pages = () => []) {
  const plain = ['/ /index.html 200'], star = [];
  const add = (from, rest) => { const line = from + ' ' + rest, L = from.includes('*') ? star : plain; if (!L.includes(line)) L.push(line); };
  /* 9.139.0 (LC203): /start, /start/ig, /start/tt/<code> ... the one link for everybody is a copy of the same page with its own title and picture */
  for (const k of lessons) { const at = k === 'start' ? '/start' : `/learn/${k}`; add(at, `/learn-${k}.html 200`); add(`${at}/*`, `/learn-${k}.html 200`); }
  /* 9.142.0: a friend's puzzle (/p/<code> sends people to /learn/friend/<code>): the lessons have a rule of their own, this one was forgotten, a 404 on Cloudflare */
  if (lessons.length) add('/learn/friend/*', '/learn.html 200');
  for (const r of v.redirects || []) add(r.source, r.destination + ' ' + (r.permanent ? 308 : 307));
  /* "/l/:code" and "/l/:code/:rest*" are one rule here (/l/*); "/r/:rest*" has only the second form: until 25 Dec 2026 it was left out, a 404 on Cloudflare */
  for (const r of v.rewrites || []) { const own = /^(\/[\w/-]+\/):(\w+)$/.exec(r.source); if (own && r.destination === own[1] + ':' + own[2] + '.html') { for (const n of pages(own[1])) add(own[1] + n, own[1] + n + '.html 200'); continue; }
    const from = r.source.replace(/(\/:\w+)*\/:\w+\*?$/, '/*'); if (/^\/start(\/\*)?$/.test(from) && lessons.includes('start')) continue; if (from === '/learn/*' && lessons.length) add('/learn/', r.destination + ' 200'); else add(from, r.destination + ' 200'); }
  return plain.concat(star).join('\n') + '\n';
}
/* 9.134.0 (LC187): a link to a free lesson shows that lesson's own question and position in Instagram, WhatsApp and Messenger. Those apps read only the head of
   the page, so every lesson gets a copy of learn.html with its own title, text and picture (from data/learn/<kind>.json) */
export function lessonPages(out) {
  const dir = join(out, 'data', 'learn'); if (!existsSync(dir) || !existsSync(join(out, 'learn.html'))) return [];
  const page = readFileSync(join(out, 'learn.html'), 'utf8'), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return readdirSync(dir).filter((f) => /^[a-z]+\.json$/.test(f)).map((f) => {
    const L = JSON.parse(readFileSync(join(dir, f), 'utf8')), k = L.kind, set = (h, prop, v) => h.replace(new RegExp(`(<meta (?:property|name)="${prop}" content=")[^"]*`), (_, a) => a + esc(v));
    const url = 'https://lanckrietchess.com' + (k === 'start' ? '/start' : `/learn/${k}`);
    let h = page.replace(/<title>[^<]*<\/title>/, `<title>${esc(L.title)} · ${k === 'start' ? 'Kyenzo' : 'free lesson by Kyenzo'}</title>`);
    h = set(set(set(set(set(h, 'og:title', L.og[0]), 'og:description', L.og[1]), 'description', L.og[1]), 'og:image', `https://lanckrietchess.com/assets/og/learn-${k}.jpg?v=1`), 'og:url', url).replace(/(<link rel="canonical" href=")[^"]*/, (_, b) => b + url);
    writeFileSync(join(out, `learn-${k}.html`), h); return k;
  });
}
export function build(out = OUT) {
  const skip = ignore(readFileSync(join(ROOT, '.vercelignore'), 'utf8')), files = [];
  const own = /^(\.git|\.github|\.claude|node_modules|dist|\.wrangler|\.vercel)(\/|$)|^\.(vercelignore|gitignore|gitattributes|assetsignore)$|^(vercel|package|package-lock|wrangler)\.jsonc?$|(^|\/)(node_modules|__pycache__)(\/|$)/;
  (function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n), r = relative(ROOT, p).replace(/\\/g, '/'); if (own.test(r) || skip(r) || skip(r + '/')) continue; if (statSync(p).isDirectory()) walk(p); else files.push(r); } })(ROOT);
  if (existsSync(out)) rmSync(out, { recursive: true });
  let bytes = 0;
  for (const f of files) { const s = statSync(join(ROOT, f)).size; if (s > MAX) throw new Error(f + ' is larger than 25 MB: Cloudflare refuses it'); mkdirSync(dirname(join(out, f)), { recursive: true });
    /* 9.138.0: the course file and the data files go out without their line breaks and spaces: a fifth less to download, the same content */
    if (f === 'content.json' || /^data\/.*\.json$/.test(f)) { const t = JSON.stringify(JSON.parse(readFileSync(join(ROOT, f), 'utf8'))); writeFileSync(join(out, f), t); bytes += Buffer.byteLength(t); continue; }
    bytes += s; copyFileSync(join(ROOT, f), join(out, f)); }
  const v = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  const lessons = lessonPages(out);
  writeFileSync(join(out, '_headers'), headersFile(v)); writeFileSync(join(out, '_redirects'), redirectsFile(v, lessons, (d) => existsSync(join(out, d)) ? readdirSync(join(out, d)).filter((n) => n.endsWith('.html') && n !== 'index.html').map((n) => n.slice(0, -5)).sort() : []));
  return { files, bytes };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const r = build(); console.log(r.files.length + ' files, ' + (r.bytes / 1048576).toFixed(1) + ' MB in dist/'); }
