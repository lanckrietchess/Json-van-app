/* LC191 (9.137.0): the money side. A fair price: only with the signature, the page's price is the price that is charged, the coupon and the texts follow. A pause:
   nothing is charged, the paid days stay, a failure at Stripe opens Pro again. All the money back: every payment, once, then the subscription stops. A month for
   both after the first real payment. Fake database, Stripe and Auth. node tests/lc191_stripe.test.mjs */
import { makeStripeHandler, fairPrice, managedForm } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const S = {}, DAY = 86400, NOW = Math.floor(Date.now() / 1000), SIG = 'a1b2c3d4e5f6a7b8c9d0e1f2'; let seen = [], forms = [];
const OFFER = (x) => Object.assign({ why: 'ok', newyear: true, std_cents: 3900, month_cents: 1999, first_cents: 999, trial_ok: false, trial_days: 7 }, x);
const FAIR = () => OFFER({ std_cents: 1349, month_cents: 699, first_cents: 349, fair: { c: 'IN', f: 0.35, sig: SIG, first_full: 999, std_full: 3900 } });
const sql = { unsafe: async (q, a) => { seen.push([q, a || []]); let r = []; const one = (k, v) => [{ [k]: v }];
  if (/_lc191_offer/.test(q)) r = one('o', a[1] === 'IN' && a[2] === SIG ? FAIR() : OFFER());
  else if (/_lc155_offer/.test(q)) r = one('o', OFFER());
  else if (/'managed' AS m/.test(q)) r = one('m', S.managed ? 'true' : null);
  else if (/_lc155_open/.test(q)) r = one('h', { ok: true });
  else if (/_lc155_year/.test(q)) r = one('y', { ok: true, sub: 'sub_m1' });
  else if (/_lc191_check/.test(q)) r = one('f', a[0] === 'IN' && a[1] === SIG ? '0.35' : '1');
  else if (/_lc191_can_pause/.test(q)) { if (S.noSql) throw new Error('missing'); r = [{ d: S.left ?? 120, r: S.refunded ? 1 : 0 }]; }
  else if (/count\(\*\) AS n FROM public\.lc191_refunds/.test(q)) { if (S.noSql) throw new Error('missing'); r = one('n', S.refunded ? 1 : 0); }
  else if (/_lc191_pause\(/.test(q)) r = one('p', S.pause || { ok: true, id: 7 });
  else if (/_lc191_resume/.test(q)) r = one('p', S.resume || { ok: true, id: 7, left: 10 * DAY });
  else if (/_lc191_give\(/.test(q)) r = one('g', S.give || { ok: false });
  else if (/_lc191_free_month/.test(q)) r = one('ok', true);
  else if (/FROM public\.lc191_pauses/.test(q)) r = S.held ? one('ok', 1) : [];
  else if (/SELECT subscription_id AS id FROM arena/.test(q)) r = (S.mine || []).map((id) => ({ id }));
  else if (/SELECT \* FROM arena\.lc34_pro_sales WHERE/.test(q)) r = S.sale ? [S.sale] : [];
  else if (/SELECT session_id FROM public\.lc73_trials/.test(q)) r = S.trialRow ? [{ session_id: 'cs_t' }] : [];
  else if (/_lc_create_license/.test(q)) r = [{ license_key: 'LC-KEY' }];
  r.count = 1; return r; }, begin: async (f) => f(sql) };
const fetchImpl = async (u, o) => {
  if (/\/auth\/v1\/user$/.test(u)) return new Response(JSON.stringify(/good/.test(o.headers.Authorization) ? { email: 'a@b.co' } : {}), { status: /good/.test(o.headers.Authorization) ? 200 : 401 });
  const p = u.replace(/^.*\/v1\//, ''), f = new URLSearchParams(o.body || ''), J = (x, s) => new Response(JSON.stringify(x), { status: s || 200 }); forms.push([(o.method || 'GET') + ' ' + p, f, o.headers || {}]);
  if (S.down && new RegExp(S.down).test((o.method || 'GET') + ' ' + p)) return J({ error: { message: S.downText || 'boom' } }, 500);
  if (/^subscriptions\//.test(p)) { const x = (S.subs || {})[p.slice(14)]; if (!x) return J({}, 404); if (o.method === 'DELETE') { x.status = 'canceled'; return J(x); } if (f.get('trial_end')) { x.trial_end = f.get('trial_end') === 'now' ? NOW : +f.get('trial_end'); x.status = f.get('trial_end') === 'now' ? 'active' : 'trialing'; x.current_period_end = x.trial_end; } x.metadata = Object.assign({}, x.metadata); for (const [k, v] of f) { const m = /^metadata\[(\w+)\]$/.exec(k); if (m) { if (v) x.metadata[m[1]] = v; else delete x.metadata[m[1]]; } } return J(x); }
  if (/^invoices\?/.test(p)) return J({ data: S.inv || [] });
  if (/^invoice_payments\?/.test(p)) return J({ data: [{ payment: { type: 'payment_intent', payment_intent: 'pi_new' } }] });
  if (/^coupons\//.test(p)) return J({}, 404);
  return J({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/x' }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890' };
let h; const fresh = (x) => { for (const k in S) delete S[k]; Object.assign(S, x || {}); h = makeStripeHandler(sql, env, fetchImpl); forms = []; seen = []; };
const to = async (path, b) => (await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(b) }))).json();
const TOK = 'good.token.abcdefghijklmnopqrstuvwxyz', B = (o) => Object.assign({ token: TOK, consent: true, consent_text: 'I ask for Pro to start right away and I pay this price.', first_cents: 999, std_cents: 3900, trial_days: 0 }, o);
const co = () => (forms.find((x) => x[0] === 'POST checkout/sessions') || [])[1], ran = (re, k) => seen.some(([q, a]) => re.test(q) && (!k || k(a))), sent = (re) => forms.filter((x) => re.test(x[0]));

/* 1. a fair price */
t('the same sum as the database', [[999, .35], [3900, .35], [19950, .35], [999, .6], [3900, .6], [3900, 1], [200, .35], [0, .35]].map(([c, f]) => fairPrice(c, f)).join() === '349,1349,6999,599,2349,3900,149,0');
fresh(); let j = await to('newyear', B({ first_cents: 349, std_cents: 1349, fair: { c: 'IN', sig: SIG } })), f = co();
t('India: 13.49 a month with 10.00 off the first payment', j.ok && f.get('line_items[0][price_data][unit_amount]') === '1349' && f.get('discounts[0][coupon]') === 'LC-NY1000' && f.get('metadata[fair]') === 'IN');
t('the Stripe page names both prices, and all the money back', /EUR 3\.49 for your first month, then EUR 13\.49 a month until you cancel/.test(f.get('custom_text[submit][message]')) && /all your money back/.test(f.get('custom_text[submit][message]')));
fresh(); j = await to('newyear', B({ first_cents: 349, std_cents: 1349, fair: { c: 'IN', sig: 'b'.repeat(24) } })); t('a made-up signature: refused, the price is another one', j.reason === 'changed' && !co());
fresh(); j = await to('newyear', B({ first_cents: 349, std_cents: 1349 })); t('no signature: refused', j.reason === 'changed' && !co());
fresh(); j = await to('newyear', B({ fair: { c: "IN' or 1=1", sig: 'x' } })); t('nonsense in the country: the normal price', j.ok && co().get('line_items[0][price_data][unit_amount]') === '3900' && !ran(/_lc191_offer/));
const Y = (o) => Object.assign({ token: TOK, consent: true, consent_text: 'I ask for my Pro year to start right away.' }, o);
fresh(); j = await to('newyear-year', Y({ yearly_cents: 6999, fair: { c: 'IN', sig: SIG } })); f = co(); t('the year follows: 69.99', j.ok && f.get('line_items[0][price_data][unit_amount]') === '6999' && f.get('metadata[fair]') === 'IN' && f.get('metadata[swap_sub]') === 'sub_m1');
t('and the books say 69.99', ran(/SET amount_cents/, (a) => a[0] === 6999));
fresh(); t('the year without the signature: refused at that price, normal at 199.50', (await to('newyear-year', Y({ yearly_cents: 6999 }))).reason === 'changed' && !co() && (await to('newyear-year', Y({ yearly_cents: 19950 }))).ok);

/* Stripe as the seller */
const FORM = { mode: 'subscription', metadata: { lc: 'pro', tier: 2 }, customer: 'cus_1', customer_update: { name: 'auto', address: 'auto' }, 'automatic_tax[enabled]': 'true', payment_method_types: ['card'], custom_text: { submit: { message: 'x' }, after_submit: { message: 'y' } }, 'line_items[0][quantity]': 1, line_items: [{ price_data: { currency: 'eur', unit_amount: 3900, product_data: { name: 'Pro' } } }], payment_intent_data: { receipt_email: 'a@b.co', description: 'd' }, subscription_data: { invoice_settings: { x: 1 }, trial_period_days: 7 } };
const mf = managedForm(FORM); t('what Stripe does itself leaves the form, the rest stays, the price includes the tax', !Object.keys(mf).some((k) => /customer_update|automatic_tax|payment_method_types|custom_text\[submit|receipt_email|invoice_settings/.test(k)) && mf['custom_text[after_submit][message]'] === 'y' && mf['subscription_data[trial_period_days]'] === '7' && mf['line_items[0][price_data][tax_behavior]'] === 'inclusive' && mf['line_items[0][price_data][product_data][tax_code]'] === 'txcd_10103000' && mf['managed_payments[enabled]'] === 'true');
t('not for VIP, the Vault, a donation, or a price that only stands at Stripe', !managedForm(Object.assign({}, FORM, { metadata: { lc: 'pro', tier: 3 } })) && !managedForm(Object.assign({}, FORM, { metadata: { lc: 'vault' } })) && !managedForm(Object.assign({}, FORM, { metadata: {} })) && !managedForm({ metadata: { lc: 'pro' }, line_items: [{ price: 'price_1' }] }));
fresh({ managed: true }); j = await to('newyear', B()); { const x = forms.filter((y) => y[0] === 'POST checkout/sessions'); t('switched on: one call, with the version that knows it, the coupon and the price stay', j.ok && x.length === 1 && x[0][1].get('managed_payments[enabled]') === 'true' && x[0][2]['Stripe-Version'] === '2025-03-31.basil' && x[0][1].get('discounts[0][coupon]') === 'LC-NY2901' && x[0][1].get('line_items[0][price_data][unit_amount]') === '3900' && !x[0][1].get('custom_text[submit][message]')); }
fresh({ managed: true, down: '^POST checkout/sessions$', downText: 'Managed Payments is not activated' }); { j = await to('newyear', B()); const x = forms.filter((y) => y[0] === 'POST checkout/sessions'); t('Stripe refuses it: the normal checkout is tried right after', x.length >= 2 && x[0][1].get('managed_payments[enabled]') === 'true' && !x[1][1].get('managed_payments[enabled]') && !!x[1][1].get('custom_text[submit][message]')); }
fresh(); j = await to('newyear', B()); t('switched off: as before', j.ok && !co().get('managed_payments[enabled]') && !!co().get('custom_text[submit][message]'));

/* 2. a pause */
const SUB = (x) => Object.assign({ id: 'sub_m1', status: 'active', current_period_end: NOW + 18 * DAY, customer: 'cus_1', metadata: {}, items: { data: [{ price: { unit_amount: 3900, recurring: { interval: 'month' } } }] } }, x), mine = (x, s) => fresh(Object.assign({ mine: ['sub_m1'], subs: { sub_m1: SUB(s) } }, x));
const ms = (o) => to('mysub', Object.assign({ token: TOK, id: 'sub_m1' }, o)), near = (a, b) => Math.abs(a - b) < 60;
mine(); j = await ms({ op: 'get' }); t('the page knows how many days may still be paused', j.ok && j.subs[0].can_pause === 120 && j.subs[0].paused === 0);
j = await ms({ op: 'pause', weeks: 4 }); f = sent(/^POST subscriptions\/sub_m1$/)[0][1];
t('four weeks: the next payment moves to the end of the pause plus the days that were paid, nothing is charged', j.ok && near(+f.get('trial_end'), NOW + 46 * DAY) && f.get('proration_behavior') === 'none' && j.left_days === 18 && near(j.sub.paused / 1000, NOW + 28 * DAY));
t('the database is asked first, with the days', ran(/_lc191_pause\(/, (a) => a[1] === 'sub_m1' && near(a[3], 18 * DAY)));
t('a paused plan is not a trial and not stopped', j.sub.trial === false && !j.sub.stopping && j.sub.next_cents === 3900); t('no second pause on top', (await ms({ op: 'pause', weeks: 2 })).reason === 'not_now');
j = await ms({ op: 'unpause' }); f = sent(/^POST subscriptions\/sub_m1$/).pop()[1]; t('going on earlier: the days run from now', j.ok && near(+f.get('trial_end'), NOW + 10 * DAY) && j.sub.paused === 0 && ran(/_lc191_go_on/, (a) => a[0] === 7));
mine({ resume: { ok: true, id: 7, left: 0 } }, { status: 'trialing', trial_end: NOW + 5 * DAY, metadata: { paused_until: new Date(Date.now() + 5e8).toISOString() } }); j = await ms({ op: 'unpause' }); t('no days left: it is paid now', j.ok && sent(/^POST subscriptions\/sub_m1$/)[0][1].get('trial_end') === 'now');
mine({ resume: { ok: false } }); t('not paused: said', (await ms({ op: 'unpause' })).reason === 'not_paused' && !sent(/^POST subscriptions/).length);
mine(); t('half a year or nothing: refused', (await ms({ op: 'pause', weeks: 26 })).reason === 'bad_date' && (await ms({ op: 'pause' })).reason === 'bad_date' && !ran(/_lc191_pause\(/));
mine({ pause: { ok: false, reason: 'paused_enough' } }); t('the 120 days of the year are used: said, Stripe is left alone', (await ms({ op: 'pause', weeks: 4 })).reason === 'paused_enough' && !sent(/^POST subscriptions/).length);
mine({}, { status: 'trialing', trial_end: NOW + 5 * DAY }); t('not in the free days', (await ms({ op: 'pause', weeks: 4 })).reason === 'in_trial'); mine({}, { cancel_at_period_end: true }); t('not when it stops already', (await ms({ op: 'pause', weeks: 4 })).reason === 'not_now');
mine({ down: '^POST subscriptions' }); j = await ms({ op: 'pause', weeks: 4 }); t('Stripe says no: the pause is undone and Pro is open again', !j.ok && ran(/_lc191_go_on\(\?::bigint, 'undo'\)|_lc191_go_on\(\$1::bigint, 'undo'\)/, (a) => a[0] === 7));
mine(); t('somebody else cannot pause it', (await to('mysub', { token: TOK, op: 'pause', id: 'sub_other', weeks: 4 })).reason === 'no_subscription' && (await to('mysub', { op: 'pause', id: 'sub_m1', weeks: 4 })).reason === 'sign_in');

/* 3. all the money back */
const INV = (d, cents, x) => Object.assign({ id: 'in_' + d, amount_paid: cents, created: NOW - d * DAY, status_transitions: { paid_at: NOW - d * DAY }, payment_intent: 'pi_' + d }, x);
mine({ inv: [INV(3, 999), INV(10, 0)] }); j = await ms({ op: 'get' }); t('the page knows until when and how much', j.subs[0].refund_cents === 999 && near(j.subs[0].refund_until / 1000, NOW + 11.5 * DAY));
t('only with a second yes', (await ms({ op: 'refund' })).reason === 'confirm' && !sent(/refunds/).length);
j = await ms({ op: 'refund', confirm: true, reason: 'Too hard for me' }); f = sent(/^POST refunds$/); t('the payment goes back in full, the EUR 0 one is skipped', j.ok && j.refunded_cents === 999 && f.length === 1 && f[0][1].get('payment_intent') === 'pi_3' && !f[0][1].get('amount'));
t('the subscription stops at once, and Kyenzo reads why', S.subs.sub_m1.status === 'canceled' && ran(/_lc191_refunded/, (a) => a[0] === 'a@b.co' && a[2] === 999 && a[3] === 'Too hard for me'));
mine({ inv: [INV(1, 3900), INV(14, 999)] }); j = await ms({ op: 'refund', confirm: true }); t('two payments inside the 14 days: both go back', j.ok && j.refunded_cents === 4899 && sent(/^POST refunds$/).length === 2);
mine({ inv: [INV(1, 3900), INV(31, 999)] }); j = await ms({ op: 'get' }); t('after the 14 days: not offered, and refused', j.subs[0].refund_until === 0 && (await ms({ op: 'refund', confirm: true })).reason === 'too_late' && !sent(/^POST refunds$/).length);
mine({ inv: [INV(2, 999)], refunded: true }); t('once per person', !(await ms({ op: "get" })).subs[0].refund_until && (await ms({ op: "refund", confirm: true })).reason === "once" && !sent(/^POST refunds$/).length);
mine({ inv: [INV(2, 999, { payment_intent: undefined })] }); j = await ms({ op: 'refund', confirm: true }); t("Stripe's newer invoices: the payment is looked up", j.ok && sent(/^POST refunds$/)[0][1].get('payment_intent') === 'pi_new');
mine({ inv: [INV(2, 999)], down: '^POST refunds', downText: 'Charge ch_1 has already been refunded.' }); j = await ms({ op: 'refund', confirm: true }); t('a second try after half of it went well finishes the job', j.ok && S.subs.sub_m1.status === 'canceled');
mine({ inv: [INV(2, 999)], down: '^POST refunds' }); j = await ms({ op: 'refund', confirm: true }); t('Stripe says no: said, the subscription stays', !j.ok && S.subs.sub_m1.status === 'active' && !ran(/_lc191_refunded/));
mine({ inv: [INV(2, 999)], noSql: true }); t('without the tables: nothing is paid back twice, nothing is offered', (await ms({ op: 'refund', confirm: true })).reason === 'server' && !sent(/^POST refunds$/).length && (await ms({ op: 'get' })).subs[0].refund_until === undefined);
mine({ inv: [] }); t('nothing was paid', (await ms({ op: 'refund', confirm: true })).reason === 'nothing_paid');

/* 4. the webhook */
const hook = async (ev) => { const raw = JSON.stringify(ev), ts = Math.floor(Date.now() / 1000); return h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=' + ts + ',v1=' + createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex') }, body: raw })); };
const id = () => 'evt_' + Math.random().toString(36).slice(2), SALE = { session_id: 'cs_1', email: 'a@b.co', plan: 'monthly', tier: 2, amount_cents: 3900, device: '', license_key: 'LC-KEY', subscription_id: 'sub_m1' }, NEW = Object.assign({}, SALE, { license_key: '' });
const paid = (cents, m) => ({ id: id(), type: 'checkout.session.completed', data: { object: { id: 'cs_1', mode: 'subscription', payment_status: cents ? 'paid' : 'no_payment_required', amount_total: cents, subscription: 'sub_m1', customer: 'cus_1', customer_details: { email: 'a@b.co' }, metadata: Object.assign({ lc: 'pro', offer: 'lc155' }, m) } } });
const inv = (cents, why) => ({ id: id(), type: 'invoice.paid', data: { object: { id: 'in_x' + cents, subscription: 'sub_m1', amount_paid: cents, billing_reason: why || 'subscription_cycle', lines: { data: [{ period: { end: NOW + 30 * DAY } }] } } } });
const GIVE = { ok: true, giver: 'g@x.be', giver_sub: 'sub_g1', giver_license: 'LC-G', days: 30 }, G = () => ({ id: 'sub_g1', status: 'active', current_period_end: NOW + 9 * DAY, metadata: {} });
mine({ sale: NEW, give: GIVE }); S.subs.sub_g1 = G(); await hook(paid(999)); const mv = (s) => (forms.find((x) => x[0] === 'POST subscriptions/' + s) || [])[1];
t('a friend paid: both next payments move thirty days', near(+mv('sub_m1').get('trial_end'), NOW + 48 * DAY) && near(+mv('sub_g1').get('trial_end'), NOW + 39 * DAY) && ran(/_lc191_gave/, (a) => a[0] === 'a@b.co' && a[1] === 30 && a[2] === 30));
mine({ sale: NEW, give: Object.assign({}, GIVE, { giver_sub: '' }) }); await hook(paid(999)); t('a giver without a subscription gets thirty days of Pro', ran(/_lc191_free_month/, (a) => a[0] === 'g@x.be') && ran(/_lc191_gave/));
mine({ sale: NEW, give: GIVE }); await hook(paid(0, { trial: '1', trial_days: '7' })); t('free days are not a payment: nothing yet', !ran(/_lc191_give\(/));
mine({ sale: SALE, give: GIVE, trialRow: true }); S.subs.sub_g1 = G(); await hook(inv(999)); t('the first payment after the free days: both get their month', ran(/_lc191_gave/) && near(+mv('sub_g1').get('trial_end'), NOW + 39 * DAY));
mine({ sale: SALE, give: GIVE }); await hook(inv(3900)); t('a renewal gives nothing', !ran(/_lc191_give\(/));
mine({ sale: NEW }); await hook(paid(999)); t('nobody brought this buyer: his plan is left alone', !mv('sub_m1') && !ran(/_lc191_gave/));
mine({ sale: SALE, held: true }); await hook(inv(0, 'subscription_update')); t('the EUR 0 invoice of a pause does not open Pro', !ran(/UPDATE public\.licenses SET expires_at/));
mine({ sale: SALE, held: true }); await hook(inv(3900)); t('a real payment does', ran(/UPDATE public\.licenses SET expires_at/));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
