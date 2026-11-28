/* 9.85.1: a VIP checkout from inside the app gives a tier-3 licence (before: always tier 2 with flags.vip, so the app's License
   (TIER_OF 3 = "mentor") and lc36_my_perks showed Pro). The tier comes from the sale row that `subscribe` wrote, never from the browser
   at webhook time. Pro stays tier 2; the trial, the one-time month (downsell) and gifts stay tier 2.
   node tests/vip_tier.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const seen = [], state = { sale: null };
const fakeSql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/SELECT \* FROM arena\.lc34_pro_sales WHERE session_id/.test(q)) r = state.sale ? [state.sale] : [];
    else if (/_lc_create_license/.test(q)) r = [{ license_key: 'LC-TEST-KEY' }];
    else if (/lc73_discount_for/.test(q)) r = [{ k: null }];
    r.count = 1; return r; }, begin: async (f) => f(fakeSql) };
const forms = [];
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify({ email: 'vip@b.co' }), { status: 200 });
  forms.push([u, new URLSearchParams(o.body || '')]);
  return new Response(JSON.stringify({ id: 'cs_test_abcdefghij', url: 'https://checkout.stripe.com/x' }), { status: 200 });
};
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890' };
const oldErr = console.error; console.error = () => {};
const h = makeStripeHandler(fakeSql, env, fetchImpl);
const call = async (path, body) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
const hook = async (ev) => { const raw = JSON.stringify(ev), ts = Math.floor(Date.now() / 1000), sig = 't=' + ts + ',v1=' + createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex');
  const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': sig }, body: raw })); return { status: r.status, j: await r.json() }; };
const licArgs = () => { const x = seen.find(([q]) => /_lc_create_license/.test(q)); return x ? x[1] : null; };
const paid = (id, meta) => ({ id: 'evt_' + id, type: 'checkout.session.completed', data: { object: { id, mode: 'subscription', payment_status: 'paid', subscription: 'sub_' + id, customer: 'cus_' + id, customer_details: { email: 'vip@b.co' }, metadata: Object.assign({ lc: 'pro' }, meta || {}) } } });

// 1. the app's VIP checkout: subscribe with tier 3 writes a tier-3 sale and tells Stripe tier 3
seen.length = 0; forms.length = 0;
let r = await call('subscribe', { plan: 'yearly', tier: 3, email: 'vip@b.co', device: 'd-abc123def456gh' });
const ins = seen.find(([q]) => /INSERT INTO arena\.lc34_pro_sales/.test(q));
const sess = forms.find(([u]) => /checkout\/sessions/.test(u));
t('subscribe tier 3 [answers ok, tier 3]', r.status === 200 && r.j.ok === true && r.j.tier === 3);
t('subscribe tier 3 [sale row tier 3]', !!ins && ins[1][ins[1].length - 1] === 3);
t('subscribe tier 3 [Stripe metadata tier 3, product named VIP]', !!sess && sess[1].get('metadata[tier]') === '3' && /VIP/.test(sess[1].get('line_items[0][price_data][product_data][name]') || ''));

// 2. the webhook: a tier-3 sale gives a tier-3 licence with flags.vip, both for numbers and for strings from the driver
for (const tier of [3, '3']) {
  seen.length = 0; state.sale = { session_id: 'cs_vip_1234567890', tier, plan: 'yearly', email: 'vip@b.co', amount_cents: 29950, tranche: null, device: '' };
  r = await hook(paid('cs_vip_1234567890'));
  const a = licArgs();
  t('VIP paid (tier ' + JSON.stringify(tier) + ') [200, licence tier 3, kind VIP yearly, flags.vip]', r.status === 200 && !!a && a[3] === 3 && a[2] === 'VIP yearly' && a[7] && a[7].vip === true);
}
// 3. Pro stays tier 2
seen.length = 0; state.sale = { session_id: 'cs_pro_1234567890', tier: 2, plan: 'monthly', email: 'p@b.co', amount_cents: 3900, tranche: null, device: '' };
r = await hook(paid('cs_pro_1234567890'));
let a = licArgs();
t('Pro paid [licence tier 2, kind Pro monthly, flags.vip false]', r.status === 200 && !!a && a[3] === 2 && a[2] === 'Pro monthly' && a[7] && a[7].vip === false);
// 4. a trial sale (always tier 2) stays tier 2
seen.length = 0; state.sale = { session_id: 'cs_tri_1234567890', tier: 2, plan: 'yearly', email: 'p@b.co', amount_cents: 0, tranche: null, device: '' };
r = await hook({ id: 'evt_tri', type: 'checkout.session.completed', data: { object: { id: 'cs_tri_1234567890', mode: 'subscription', payment_status: 'no_payment_required', subscription: 'sub_t', customer: 'cus_t', customer_details: { email: 'p@b.co' }, metadata: { lc: 'pro', trial: '1', trial_days: '7' } } } });
a = licArgs();
t('trial [licence tier 2]', r.status === 200 && !!a && a[3] === 2);
// 5. a browser cannot lift a Pro sale to VIP through the event's metadata
seen.length = 0; state.sale = { session_id: 'cs_pro_1234567890', tier: 2, plan: 'yearly', email: 'p@b.co', amount_cents: 19950, tranche: null, device: '' };
r = await hook(paid('cs_pro_1234567890', { tier: '3' }));
a = licArgs();
t('metadata tier 3 on a Pro sale [still tier 2: the sale row decides]', !!a && a[3] === 2);

console.error = oldErr;
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
