/* 9.103.0: the pure parts of LC139: the first / last games for the one-week message, the rating gain, the price ladder (the next step,
   at most two buttons, done steps), the Growth extra tables (empty and full, escaped), the reason codes. node tests/lc139_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const ctx = { console, Date, Math, JSON, setTimeout, clearTimeout, setInterval, clearInterval, icon: (n) => "<i class=\"fa-" + n + "\"></i>",
  localStorage: { _s: {}, getItem(k) { return k in this._s ? this._s[k] : null; }, setItem(k, v) { this._s[k] = String(v); } } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc139.js"), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this.LC139=LC139;", ctx);
const L = ctx.LC139._t;
const g = (t, bl, mi) => ({ t, ana: { v: 1, n: 40, bl, mi } });
const games = [g(1, 3, 2), g(2, 2, 2), g(3, 3, 1), g(4, 2, 2), g(5, 3, 3), g(6, 1, 1), g(7, 1, 0), g(8, 0, 1), g(9, 1, 1), g(10, 1, 0)];
const fl = L.firstLast(games, 5);
t("firstLast: the first 5 and the last 5 games by date, blunders + mistakes per game", fl && fl.start === 4.6 && fl.now === 1.4 && fl.games === 10, fl);
t("firstLast: order by date, not by the list", JSON.stringify(L.firstLast(games.slice().reverse(), 5)) === JSON.stringify(fl));
t("firstLast: too few games = null (no message)", L.firstLast(games.slice(0, 5), 5) === null && L.firstLast([], 5) === null);
t("firstLast: unanalysed games do not count", L.firstLast(games.concat([{ t: 11, ana: { v: 0 } }, { t: 12 }]), 5).games === 10);
t("gainOf: first and latest rating the device saw", L.gainOf({ "2026-12-01": 1100, "2026-12-05": 1120, "2026-12-09": 1160 }) === 60 && L.gainOf({}) === 0 && L.gainOf({ "2026-12-01": 900 }) === 0);
t("ladder: a new player starts with the review", L.ladderStep({}) === "review");
t("ladder: after the review the book, then the trial", L.ladderStep({ reviewed: true }) === "book" && L.ladderStep({ reviewed: true, book: true }) === "trial");
t("ladder: no trial left = straight to Pro; a trial running; Pro", L.ladderStep({ reviewed: true, trialOk: false }) === "pro" && L.ladderStep({ trialing: true }) === "trialing" && L.ladderStep({ pro: true }) === "pro");
const h1 = L.ladderHTML({ reviewed: true });
t("ladder HTML: 4 steps, the review done, the book next, at most 2 buttons", (h1.match(/<li/g) || []).length === 4 && /is-done[^]*review/.test(h1) && /class="is-next"><b>The book/.test(h1) && (h1.match(/data-lc139-ladder=/g) || []).length === 2, h1);
t("ladder HTML: the week price and the coach anchor", /EUR 3\.84 a week/.test(h1) && /EUR 80 for one hour/.test(h1));
const h2 = L.ladderHTML({ pro: true });
t("ladder HTML for a Pro member: thanks, no buy buttons", /You are Pro/.test(h2) && !/data-lc139-ladder="(book|trial)"/.test(h2));
t("ladder HTML: never lifetime", !/lifetime|for life|forever/i.test(h1 + h2));
t("growth HTML: nothing for a refused answer", L.growthHTML(null) === "" && L.growthHTML({ ok: false }) === "");
const empty = L.growthHTML({ ok: true });
t("growth HTML: empty states say what comes", /No app opens in this period yet/.test(empty) && /No drop-off reasons recorded yet/.test(empty) && /No requests yet/.test(empty) && !/undefined|NaN/.test(empty), empty.slice(0, 400));
const full = L.growthHTML({ ok: true, retention: [{ src: "ig", opened: 10, d2_base: 8, d2: 4, d7_base: 5, d7: 1, d30_base: 0, d30: 0 }],
  reasons: [{ kind: "review", code: "no_games", n: 3 }, { kind: "onboard", code: "closed_step_1", n: 2 }, { kind: "tour", code: "ended_at_trim", n: 1 }],
  kids: { visit: 5, start: 2, active3: 1, paid: 0 }, book: { buyers: 2, pro: 1, trial_offered: 2 }, nudges: { pro: 1, book: 0 },
  clubs: [{ id: 1, name: "Jan <b>", club: "KSK", email: "jan@club.be", seats: 12, msg: "hi", at: "2026-12-11T10:00:00Z", handled: false }],
  weekly: [{ week: "2026-11-30", data: { reels: 5, new_leads: 9, funnel: { outreach: 40, replied: 10, link: 3 }, pro_sales: 1, books: 1, worst: "dm_replied -> link_clicked", worst_rate: 30 } }] },
  { nudge_on: true, nudge_minutes: 60, book_trial_on: true, book_trial_days: 3, nudge_pro_body: "Hi {name}", nudge_book_body: "Book" });
t("growth HTML: return with its base (50% = 4 of 8), the reasons in plain words, Kids, book -> Pro", /50%/.test(full) && /\(4\/8\)/.test(full) && /No finished rated game found/.test(full) && /First-run sheet closed \(step 1\)/.test(full) && /Tour ended at “trim”/.test(full) && /Kids started 2/.test(full) && /2 book buyers/.test(full));
t("growth HTML: the digest with the biggest drop, the club with a handled button, the settings form", /Weekly digest · week of 2026-11-30/.test(full) && /biggest drop: dm replied -> link clicked \(30%\)/.test(full.replace(/&gt;/g, ">")) && /data-lc139-club="1"/.test(full) && /data-lc139-cfg/.test(full));
t("growth HTML: names are escaped", !/Jan <b>/.test(full) && /Jan &lt;b&gt;/.test(full));
t("sales HTML: empty and rows", /No sales/.test(L.salesHTML({ rows: [] })) && /EUR 199\.50/.test(L.salesHTML({ rows: [{ at: "2026-12-01", kind: "pro", cents: 19950, email: "a@b.c", lead: { platform: "instagram", name: "anna" } }] })));
t("reason codes are cleaned", L.cleanCode("Closed Step 1!") === "closed_step_1" && L.cleanCode("") === "");
console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
