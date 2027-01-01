/* LC155 (9.122.0): the `newyear` route: the database decides, what the page showed is what is charged, trial first, once per account.
   Fake database, Stripe and Auth. node tests/lc155_stripe.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const seen = [], S = {}; let forms = [], failOn = '', coupons = new Set();
const reset = () => Object.assign(S, { offer: { why: 'ok', newyear: true, std_cents: 3900, month_cents: 1999, first_cents: 999, trial_ok: false, trial_days: 14 }, hold: { ok: true }, sale: null });
reset();
const sql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/lc_ops_tokens/.test(q)) r = a[0] === 'tok_live_abcdefghijklmnopqrstuvwxyz' ? [{ ok: 1 }] : [];
    else if (/_lc155_offer/.test(q)) { if (S.offer === 'throw') throw new Error('missing'); r = [{ o: S.offer }]; }
    else if (/_lc155_open/.test(q)) r = [{ h: S.hold }];
    else if (/SELECT session_id FROM public\.lc155_claims/.test(q)) r = S.open ? [{ session_id: 'cs_test_open' + S.open }] : [];
    else if (/SELECT customer_id FROM public\.lc73_customers/.test(q)) r = S.cus ? [{ customer_id: S.cus }] : [];
    else if (/_lc204_offer/.test(q)) r = [{ o: { why: 'ok', step: 1, full_cents: 20000, credit_cents: 0, cents: 20000 } }];
    else if (/_lc171_new/.test(q)) r = [{ g: { ok: true, id: 9, key: 'c'.repeat(40) } }];
    else if (/_lc155_year/.test(q)) r = [{ y: S.year }];
    else if (/SELECT subscription_id AS id FROM arena/.test(q)) r = (S.mine || []).map((id) => ({ id }));
    else if (/SELECT \* FROM arena\.lc34_pro_sales WHERE session_id/.test(q)) r = S.sale ? [S.sale] : [];
    else if (/_lc_create_license/.test(q)) r = [{ license_key: 'LC-KEY' }];
    else if (/_lc106_reward/.test(q)) r = [{ r: { kind: 'pct', pct: 20 } }];
    r.count = 1; return r; }, begin: async (f) => f(sql) };
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify(/good/.test(o.headers.Authorization) ? { email: 'a@b.co' } : {}), { status: /good/.test(o.headers.Authorization) ? 200 : 401 });
  const p = u.replace(/^.*\/v1\//, '');
  if (/^checkout\/sessions\/cs_test_open/.test(p)) return new Response(JSON.stringify({ id: p.slice(18), metadata: /guest$/.test(p) ? { guest: '1' } : {} }), { status: 200 });
  if (failOn && p.startsWith(failOn)) return new Response('{"error":{"message":"boom"}}', { status: 500 });
  if (/^subscriptions\//.test(p)) { forms.push([(o.method || 'GET') + ' ' + p, new URLSearchParams(o.body || '')]); const id = p.slice(14), x = (S.subs || {})[id]; if (o.method === 'DELETE' && S.delFail-- > 0) return new Response('{}', { status: 500 }); if (!x) return new Response('{}', { status: 404 }); const f = new URLSearchParams(o.body || ''); if (f.get('cancel_at_period_end')) x.cancel_at_period_end = f.get('cancel_at_period_end') === 'true'; return new Response(JSON.stringify(x), { status: 200 }); }
  if (/^billing_portal/.test(p)) return new Response(JSON.stringify({ url: 'https://billing.stripe.com/p/session/x' }), { status: S.portal ? 200 : 400 });
  if (/^coupons\//.test(p)) return new Response('{}', { status: coupons.has(p.slice(8)) ? 200 : 404 });
  const f = new URLSearchParams(o.body || ''); forms.push([p, f]); if (p === 'coupons') coupons.add(f.get('id'));
  return new Response(JSON.stringify({ id: 'cs_test_ny', url: 'https://checkout.stripe.com/c/pay/ny' }), { status: 200 }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890' };
let h = makeStripeHandler(sql, env, fetchImpl); const fresh = () => { h = makeStripeHandler(sql, env, fetchImpl); forms = []; seen.length = 0; };
const call = async (b) => (await h(new Request('https://x.supabase.co/functions/v1/stripe/newyear', { method: 'POST', body: JSON.stringify(b) }))).json();
const TOK = 'good.token.abcdefghijklmnopqrstuvwxyz', B = (o) => Object.assign({ token: TOK, consent: true, consent_text: 'I ask for Pro to start right away and I pay this price.', first_cents: 999, std_cents: 3900, trial_days: 0 }, o);
const co = () => (forms.find((x) => x[0] === 'checkout/sessions') || [])[1], ran = (re) => seen.some(([q]) => re.test(q));

t('signed out: sign in first', (await call({})).reason === 'sign_in');
for (const w of ['off', 'used', 'already_member']) { fresh(); S.offer = { why: w }; t('the database says ' + w + ': refused, no checkout', (await call(B())).reason === w && !co()); }
fresh(); S.offer = 'throw'; t('missing SQL: closed', (await call(B())).reason === 'not_ready' && !co());
fresh(); reset(); t('no ticked box: refused', (await call(B({ consent: false }))).reason === 'consent' && !co());
t('the page showed another price: refused', (await call(B({ std_cents: 999 }))).reason === 'changed' && (await call(B({ trial_days: 14 }))).reason === 'changed' && !co());
fresh(); let j = await call(B()), f = co();
t('trial used: 39 a month with 29.01 off the first payment', j.ok && f.get('mode') === 'subscription' && f.get('line_items[0][price_data][unit_amount]') === '3900' && f.get('line_items[0][price_data][recurring][interval]') === 'month' && f.get('discounts[0][coupon]') === 'LC-NY2901' && !f.get('subscription_data[trial_period_days]'));
let c = forms.find((x) => x[0] === 'coupons')[1]; t('that coupon is 29.01, once, named after the sale', c.get('amount_off') === '2901' && c.get('duration') === 'once' && /New Year price/.test(c.get('name')));
t('the text on the Stripe page names both prices', /EUR 9\.99 for your first month, then EUR 39\.00 a month until you cancel/.test(f.get('custom_text[submit][message]')));
t('the Sprint price is not stacked on top, and the session is stored', !f.get('metadata[sprint]') && ran(/_lc155_session/) && f.get('metadata[offer]') === 'lc155');
t('the consent is stored under a flow the table accepts', seen.some(([q, a]) => /_lc99_consent/.test(q) && a[1] === 'monthly'));
fresh(); S.offer.trial_ok = true; j = await call(B({ trial_days: 14 })); f = co(); c = forms.find((x) => x[0] === 'coupons')[1];
t('trial not used: 14 free days first', j.ok && f.get('subscription_data[trial_period_days]') === '14' && f.get('metadata[trial]') === '1' && f.get('payment_method_collection') === 'always');
t('its coupon runs one month, so the EUR 0 invoice cannot use it up', f.get('discounts[0][coupon]') === 'LC-NY2901T' && c.get('duration') === 'repeating' && c.get('duration_in_months') === '1');
t('the text says EUR 0 today', /EUR 0 today\. After 14 free days you pay EUR 9\.99 for your first month, then EUR 39\.00 a month/.test(f.get('custom_text[submit][message]')) && f.get('custom_text[submit][message]').length <= 1200);
/* 9.139.0: the road of /start asks for the first month today; the free days are for who wants to try it first */
fresh(); reset(); coupons.clear(); S.offer.trial_ok = true; j = await call(B({ pay_now: true })); f = co(); c = (forms.find((x) => x[0] === 'coupons') || [0, new Map()])[1];
t('pay today although the free days are still there: 9.99 now, no trial, the coupon of a first payment', j.ok && j.trial_days === 0 && !f.get('subscription_data[trial_period_days]') && !f.get('metadata[trial]') && f.get('discounts[0][coupon]') === 'LC-NY2901' && c.get('duration') === 'once' && /Today: EUR 9\.99 for your first month, then EUR 39\.00 a month/.test(f.get('custom_text[submit][message]')));
fresh(); t('a page that shows free days cannot ask to pay today, and the other way round', (await call(B({ pay_now: true, trial_days: 14 }))).reason === 'changed' && (await call(B({ trial_days: 0 }))).reason === 'changed' && !co());
fresh(); reset(); S.offer.trial_ok = true; j = await call(B({ token: '', guest_email: 'new.player@example.com', pay_now: true, ret: 'start' })); f = co();
t('from /start with only an address: paid today, and leaving the payment page leads back to the same chat', j.ok && !f.get('subscription_data[trial_period_days]') && f.get('metadata[guest]') === '1' && /\/start\?back=1$/.test(f.get('cancel_url')) && /app\.html#upgrades\?paid=/.test(f.get('success_url').replace('%23', '#')));
fresh(); reset(); S.offer.first_cents = 1999; S.offer.newyear = false; j = await call(B({ first_cents: 1999 })); f = co();
c = (forms.find((x) => x[0] === 'coupons') || [0, new Map()])[1];
t('after 10 January: one month at 19.99, then 39, a coupon with its own name, counted as entry', j.ok && f.get('line_items[0][price_data][unit_amount]') === '3900' && f.get('discounts[0][coupon]') === 'LC-NY1901' && c.get('name') === 'Your first month of Pro' && /Today: EUR 19\.99 for your first month, then EUR 39\.00 a month/.test(f.get('custom_text[submit][message]')) && seen.some(([q, a]) => /_lc155_open/.test(q) && a[1] === 'entry'));
t('all your money back in the first 14 days, on the Stripe page and the receipt', /Withdraw within 14 days and you get all your money back/.test(f.get('custom_text[submit][message]')) && /you get all your money back/.test(f.get('subscription_data[description]')));
fresh(); reset(); S.hold = { ok: false, reason: 'in_progress', url: 'https://checkout.stripe.com/c/pay/open' }; j = await call(B()); t('an open checkout is reused', j.ok && j.reused && !co());
/* 9.132.0: without an account, with only an e-mail address */
{ const G = (o) => B(Object.assign({ token: '', guest_email: ' New.Player@Example.com ', trial_days: 14 }, o));
  fresh(); reset(); S.offer.trial_ok = true; S.cus = 'cus_old'; j = await call(G()); f = co();
  t('a typed address opens the checkout: 14 free days, the address on it, marked as a guest', j.ok && f.get('customer_email') === 'new.player@example.com' && f.get('subscription_data[trial_period_days]') === '14' && f.get('metadata[guest]') === '1' && f.get('metadata[offer]') === 'lc155');
  t('never the customer (and the saved card) of somebody who has that address', !f.get('customer') && !ran(/SELECT customer_id FROM public\.lc73_customers/));
  t('the consent is stored with the address', seen.some(([q, a]) => /_lc99_consent/.test(q) && a[0] === 'new.player@example.com'));
  for (const w of ['used', 'already_member']) { fresh(); reset(); S.offer = { why: w, trial_ok: false }; t('an address that ' + w + ': one answer, sign in first', (await call(G())).reason === 'known' && !co()); }
  fresh(); reset(); S.offer.trial_ok = false; t('an address that had its free days: the same answer', (await call(G())).reason === 'known' && !co());
  fresh(); reset(); t('not an address: refused', (await call(G({ guest_email: 'nobody' }))).reason === 'bad_email' && (await call(G({ guest_email: '' }))).reason === 'sign_in' && !co());
  fresh(); reset(); S.offer.trial_ok = true; t('no ticked box: refused', (await call(G({ consent: false }))).reason === 'consent' && !co());
  fresh(); reset(); S.offer = { why: 'off' }; t('switched off: off', (await call(G())).reason === 'off' && !co());
  const open = { ok: false, reason: 'in_progress', url: 'https://checkout.stripe.com/c/pay/open' };
  fresh(); reset(); S.offer.trial_ok = true; S.hold = open; S.open = 'guest'; j = await call(G()); t('his own open checkout comes back', j.ok && j.reused && !co());
  fresh(); reset(); S.offer.trial_ok = true; S.hold = open; S.open = 'member'; j = await call(G()); t('a checkout that a signed-in member opened is not handed over', !j.ok && j.reason === 'known' && !j.url && !co()); S.open = ''; S.cus = ''; }
fresh(); reset(); coupons.clear(); failOn = 'coupons'; j = await call(B()); t('no coupon = no checkout at a higher price, the reservation is released', !j.ok && !co() && ran(/_lc155_release/) && ran(/DELETE FROM arena\.lc34_pro_sales/));
fresh(); failOn = 'checkout'; j = await call(B()); t('Stripe down: refused and released', !j.ok && ran(/_lc155_release/)); failOn = '';
{ fresh(); reset(); const op = async (token) => (await h(new Request('https://x.supabase.co/functions/v1/stripe/ops', { method: 'POST', body: JSON.stringify({ token, op: 'selftest' }) }))).json();
  t('the self-test needs the one-time token', (await op('tok_wrong_abcdefghijklmnopqrstuvwxyz')).reason === 'forbidden' && !co());
  const r = await op('tok_live_abcdefghijklmnopqrstuvwxyz'), made = forms.filter((x) => x[0] === 'checkout/sessions');
  t('it makes the three checkouts, lifetime and the three gifts and expires each one', r.runs.map((x) => x.name).join() === 'trial,today,year,lifetime,gift-month,gift-year,gift-life' && made.length === 7 && made[3][1].get('mode') === 'payment' && made[3][1].get('line_items[0][price_data][unit_amount]') === '20000' && made[4][1].get('line_items[0][price_data][unit_amount]') === '999' && ran(/DELETE FROM public\.lc171_gifts/) && made[0][1].get('subscription_data[trial_period_days]') === '14' && !made[1][1].get('subscription_data[trial_period_days]') && made[2][1].get('line_items[0][price_data][recurring][interval]') === 'year' && forms.filter((x) => /\/expire$/.test(x[0])).length === 7);
  t('it stores no consent', !ran(/_lc99_consent/)); }
const hook = async (ev) => { const raw = JSON.stringify(ev), ts = Math.floor(Date.now() / 1000); return h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=' + ts + ',v1=' + createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex') }, body: raw })); };
fresh(); S.sale = { session_id: 'cs_test_ny', email: 'a@b.co', plan: 'monthly', tier: 2, amount_cents: 3900, device: '' };
const ev = (type, m, o) => ({ id: 'evt_' + Math.random().toString(36).slice(2), type, data: { object: Object.assign({ id: 'cs_test_ny', mode: 'subscription', payment_status: 'paid', amount_total: 999, subscription: 'sub_1', customer: 'cus_1', customer_details: { email: 'a@b.co' }, metadata: Object.assign({ lc: 'pro', offer: 'lc155' }, m) }, o) } });
await hook(ev('checkout.session.completed', {}));
t('paid: claimed, a licence, and the books say 9.99', ran(/_lc155_paid/) && ran(/_lc_create_license/) && seen.some(([q, a]) => /SET amount_cents/.test(q) && a[0] === 999));
fresh(); await hook(ev('checkout.session.completed', { trial: '1', trial_days: '7' }, { payment_status: 'no_payment_required', amount_total: 0 }));
t('trial started: claimed, the trial is stored, no EUR 39 rescue offer later', ran(/_lc155_paid/) && ran(/INSERT INTO public\.lc73_trials/) && ran(/SET rescue_used = true WHERE session_id/) && !ran(/SET amount_cents/));
fresh(); await hook(ev('checkout.session.expired', {})); t('expired: the claim is free again', ran(/_lc155_expired/));
/* LC156: after the month */
const to = async (path, b) => (await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(b) }))).json();
const YB = (o) => Object.assign({ token: TOK, consent: true, consent_text: 'I ask for my Pro year to start right away.', yearly_cents: 19950 }, o), DAY = 86400, T = Math.floor(Date.now() / 1000);
fresh(); reset(); S.year = { ok: false, reason: 'trial_running' }; t('yearly: refused while the free days run', (await to('newyear-year', YB())).reason === 'trial_running' && !co());
fresh(); S.year = { ok: true, sub: 'sub_old1' }; t('yearly: needs the box and the price that was shown', (await to('newyear-year', YB({ consent: false }))).reason === 'consent' && (await to('newyear-year', YB({ yearly_cents: 100 }))).reason === 'changed' && !co());
fresh(); j = await to('newyear-year', YB()); f = co(); t('yearly: the founding price, the old plan named by the database', j.ok && f.get('line_items[0][price_data][unit_amount]') === '19950' && f.get('line_items[0][price_data][recurring][interval]') === 'year' && f.get('metadata[swap_sub]') === 'sub_old1');
fresh(); S.subs = { sub_old1: { id: 'sub_old1', status: 'active', current_period_end: T + 3 * DAY }, sub_new1: { id: 'sub_new1', status: 'active', current_period_end: T + 365 * DAY } }; S.delFail = 1; S.sale = { session_id: 'cs_test_ny', email: 'a@b.co', plan: 'yearly', tier: 2, tranche: 1, amount_cents: 19950, device: '' };
await hook(ev('checkout.session.completed', { offer: '', swap_sub: 'sub_old1' }, { subscription: 'sub_new1', amount_total: 19950 }));
const dels = forms.filter((x) => x[0] === 'DELETE subscriptions/sub_old1').length, ext = forms.find((x) => x[0] === 'POST subscriptions/sub_new1');
t('yearly paid: the monthly plan is stopped (a failed try is repeated)', dels === 2);
t('yearly paid: the 3 days already paid move to the year', ext && Math.abs(+ext[1].get('trial_end') - (T + 368 * DAY)) < 5 && ext[1].get('metadata[kept_days]') === '3' && seen.some(([q, a]) => /make_interval/.test(q) && a[0] === 3));
/* manage subscription */
fresh(); S.mine = ['sub_m1']; S.subs = { sub_m1: { id: 'sub_m1', status: 'trialing', trial_end: T + 5 * DAY, customer: 'cus_1', metadata: { offer: 'lc155', first_cents: '999' }, items: { data: [{ price: { unit_amount: 3900, recurring: { interval: 'month' } } }] } }, sub_other: { id: 'sub_other', status: 'active' } };
j = await to('mysub', { token: TOK }); t('manage: the free days, then 9.99, then 39', j.ok && j.subs.length === 1 && j.subs[0].trial && j.subs[0].next_cents === 999 && j.subs[0].cents === 3900 && !j.subs[0].stopping);
t('manage: signed out is refused', (await to('mysub', {})).reason === 'sign_in');
t("manage: somebody else's subscription is refused", (await to('mysub', { token: TOK, op: 'cancel', id: 'sub_other' })).reason === 'no_subscription' && !forms.some((x) => x[0] === 'POST subscriptions/sub_other'));
j = await to('mysub', { token: TOK, op: 'cancel', id: 'sub_m1' }); t('manage: cancel at the end of the period', j.ok && j.sub.stopping && S.subs.sub_m1.cancel_at_period_end === true);
j = await to('mysub', { token: TOK, op: 'resume', id: 'sub_m1' }); t('manage: undo', j.ok && !j.sub.stopping);
t('manage: no Stripe page set up = said, never a dead end', (await to('mysub', { token: TOK, op: 'portal', id: 'sub_m1' })).reason === 'portal_off'); S.portal = true; t('manage: the Stripe page for the card', /^https:\/\/billing\.stripe\.com/.test((await to('mysub', { token: TOK, op: 'portal', id: 'sub_m1' })).url));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
