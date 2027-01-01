/* LC209 (9.143.0): who downloads the tools of Kyenzo and his partners, and when. node tests/lc209_unit.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "lc209.js"), "utf8");
let ok = 0, bad = 0; const t = (n, c) => { c ? ok++ : bad++; console.log((c ? "  ok  " : "  FAIL ") + n); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* a small browser: o.owner / o.business / o.tool = who sits here, o.ls = localStorage, o.fail = how many times the file does not come, o.never = it never answers */
function world(o = {}) {
  const ls = Object.assign({}, o.ls), calls = [], log = [], st = { fail: o.fail || 0 };
  const el = () => ({ style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, remove() {}, innerHTML: "", querySelector: () => null });
  const w = {
    console: { log() {}, warn: (x) => log.push("warn " + x), error: (x) => log.push("error " + (x && x.message || x)) }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, o.cap || 30)), clearTimeout, setInterval: () => 0, Date, JSON, Math, Object, Promise, String,
    navigator: { onLine: !o.offline }, location: { hash: o.hash || "" }, sessionStorage: { getItem: () => null },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
    CONFIG: { version: "9.143.0", features: { supabase: { url: "", anonKey: "" } } }, MOUNT: {}, Admin: { active: false },
    LC26: { sync: { session: () => (o.mail ? { email: o.mail, access_token: "x" } : null) }, levels: { minLevel: () => 7 } },
    LC49: { owner: () => !!w.__owner, ownerAccount: () => !!w.__owner, hard: () => false }, V71: { studio: () => ({ business: !!w.__biz }) }, render: () => log.push("render"), fetch: async () => ({ ok: true, json: async () => ({ ok: true }) }),
    __owner: !!o.owner, __biz: !!o.business
  };
  w.window = w; w.addEventListener = () => {};
  w.document = { querySelector: () => null, createElement: el, body: { contains: () => true, appendChild() {} }, documentElement: el(), head: { appendChild: (s) => { calls.push(s.src); if (o.never) return; setTimeout(() => { if (st.fail-- > 0) return s.onerror(); w.LanckrietStudio = {}; w.__lcOwnerV = o.build || "9.143.0"; vm.runInContext("var LC79={init(){__log('init79')},afterRender(r){__log('after79 '+r)}},LC122={init(){MOUNT.smm=()=>'real';__log('init122')}}", w); s.onload(); }, 5); } } };
  w.__log = (x) => log.push(x);
  vm.createContext(w); vm.runInContext(src.replace(/^const LC209=/m, "var LC209="), w);
  return { w, ls, calls, log, L: w.LC209 };
}
(async () => {
  const N = Date.now(), DAY = 864e5;
  /* a player */
  let a = world(), went = 0; a.L.start(() => went++); a.L.init(); a.L.afterRender("home"); await wait(20);
  t("a player starts at once and downloads nothing", went === 1 && a.calls.length === 0 && !a.ls["lc-own"]);
  /* the owner */
  a = world({ owner: true }); let order = []; a.L.start(() => order.push(a.w.__lcOwnerV ? "with" : "without")); t("the owner waits for the file", order.length === 0); await wait(30);
  t("and then starts once, with his tools", order.join() === "with" && a.calls.length === 1 && /^owner\.js\?v=9\.143\.0$/.test(a.calls[0]));
  t("his device is remembered", +a.ls["lc-own"] > N - 1000);
  t("the app itself starts the modules then (not twice)", !a.log.includes("init79"));
  a = world({ business: true }); went = 0; a.L.start(() => went++); await wait(30); t("a business partner too", went === 1 && a.calls.length === 1);
  a = world({ mail: "coach@club.be", ls: { "lc122-tool": '"coach@club.be"' } }); went = 0; a.L.start(() => went++); await wait(30); t("somebody with only the Social Media Manager too", a.calls.length === 1);
  /* a remembered device, signed out */
  a = world({ ls: { "lc-own": String(N - 5 * DAY) } }); went = 0; a.L.start(() => went++); await wait(30); t("a device of his that is signed out for a moment", a.calls.length === 1 && went === 1);
  a = world({ ls: { "lc-own": String(N - 31 * DAY) } }); went = 0; a.L.start(() => went++); await wait(20); t("after 30 days without him the device is a player's again", a.calls.length === 0 && went === 1);
  /* signs in later */
  a = world(); a.L.start(() => 0); a.L.init(); a.w.__owner = true; a.L.afterRender("home"); await wait(30);
  t("he signs in on a new device: the tools come, their modules start, the page stays", a.calls.length === 1 && a.log.join() === "init79,init122,after79 home");
  a.L.afterRender("home"); await wait(20); t("and never a second time", a.calls.length === 1 && a.log.length === 3);
  /* an address of the tools */
  a = world({ hash: "#smm" }); a.L.start(() => 0); a.L.init(); const host = { innerHTML: "", contains: () => true }; host.querySelector = () => ({});
  a.w.document.querySelector = (s) => (s === "[data-lc209-wait]" ? {} : null); a.w.MOUNT.smm(host); t("#smm before the file is there says so", /Opening your tools/.test(host.innerHTML));
  await wait(40); t("and is drawn when it is", a.calls.length === 1 && a.log.includes("render") && a.w.MOUNT.smm() === "real");
  t("#smm has no quest level in front of it", world().L && (() => { const b = world(); b.L.start(() => 0); b.L.init(); return b.w.LC26.levels.minLevel("smm") === 1 && b.w.LC26.levels.minLevel("studio") === 7 && b.w.LC26.levels.minLevel("endgame") === 7; })());
  /* trouble */
  a = world({ owner: true, fail: 1 }); went = 0; a.L.start(() => went++); await wait(40); t("one failed download is tried again", a.calls.length === 2 && went === 1 && a.L.ready());
  a = world({ owner: true, fail: 9 }); went = 0; a.L.start(() => went++); await wait(40); t("no file: the app still starts", went === 1 && !a.L.ready() && a.calls.length >= 2);
  a = world({ owner: true, never: true, cap: 25 }); went = 0; a.L.start(() => went++); await wait(60); t("a file that never answers does not hold the app", went === 1);
  a = world({ hash: "#studio", fail: 2, offline: true }); a.L.start(() => 0); const h2 = { innerHTML: "", querySelector: () => null }; a.L.wait(h2); await wait(50);
  t("offline without a copy: said plainly, with a button", /You are offline/.test(h2.innerHTML) && /data-lc209-again/.test(h2.innerHTML));
  a = world({ owner: true, build: "9.142.0" }); a.L.start(() => 0); await wait(30); t("a file of another release is said in the console", a.log.some((x) => /warn owner\.js is 9\.142\.0/.test(x)));
  /* the feedback question (was LC150's) */
  const T = world().L._t;
  t("ask: not on the first day", !T.askDue({ first: N - 1000 }, "record", N));
  t("ask: once a week at most", !T.askDue({ first: 1, last: N - 3 * DAY }, "record", N) && T.askDue({ first: 1, last: N - 8 * DAY }, "record", N));
  t("ask: once per moment", !T.askDue({ first: 1, asked: { good_game: 1 } }, "good_game", N) && T.askDue({ first: 1, asked: { good_game: 1 } }, "schedule", N));
  t("ask: not again within 30 days of an answer", !T.askDue({ first: 1, sent: N - 10 * DAY }, "schedule", N));
  t("ask: unknown moments never", !T.askDue({ first: 1 }, "random", N));
  t("fresh: no date, a date in the future, 30 days", !T.fresh(0, N) && !T.fresh(N + DAY, N) && T.fresh(N - 29 * DAY, N) && !T.fresh(N - 31 * DAY, N));
  /* the two files fit together */
  const app = fs.readFileSync(path.join(__dirname, "..", "app.html"), "utf8"), own = fs.readFileSync(path.join(__dirname, "..", "owner.js"), "utf8");
  const mods = ["lc79", "lc122", "lc150", "lc202", "lc206", "lc208"];
  t("the modules are in owner.js and no longer in app.html", mods.every((m) => own.includes("/*@@module " + m + "*/") && !app.includes("/*@@module " + m + "*/")));
  t("both are the same release", own.includes('__lcOwnerV="' + /const CONFIG=\{version:"([\d.]+)"/.exec(app)[1] + '"'));
  /* app.html may use their names only behind a typeof or inside a try */
  const loose = []; for (const m of app.matchAll(/(?<![\w$.\/"'-])(LC79|LC122|LC150|LC202|LC206|LC208)\b(?!T)\./g)) { const before = app.slice(Math.max(0, m.index - 1800), m.index); if (!new RegExp("typeof " + m[1] + "\\b|try\\{[^}]*$|const studioNet=|const S=studio\\(\\);if\\(!S").test(before) && !/\/\*[^]*$/.test(before.slice(before.lastIndexOf("*/") + 2))) loose.push(m[1] + " " + app.slice(m.index - 60, m.index + 40).replace(/\n/g, " ")); }
  t("app.html uses them only when they are there" + (loose.length ? ": " + loose.slice(0, 3).join(" | ") : ""), !loose.length);
  console.log("lc209_unit: " + ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
})();
