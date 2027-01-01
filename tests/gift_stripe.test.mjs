/* LC171 (9.128.0): a gift. The server's price only, never more than the page showed; no e-mail needed; a card page after paying; no licence at payment;
   a repeated or late webhook; money back in full takes it back, a partial refund does not. Fake database, Stripe and Auth. node tests/gift_stripe.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' ' + JSON.stringify(x).slice(0, 400) : '')); } };
const KEY = 'a'.repeat(40), seen = [], S = {}; let forms = [];
const reset = () => Object.assign(S, { offer: { why: 'ok', newyear: true, std_cents: 3900, month_cents: 1999, first_cents: 999 }, gift: { ok: true, id: 7, key: KEY }, paid: { ok: true, id: 7 }, row: null, sess: null, down: false, life: { why: 'sign_in', full_cents: 20000, next_cents: 30000, left: null } });
reset();
const sql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/_lc155_offer/.test(q)) { if (S.offer === 'throw') throw new Error('missing'); r = [{ o: S.offer }]; }
    else if (/_lc204_offer/.test(q)) { if (S.life === 'throw') throw new Error('missing'); r = [{ o: S.life }]; }
    else if (/_lc171_new/.test(q)) { if (S.gift === 'throw') throw new Error('missing'); r = [{ g: S.gift }]; }
    else if (/_lc171_paid/.test(q)) r = [{ g: S.paid }];
    else if (/_lc171_refund/.test(q)) r = [{ ok: a[0] === 'pi_gift' }];
    else if (/FROM public\.lc171_gifts WHERE gkey/.test(q)) r = S.row ? [S.row] : [];
    r.count = 1; return r; }, begin: async (f) => f(sql) };
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response('{}', { status: 401 });
  const p = u.replace(/^.*\/v1\//, ''); if (S.down) return new Response('{"error":{"message":"boom"}}', { status: 500 });
  if (/^checkout\/sessions\/cs_/.test(p)) { forms.push(['GET ' + p]); return new Response(JSON.stringify(S.sess || {}), { status: 200 }); }
  forms.push([p, new URLSearchParams(o.body || '')]); return new Response(JSON.stringify({ id: 'cs_test_gift', url: 'https://checkout.stripe.com/c/pay/gift' }), { status: 200 }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890' };
let h = makeStripeHandler(sql, env, fetchImpl); const fresh = () => { reset(); h = makeStripeHandler(sql, env, fetchImpl); forms = []; seen.length = 0; };
const post = async (path, b) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(b || {}) })), j = await r.json(); j._s = r.status; return j; };
const co = () => (forms.find((x) => x[0] === 'checkout/sessions') || [])[1], ran = (re) => seen.filter(([q]) => re.test(q));
const hook = async (type, object) => { const raw = JSON.stringify({ id: 'evt_' + Math.random().toString(36).slice(2), type, data: { object } }), ts = Math.floor(Date.now() / 1000); const sig = createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex'); return (await h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=' + ts + ',v1=' + sig }, body: raw }))).status; };

let j = await post('gift_quote'); const YEAR = j.amount, MONTH = j.month_cents; t('the page can show both prices and the normal month', j.ok && YEAR >= 1000 && MONTH === 999 && j.month_std_cents === 3900, j);
S.offer = 'throw'; j = await post('gift_quote'); t('no New Year offer: the normal month price', j.month_cents === 3900, j);
fresh(); S.offer = { why: 'off', first_cents: 999 }; t('offer switched off: the normal month price', (await post('gift_quote')).month_cents === 3900);
fresh(); t('a wrong address is refused', (await post('gift', { to: 'x' })).reason === 'bad_recipient' && (await post('gift', { email: 'x' })).reason === 'bad_email' && !co());
j = await post('gift', { plan: 'year', cents: YEAR - 100 }); t('the page showed another price: refused, with the real one', j.reason === 'changed' && j.amount_cents === YEAR && !co() && !ran(/_lc171_new/).length, j);
fresh(); j = await post('gift', { plan: 'year', cents: YEAR, email: 'Giver@Example.com', to: 'Tom@Example.com', from_name: 'Anna', to_name: 'Tom <b>', note: 'Beat me', price: 1 }); let f = co(), a = ran(/_lc171_new/)[0][1][0]; a = typeof a === 'string' ? JSON.parse(a) : a;
t('one year: one payment, the live price', j.ok && j.key === KEY && f.get('mode') === 'payment' && f.get('line_items[0][price_data][unit_amount]') === String(YEAR) && !f.get('line_items[0][price_data][recurring][interval]') && f.get('customer_email') === 'giver@example.com', j);
t('back to the card page, or to the form', f.get('success_url').endsWith('/gift?k=' + KEY + '&ok=1') && !/app\.html/.test(f.get('success_url')) && f.get('cancel_url').endsWith('/gift?cancel=1'), [f.get('success_url'), f.get('cancel_url')]);
t('the receipt goes to the giver, by itself', f.get('payment_intent_data[receipt_email]') === 'giver@example.com');
t('the receipt holds the way to the card, the page says it never renews and starts at opening', f.get('payment_intent_data[description]').includes('/gift?k=' + KEY) && /never renews, for you or for them\. Their year starts when they open the gift/.test(f.get('custom_text[submit][message]')) && f.get('payment_intent_data[metadata][lc]') === 'gift');
t('the address of the receiver never goes to Stripe', ![...f.values()].some((v) => /tom@example/i.test(v)) && a.to_email === 'tom@example.com' && a.cents === YEAR && a.from_name === 'Anna', a);
fresh(); j = await post('gift', { plan: 'month' }); f = co(); t('one month without any address: the first-month price', j.ok && f.get('line_items[0][price_data][unit_amount]') === '999' && !f.get('customer_email') && /Their month starts/.test(f.get('custom_text[submit][message]')), j);
/* LC205 (9.140.0): lifetime access as a gift, also for somebody who asked for it */
fresh(); j = await post('gift_quote'); t('the page knows the price of lifetime access', j.life_cents === 20000 && j.life_next === 30000 && j.life_left === null, j);
fresh(); S.life = { why: 'off' }; j = await post('gift_quote'); t('not for sale: no price, and no gift', j.life_cents === 0 && (await post('gift', { plan: 'life' })).reason === 'off' && !co()); fresh(); S.life = 'throw'; t('the lifetime part is not there: closed', (await post('gift', { plan: 'life' })).reason === 'off' && !co());
fresh(); j = await post('gift', { plan: 'life', cents: 20000, wish: 'ABCDEFGHJK', to_name: 'Sam' }); f = co(); a = ran(/_lc171_new/)[0][1][0]; a = typeof a === 'string' ? JSON.parse(a) : a; t('lifetime access for somebody who asked: one payment, and the words say what lifetime is', j.ok && f.get('mode') === 'payment' && f.get('line_items[0][price_data][unit_amount]') === '20000' && /as long as Lanckriet Chess exists/.test(f.get('custom_text[submit][message]')) && /They asked for it/.test(f.get('line_items[0][price_data][product_data][description]')) && a.wish === 'ABCDEFGHJK' && a.plan === 'life', j);
fresh(); t('another price than the page showed: refused', (await post('gift', { plan: 'life', cents: 19000 })).reason === 'changed' && !co());
fresh(); S.gift = 'throw'; j = await post('gift', { plan: 'month' }); t('the database part is not there: closed, no checkout', j._s === 503 && !co(), j);
fresh(); S.down = true; j = await post('gift', { plan: 'month' }); t('Stripe down: an error, no gift that looks paid', !j.ok && !ran(/_lc171_paid/).length, j);

