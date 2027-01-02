/* LC210 (9.144.0): the conversation of his one link inside the app. The pure parts: is it still going on, which address the frame opens, and where an address of the chat leads.
   And the little it keeps on the device. node tests/lc210_unit.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "lc210.js"), "utf8");
let ok = 0, bad = 0; const t = (n, c, x) => { c ? ok++ : bad++; console.log((c ? "  ok  " : "  FAIL ") + n + (c || x === undefined ? "" : " -> " + JSON.stringify(x))); };
const DAY = 864e5, N = Date.now(), BASE = "https://lanckrietchess.com/app.html";
function world(o = {}) {
  const ls = Object.assign({}, o.ls), els = [], u = new URL(o.url || BASE), gone = [];
  const el = (tag) => ({ tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { els.push(c); }, addEventListener() {}, remove() {}, getBoundingClientRect: () => ({ bottom: 53 }) });
  const cls = new Set(), root = el("html"); root.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c) };
  const loc = { get href() { return u.href; }, set href(v) { gone.push(v); }, get search() { return u.search; }, get hash() { return u.hash; }, set hash(v) { u.hash = v; }, get pathname() { return u.pathname; } };
  const w = { location: loc, URL, URLSearchParams, console, setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, addEventListener() {}, encodeURIComponent, decodeURIComponent,
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } }, sessionStorage: { getItem: () => null, setItem() {} },
    history: { state: null, replaceState: (a, b, v) => { const x = new URL(v, u); u.href = x.href; } }, document: { body: el("body"), head: el("head"), documentElement: root, createElement: el, getElementById: () => null, querySelector: () => null, addEventListener() {} } };
  w.window = w; vm.createContext(w); vm.runInContext(src, w); return { w, ls, els, cls, gone, u, L: w.LC210, S: () => JSON.parse(ls.lc210 || "null") };
}
const X = world().L._t, S = (o) => Object.assign({ v: 1, at: N - 1000, src: "ig", t: "TOKEN12345" }, o), now = { now: N };
t("a conversation of today goes on", X.kind({}, S(), now) === "go");
t("one of thirteen days ago too, one of fifteen days ago not", X.kind({}, S({ at: N - 13 * DAY }), now) === "go" && X.kind({}, S({ at: N - 15 * DAY }), now) === "");
t("nobody without a conversation", X.kind({}, null, now) === "" && X.kind({}, {}, now) === "");
t("finished is finished", X.kind({}, S({ over: N }), now) === "");
t("another link goes first (a name, a personal link, back from paying, a gift, a sign-in)", ["u", "lead", "inv", "start", "demo", "paid", "gift", "withdraw", "signin"].every((k) => X.kind({ [k]: "x" }, S(), now) === "over"));
t("who pays has no use for it", X.kind({}, S(), { now: N, member: true }) === "over");
t("?lc210=0 switches it off", X.kind({}, S(), { now: N, off: true }) === "");
t("the address of the frame keeps the place and the conversation", X.src({}, S()) === "/learn.html?start=1&in=app&src=ig&t=TOKEN12345", X.src({}, S()));
t("a test stays a test in the frame", /lc94=0$/.test(X.src({ test: "1" }, S())) && /lc94=0$/.test(X.src({ lc94: "0" }, S())));
let a = X.way("/app.html?u=anna_b&site=lichess&src=ig&inv=TOKEN12345", BASE);
t("a username: the review of their own game", a.k === "road" && a.name === "anna_b" && a.site === "lichess" && a.inv === "TOKEN12345" && a.platform === "instagram", a);
a = X.way("/app.html?src=tt&inv=TOKEN12345&demo=900", BASE); t("no account: one of his own lost games near their rating", a.k === "road" && a.demo === 900 && a.platform === "tiktok" && a.name === "", a);
a = X.way("/app.html?u=<b>x</b>&inv=bad!", BASE); t("a strange name or code is left out", a.k === "road" && a.name === "" && a.inv === "", a);
a = X.way("/app.html#community", BASE); t("a page of the app", a.k === "page" && a.h === "#community", a);
t("the payment page opens in the whole window", X.way("https://checkout.stripe.com/c/x", BASE).k === "top" && X.way("/terms.html", BASE).k === "top");
t("an address that is none goes nowhere", X.way("http://[", BASE).k === "none");
/* what opens */
let w = world({ ls: { lc210: JSON.stringify(S()) } });
t("the app opens on the conversation, under #dm", w.L.on() && w.L.up() && w.u.hash === "#dm" && w.cls.has("lc210-on") && w.els.some((e) => e.tag === "iframe" && /in=app/.test(e.src)));
w = world({ ls: { lc210: JSON.stringify(S()) }, url: BASE + "#openings" }); t("on another page it stays away, and is not forgotten", w.L.on() && !w.L.up() && !w.cls.has("lc210-on") && !w.S().over);
w = world({ ls: { lc210: JSON.stringify(S()) }, url: BASE + "?u=bob" }); t("a link with a name: the conversation is finished for good", !w.L.on() && !!w.S().over);
w = world({ ls: { lc210: JSON.stringify(S()), "lc-hub-v2": JSON.stringify({ access: { tier: "pro" } }) } }); t("a member sees the app", !w.L.on());
w = world(); t("a visitor without a conversation sees the app", !w.L.on() && !w.L.up() && w.els.length === 0);
w = world({ ls: { lc210: "{oops" } }); t("a broken memory is no conversation", !w.L.on());
w = world({ ls: { lc210: JSON.stringify(S()) } }); w.L.out("https://checkout.stripe.com/c/x"); t("paying leaves the conversation open (they can come back)", w.gone[0] === "https://checkout.stripe.com/c/x" && w.L.on());
w = world({ ls: { lc210: JSON.stringify(S()) } }); w.L.out("/app.html?u=anna_b&inv=TOKEN12345"); t("before the app is there, the same link opens the normal way, and the chat is over", w.gone[0] === "/app.html?u=anna_b&inv=TOKEN12345" || /u=anna_b/.test(w.gone[0]), w.gone);
t("and it is over", !w.L.on() && !!w.S().over);
let n = 0; w = world({ ls: { lc210: JSON.stringify(S()) } }); w.L.hold(() => n++); t("the app waits with its own start until the chat stands there", n === 0); w = world(); w.L.hold(() => n++); t("without a conversation it waits for nothing", n === 1);
console.log("\nlc210_unit: " + ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
