/* 9.133.1: who comes back from Stripe on the old address goes on to lanckrietchess.com, unless he lives on the old one. node tests/lc87_paid.test.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'lc87.js'), 'utf8'); let ok = 0, bad = 0;
function run(host, search, store) {
  let to = ''; const nop = () => {}, el = { style: {}, classList: { add: nop, remove: nop }, setAttribute: nop, appendChild: nop, addEventListener: nop };
  const c = { location: { hostname: host, pathname: '/app.html', search, hash: '#upgrades', href: 'https://' + host + '/app.html' + search, replace: u => { to = to || u; } }, navigator: { userAgent: 'Chrome' },
    localStorage: { getItem: k => store[k] || null, setItem: nop, removeItem: nop }, sessionStorage: { getItem: () => null, setItem: nop, removeItem: nop }, matchMedia: () => ({ matches: false }), addEventListener: nop, setTimeout: nop,
    document: { documentElement: el, head: el, createElement: () => el, addEventListener: nop, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, readyState: 'loading' }, console };
  c.window = c; try { vm.runInNewContext(src, c); } catch (e) { bad++; console.log('FAIL throws', e.message); } return to;
}
const t = (n, a, b) => { if (a === b) ok++; else { bad++; console.log('FAIL', n, a); } };
const OLD = 'lanckrietchesstrainerhub.vercel.app', Q = '?paid=dm&tier=ebook&session_id=cs_1', NEW = 'https://lanckrietchess.com/app.html' + Q + '#upgrades', hub = '{"onboarded":true}';
t('a buyer from the new address goes on', run(OLD, Q, {}), NEW);
t('signed in on the old address stays', run(OLD, Q, { 'lc26-auth': '{"access_token":"a","refresh_token":"r"}' }), '');
t('trains on the old address stays', run(OLD, Q, { 'lc-hub-v2': hub }), '');
t('took his progress along goes on', run(OLD, Q, { 'lc-hub-v2': hub, lc176: '{"gone":1766750000000}' }), NEW);
t('no payment: nobody is moved', run(OLD, '?src=dm_ig', {}), '');
t('already on the new address', run('lanckrietchess.com', Q, {}), '');
t('a preview stays', run('json-van-app-abc-lanckrietchess.vercel.app', Q, {}), '');
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
