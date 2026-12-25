/* LC177: the error reporter in the head of the app. node tests/lc177_unit.test.js
   What goes out: the error, once per version, at most five a visit, without mail addresses, keys or parameters. What stays quiet: noise we cannot change, a local copy, a preview, a page checker. */
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'lc177.js'), 'utf8');
let pass = 0, fail = 0; const t = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL ' + n); } };
function world(o) {
  o = o || {}; const ls = o.ls || {}, L = {}, calls = [], timers = [];
  const window = { addEventListener: (k, f) => { (L[k] = L[k] || []).push(f); } }; if (o.test !== false) window.__lc177_test = 1;
  const view = { children: { length: o.empty ? 0 : 3 } };
  const document = { visibilityState: 'visible', getElementById: () => view, querySelector: (s) => /manifest/.test(s) ? { getAttribute: () => 'manifest.webmanifest?v=' + (o.build || '9.129.0') } : /sb-url/.test(s) ? { getAttribute: () => 'https://x.supabase.co/' } : /sb-key/.test(s) ? { getAttribute: () => 'anon' } : null };
  const location = { hostname: o.host || 'lanckrietchess.com', hash: o.hash || '#trim?x=1' };
  const navigator = { userAgent: o.ua || 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile', language: 'en-GB', onLine: true, webdriver: !!o.webdriver };
  const localStorage = { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } };
  new Function('window', 'document', 'location', 'navigator', 'localStorage', 'matchMedia', 'fetch', 'setTimeout', 'clearTimeout', src)(window, document, location, navigator, localStorage, () => ({ matches: false }), (u, x) => { calls.push([u, JSON.parse(x.body)]); return Promise.resolve(); }, (f, ms) => { timers.push([f, ms]); return timers.length; }, (i) => { if (i) timers[i - 1] = null; });
  const run = () => timers.splice(0).filter(Boolean).forEach(([f]) => f());
  return { W: window, L, calls, run, ls, err: (m, f, l, s) => L.error.forEach((h) => h({ message: m, filename: f, lineno: l, error: { stack: s || '' } })), rej: (r) => L.unhandledrejection.forEach((h) => h({ reason: r })), timers };
}
let w = world({ ls: { 'lc-hub-device': 'dev-1' } }); w.err("Uncaught TypeError: Cannot read properties of null (reading 'fen')", 'https://lanckrietchess.com/app.html?u=anna&inv=SECRET', 812, 'TypeError\n at go (https://lanckrietchess.com/app.html?u=anna:812:3)'); w.run();
let b = w.calls[0] && w.calls[0][1].p; t('one error, one call to the right function', w.calls.length === 1 && w.calls[0][0] === 'https://x.supabase.co/rest/v1/rpc/lc177_err');
t('the text, the file and line, the page, the version, the phone', b && b.e[0].m === "TypeError: Cannot read properties of null (reading 'fen')" && b.e[0].s === 'app.html:812' && b.e[0].r === 'trim' && b.b === '9.129.0' && /Android/.test(b.u) && b.a === 'dev-1');
t('no parameters of an address', !/anna|SECRET/.test(JSON.stringify(b)));
w.err("Uncaught TypeError: Cannot read properties of null (reading 'fen')", 'https://lanckrietchess.com/app.html', 812); w.run(); t('the same error is told once', w.calls.length === 1);
let w2 = world({ ls: w.ls }); w2.err("Uncaught TypeError: Cannot read properties of null (reading 'fen')", 'app.html', 812); w2.run(); t('also on the next visit', w2.calls.length === 0);
let w3 = world({ ls: w.ls, build: '9.130.0' }); w3.err("Uncaught TypeError: Cannot read properties of null (reading 'fen')", 'app.html', 812); w3.run(); t('a new version tells it again', w3.calls.length === 1);
w = world(); w.rej({ name: 'Error', message: 'mail to tom@example.com failed with eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc and token=xyz', stack: '' }); w.run(); b = JSON.stringify(w.calls[0][1]); t('no mail address, no key', !/tom@|eyJhb|xyz/.test(b) && /\[mail\]/.test(b) && /\[key\]/.test(b) && w.calls[0][1].p.e[0].k === 'promise');
w = world(); for (let i = 0; i < 9; i++) w.err('Uncaught Error: number ' + String.fromCharCode(65 + i), 'app.html', i + 1); w.run(); t('at most five a visit, in one call', w.calls.length === 1 && w.calls[0][1].p.e.length === 5);
w = world(); ['Script error.', 'ResizeObserver loop limit exceeded', 'TypeError: Failed to fetch', 'TypeError: Load failed', 'AbortError: The play() request was interrupted', 'NotAllowedError: x'].forEach((m) => w.err(m, 'app.html', 1)); w.err('boom', 'chrome-extension://abc/x.js', 1); w.run(); t('noise stays quiet', w.calls.length === 0);
for (const [n, o] of [['a preview', { test: false, host: 'json-van-app-abc-lanckrietchess.vercel.app' }], ['a local copy', { test: false, host: '127.0.0.1' }], ['a page checker', { test: false, webdriver: true }], ['a crawler', { test: false, ua: 'Googlebot/2.1' }]]) { w = world(o); w.err('Error: x marks', 'app.html', 1); w.run(); t(n + ' says nothing', w.calls.length === 0); }
w = world({ test: false }); w.err('Error: x marks', 'app.html', 1); w.run(); t('the live address does', w.calls.length === 1);
w = world({ empty: true }); w.run(); w.run(); t('an empty screen is told too', w.calls.length === 1 && w.calls[0][1].p.e[0].k === 'boot');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
