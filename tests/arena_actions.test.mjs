/* 9.126.0: every action the app and the landing page ask the Arena for exists in the DEPLOYED code (the root folder arena/). A stand-in server in the
   browser suites answers whatever the test wants, so an action the real server never had stayed invisible for weeks: bought tokens never reached a
   wallet and "Delete my account" always failed. Also: every database function the app calls is created by a file in sql/, with those parameter names.
   No database and no browser needed. Run: node tests/arena_actions.test.mjs */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const { ACTIONS } = await import('data:text/javascript;base64,' + Buffer.from(read('arena/arena.js') + '\nexport { ACTIONS };').toString('base64'));
const have = new Set(Object.keys(ACTIONS).concat(['coach_voice', 'verify']));   // these two are answered before the table (audio; the licence check)
const app = read('app.html') + '\n' + read('owner.js'), sql = readdirSync(join(ROOT, 'sql')).filter((f) => f.endsWith('.sql')).sort().map((f) => read('sql/' + f)).join('\n');

/* ---- 1. actions ---- */
const line = (s, i) => s.slice(0, i).split('\n').length, asked = [];
const defs = []; for (const m of app.matchAll(/(?:const|let|var) api\s*=\s*\(?[\w,\s]*\)?\s*=>[^\n]{0,160}|function api\([\w,\s]*\)\s*\{[^\n]{0,200}(?:\n[^\n]{0,200}){0,3}/g)) defs.push([m.index, /Quota\.call|V5Net\.url|secret\(\)/.test(m[0])]);
for (const m of app.matchAll(/\bapi\(\s*["']([a-z][a-z0-9_]{2,40})["']/g)) { const d = defs.filter((x) => x[0] < m.index).pop(); if (d && d[1]) asked.push([m[1], line(app, m.index)]); }
for (const m of app.matchAll(/\bQuota\.call\(\s*["']([a-z][a-z0-9_]{2,40})["']/g)) asked.push([m[1], line(app, m.index)]);
for (const f of ['app.html', 'owner.js', 'index.html']) { const s = read(f); for (const m of s.matchAll(/(?:V5Net\.url\(\)|fetch\(AR)[^\n]{0,260}?action\s*:\s*["']([a-z][a-z0-9_]{2,40})["']/g)) asked.push([m[1], f + ':' + line(s, m.index)]); }
ok(asked.length > 60, asked.length + ' calls to the Arena found in the app and the landing page');
const community = (a) => /^c(39|46)_/.test(a) && new RegExp('function\\s+public\\.lc65_' + a + '\\b', 'i').test(sql);   // LC65 answers these from the database
/* the live-stream extras (LC38) have tables but never had a server: the app switches the whole bar off when the server does not know them (deadCheck) */
const LIVE = new Set(['watch_ping', 'pred_list', 'pred_bet', 'pred_create', 'pred_close', 'pred_resolve', 'ce_board', 'chat_like', 'chat_dislike', 'msg_meta']);
/* the carousel's voice-over (LC32) never had a server either: since 9.126.0 nothing in the app offers it any more */
const HIDDEN = new Set(['carousel_voice']); ok(!/<option value="(?:ai|voice)"[^>]*>[^<]*voice-over/i.test(app), 'the carousel maker offers no voice-over that has no server');
const missing = asked.filter(([a]) => !have.has(a) && !community(a) && !LIVE.has(a) && !HIDDEN.has(a));
ok(!missing.length, 'the deployed Arena knows every one of them' + (missing.length ? ': NOT ' + missing.map((x) => x.join(' @')).join(', ') : ''));
for (const a of ['tokens_claim_email', 'account_delete', 'video_get', 'video_set', 'token_state', 'token_spend', 'content_list']) ok(have.has(a), 'the Arena has ' + a);

/* ---- 2. database functions: they exist in sql/ and take the parameters the app sends ---- */
const fns = {}; for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.([a-z_][a-z0-9_]*)\s*\(([\s\S]*?)\)\s*returns/gi)) (fns[m[1].toLowerCase()] = fns[m[1].toLowerCase()] || []).push(m[2].split(',').map((x) => (x.trim().match(/^(?:in\s+|out\s+|variadic\s+)?([a-z_][a-z0-9_]*)\s/i) || [])[1]).filter(Boolean).map((x) => x.toLowerCase()));
for (const m of sql.matchAll(/alter\s+function\s+public\.([a-z_][a-z0-9_]*)[^;]*?rename\s+to\s+([a-z_][a-z0-9_]*)/gi)) if (fns[m[1].toLowerCase()]) fns[m[2].toLowerCase()] = fns[m[1].toLowerCase()];
/* about fifty older ones were made by hand before sql/ kept every file: a list of what is live */
const live = JSON.parse(read('tests/fixtures/live_functions.json')).functions; for (const k of Object.keys(live)) if (!fns[k]) fns[k] = live[k];
const used = new Map(); for (const f of ['app.html', 'index.html', 'kids.html', 'seniors.html', 'clubs.html', 'buy.html', 'l.html', 'newyear.html']) { const s = read(f);
  for (const m of s.matchAll(/(?:rest\/v1\/rpc\/|\b(?:rpc|authed|anon|pub|call)\(\s*["'])((?:_?lc\d+[a-z]?_|smm_|mg_|kids_|rv_|social_|is_admin|activity_)[a-z0-9_]*)/g)) if (!/_$/.test(m[1])) { const k = m[1], rest = s.slice(m.index + m[0].length, m.index + m[0].length + 400), args = (rest.match(/^["']\s*,\s*\{([^{}]*)\}/) || [])[1]; (used.get(k) || used.set(k, []).get(k)).push([f + ':' + line(s, m.index), args === undefined ? null : [...args.matchAll(/(?:^|,)\s*(p_[a-z0-9_]+)\s*:/g)].map((x) => x[1])]); } }
ok(used.size > 300, used.size + ' database functions are used');
const nofn = [...used.keys()].filter((k) => !fns[k]); ok(!nofn.length, 'each one is created by a file in sql/ or is on the list of older live functions' + (nofn.length ? ': NOT ' + nofn.join(', ') : ''));
const bad = []; for (const [k, list] of used) for (const [where, args] of list) if (args && fns[k] && !fns[k].some((sig) => args.every((a) => sig.includes(a)))) bad.push(k + ' @' + where + ' (' + args.filter((a) => !fns[k].some((sig) => sig.includes(a))).join(', ') + ')');
ok(!bad.length, 'with the parameter names it has' + (bad.length ? ': NOT ' + bad.join('; ') : ''));

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
