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
t("ladder: after the review the first month (9.129.0)", L.ladderStep({ reviewed: true }) === "pro" && L.ladderStep({ reviewed: true, book: true }) === "pro" && L.ladderStep({ book: true }) === "pro");
t("ladder: a trial running; Pro", L.ladderStep({ trialing: true }) === "trialing" && L.ladderStep({ pro: true }) === "pro");
const h1 = L.ladderHTML({ reviewed: true, first: "€9.99", cta: "Start with 7 free days" });
t("ladder HTML: 3 steps, the review done, one month next, the year last and without a price, at most 2 buttons", (h1.match(/<li/g) || []).length === 3 && /is-done[^]*review/.test(h1) && /class="is-next"><b>One month of Pro · €9\.99/.test(h1) && /Then a whole year/.test(h1) && !/199/.test(h1) && (h1.match(/data-lc139-ladder=/g) || []).length === 2, h1);
t("ladder HTML: the server's own button text and the coach anchor", /Start with 7 free days/.test(h1) && /EUR 80 for one hour/.test(h1));
t("ladder HTML: somebody who has the book is not asked to buy it", !/ebook/.test(L.ladderHTML({ reviewed: true, book: true })));
const h2 = L.ladderHTML({ pro: true });
t("ladder HTML for a Pro member: thanks, no buy buttons", /You are Pro/.test(h2) && !/data-lc139-ladder="(book|pro)"/.test(h2));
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
const ER = { ok: true, rows: [{ kind: "js", msg: "TypeError: x is <null>", people: 3, n: 5, mine: false, last: "2026-12-25T10:00:00Z", builds: ["9.129.0"], routes: ["trim"], ua: "Mozilla/5.0 (Linux; Android 14) Instagram 300", src: "app.html:812", stack: "at go" }, { kind: "boot", msg: "Nothing on the screen after 20 seconds", people: 0, n: 1, mine: true, last: "2026-12-25T10:00:00Z", builds: ["9.129.0"], routes: [], ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", src: "", stack: "" }] };
const eh = L.errsHTML(ER); t("errors: who saw it, on which phone, escaped", /3 people · Android in Instagram · on #trim · version 9\.129\.0/.test(eh) && /x is &lt;null&gt;/.test(eh) && /The app stayed empty for 20 seconds/.test(eh) && /only your own device · iPhone/.test(eh));
t("errors: a quiet period says so", /Nothing broke in this period/.test(L.errsHTML({ ok: true, rows: [] })) && !/data-lc139-errcopy/.test(L.errsHTML({ ok: true, rows: [] })));
t("errors: the text to copy", /1\. \[js\] TypeError: x is <null>\n   3 people, 5 times, Android in Instagram, pages trim, versions 9\.129\.0, app\.html:812/.test(L.errsText(ER)));
console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
