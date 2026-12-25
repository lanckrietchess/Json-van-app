/* 9.93.0 (LC125): Kids in the Stripe function. Fake database, fake Stripe.
   Route "kids": a plan and the ticked box are needed; the checkout is a monthly / yearly subscription at KIDS_MONTH_CENTS / KIDS_YEAR_CENTS,
   comes back to the app's #kids, writes a kids_subs row. The webhook pays it: the access is kids_subs.until (9.129.0: a licence of
   tier 1 is refused by the live table), once. A renewal (invoice.paid) moves the end; the end of the subscription marks it canceled (the paid time runs out); a refund ends it.
   A missing kids_subs table refuses the checkout (not_ready). The 500 Elo milestone: a Pro checkout gets the LC-KIDS20 coupon once
   (instead of the referral discount) and the webhook marks it used.
   node tests/kids_stripe.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const seen = [];
const S = { noTable: false, kid: null, reward: 0, sale: null };
const fakeSql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/FROM public\.kids_subs LIMIT 1/.test(q)) { if (S.noTable) throw Object.assign(new Error('relation "public.kids_subs" does not exist'), { code: '42P01' }); r = []; }
    else if (/SELECT license_key FROM public\.kids_subs WHERE session_id/.test(q)) r = S.kid && S.kid.license_key ? [{ license_key: S.kid.license_key }] : [];
    else if (/SELECT \* FROM public\.kids_subs WHERE subscription_id/.test(q)) r = S.kid ? [S.kid] : [];
    else if (/SELECT \* FROM public\.kids_subs WHERE customer_id/.test(q)) r = S.kid ? [S.kid] : [];
    else if (/_kids_reward_pct/.test(q)) r = [{ p: S.reward }];
    else if (/_lc106_reward/.test(q)) r = [{ r: null, p: 0 }];
    else if (/_lc_create_license/.test(q)) r = [{ license_key: 'LC-KIDS-1' }];
    else if (/FROM public\.lc89_cfg WHERE k = 'paywall'/.test(q)) r = [];
    else if (/GROUP BY tranche, status/.test(q)) r = [];
    else if (/SELECT slot FROM/.test(q)) r = [];
    else if (/lc73_discount_for/.test(q)) r = [{ k: 'invitee' }];
    else if (/FROM public\.lc73_customers/.test(q)) r = [];
    else if (/SELECT \* FROM arena\.lc34_pro_sales WHERE session_id/.test(q)) r = [{ session_id: 'cs_pro', tier: 2, plan: 'yearly', email: 'mum@x.be', amount_cents: 19950, tranche: 1, device: 'dev_abcdefgh1' }];
    else if (/lc27_events/.test(q)) r = [];
    r.count = 1; return r; }, begin: async (f) => f(fakeSql) };
const forms = [];
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify({ email: 'mum@x.be' }), { status: 200 });
  if (/\/v1\/coupons/.test(u)) return new Response(JSON.stringify({ id: 'LC-KIDS20' }), { status: o.method === 'GET' ? 404 : 200 });
  forms.push(new URLSearchParams(o.body || ''));
  return new Response(JSON.stringify({ id: 'cs_kids1', url: 'https://checkout.stripe.com/c/pay/k1' }), { status: 200 });
};
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890', APP_URL: 'https://lanckrietchesstrainerhub.vercel.app/app.html', KIDS_MONTH_CENTS: '899', KIDS_YEAR_CENTS: '6900' };
let h = makeStripeHandler(fakeSql, env, fetchImpl);
const call = async (path, body) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(body) })); const j = await r.json(); j._status = r.status; return j; };
const ran = (re) => seen.filter(([q]) => re.test(q));

let j = await call('kids', { plan: 'week', consent: true });
t('a bad plan is refused', j.ok === false && j.reason === 'bad_plan');
j = await call('kids', { plan: 'month' });
t('without the ticked box: refused', j.ok === false && j.reason === 'consent' && forms.length === 0);
j = await call('kids', { plan: 'year', email: 'Mum@x.be', consent: true, consent_text: 'I ask for Lanckriet Chess Kids to start right away and I can still withdraw within 14 days.' });
let f = forms.pop();
t('yearly: a subscription checkout at KIDS_YEAR_CENTS back to #kids', j.ok && f.get('mode') === 'subscription' && f.get('line_items[0][price_data][unit_amount]') === '6900' && f.get('line_items[0][price_data][recurring][interval]') === 'year' && /paid=kids/.test(f.get('success_url')) && /#kids$/.test(f.get('success_url')) && f.get('metadata[lc]') === 'kids' && f.get('customer_email') === 'mum@x.be');
t('the kids_subs row is written', ran(/INSERT INTO public\.kids_subs/).length === 1);
j = await call('kids', { plan: 'month', consent: true }); f = forms.pop();
t('monthly: KIDS_MONTH_CENTS, no e-mail needed', j.ok && f.get('line_items[0][price_data][unit_amount]') === '899' && !f.get('customer_email'));
S.noTable = true; j = await call('kids', { plan: 'month', consent: true });
t('no kids_subs table: refused, no checkout', j.ok === false && j.reason === 'not_ready'); S.noTable = false;

const hook = async (ev) => { const raw = JSON.stringify(ev), ts = Math.floor(Date.now() / 1000), sig = 't=' + ts + ',v1=' + createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex');
  return h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': sig }, body: raw })); };
seen.length = 0;
let w = await hook({ id: 'evt_k1', type: 'checkout.session.completed', data: { object: { id: 'cs_kids1', mode: 'subscription', payment_status: 'paid', amount_total: 6900, subscription: 'sub_K1', customer: 'cus_K1', customer_details: { email: 'mum@x.be' }, metadata: { lc: 'kids', plan: 'year' } } } });
const acc = ran(/UPDATE public\.kids_subs SET until/)[0];
t('paid: the end of the paid time on the row itself, no licence of tier 1 (the live table refuses it)', w.status === 200 && acc && Date.parse(acc[1][0]) > Date.now() + 28 * 864e5 && acc[1][2] === 'cs_kids1' && ran(/_lc_create_license/).length === 0);
t('paid: the row is marked paid with the subscription', ran(/UPDATE public\.kids_subs SET status = 'paid'/).length === 1);
S.kid = { session_id: 'cs_kids1', license_key: 'LC-KIDS-1', subscription_id: 'sub_K1', customer_id: 'cus_K1', status: 'paid' };
seen.length = 0;
w = await hook({ id: 'evt_k1b', type: 'checkout.session.completed', data: { object: { id: 'cs_kids1', mode: 'subscription', payment_status: 'paid', customer_details: { email: 'mum@x.be' }, metadata: { lc: 'kids', plan: 'year' } } } });
t('the same payment twice: once', ran(/UPDATE public\.kids_subs SET until/).length === 0);
seen.length = 0;
w = await hook({ id: 'evt_k2', type: 'invoice.paid', data: { object: { id: 'in_1', subscription: 'sub_K1', amount_paid: 6900, billing_reason: 'subscription_cycle', lines: { data: [{ period: { end: 1830000000 } }] } } } });
t('a renewal moves the end', w.status === 200 && ran(/UPDATE public\.kids_subs SET until = GREATEST/).length === 1);
seen.length = 0;
w = await hook({ id: 'evt_k3', type: 'customer.subscription.deleted', data: { object: { id: 'sub_K1', object: 'subscription' } } });
t('the end of the subscription: canceled, the paid time stays', ran(/SET status = 'canceled'/).length === 1 && ran(/until = now\(\)/).length === 0);
seen.length = 0;
w = await hook({ id: 'evt_k4', type: 'charge.refunded', data: { object: { id: 'ch_1', refunded: true, customer: 'cus_K1' } } });
t('a refund ends it at once', ran(/SET status = 'refunded', ended_at = now\(\), until = now\(\)/).length === 1);
/* the milestone discount on Pro */
S.reward = 20; forms.length = 0;
j = await call('subscribe', { plan: 'yearly', email: 'mum@x.be' }); f = forms.pop();
t('milestone: a Pro checkout gets LC-KIDS20 instead of the referral discount', j.ok && f.get('discounts[0][coupon]') === 'LC-KIDS20' && f.get('metadata[kids_disc]') === '1');
S.reward = 0; forms.length = 0;
j = await call('subscribe', { plan: 'yearly', email: 'mum@x.be' }); f = forms.pop();
t('no milestone: no Kids coupon', j.ok && f.get('discounts[0][coupon]') !== 'LC-KIDS20' && !f.get('metadata[kids_disc]'));
seen.length = 0;
w = await hook({ id: 'evt_p1', type: 'checkout.session.completed', data: { object: { id: 'cs_pro', mode: 'subscription', payment_status: 'paid', amount_total: 15960, subscription: 'sub_P1', customer: 'cus_P1', customer_details: { email: 'mum@x.be' }, metadata: { lc: 'pro', plan: 'yearly', kids_disc: '1' } } } });
t('milestone price used once after the payment', ran(/_kids_reward_used/).length === 1);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
