/* LC176: taking the progress along to lanckrietchess.com. Run: node tests/lc176_unit.test.js */
const mem = o => { const m = new Map(Object.entries(o || {})); return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
global.window = global; global.location = { hostname: 'lanckrietchesstrainerhub.vercel.app', hash: '', pathname: '/app.html', search: '' }; global.document = { querySelector: () => null, getElementById: () => null };
global.localStorage = mem({ 'lc-hub-v2': JSON.stringify({ v: 2, profile: { elo: 950 } }), 'lc119': '{"games":["é","♞"]}', 'lc26-auth': '{"access_token":"SECRET"}', 'lc92-ai': '{"key":"AIzaSECRET"}', 'lc146-mt': 'x'.repeat(5000), 'other': 'not ours', 'lc126-xp': '{"d":1}', 'lc-hub-device': 'd-1' });
const T = require('../lc176.js')._t; let ok = 0, bad = 0; const t = (n, a) => { if (a) ok++; else { bad++; console.log('FAIL', n); } };
(async () => {
  const p = T.pick(localStorage); t('only our own progress is packed: ' + Object.keys(p).sort(), Object.keys(p).sort().join() === 'lc-hub-v2,lc119,lc126-xp');
  const s = await T.pack(p); t('packed in letters a link can carry', /^[zp][\w-]+$/.test(s)); t('the sign-in and the AI key are never in it', !/SECRET/.test(JSON.stringify(await T.unpack(s))));
  t('unpacked: letter for letter the same', JSON.stringify(await T.unpack(s)) === JSON.stringify(p));
  const n = mem({ 'lc-hub-v2': '{"v":2,"onboarded":false}', 'lc126-xp': '{"d":9}' }), k = T.takeOver(await T.unpack(s), n);
  t('a fresh state gives way, what was earned on the new address stays', k === 2 && /950/.test(n.getItem('lc-hub-v2')) && n.getItem('lc126-xp') === '{"d":9}' && n.getItem('lc119') === p.lc119);
  const old = mem({ 'lc-hub-v2': '{"v":2,"onboarded":true,"xp":4000}' }); t('somebody who already trains on the new address loses nothing', T.takeOver(await T.unpack(s), old) === 2 && /4000/.test(old.getItem('lc-hub-v2')));
  const e = mem({}); t('a link made by somebody else cannot plant a sign-in, a key or anything that is not ours', T.takeOver({ 'lc26-auth': 'x', 'lc92-ai': 'x', evil: 'x', 'lc-ok': 5, 'lc<script>': 'x', 'lc-good': 'y' }, e) === 1 && e.getItem('lc-good') === 'y');
  t('a broken link does nothing', (await T.unpack('zabc').catch(() => null)) === null && (await T.unpack('').catch(() => null)) === null);
  localStorage.setItem('lc-big', Array.from({ length: 700000 }, (_, i) => String.fromCharCode(33 + (i * 7919 + (i * i) % 89) % 90)).join('')); const u = await T.link(); t('a very big browser: the link stays short enough (' + u.length + ')', u.startsWith('https://lanckrietchess.com/app.html#move=') && u.length < 1000000);
  console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
