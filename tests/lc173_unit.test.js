/* 9.129.0: the pure parts of LC173 (one offer: the first month): who sees which offer, which buttons may go to Stripe as they are, the price in the visitor's
   own money (the same table and rule as assets/money.js on the landing, gift and Kids pages), the words of the sheet.
   node tests/lc173_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path"), ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 400) : "")); } };
const store = {}, doc = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({}), head: { appendChild() {} }, readyState: "loading" };
const ctx = { console, document: doc, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, setTimeout, clearTimeout, Date, Math, JSON, Intl, location: { hash: "" }, navigator: {} };
ctx.window = ctx; vm.createContext(ctx);
let OFF = null; ctx.LC155 = { state: () => ({ offer: OFF }), load: async () => null, payHTML: () => '<div class="lc155-pay"><input type="checkbox" data-lc155-ok></div>', _t: { plan: (o) => ({ days: o.trial_ok ? 7 : 0, first: o.first_cents, std: o.std_cents, cut: o.first_cents < o.std_cents, ny: !!o.newyear }) } };
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc173.js"), "utf8") + "\n" + fs.readFileSync(path.join(ROOT, "assets/money.js"), "utf8") + "\n;this.LC173=LC173;", ctx);
const L = ctx.LC173, T = L._t, M = ctx.LCMoney, FX = { GBP: 0.8631, USD: 1.1742, JPY: 182.1, INR: 105.3 };

/* 1. who sees what */
t("somebody new, signed in or not: the first month", T.kindOf({ why: "ok" }) === "first" && T.kindOf({ why: "sign_in" }) === "first");
t("had it before: the normal month and the year", T.kindOf({ why: "used" }) === "back");
t("a member sees no offer", T.kindOf({ why: "already_member" }) === "member" && T.kindOf({ why: "ok" }, true) === "member");
t("switched off, or no answer yet", T.kindOf({ why: "off" }) === "off" && T.kindOf(null) === "wait");

/* 2. the net: which checkout may go to Stripe as it is (tier, options, kind) */
t("a yearly or monthly Pro button of somebody new opens the first month", !T.passes(2, null, "first") && !T.passes(2, { confirmed: true }, "first"));
t("the year after the month, or a button of the offer itself, passes", T.passes(2, { year: true }, "first") && T.passes(2, { go: true }, "first") && T.passes(2, null, "back"));
t("VIP is untouched; an offer that is off keeps the old way", T.passes(3, null, "first") && T.passes(2, null, "off"));

/* 3. the visitor's own money */
t("Britain, America, Australia, India, Japan", T.currencyOf("Europe/London") === "GBP" && T.currencyOf("America/New_York") === "USD" && T.currencyOf("America/Indiana/Knox") === "USD" && T.currencyOf("Australia/Perth") === "AUD" && T.currencyOf("Asia/Kolkata") === "INR" && T.currencyOf("Asia/Tokyo") === "JPY");
t("the euro countries and a country without a daily rate: nothing", ["Europe/Brussels", "Europe/Amsterdam", "Europe/Zagreb", "Europe/Sofia", "Africa/Lagos", "", "UTC"].every((z) => T.currencyOf(z) === ""));
t("rounded up to ten pence, with 3 percent for the exchange", T.convert(999, "GBP", FX, "en-GB") === "£8.90" && T.convert(3900, "GBP", FX, "en-GB") === "£34.70", [T.convert(999, "GBP", FX, "en-GB"), T.convert(3900, "GBP", FX, "en-GB")]);
t("no pence where people use none", T.convert(999, "JPY", FX, "en-GB") === "JP¥1,874" && /^₹1,08\d$|^₹1,084$/.test(T.convert(999, "INR", FX, "en-IN")), [T.convert(999, "JPY", FX, "en-GB"), T.convert(999, "INR", FX, "en-IN")]);
t("no rate = no other price, never a wrong one", T.convert(999, "GBP", null) === "" && T.convert(999, "SEK", FX) === "" && T.convert(0, "GBP", FX) === "" && L.local(999) === "");
const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : ["Europe/London"];
t("the pages outside the app use the same table and rule (assets/money.js, " + zones.length + " zones)", zones.every((z) => T.currencyOf(z) === M.currencyOf(z)) && ["GBP", "USD", "JPY", "INR"].every((c) => [999, 1999, 3900, 19950].every((n) => T.convert(n, c, FX, "en-GB") === M.convert(n, c, FX, "en-GB"))));

