/* LC204 (9.140.0): the `lifetime` route and what happens after the payment. The database decides the price, the page must have shown the same one, a typed address that is
   known signs in first, the licence runs a hundred years, the running Pro plan stops (Kids and VIP stay), the money goes back in one tap within 14 days.
   Fake database, Stripe and Auth. node tests/lc204_stripe.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const seen = [], S = {}; let calls = [], down = '';
const reset = () => Object.assign(S, { offer: { why: 'ok', step: 1, full_cents: 20000, credit_cents: 0, cents: 20000 }, cus: '', sale: null, subs: {}, seat: null, refunds: 0, known: new Set() }); reset();
const sql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/_lc204_offer/.test(q)) { if (S.offer === 'throw') throw new Error('missing'); r = [{ o: S.offer }]; }
    else if (/_lc204_paid/.test(q)) r = [{ s: { ok: true, seat: 7, bonus: true } }];
    else if (/_lc204_refund/.test(q)) r = [{ r: { ok: a[0] === 'pi_life' } }];
    else if (/FROM public\.lc204_seats/.test(q)) r = S.seat ? [S.seat] : [];
    else if (/count\(\*\) AS n FROM public\.lc191_refunds/.test(q)) r = [{ n: S.refunds }];
    else if (/SELECT customer_id FROM public\.lc73_customers/.test(q)) r = S.cus ? [{ customer_id: S.cus }] : [];
    else if (/SELECT subscription_id AS id FROM arena/.test(q)) r = Object.keys(S.subs).map((id) => ({ id }));
    else if (/SELECT \* FROM arena\.lc34_pro_sales WHERE session_id/.test(q)) r = S.sale ? [S.sale] : [];
    else if (/_lc_create_license/.test(q)) r = [{ license_key: 'LC-LIFE' }];
    r.count = 1; return r; }, begin: async (f) => f(sql) };
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify(/good/.test(o.headers.Authorization) ? { email: 'a@b.co' } : {}), { status: /good/.test(o.headers.Authorization) ? 200 : 401 });
  const p = u.replace(/^.*\/v1\//, ''), m = o.method || 'GET'; calls.push([m + ' ' + p, new URLSearchParams(o.body || '')]);
  if (down && p.startsWith(down)) return new Response('{"error":{"message":"boom"}}', { status: 500 });
  if (/^subscriptions\//.test(p)) { const x = S.subs[p.slice(14)]; if (m === 'DELETE' && x) x.status = 'canceled'; return new Response(JSON.stringify(x || {}), { status: x ? 200 : 404 }); }
  return new Response(JSON.stringify({ id: 'cs_test_life', url: 'https://checkout.stripe.com/c/pay/life' }), { status: 200 }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890' };
let h; const fresh = () => { h = makeStripeHandler(sql, env, fetchImpl); calls = []; seen.length = 0; reset(); }; fresh();
const post = async (r, b) => (await h(new Request('https://x.supabase.co/functions/v1/stripe/' + r, { method: 'POST', body: JSON.stringify(b) }))).json();
const hook = async (type, object) => { const raw = JSON.stringify({ id: 'evt_' + Math.random().toString(36).slice(2), type, data: { object } }), ts = Math.floor(Date.now() / 1000), v = createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex');
  return h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=' + ts + ',v1=' + v }, body: raw })); };
const TOK = 'good.token.abcdefghijklmnopqrstuvwxyz', B = (o) => Object.assign({ token: TOK, consent: true, consent_text: 'I ask for Pro to start right away. I pay 200 euros once.', cents: 20000, device: 'd-abcdefgh12' }, o), G = (o) => B(Object.assign({ token: '', guest_email: ' New@Example.com ' }, o));
const co = () => (calls.find((x) => x[0] === 'POST checkout/sessions') || [])[1], ran = (re) => seen.some(([q]) => re.test(q)), buy = (b) => post('lifetime', b);

t('nobody: sign in or type an address', (await buy({})).reason === 'sign_in');
for (const w of ['off', 'sold_out', 'already']) { fresh(); S.offer = { why: w }; t('the database says ' + w + ': refused', (await buy(B())).reason === w && !co()); }
fresh(); S.offer = 'throw'; t('missing SQL: closed', (await buy(B())).reason === 'not_ready' && !co());
fresh(); t('no ticked box', (await buy(B({ consent: false }))).reason === 'consent' && !co());
fresh(); t('another price than the page showed', (await buy(B({ cents: 15000 }))).reason === 'changed' && !co());
fresh(); let j = await buy(B()), f = co();
t('EUR 200, one payment, no subscription', j.ok && j.amount_cents === 20000 && f.get('mode') === 'payment' && f.get('line_items[0][price_data][unit_amount]') === '20000' && !f.get('line_items[0][price_data][recurring][interval]') && f.get('metadata[lc]') === 'life');
t('the payment page says what lifetime means and that the money can come back', /as long as Lanckriet Chess exists/.test(f.get('custom_text[submit][message]')) && /No subscription/.test(f.get('custom_text[submit][message]')) && /all your money back/.test(f.get('custom_text[submit][message]')) && f.get('custom_text[submit][message]').length <= 1200);
t('the sale is written down before the page opens, the consent with it', seen.some(([q, a]) => /INSERT INTO arena\.lc34_pro_sales/.test(q) && a.includes('lifetime') && a.includes(20000)) && seen.some(([q, a]) => /_lc99_consent/.test(q) && a[1] === 'lifetime'));
fresh(); S.cus = 'cus_mine'; await buy(B()); t('a member pays with the card Stripe knows', co().get('customer') === 'cus_mine' && !co().get('customer_email') && !co().get('customer_creation'));
fresh(); S.offer.credit_cents = 999; S.offer.cents = 19001; j = await buy(B({ cents: 19001 })); t('the first month comes off', j.ok && co().get('line_items[0][price_data][unit_amount]') === '19001' && /minus the EUR 9\.99 you already paid/.test(co().get('custom_text[submit][message]')));
fresh(); S.cus = 'cus_other'; j = await buy(G({ ret: 'start' })); f = co(); t('only an address: it opens, never the customer of somebody else, and back leads to the chat', j.ok && f.get('customer_email') === 'new@example.com' && !f.get('customer') && /\/start\?back=1$/.test(f.get('cancel_url')) && /#upgrades\?paid=/.test(f.get('success_url')));
fresh(); S.offer.credit_cents = 999; S.offer.cents = 19001; t('a typed address that paid before signs in first', (await buy(G({ cents: 19001 }))).reason === 'known' && !co());
fresh(); S.offer = { why: 'already' }; t('a typed address that has it: the same answer', (await buy(G())).reason === 'known' && !co());
fresh(); t('no address', (await buy(G({ guest_email: 'nobody' }))).reason === 'bad_email' && !co());
fresh(); down = 'checkout'; j = await buy(B()); t('Stripe down: refused, and the sale row goes', !j.ok && ran(/DELETE FROM arena\.lc34_pro_sales/)); down = '';
/* paid */
const sess = (o) => Object.assign({ id: 'cs_test_life', object: 'checkout.session', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_life', customer: 'cus_9', amount_total: 20000, customer_details: { email: 'typed@stripe.com' }, metadata: { lc: 'life' } }, o);
fresh(); S.sale = { session_id: 'cs_test_life', email: 'a@b.co', plan: 'lifetime', tier: 2, tranche: 1, amount_cents: 20000, device: 'd-abcdefgh12' };
S.subs = { sub_pro: { id: 'sub_pro', status: 'active', metadata: { lc: 'pro', tier: '2' } }, sub_vip: { id: 'sub_vip', status: 'active', metadata: { lc: 'pro', tier: '3' } }, sub_kid: { id: 'sub_kid', status: 'active', metadata: { lc: 'kids' } } };
let r = await hook('checkout.session.completed', sess()); const lic = seen.find(([q]) => /_lc_create_license/.test(q));
t('paid: Pro for a hundred years, on the address from the app, with the number on it', r.status === 200 && lic && lic[1][0] === 'a@b.co' && lic[1][3] === 2 && lic[1][5].startsWith('2126-') && lic[1][7].seat === 7 && lic[1][7].founding === true);
t('the running Pro plan stops, Kids and VIP stay', S.subs.sub_pro.status === 'canceled' && S.subs.sub_vip.status === 'active' && S.subs.sub_kid.status === 'active');
fresh(); S.sale = { session_id: 'cs_test_life', email: 'a@b.co', plan: 'lifetime', tier: 2, tranche: 1, amount_cents: 20000, license_key: 'LC-LIFE' }; await hook('checkout.session.completed', sess()); t('the same payment twice makes one licence', !ran(/_lc_create_license/));
fresh(); S.sale = { session_id: 'cs_test_life', email: 'a@b.co', plan: 'lifetime', tier: 2 }; await hook('checkout.session.completed', sess({ payment_status: 'unpaid' })); t('not paid yet: nothing opens', !ran(/_lc_create_license/));
await hook('checkout.session.async_payment_succeeded', sess()); t('a bank payment that arrives later opens it then', ran(/_lc_create_license/));
fresh(); await hook('checkout.session.expired', sess({ payment_status: 'unpaid' })); t('a closed payment page is written down', seen.some(([q, a]) => /SET status = 'expired'/.test(q) && a[0] === 'cs_test_life'));
fresh(); await hook('charge.refunded', { id: 'ch_1', object: 'charge', refunded: true, amount_refunded: 20000, payment_intent: 'pi_life', customer: 'cus_9' }); t('a refund in Stripe closes lifetime, not another sale of the same customer', seen.some(([q, a]) => /_lc204_refund/.test(q) && a[0] === 'pi_life') && !ran(/WHERE customer_id = \? AND status = 'paid'/));
fresh(); await hook('charge.refunded', { id: 'ch_2', object: 'charge', refunded: true, amount_refunded: 999, payment_intent: 'pi_month', customer: 'cus_9' }); t('a refund of a month goes the old way', seen.some(([q, a]) => /FROM arena\.lc34_pro_sales WHERE customer_id/.test(q)));
/* manage */
const seat = (days) => ({ session_id: 'cs_test_life', seat: 7, cents: 20000, pi: 'pi_life', at: Date.now() - days * 864e5 });
fresh(); S.seat = seat(3); j = await post('mysub', { token: TOK, op: 'get' }); t('the account shows the number and the money back', j.ok && j.life.n === 7 && j.life.cents === 20000 && j.life.refund_until > Date.now() && !('pi' in j.life));
fresh(); S.seat = seat(3); t('a refund asks twice', (await post('mysub', { token: TOK, op: 'refund_life' })).reason === 'confirm');
fresh(); S.seat = seat(3); j = await post('mysub', { token: TOK, op: 'refund_life', confirm: true, reason: 'no time' }); t('within 14 days: all of it, in one tap', j.ok && j.refunded_cents === 20000 && calls.some((x) => x[0] === 'POST refunds' && x[1].get('payment_intent') === 'pi_life') && seen.some(([q, a]) => /_lc204_refund/.test(q) && a[1] === 'no time'));
fresh(); S.seat = seat(20); t('after that: no', (await post('mysub', { token: TOK, op: 'refund_life', confirm: true })).reason === 'too_late' && !calls.some((x) => x[0] === 'POST refunds'));
fresh(); S.seat = seat(3); S.refunds = 1; t('once per person', (await post('mysub', { token: TOK, op: 'refund_life', confirm: true })).reason === 'too_late');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
