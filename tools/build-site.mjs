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
export function redirectsFile(v) {
  const out = ['/ /index.html 200'];
  for (const r of v.redirects || []) out.push(r.source + ' ' + r.destination + ' ' + (r.permanent ? 308 : 307));
  /* "/l/:code" and "/l/:code/:rest*" are one rule here (/l/*); "/r/:rest*" has only the second form: until 25 Dec 2026 it was left out, a 404 on Cloudflare */
  for (const r of v.rewrites || []) { const line = r.source.replace(/(\/:\w+)*\/:\w+\*?$/, '/*') + ' ' + r.destination + ' 200'; if (!out.includes(line)) out.push(line); }
  return out.join('\n') + '\n';
}
export function build(out = OUT) {
  const skip = ignore(readFileSync(join(ROOT, '.vercelignore'), 'utf8')), files = [];
  const own = /^(\.git|\.github|\.claude|node_modules|dist|\.wrangler|\.vercel)(\/|$)|^\.(vercelignore|gitignore|gitattributes|assetsignore)$|^(vercel|package|package-lock|wrangler)\.jsonc?$|(^|\/)(node_modules|__pycache__)(\/|$)/;
  (function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n), r = relative(ROOT, p).replace(/\\/g, '/'); if (own.test(r) || skip(r) || skip(r + '/')) continue; if (statSync(p).isDirectory()) walk(p); else files.push(r); } })(ROOT);
  if (existsSync(out)) rmSync(out, { recursive: true });
  let bytes = 0;
  for (const f of files) { const s = statSync(join(ROOT, f)).size; if (s > MAX) throw new Error(f + ' is larger than 25 MB: Cloudflare refuses it'); bytes += s; mkdirSync(dirname(join(out, f)), { recursive: true }); copyFileSync(join(ROOT, f), join(out, f)); }
  const v = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  writeFileSync(join(out, '_headers'), headersFile(v)); writeFileSync(join(out, '_redirects'), redirectsFile(v));
  return { files, bytes };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const r = build(); console.log(r.files.length + ' files, ' + (r.bytes / 1048576).toFixed(1) + ' MB in dist/'); }