/* 4. the words */
const o = { why: "ok", newyear: true, first_cents: 999, std_cents: 3900, ends_at: "2027-01-11T00:00:00+01:00", trial_ok: true }; OFF = o;
t("the line for a chat: the month and what comes after it", L.line() === "Your first month of Pro: €9.99, then €39 a month. Cancel any time.", L.line());
t("the button", L.cta() === "Start with 7 free days"); OFF = Object.assign({}, o, { trial_ok: false }); t("the button without free days", L.cta() === "Start my first month · €9.99", L.cta());
t("a smaller button says what is true: the price without free days, free only with them", L.small() === "Start for €9.99" && (OFF = o, L.small() === "Try Pro free") && (OFF = { why: "used" }, L.small() === "Start Pro") && (OFF = null, L.small() === "Try Pro free") && /^<span data-lc173-small>Try Pro free<\/span>$/.test(L.smallHTML()), L.small());
OFF = { why: "used" }; t("had it before: a plain Pro button and price", L.cta() === "Start Pro" && L.line() === "Pro: €39 a month. Cancel any time."); OFF = null; t("no answer from the server: no made-up first price", !/9\.99|19\.99/.test(L.line()));
const P = ctx.LC155._t.plan(o), cat = { pain: "Good positions slip away in the endgame", promise: "The Endgame Lab", ttt: "theory" };
const f = T.sheetHTML({ kind: "first", o: o, p: P, cat: cat, elo: 120, pay: ctx.LC155.payHTML(), month: 3900, year: 19950 });
t("the sheet: the leak, its cost, the price of the month with the normal one struck, what it renews to", /Good positions slip away/.test(f) && /≈ 120 Elo/.test(f) && /<b>€9\.99<\/b> <s>€39<\/s>/.test(f) && /7 free days first/.test(f) && /then your first month for €9\.99\. After that €39 a month, until you cancel/.test(f) && /\+650 Elo in 2 months/.test(f) && /fewer big mistakes/.test(f) && /until 10 January/.test(f));
t("the sheet never sells the year or VIP to somebody new", !/199|a whole year|yearly|VIP/i.test(f));
t("the payment box is in it, and nothing is ticked", /data-lc155-ok/.test(f) && !/checked/.test(f) && /data-lc173-jump/.test(f));
t("no promise and no 'lifetime'", !/lifetime|for life|forever|guarantee|fix it in one month/i.test(f));
const lock = T.sheetHTML({ kind: "first", o: o, p: P, label: "Level 4", pay: "x", month: 3900 }); t("behind a lock it says what is locked", /Level 4 is part of Pro\./.test(lock));
const back = T.sheetHTML({ kind: "back", cat: null, month: 3900, year: 19950 }); t("had the month: the normal month first, the year as the second button", back.indexOf('data-lc173-buy="monthly"') > 0 && back.indexOf('data-lc173-buy="monthly"') < back.indexOf('data-lc173-buy="yearly"') && /Or a whole year for €199\.50/.test(back));
const off = T.sheetHTML({ kind: "off", cat: null, month: 3900, year: 19950 }); t("offer switched off: the normal month, no year", /data-lc173-buy="monthly"/.test(off) && !/yearly/.test(off));
t("three true quotes, none with a name that was not agreed", T.PROOF.length === 3 && T.PROOF.filter((x) => /TikTok/.test(x.by)).length === 2 && !/johnny|@/i.test(JSON.stringify(T.PROOF)));
t("the short road is the default", L.short() === true); ctx.LC140 = { cfg: () => ({ road: "tour" }) }; vm.runInContext("var LC140 = this.LC140", ctx); t("the owner can put the tour first again", L.short() === false);
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
