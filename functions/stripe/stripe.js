/* stripe.js: Stripe Connect for the creator marketplace (hub 9.5.0). Supabase Edge Function "stripe".
   Viewers support a creator (one-time or monthly). The creator is paid by Stripe straight to their connected account (destination
   charge); the platform keeps an application fee of 10 to 20 percent. The hub never sees card data: Stripe Checkout does.
   Routes (POST):  /checkout  public, returns a Checkout URL
                   /admin      admin secret: create_account, onboard_link, refresh
                   /downsell   LC97 (9.62.0): the one-time post-trial month (signed-in token; the database decides who may buy it, once per account)
                   /webhook    Stripe only, verified with STRIPE_WEBHOOK_SECRET
   Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, ADMIN_TOKEN. Optional: APP_URL, ALLOWED_ORIGINS, MIN_DONATION_CENTS (300), MAX_DONATION_CENTS (50000),
   STRIPE_COUNTRY (BE), STRIPE_API_BASE (tests),
   DOWNSELL_CENTS (2500: the one-time post-trial month), DOWNSELL_DAYS (30). No Deno-only APIs: the Node tests run exactly this file.
   Entry point: index.ts (Deno.serve). Deploy all three files together: index.ts, stripe.js, db.js. */
import { makeDB } from './db.js';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';   /* 9.92.2: Buffer is NOT a global in Supabase's Deno runtime: without this import every Stripe signature check threw inside its try and every webhook answered bad_signature (since the webhook went live) */

/* 9.26.0: ONE production address (the default for APP_URL and SUPPORT_URL), and the owner's own sites are always allowed to call this function,
   whatever ALLOWED_ORIGINS says, so a stale secret can never block payments on the live site. */
const DEFAULT_ORIGIN = 'https://lanckrietchesstrainerhub.vercel.app';
const OWN_ORIGINS = ['https://lanckrietchesstrainerhub.vercel.app', 'https://www.lanckrietchess.com', 'https://lanckrietchess.com', 'https://lanckrietchess-app.vercel.app'];
const now = () => Date.now();
const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : d);
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
/* flatten {a:{b:1}} to Stripe's form encoding a[b]=1 */
export function formEncode(obj, prefix, out) {
  out = out || new URLSearchParams();
  for (const k of Object.keys(obj)) {
    const v = obj[k], key = prefix ? prefix + '[' + k + ']' : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') formEncode(v, key, out); else out.append(key, String(v));
  }
  return out;
}
/* the platform's share and the creator's share of an amount, in cents; the fee always stays inside 10 to 20 percent */
export function split(amount, feePct) {
  const pct = Math.min(20, Math.max(10, Math.round(+feePct || 15)));
  const fee = Math.max(1, Math.round(amount * pct / 100));
  return { pct, fee, net: amount - fee };
}
/* Stripe-Signature: t=timestamp,v1=hex(HMAC_SHA256(secret, t + '.' + rawBody)); refuse anything older than 5 minutes */
export function verifySignature(raw, header, secret, nowMs, tolSec) {
  if (!header || !secret) return false;
  const parts = {}; String(header).split(',').forEach((p) => { const i = p.indexOf('='); if (i > 0) (parts[p.slice(0, i).trim()] = parts[p.slice(0, i).trim()] || []).push(p.slice(i + 1).trim()); });
  const t = +(parts.t && parts.t[0]); if (!t || Math.abs((nowMs || now()) / 1000 - t) > (tolSec || 300)) return false;
  const want = createHmac('sha256', secret).update(t + '.' + raw).digest();
  return (parts.v1 || []).some((h) => { try { const b = Buffer.from(h, 'hex'); return b.length === want.length && timingSafeEqual(b, want); } catch (e) { return false; } });
}
/* LC191: a price for another country, to the nearest .49 or .99 (the same sum as public._lc191_price) */
export const fairPrice = (cents, f) => { if (!(f > 0 && f < 1) || !(cents > 0)) return cents; const t = cents * f, b = Math.floor(t / 100) * 100; return Math.max(149, [b - 1, b + 49, b + 99].sort((x, y) => Math.abs(x - t) - Math.abs(y - t) || x - y)[0]); };
/* LC191: Stripe as the seller ("Managed Payments": Stripe adds and pays the VAT in more than 80 countries, 3.5 % on top of the normal fee). It takes over parts of its
   page, so those settings leave; prices include the tax, and every line needs a tax code that Stripe accepts for it. null = this checkout cannot go that way */
const MP_NO = /^(adaptive_pricing|automatic_tax|tax_id_collection|payment_method_types|payment_method_configuration|excluded_payment_method_types|customer_update|shipping_|invoice_creation|custom_text\[submit\]|subscription_data\[(invoice_settings|default_tax_rates)\]|payment_intent_data\[(receipt_email|statement_descriptor))/;
export const MP_VERSION = '2025-03-31.basil';
export function managedForm(form) {
  const m = (form && form.metadata) || {}, f = {};
  if (!/^(pro|life|downsell|kids|gift|tokens)$/.test(m.lc || '') || String(m.tier || 2) === '3') return null;   /* only what the app delivers by itself; VIP has a person in it */
  for (const [k, v] of formEncode(form)) if (!MP_NO.test(k)) f[k] = v;
  const rows = [...new Set(Object.keys(f).map((k) => (/^line_items\[(\d+)\]/.exec(k) || [])[1]).filter(Boolean))];
  for (const i of rows) { const L = 'line_items[' + i + '][price_data]'; if (!f[L + '[currency]'] || !f[L + '[product_data][name]']) return null; f[L + '[tax_behavior]'] = 'inclusive'; f[L + '[product_data][tax_code]'] = 'txcd_10103000'; }
  if (!rows.length) return null; f['managed_payments[enabled]'] = 'true'; return f;
}
export const WEBHOOK_MAX = 524288;   /* 512 KB: the largest body /webhook accepts (9.58.0) */
/* 9.129.0: people pay in their own money (Stripe's adaptive pricing: pounds, dollars, kroner, rupees and 130 more; the customer pays the exchange, we
   receive euro). Since Stripe's 2025 versions the session keeps its euro amounts and the other money stands in presentment_details; an older version turned
   the session itself into the other currency and kept the euro in currency_conversion. inEuro() makes both the same, so an amount in our books is always euro cents. */
export function inEuro(o) {
  const c = o && o.object === 'checkout.session' && o.currency_conversion;
  if (!c || String(c.source_currency || '').toLowerCase() !== 'eur' || c.amount_total == null) return o;
  return Object.assign({}, o, { currency: 'eur', amount_total: c.amount_total, amount_subtotal: c.amount_subtotal != null ? c.amount_subtotal : c.amount_total });
}
const eqSecret = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return y.length >= 16 && x.length === y.length && timingSafeEqual(x, y); };

/* 9.129.0: two addresses, one function. Somebody who pays on lanckrietchess.com comes back on lanckrietchess.com, somebody on the Vercel address comes back there
   (their progress lives in the browser of that address). Calls without an address (webhooks, the owner's checks) use SITE_URL when that secret is set. */