const paid = { id: 'cs_test_gift', mode: 'payment', payment_status: 'paid', amount_total: 999, payment_intent: 'pi_gift', customer_details: { email: 'Giver@Example.com' }, metadata: { lc: 'gift', gift: '7', plan: 'month' } };
fresh(); let s = await hook('checkout.session.completed', paid), p = ran(/_lc171_paid/)[0]; t('paid: marked once with the address of the payer, and no licence yet', s === 200 && String(p[1][0]) === '7' && p[1][1] === 'cs_test_gift' && p[1][2] === 'pi_gift' && p[1][3] === 'giver@example.com' && +p[1][4] === 999 && !ran(/_lc_create_license/).length, [s, p]);
fresh(); s = await hook('checkout.session.completed', Object.assign({}, paid, { payment_status: 'unpaid' })); t('a payment that is not in yet: nothing', s === 200 && !ran(/_lc171_paid/).length);
fresh(); S.paid = null; s = await hook('checkout.session.completed', paid); t('the database did not answer: Stripe must send it again', s >= 500, s);
fresh(); s = await hook('checkout.session.async_payment_succeeded', paid); t('a slow bank payment that arrives later counts too', s === 200 && ran(/_lc171_paid/).length === 1, s);
fresh(); s = await hook('charge.refunded', { id: 'ch_1', refunded: true, payment_intent: 'pi_gift', metadata: {} }); t('all the money back: the gift is taken back', s === 200 && ran(/_lc171_refund/)[0][1][0] === 'pi_gift' && !ran(/kids|licenses/i).length);
fresh(); s = await hook('charge.refunded', { id: 'ch_2', refunded: true, payment_intent: 'pi_other', metadata: {} }); t('another payment that is refunded goes its own way', s === 200 && ran(/_lc171_refund/).length === 1);
fresh(); s = await hook('charge.refunded', { id: 'ch_1', refunded: false, amount_refunded: 100, payment_intent: 'pi_gift', metadata: { lc: 'gift' } }); t('a part of the money back: the gift stays', s === 200 && !ran(/_lc171_refund/).length);

fresh(); t('the check wants a real key', (await post('gift_check', { key: 'x' })).reason === 'bad_input' && (await post('gift_check', { key: KEY })).reason === 'unknown' && !forms.length);
fresh(); S.row = { status: 'new', session_id: 'cs_test_gift' }; S.sess = paid; j = await post('gift_check', { key: KEY }); t('back before the webhook: Stripe is asked about this session, then it is paid', j.paid === true && ran(/_lc171_paid/).length === 1 && forms[0][0] === 'GET checkout/sessions/cs_test_gift', j);
fresh(); S.row = { status: 'new', session_id: 'cs_test_gift' }; S.sess = Object.assign({}, paid, { payment_status: 'unpaid' }); j = await post('gift_check', { key: KEY }); t('not paid at Stripe: not paid here', j.ok && j.paid === false && !ran(/_lc171_paid/).length);
fresh(); S.row = { status: 'paid', session_id: 'cs_test_gift' }; j = await post('gift_check', { key: KEY }); t('already paid: Stripe is not asked again', j.paid === true && !forms.length);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
