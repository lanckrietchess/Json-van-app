/* 9.129.0: the pure parts of LC174 (your month of Pro): the days and the week, the numbers before the start and since, which rows may be shown, the goal the
   games ask for, the words of the page. node tests/lc174_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path"), ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 500) : "")); } };
const store = {}, ctx = { console, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, setTimeout, clearTimeout, Date, Math, JSON, location: { hash: "#my-month" }, module: undefined };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, "lc174.js"), "utf8") + "\n;this.L=LC174;", ctx);
const T = ctx.L._t, DAY = 864e5, NOW = Date.UTC(2027, 0, 12, 15), iso = (d) => new Date(d).toISOString(), J = (x) => JSON.parse(JSON.stringify(x)), txt = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const span = (d, n, k, f) => ({ kind: k || "month", start: iso(NOW - d * DAY), end: iso(NOW + (n - d) * DAY), first: f !== false });
const game = (t, o) => Object.assign({ site: "chesscom", tc: "rapid", color: "w", t, elo: 1000, ana: { v: 1, bl: 1, mi: 2, acc: 72, ph: { opening: { bl: 0, mi: 1 }, middlegame: { bl: 1, mi: 1 }, endgame: { bl: 0, mi: 0 } }, wl: { M: 10, S: 5, P: 8, C: 6 } } }, o || {});
const run = (n, from, o) => Array.from({ length: n }, (_, i) => game(from + i * 36e5, o));

/* days and weeks */
let c = T.clock(span(5.4, 31), NOW); t("day 6 of 31, week 1, 26 days left", c.day === 6 && c.days === 31 && c.week === 1 && c.left === 26, c);
c = T.clock(span(0, 31), NOW); t("the first minute is day 1", c.day === 1 && c.week === 1 && c.pct === 0, c);
c = T.clock(span(30.9, 31), NOW); t("the last day", c.day === 31 && c.left === 1 && c.week === 4, c);
t("four weeks, never a fifth", T.clock(span(36, 38), NOW).week === 4);
t("no end date: no count that is not true", T.clock({ kind: "year", start: iso(NOW - DAY), end: null }, NOW).left === null);

/* the numbers */
const start = NOW - 10 * DAY, G = run(26, start - 30 * DAY, { elo: 1010 }).concat(run(8, start + DAY, { elo: 1052, ana: { v: 1, bl: 0, mi: 2, acc: 78, wl: { M: 1 }, ph: {} } })); G[25].elo = 1020;
let m = J(T.measure(G, start)); t("20 games before, the 8 since", m.base.n === 20 && m.cur.n === 8, m);
t("mistakes per game, accuracy, rating", m.base.err === 3 && m.cur.err === 2 && m.base.acc === 72 && m.cur.acc === 78 && m.base.elo === 1020 && m.cur.elo === 1052, m);
let R = J(T.rows(m.base, m.cur)); t("three rows, all better", R.length === 3 && R.every((x) => x.good === 1) && R[0].d === -1, R);
t("fewer than five games on one side: nothing is claimed", T.rows(m.base, { n: 4, err: 0 }).length === 0 && T.rows({ n: 3, err: 9 }, m.cur).length === 0 && T.rows(null, m.cur).length === 0);
R = J(T.rows(m.base, { n: 9, err: 3.4, acc: 70, elo: 1000 })); t("worse is worse", R.every((x) => x.good === -1), R);
t("the rating of the kind of game they play most now, never blitz against rapid", J(T.measure(run(8, start - 9 * DAY, { tc: "blitz", elo: 700 }).concat(run(8, start + DAY, { elo: 1100 })), start)).base.elo === undefined);
t("a game without an analysis counts for nothing but the rating", T.measure(run(9, start + DAY, { ana: null }), start).cur === null);

/* the goal their games ask for */
const ph = (o, mi, e) => ({ v: 1, bl: 1, mi: 1, wl: { M: 9, S: 1, P: 1, C: 1 }, ph: { opening: { bl: o, mi: 0 }, middlegame: { bl: mi, mi: 0 }, endgame: { bl: e, mi: 0 } } });
t("endgames cost the most", T.suggest(run(9, start, { ana: ph(0, 1, 2) })) === "endgame"); t("openings cost the most", T.suggest(run(9, start, { ana: ph(2, 1, 0) })) === "opening");
t("otherwise the letter: S = a plan", T.suggest(run(9, start, { ana: Object.assign(ph(0, 1, 0), { wl: { M: 1, S: 9, P: 1, C: 1 } }) })) === "plan"); t("otherwise fewer games given away", T.suggest(run(9, start, { ana: ph(0, 1, 0) })) === "blunder");
t("four games are not enough to say anything", T.suggest(run(4, start)) === "");

