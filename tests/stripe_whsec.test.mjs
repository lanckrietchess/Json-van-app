/* 9.92.2: Stripe's /webhook endpoint failed every event since 29 Nov 2026: STRIPE_WEBHOOK_SECRET did not match the endpoint's signing secret.
   - /webhook accepts a signature made with the env secret OR with the secret of an endpoint the function created itself (public.lc_stripe_whsec)
   - a wrong signature is still refused
   - /ops answers only with a live one-time token from public.lc_ops_tokens; `endpoint` creates the new endpoint, keeps its secret
     server-side and disables (never deletes) the old one; the answer never contains a secret
   node tests/stripe_whsec.test.mjs */
import { makeStripeHandler } from '../functions/stripe/stripe.js';
import { createHmac } from 'node:crypto';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const db = { whsec: [], events: new Set(), tokens: { 'tok_live_abcdefghijklmnopqrstuvwxyz0123': true } };
const fakeSql = { unsafe: async (q, a) => { let r = [];
    if (/FROM public\.lc_stripe_whsec/.test(q)) r = db.whsec.filter((x) => x.active).map((x) => ({ secret: x.secret }));
    else if (/INTO public\.lc_stripe_whsec/.test(q)) db.whsec.push({ endpoint_id: a[0], secret: a[1], active: true });
    else if (/FROM public\.lc_ops_tokens/.test(q)) r = db.tokens[a[0]] ? [{ ok: 1 }] : [];
    else if (/INTO arena\.lc27_events/.test(q)) { if (db.events.has(a[0])) { r = []; r.count = 0; return r; } db.events.add(a[0]); }
    r.count = 1; return r; }, begin: async (f) => f(fakeSql) };
const calls = [];
const fetchImpl = async (u, o) => { calls.push([o.method, u, new URLSearchParams(o.body || '')]);
  if (/webhook_endpoints$/.test(u) && o.method === 'POST') return new Response(JSON.stringify({ id: 'we_new123', url: 'https://x.supabase.co/functions/v1/stripe/webhook', status: 'enabled', enabled_events: ['invoice.paid'], secret: 'whsec_newsecret_from_stripe_000000' }), { status: 200 });
  if (/webhook_endpoints\/we_old1/.test(u)) return new Response(JSON.stringify({ id: 'we_old1', status: 'disabled' }), { status: 200 });
  return new Response(JSON.stringify({ data: [], has_more: false }), { status: 200 }); };
const env = { STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_URL: 'https://x.supabase.co', STRIPE_WEBHOOK_SECRET: 'whsec_wrong_old_secret_00000000000' };
console.error = () => {};
const h = makeStripeHandler(fakeSql, env, fetchImpl);
const hook = async (secret, id) => { const raw = JSON.stringify({ id, type: 'checkout.session.expired', data: { object: { id: 'cs_x', metadata: {} } } }), ts = Math.floor(Date.now() / 1000);
  const sig = 't=' + ts + ',v1=' + createHmac('sha256', secret).update(ts + '.' + raw).digest('hex');
  const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': sig }, body: raw })); return r.status; };
const ops = async (body) => { const r = await h(new Request('https://x.supabase.co/functions/v1/stripe/ops', { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };

t('an event signed with the endpoint secret is refused while only the old env secret is known', await hook('whsec_newsecret_from_stripe_000000', 'evt_1') === 400);
t('ops without a token is forbidden', (await ops({ op: 'failed' })).status === 403);
t('ops with an unknown token is forbidden', (await ops({ token: 'tok_unknown_abcdefghijklmnopqrstuvwx', op: 'failed' })).status === 403);
const r = await ops({ token: 'tok_live_abcdefghijklmnopqrstuvwxyz0123', op: 'endpoint', disable: 'we_old1' });
t('ops endpoint creates the endpoint for this function and disables the old one', r.status === 200 && r.j.created.id === 'we_new123' && r.j.disabled && r.j.disabled.status === 'disabled');
t('the new endpoint listens to the five events the function handles', (() => { const c = calls.find((x) => x[0] === 'POST' && /webhook_endpoints$/.test(x[1])); return c && ['checkout.session.completed', 'checkout.session.expired', 'invoice.paid', 'customer.subscription.deleted', 'charge.refunded'].every((e) => [...c[2].values()].includes(e)); })());
t('the old endpoint is disabled, never deleted', calls.some((x) => x[0] === 'POST' && /we_old1/.test(x[1]) && x[2].get('disabled') === 'true') && !calls.some((x) => x[0] === 'DELETE'));
t('the answer never carries the secret', !JSON.stringify(r.j).includes('whsec_'));
t('the secret is kept server-side', db.whsec.length === 1 && db.whsec[0].secret === 'whsec_newsecret_from_stripe_000000');
t('an event signed with the new secret is now accepted', await hook('whsec_newsecret_from_stripe_000000', 'evt_2') === 200);
t('a wrong signature is still refused', await hook('whsec_somebody_else_000000000000000', 'evt_3') === 400);
t('the env secret still works too', await hook('whsec_wrong_old_secret_00000000000', 'evt_4') === 200);
// Deno has no global Buffer: the function must import it itself (every signature failed in production without it)
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../functions/stripe/stripe.js', import.meta.url), 'utf8');
t('stripe.js imports Buffer from node:buffer (no global Buffer in Deno)', /import \{ Buffer \} from 'node:buffer'/.test(src));
const saved = globalThis.Buffer; delete globalThis.Buffer;
try { const m = await import('../functions/stripe/stripe.js?nobuffer'); const raw = '{"id":"evt_x"}', ts = Math.floor(Date.now() / 1000), sec = 'whsec_abc_0000000000000000000000000';
  const sig = 't=' + ts + ',v1=' + createHmac('sha256', sec).update(ts + '.' + raw).digest('hex');
  t('the signature check works with no global Buffer (as in Deno)', m.verifySignature(raw, sig, sec) === true); }
finally { globalThis.Buffer = saved; }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
