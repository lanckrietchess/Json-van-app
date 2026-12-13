/* 9.105.0: the pure parts of LC140: the two name boxes (a typed name, @name, a profile link, both accounts, a bad name), the platform of
   a source, the install step (smart / hard / off, a one-tap install, tries, installed, skipped, one mistake only), the reasons in
   plain words, the schedule block with and without data (escaped). node tests/lc140_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const store = {};
const ctx = { console, Date, Math, JSON, URL, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval, icon: (n) => "<i class=\"fa-" + n + "\"></i>",
  localStorage: { getItem(k) { return k in store ? store[k] : null; }, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
  sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  document: { querySelector() { return null; }, querySelectorAll() { return []; }, createElement() { return {}; }, head: { appendChild() {} }, addEventListener() {} },
  location: { hash: "#system", search: "", href: "https://x/app.html" }, matchMedia: () => ({ matches: false }), navigator: {} };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc140.js"), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this.LC140=LC140;", ctx);
const L = ctx.LC140._t;

t("parseName: a plain name", JSON.stringify(L.parseName("anna_b", "chesscom")) === JSON.stringify({ u: "anna_b", site: "chesscom" }));
t("parseName: @name", L.parseName("@Anna-B", "lichess").u === "Anna-B" && L.parseName("@Anna-B", "lichess").site === "lichess");
t("parseName: a Chess.com profile link, whatever box it is in", JSON.stringify(L.parseName("https://www.chess.com/member/Magnus", "lichess")) === JSON.stringify({ u: "Magnus", site: "chesscom" }));
t("parseName: a Lichess profile link", JSON.stringify(L.parseName("lichess.org/@/DrNykterstein", "chesscom")) === JSON.stringify({ u: "DrNykterstein", site: "lichess" }));
t("parseName: bad and empty names", L.parseName("bad name!", "chesscom") === null && L.parseName("", "chesscom") === null && L.parseName("x", "chesscom") === null);
const both = L.pickClaim("anna_cc", "anna_li");
t("pickClaim: both accounts, Chess.com is reviewed first, both kept", both.ok && both.u === "anna_cc" && both.site === "chesscom" && both.cc === "anna_cc" && both.li === "anna_li", both);
const li = L.pickClaim("", "anna_li");
t("pickClaim: only Lichess", li.ok && li.u === "anna_li" && li.site === "lichess" && li.cc === "" && li.li === "anna_li", li);
t("pickClaim: nothing typed / only a bad name", L.pickClaim("", "").error === "empty" && L.pickClaim("bad name!", "").error === "bad");
const warn = L.pickClaim("anna_cc", "bad name!");
t("pickClaim: one good and one bad box = the good one, with a warning", warn.ok && warn.u === "anna_cc" && warn.warn === "bad", warn);
const sw = L.pickClaim("", "https://www.chess.com/member/Anna");
t("pickClaim: a Chess.com link in the Lichess box goes to Chess.com", sw.ok && sw.site === "chesscom" && sw.cc === "Anna" && sw.li === "", sw);
t("platformOf: Instagram, TikTok, Messenger, none", L.platformOf("ig_bio") === "instagram" && L.platformOf("mc_ig") === "instagram" && L.platformOf("dm_tt") === "tiktok"
  && L.platformOf("fb_post") === "messenger" && L.platformOf("youtube") === "" && L.platformOf("") === "");
const G = o => L.gateState(Object.assign({ gate: "smart", n: 3 }, o));
t("gate smart, a one-tap install: locked, no skip before a try", G({ oneTap: true }).locked && !G({ oneTap: true }).skip);
t("gate smart, a declined prompt: skip offered", G({ oneTap: true, tries: 1 }).skip === true);
t("gate smart, no one-tap install (iPhone, Instagram): skip at once", G({ oneTap: false }).locked && G({ oneTap: false }).skip === true);
t("gate hard: skip only after two tries", !G({ gate: "hard" }).skip && !G({ gate: "hard", tries: 1 }).skip && G({ gate: "hard", tries: 2 }).skip);
t("gate open: off, installed, skipped, only one mistake", !G({ gate: "off" }).locked && !G({ installed: true }).locked && !G({ skipped: true }).locked && !G({ n: 1 }).locked);
t("errText: every reason in plain words, a default", /could not find a finished game/.test(L.errText("no_games")) && /did not answer/.test(L.errText("site_unreachable"))
  && /closed before/.test(L.errText("closed_early")) && /did not work this time/.test(L.errText("whatever")));
ctx.Framework = { ranked: () => [{ p: { text: "Hangs <b>pieces</b>", cat: "S", sev: 3, freq: 2 }, v: 81 }, { p: { text: "Misses checks", cat: "P", sev: 1, freq: 3 }, v: 44 }] };
ctx.LC138 = { _t: { asisHTML: () => "<p>ASIS</p>", nextHTML: () => "<p>NEXT</p>" } };
vm.runInContext("this.Framework=Framework;this.LC138=LC138", ctx);
const h = L.schedHTML({ name: "Anna", wps: [], weak: "loose pieces" });
t("schedule: the three parts and the live note", /1 · Where you stand/.test(h) && /2 · The mistakes you make most/.test(h) && /3 · Your next steps/.test(h) && /Always up to date/.test(h), h.slice(0, 200));
t("schedule: priority and severity per mistake, escaped text", /Priority <b>81<\/b>\/100/.test(h) && /Severity <b>High<\/b>/.test(h) && /Severity <b>Low<\/b>/.test(h) && /Hangs &lt;b&gt;pieces/.test(h));
t("schedule: where they struggle, the tabs link", /Where you struggle most right now: <b>loose pieces<\/b>/.test(h) && /href="#my-plan"/.test(h));
ctx.Framework.ranked = () => [];
const h0 = L.schedHTML(null);
t("schedule without data: honest empty lines, nothing invented", /Review a game first/.test(h0) && /show up here after your first analysed games/.test(h0) && /after your first review/.test(h0));
console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