export function makeStripeHandler(sql, env, fetchImpl) {
  const site = String((env && env.SITE_URL) || '').replace(/\/+$/, ''), at = (o) => Object.assign({}, env, { APP_URL: o + '/app.html', SUPPORT_URL: o + '/' });
  const main = makeOne(sql, site ? at(site) : env, fetchImpl); let own = null, old = null;
  return (req) => {
    const o = String((req.headers && req.headers.get('origin')) || '');
    if (/^https:\/\/(www\.)?lanckrietchess\.com$/.test(o)) return (own = own || makeOne(sql, at('https://lanckrietchess.com'), fetchImpl))(req);
    if (site && o === DEFAULT_ORIGIN) return (old = old || makeOne(sql, at(DEFAULT_ORIGIN), fetchImpl))(req);
    return main(req);
  };
}
function makeOne(sql, env, fetchImpl) {
  const E = Object.assign({ APP_URL: DEFAULT_ORIGIN + '/app.html', SUPPORT_URL: DEFAULT_ORIGIN + '/', ALLOWED_ORIGINS: OWN_ORIGINS.join(','), STRIPE_COUNTRY: 'BE', STRIPE_API_BASE: 'https://api.stripe.com' }, env);
  /* 9.26.0: a secret that still points at the old address is moved to the live one, so a buyer never lands on a dead page after paying */
  ['APP_URL', 'SUPPORT_URL'].forEach((k) => { if (E[k]) E[k] = String(E[k]).replace(/^https:\/\/lanckrietchess-app\.vercel\.app(?=[/?#]|$)/i, DEFAULT_ORIGIN); });
  const DB = makeDB(sql), doFetch = fetchImpl || fetch, hits = new Map();
  const origins = String(E.ALLOWED_ORIGINS).split(',').map((s) => s.trim()).filter(Boolean).concat(OWN_ORIGINS);
  const cors = (req) => { const o = req.headers.get('origin'); return o && origins.indexOf(o) >= 0 ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' } : { vary: 'origin' }; };
  const json = (o, status, h) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json' }, h || {}) });
  const limited = (ip) => { const t = now(), a = (hits.get(ip) || []).filter((x) => t - x < 6e4); a.push(t); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 10; };
  /* every checkout may be paid in the customer's own currency (ADAPTIVE_PRICING=0 switches it off). A Stripe account that cannot do it gets the same checkout in euro */
  const mpMem = { on: false, at: 0 };
  async function managedOn() {
    if (now() - mpMem.at > 6e4) { mpMem.at = now(); let r = null; try { r = await DB.prepare("SELECT v->>'managed' AS m FROM public.lc155_cfg WHERE k = 'offer'").first(); } catch (e) { r = null; } mpMem.on = !!r && r.m === 'true'; }
    return mpMem.on;
  }
  async function stripe(method, path, form) {
    if (method === 'POST' && path === 'checkout/sessions' && form && await managedOn()) {
      const f = managedForm(form);
      if (f) { try { return await stripeCall(method, path, f, MP_VERSION); } catch (e) { console.error('LC191: Stripe did not take this sale over, the normal checkout is used: ' + String(e.detail || e.message || e).slice(0, 200)); } }
    }
    if (method === 'POST' && path === 'checkout/sessions' && form && !form.adaptive_pricing && String(E.ADAPTIVE_PRICING || '1') !== '0') {
      try { return await stripeCall(method, path, Object.assign({ adaptive_pricing: { enabled: true } }, form)); }
      catch (e) { if (!/adaptive[_ ]pricing/i.test(String(e.detail || ''))) throw e; console.error('adaptive pricing refused, the checkout goes on in euro'); }
    }
    return stripeCall(method, path, form);
  }
  async function stripeCall(method, path, form, version) {
    if (!E.STRIPE_SECRET_KEY) throw Object.assign(new Error('not_configured'), { status: 503 });
    const res = await doFetch(E.STRIPE_API_BASE + '/v1/' + path, { method, headers: Object.assign({ Authorization: 'Bearer ' + E.STRIPE_SECRET_KEY }, form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}, version ? { 'Stripe-Version': version } : {}), body: form ? formEncode(form).toString() : undefined });
    const j = await res.json().catch(() => null);
    if (!res.ok) { console.error('Stripe ' + res.status + ' ' + path + ': ' + ((j && j.error && j.error.message) || '')); throw Object.assign(new Error('stripe_error'), { status: 502, detail: ((j && j.error && (j.error.param || '')) || '') + ' ' + ((j && j.error && j.error.message) || '') }); }
    return inEuro(j);
  }
  /* ----- LC73 (9.37.0): the signed-in buyer, the saved Stripe customer and the referral discount ----- */
  async function userEmail(token) {
    const tok = clean(token, 4000);
    if (!/^[A-Za-z0-9._-]{20,4000}$/.test(tok) || !E.SUPABASE_URL) return '';
    try {
      const r = await doFetch(String(E.SUPABASE_URL).replace(/\/+$/, '') + '/auth/v1/user', { headers: { apikey: E.SUPABASE_ANON_KEY || '', Authorization: 'Bearer ' + tok } });
      if (!r.ok) return '';
      const u = await r.json().catch(() => null), em = clean(u && u.email, 130).toLowerCase();
      return EMAIL34.test(em) ? em : '';
    } catch (e) { return ''; }
  }
  const q1 = async (query, ...a) => { try { return await DB.prepare(query).bind(...a).first(); } catch (e) { return null; } };
  const run1 = async (query, ...a) => { try { await DB.prepare(query).bind(...a).run(); return true; } catch (e) { console.error('LC73: ' + (e && e.message)); return false; } };
  async function customerOf(email) { const r = email ? await q1('SELECT customer_id FROM public.lc73_customers WHERE email = ?', email) : null; return r && /^cus_[A-Za-z0-9]+$/.test(r.customer_id) ? r.customer_id : ''; }
  async function rememberCustomer(email, cus) { if (EMAIL34.test(email || '') && /^cus_[A-Za-z0-9]+$/.test(cus || '')) await run1('INSERT INTO public.lc73_customers (email, customer_id) VALUES (?, ?) ON CONFLICT (email) DO UPDATE SET customer_id = EXCLUDED.customer_id, updated_at = now()', email, cus); }
  async function discountFor(email) { const r = email ? await q1('SELECT public.lc73_discount_for(?) AS k', email) : null; return r && (r.k === 'invitee' || r.k === 'referrer') ? r.k : ''; }
  async function refCoupon() {
    const id = clean(E.REFERRAL_COUPON || 'LC-REF10', 40);
    try { await stripe('GET', 'coupons/' + encodeURIComponent(id)); return id; }
    catch (e) { try { await stripe('POST', 'coupons', { id, percent_off: 10, duration: 'once', name: 'Friend referral: 10% off' }); return id; } catch (e2) { return ''; } }
  }
  /* adds the saved customer (their card is offered again: one tap) and the referral discount to a Checkout form; returns the discount kind used */
  async function personalise(form, email, meta, allowDiscount) {
    /* the card is remembered by Stripe automatically (Stripe keeps it, we only keep the customer id) and offered again next time: one tap */
    const cus = await customerOf(email);
    if (cus) { form.customer = cus; delete form.customer_email; form.saved_payment_method_options = { allow_redisplay_filters: ['always', 'limited', 'unspecified'] }; }
    else if (form.mode === 'payment') form.customer_creation = 'always';
    if (form.mode === 'payment') form.payment_intent_data = Object.assign({}, form.payment_intent_data || {}, { setup_future_usage: 'on_session' });
    let kind = allowDiscount ? await discountFor(email) : '';
    if (kind) { const c = await refCoupon(); if (c) { form.discounts = [{ coupon: c }]; meta.ref_disc = kind; meta.ref_email = email; } else kind = ''; }
    return kind;
  }
  /* LC106 (9.74.0) / 9.75.0: the 2-Week Rating Sprint reward. The database decides (public._lc106_reward: a goal reached, not used,
     before its deadline = 48 hours after the later of the Sprint's end and the trial's end); the browser never sends a reward.
     kind 'month' (default): the yearly plan runs 13 months for the price of 12 (extendMonth after the payment); kind 'pct': a one-time
     percent coupon on the first payment (9.74.0). Missing SQL or a database hiccup = no reward (fails closed). */
  async function sprintReward(email) {
    let r = null;
    if (email) { try { r = await DB.prepare('SELECT public._lc106_reward(?) AS r').bind(email).first(); } catch (e) { r = null; } }
    let v = r && r.r; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
    if (!v || typeof v !== 'object') {   /* the 9.74.0 database (only the percentage helper) */
      const p = await sprintPctOld(email); return p ? { kind: 'pct', pct: p } : null;
    }
    const pct = Number(v.pct);
    if (v.kind === 'month') return { kind: 'month', pct: 0 };
    return Number.isInteger(pct) && pct >= 1 && pct <= 60 ? { kind: 'pct', pct } : null;
  }
  async function sprintPctOld(email) {
    const r = email ? await q1('SELECT public._lc106_reward_pct(?) AS p', email) : null, p = r ? Number(r.p) : 0;
    return Number.isInteger(p) && p >= 1 && p <= 60 ? p : 0;
  }
  async function sprintCoupon(pct) {
    const id = 'LC-SPRINT' + pct;
    try { await stripe('GET', 'coupons/' + encodeURIComponent(id)); return id; }
    catch (e) { try { await stripe('POST', 'coupons', { id, percent_off: pct, duration: 'once', name: '2-Week Rating Sprint: ' + pct + '% off' }); return id; } catch (e2) { return ''; } }
  }
  /* 9.75.0: the 13th month. The year is paid now; the first renewal moves 30 days later (Stripe: trial_end on the subscription, no
     proration: Stripe shows that extra month as a free period) and the licence runs 30 days longer. Once per reward (_lc106_used). */
  async function extendMonth(subId, licKey, days) {
    const nd = days > 0 ? Math.round(days) : 30;
    if (!/^sub_[A-Za-z0-9]+$/.test(String(subId || ''))) return false;
    let sub = null;
    try { sub = await stripe('GET', 'subscriptions/' + subId); } catch (e) { sub = null; }
    const it = sub && sub.items && sub.items.data && sub.items.data[0];
    const end = Math.max(+((sub && sub.current_period_end) || (it && it.current_period_end) || 0), +((sub && sub.trial_end) || 0));
    if (!end) { console.error('LC106: no period end on ' + subId + ': the 13th month was not added'); return false; }
    const to = end + nd * 86400;
    try { await stripe('POST', 'subscriptions/' + subId, { trial_end: to, proration_behavior: 'none', metadata: days > 0 ? { kept_days: String(nd) } : { sprint_month: '1' } }); }
    catch (e) { console.error('LC106: the 13th month could not be added on ' + subId); return false; }
    if (licKey) await run1("UPDATE public.licenses SET expires_at = expires_at + make_interval(days => ?::int) WHERE upper(license_key) = upper(?) AND coalesce(revoked, false) = false", nd, licKey);
    return true;
  }
  async function fixedCoupon(id, cents, name, months) {
    try { await stripe('GET', 'coupons/' + encodeURIComponent(id)); return id; }
    catch (e) { try { await stripe('POST', 'coupons', months ? { id, amount_off: cents, currency: 'eur', duration: 'repeating', duration_in_months: months, name } : { id, amount_off: cents, currency: 'eur', duration: 'once', name }); return id; } catch (e2) { return ''; } }
  }
  /* LC73 routes: the 7-day trial (one per e-mail) and the rescue offer (after the first paid month of a trial) */
  /* LC90 (9.52.0): the owner's Day-7 pop-up settings (sql/20261116100000_lc89_lc90_inline_cms_founding_paywall.sql), read HERE on the server:
     the trial length (0 = no trial) and optional Stripe Price IDs. The browser never chooses either. Cached for a minute. */
  let pwMem = { at: 0, v: null };
  async function paywallCfg() {
    if (pwMem.v && now() - pwMem.at < 6e4) return pwMem.v;
    /* 9.58.0: the table may be missing (its SQL not run yet) or the database may hiccup. That never breaks a checkout (the trial and the
       prices fall back to the built-in defaults: 7 days, the built-in prices), but it is no longer silent: the reason goes to the logs once a minute. */
    let r = null;
    try { r = await DB.prepare("SELECT v FROM public.lc89_cfg WHERE k = 'paywall'").first(); }   /* not q1: q1 swallows the error, and a missing table must show in the logs */
    catch (e) { console.error('LC90: the paywall settings could not be read (' + ((e && e.code) || '') + ' ' + String((e && e.message) || e).slice(0, 120) + '); the defaults are used. Run sql/20261116100000_lc89_lc90_inline_cms_founding_paywall.sql if lc89_cfg is missing.'); }
    let v = r && r.v; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
    pwMem = { at: now(), v: v && typeof v === 'object' ? v : {} };
    return pwMem.v;
  }
  async function trialDays() {
    const v = await paywallCfg(), d = v && v.trial_days;
    return Number.isInteger(d) && d >= 0 && d <= 30 ? d : 14;   /* LC204: fourteen free days, the same number as public._lc155_trial_days() */
  }
  /* a Price ID from the owner's config is only used after Stripe confirms it: active, in euro, recurring at the right interval */
  const priceMem = new Map();
  async function checkedPrice(id, interval) {
    if (!/^price_[A-Za-z0-9]{6,80}$/.test(String(id || ''))) return null;
    const c = priceMem.get(id); if (c && now() - c.at < 3e5) return c.p && c.p.recurring && c.p.recurring.interval === interval ? c.p : null;
    let p = null;
    try { p = await stripe('GET', 'prices/' + encodeURIComponent(id)); } catch (e) { p = null; }
    const good = p && p.active === true && String(p.currency).toLowerCase() === 'eur' && p.recurring && (p.recurring.interval === 'year' || p.recurring.interval === 'month') && +p.unit_amount > 0 ? p : null;
    priceMem.set(id, { at: now(), p: good }); if (priceMem.size > 50) priceMem.clear();
    if (!good) console.error('LC90: the Price ID ' + id + ' is not an active recurring euro price; the built-in price is used');
    return good && good.recurring.interval === interval ? good : null;
  }
  /* ----- LC99 (9.64.0): the withdrawal waiver. Pro starts at once, so before a paid checkout the member ticks an UNCHECKED box: "Pro starts right
     away, I give up my 14-day right of withdrawal". The app sends consent: true + the wording version + the exact wording it showed; the server
     puts the version in Stripe's metadata and on the receipt text, and stores the wording with the Stripe session in public.lc99_consents
     (sql/20261122100000_lc99_withdrawal_consent_annual25.sql; best effort: a missing table is logged, never blocks a payment). The one-time
     month and the yearly switch with the month's credit REFUSE a checkout without it (reason 'consent'); the trial records it when sent (the
     app always sends it; an old cached app without it still gets its trial, with a log line). ----- */
  /* 9.65.0 (LC100): Pro is a personalised digital service, so after the CJEU's Sky Österreich judgment (C-234/25, 9 July 2026) the member does
     NOT give up the right of withdrawal by starting at once: they ASK for Pro to start during the 14 days and, when they withdraw, pay only for
     the days they used (Consumer Rights Directive art. 14(3)); withdrawing is one button, "Withdraw from contract here" (art. 11a, route
     "withdraw" below). Wording version w2-2026-11-23 (w1 rows stay valid evidence of the request to start at once).
     9.126.0 (asked by Kyenzo on 24 Dec 2026): w3-2026-12-24, a money-back guarantee that goes further than the law: who withdraws from Pro,
     VIP or Kids within 14 days gets the full amount back, the days used are not kept. Tokens: the unused ones, as before. */
  const CONSENT_V = 'w3-2026-12-24';
  const KEEP14 = 'I can still withdraw within 14 days with "Withdraw from contract here" (Account); I then get all my money back.';
  const CONSENT_TXT = {
    trial: 'I ask for Pro to start right away. EUR 0 today, then the plan I picked when the trial ends until I cancel. ' + KEEP14,
    downsell: 'I ask for my Pro month to start right away. I pay EUR 25 once for 30 days of full Pro; it does not renew. ' + KEEP14,
    sprint: 'I ask for my plan to start right away. Today I pay the first payment with my Sprint price, then the normal price of the plan I picked until I cancel. ' + KEEP14,
    annual25: 'I ask for the yearly plan to start right away. Today I pay the first year minus what I paid for my Pro month, then the yearly rate each year until I cancel. ' + KEEP14,
    kids: 'I ask for Lanckriet Chess Kids to start right away. Today I pay the first period, then the same price each period until I cancel. ' + KEEP14,
    lifetime: 'I ask for Pro to start right away. I pay once, today, for lifetime access: Pro for as long as Lanckriet Chess exists. Nothing renews. ' + KEEP14,
    vault: 'I want access to The Review Vault to start right away. I pay once; there is no subscription. I understand that my 14-day right of withdrawal ends once access starts.'
  };
  const RECEIPT_WAIVER = 'You asked for Pro to start right away. Not happy? Withdraw within 14 days of the purchase ("Withdraw from contract here" in the app, Account) and you get all your money back.';
  function consentOf(body, flow) {
    if (!body || body.consent !== true) return null;
    const v = /^[A-Za-z0-9._-]{1,40}$/.test(String(body.consent_v || '')) ? String(body.consent_v) : CONSENT_V;
    const shown = clean(body.consent_text, 1200).replace(/[<>]/g, '').trim();
    return { flow, v, text: shown.length >= 40 ? shown : CONSENT_TXT[flow] || CONSENT_TXT.trial, at: new Date(now()).toISOString() };
  }
  async function logConsent(email, c, session, device) {
    if (!c || !EMAIL34.test(email || '')) return;
    try { await DB.prepare('SELECT public._lc99_consent(?, ?, ?, ?, ?, ?)').bind(email, c.flow, c.v, c.text, session || '', clean(device, 64)).run(); }
    catch (e) { console.error('LC99: the withdrawal waiver for ' + c.flow + ' was not stored (' + String((e && e.message) || e).slice(0, 120) + '); it is still in the Stripe metadata. Run sql/20261122100000_lc99_withdrawal_consent_annual25.sql.'); }
  }
  /* ----- LC191 (9.137.0): a fair price per country. The database gives the page the country (from Cloudflare's header on the request) with a signature;
     the page sends both back, so the checkout uses exactly the price the page showed. Without them, or with a wrong signature: the normal price. ----- */
  const obj = (v) => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } } return v && typeof v === 'object' ? v : null; };
  const fairIn = (body) => { const f = (body && body.fair) || {}, c = String(f.c || ''), s = clean(f.sig, 40); return /^[A-Z]{2}$/.test(c) && /^[a-f0-9]{24}$/.test(s) ? [c, s] : null; };
  async function offerOf(email, body) { const f = fairIn(body), a = f && await q1('SELECT public._lc191_offer(?, ?, ?) AS o', email, f[0], f[1]), b = a || await q1('SELECT public._lc155_offer(?) AS o', email); return obj(b && b.o); }
  async function fairOf(body) { const f = fairIn(body), r = f && await q1('SELECT public._lc191_check(?, ?) AS f', f[0], f[1]), n = r ? Number(r.f) : 1; return n > 0 && n < 1 ? n : 1; }
  /* ----- LC191: give a month, get a month. After the first real payment of somebody who came in through a friend: thirty days on top for both (the database
     says who, once per friend, at most twelve a year). Never breaks the payment itself. ----- */
  async function giveMonth(email, subId, licKey) {
    try {
      const r = await q1('SELECT public._lc191_give(?, ?) AS g', email, subId || ''), g = obj(r && r.g); if (!g || g.ok !== true) return false;
      const a = await extendMonth(subId, licKey, 30) ? 30 : 0; let b = 0;
      if (/^sub_[A-Za-z0-9]+$/.test(g.giver_sub || '') && await extendMonth(g.giver_sub, g.giver_license, 30)) b = 30;
      else { const f = await q1('SELECT public._lc191_free_month(?, 30) AS ok', g.giver); if (f && (f.ok === true || f.ok === 't')) b = 30; }
      await run1('SELECT public._lc191_gave(?, ?, ?)', email, a, b); return true;
    } catch (e) { console.error('LC191: the month for a friend was not given: ' + String((e && e.message) || e).slice(0, 120)); return false; }
  }
  async function trial(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const days = await trialDays();
    if (!days) return { status: 409, body: { ok: false, reason: 'no_trial' } };
    if (await q1('SELECT 1 AS ok FROM public.lc73_trials WHERE email = ?', email)) return { status: 409, body: { ok: false, reason: 'trial_used' } };
    if (await q1("SELECT 1 AS ok FROM public.licenses WHERE lower(email) = ? AND tier >= 2 AND coalesce(revoked, false) = false AND expires_at > now()", email)) return { status: 409, body: { ok: false, reason: 'already_member' } };
    /* LC90: the Founding Trial can start on the yearly plan (the live launch rate, a Founding place is held) or the monthly plan */
    const plan = body.plan === 'yearly' ? 'yearly' : 'monthly', c = consentOf(body, 'trial');
    if (!c) console.error('LC99: a trial checkout without the withdrawal waiver (an old app?) for ' + email.replace(/^(.).*@/, '$1…@'));
    return subscribe({ plan, tier: 2, email, ret: body.ret, device: body.device }, ip, { trial: true, trialDays: days, email, consent: c, meta: { trial: '1', trial_days: String(days), src: clean(body.src, 20) || undefined } });
  }
  /* ----- LC155 (9.122.0): one test month of Pro per account at first_cents (ny_cents until ny_ends), then std_cents a month until cancelled
     (9.126.0: EUR 39, the normal price; the launch discount is on the year only). An account that never had the free trial gets those days first. The database decides everything (public._lc155_offer: on / off,
     the prices, the end date, once per account, no member) and fails closed; public._lc155_open holds one checkout per account.
     The first-month discount is a coupon: 'once' when the first payment is today, 'repeating' for 1 month after a trial, because a 'once'
     coupon could be used up by the EUR 0 trial invoice; the second paid month falls after that month, so it is never discounted twice. ----- */
  async function newyear(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (email) return newyearFor(email, body, ip);
    /* 9.132.0: without an account, with only an e-mail address. The licence belongs to that address, and nobody opens it without a sign-in on it
       (or the paid Stripe session on this same phone, route `claim`). An address that is known here (a trial, a first month, Pro) signs in first:
       one answer for all of them, and never a customer, a card or a checkout of somebody else. */
    const g = clean(body.guest_email, 130).toLowerCase();
    if (!g) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    if (!EMAIL34.test(g)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const days = await trialDays(), o = await offerOf(g, body);
    if (!o || o.why === 'off') return { status: 409, body: { ok: false, reason: (o && o.why) || 'not_ready' } };
    if (o.why !== 'ok' || (days > 0 && o.trial_ok !== true)) return { status: 409, body: { ok: false, reason: 'known' } };
    return newyearFor(g, body, ip, null, true);
  }
  /* an open checkout is only handed to somebody who typed the address when it was made that way too: one made by a signed-in member can hold his saved card */
  async function guestOpen(email) {
    const r = await q1("SELECT session_id FROM public.lc155_claims WHERE email = ? AND status = 'open'", email);
    if (!r || !/^cs_[A-Za-z0-9_]{8,200}$/.test(r.session_id || '')) return false;
    try { const s = await stripe('GET', 'checkout/sessions/' + encodeURIComponent(r.session_id)); return !!(s && s.metadata && s.metadata.guest === '1'); } catch (e) { return false; }
  }
  async function newyearFor(email, body, ip, test, guest) {   /* test: only from ops `selftest`; guest: the address was typed, not signed in */
    const o = await offerOf(email, body);
    if (!o || o.why !== 'ok') return { status: 409, body: { ok: false, reason: (o && o.why) || 'not_ready' } };
    if (test) o.trial_ok = test.trial;
    /* pay_now (9.139.0): the road of /start asks for the first month today; the free days are for who wants to try it first */
    const std = Math.round(+o.std_cents), first = Math.round(+o.first_cents), days = Math.min(20, o.trial_ok === true && body.pay_now !== true ? await trialDays() : 0);
    if (!(std >= 400 && std <= 10000 && first >= 100 && first <= std)) return { status: 409, body: { ok: false, reason: 'not_ready' } };
    const c = consentOf(body, days ? 'trial' : 'monthly');
    if (!c) return { status: 409, body: { ok: false, reason: 'consent' } };
    /* what the page showed must be what we charge: the price may have changed (10 January passed) while the page was open */
    if (Math.round(+body.first_cents) !== first || Math.round(+body.std_cents) !== std || (Number(body.trial_days) || 0) !== days) return { status: 409, body: { ok: false, reason: 'changed' } };
    const hold = await q1('SELECT public._lc155_open(?, ?, ?, ?) AS h', email, o.newyear === true ? 'newyear' : 'entry', days, P34().holdMs / 1000); let h = hold && hold.h; if (typeof h === 'string') { try { h = JSON.parse(h); } catch (e) { h = null; } }
    if (!h || h.ok !== true) {
      const open = !!(h && h.url && /^https:\/\/checkout\.stripe\.com\//.test(h.url));
      if (open && (!guest || await guestOpen(email))) return { status: 200, body: { ok: true, url: h.url, reused: true } };
      return { status: 409, body: { ok: false, reason: open ? 'known' : (h && h.reason) || 'not_ready' } };
    }
    const eur = (x) => 'EUR ' + (x / 100).toFixed(2), off = std - first;
    let r = null;
    try {
      r = await subscribe({ plan: 'monthly', tier: 2, email, ret: body.ret, device: body.device }, ip, { email, consent: c, test: !!test, guest: !!guest, cents: std, trial: days > 0, trialDays: days || undefined,
        minus: off || undefined, coupon: off ? { id: 'LC-NY' + off + (days ? 'T' : ''), name: o.newyear === true ? 'New Year price: your first month' : 'Your first month of Pro', months: days ? 1 : 0 } : undefined,
        meta: Object.assign({ offer: 'lc155', first_cents: String(first) }, guest ? { guest: '1' } : {}, o.fair && o.fair.c ? { fair: String(o.fair.c) } : {}, days ? { trial: '1', trial_days: String(days) } : {}),
        submit: () => (days ? 'EUR 0 today. After ' + days + ' free days you pay ' + eur(first) + (off ? ' for your first month' : '') : 'Today: ' + eur(first) + ' for your first month') + (off || !days ? ', then ' + eur(std) + ' a month' : ' a month')
          + ' until you cancel (Account > Manage subscription). Once per account. ' + (days ? 'Cancel before the free days end and nothing is charged. ' : '') + 'Not happy? Withdraw within 14 days and you get all your money back.' });
    } finally {
      if (r && r.status === 200) await run1('SELECT public._lc155_session(?, ?, ?)', email, r.body.session, r.body.url || '');
      else await run1('SELECT public._lc155_release(?)', email);
    }
    return r.status === 200 ? { status: 200, body: { ok: true, url: r.body.url, session: r.body.session, first_cents: first, std_cents: std, trial_days: days } } : r;
  }
  /* ----- LC156 (9.123.0): after the first month. `newyear-year`: a member of the entry offer switches to the yearly plan at the live launch price.
     The database names the old monthly subscription (public._lc155_year, never the browser); after the payment swapSub stops it, so nobody pays
     twice, and adds the days that were already paid to the first year. ----- */
  async function newyearYear(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const row = await q1('SELECT public._lc155_year(?) AS y', email); let y = row && row.y; if (typeof y === 'string') { try { y = JSON.parse(y); } catch (e) { y = null; } }
    if (!y || y.ok !== true) return { status: 409, body: { ok: false, reason: (y && y.reason) || 'not_ready' } };
    const c = consentOf(body, 'yearly');
    if (!c) return { status: 409, body: { ok: false, reason: 'consent' } };
    const st = await pricingState(2), fair = await fairOf(body), live = fairPrice(st.yearly[(st.tranche || 4) - 1], fair);
    if (Math.round(+body.yearly_cents) !== live) return { status: 409, body: { ok: false, reason: 'changed' } };
    return subscribe({ plan: 'yearly', tier: 2, email, ret: body.ret, device: body.device }, ip, { email, consent: c, fair, meta: Object.assign({ src: 'newyear_year' }, fair < 1 ? { fair: String(body.fair.c) } : {}, /^sub_[A-Za-z0-9]+$/.test(y.sub || '') ? { swap_sub: y.sub } : {}) });
  }
  async function swapSub(oldId, newId, licKey) {
    if (!/^sub_[A-Za-z0-9]+$/.test(String(oldId || '')) || oldId === newId) return false;
    let left = 0;
    try {
      const o = await stripe('GET', 'subscriptions/' + oldId); if (!/^(active|trialing|past_due|unpaid)$/.test(o.status || '')) return true;   /* already stopped */
      const it = o.items && o.items.data && o.items.data[0], end = +(o.current_period_end || (it && it.current_period_end) || 0);
      if (o.status === 'active' && end) left = Math.max(0, Math.min(31, Math.ceil((end * 1000 - now()) / 864e5)));
    } catch (e) { /* the cancel below still runs */ }
    let done = false;
    for (let i = 0; i < 3 && !done; i++) { try { await stripe('DELETE', 'subscriptions/' + oldId); done = true; } catch (e) { if (i === 2) console.error('LC156: CANCEL BY HAND, the member has a yearly plan now: ' + oldId); } }
    if (left > 0 && newId) await extendMonth(newId, licKey, left);
    return done;
  }
  /* `mysub`: Manage subscription inside the app. The member's own subscriptions (by the signed-in e-mail), stop at the end of the paid period,
     undo that, or open Stripe's own page for the card and the invoices. An id that is not on this account is refused. */
  /* the running subscriptions of one address, read back from Stripe */
  async function subsOf(email) {
    const ids = new Set(), add = async (q, ...a) => { try { (await DB.prepare(q).bind(...a).all()).results.forEach((x) => { if (/^sub_[A-Za-z0-9]+$/.test(x.id || '')) ids.add(x.id); }); return true; } catch (e) { return false; } };
    const ok = await add("SELECT subscription_id AS id FROM arena.lc34_pro_sales WHERE lower(email) = ? AND status = 'paid' AND subscription_id IS NOT NULL", email);
    await add('SELECT s.subscription_id AS id FROM arena.lc34_pro_sales s JOIN public.lc155_claims c ON c.session_id = s.session_id WHERE c.email = ? AND s.subscription_id IS NOT NULL', email);
    await add('SELECT subscription_id AS id FROM public.lc45_payment_events WHERE lower(email) = ? AND subscription_id IS NOT NULL', email);
    const subs = []; let bad = false;
    for (const id of Array.from(ids).slice(0, 6)) { try { const x = await stripe('GET', 'subscriptions/' + id); if (/^(active|trialing|past_due)$/.test(x.status || '')) subs.push(x); } catch (e) { bad = true; } }
    return { ok, subs, bad };
  }
  async function mysub(body, ip) {
    const op = String(body.op || 'get');
    if (op === 'get' ? readLimited(ip) : limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const { ok: okA, subs, bad } = await subsOf(email);
    if (!okA) return { status: 503, body: { ok: false, reason: 'server' } };
    const view = (x) => { const it = (x.items && x.items.data && x.items.data[0]) || {}, pr = it.price || {}, m = x.metadata || {}, tr = x.status === 'trialing' && !m.kept_days && !m.sprint_month && !m.paused_until && !m.was_paused;
      const std = +pr.unit_amount || 0, first = m.offer === 'lc155' && tr && +m.first_cents > 0 ? +m.first_cents : std;
      return { id: x.id, trial: tr, stopping: x.cancel_at_period_end === true || !!x.cancel_at, end: ((x.status === 'trialing' && +x.trial_end) || +x.current_period_end || +it.current_period_end || 0) * 1000, next_cents: first, cents: std, every: (pr.recurring && pr.recurring.interval) || '', paused: m.paused_until && Date.parse(m.paused_until) > now() ? Date.parse(m.paused_until) : 0 }; };
    if (bad && !subs.length) return { status: 502, body: { ok: false, reason: 'stripe_error' } };   /* one unreadable id never hides the others */
    if (op === 'get') {   /* LC191: may this person pause (days left this year), and until when is all the money back in one tap */
      const cp = await q1('SELECT public._lc191_can_pause(?) AS d, (SELECT count(*) FROM public.lc191_refunds WHERE email = ?) AS r', email, email), out = [];
      for (const x of subs) { const v = view(x); if (cp) { v.can_pause = !v.trial && !v.stopping && !v.paused ? Math.max(0, Number(cp.d) || 0) : 0; if (!v.trial && !Number(cp.r)) { const P = await paidOf(x.id); v.refund_until = P.first && now() < P.first + REFUND_MS ? P.first + REFUND_MS : 0; v.refund_cents = v.refund_until ? P.cents : 0; } } out.push(v); }
      const L = await lifeOf(email); return { status: 200, body: { ok: true, subs: out, life: L ? { n: L.n, cents: L.cents, at: L.at, gift: L.gift, refund_until: L.refund_until } : null } };
    }
    if (op === 'refund_life') return refundLife(email, body);
    const x = subs.find((k) => k.id === body.id); if (!x) return { status: 404, body: { ok: false, reason: 'no_subscription' } };
    try {
      if (op === 'cancel' || op === 'resume') { const n = await stripe('POST', 'subscriptions/' + x.id, { cancel_at_period_end: op === 'cancel' }); return { status: 200, body: { ok: true, sub: view(Object.assign({}, x, n)) } }; }
      if (op === 'pause') return await pauseSub(x, email, body, view);
      if (op === 'unpause') return await unpauseSub(x, email, view);
      if (op === 'refund') return await refundSub(x, email, body);
      if (op === 'portal') { const cus = typeof x.customer === 'string' ? x.customer : (x.customer || {}).id, u = await stripe('POST', 'billing_portal/sessions', { customer: cus, return_url: String(E.APP_URL) + '#account' }); return { status: 200, body: { ok: true, url: u.url } }; }
    } catch (e) { return { status: 502, body: { ok: false, reason: op === 'portal' ? 'portal_off' : 'stripe_error' } }; }
    return { status: 400, body: { ok: false, reason: 'bad_op' } };
  }
  /* ----- LC191: pause. The days that were paid are kept: the next payment moves to the end of the pause plus those days (trial_end, no proration, nothing is
     charged). The database closes Pro now and opens it again on the day (lc191_tick); going on earlier moves the payment forward again. ----- */
  const endOf = (x) => { const it = (x.items && x.items.data && x.items.data[0]) || {}; return Math.max(+x.current_period_end || 0, +it.current_period_end || 0, x.status === 'trialing' ? +x.trial_end || 0 : 0); };
  async function pauseSub(x, email, body, view) {
    const v = view(x), weeks = Math.floor(+body.weeks) || 0; if (v.trial) return { status: 409, body: { ok: false, reason: 'in_trial' } }; if (v.stopping || v.paused || x.status === 'past_due') return { status: 409, body: { ok: false, reason: 'not_now' } };
    if (!(weeks >= 1 && weeks <= 13)) return { status: 400, body: { ok: false, reason: 'bad_date' } };
    const until = now() + weeks * 6048e5, left = Math.max(0, Math.floor(endOf(x) - now() / 1000)), p = obj((await q1('SELECT public._lc191_pause(?, ?, ?::timestamptz, ?::bigint) AS p', email, x.id, new Date(until).toISOString(), left) || {}).p);
    if (!p || p.ok !== true) return { status: 409, body: { ok: false, reason: (p && p.reason) || 'server' } };
    try { const n = await stripe('POST', 'subscriptions/' + x.id, { trial_end: Math.floor(until / 1000) + left, proration_behavior: 'none', metadata: { paused_until: new Date(until).toISOString(), was_paused: '1' } }); return { status: 200, body: { ok: true, sub: view(Object.assign({}, x, n)), until, left_days: Math.ceil(left / 86400) } }; }
    catch (e) { await run1("SELECT public._lc191_go_on(?::bigint, 'undo')", p.id); throw e; }
  }
  async function unpauseSub(x, email, view) {
    const p = obj((await q1('SELECT public._lc191_resume(?, ?) AS p', email, x.id) || {}).p); if (!p || p.ok !== true) return { status: 409, body: { ok: false, reason: 'not_paused' } };
    const left = Math.max(0, Math.floor(+p.left)), n = await stripe('POST', 'subscriptions/' + x.id, { trial_end: left > 3600 ? Math.floor(now() / 1000) + left : 'now', proration_behavior: 'none', metadata: { paused_until: '', was_paused: '1' } });
    await run1("SELECT public._lc191_go_on(?::bigint, 'self')", p.id); return { status: 200, body: { ok: true, sub: view(Object.assign({}, x, n)) } };
  }
  /* ----- LC191: all the money back, by the member himself, in the first 14 days after the first payment; once per person. Every payment of this subscription
     goes back in full, the subscription stops now, and Kyenzo reads why in the chat. ----- */
  const REFUND_MS = 14.5 * 864e5;
  async function paidOf(subId) {
    try { const l = await stripe('GET', 'invoices?subscription=' + encodeURIComponent(subId) + '&status=paid&limit=12'), L = ((l && l.data) || []).filter((i) => +i.amount_paid > 0), at = (i) => 1000 * (+(i.status_transitions && i.status_transitions.paid_at) || +i.created || 0);
      return { list: L, cents: L.reduce((a, i) => a + +i.amount_paid, 0), first: L.length ? Math.min(...L.map(at)) : 0 }; } catch (e) { return { list: [], cents: 0, first: 0 }; }
  }
  async function refundSub(x, email, body) {
    if (body.confirm !== true) return { status: 400, body: { ok: false, reason: 'confirm' } };
    const r = await q1('SELECT count(*) AS n FROM public.lc191_refunds WHERE email = ?', email); if (!r) return { status: 503, body: { ok: false, reason: 'server' } }; if (Number(r.n)) return { status: 409, body: { ok: false, reason: 'once' } };
    const P = await paidOf(x.id); if (!P.list.length) return { status: 409, body: { ok: false, reason: 'nothing_paid' } }; if (now() > P.first + REFUND_MS) return { status: 409, body: { ok: false, reason: 'too_late' } };
    for (const i of P.list) {
      let pi = typeof i.payment_intent === 'string' ? i.payment_intent : (i.payment_intent || {}).id, ch = typeof i.charge === 'string' ? i.charge : (i.charge || {}).id;
      if (!pi && !ch) { const q = await stripe('GET', 'invoice_payments?invoice=' + encodeURIComponent(i.id) + '&limit=5'), y = ((q && q.data) || []).map((z) => z.payment || {}); pi = (y.find((z) => z.payment_intent) || {}).payment_intent; ch = (y.find((z) => z.charge) || {}).charge; }
      if (!pi && !ch) return { status: 502, body: { ok: false, reason: 'stripe_error' } };
      try { await stripe('POST', 'refunds', Object.assign(pi ? { payment_intent: pi } : { charge: ch }, { reason: 'requested_by_customer', metadata: { from: 'app', invoice: i.id } })); }
      catch (e) { if (!/already been refunded/i.test(String(e.detail || ''))) throw e; }   /* a second try after half of it went well */
    }
    try { await stripe('DELETE', 'subscriptions/' + x.id); } catch (e) { console.error('LC191: CANCEL BY HAND, the money went back: ' + x.id); }
    await run1('SELECT public._lc191_refunded(?, ?, ?, ?)', email, x.id, P.cents, clean(body.reason, 300));
    return { status: 200, body: { ok: true, refunded_cents: P.cents } };
  }
  /* ----- LC204 (9.140.0): lifetime access. One payment, Pro for as long as Lanckriet Chess exists. The database decides the price (public._lc204_offer: the step
     of the ladder, minus what this account already paid for Pro), the page sends back what it showed, and a difference is refused ('changed'). A typed address
     that is known here signs in first, like the first month (LC155). After the payment the running Pro subscriptions of that address stop. ----- */
  const LIFE_END = '2126-01-01T00:00:00.000Z';
  async function lifetimeBuy(body, ip, test) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const me = test || await userEmail(body.token), email = me || clean(body.guest_email, 130).toLowerCase();
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    if (!EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const r0 = await q1('SELECT public._lc204_offer(?) AS o', email), o = obj(r0 && r0.o);
    if (!o || o.why === 'off' || o.why === 'sold_out') return { status: 409, body: { ok: false, reason: (o && o.why) || 'not_ready' } };
    if (!me && (o.why !== 'ok' || +o.credit_cents > 0)) return { status: 409, body: { ok: false, reason: 'known' } };
    if (o.why !== 'ok') return { status: 409, body: { ok: false, reason: o.why } };
    const cents = Math.round(+o.cents), full = Math.round(+o.full_cents), step = Math.min(4, Math.max(1, +o.step || 1));
    if (!(cents >= 1000 && cents <= full && full <= 200000)) return { status: 409, body: { ok: false, reason: 'not_ready' } };
    const c = consentOf(body, 'lifetime'); if (!c) return { status: 409, body: { ok: false, reason: 'consent' } };
    if (Math.round(+body.cents) !== cents) return { status: 409, body: { ok: false, reason: 'changed' } };
    await expireOpen();
    const t0 = now(), hold = P34().holdMs, tmp = 'tmp_' + rnd(), device = clean(body.device, 64), tax = String(E.STRIPE_TAX || '') === 'inclusive', eur = (x) => 'EUR ' + (x / 100).toFixed(2);
    const meta = { lc: 'life', step: String(step), full_cents: String(full), credit_cents: String(full - cents), withdrawal_waiver: c.v, consent_at: c.at };
    await insertSale({ id: tmp, email, plan: 'lifetime', tranche: step, amount: cents, device, created: t0, expires: t0 + hold, tier: 2 });
    const form = { mode: 'payment', customer_email: email, customer_creation: 'always', client_reference_id: device || undefined, metadata: meta, success_url: returnUrls(body.ret).ok, cancel_url: returnUrls(body.ret).no, expires_at: Math.floor((t0 + hold) / 1000),
      automatic_tax: tax ? { enabled: true } : undefined, payment_intent_data: { metadata: meta, description: 'Lanckriet Chess Pro, lifetime access. One payment, nothing renews. ' + RECEIPT_WAIVER },
      custom_text: { submit: { message: 'One payment of ' + eur(cents) + (full > cents ? ' (' + eur(full) + ' minus the ' + eur(full - cents) + ' you already paid)' : '') + '. No subscription. Lifetime means: Pro for as long as Lanckriet Chess exists, with every update to Pro. Not happy? Withdraw within 14 days and you get all your money back.' } },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: cents, tax_behavior: tax ? 'inclusive' : undefined, product_data: { name: 'Lanckriet Chess Pro, lifetime access', description: 'Every opening, course and training in Pro, with every update. You pay once.' } } }] };
    if (me) { const cus = await customerOf(email); if (cus) { form.customer = cus; delete form.customer_email; delete form.customer_creation; } }   /* a typed address never opens an existing customer's saved cards */
    let sess; try { sess = await stripe('POST', 'checkout/sessions', form); } catch (e) { await DB.prepare('DELETE FROM arena.lc34_pro_sales WHERE session_id = ?').bind(tmp).run(); throw e; }
    await DB.prepare('UPDATE arena.lc34_pro_sales SET session_id = ? WHERE session_id = ?').bind(sess.id, tmp).run();
    if (!test) await logConsent(email, c, sess.id, device);
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, plan: 'lifetime', amount_cents: cents, full_cents: full } };
  }
  async function lifetimePaid(o) {
    const sale = await DB.prepare("SELECT * FROM arena.lc34_pro_sales WHERE session_id = ? AND plan = 'lifetime'").bind(o.id).first();
    if (!sale) { console.error('LC204: a lifetime payment without its sale row ' + o.id); return; }
    const email = clean(sale.email || (o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase(), paid = Math.round(+o.amount_total) || sale.amount_cents;   /* the address typed in the app, not another one typed at Stripe */
    await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'paid', paid_at = coalesce(paid_at, ?), email = ?, customer_id = ?, amount_cents = ? WHERE session_id = ?").bind(now(), email, o.customer || null, paid, o.id).run();
    const r = await q1('SELECT public._lc204_paid(?, ?, ?, ?) AS s', o.id, String(o.payment_intent || ''), email, paid), seat = obj(r && r.s); if (!seat || seat.ok !== true) throw new Error('lifetime place not stored');   /* throwing makes Stripe retry the webhook */
    await funnelPaid(sale.device); await afterPaid(o, email);
    if (!sale.license_key) {
      const flags = { source: 'stripe', plan: 'lifetime', seat: +seat.seat, tranche: sale.tranche || 0, founding: sale.tranche === 1, early: sale.tranche === 1 || sale.tranche === 2, locked_cents: paid, session: o.id };
      const lic = await DB.prepare('SELECT license_key FROM public._lc_create_license(?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?)').bind(email, 'stripe', 'Pro lifetime', 2, false, LIFE_END, P34().dailyTokens, flags, 3).first();   /* an end date a hundred years from now: every check in the app reads a date */
      if (!lic || !lic.license_key) throw new Error('licence not created');
      await DB.prepare('UPDATE arena.lc34_pro_sales SET license_key = ?, license_expires = ? WHERE session_id = ?').bind(lic.license_key, Date.parse(LIFE_END), o.id).run();
    }
    /* nobody pays twice: the monthly or yearly Pro plan of this address stops now (Kids and VIP stay) */
    const { subs } = await subsOf(email);
    for (const x of subs) { const m = x.metadata || {}; if (m.lc === 'kids' || String(m.tier) === '3') continue; let ok = false; for (let i = 0; i < 3 && !ok; i++) { try { await stripe('DELETE', 'subscriptions/' + x.id); ok = true; } catch (e) { if (i === 2) console.error('LC204: CANCEL BY HAND, the member has lifetime access now: ' + x.id); } } }
  }
  async function lifeOf(email) {
    const r = await q1("SELECT session_id, seat, cents, pi, gift, (extract(epoch FROM paid_at) * 1000)::bigint AS at FROM public.lc204_seats WHERE lower(email) = ? AND refunded_at IS NULL ORDER BY paid_at DESC LIMIT 1", email); if (!r) return null;
    const n = await q1('SELECT count(*) AS n FROM public.lc191_refunds WHERE email = ?', email), until = Number(r.at) + REFUND_MS;
    return { n: Number(r.seat), cents: Number(r.cents), at: Number(r.at), pi: r.pi, gift: r.gift === true, refund_until: r.gift !== true && n && !Number(n.n) && now() < until ? until : 0 };
  }
  async function refundLife(email, body) {
    if (body.confirm !== true) return { status: 400, body: { ok: false, reason: 'confirm' } };
    const L = await lifeOf(email); if (!L || !/^pi_[A-Za-z0-9_]+$/.test(L.pi || '')) return { status: 404, body: { ok: false, reason: 'nothing_paid' } }; if (!L.refund_until) return { status: 409, body: { ok: false, reason: 'too_late' } };
    try { await stripe('POST', 'refunds', { payment_intent: L.pi, reason: 'requested_by_customer', metadata: { from: 'app', plan: 'lifetime' } }); } catch (e) { if (!/already been refunded/i.test(String(e.detail || ''))) return { status: 502, body: { ok: false, reason: 'stripe_error' } }; }
    await run1('SELECT public._lc204_refund(?, true, ?)', L.pi, clean(body.reason, 300));
    return { status: 200, body: { ok: true, refunded_cents: L.cents } };
  }
  /* LC172 (9.129.0): the owner gives free time to somebody who pays by card: the next payment moves back (no proration, nothing is charged) and the
     licence runs as long. Only the owner's own sign-in opens this (public.admin_users). */
  async function ownerTime(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const me = await userEmail(body.token), adm = me && await q1('SELECT 1 AS ok FROM public.admin_users a JOIN auth.users u ON u.id = a.user_id WHERE lower(u.email) = ?', me);
    if (!adm) return { status: 403, body: { ok: false, reason: 'not_owner' } };
    const email = clean(body.email, 130).toLowerCase(), months = Math.max(0, Math.min(12, Math.floor(+body.months) || 0)), days = months ? 0 : Math.max(0, Math.min(366, Math.floor(+body.days) || 0));
    if (!EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    if (!months && !days) return { status: 400, body: { ok: false, reason: 'bad_time' } };
    const subs = (await subsOf(email)).subs.filter((x) => !x.cancel_at_period_end && !x.cancel_at);
    if (!subs.length) return { status: 404, body: { ok: false, reason: 'no_subscription' } };
    const x = subs[0], it = (x.items && x.items.data && x.items.data[0]) || {}, end = Math.max(+x.current_period_end || 0, +it.current_period_end || 0, +x.trial_end || 0), to = new Date(end * 1000);
    if (months) { const d = to.getUTCDate(); to.setUTCDate(1); to.setUTCMonth(to.getUTCMonth() + months); to.setUTCDate(Math.min(d, new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 0)).getUTCDate())); } else to.setUTCDate(to.getUTCDate() + days);
    const nd = Math.round((to.getTime() / 1000 - end) / 86400);
    const lic = await q1("SELECT license_key FROM public.licenses WHERE lower(email) = ? AND source IN ('stripe', 'payment_link') AND status = 'active' AND coalesce(revoked, false) = false ORDER BY expires_at DESC NULLS LAST LIMIT 1", email);
    if (!(await extendMonth(x.id, lic && lic.license_key, nd))) return { status: 502, body: { ok: false, reason: 'stripe_error' } };
    const next = new Date((end + nd * 86400) * 1000).toISOString(), t = await q1('SELECT public._lc172_paused(?, ?::timestamptz, ?) AS told', email, next, clean(body.message, 1500));
    return { status: 200, body: { ok: true, next, days: nd, told: !!(t && (t.told === true || t.told === 't')) } };
  }
  /* LC106 (9.74.0): Pro or VIP, monthly or yearly, with the Sprint price on the first payment. Signed in, the ticked box (LC99), and the
     database must say the member reached the Sprint's XP goal (the price itself is added in subscribe, from the database). */
  async function sprintBuy(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const c = consentOf(body, 'sprint');
    if (!c) return { status: 400, body: { ok: false, reason: 'consent' } };
    const rw = await sprintReward(email);
    if (!rw) return { status: 409, body: { ok: false, reason: 'no_sprint_price' } };
    const plan = body.plan === 'yearly' ? 'yearly' : 'monthly', tier = Number(body.tier) === 3 ? 3 : 2;
    if (rw.kind === 'month' && plan !== 'yearly') return { status: 409, body: { ok: false, reason: 'yearly_only' } };   /* the 13th month is a yearly reward */
    return subscribe({ plan, tier, email, ret: body.ret, device: body.device }, ip, { email, consent: c, meta: { src: 'sprint' } });
  }
  /* ----- LC100 (9.65.0): the withdrawal function (Consumer Rights Directive art. 11a). The app's "Withdraw from contract here" sends a name, the
     contract and an e-mail after ONE confirmation tap; the statement is stored with its date and time (public._lc100_withdraw) and the
     acknowledgement goes to that e-mail (Resend: RESEND_API_KEY + WELCOME_FROM, the owner in bcc via WITHDRAW_BCC, default the owner's
     address). Works signed out (a buyer of a Payment Link may have no account); signed in, the account is stored too. Without the mail
     secrets the statement is still stored and the app shows the acknowledgement on screen with a download (the owner sees it either way).
     Refunds are made by the owner in Stripe within 14 days: since 9.126.0 the full amount for Pro, VIP and Kids (the 14-day guarantee), the
     unused part for tokens. ----- */
  const CONTRACTS = { pro_trial: 'Pro, free trial', pro_monthly: 'Pro, monthly', pro_yearly: 'Pro, yearly', pro_month_once: 'Pro, one month (one-time)',
    vip_monthly: 'VIP, monthly', vip_yearly: 'VIP, yearly', tokens: 'Token pack', other: 'Another purchase' };
  function ackText(r, note) {
    const at = new Date(r.at || now()), utc = at.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    let bxl = ''; try { bxl = at.toLocaleString('en-GB', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' (Brussels)'; } catch (e) { bxl = ''; }
    return ['We received your withdrawal.', '',
      'Statement: I withdraw from my contract for "' + (CONTRACTS[r.contract] || r.contract) + '".',
      'Name: ' + r.name, 'E-mail: ' + r.email, 'Received: ' + (bxl || utc) + (bxl ? ' = ' + utc : ''), 'Reference: W' + r.id + (note ? '\nYour note: ' + note : ''), '',
      'What happens next: we stop the renewal and refund you within 14 days of this message, to the card you paid with. For Pro, VIP and Kids you get the full amount back; for tokens, the unused tokens are refunded. A free trial costs nothing.',
      '', 'Lanckriet Chess, Kyenzo Lanckriet. Questions? Write to me in the app, under Coach Kyenzo.'].join('\n');
  }
  async function withdraw(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = clean(body.email, 200).trim().toLowerCase(), name = clean(body.name, 80).replace(/[<>]/g, '').trim(), contract = clean(body.contract, 20), note = clean(body.note, 500).replace(/[<>]/g, '').trim();
    if (!EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'email' } };
    if (!name) return { status: 400, body: { ok: false, reason: 'name' } };
    if (!CONTRACTS[contract]) return { status: 400, body: { ok: false, reason: 'contract' } };
    if (body.confirm !== true) return { status: 400, body: { ok: false, reason: 'confirm' } };
    const account = body.token ? await userEmail(body.token) : '';
    let row = null;
    try { row = await DB.prepare('SELECT public._lc100_withdraw(?, ?, ?, ?, ?, ?) AS r').bind(email, name, contract, note, clean(body.device, 64).replace(/[^A-Za-z0-9_-]/g, ''), account || '').first(); }
    catch (e) { console.error('LC100: a withdrawal could not be stored: ' + String((e && e.message) || e).slice(0, 160) + '. Run sql/20261123100000_lc100_withdraw_games_community.sql.'); return { status: 503, body: { ok: false, reason: 'not_ready' } }; }
    let r = row && row.r; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
    if (!r || !r.ok) return { status: r && r.reason === 'slow_down' ? 429 : 400, body: { ok: false, reason: (r && r.reason) || 'not_ready' } };
    const text = ackText(r, note);
    // LC101 (9.66.0): a signed-in member gets the statement and this acknowledgement in their chat with Kyenzo (kept, never edited)
    let dm = false;
    if (account) {
      const statement = 'I withdraw from my contract for "' + (CONTRACTS[r.contract] || r.contract) + '". Reference W' + r.id + '.' + (note ? '\n' + note : '');
      try { const d = await DB.prepare('SELECT public._lc101_withdraw_dm(?, ?, ?) AS r').bind(r.id, statement, text).first(); dm = !!(d && (d.r === true || d.r === 't')); }
      catch (e) { console.error('LC101: the acknowledgement could not go into the chat: ' + String((e && e.message) || e).slice(0, 160) + '. Run sql/20261124100000_lc101_welcome_dm.sql.'); }
    }
    let mailed = false;
    if (E.RESEND_API_KEY && E.WELCOME_FROM) {
      try {
        const bcc = String(E.WITHDRAW_BCC || 'lanckrietchess@gmail.com').split(',').map((x) => x.trim()).filter((x) => EMAIL34.test(x) && x !== email);
        const res = await doFetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + E.RESEND_API_KEY, 'content-type': 'application/json' },
          body: JSON.stringify({ from: E.WELCOME_FROM, to: [email], bcc: bcc.length ? bcc : undefined, reply_to: E.WELCOME_REPLY_TO || undefined, subject: 'Your withdrawal is received (W' + r.id + ')', text }) });
        mailed = res.ok; if (!res.ok) console.error('LC100: the acknowledgement e-mail was refused (' + res.status + ')');
      } catch (e) { console.error('LC100: the acknowledgement e-mail failed: ' + String((e && e.message) || e).slice(0, 120)); }
      if (mailed) await run1('SELECT public._lc100_withdraw_mailed(?)', r.id);
    }
    return { status: 200, body: { ok: true, id: r.id, ref: 'W' + r.id, at: r.at, mailed, dm, text } };
  }
  async function rescue(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const t = await q1('SELECT subscription_id FROM public.lc73_trials WHERE email = ? AND rescue_until > now() AND rescue_used = false ORDER BY started_at DESC LIMIT 1', email);
    if (!t) return { status: 409, body: { ok: false, reason: 'no_offer' } };
    return subscribe({ plan: 'yearly', tier: 2, email, ret: body.ret, device: body.device }, ip, { email, minus: num(E.RESCUE_CENTS, 3900), meta: { rescue: '1', cancel_sub: t.subscription_id || '' } });
  }
  /* ----- LC99 (9.64.0): "your EUR 25 counts toward the year". A member who paid the one-time Pro month (LC97 downsell) may switch to the yearly
     plan during that month and 7 days after it, with what they paid for the month taken off the first year (a Stripe coupon, once); renewals are
     at the yearly rate they locked. The database decides (public._lc99_annual25_ok) and the webhook marks it used. Needs the withdrawal waiver. ----- */
  async function annual25(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const c = consentOf(body, 'annual25');
    if (!c) return { status: 409, body: { ok: false, reason: 'consent' } };
    const okRow = await q1('SELECT public._lc99_annual25_ok(?) AS r', email), why = okRow && okRow.r;
    if (why !== 'ok') return { status: 409, body: { ok: false, reason: why || 'not_ready' } };
    const cr = await q1('SELECT public._lc99_annual25_credit(?) AS c', email), credit = Math.round(+(cr && cr.c) || 0);
    if (!(credit >= 100)) return { status: 409, body: { ok: false, reason: 'not_ready' } };
    const eur = (x) => (x / 100).toFixed(2);
    return subscribe({ plan: 'yearly', tier: 2, email, ret: body.ret, device: body.device }, ip, { email, consent: c, minus: credit,
      coupon: { id: 'LC-MONTH' + credit, name: 'Your Pro month counts toward the year' }, meta: { annual25: '1', credit_cents: String(credit) },
      submit: (amount) => 'Today: EUR ' + eur(Math.max(0, amount - credit)) + ' for your first year (EUR ' + eur(amount) + ' minus the EUR ' + eur(credit) + ' you paid for your Pro month). Then EUR ' + eur(amount)
        + ' a year until you cancel (Account > Manage subscription; cancel before the renewal date and nothing more is charged). Pro starts right away, as you asked in the app. Not happy? Withdraw within 14 days and you get all your money back.' });
  }
  /* ----- LC97 (9.62.0): the post-trial downsell. ONE month of Pro, paid once (no subscription, no renewal), at DOWNSELL_CENTS (default 2500)
     instead of the monthly price (PRO_MONTHLY_CENTS, default 3900, shown struck through). Only for an account whose trial ended without
     converting, after the post-trial pop-up was shown and before it was dismissed or a week passed, and at most ONCE per account: the database
     decides (public._lc97_downsell_ok) and a unique index allows one open-or-paid checkout per e-mail (sql/20261119100000_lc97_trial_downsell.sql).
     Missing SQL = the route refuses ('not_ready'): the discount fails closed, never open. ----- */
  const DL = () => ({ cents: num(E.DOWNSELL_CENTS, 2500), anchor: P34().monthly, days: Math.min(31, num(E.DOWNSELL_DAYS, 30)) });
  async function note97(email, kind, ref) {   /* best effort: a missing LC97 table never breaks a payment, it is logged */
    if (!EMAIL34.test(email || '')) return;
    try { await DB.prepare('SELECT public._lc97_note(?, ?, ?)').bind(email, kind, ref || '').run(); }
    catch (e) { console.error('LC97: the ' + kind + ' note for the trial state was not stored: ' + String((e && e.message) || e).slice(0, 120)); }
  }
  async function downsell(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = await userEmail(body.token);
    if (!email) return { status: 401, body: { ok: false, reason: 'sign_in' } };
    const c = consentOf(body, 'downsell');   /* LC99: no checkout without the ticked withdrawal waiver */
    if (!c) return { status: 409, body: { ok: false, reason: 'consent' } };
    const okRow = await q1('SELECT public._lc97_downsell_ok(?) AS r', email), why = okRow && okRow.r;
    if (why !== 'ok') return { status: 409, body: { ok: false, reason: why || 'not_ready' } };
    const d = DL();
    await run1("UPDATE public.lc97_downsell SET status = 'expired' WHERE email = ? AND status = 'open' AND expires_at < now()", email);
    const open = await q1("SELECT session_id, url FROM public.lc97_downsell WHERE email = ? AND status = 'open'", email);
    if (open) return /^https:\/\/checkout\.stripe\.com\//.test(String(open.url || '')) ? { status: 200, body: { ok: true, url: open.url, reused: true, amount_cents: d.cents, anchor_cents: d.anchor, days: d.days } } : { status: 409, body: { ok: false, reason: 'in_progress' } };
    const t0 = now(), hold = P34().holdMs, tmp = 'tmp_' + rnd();
    try { await DB.prepare('INSERT INTO public.lc97_downsell (session_id, email, amount_cents, expires_at) VALUES (?, ?, ?, ?)').bind(tmp, email, d.cents, new Date(t0 + hold).toISOString()).run(); }
    catch (e) { if (e && (e.code === '23505' || /duplicate key/i.test(String(e.message)))) return { status: 409, body: { ok: false, reason: 'in_progress' } };
      console.error('LC97: the downsell row could not be stored: ' + String((e && e.message) || e).slice(0, 120)); return { status: 503, body: { ok: false, reason: 'not_ready' } }; }
    const app = String(E.APP_URL).replace(/[?#].*$/, ''), device = clean(body.device, 64).replace(/[^A-Za-z0-9_-]/g, ''), tax = String(E.STRIPE_TAX || '') === 'inclusive';
    const meta = { lc: 'downsell', email, days: String(d.days), anchor_cents: String(d.anchor), device: device || undefined, withdrawal_waiver: c.v, consent_at: c.at };
    const form = { mode: 'payment', customer_email: email, client_reference_id: device || undefined, metadata: meta,
      payment_intent_data: { metadata: meta, description: 'Lanckriet Chess Pro, 1 month (one-time, does not renew). ' + RECEIPT_WAIVER },
      success_url: app + '?lc97=paid#upgrades', cancel_url: app + '?lc97=cancel#upgrades', expires_at: Math.floor((t0 + hold) / 1000), automatic_tax: tax ? { enabled: true } : undefined,
      custom_text: { submit: { message: 'One payment of EUR ' + (d.cents / 100).toFixed(2) + ' for ' + d.days + ' days of full Pro. It does not renew and nothing else is charged. Pro starts right away, as you asked in the app. Not happy? Withdraw within 14 days and you get all your money back. This offer is available once per account.' } },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: d.cents, tax_behavior: tax ? 'inclusive' : undefined,
        product_data: { name: 'Lanckriet Chess Pro, 1 month (one-time offer)', description: d.days + ' days of full Pro: the whole library, the 24/7 AI coach and 10 tokens a day. Paid once, no subscription.' } } }] };
    await personalise(form, email, meta, false);   /* the saved card, no referral discount on top of this one */
    let sess;
    try { sess = await stripe('POST', 'checkout/sessions', form); }
    catch (e) { await run1('DELETE FROM public.lc97_downsell WHERE session_id = ?', tmp); throw e; }
    await DB.prepare('UPDATE public.lc97_downsell SET session_id = ?, url = ? WHERE session_id = ?').bind(sess.id, String(sess.url || '').slice(0, 2000), tmp).run();
    await logConsent(email, c, sess.id, device);
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, amount_cents: d.cents, anchor_cents: d.anchor, days: d.days } };
  }
  async function downsellPaid(o) {
    const m = o.metadata || {}, email = clean(m.email || (o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase();
    if (!EMAIL34.test(email)) { console.error('LC97: downsell paid without a valid email ' + o.id); return; }
    const have = await DB.prepare("SELECT 1 AS ok FROM public.licenses WHERE flags->>'session' = ?").bind(o.id).first();
    if (!have) {   /* Stripe may send the event twice: one payment, one licence */
      const d = DL(), until = now() + num(m.days, d.days) * 864e5;
      const flags = { source: 'stripe', plan: 'downsell', one_time: true, session: o.id, locked_cents: o.amount_total != null ? o.amount_total : d.cents };
      const lic = await DB.prepare('SELECT license_key FROM public._lc_create_license(?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?)')
        .bind(email, 'stripe', 'Pro 1 month (one-time offer)', 2, false, new Date(until).toISOString(), P34().dailyTokens, flags, 3).first();
      if (!lic || !lic.license_key) throw new Error('downsell licence not created');   /* throwing makes Stripe retry the webhook */
    }
    await run1("UPDATE public.lc97_downsell SET status = 'paid', paid_at = now() WHERE session_id = ?", o.id);
    await note97(email, 'downsell_paid', o.id);
    await funnelPaid(o.client_reference_id || m.device);
    await afterPaid(o, email);
  }
  const creatorOf = (code) => DB.prepare('SELECT code, name, stripe_account, charges_enabled, payouts_enabled, fee_pct, status FROM arena.lc27_creators WHERE code = ?').bind(code).first();

  async function checkout(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const code = clean(body.creator, 30), kind = body.kind === 'sub' ? 'sub' : body.kind === 'donation' ? 'donation' : '';
    const amount = Math.round(+body.amount_cents), min = num(E.MIN_DONATION_CENTS, 300), max = num(E.MAX_DONATION_CENTS, 50000);
    if (!kind || !(amount >= min && amount <= max)) return { status: 400, body: { ok: false, reason: 'bad_amount', min, max } };
    const c = await creatorOf(code);
    if (!c || c.status !== 'active') return { status: 404, body: { ok: false, reason: 'not_found' } };
    if (!c.stripe_account || !c.charges_enabled) return { status: 409, body: { ok: false, reason: 'creator_not_ready' } };
    const { pct, fee } = split(amount, c.fee_pct), cur = 'eur', base = String(E.APP_URL);
    const meta = { creator: c.code, kind, fee_pct: pct, fee };
    const form = { mode: kind === 'sub' ? 'subscription' : 'payment', success_url: base + '#live?support=thanks', cancel_url: base + '#live', submit_type: kind === 'sub' ? undefined : 'donate', metadata: meta,
      line_items: [{ quantity: 1, price_data: { currency: cur, unit_amount: amount, product_data: { name: (kind === 'sub' ? 'Monthly support for ' : 'Support for ') + c.name }, recurring: kind === 'sub' ? { interval: 'month' } : undefined } }] };
    if (kind === 'sub') form.subscription_data = { application_fee_percent: pct, transfer_data: { destination: c.stripe_account }, metadata: meta };
    else form.payment_intent_data = { application_fee_amount: fee, transfer_data: { destination: c.stripe_account }, metadata: meta };
    const s = await stripe('POST', 'checkout/sessions', form);
    return { status: 200, body: { ok: true, url: s.url, fee, net: amount - fee } };
  }

  /* ======================= LC34: Pro subscriptions ======================= */
  const hits2 = new Map();
  const readLimited = (ip) => { const t = now(), a = (hits2.get(ip) || []).filter((x) => t - x < 6e4); a.push(t); hits2.set(ip, a); if (hits2.size > 5000) hits2.clear(); return a.length > 60; };
  /* the price ladder: percentages are fixed here; the base prices and the caps can be overridden by settings */
  const LADDER = [50, 25, 10];
  const ladder = (base, pre) => LADDER.map((pct, i) => num(E[pre + (i + 1) + '_CENTS'], Math.round(base * (100 - pct) / 100)));
  const P34 = () => {
    const base = num(E.PRO_YEARLY_BASE_CENTS, 39900);
    return {
      base, monthly: num(E.PRO_MONTHLY_CENTS, 3900),
      caps: [num(E.TRANCHE1_CAP, 100), num(E.TRANCHE2_CAP, 100), num(E.TRANCHE3_CAP, 100)], prices: ladder(base, 'TRANCHE'),
      holdMs: Math.max(31, num(E.HOLD_MINUTES, 35)) * 6e4, graceMs: num(E.LICENSE_GRACE_DAYS, 2) * 864e5, dailyTokens: num(E.PRO_DAILY_TOKENS, 10)
    };
  };
  /* LC39 text: VIP (Tier 3) = everything in Pro (the whole library) plus tokens credited upfront (500 a month, 7,000 a year), the Lanckriet Chess Student title
     with a blue profile border, and priority in streams and the community. Same Founding / Early Adopter tranches per 100 buyers as Pro, counted separately.
     Defaults: 599 a year, 59 a month (VIP_YEARLY_BASE_CENTS, VIP_TRANCHE1_CENTS, VIP_TRANCHE2_CENTS, VIP_MONTHLY_CENTS override them). */
  const PV = () => { const p = P34(), base = num(E.VIP_YEARLY_BASE_CENTS, 59900); return Object.assign({}, p, { base, monthly: num(E.VIP_MONTHLY_CENTS, 5900), prices: ladder(base, 'VIP_TRANCHE') }); };
  const PT = (tier) => (tier === 3 ? PV() : P34());
  /* token packs: fixed here, never taken from the browser */
  const PACKS = { t3: { cents: 100, tokens: 3 }, t100: { cents: 1000, tokens: 100 }, t300: { cents: 1999, tokens: 300 }, t1000: { cents: 4999, tokens: 1000 } };
  const KEY34 = /^LC-[A-Za-z0-9_-]{2,200}$/i, SESSION34 = /^cs_[A-Za-z0-9_]{8,200}$/, EMAIL34 = /^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$/;
  const rnd = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join('');
  async function expireOpen() { await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'expired' WHERE status = 'open' AND expires < ?").bind(now()).run(); }
  /* 9.129.0: the day's reference rates of the European Central Bank, for "about £8.90" next to a euro price in the app. Stripe charges its own rate on the
     payment page. One row (public.lc173_fx), refreshed by the daily job; an old or missing row = no other currency is shown, never a wrong one. */
  let fxC = null;
  async function fxRates() {
    if (fxC && now() - fxC.at < 36e5) return fxC.r;
    const r = await q1("SELECT rates FROM public.lc173_fx WHERE id = 1 AND at > now() - interval '8 days'"); let x = r && r.rates; if (typeof x === 'string') { try { x = JSON.parse(x); } catch (e) { x = null; } }
    fxC = { at: now(), r: x || null }; return fxC.r;
  }
  async function fxRefresh() {
    const had = await q1("SELECT 1 AS ok FROM public.lc173_fx WHERE id = 1 AND at > now() - interval '6 hours'"); if (had) return true;
    try {
      const r = await doFetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'); if (!r.ok) return false;
      const t = await r.text(), o = {}; t.replace(/currency='([A-Z]{3})'\s+rate='([0-9.]+)'/g, (m, c, v) => { if (+v > 0) o[c] = +v; return m; });
      if (Object.keys(o).length < 15) return false;
      fxC = null; return await run1('INSERT INTO public.lc173_fx (id, rates, at) VALUES (1, ?::jsonb, now()) ON CONFLICT (id) DO UPDATE SET rates = EXCLUDED.rates, at = now()', JSON.stringify(o));
    } catch (e) { console.error('fx: ' + (e && e.message)); return false; }
  }
  async function pricingState(tier) {
    tier = tier === 3 ? 3 : 2; await expireOpen();
    const p = PT(tier), rows = (await DB.prepare("SELECT tranche, status, COUNT(*) AS n FROM arena.lc34_pro_sales WHERE plan = 'yearly' AND tier = ? AND tranche IN (1, 2, 3) AND status IN ('open', 'paid') GROUP BY tranche, status").bind(tier).all()).results;
    const taken = [0, 0, 0], paid = [0, 0, 0];
    rows.forEach((r) => { taken[r.tranche - 1] += +r.n; if (r.status === 'paid') paid[r.tranche - 1] += +r.n; });
    const left = [0, 1, 2].map((i) => Math.max(0, p.caps[i] - taken[i])), tranche = left[0] > 0 ? 1 : left[1] > 0 ? 2 : left[2] > 0 ? 3 : 4;
    return { ok: true, tier, tranche, left, sold: paid, caps: p.caps, yearly: [p.prices[0], p.prices[1], p.prices[2], p.base], base: p.base, monthly: p.monthly, gift: tier === 2 ? Math.min(giftCents(), [p.prices[0], p.prices[1], p.prices[2], p.base][tranche - 1]) : giftCents(), discountPct: p.prices.map((x) => Math.round((1 - x / p.base) * 100)) };
  }
  async function takeSlot(tranche, cap, row) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const have = new Set((await DB.prepare("SELECT slot FROM arena.lc34_pro_sales WHERE tranche = ? AND tier = ? AND status IN ('open', 'paid') AND slot IS NOT NULL").bind(tranche, row.tier === 3 ? 3 : 2).all()).results.map((r) => r.slot));
      let slot = 0; for (let i = 1; i <= cap; i++) if (!have.has(i)) { slot = i; break; }
      if (!slot) return 0;
      try { await insertSale(Object.assign({}, row, { tranche, slot })); return slot; }
      catch (e) { if (e && (e.code === '23505' || /duplicate key/i.test(String(e.message)))) continue; throw e; }
    }
    return 0;
  }
  const insertSale = (r) => DB.prepare('INSERT INTO arena.lc34_pro_sales (session_id, email, plan, tranche, slot, amount_cents, status, device, created, expires, tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(r.id, r.email || '', r.plan, r.tranche || null, r.slot || null, r.amount, 'open', r.device || '', r.created, r.expires, r.tier === 3 ? 3 : 2).run();
  /* LC36: the payment page lives outside the app (Netflix model: no checkout inside the Android app). SUPPORT_URL is its https address. */
  const supportUrl = () => { const u = String(E.SUPPORT_URL || '').trim(); return /^https:\/\/[^\s?#]{4,300}$/.test(u.replace(/[?#].*$/, '')) ? u.replace(/[?#].*$/, '') : ''; };
  const returnUrls = (ret) => { const s = ret === 'support' ? supportUrl() : '', app = String(E.APP_URL); return s ? { ok: s + '?paid={CHECKOUT_SESSION_ID}', no: s + '?paid=cancel' } : { ok: app + '#upgrades?paid={CHECKOUT_SESSION_ID}', no: ret === 'start' ? app.replace(/\/app\.html$/, '/start?back=1') : app + '#upgrades?paid=cancel' }; };   /* start (LC203): paying began in the chat of /start, so "back" goes to that chat */
  async function subscribe(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const plan = body.plan === 'monthly' ? 'monthly' : body.plan === 'yearly' ? 'yearly' : '';
    if (!plan) return { status: 400, body: { ok: false, reason: 'bad_plan' } };
    const email = clean(body.email, 130).toLowerCase();
    if (email && !EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    await expireOpen();
    const tier = Number(body.tier) === 3 ? 3 : 2, p = PT(tier), t0 = now(), tmp = 'tmp_' + rnd(), row = { id: tmp, email, plan, tier, device: clean(body.device, 64), created: t0, expires: t0 + p.holdMs };
    const opt = arguments[2] || {}, member = opt.email || await userEmail(body.token);
    if (member && !email) row.email = member;
    let tranche = null, slot = null, amount = plan === 'monthly' && opt.cents ? opt.cents : p.monthly;   /* LC155: the entry price comes from the database */
    if (plan === 'yearly') {
      for (const t of [1, 2, 3]) { const s = await takeSlot(t, p.caps[t - 1], Object.assign({ amount: p.prices[t - 1] }, row)); if (s) { tranche = t; slot = s; amount = p.prices[t - 1]; break; } }
      if (!tranche) { tranche = 4; amount = p.base; await insertSale(Object.assign({ tranche: 4, amount }, row)); }
      if (opt.fair > 0 && opt.fair < 1) { amount = fairPrice(amount, opt.fair); await DB.prepare('UPDATE arena.lc34_pro_sales SET amount_cents = ? WHERE session_id = ?').bind(amount, tmp).run(); }   /* LC191 */
    } else await insertSale(Object.assign({ amount }, row));
    /* LC90: the owner's Stripe Price ID (Pro only: the yearly one for the Founding rate, the monthly one for every monthly Pro checkout) */
    let priceId = '';
    if (tier === 2 && !opt.cents && !(opt.fair < 1) && (plan === 'monthly' || tranche === 1)) {
      const v = await paywallCfg(), pr = await checkedPrice(plan === 'yearly' ? v.stripe_price_yearly : v.stripe_price_monthly, plan === 'yearly' ? 'year' : 'month');
      if (pr) { priceId = pr.id; if (+pr.unit_amount !== amount) { amount = +pr.unit_amount; await DB.prepare('UPDATE arena.lc34_pro_sales SET amount_cents = ? WHERE session_id = ?').bind(amount, tmp).run(); } }
    }
    const base = String(E.APP_URL), meta = Object.assign({ lc: 'pro', plan, tier, tranche: tranche || '', slot: slot || '', locked_cents: amount }, opt.meta || {},
      opt.consent ? { withdrawal_waiver: opt.consent.v, consent_at: opt.consent.at } : {});
    const tax = String(E.STRIPE_TAX || '') === 'inclusive';
    const names = { 1: 'Founding Member rate', 2: 'Early Adopter rate', 3: 'Launch rate', 4: 'Standard rate' };
    const form = { mode: 'subscription', customer_email: email || undefined, client_reference_id: row.device || undefined, metadata: meta,
      success_url: returnUrls(body.ret).ok, cancel_url: returnUrls(body.ret).no, expires_at: Math.floor((t0 + p.holdMs) / 1000),
      automatic_tax: tax ? { enabled: true } : undefined, subscription_data: { metadata: meta },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: tax ? 'inclusive' : undefined, recurring: { interval: plan === 'yearly' ? 'year' : 'month' },
        product_data: { name: 'Lanckriet Chess ' + (tier === 3 ? 'VIP' : 'Pro') + ', ' + (plan === 'yearly' ? 'yearly' : 'monthly') + (tranche ? ' (' + names[tranche] + ')' : ''), description: (tier === 3 ? 'Everything in Pro, plus your tokens credited upfront (500 a month, or 7,000 on the yearly plan), the Lanckriet Chess Student title, a blue profile border and priority in live streams and the community.' : 'The whole library, the 24/7 AI coach and 10 tokens a day, refreshed daily.') + (tranche && tranche < 4 ? ' Your ' + names[tranche] + ' stays the same for as long as your subscription stays active.' : '') } } }] };
    if (priceId) form.line_items = [{ quantity: 1, price: priceId }];
    if (opt.consent) form.subscription_data.description = (tier === 3 ? 'Lanckriet Chess VIP' : 'Lanckriet Chess Pro') + ', ' + plan + '. ' + RECEIPT_WAIVER;   /* LC99: on the invoices */
    if (opt.trial) {   /* LC73: 7 days at EUR 0 with the card on file, then the plan's price until cancelled; Checkout shows "7 days, then EUR 39.00 / month" */
      const days = Number.isInteger(opt.trialDays) && opt.trialDays >= 1 && opt.trialDays <= 30 ? opt.trialDays : 7;   /* LC90: the owner sets the length */
      form.payment_method_collection = 'always';
      form.subscription_data.trial_period_days = days;
      form.subscription_data.trial_settings = { end_behavior: { missing_payment_method: 'cancel' } };
      form.custom_text = { submit: { message: 'EUR 0 today. From day ' + (days + 1) + ' Pro costs EUR ' + (amount / 100).toFixed(2) + (plan === 'yearly' ? ' a year' : ' a month') + ' until you cancel. Cancel any time before the trial ends (Account > Manage subscription) and nothing is charged. Not happy? Withdraw within 14 days and you get all your money back (Withdraw from contract here, in the app).' } };
    }
    if (opt.cents) {   /* LC155: the entry price and the New Year price stand alone (no referral, Sprint or Kids discount on top) */
      if (typeof opt.submit === 'function') form.custom_text = { submit: { message: opt.submit(amount) } };
      const c = opt.minus ? await fixedCoupon(opt.coupon.id, opt.minus, opt.coupon.name, opt.coupon.months) : '';
      if (opt.minus && !c) { await DB.prepare('DELETE FROM arena.lc34_pro_sales WHERE session_id = ?').bind(tmp).run(); return { status: 502, body: { ok: false, reason: 'stripe_error' } }; }   /* never a checkout at a higher price than the page showed */
      if (c) form.discounts = [{ coupon: c }];
      const cus = opt.guest ? null : await customerOf(row.email); if (cus) { form.customer = cus; delete form.customer_email; }   /* 9.132.0: a typed address never opens an existing customer's saved cards */
    } else if (opt.minus) {   /* LC73 rescue: a one-time EUR 39 off the first year; LC99: the one-time month's credit; renewals are at the normal yearly rate */
      const cp = opt.coupon || { id: 'LC-RESCUE39', name: 'Your first month counts toward the year' };
      const c = await fixedCoupon(cp.id, opt.minus, cp.name);
      if (typeof opt.submit === 'function') form.custom_text = { submit: { message: opt.submit(amount) } };
      if (c) form.discounts = [{ coupon: c }];
      const cus = await customerOf(row.email); if (cus) { form.customer = cus; delete form.customer_email; }
    } else {
      const rw = await sprintReward(row.email), spc = rw && rw.kind === 'pct' ? await sprintCoupon(rw.pct) : '';
      if (spc) { await personalise(form, row.email, meta, false); form.discounts = [{ coupon: spc }]; meta.sprint = '1'; meta.sprint_pct = String(rw.pct); form.subscription_data.metadata = meta; }   /* LC106: the Sprint price replaces the 10 % referral discount (never both) */
      else {
        if (rw && rw.kind === 'month' && plan === 'yearly' && !opt.trial) { meta.sprint = '1'; meta.sprint_month = '1'; form.subscription_data.metadata = meta; }   /* 9.75.0: the 13th month, added after the payment */
        const kp = !(rw && rw.kind === 'month') ? await kidsReward(row.email) : 0, kc = kp > 0 ? await kidsCoupon(kp) : '';
        if (kc) { await personalise(form, row.email, meta, false); form.discounts = [{ coupon: kc }]; meta.kids_disc = '1'; form.subscription_data.metadata = meta; }   /* LC125: the 500 Elo milestone price, instead of the referral discount */
        else await personalise(form, row.email, meta, plan === 'yearly' || !opt.trial);
      }
    }
    let sess;
    try { sess = await stripe('POST', 'checkout/sessions', form); }
    catch (e) { await DB.prepare('DELETE FROM arena.lc34_pro_sales WHERE session_id = ?').bind(tmp).run(); throw e; }
    await DB.prepare('UPDATE arena.lc34_pro_sales SET session_id = ? WHERE session_id = ?').bind(sess.id, tmp).run();
    if (opt.consent && !opt.test) await logConsent(row.email, opt.consent, sess.id, row.device);
    const st = await pricingState(tier);
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, plan, tier, tranche, amount_cents: amount, left: st.left, locked: !!(tranche && tranche < 4) } };
  }
  /* ----- LC125 (9.93.0): Kids, for parents (/kids). Monthly or yearly, a guest checkout (Stripe asks the e-mail), the ticked box (LC99),
     the access is kids_subs.until (kids mode only; the parent signs in with that e-mail). Prices: KIDS_MONTH_CENTS (999),
     KIDS_YEAR_CENTS (7900). Missing kids_subs table = the route refuses (not_ready), so no payment is taken without its record. ----- */
  const KIDS_P = () => ({ month: num(E.KIDS_MONTH_CENTS, 999), year: num(E.KIDS_YEAR_CENTS, 7900) });
  async function kidsBuy(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const plan = body.plan === 'year' ? 'year' : body.plan === 'month' ? 'month' : '';
    if (!plan) return { status: 400, body: { ok: false, reason: 'bad_plan' } };
    const email = clean(body.email, 130).toLowerCase();
    if (email && !EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const c = consentOf(body, 'kids'); if (!c) return { status: 400, body: { ok: false, reason: 'consent' } };
    try { await DB.prepare('SELECT 1 AS ok FROM public.kids_subs LIMIT 1').first(); } catch (e) { return { status: 503, body: { ok: false, reason: 'not_ready' } }; }
    const amount = KIDS_P()[plan], app = String(E.APP_URL).replace(/#.*$/, ''), tax = String(E.STRIPE_TAX || '') === 'inclusive';
    const meta = { lc: 'kids', plan, src: clean(body.src, 20) || undefined, withdrawal_waiver: c.v, consent_at: c.at };
    const form = { mode: 'subscription', customer_email: email || undefined, metadata: meta, subscription_data: { metadata: meta, description: 'Lanckriet Chess Kids, ' + (plan === 'year' ? 'yearly' : 'monthly') + '. ' + RECEIPT_WAIVER.replace('Pro', 'Kids') },
      success_url: app + '?paid=kids&kplan=' + plan + '&session_id={CHECKOUT_SESSION_ID}#kids', cancel_url: String(E.KIDS_URL || app.replace(/\/app\.html$/, '/kids')) + '?paid=cancel',
      automatic_tax: tax ? { enabled: true } : undefined, allow_promotion_codes: undefined,
      custom_text: { submit: { message: 'Kids mode for your child: the rules, the basics, puzzles a bot from 100 to 500 Elo, and the week at a glance for you in the app. ' + (plan === 'year' ? 'Renews every year' : 'Renews every month') + ' until you cancel (Account > Manage subscription). Not happy? Withdraw within 14 days and you get all your money back.' } },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: tax ? 'inclusive' : undefined, recurring: { interval: plan },
        product_data: { name: 'Lanckriet Chess Kids, ' + (plan === 'year' ? 'yearly' : 'monthly'), description: 'Kids mode: learn the rules, the basics, puzzles and a bot from 100 to 500 Elo. The parent sees the week in the app. Sign in to the app with this e-mail address.' } } }] };
    const sess = await stripe('POST', 'checkout/sessions', form);
    await run1("INSERT INTO public.kids_subs (session_id, email, plan, amount_cents, consent_v) VALUES (?, ?, ?, ?, ?) ON CONFLICT (session_id) DO NOTHING", sess.id, email, plan, amount, c.v);
    if (email) await logConsent(email, c, sess.id, '');
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, plan, amount_cents: amount } };
  }
  async function kidsPaid(o) {
    const m = o.metadata || {}, plan = m.plan === 'year' ? 'year' : 'month';
    const email = clean((o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase();
    if (!EMAIL34.test(email)) { console.error('LC125: a Kids payment without an e-mail ' + o.id); return; }
    const have = await q1("SELECT license_key FROM public.kids_subs WHERE session_id = ? AND license_key IS NOT NULL", o.id);
    if (have) return;   /* Stripe sent it twice */
    await run1("INSERT INTO public.kids_subs (session_id, email, plan, amount_cents) VALUES (?, ?, ?, ?) ON CONFLICT (session_id) DO NOTHING", o.id, email, plan, +o.amount_total || 0);
    await run1("UPDATE public.kids_subs SET status = 'paid', paid_at = now(), email = ?, subscription_id = ?, customer_id = ? WHERE session_id = ?", email, o.subscription || null, o.customer || null, o.id);
    await afterPaid(o, email);
    /* 9.129.0: the access is the row itself (until, read by public._kids_licensed). Before, a tier-1 licence was made here, and the live licences table
       only takes tier 2 and 3: a parent would have paid and got nothing (nobody had bought Kids yet) */
    const until = now() + (plan === 'year' ? 366 : 31) * 864e5 + P34().graceMs;
    await DB.prepare('UPDATE public.kids_subs SET until = ?::timestamptz, license_key = ? WHERE session_id = ?').bind(new Date(until).toISOString(), 'kids:' + o.id, o.id).run();   /* an error here makes Stripe try again */
  }
  /* LC128 (9.94.0): The Review Vault, one payment (VAULT_CENTS, default 6000), access by e-mail; VIP members have it included */
  const VAULT_C = () => num(E.VAULT_CENTS, 6000);
  async function vaultBuy(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const email = clean(body.email, 130).toLowerCase();
    if (!EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const c = consentOf(body, 'vault'); if (!c) return { status: 400, body: { ok: false, reason: 'consent' } };
    try { await DB.prepare('SELECT 1 AS ok FROM public.rv_orders LIMIT 1').first(); } catch (e) { return { status: 503, body: { ok: false, reason: 'not_ready' } }; }
    try { const a = await q1('SELECT public._rv_ok(?) AS w', email); if (a && a.w) return { status: 200, body: { ok: false, reason: 'have', why: a.w } }; } catch (e) {}
    const amount = VAULT_C(), app = String(E.APP_URL).replace(/#.*$/, ''), tax = String(E.STRIPE_TAX || '') === 'inclusive';
    const meta = { lc: 'vault', src: clean(body.src, 20) || undefined, withdrawal_waiver: c.v, consent_at: c.at };
    const form = { mode: 'payment', customer_email: email, metadata: meta, payment_intent_data: { metadata: meta, description: 'The Review Vault (Lanckriet Chess): one payment, no subscription.' },
      success_url: app + '?paid=vault&session_id={CHECKOUT_SESSION_ID}#review-vault', cancel_url: app + '?paid=cancel#review-vault',
      automatic_tax: tax ? { enabled: true } : undefined,
      custom_text: { submit: { message: 'One payment, no subscription. Access opens in the app for this e-mail address. Your 14-day right of withdrawal ends once access starts.' } },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: tax ? 'inclusive' : undefined,
        product_data: { name: 'The Review Vault', description: 'Every categorised VIP game review by Kyenzo: videos and games. One payment. Sign in to the app with this e-mail address.' } } }] };
    const sess = await stripe('POST', 'checkout/sessions', form);
    await run1('SELECT public._rv_order(?, ?, ?, ?)', sess.id, email, amount, c.v);
    await logConsent(email, c, sess.id, '');
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, amount_cents: amount } };
  }
  async function vaultPaid(o) {
    const email = clean((o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase();
    if (!EMAIL34.test(email)) { console.error('LC128: a Vault payment without an e-mail ' + o.id); return; }
    const r = await q1('SELECT public._rv_grant(?, ?, ?) AS ok', email, o.id, +o.amount_total || 0);
    if (!r || !r.ok) throw new Error('vault access not granted');   /* Stripe retries */
    if (o.payment_intent) await run1('UPDATE public.rv_orders SET payment_intent = ? WHERE session_id = ?', String(o.payment_intent), o.id);
    await afterPaid(o, email);
  }
  async function vaultRefund(o) {
    if (!o.payment_intent || o.refunded !== true) return false;
    let r = null; try { r = await q1("SELECT session_id FROM public.rv_orders WHERE payment_intent = ? AND status = 'paid'", String(o.payment_intent)); } catch (e) { return false; }
    if (!r) return false;
    await run1('SELECT public._rv_refund(?)', r.session_id);
    return true;
  }
  /* a Kids subscription's renewal, end or refund; true when the event was about Kids */
  async function kidsEvent(ev, o) {
    const subId = o.subscription || (o.parent && o.parent.subscription_details && o.parent.subscription_details.subscription) || (ev.type.indexOf('customer.subscription') === 0 ? o.id : '');
    let k = null;
    try { k = subId ? await q1("SELECT * FROM public.kids_subs WHERE subscription_id = ? AND status IN ('paid', 'canceled') ORDER BY paid_at DESC LIMIT 1", subId)
                    : ev.type === 'charge.refunded' && o.customer ? await q1("SELECT * FROM public.kids_subs WHERE customer_id = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 1", o.customer) : null; } catch (e) { return false; }
    if (!k) return false;
    if (ev.type === 'invoice.paid') {
      const end = o.lines && o.lines.data && o.lines.data[0] && o.lines.data[0].period && o.lines.data[0].period.end;
      if (end) await DB.prepare('UPDATE public.kids_subs SET until = GREATEST(coalesce(until, to_timestamp(0)), ?::timestamptz) WHERE session_id = ?').bind(new Date(end * 1000 + P34().graceMs).toISOString(), k.session_id).run();
      return true;
    }
    if (ev.type === 'customer.subscription.deleted') { await run1("UPDATE public.kids_subs SET status = 'canceled', ended_at = now() WHERE session_id = ?", k.session_id); return true; }   /* the paid time runs to its end */
    if (ev.type === 'charge.refunded' && o.refunded === true) {
      await run1("UPDATE public.kids_subs SET status = 'refunded', ended_at = now(), until = now() WHERE session_id = ?", k.session_id);
      return true;
    }
    return false;
  }
  /* LC125: the milestone's Pro discount (20 % once, from the database; fails closed) */
  async function kidsReward(email) {
    if (!EMAIL34.test(email || '')) return 0;
    try { const r = await q1('SELECT public._kids_reward_pct(?) AS p', email); return r ? Number(r.p) || 0 : 0; } catch (e) { return 0; }
  }
  async function kidsCoupon(pct) {
    const id = 'LC-KIDS' + pct;
    try { await stripe('GET', 'coupons/' + encodeURIComponent(id)); return id; }
    catch (e) { try { await stripe('POST', 'coupons', { id, percent_off: pct, duration: 'once', name: 'Kids 500 Elo milestone: ' + pct + '% off' }); return id; } catch (e2) { return ''; } }
  }
  /* ----- LC36: Gift a friend: Pro for somebody else, paid once, no renewal. Since 9.128.0 a card with a secret link (LC171, below). ----- */
  const giftCents = () => num(E.GIFT_PRO_YEAR_CENTS, P34().base);
  /* LC73 (9.37.0): a gift costs the yearly Pro rate that is live NOW (Founding / Early Adopter / launch), or the member's OWN locked yearly rate when that is lower.
     The member is identified by their Supabase token (never by a typed e-mail, so nobody can borrow somebody else's Founding rate). A gift takes no launch spot. */
  async function giftRate(body) {
    const st = await pricingState(2), p = PT(2), live = st.yearly[(st.tranche || 4) - 1] || p.base;
    let amount = Math.min(live, giftCents()), why = (st.tranche || 4) < 4 ? 'launch' : 'standard', tranche = st.tranche || 4;
    const email = await userEmail(body && body.token);
    if (email) {
      let own = await q1("SELECT min(s.tranche) AS t FROM arena.lc34_pro_sales s WHERE lower(s.email) = ? AND s.status = 'paid' AND s.plan = 'yearly' AND s.tranche BETWEEN 1 AND 3 AND EXISTS (SELECT 1 FROM public.licenses l WHERE upper(l.license_key) = upper(s.license_key) AND coalesce(l.revoked, false) = false AND l.expires_at > now())", email);
      let t = own && own.t ? +own.t : 0;
      if (!t) { const pl = await q1("SELECT 1 AS ok FROM public.lc45_payment_events e WHERE lower(e.email) = ? AND e.product IN ('pro_yearly','vip_yearly') AND EXISTS (SELECT 1 FROM public.licenses l WHERE lower(l.email) = lower(e.email) AND l.tier >= 2 AND coalesce(l.revoked, false) = false AND l.expires_at > now()) LIMIT 1", email); if (pl) t = 1; }   /* the yearly Payment Links carry the Founding price */
      if (t >= 1 && t <= 3 && p.prices[t - 1] < amount) { amount = p.prices[t - 1]; why = 'yours'; tranche = t; }
    }
    return { amount, why, tranche, signed_in: !!email };
  }
  /* LC171 (9.128.0, asked by Kyenzo on 24 Dec 2026): a gift is a surprise. The giver pays once and gets a card with a secret link; the receiver hears nothing
     from us, unwraps it, signs in with any address, and only then the licence is made and the time starts (public.lc171_open). One month costs what a first
     month costs now (public._lc155_offer: the New Year / test month price), one year the live yearly rate (giftRate). No renewal, for nobody. */
  async function giftMonth() {
    let o = null;
    try { const r = await q1("SELECT public._lc155_offer('') AS o"); o = r && r.o; if (typeof o === 'string') o = JSON.parse(o); } catch (e) { o = null; }
    if (o && o.why !== 'off' && +o.first_cents >= 100) return { amount: +o.first_cents, why: o.newyear === true ? 'newyear' : 'entry' };
    return { amount: (await pricingState(2)).monthly, why: 'standard' };
  }
  /* LC205 (9.140.0): lifetime access as a gift, at the price of today (no credit: that belongs to who paid before); null = closed */
  async function giftLife() {
    let o = null; try { const r = await q1("SELECT public._lc204_offer('') AS o"); o = obj(r && r.o); } catch (e) { o = null; }
    return o && (o.why === 'sign_in' || o.why === 'ok') && +o.full_cents >= 1000 ? { amount: Math.round(+o.full_cents), why: 'life', next: +o.next_cents || 0, left: o.left == null ? null : +o.left } : null;
  }
  const giftPage = (key) => String(E.APP_URL).replace(/\/app\.html.*$/, '').replace(/\/+$/, '') + '/gift?k=' + key;
  async function gift(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const to = clean(body.to, 130).toLowerCase(), from = clean(body.email, 130).toLowerCase(), plan = body.plan === 'month' ? 'month' : body.plan === 'life' ? 'life' : 'year', wish = clean(body.wish, 20);
    if (to && !EMAIL34.test(to)) return { status: 400, body: { ok: false, reason: 'bad_recipient' } };
    if (from && !EMAIL34.test(from)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const rate = plan === 'month' ? await giftMonth() : plan === 'life' ? await giftLife() : await giftRate(body), amount = rate && rate.amount;
    if (!amount) return { status: 409, body: { ok: false, reason: 'off' } };   /* LC205: lifetime access is closed */
    if (body.cents != null && Math.round(+body.cents) !== amount) return { status: 409, body: { ok: false, reason: 'changed', amount_cents: amount } };   /* the page showed another price: never charge more than it said */
    const me = await userEmail(body.token);   /* a member's gift belongs to his account, also when the receipt goes to another address */
    let g = null;
    try { const r = await q1('SELECT public._lc171_new(?::jsonb) AS g', { plan, wish, cents: amount, account: me || '', from_name: clean(body.from_name, 40), to_name: clean(body.to_name, 40), note: clean(body.note, 300), from_email: from, to_email: to }); g = r && r.g; if (typeof g === 'string') g = JSON.parse(g); }
    catch (e) { console.error('LC171: ' + ((e && e.message) || e)); }
    if (!g || g.ok !== true || !g.key) return { status: 503, body: { ok: false, reason: (g && g.reason) || 'unavailable' } };
    const page = giftPage(g.key), label = plan === 'month' ? '1 month' : plan === 'life' ? 'lifetime access' : '1 year', name = clean(body.to_name, 40).replace(/[<>]/g, ''), tax = String(E.STRIPE_TAX || '') === 'inclusive', meta = { lc: 'gift', gift: String(g.id), plan };
    const form = { mode: 'payment', customer_email: from || undefined, metadata: meta, payment_intent_data: { metadata: meta, receipt_email: from || undefined, description: 'Gift: Lanckriet Chess Pro, ' + label + '. Your card and its secret link: ' + page },
      success_url: page + '&ok=1', cancel_url: wish ? page.replace(/\/gift\?.*$/, '/for/' + wish.replace(/[^A-Za-z0-9]/g, '') + '?cancel=1') : page.replace(/\?.*$/, '?cancel=1'), automatic_tax: tax ? { enabled: true } : undefined,
      custom_text: { submit: { message: 'One payment of EUR ' + (amount / 100).toFixed(2) + '. It never renews, for you or for them. Their ' + (plan === 'month' ? 'month' : plan === 'life' ? 'lifetime access (Pro for as long as Lanckriet Chess exists)' : 'year') + ' starts when they open the gift. Changed your mind? In the first 14 days you get all your money back.' } },
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: amount, tax_behavior: tax ? 'inclusive' : undefined,
        product_data: { name: 'Gift: Lanckriet Chess Pro, ' + label, description: (name ? 'For ' + name + '. ' : '') + (wish ? 'They asked for it: it goes straight to them in the app, and you get the card too.' : 'You get a card with a secret link. We send them nothing: it stays your surprise.') } } }] };
    const sess = await stripe('POST', 'checkout/sessions', form);
    await run1("UPDATE public.lc171_gifts SET session_id = ? WHERE id = ? AND status = 'new'", sess.id, g.id);
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, amount_cents: amount, why: rate.why, key: g.key } };
  }
  async function giftPaid(o) {
    const m = o.metadata || {}, from = clean((o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase();
    if (!/^\d{1,18}$/.test(String(m.gift || ''))) { console.error('LC171: a gift payment without its gift ' + o.id); return false; }
    if (from) await afterPaid(o, from);
    const r = await q1('SELECT public._lc171_paid(?, ?, ?, ?, ?) AS g', m.gift, o.id, String(o.payment_intent || ''), from, Math.round(+o.amount_total) || 0); let g = r && r.g; if (typeof g === 'string') g = JSON.parse(g);
    if (!g || g.ok !== true) throw new Error('gift not marked as paid');   /* throwing makes Stripe retry the webhook */
    return true;
  }
  /* back from the checkout before the webhook came: ask Stripe about THIS gift's own session */
  async function giftCheck(body, ip) {
    if (readLimited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const key = clean(body.key, 60); if (!/^[0-9a-f]{40}$/.test(key)) return { status: 400, body: { ok: false, reason: 'bad_input' } };
    const row = await q1('SELECT status, session_id FROM public.lc171_gifts WHERE gkey = ?', key);
    if (!row) return { status: 404, body: { ok: false, reason: 'unknown' } };
    if (row.status !== 'new' || !row.session_id) return { status: 200, body: { ok: true, paid: row.status !== 'new' } };
    const o = await stripe('GET', 'checkout/sessions/' + encodeURIComponent(row.session_id));
    if (o.mode !== 'payment' || o.payment_status !== 'paid' || !o.metadata || o.metadata.lc !== 'gift') return { status: 200, body: { ok: true, paid: false } };
    await giftPaid(o); return { status: 200, body: { ok: true, paid: true } };
  }
  /* ----- LC36: token packs. Paid once, filed under the buyer's email, moved into the wallet when that member signs in (Arena: tokens_claim_email). ----- */
  async function tokensBuy(body, ip) {
    if (limited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const id = clean(body.pack, 8), pack = Object.prototype.hasOwnProperty.call(PACKS, id) ? PACKS[id] : null;
    if (!pack) return { status: 400, body: { ok: false, reason: 'bad_pack' } };
    const email = clean(body.email, 130).toLowerCase();
    if (!EMAIL34.test(email)) return { status: 400, body: { ok: false, reason: 'bad_email' } };
    const urls = returnUrls(body.ret), tax = String(E.STRIPE_TAX || '') === 'inclusive', meta = { lc: 'tokens', pack: id, tokens: pack.tokens, email };
    const form = { mode: 'payment', customer_email: email, metadata: meta, payment_intent_data: { metadata: meta }, success_url: urls.ok, cancel_url: urls.no,
      automatic_tax: tax ? { enabled: true } : undefined,
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: pack.cents, tax_behavior: tax ? 'inclusive' : undefined,
        product_data: { name: pack.tokens + ' Lanckriet Chess tokens', description: 'Tokens for deep game analyses and the coach. They are added to your account when you sign in to the Hub with ' + email + '.' } } }] };
    await personalise(form, email, meta, true);
    const sess = await stripe('POST', 'checkout/sessions', form);
    return { status: 200, body: { ok: true, url: sess.url, session: sess.id, amount_cents: pack.cents, tokens: pack.tokens } };
  }
  async function afterPaid(o, email) {   /* LC73: remember the Stripe customer (their saved card is offered next time) and use up a referral discount */
    const m = o.metadata || {};
    if (o.customer) await rememberCustomer(email, o.customer);
    if ((m.ref_disc === 'invitee' || m.ref_disc === 'referrer') && EMAIL34.test(m.ref_email || '')) await run1('SELECT public.lc73_discount_paid(?, ?, ?)', m.ref_email, m.ref_disc, o.id);
  }
  async function tokensPaid(o) {
    const m = o.metadata || {}, pack = Object.prototype.hasOwnProperty.call(PACKS, m.pack) ? PACKS[m.pack] : null;
    const email = clean(m.email || (o.customer_details && o.customer_details.email) || o.customer_email, 130).toLowerCase();
    if (!pack || !EMAIL34.test(email)) { console.error('LC36: token pack without a valid pack or email ' + o.id); return; }
    await DB.prepare('INSERT INTO public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) VALUES (?, ?, ?, ?, ?) ON CONFLICT (session_id) DO NOTHING').bind(email, pack.tokens, m.pack, o.amount_total != null ? o.amount_total : pack.cents, o.id).run();   /* the pack size comes from the table above, not from the metadata */
    await afterPaid(o, email);
  }
  /* LC39 vipCredit: VIP gets its tokens upfront: TOKENS_VIP_MONTH (500) for every paid month, VIP_YEAR_TOKENS (7,000) for every paid year. They wait in
     lc36_token_credits under the buyer's email and move to the wallet at sign-in, like the token packs. The key is the checkout / invoice id: one row per payment. */
  async function vipCredit(sale, email, ref) {
    try {
      if (!sale || Number(sale.tier) !== 3 || !ref) return;
      const em = String(email || sale.email || '').toLowerCase(), yearly = sale.plan === 'yearly';
      if (!EMAIL34.test(em)) { console.error('LC39: VIP credit without a valid email ' + ref); return; }
      await DB.prepare('INSERT INTO public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) VALUES (?, ?, ?, ?, ?) ON CONFLICT (session_id) DO NOTHING')
        .bind(em, yearly ? num(E.VIP_YEAR_TOKENS, 7000) : num(E.TOKENS_VIP_MONTH, 500), yearly ? 'vip_year' : 'vip_month', 0, ref).run();
    } catch (e) { console.error('LC39: VIP credit failed for ' + ref + ': ' + (e && e.message)); }
  }
  const saleView = (r) => ({ plan: r.plan, vip: r.tier === 3, tranche: r.tranche, founding: r.tranche === 1, early: r.tranche === 1 || r.tranche === 2, locked_cents: r.amount_cents });
  async function claim(body, ip) {
    if (readLimited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const id = clean(body.session, 220);
    if (!SESSION34.test(id)) return { status: 400, body: { ok: false, reason: 'bad_session' } };
    const r = await DB.prepare('SELECT * FROM arena.lc34_pro_sales WHERE session_id = ?').bind(id).first();
    if (!r) return { status: 404, body: { ok: false, reason: 'not_found' } };
    if (r.status === 'paid' && r.license_key) return { status: 200, body: Object.assign({ ok: true, status: 'paid', key: r.license_key, expires: r.license_expires }, saleView(r)) };
    return { status: 200, body: { ok: true, status: r.status === 'paid' ? 'pending' : r.status === 'open' ? 'pending' : r.status } };
  }
  async function entitlement(body, ip) {
    if (readLimited(ip)) return { status: 429, body: { ok: false, reason: 'slow_down' } };
    const key = clean(body.key, 220).replace(/\s+/g, '');
    if (!KEY34.test(key)) return { status: 400, body: { ok: false, reason: 'bad_key' } };
    const r = await DB.prepare("SELECT * FROM arena.lc34_pro_sales WHERE upper(license_key) = upper(?) AND status = 'paid' ORDER BY paid_at DESC LIMIT 1").bind(key).first();
    if (!r) return { status: 200, body: { ok: true, founding: false, early: false, tranche: 0, active: false } };
    const lic = await DB.prepare("SELECT 1 AS ok FROM public.licenses WHERE upper(license_key) = upper(?) AND coalesce(revoked, false) = false AND (expires_at IS NULL OR expires_at > now())").bind(key).first();
    return { status: 200, body: Object.assign({ ok: true, active: !!lic, expires: r.license_expires }, saleView(r)) };   /* the badge is for good: it is kept after a lapse */
  }
  const trialLen = (m) => { const d = Math.floor(+(m && m.trial_days)); return d >= 1 && d <= 30 ? d : 7; };   /* LC90: older sessions carry no trial_days: 7 */
  const licenseUntil = (sale, periodEndMs) => (periodEndMs || (now() + (sale.plan === 'yearly' ? 365 : 30) * 864e5)) + P34().graceMs;
  /* LC94 (9.58.0): the last step of the funnel, on the same device id the app sent with the checkout. Best effort: a missing table or a
     database hiccup is logged and never stops the licence. */
  async function funnelPaid(device) {
    const aid = String(device || '');
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(aid)) return;
    try { await DB.prepare("INSERT INTO public.lc94_funnel (aid, step, src) VALUES (?, 'paid', NULL) ON CONFLICT DO NOTHING").bind(aid).run(); }
    catch (e) { console.error('LC94: the paid step was not stored: ' + String((e && e.message) || e).slice(0, 120)); }
  }
  async function proPaid(o) {
    const sale = await DB.prepare('SELECT * FROM arena.lc34_pro_sales WHERE session_id = ?').bind(o.id).first();
    if (!sale) { console.error('LC34: paid session without a sale row ' + o.id); return; }
    const email = clean((o.customer_details && o.customer_details.email) || o.customer_email || sale.email, 130).toLowerCase();
    try { await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'paid', paid_at = ?, email = ?, subscription_id = ?, customer_id = ? WHERE session_id = ?").bind(now(), email, o.subscription || null, o.customer || null, o.id).run(); }
    catch (e) {   /* the hold had expired and somebody else took the slot: the buyer paid the tranche price, so the price is honoured and the slot is dropped */
      if (e && (e.code === '23505' || /duplicate key/i.test(String(e.message)))) await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'paid', slot = NULL, paid_at = ?, email = ?, subscription_id = ?, customer_id = ? WHERE session_id = ?").bind(now(), email, o.subscription || null, o.customer || null, o.id).run();
      else throw e;
    }
    await vipCredit(sale, email, o.id);
    await funnelPaid(sale.device);
    await afterPaid(o, email);
    const m = o.metadata || {};
    if (m.trial === '1') {
      await run1('INSERT INTO public.lc73_trials (session_id, email, subscription_id, customer_id, trial_end) VALUES (?, ?, ?, ?, ?) ON CONFLICT (session_id) DO NOTHING', o.id, email, o.subscription || null, o.customer || null, new Date(now() + trialLen(m) * 864e5).toISOString());
      await run1("INSERT INTO public.lc73_sub_events (kind, email, ref) VALUES ('trial_start', ?, ?) ON CONFLICT DO NOTHING", email, o.id);
      await note97(email, 'trial_start', o.id);   /* LC97: trial_used, start and end in the member state */
    }
    if (m.rescue === '1') {
      await run1('UPDATE public.lc73_trials SET rescue_used = true WHERE email = ?', email);
      await run1("INSERT INTO public.lc73_sub_events (kind, email, amount_cents, ref) VALUES ('rescue', ?, ?, ?) ON CONFLICT DO NOTHING", email, o.amount_total || 0, o.id);
      if (/^sub_[A-Za-z0-9]+$/.test(m.cancel_sub || '') && m.cancel_sub !== o.subscription) { try { await stripe('DELETE', 'subscriptions/' + m.cancel_sub); } catch (e) { console.error('LC73: could not cancel the monthly plan ' + m.cancel_sub); } }
    }
    if (m.offer === 'lc155') {   /* LC155: claimed, once per account; the books count what was really paid today, not the later monthly price */
      await run1('SELECT public._lc155_paid(?, ?)', email, o.id);
      if (m.trial === '1') await run1('UPDATE public.lc73_trials SET rescue_used = true WHERE session_id = ?', o.id);   /* the rescue offer takes EUR 39 (a normal month) off the year; this member paid less, so it does not apply */
      if (m.trial !== '1' && +o.amount_total > 0) await run1('UPDATE arena.lc34_pro_sales SET amount_cents = ? WHERE session_id = ?', Math.round(+o.amount_total), o.id);
    }
    if (m.sprint === '1') await run1('SELECT public._lc106_used(?, ?)', email, o.id);   /* LC106: the Sprint price is used, once */
    if (m.kids_disc === '1') await run1('SELECT public._kids_reward_used(?, ?)', email, o.id);   /* LC125: the milestone price, once */
    if (m.annual25 === '1') {   /* LC99: the yearly plan with the one-time month's credit is paid: the credit is used, once */
      try { await DB.prepare('SELECT public._lc99_note(?, ?, ?)').bind(email, 'annual25_paid', o.id).run(); }
      catch (e) { console.error('LC99: the credit was not marked used for ' + o.id + ': ' + String((e && e.message) || e).slice(0, 120)); }
    }
    if (sale.license_key) return;
    const vip = Number(sale.tier) === 3;   /* the sale row's tier, set by subscribe from the app's checkout(plan, 3); never from the browser at webhook time */
    const until = m.trial === '1' ? now() + (trialLen(m) + 1) * 864e5 + P34().graceMs : licenseUntil(sale), flags = { source: 'stripe', plan: sale.plan, vip, tranche: sale.tranche || 0, founding: sale.tranche === 1, early: sale.tranche === 1 || sale.tranche === 2, locked_cents: sale.amount_cents, session: o.id };
    const lic = await DB.prepare('SELECT license_key FROM public._lc_create_license(?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?)')
      .bind(email, 'stripe', (vip ? 'VIP ' : 'Pro ') + sale.plan, vip ? 3 : 2, false, new Date(until).toISOString(), P34().dailyTokens, flags, 3).first();   /* an object, not a string: the driver encodes jsonb itself. 9.85.1: VIP = tier 3 (was always 2 with flags.vip, so the app showed Pro) */
    if (!lic || !lic.license_key) throw new Error('licence not created');   /* throwing makes Stripe retry the webhook; nothing is lost */
    await DB.prepare('UPDATE arena.lc34_pro_sales SET license_key = ?, license_expires = ? WHERE session_id = ?').bind(lic.license_key, until, o.id).run();
    if (m.swap_sub && sale.plan === 'yearly') await swapSub(m.swap_sub, o.subscription, lic.license_key);   /* LC156: the monthly plan stops, its paid days move to the year */
    if (m.sprint_month === '1' && sale.plan === 'yearly' && o.subscription) await extendMonth(o.subscription, lic.license_key);   /* 9.75.0: the 13th month */
    if (m.trial !== '1' && +o.amount_total > 0 && o.subscription) await giveMonth(email, o.subscription, lic.license_key);   /* LC191 */
  }
  async function proEvent(ev, o) {
    const m = o.metadata || {};
    if ((ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') && m.lc === 'life') { if (o.mode === 'payment' && o.payment_status === 'paid') await lifetimePaid(o); return true; }
    if (ev.type === 'checkout.session.expired' && m.lc === 'life') { await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'expired' WHERE session_id = ? AND status = 'open'").bind(o.id).run(); return true; }
    if (ev.type === 'charge.refunded' && o.refunded === true && o.payment_intent) { const r = await q1('SELECT public._lc204_refund(?, false, ?) AS r', String(o.payment_intent), ''), x = obj(r && r.r); if (x && x.ok === true) return true; }
    if (ev.type === 'checkout.session.completed' && m.lc === 'tokens') { if (o.mode === 'payment' && o.payment_status === 'paid') await tokensPaid(o); return true; }
    if (ev.type === 'checkout.session.completed' && m.lc === 'downsell') { if (o.mode === 'payment' && o.payment_status === 'paid') await downsellPaid(o); return true; }
    if (ev.type === 'checkout.session.expired' && m.lc === 'downsell') { await run1("UPDATE public.lc97_downsell SET status = 'expired' WHERE session_id = ? AND status = 'open'", o.id); return true; }
    if (ev.type === 'checkout.session.completed' && m.lc === 'vault') { if (o.mode === 'payment' && o.payment_status === 'paid') await vaultPaid(o); return true; }
    if (ev.type === 'charge.refunded' && await vaultRefund(o)) return true;
    if (ev.type === 'charge.refunded' && o.refunded === true && o.payment_intent) { const g = await q1('SELECT public._lc171_refund(?) AS ok', String(o.payment_intent)); if (g && g.ok === true) return true; }   /* LC171: a gift; false = this payment was something else */
    if (ev.type === 'checkout.session.completed' && m.lc === 'kids') { if (o.mode === 'subscription' && o.payment_status === 'paid') await kidsPaid(o); return true; }
    if (ev.type === 'checkout.session.expired' && m.lc === 'kids') { await run1("UPDATE public.kids_subs SET status = 'expired' WHERE session_id = ? AND status = 'open'", o.id); return true; }
    if ((ev.type === 'invoice.paid' || ev.type === 'customer.subscription.deleted' || ev.type === 'charge.refunded') && await kidsEvent(ev, o)) return true;
    if ((ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') && m.lc === 'gift') { if (o.mode === 'payment' && o.payment_status === 'paid') await giftPaid(o); return true; }
    if (ev.type === 'checkout.session.completed' && m.lc === 'pro') { if (o.mode === 'subscription' && (o.payment_status === 'paid' || (m.trial === '1' && o.payment_status === 'no_payment_required'))) await proPaid(o); return true; }
    if (ev.type === 'customer.subscription.deleted' && o.id) { if (await q1('SELECT 1 AS ok FROM public.lc73_trials WHERE subscription_id = ? AND converted_at IS NULL', o.id)) await run1("UPDATE arena.lc34_pro_sales SET status = 'expired', slot = NULL WHERE subscription_id = ? AND status = 'paid'", o.id);   /* LC90: an unconverted trial frees its Founding place */
      /* LC97 (9.62.0): an unconverted trial's Pro ends when the trial ends (before, the licence ran one day plus the grace days longer),
         so the post-trial pop-up comes at the real end of the trial. Never earlier than now, never later than the licence already said. */
      const tr97 = await q1('SELECT email, trial_end FROM public.lc73_trials WHERE subscription_id = ? AND converted_at IS NULL', o.id);
      if (tr97 && tr97.trial_end) await run1("UPDATE public.licenses SET expires_at = LEAST(expires_at, GREATEST(now(), ?::timestamptz)) WHERE coalesce(revoked, false) = false AND upper(license_key) IN (SELECT upper(license_key) FROM arena.lc34_pro_sales WHERE subscription_id = ? AND license_key IS NOT NULL)", new Date(tr97.trial_end).toISOString(), o.id);
      await run1('UPDATE public.lc73_trials SET cancelled = true WHERE subscription_id = ? AND converted_at IS NULL', o.id); await run1("INSERT INTO public.lc73_sub_events (kind, ref) VALUES ('trial_cancel', ?) ON CONFLICT DO NOTHING", o.id);
      if (tr97) await note97(String(tr97.email || '').toLowerCase(), 'trial_cancel', o.id);
      return false; }
    if (ev.type === 'checkout.session.expired' && m.lc === 'pro') { if (m.offer === 'lc155') await run1('SELECT public._lc155_expired(?)', o.id); await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'expired' WHERE session_id = ? AND status = 'open'").bind(o.id).run(); return true; }
    if (ev.type === 'invoice.paid') {
      const subId = o.subscription || (o.parent && o.parent.subscription_details && o.parent.subscription_details.subscription) || '';
      const sale = subId && await DB.prepare("SELECT * FROM arena.lc34_pro_sales WHERE subscription_id = ? AND status = 'paid'").bind(subId).first();
      if (!sale) return false;
      let sprint13 = false, give = false;
      if (o.billing_reason === 'subscription_cycle') await vipCredit(sale, sale.email, o.id);   /* the first invoice is credited by the checkout event */
      if (+o.amount_paid > 0) {   /* LC73: the first paid invoice after a trial converts it and opens the rescue offer for 14 days; later ones are renewals */
        const tr = await q1('SELECT session_id FROM public.lc73_trials WHERE subscription_id = ? AND converted_at IS NULL', subId);
        if (tr && sale.plan === 'yearly') { const rw = await sprintReward(sale.email); if (rw && rw.kind === 'month') sprint13 = true; }   /* 9.75.0: a yearly trial that converts inside the Sprint reward window */
        if (tr) { await run1("UPDATE public.lc73_trials SET converted_at = now(), rescue_until = now() + interval '14 days' WHERE session_id = ?", tr.session_id); await run1("INSERT INTO public.lc73_sub_events (kind, email, amount_cents, ref) VALUES ('trial_convert', ?, ?, ?) ON CONFLICT DO NOTHING", sale.email || '', +o.amount_paid, o.id); await note97(String(sale.email || '').toLowerCase(), 'trial_convert', o.id); give = true; }
        else if (o.billing_reason === 'subscription_cycle') await run1("INSERT INTO public.lc73_sub_events (kind, email, amount_cents, ref) VALUES ('renewal', ?, ?, ?) ON CONFLICT DO NOTHING", sale.email || '', +o.amount_paid, o.id);
      }
      const end = o.lines && o.lines.data && o.lines.data[0] && o.lines.data[0].period && o.lines.data[0].period.end;
      const held = !(+o.amount_paid > 0) && await q1('SELECT 1 AS ok FROM public.lc191_pauses WHERE sub_id = ? AND ended_at IS NULL', subId);   /* LC191: the EUR 0 invoice that Stripe makes when a pause starts never opens Pro */
      if (sale.license_key && end && !held) {
        const until = licenseUntil(sale, end * 1000);
        await DB.prepare('UPDATE public.licenses SET expires_at = GREATEST(coalesce(expires_at, to_timestamp(0)), ?::timestamptz) WHERE upper(license_key) = upper(?) AND coalesce(revoked, false) = false').bind(new Date(until).toISOString(), sale.license_key).run();
        await DB.prepare('UPDATE arena.lc34_pro_sales SET license_expires = GREATEST(coalesce(license_expires, 0), ?) WHERE session_id = ?').bind(until, sale.session_id).run();
      }
      if (sprint13 && await extendMonth(subId, sale.license_key)) await run1('SELECT public._lc106_used(?, ?)', sale.email, o.id);
      if (give) await giveMonth(String(sale.email || '').toLowerCase(), subId, sale.license_key);
      return true;
    }
    if (ev.type === 'charge.refunded' && o.refunded === true && o.customer) {
      const sale = await DB.prepare("SELECT * FROM arena.lc34_pro_sales WHERE customer_id = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 1").bind(o.customer).first();
      if (!sale) return false;
      await DB.prepare("UPDATE arena.lc34_pro_sales SET status = 'refunded' WHERE session_id = ?").bind(sale.session_id).run();
      try { await DB.prepare('DELETE FROM public.lc36_token_credits WHERE session_id = ? AND claimed_at IS NULL').bind(sale.session_id).run(); } catch (e) { console.error('LC39: could not remove the unclaimed VIP credit: ' + (e && e.message)); }
      if (sale.license_key) {
        try { await DB.prepare("UPDATE public.licenses SET revoked = true, status = 'revoked' WHERE upper(license_key) = upper(?)").bind(sale.license_key).run(); }
        catch (e) { await DB.prepare('UPDATE public.licenses SET revoked = true WHERE upper(license_key) = upper(?)').bind(sale.license_key).run(); }
      }
      return true;
    }
    return false;
  }
  async function admin(body) {
    if (!eqSecret(body.secret, E.ADMIN_TOKEN)) return { status: 403, body: { ok: false, reason: 'forbidden' } };
    const c = await creatorOf(clean(body.creator, 30)); if (!c) return { status: 404, body: { ok: false, reason: 'not_found' } };
    if (body.op === 'create_account') {
      if (c.stripe_account) return { status: 200, body: { ok: true, account: c.stripe_account, existing: true } };
      const a = await stripe('POST', 'accounts', { type: 'express', country: E.STRIPE_COUNTRY, capabilities: { card_payments: { requested: true }, transfers: { requested: true } }, business_profile: { name: c.name }, metadata: { creator: c.code } });
      await DB.prepare('UPDATE arena.lc27_creators SET stripe_account = ? WHERE code = ?').bind(a.id, c.code).run();
      return { status: 200, body: { ok: true, account: a.id } };
    }
    if (!c.stripe_account) return { status: 409, body: { ok: false, reason: 'no_account' } };
    if (body.op === 'onboard_link') { const l = await stripe('POST', 'account_links', { account: c.stripe_account, type: 'account_onboarding', refresh_url: String(E.APP_URL) + '#admin-live', return_url: String(E.APP_URL) + '#admin-live' }); return { status: 200, body: { ok: true, url: l.url } }; }
    if (body.op === 'refresh') {
      const a = await stripe('GET', 'accounts/' + encodeURIComponent(c.stripe_account));
      await DB.prepare('UPDATE arena.lc27_creators SET charges_enabled = ?, payouts_enabled = ? WHERE code = ?').bind(a.charges_enabled ? 1 : 0, a.payouts_enabled ? 1 : 0, c.code).run();
      return { status: 200, body: { ok: true, charges_enabled: !!a.charges_enabled, payouts_enabled: !!a.payouts_enabled } };
    }
    return { status: 400, body: { ok: false, reason: 'bad_input' } };
  }
  async function ledger(eventId, kind, creator, gross, fee, ref) {
    await DB.prepare('INSERT OR IGNORE INTO arena.lc27_ledger (event_id, kind, creator, gross, fee, net, currency, ref, t) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(eventId, kind, creator, gross, fee, gross - fee, 'eur', ref || null, now()).run();
  }
  async function handle(ev) {
    const o = inEuro(ev.data && ev.data.object) || {};
    if (await proEvent(ev, o)) return;
    if (ev.type === 'checkout.session.completed' && o.mode === 'payment' && o.payment_status === 'paid' && o.metadata && o.metadata.creator)
      return ledger(ev.id, 'donation', o.metadata.creator, o.amount_total, split(o.amount_total, o.metadata.fee_pct).fee, o.id);
    if (ev.type === 'invoice.paid' && o.amount_paid > 0) {
      const m = (o.subscription_details && o.subscription_details.metadata) || (o.lines && o.lines.data && o.lines.data[0] && o.lines.data[0].metadata) || {};
      if (m.creator) return ledger(ev.id, 'subscription', m.creator, o.amount_paid, split(o.amount_paid, m.fee_pct).fee, o.id);
    }
    if (ev.type === 'charge.refunded' && o.amount_refunded > 0 && o.metadata && o.metadata.creator)
      return ledger(ev.id, 'refund', o.metadata.creator, -o.amount_refunded, -split(o.amount_refunded, o.metadata.fee_pct).fee, o.id);
    if (ev.type === 'account.updated' && o.id)
      await DB.prepare('UPDATE arena.lc27_creators SET charges_enabled = ?, payouts_enabled = ? WHERE stripe_account = ?').bind(o.charges_enabled ? 1 : 0, o.payouts_enabled ? 1 : 0, o.id).run();
  }
  /* 9.92.2 (7 Dec 2026): the owner's operations route. Stripe e-mailed that /webhook kept failing since 29 Nov; Stripe's API knows which
     events were not delivered. `ops` asks Stripe for them (failed) and runs them through the same handler as the webhook (replay): the
     events come straight from Stripe's API with the secret key, so they need no signature, and arena.lc27_events keeps each one once.
     Locked by a one-time token in public.lc_ops_tokens (service role only, set by SQL, expires): never in the browser, never public. */
  let whCache = null, whAt = 0;
  async function whsecs() {
    if (whCache && now() - whAt < 60e3) return whCache;
    try { const r = await DB.prepare('SELECT secret FROM public.lc_stripe_whsec WHERE active ORDER BY created_at DESC LIMIT 5').all(); whCache = (r.results || []).map((x) => x.secret); }
    catch (e) { whCache = []; }
    whAt = now(); return whCache;
  }
  const evLite = (e) => { const o = (e.data && e.data.object) || {}; return { id: e.id, type: e.type, created: new Date(e.created * 1000).toISOString(), obj: o.object || '', mode: o.mode || null, status: o.status || o.payment_status || null, amount: o.amount_total || o.amount_paid || o.amount || null, link: o.payment_link || null, meta: Object.keys(o.metadata || {}), lc: (o.metadata && o.metadata.lc) || null, api: e.api_version || null, pending: e.pending_webhooks }; };
  /* 9.129.0 (asked by Kyenzo on 24 Dec 2026: "mijn klant zegt dat hij betaald heeft, maar ik zie nog geen betaling"): what happened at Stripe itself.
     Every payment page of the last days (the app's own and the Payment Links) with how it ended: paid, free (the trial), refused by the bank and why,
     on its way (a slow method such as a bank transfer), still open, or left without paying. Read only; the owner's session, or the ops token. */
  const PAYWHY = { insufficient_funds: 'not enough money on the card', do_not_honor: 'their bank refused it without a reason', generic_decline: 'their bank refused it without a reason', card_declined: 'their bank refused the card', expired_card: 'the card has expired', incorrect_cvc: 'wrong security code', incorrect_number: 'wrong card number',
    authentication_required: 'the bank asked for a confirmation that did not come', payment_intent_authentication_failure: 'the confirmation in their bank app failed or was not given', transaction_not_allowed: 'this card may not pay online or abroad', currency_not_supported: 'the card cannot pay in this currency', fraudulent: 'blocked as a possible fraud', lost_card: 'their bank refused the card', stolen_card: 'their bank refused the card' };
  async function payTries(o) {
    const days = Math.max(1, Math.min(60, Math.round(+o.days) || 14)), since = Math.floor(now() / 1000) - days * 86400, rows = [], used = {};
    const why = (e) => (e ? PAYWHY[e.decline_code] || PAYWHY[e.code] || clean(e.message, 160) || 'refused' : '');
    const refused = (pi) => !!(pi && pi.last_payment_error && pi.status !== 'succeeded' && pi.status !== 'processing');
    let after = '';
    for (let i = 0; i < 5; i++) {
      const j = await stripe('GET', 'checkout/sessions?limit=100&created[gte]=' + since + '&expand[]=data.payment_intent' + (after ? '&starting_after=' + after : ''));
      for (const s of j.data || []) {
        const m = s.metadata || {}, c = s.customer_details || {}, pi = s.payment_intent && typeof s.payment_intent === 'object' ? s.payment_intent : null, mail = String(c.email || s.customer_email || '').toLowerCase();
        if (mail === 'selftest@example.com' || m.src === 'selftest') continue;
        if (pi) used[pi.id] = 1; const p = s.presentment_details || {}, e = inEuro(s);
        rows.push({ at: s.created * 1000, email: mail, country: (c.address && c.address.country) || '', link: s.payment_link || '', what: clean(m.item || m.product || m.tier || m.plan || m.lc || (s.mode === 'subscription' ? 'subscription' : 'payment'), 40), src: clean(m.source || m.src, 40),
          cents: e.amount_total || 0, shown: p.presentment_currency ? { cents: p.presentment_amount, cur: p.presentment_currency } : s.currency !== 'eur' ? { cents: s.amount_total, cur: s.currency } : null,
          state: s.payment_status === 'paid' ? 'paid' : s.payment_status === 'no_payment_required' && s.status === 'complete' ? 'free' : s.status === 'complete' ? 'on_its_way' : refused(pi) ? 'refused' : s.status === 'open' ? 'open' : 'left', why: refused(pi) ? why(pi.last_payment_error) : '' });
      }
      if (!j.has_more || !(j.data || []).length) break; after = j.data[j.data.length - 1].id;
    }
    /* tries on a card that belong to no page above (a subscription, a renewal) */
    const q = await stripe('GET', 'payment_intents?limit=100&created[gte]=' + since + '&expand[]=data.latest_charge');
    for (const pi of q.data || []) {
      if (used[pi.id] || !(refused(pi) || pi.status === 'succeeded' || pi.status === 'processing')) continue;
      const ch = pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null, b = (ch && ch.billing_details) || {};
      rows.push({ at: pi.created * 1000, email: String(pi.receipt_email || b.email || '').toLowerCase(), country: (b.address && b.address.country) || '', link: '', what: clean(pi.description, 60) || 'payment', src: '', cents: pi.currency === 'eur' ? pi.amount : 0, shown: pi.currency === 'eur' ? null : { cents: pi.amount, cur: pi.currency },
        state: pi.status === 'succeeded' ? 'paid' : pi.status === 'processing' ? 'on_its_way' : 'refused', why: refused(pi) ? why(pi.last_payment_error) : '' });
    }
    rows.sort((a, b) => b.at - a.at);
    return { days, rows: rows.slice(0, 200), count: rows.reduce((n, r) => { n[r.state] = (n[r.state] || 0) + 1; return n; }, {}) };
  }
  async function ops(body) {
    const tok = clean(body.token, 120);
    if (!/^[A-Za-z0-9_-]{24,120}$/.test(tok)) return { status: 403, body: { ok: false, reason: 'forbidden' } };
    const ok = await q1('SELECT 1 AS ok FROM public.lc_ops_tokens WHERE token = ? AND expires_at > now()', tok);
    if (!ok) return { status: 403, body: { ok: false, reason: 'forbidden' } };
    /* 9.124.1: does Stripe accept the New Year checkouts? Makes the real sessions (free days first, pay today, the founding year) for a made-up
       address, reads their amounts back and expires each one at once: nobody can pay them; checkout.session.expired cleans up the rows */
    if (body.op === 'selftest') {
      const em = 'selftest@example.com', st = await pricingState(2), yr = st.yearly[(st.tranche || 4) - 1], cons = { consent: true, consent_text: 'Self-test of the checkout, never shown to anybody and never paid.' }, out = [];
      const row = await q1('SELECT public._lc155_offer(?) AS o', em); let o = row && row.o; if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { o = null; } }
      const td = await trialDays(), runs = [['trial', () => newyearFor(em, Object.assign({ first_cents: o && o.first_cents, std_cents: o && o.std_cents, trial_days: td }, cons), 'ops', { trial: true })],
        ['today', () => newyearFor(em, Object.assign({ first_cents: o && o.first_cents, std_cents: o && o.std_cents, trial_days: 0 }, cons), 'ops', { trial: false })],
        ['year', () => subscribe({ plan: 'yearly', tier: 2, email: em }, 'ops', { email: em, test: true, consent: consentOf(cons, 'yearly'), meta: { src: 'selftest' } })],
        ['lifetime', async () => { const r1 = await q1('SELECT public._lc204_offer(?) AS o', em), lo = obj(r1 && r1.o) || {}; return lifetimeBuy(Object.assign({ cents: lo.cents }, cons), 'ops', em); }],
        ['gift-month', () => gift({ plan: 'month', email: em }, 'ops-gift')], ['gift-year', () => gift({ plan: 'year', email: em }, 'ops-gift')], ['gift-life', () => gift({ plan: 'life', email: em }, 'ops-gift')]];
      for (const [name, f] of runs) {
        const x = { name };
        try {
          const r = await f(); x.ok = r.status === 200; x.reason = r.body.reason; if (/life/.test(name) && (x.reason === 'off' || x.reason === 'sold_out')) { x.ok = x.closed = true; }   /* lifetime access is not for sale: nothing to test */
          if (r.body.session) {
            const s = await stripe('GET', 'checkout/sessions/' + r.body.session); Object.assign(x, { live: s.livemode, today: s.amount_total, discount: s.total_details && s.total_details.amount_discount, seller: s.managed_payments && s.managed_payments.enabled ? 'stripe' : 'you', page: /^https:\/\/checkout\.stripe\.com\//.test(r.body.url || '') });
            const e = await stripe('POST', 'checkout/sessions/' + r.body.session + '/expire', {}); x.closed = e.status === 'expired';
          }
        } catch (e) { x.ok = false; x.error = String((e && e.message) || e).slice(0, 300); }
        await run1('DELETE FROM public.lc155_claims WHERE email = ? AND status = \'open\'', em); if (/^gift/.test(name)) await run1("DELETE FROM public.lc171_gifts WHERE from_email = ? AND status = 'new'", em);
        out.push(x);
      }
      return { status: 200, body: { ok: out.every((x) => x.ok && x.closed), yearly_cents: yr, runs: out } };
    }
    if (body.op === 'payments') return { status: 200, body: Object.assign({ ok: true }, await payTries(body)) };
    const since = Math.floor(Date.parse(String(body.since || '')) / 1000) || Math.floor(now() / 1000) - 30 * 86400;
    const failed = [];
    let after = '';
    for (let i = 0; i < 10; i++) {
      const j = await stripe('GET', 'events?delivery_success=false&limit=100&created[gte]=' + since + (after ? '&starting_after=' + after : ''));
      (j.data || []).forEach((e) => failed.push(e));
      if (!j.has_more || !(j.data || []).length) break;
      after = j.data[j.data.length - 1].id;
    }
    if (body.op === 'failed') {
      const eps = await stripe('GET', 'webhook_endpoints?limit=20');
      const ws = String(E.STRIPE_WEBHOOK_SECRET || ''), wl = String(E.STRIPE_LINKS_WEBHOOK_SECRET || '');
      const secret = { set: !!ws, whsec: /^whsec_/.test(ws), length: ws.length, same_as_links: !!ws && ws === wl, links_set: !!wl, trimmed_differs: ws !== ws.trim() };   /* facts about the secret, never the secret */
      return { status: 200, body: { ok: true, secret, endpoints: (eps.data || []).map((w) => ({ id: w.id, url: w.url, status: w.status, api: w.api_version, events: w.enabled_events })), failed: failed.map(evLite) } };
    }
    /* a new webhook endpoint for this function, signed with a secret Stripe gives only at creation (kept server-side); the old endpoint
       whose secret does not match is DISABLED (not deleted: it can be switched back on in the Stripe dashboard) */
    if (body.op === 'endpoint') {
      const old = clean(body.disable, 60);
      const url = String(E.SUPABASE_URL || '').replace(/\/+$/, '') + '/functions/v1/stripe/webhook';
      if (!/^https:\/\//.test(url)) return { status: 500, body: { ok: false, reason: 'no_supabase_url' } };
      const evs = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.expired', 'invoice.paid', 'customer.subscription.deleted', 'charge.refunded'];
      const form = { url, description: 'Lanckriet Chess app (stripe function), 9.92.2', api_version: clean(body.api, 40) || '2026-09-30.endive' };
      evs.forEach((x, i) => { form['enabled_events[' + i + ']'] = x; });
      const ep = await stripe('POST', 'webhook_endpoints', form);
      if (!ep || !ep.secret) return { status: 502, body: { ok: false, reason: 'no_secret' } };
      await DB.prepare('INSERT INTO public.lc_stripe_whsec (endpoint_id, secret, active) VALUES (?, ?, true) ON CONFLICT (endpoint_id) DO UPDATE SET secret = excluded.secret, active = true').bind(ep.id, ep.secret).run();
      whCache = null;
      let disabled = null;
      if (/^we_[A-Za-z0-9]+$/.test(old)) { const d = await stripe('POST', 'webhook_endpoints/' + old, { disabled: 'true' }); disabled = d && d.id ? { id: d.id, status: d.status } : null; }
      return { status: 200, body: { ok: true, created: { id: ep.id, url: ep.url, status: ep.status, events: ep.enabled_events }, disabled } };
    }
    /* a delivery test: a checkout session nobody can pay (expired at once) makes Stripe send checkout.session.expired to the endpoints;
       the event id lands in arena.lc27_events when the signature matched */
    if (body.op === 'ping') {
      const cs = await stripe('POST', 'checkout/sessions', { mode: 'payment', success_url: String(E.APP_URL), cancel_url: String(E.APP_URL), 'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': 100, 'line_items[0][price_data][product_data][name]': 'Webhook test (never charged)', 'metadata[lc]': 'ping' });
      const ex = await stripe('POST', 'checkout/sessions/' + cs.id + '/expire', {});
      return { status: 200, body: { ok: true, session: cs.id, status: ex && ex.status } };
    }
    if (body.op === 'replay') {
      const only = Array.isArray(body.ids) ? body.ids.map((x) => clean(x, 80)) : null;
      const out = [];
      for (const e of failed.slice().reverse()) {   /* oldest first, like Stripe sent them */
        if (only && only.indexOf(e.id) < 0) continue;
        const first = await DB.prepare('INSERT OR IGNORE INTO arena.lc27_events (id, t) VALUES (?, ?)').bind(e.id, now()).run();
        if (!first.meta.changes) { out.push({ id: e.id, type: e.type, result: 'already' }); continue; }
        try { await handle(e); out.push({ id: e.id, type: e.type, result: 'done' }); }
        catch (err) { await DB.prepare('DELETE FROM arena.lc27_events WHERE id = ?').bind(e.id).run(); out.push({ id: e.id, type: e.type, result: 'error', error: String((err && err.message) || err).slice(0, 300) }); }
      }
      return { status: 200, body: { ok: true, replayed: out } };
    }
    return { status: 400, body: { ok: false, reason: 'bad_input' } };
  }
  async function webhook(raw, sig) {
    /* 9.92.2: the secret in STRIPE_WEBHOOK_SECRET, or the signing secret of an endpoint this function created itself (ops `endpoint`),
       kept in public.lc_stripe_whsec (service role only). Before, the env secret did not match the endpoint, so every event failed. */
    const secs = [E.STRIPE_WEBHOOK_SECRET].concat(await whsecs()).filter(Boolean);
    if (!secs.some((x) => verifySignature(raw, sig, x))) { console.error('stripe webhook: bad signature (' + secs.length + ' secret(s) tried)'); return { status: 400, body: { ok: false, reason: 'bad_signature' } }; }
    let ev; try { ev = JSON.parse(raw); } catch (e) { return { status: 400, body: { ok: false, reason: 'bad_json' } }; }
    if (!ev || typeof ev.id !== 'string') return { status: 400, body: { ok: false, reason: 'bad_json' } };
    const first = await DB.prepare('INSERT OR IGNORE INTO arena.lc27_events (id, t) VALUES (?, ?)').bind(ev.id, now()).run();
    if (!first.meta.changes) return { status: 200, body: { ok: true, duplicate: true } };
    try { await handle(ev); } catch (e) { await DB.prepare('DELETE FROM arena.lc27_events WHERE id = ?').bind(ev.id).run(); throw e; }   // Stripe retries what we could not store
    return { status: 200, body: { ok: true } };
  }
  return async function (req) {
    const h = cors(req), path = new URL(req.url).pathname.replace(/\/+$/, '').split('/').pop();
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405, h);
    try {
      const raw = await req.text();
      /* 9.58.0: Stripe's own events (an invoice with lines, discounts and tax) can be far bigger than 20 KB; a 413 there made Stripe retry
         for three days and then give up, so a buyer paid without a licence. The webhook gets 512 KB, the browser routes keep 20 KB. */
      if (raw.length > (path === 'webhook' ? WEBHOOK_MAX : 20000)) return json({ ok: false, reason: 'too_large' }, 413, h);
      let r;
      if (path === 'webhook') r = await webhook(raw, req.headers.get('stripe-signature'));
      else { let body; try { body = JSON.parse(raw || '{}'); } catch (e) { return json({ ok: false, reason: 'bad_json' }, 400, h); }
        if (path === 'checkout') r = await checkout(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'subscribe') r = await subscribe(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'tokens') r = await tokensBuy(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'gift_check') r = await giftCheck(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'gift') r = await gift(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'gift_quote') r = readLimited((req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim()) ? { status: 429, body: { ok: false, reason: 'slow_down' } } : { status: 200, body: Object.assign({ ok: true }, await giftRate(body), await (async () => ({ month_cents: (await giftMonth()).amount, month_std_cents: (await pricingState(2)).monthly }))(), await (async () => { const l = await giftLife(); return { life_cents: l ? l.amount : 0, life_next: l ? l.next : 0, life_left: l ? l.left : null }; })()) };
        else if (path === 'trial') r = await trial(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'rescue') r = await rescue(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'annual25') r = await annual25(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'withdraw') r = await withdraw(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'kids') r = await kidsBuy(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'vault') r = await vaultBuy(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'mysub') r = await mysub(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'owner-time') r = await ownerTime(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'fx') r = { status: 200, body: { ok: !!(await fxRefresh()) } };   /* the daily job (cron lc173-fx) */
        else if (path === 'newyear-year') r = await newyearYear(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'lifetime') r = await lifetimeBuy(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'newyear') r = await newyear(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'sprint') r = await sprintBuy(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'downsell') r = await downsell(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'pricing') r = readLimited((req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim()) ? { status: 429, body: { ok: false, reason: 'slow_down' } } : { status: 200, body: Object.assign(await pricingState(2), { vip: await pricingState(3), fx: await fxRates(), downsell: { cents: DL().cents, anchor_cents: DL().anchor, days: DL().days }, packs: Object.keys(PACKS).map((k) => ({ id: k, cents: PACKS[k].cents, tokens: PACKS[k].tokens })), portal: /^https:\/\/[^\s]{4,300}$/.test(String(E.BILLING_PORTAL_URL || '')) ? String(E.BILLING_PORTAL_URL) : '' }) };
        else if (path === 'claim') r = await claim(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'entitlement') r = await entitlement(body, (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim());
        else if (path === 'admin') r = await admin(body);
        else if (path === 'owner-pay') { const me = await userEmail(body.token), adm = me && !limited((req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim()) && await q1('SELECT 1 AS ok FROM public.admin_users a JOIN auth.users u ON u.id = a.user_id WHERE lower(u.email) = ?', me); r = adm ? { status: 200, body: Object.assign({ ok: true }, await payTries(body)) } : { status: 403, body: { ok: false, reason: 'not_owner' } }; }
        else if (path === 'ops') r = await ops(body); else return json({ ok: false, reason: 'unknown_route' }, 404, h); }
      return json(r.body, r.status, h);
    } catch (e) { if (!e.status) console.error('stripe function: ' + (e && e.stack || e)); return json({ ok: false, reason: e.message === 'not_configured' ? 'not_configured' : 'server' }, e.status || 500, h); }
  };
}
