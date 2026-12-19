/* 9.116.0: the pure parts of LC151 (business partners): the deal in one sentence, the three links, the money words, the arrival code
   (the first source the device saw wins over a later ?partner=), the link code cleaning, and LC150's in-Studio drawing helpers.
   node tests/lc151_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 400) : "")); } };
const ROOT = path.join(__dirname, "..");
const store = {};
const ls = { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } };
const doc = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, body: { appendChild() {} } };
const ctx = { console, window: {}, document: doc, location: { hash: "", search: "" }, localStorage: ls, setTimeout, clearTimeout, setInterval, Date, Math, JSON, Promise, URLSearchParams };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc151.js"), "utf8") + "\n;this.LC151=LC151;", ctx);
const T = ctx.LC151._t;

t("eur", T.eur(19950) === "€199.50" && T.eur(0) === "€0.00" && T.eur(-500) === "−€5.00", [T.eur(19950), T.eur(-500)]);
const r1 = T.ruleText({ name: "Coach Pete", share_pct: 50, products: ["pro", "vip"], months: null });
t("the deal: share, products, every future payment", /^Coach Pete gets 50 % of every payment/.test(r1) && r1.indexOf("(Pro, VIP)") > 0 && r1.indexOf("Every future payment counts too") > 0, r1);
const r2 = T.ruleText({ name: "Max", share_pct: 40, products: [], months: 12, fee_pct: 3, fee_cents: 25 });
t("the deal: a fee first and a time limit", r2.indexOf("after a fee of 3 % + €0.25") > 0 && r2.indexOf("for the first 12 months after a student joined") > 0, r2);
t("the deal: one month, singular", T.ruleText({ name: "A", share_pct: 50, months: 1 }).indexOf("first 1 month after") > 0);
t("the deal: a name is escaped", T.ruleText({ name: "<b>x</b>", share_pct: 50 }).indexOf("<b>") < 0);
const L = T.links("pete");
t("links: bio, ManyChat (fills the username), app", L.bio === "https://lanckrietchesstrainerhub.vercel.app/l/pete" && L.manychat === "https://lanckrietchesstrainerhub.vercel.app/l/pete/c/{{username}}" && L.app === "https://lanckrietchesstrainerhub.vercel.app/app.html?src=pete", L);
t("cleanCode", T.cleanCode("Max Chess!") === "maxchess" && T.cleanCode("Pete-YT2") === "pete-yt2" && T.cleanCode("a".repeat(40)).length === 24);
t("arrival: nothing", T.arrival("") === null);
t("arrival: ?partner= on a first visit", JSON.stringify(T.arrival("?partner=Pete")) === '{"code":"pete","first":true}');
store["lc94-src"] = JSON.stringify("max");
t("arrival: the first source this device ever saw wins over a later ?partner=", T.arrival("?partner=pete").code === "max");

/* LC150's in-Studio drawing: stack() fits the blocks and gives the board what is left */
const store2 = {};
const ctx2 = { console, window: {}, document: doc, location: { hash: "" }, localStorage: { getItem: (k) => (k in store2 ? store2[k] : null), setItem(k, v) { store2[k] = String(v); }, removeItem() {} },
  setTimeout, clearTimeout, setInterval, Date, Math, JSON, Promise, requestAnimationFrame: (f) => f(), cancelAnimationFrame() {}, deviceId: () => "d", App: { access: { tier: "free" }, profile: {} },
  LC126: { _t: { boardSvg: () => "<svg></svg>" } } };
ctx2.window = ctx2;
vm.createContext(ctx2);
try { ctx2.Chess = require("./node_modules/chess.js").Chess; } catch (e) {}
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc150.js"), "utf8") + "\n;this.LC150=LC150;", ctx2);
const T2 = ctx2.LC150._t;
const calls = [];
const fake = new Proxy({ canvas: { width: 1080, height: 1920 }, measureText: (s) => ({ width: String(s).length * 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get(o, k) { if (k in o) return o[k]; return (...a) => { calls.push(k); }; }, set(o, k, v) { o[k] = v; return true; } });
t("LC150 exports the drawing helpers", typeof T2.canvasBlocks === "function" && typeof T2.stack === "function" && typeof ctx2.LC150.drawIn === "function" && typeof ctx2.LC150.putOn === "function");
let ok = true; try { ctx2.LC150.drawIn(fake, 0, 0, 1080, 1080); } catch (e) { ok = false; console.log(e); }
t("drawIn draws without data (an empty Studio) and never throws", ok && calls.length > 3, calls.length);
t("not on air until something is put on", ctx2.LC150.onAir() === false);
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