/* the plan */
const g = T.GOALS; t("four goals, four weeks, three steps", Object.keys(g).length === 4 && Object.values(g).every((x) => x.w.length === 4 && x.w.every((w) => w[2].length === 3 && w[0] && w[1])));
const app = fs.readFileSync(path.join(ROOT, "app.html"), "utf8"), links = [...new Set(Object.values(g).flatMap((x) => x.w.flatMap((w) => w[2].map((s) => s.h))).concat(T.PRO.map((p) => p[0])).filter((h) => h[0] === "#"))];
const known = (r) => new RegExp('MOUNT(\\.' + r.replace(/-/g, "_") + '\\b|\\["' + r + '"\\])|I\\("#' + r + '"|id:"' + r + '"|"' + r + '":').test(app); t("every step opens a page that exists", links.length > 12 && links.every((h) => known(h.slice(1))), links.filter((h) => !known(h.slice(1))));

/* the page */
const M = (o) => Object.assign({ span: span(5.4, 31), now: NOW, goal: "", done: {}, base: m.base, cur: m.cur, sug: "endgame", week: 0, seen: {}, year: false }, o);
let h = T.html(M({})); t("no goal yet: the question, their own leak first", /What should this month do for you\?/.test(h) && h.indexOf('data-lc174-goal="endgame"') < h.indexOf('data-lc174-goal="blunder"') && /Your games ask for this one/.test(h) && !/data-lc174-tick/.test(h));
h = T.html(M({ goal: "blunder", done: { "1a": "2027-01-08" } })); t("with a goal: this week, one of three ticked", (h.match(/data-lc174-tick/g) || []).length === 3 && (h.match(/ checked/g) || []).length === 1 && /Day 6 of 31/.test(txt(h)) && /aria-current="true">Week 1/.test(h));
t("before and now stands on the page", /3 .*→|3<\/small>/.test(h) && /Your last 8 games against the 20 before you started/.test(txt(h)) && !/data-lc174-end/.test(h));
h = T.html(M({ goal: "plan", cur: { n: 9, err: 3.4, acc: 70, elo: 1000 } })); t("not better is said, without a promise", /Not better yet, and that is normal in the first weeks/.test(h) && !/guarantee|will win/i.test(h));
h = T.html(M({ goal: "plan", cur: { n: 2, err: 3 } })); t("too few games: what is still needed", /Play 3 more games and your first difference stands here/.test(txt(h)));
h = T.html(M({ goal: "plan", base: null, cur: null })); t("no games from before: read them", /#import-games/.test(h) && !/undefined|NaN|null/.test(h));
h = T.html(M({ goal: "endgame", span: span(27, 31), year: true })); t("the last days: the month in numbers and what comes after", /data-lc174-end/.test(h) && /data-lc174-share/.test(h) && /data-lc174-year/.test(h) && /4 days left/.test(txt(h)));
h = T.html(M({ goal: "endgame", span: span(27, 365, "year", false) })); t("a yearly member: the same help, no countdown and no offer", /Your year of Pro/.test(h) && !/data-lc174-end|days left|role="progressbar"/.test(h));
h = T.html(M({ span: span(1.2, 38, "trial") })); t("in the free days: which day, and when the month starts", /Free day 2 of 7/.test(txt(h)));
h = T.html(M({ goal: "blunder", done: { "1a": "x", "1b": "x", "1c": "x" } })); t("a finished week leads to the next one", /Week 1 is done/.test(txt(h)) && /data-lc174-w="2"[^>]*>Go to week 2/.test(h));
h = T.html(M({ goal: "blunder", seen: Object.fromEntries(T.PRO.map((p) => [p[0].slice(1), "x"])) })); t("everything tried: that block is gone", !/not tried yet/.test(h));
h = T.ownerRow({ name: "tom<b>", vip: false, kind: "month", start: iso(Date.now() - 26 * DAY), end: iso(Date.now() + 5 * DAY), renews: true, goal: "opening", ticks: 7, base: m.base, cur: m.cur, seen: iso(Date.now() - 2 * DAY) }); t("Kyenzo's row: goal, steps, numbers, a bell in the last week, no HTML from a name", /tom&lt;b&gt;/.test(h) && /An opening I trust, 7 of 12 steps/.test(h) && /The month ends in 5 days/.test(h) && /2 days ago/.test(h) && !/tom<b>/.test(h), h);
t("no word that is not true", !/lifetime|guarantee|unlimited/i.test(fs.readFileSync(path.join(ROOT, "lc174.js"), "utf8")));
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
