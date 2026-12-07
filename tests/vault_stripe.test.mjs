/* 9.94.0 (LC128): The Review Vault in the Stripe function. Fake database, fake Stripe.
   Route "vault": an e-mail and the ticked box are needed; a member who already has access (VIP, bought) gets no checkout; the
   checkout is one payment of VAULT_CENTS (no subscription) back to #review-vault, with the order row and the consent logged.
   The webhook grants access once (Stripe retries when the grant fails) and keeps the payment intent; a full refund revokes it.
   node tests/vault_stripe.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const seen = [];
const S = { noTable: false, have: '', grant: true, order: null };
const fakeSql = { unsafe: async (q, a) => { seen.push([q, a]); let r = [];
    if (/FROM public\.rv_orders LIMIT 1/.test(q)) { if (S.noTable) throw Object.assign(new Error('relation "public.rv_orders" does not exist'), { code: '42P01' }); r = []; }
    else if (/_rv_ok\(/.test(q)) r = [{ w: S.have }];
    else if (/_rv_grant\(/.test(q)) r = [{ ok: S.grant }];
    else if (/SELECT session_id FROM public\.rv_orders WHERE payment_intent/.test(q)) r = S.order ? [S.order] : [];
    else if (/lc27_events/.test(q)) r = [];
    r.count = 1; return r; }, begin: async (f) => f(fakeSql) };
const forms = [];
const fetchImpl = async (u, o) => { forms.push(new URLSearchParams(o.body || '')); return new Response(JSON.stringify({ id: 'cs_v1', url: 'https://checkout.stripe.com/c/pay/v1' }), { status: 200 }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234567890', APP_URL: 'https://lanckrietchesstrainerhub.vercel.app/app.html', VAULT_CENTS: '5900' };
const h = makeStripeHandler(fakeSql, env, fetchImpl);
const call = async (path, body) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/' + path, { method: 'POST', body: JSON.stringify(body) })); const j = await r.json(); j._status = r.status; return j; };
const ran = (re) => seen.filter(([q]) => re.test(q));
const TXT = 'I want access to The Review Vault to start right away. I pay once; there is no subscription.';

let j = await call('vault', { consent: true });
t('no e-mail: refused', j.ok === false && j.reason === 'bad_email');
j = await call('vault', { email: 'a@x.be' });
t('without the ticked box: refused, no checkout', j.ok === false && j.reason === 'consent' && forms.length === 0);
S.have = 'vip'; j = await call('vault', { email: 'v@x.be', consent: true, consent_text: TXT });
t('a VIP member already has it: no checkout', j.ok === false && j.reason === 'have' && j.why === 'vip' && forms.length === 0); S.have = '';
S.noTable = true; j = await call('vault', { email: 'a@x.be', consent: true });
t('no SQL yet: not_ready', j.ok === false && j.reason === 'not_ready'); S.noTable = false;
j = await call('vault', { email: 'Anna@x.be', consent: true, consent_text: TXT, src: 'ig' });
const f = forms.pop();
t('one payment at VAULT_CENTS, no subscription, back to #review-vault', j.ok && f.get('mode') === 'payment' && f.get('line_items[0][price_data][unit_amount]') === '5900' && !f.get('line_items[0][price_data][recurring][interval]') && /#review-vault$/.test(f.get('success_url')) && f.get('customer_email') === 'anna@x.be');
t('metadata lc=vault with the consent version', f.get('metadata[lc]') === 'vault' && /^w/.test(f.get('metadata[withdrawal_waiver]') || ''));
t('the order row and the consent are stored', ran(/_rv_order\(/).length === 1 && ran(/_lc99_consent\(/).length === 1 && ran(/_lc99_consent\(/)[0][1][2] !== undefined);

const hook = async (ev) => { const raw = JSON.stringify(ev), ts = Math.floor(Date.now() / 1000), sig = 't=' + ts + ',v1=' + createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(ts + '.' + raw).digest('hex');
  return h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': sig }, body: raw })); };
seen.length = 0;
let w = await hook({ id: 'evt_v1', type: 'checkout.session.completed', data: { object: { id: 'cs_v1', mode: 'payment', payment_status: 'paid', amount_total: 5900, payment_intent: 'pi_V1', customer_details: { email: 'Anna@x.be' }, metadata: { lc: 'vault' } } } });
const g = ran(/_rv_grant\(/)[0];
t('paid: access granted for the e-mail with the amount', w.status === 200 && g && g[1][0] === 'anna@x.be' && g[1][1] === 'cs_v1' && g[1][2] === 5900);
t('paid: the payment intent is kept for a refund', ran(/UPDATE public\.rv_orders SET payment_intent/).length === 1);
S.grant = false; seen.length = 0;
w = await hook({ id: 'evt_v2', type: 'checkout.session.completed', data: { object: { id: 'cs_v2', mode: 'payment', payment_status: 'paid', amount_total: 5900, customer_details: { email: 'b@x.be' }, metadata: { lc: 'vault' } } } });
t('a failed grant: not a 200, so Stripe tries again', w.status !== 200); S.grant = true;
S.order = { session_id: 'cs_v1' }; seen.length = 0;
w = await hook({ id: 'evt_v3', type: 'charge.refunded', data: { object: { id: 'ch_1', refunded: true, payment_intent: 'pi_V1', amount_refunded: 5900, customer: null } } });
t('a full refund revokes the access', w.status === 200 && ran(/_rv_refund\(/).length === 1 && ran(/_rv_refund\(/)[0][1][0] === 'cs_v1');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
