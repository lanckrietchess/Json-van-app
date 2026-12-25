/* 9.129.0 (LC172 / LC173) in the Stripe function. Fake database, fake Stripe.
   Every checkout may be paid in the customer's own currency (adaptive_pricing); an account that cannot do it gets the same checkout in euro; ADAPTIVE_PRICING=0
   switches it off. A payment in another currency is booked in euro cents, whatever Stripe's API version sends; a Payment Link finds its product by the euro price.
   The rates for "about £8.90" come from the European Central Bank, once a day, and a broken answer never replaces good ones.
   owner-time: the owner (and nobody else) moves the next payment of a paying member back: months keep the day, nothing is charged, the licence runs as long.
   node tests/lc173_stripe.test.mjs */
import { makeStripeHandler, inEuro } from '../functions/stripe/stripe.js';
import { productFor, inEuro as inEuroLinks } from '../links.js';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const S = { rows: null, fresh: false, admin: true, subs: ['sub_A1'], refuse: false, sub: null, lic: 'LC-CARD', told: true }, seen = [], calls = [];
const fakeSql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/SELECT rates FROM public\.lc173_fx/.test(q)) r = S.rows ? [{ rates: S.rows }] : [];
    else if (/SELECT 1 AS ok FROM public\.lc173_fx/.test(q)) r = S.fresh ? [{ ok: 1 }] : [];
    else if (/FROM public\.admin_users/.test(q)) r = S.admin ? [{ ok: 1 }] : [];
    else if (/subscription_id AS id FROM arena\.lc34_pro_sales WHERE/.test(q)) r = S.subs.map((id) => ({ id }));
    else if (/SELECT license_key FROM public\.licenses/.test(q)) r = S.lic ? [{ license_key: S.lic }] : [];
    else if (/_lc172_paused/.test(q)) r = [{ told: S.told }];
    r.count = r.length || 1; return r; }, begin: async (f) => f(fakeSql) };
const ECB = "<Cube><Cube time='2026-12-24'>" + ['USD:1.1742', 'GBP:0.8631', 'JPY:182.1', 'CZK:24.2', 'DKK:7.46', 'HUF:389.1', 'PLN:4.23', 'RON:5.09', 'SEK:10.81', 'CHF:0.9312', 'NOK:11.72', 'TRY:50.4', 'AUD:1.76', 'BRL:6.4', 'CAD:1.61', 'CNY:8.2', 'INR:105.3', 'NZD:2.02'].map((x) => { const [c, r] = x.split(':'); return `<Cube currency='${c}' rate='${r}'/>`; }).join('\n') + '</Cube></Cube>';
let ecb = ECB;
const net = async (u, o) => {
  o = o || {}; calls.push([o.method || 'GET', u, new URLSearchParams(o.body || '')]);
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify({ email: 'owner@example.com' }), { status: 200 });
  if (/ecb\.europa\.eu/.test(u)) return new Response(ecb, { status: 200 });
  if (/\/v1\/subscriptions\//.test(u)) { if (o.method === 'POST' && S.refusePause) return new Response('{"error":{"message":"no"}}', { status: 400 }); return new Response(JSON.stringify(S.sub), { status: 200 }); }
  if (/\/v1\/checkout\/sessions$/.test(u)) { if (S.refuse && new URLSearchParams(o.body).has('adaptive_pricing[enabled]')) return new Response(JSON.stringify({ error: { param: 'adaptive_pricing', message: 'Adaptive Pricing is not available for your account.' } }), { status: 400 }); return new Response(JSON.stringify({ id: 'cs_1', object: 'checkout.session', url: 'https://checkout.stripe.com/c/pay/1' }), { status: 200 }); }
  return new Response('{}', { status: 200 });
};
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890', APP_URL: 'https://lanckrietchesstrainerhub.vercel.app/app.html' };
let h = makeStripeHandler(fakeSql, env, net);
const call = async (path, body) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', headers: { 'x-forwarded-for': String(Math.random()) }, body: JSON.stringify(body || {}) })); const j = await r.json(); j._status = r.status; return j; };
const posts = () => calls.filter(([m, u]) => m === 'POST' && /checkout\/sessions$/.test(u)).map((x) => x[2]);
const kids = { plan: 'month', consent: true, consent_v: 'w3-2026-12-24', consent_text: 'I ask for Lanckriet Chess Kids to start right away, and so on.' };

