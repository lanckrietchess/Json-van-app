// LC113 (9.85.0): the stripe-links webhook for the DM links. Run: node tests/links_dm.test.mjs from the repo root.
// Signed events through handle(): a DM Pro checkout (source dm, tier pro), the DM e-book (library item), a renewal in the new API shape
// (invoice.parent.subscription_details), a cancelled / ended subscription, an active update (ignored), a full and a partial refund.
import { handle, hmac, sourceOf, subOfInvoice, tierOf, productFor, deviceOf } from "../links.js";
let pass = 0, fail = 0; const ok = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const SECRET = "whsec_test";
let calls = [];
const sql = (strings, ...vals) => { const q = strings.join("?"); calls.push({ q, vals });
  if (/insert into public\.lc45_payment_events/.test(q)) return Promise.resolve([{ session_id: vals[0] }]);
  if (/lc45_grant_membership/.test(q)) return Promise.resolve([{ r: { ok: true } }]);
  if (/lc70_grant_paid/.test(q)) return Promise.resolve([{ r: { ok: true } }]);
  if (/select email,product,source from public\.lc45_payment_events/.test(q)) return Promise.resolve([{ email: "a@b.be", product: "pro_yearly", source: "dm" }]);
  if (/lc113_end_membership/.test(q)) return Promise.resolve([{ r: { ok: true, licences: 1 } }]);
  if (/lc113_refund_payment/.test(q)) return Promise.resolve([{ r: { ok: true, grants_removed: 1 } }]);
  return Promise.resolve([]); };
async function send(ev) {
  const raw = JSON.stringify(ev), t = Math.floor(Date.now() / 1000), sig = await hmac(SECRET, t + "." + raw);
  const req = new Request("https://x/stripe-links", { method: "POST", body: raw, headers: { "stripe-signature": "t=" + t + ",v1=" + sig } });
  const res = await handle(req, { sql, env: { STRIPE_LINKS_WEBHOOK_SECRET: SECRET } });
  return res.json();
}
ok("source: dm from the link", sourceOf({ metadata: { source: "dm" } }) === "dm");
ok("source: app with client_reference_id", sourceOf({ client_reference_id: "dev1" }) === "app");
ok("source: link otherwise", sourceOf({}) === "link");
ok("9.105.0: the device of client_reference_id", deviceOf({ client_reference_id: "d-abc123def456gh" }) === "d-abc123def456gh" && deviceOf({ client_reference_id: "bad id!" }) === null && deviceOf({}) === null);
ok("sub of an old invoice", subOfInvoice({ subscription: "sub_1" }) === "sub_1");
ok("sub of a new invoice", subOfInvoice({ parent: { subscription_details: { subscription: "sub_2" } } }) === "sub_2");
ok("tier of the e-book", tierOf(productFor({ metadata: { lc_item: "blueprint-2000" } }, {})) === "ebook");
ok("tier of VIP", tierOf(productFor({ metadata: { lc_plan: "vip_yearly" } }, {})) === "vip");

let r = await send({ id: "evt_1", type: "checkout.session.completed", data: { object: { id: "cs_pro", payment_link: "plink_pro", mode: "subscription", payment_status: "paid",
  amount_subtotal: 19950, subscription: "sub_9", customer: "cus_9", customer_details: { email: "New@Buyer.be" }, metadata: { source: "dm", tier: "pro", lc_plan: "pro_yearly" } } } });
const ins = calls.find(c => /insert into public\.lc45_payment_events/.test(c.q));
ok("DM Pro: granted", r.ok === true && calls.some(c => /lc45_grant_membership/.test(c.q) && c.vals[0] === "new@buyer.be" && c.vals[1] === 2 && c.vals[2] === "yearly"));
ok("DM Pro: logged as dm / pro with the link", ins && ins.vals.includes("dm") && ins.vals.includes("pro") && ins.vals.includes("plink_pro"));
calls = [];
r = await send({ id: "evt_2", type: "checkout.session.completed", data: { object: { id: "cs_book", payment_link: "plink_book", mode: "payment", payment_status: "paid",
  amount_subtotal: 999, payment_intent: "pi_book", customer_details: { email: "reader@x.be" }, metadata: { source: "dm", tier: "ebook", lc_item: "blueprint-2000" }, client_reference_id: "d-readerdevice123" } } });
const ins2 = calls.find(c => /insert into public\.lc45_payment_events/.test(c.q));
ok("DM e-book: book granted", r.ok === true && calls.some(c => /lc70_grant_paid/.test(c.q) && c.vals[1] === "blueprint-2000"));
ok("DM e-book: payment intent kept for refunds", ins2 && ins2.vals.includes("pi_book") && ins2.vals.includes("ebook"));
ok("9.105.0: the purchase keeps the device it was made on", ins2 && ins2.vals.includes("d-readerdevice123"));
ok("DM e-book: no token credit", !calls.some(c => /lc36_token_credits/.test(c.q)));
calls = [];
r = await send({ id: "evt_3", type: "invoice.paid", data: { object: { id: "in_1", billing_reason: "subscription_cycle", amount_paid: 19950, customer: "cus_9",
  parent: { subscription_details: { subscription: "sub_9" } } } } });
ok("renewal in the new API shape", r.ok === true && calls.some(c => /lc45_grant_membership/.test(c.q) && c.vals[4] === "sub_9"));
calls = [];
r = await send({ id: "evt_4", type: "customer.subscription.deleted", data: { object: { id: "sub_9", status: "canceled" } } });
ok("deleted ends the licence", r.ok === true && calls.some(c => /lc113_end_membership/.test(c.q) && c.vals[0] === "sub_9" && c.vals[1] === "deleted"));
calls = [];
r = await send({ id: "evt_5", type: "customer.subscription.updated", data: { object: { id: "sub_9", status: "active", cancel_at_period_end: true } } });
ok("an active update is ignored (the paid period stays)", r.ignored === "still_running" && !calls.some(c => /lc113_end_membership/.test(c.q)));
r = await send({ id: "evt_6", type: "customer.subscription.updated", data: { object: { id: "sub_9", status: "unpaid" } } });
ok("unpaid ends it", calls.some(c => /lc113_end_membership/.test(c.q) && c.vals[1] === "unpaid"));
calls = [];
r = await send({ id: "evt_7", type: "charge.refunded", data: { object: { id: "ch_1", payment_intent: "pi_book", amount: 999, amount_refunded: 999 } } });
ok("full refund takes the book back", r.ok === true && calls.some(c => /lc113_refund_payment/.test(c.q) && c.vals[0] === "pi_book"));
calls = [];
r = await send({ id: "evt_8", type: "charge.refunded", data: { object: { id: "ch_2", payment_intent: "pi_x", amount: 19950, amount_refunded: 5000 } } });
ok("partial refund is left to the owner", r.ignored === "partial_or_unknown" && !calls.length);
r = await send({ id: "evt_9", type: "customer.subscription.created", data: { object: { id: "sub_10" } } });
ok("created is only acknowledged", r.ok === true && r.ignored === "customer.subscription.created");
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
