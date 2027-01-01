/* The site for Cloudflare (tools/build-site.mjs, wrangler.jsonc). Run: node tests/site_build.test.mjs
   Vercel serves the repository as it is, with vercel.json. Cloudflare serves the folder dist/ that the tool writes, with _headers and _redirects made from the
   same vercel.json. This test builds dist/ in a temporary folder and compares: every short address and every header of vercel.json is there, nothing private is. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {build} from '../tools/build-site.mjs'; import {run, OLD} from '../tools/set-domain.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let ok = 0, bad = 0;
const t = (name, a) => { if (a) ok++; else { bad++; console.log('FAIL', name); } };
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-site-'));
const B = build(OUT); console.log(B.files.length + ' files, ' + (B.bytes / 1048576).toFixed(1) + ' MB');
const has = f => fs.existsSync(path.join(OUT, f)), read = f => fs.readFileSync(path.join(OUT, f), 'utf8');
for (const f of ['index.html', 'app.html', 'sw.js', 'manifest.webmanifest', 'version.json', 'content.json', 'reset.html', '404.html', 'robots.txt', 'sitemap.xml', 'l.html', 'buy.html', 'gift.html', 'pro.html', 'newyear.html', 'race.html', 'kids.html', 'seniors.html', 'clubs.html', 'stage.html', 'privacy.html', 'terms.html', '.well-known/assetlinks.json', 'engine', 'data', 'assets', '_headers', '_redirects']) t('in the site: ' + f, has(f));
for (const f of ['sources', 'docs', 'sql', 'functions', 'arena', 'tests', 'tools', 'server', 'CLAUDE.md', 'HANDOFF.md', 'links.js', '.github', '.git', 'wrangler.jsonc', 'package.json', 'node_modules']) t('never in the site: ' + f, !has(f));
{ const a = fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8'), b = read('content.json'); t('the course file: the same content, without the spaces', b.length < a.length * .6 && JSON.stringify(JSON.parse(a)) === b); }
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')), R = read('_redirects').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.trim().split(/\s+/)), H = read('_headers');
/* the rule that takes an address, as Cloudflare does it (its own code, and seen live on 26 Dec 2026): the rules without a star up to the first star are looked up by
   name; everything after that is a rule with a pattern, and those are kept sorted by name, not in the order of the file */