/* ---------- every currency ---------- */
let r = await call('kids', kids); t('a checkout may be paid in the own currency: ' + posts()[0].get('adaptive_pricing[enabled]'), r.ok && posts().length === 1 && posts()[0].get('adaptive_pricing[enabled]') === 'true' && posts()[0].get('line_items[0][price_data][currency]') === 'eur');
calls.length = 0; S.refuse = true; r = await call('kids', kids); t('refused by Stripe: the same checkout again, in euro', r.ok && posts().length === 2 && !posts()[1].has('adaptive_pricing[enabled]')); S.refuse = false;
calls.length = 0; h = makeStripeHandler(fakeSql, Object.assign({ ADAPTIVE_PRICING: '0' }, env), net); r = await call('kids', kids); t('ADAPTIVE_PRICING=0: only euro', r.ok && posts().length === 1 && !posts()[0].has('adaptive_pricing[enabled]')); h = makeStripeHandler(fakeSql, env, net);

/* ---------- whoever pays comes back to the address he paid from ---------- */
const from = async (hh, origin) => { calls.length = 0; await hh(new Request('https://x.supabase.co/functions/v1/stripe/kids', { method: 'POST', headers: Object.assign({ 'x-forwarded-for': String(Math.random()) }, origin ? { origin } : {}), body: JSON.stringify(kids) })); const p = posts()[0]; return p ? [p.get('success_url'), p.get('cancel_url')].map((u) => String(u || '').split('/').slice(0, 3).join('/')) : []; };
const NEW = 'https://lanckrietchess.com', OLDA = 'https://lanckrietchesstrainerhub.vercel.app', both = (a, o) => a.length === 2 && a.every((x) => x === o);
t('from the new address back to the new address', both(await from(h, NEW), NEW)); t('from www too', both(await from(h, 'https://www.lanckrietchess.com'), NEW)); t('from the old address back to the old one', both(await from(h, OLDA), OLDA)); t('an unknown address gets our own page, never its own', both(await from(h, 'https://evil.example'), OLDA));
const moved = makeStripeHandler(fakeSql, Object.assign({ SITE_URL: NEW }, env), net); t('after the move: the new address is the normal one, the old one still works', both(await from(moved, ''), NEW) && both(await from(moved, OLDA), OLDA)); calls.length = 0;

/* ---------- the books stay in euro ---------- */
const old = { object: 'checkout.session', mode: 'subscription', currency: 'gbp', amount_total: 3412, amount_subtotal: 3412, currency_conversion: { source_currency: 'eur', amount_total: 3900, amount_subtotal: 3900, fx_rate: '0.8748' } };
const neu = { object: 'checkout.session', mode: 'subscription', currency: 'eur', amount_total: 3900, amount_subtotal: 3900, presentment_details: { presentment_amount: 3412, presentment_currency: 'gbp' } };
t('an older event in pounds is read in euro cents', inEuro(old).amount_total === 3900 && inEuro(old).currency === 'eur' && old.amount_total === 3412); t('a newer one stays as it is', inEuro(neu) === neu); t('something else is not touched', inEuro({ object: 'invoice', amount_paid: 5 }).amount_paid === 5 && inEuro(null) === null);
t('a Payment Link paid in pounds still finds its product', !productFor(old, {}) && JSON.stringify(productFor(inEuroLinks(old), {})) === JSON.stringify(productFor(neu, {})) && !!productFor(neu, {}));

/* ---------- the rates ---------- */
r = await call('fx'); const ins = seen.filter(([q]) => /INSERT INTO public\.lc173_fx/.test(q)); t('the rates of the day are kept: ' + (ins[0] ? ins[0][1][0].slice(0, 40) : '-'), r.ok && ins.length === 1 && JSON.parse(ins[0][1][0]).GBP === 0.8631 && Object.keys(JSON.parse(ins[0][1][0])).length === 18);
seen.length = 0; ecb = '<html>busy</html>'; r = await call('fx'); t('a broken answer changes nothing', r.ok === false && !seen.some(([q]) => /INSERT INTO public\.lc173_fx/.test(q))); ecb = ECB;
seen.length = 0; calls.length = 0; S.fresh = true; r = await call('fx'); t('read less than 6 hours ago: the bank is left alone', r.ok && !calls.some(([, u]) => /ecb/.test(u))); S.fresh = false;
S.rows = { GBP: 0.8631 }; r = await call('pricing'); t('the prices carry the rates', r.fx && r.fx.GBP === 0.8631); S.rows = null; h = makeStripeHandler(fakeSql, env, net); r = await call('pricing'); t('no rates: no other currency, never a wrong one', r.fx === null && r.monthly > 0);

/* ---------- free time for a member who pays by card ---------- */
const end = Date.UTC(2027, 0, 31, 12) / 1000, tk = 'x'.repeat(40); S.sub = { id: 'sub_A1', status: 'active', current_period_end: end, items: { data: [{ price: { unit_amount: 3900 } }] } };
S.admin = false; r = await call('owner-time', { token: tk, email: 'card@example.com', months: 3 }); t('only the owner', r._status === 403 && r.reason === 'not_owner'); S.admin = true;
t('a wrong address or no time is refused', (await call('owner-time', { token: tk, email: 'x', months: 3 })).reason === 'bad_email' && (await call('owner-time', { token: tk, email: 'card@example.com' })).reason === 'bad_time');
calls.length = 0; seen.length = 0; r = await call('owner-time', { token: tk, email: 'Card@Example.com', months: 1, message: 'Enjoy' }); let p = calls.filter(([m, u]) => m === 'POST' && /subscriptions/.test(u))[0];
t('one month after 31 January is 28 February, the day never runs over: ' + r.next, r.ok && r.next.slice(0, 10) === '2027-02-28' && +p[2].get('trial_end') === end + r.days * 86400 && p[2].get('proration_behavior') === 'none' && r.told === true);
t('the licence runs as long', seen.some(([q, a]) => /UPDATE public\.licenses SET expires_at = expires_at \+/.test(q) && a[0] === r.days && a[1] === 'LC-CARD') && seen.some(([q, a]) => /_lc172_paused/.test(q) && a[0] === 'card@example.com'));
r = await call('owner-time', { token: tk, email: 'card@example.com', days: 7 }); t('or a week', r.ok && r.days === 7); r = await call('owner-time', { token: tk, email: 'card@example.com', months: 99 }); t('never more than a year at once', r.ok && r.next.slice(0, 7) === '2028-01');
S.sub = Object.assign({}, S.sub, { cancel_at_period_end: true }); t('somebody who already cancelled keeps his end date: give it the normal way', (await call('owner-time', { token: tk, email: 'card@example.com', months: 1 })).reason === 'no_subscription');
S.subs = []; t('no subscription: said so', (await call('owner-time', { token: tk, email: 'card@example.com', months: 1 })).reason === 'no_subscription');
S.subs = ['sub_A1']; S.sub = { id: 'sub_A1', status: 'active', current_period_end: end }; S.refusePause = true; seen.length = 0; r = await call('owner-time', { token: tk, email: 'card@example.com', months: 1 }); t('Stripe says no: nothing changes here either', r.reason === 'stripe_error' && !seen.some(([q]) => /UPDATE public\.licenses|_lc172_paused/.test(q)));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