const stars = R.findIndex(x => /[*]|:\w/.test(x[0])), fixed = stars < 0 ? R : R.slice(0, stars), pattern = stars < 0 ? [] : R.slice(stars).sort((a, b) => a[0] < b[0] ? -1 : 1);
const rule = a => fixed.find(x => x[0] === a) || pattern.find(x => new RegExp('^' + x[0].replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:\w+/g, '[^/]+') + '$').test(a));
const sample = src => src.replace(/:\w+\*/g, 'c/tom').replace(/:\w+/g, 'abc').replace(/\(\.\*\)/g, 'x');
for (const r of (V.rewrites || []).filter(r => !['/learn/:rest*', '/start', '/start/:rest*', '/guide/:slug'].includes(r.source))) { const x = rule(sample(r.source)); t('short address ' + sample(r.source) + ' -> ' + r.destination + ' (got ' + (x ? x.join(' ') : 'nothing') + ')', x && x[1].split('?')[0] === r.destination.split('?')[0] && x[2] === '200'); }
for (const r of V.redirects || []) { const x = rule(sample(r.source)); t('forward ' + sample(r.source) + ' (got ' + (x ? x.join(' ') : 'nothing') + ')', x && x[1] === r.destination && /^30[1278]$/.test(x[2])); }
for (const k of ['think', 'openings', 'plans', 'endgames', 'review', 'time']) for (const a of ['/learn/' + k, '/learn/' + k + '/tokEN-12']) t(a + ' opens the page with its own title and picture (got ' + ((rule(a) || [])[1]) + ')', (rule(a) || [])[1] === '/learn-' + k + '.html');
t('no address fits two rules with a star', pattern.every(x => pattern.filter(y => x[0].replace('*', 'a/b').startsWith(y[0].replace(/\*$/, ''))).length === 1));
t('every rule without a star stands before the first star', !pattern.some(x => !/[*]|:\w/.test(x[0])));
t('the front page', rule('/') && rule('/')[1] === '/index.html');
const values = new Set((V.headers || []).flatMap(h => h.headers.map(x => x.key.toLowerCase() + ': ' + x.value)));
const lower = H.split('\n').map(l => { const m = /^\s+([^:]+):\s*(.*)$/.exec(l); return m ? m[1].toLowerCase() + ': ' + m[2] : ''; });
for (const v of values) t('header ' + v.slice(0, 80), lower.includes(v));
const big = []; const walk = d => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (fs.statSync(p).size > 25 * 1024 * 1024) big.push(p); } }; walk(OUT);
t('no file above the 25 MB that Cloudflare takes: ' + big.join(', '), !big.length);
const W = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8'); t('wrangler.jsonc serves dist, shows our own 404 page and changes no address', /"directory"\s*:\s*"\.?\/?dist\/?"/.test(W) && /"not_found_handling"\s*:\s*"404-page"/.test(W) && /"html_handling"\s*:\s*"none"/.test(W));
/* the day the domain works: one command, and every page says the new address about itself. The scripts keep both addresses */
const NEW = 'https://lanckrietchess.com', heads = html => (html.match(/<link\b[^>]*rel="canonical"[^>]*>|<meta\b[^>]*(?:og|twitter):[a-z:]+"[^>]*>/g) || []).join('\n'), before = read('app.html').length;
const changed = run(NEW, OUT); t('every page says the new address (26 Dec 2026: done in the repository, so the command finds nothing more)', changed === 0 && read('index.html').includes('<link rel="canonical" href="' + NEW)); t('a second time changes nothing', run(NEW, OUT) === 0);
for (const f of fs.readdirSync(OUT).filter(x => x.endsWith('.html'))) t('the head of ' + f + ' names the new address only', !heads(read(f)).includes(OLD));
t('the map for search engines too', !read('sitemap.xml').includes(OLD) && read('sitemap.xml').includes(NEW + '/kids') && read('robots.txt').includes(NEW + '/sitemap.xml'));
for (const a of ['/start', '/start/ig', '/start/dm/tokEN-12']) t(a + ' opens the one link for everybody (got ' + ((rule(a) || [])[1]) + ')', (rule(a) || [])[1] === '/learn-start.html');
/* 9.142.0: seen live on 1 Jan 2027, every guide page sent the browser round in circles. No address behind a rule may still have a ":word" in it, and every file behind a rule exists */
t('every page for Google has a rule to itself', fs.readdirSync(path.join(OUT, 'guide')).filter(x => x !== 'index.html').length === 10 && fs.readdirSync(path.join(OUT, 'guide')).filter(x => x.endsWith('.html') && x !== 'index.html').every(x => (rule('/guide/' + x.slice(0, -5)) || [])[1] === '/guide/' + x) && !rule('/guide/nothing'));
t('every address that is served is a real file, no ":word" left in one', read('_redirects').split('\n').filter(l => / 200$/.test(l)).every(l => { const to = l.split(' ')[1]; return !/:\w/.test(to) && fs.existsSync(path.join(OUT, to)); }));
/* 9.142.0: and every address the pages and the app send people to opens something (seen live: /p/<code> sent a friend to /learn/friend/<code>, which had no rule; the help page linked to /delete-account without .html) */
const ASK = new Map(); for (const f of fs.readdirSync(OUT).filter(x => x.endsWith('.html') || /^(?:lc\d+|owner)\.js$/.test(x))) for (const m of read(f).matchAll(/["'`](\/(?:learn|start|p|for|g|l|r|buy|lifetime|gift|guide|newyear|pro|kids|seniors|clubs|creators|compare|race|help|stage|connect|privacy|terms|app|delete-account|mail-off)(?:\/[a-z-]+)*\/?)(?=["'`?#])/g)) ASK.set(m[1].replace(/\/$/, '/ABCD2345'), f);
for (const a of ['/connect', '/learn/ABCD2345']) ASK.delete(a);   /* a route of the function social; the beginning of an address that gets its lesson behind it */
const gone = [...ASK].filter(([a]) => !(fs.existsSync(path.join(OUT, a)) && fs.statSync(path.join(OUT, a)).isFile()) && !rule(a));
t('every address in the pages and the app opens something (' + ASK.size + ' of them)' + gone.map(x => ' ' + x.join(' in ')).join(','), ASK.size > 20 && !gone.length);
t('the puzzle of a friend', (rule('/p/ABCD2345') || [])[1] === '/p.html' && (rule('/learn/friend/ABCD2345') || [])[1] === '/learn.html');
t('/start shows its own question, picture and address in a chat', ['<title>How is your chess going? · Kyenzo<', 'content="How is your chess going, from 1 to 10?"', '/assets/og/learn-start.jpg', '<link rel="canonical" href="' + NEW + '/start">'].every((x) => read('learn-start.html').includes(x)) && read('sitemap.xml').includes(NEW + '/start<'));
for (const k of ['think', 'openings', 'plans', 'endgames', 'review', 'time']) t('the free lesson ' + k + ' can be found: its own address in the page and in the map', read('learn-' + k + '.html').includes('<link rel="canonical" href="' + NEW + '/learn/' + k + '">') && !/noindex/.test(read('learn-' + k + '.html').split('</head>')[0]) && read('sitemap.xml').includes(NEW + '/learn/' + k + '<'));
t('every link the app makes is our own address, and it still knows the old one as a place where people come from', !read('app.html').includes('||"' + OLD) && read('app.html').includes('__lcSite="' + NEW + '"') && read('app.html').includes('lanckrietchesstrainerhub') && before - read('app.html').length < 200);
fs.rmSync(OUT, {recursive: true, force: true}); console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
