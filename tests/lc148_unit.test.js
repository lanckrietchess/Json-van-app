/* 9.113.0: the pure parts of LC148 (before / after, a Working Point fixed, today's puzzle from your own mistakes, the streak with one
   forgiven day a week, the no-account demo game), LC140's name on both sites, LC145's estimate / What's inside Pro / pay box, and
   the fixed translations of the automatic messages (LC146 + data/i18n/auto/*.json).
   node tests/lc148_unit.test.js  (needs npm install in tests/ for chess.js) */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 400) : "")); } };
const Chess = require("./node_modules/chess.js").Chess;
const ROOT = path.join(__dirname, "..");
const store = {};
const ls = { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } };
let PTS = [];
const fetchCalls = [];
let SITE_OK = {};
const fetchStub = async (u) => { fetchCalls.push(u); const ok = Object.keys(SITE_OK).some((k) => u.indexOf(k) >= 0 && SITE_OK[k]); return { ok, json: async () => ({}) }; };
const doc = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, body: { appendChild() {} }, hidden: false };
const ctx = { console, window: {}, document: doc, location: { hash: "" }, localStorage: ls, setTimeout, clearTimeout, Date, Math, JSON, Chess, fetch: fetchStub, Promise,
  deviceId: () => "dev-1", App: { access: { tier: "free" }, profile: {} }, icon: () => "", Framework: { ranked: () => PTS },
  CONTENT: null, LC99: null };
ctx.window = ctx;
vm.createContext(ctx);
const load = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
vm.runInContext(load("lc148.js") + "\n" + load("lc145.js") + "\n" + load("lc146.js") + "\n;this.LC148=LC148;this.LC145=LC145;this.LC146=LC146;", ctx);
const L = ctx.LC148, T = L._t, DAY = 864e5, NOW = Date.now();

/* games: oldest 10 with 4 mistakes, newest 10 with 1, a few in between */
const FEN = "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
const mk = (i, bl, mi, acc, lk, worst) => ({ id: "g" + i, t: NOW - (40 - i) * DAY, res: i % 2 ? "loss" : "win", opp: "opp" + i, color: "w", ana: { v: 1, bl, mi, acc, lk: lk || {}, worst: worst || [] } });
const G = []; for (let i = 0; i < 25; i++) G.push(i < 10 ? mk(i, 2, 2, 70, { M: 2 }) : i >= 15 ? mk(i, 0, 1, 80, {}) : mk(i, 1, 1, 75, { M: 1 }));
const ba = T.beforeAfter(G);
t("before / after: first 10 vs newest 10, mistakes per game and accuracy, only improvements", ba && ba.n === 25 && ba.better && /4\.0 → 1\.0/.test(ba.lines[0]) && /70% → 80%/.test(ba.lines[1]) && ba.drop === 75, ba);
t("before / after: under 20 games = nothing", T.beforeAfter(G.slice(0, 19)) === null);
const worse = G.map((g, i) => Object.assign({}, g, { ana: Object.assign({}, g.ana, { bl: i < 10 ? 0 : 3, acc: i < 10 ? 90 : 60 }) }));
t("before / after: a worse number is never shown", T.beforeAfter(worse).lines.length === 0 && !T.beforeAfter(worse).better);

/* a Working Point fixed: made before the newest 12+ games, its letter absent in the last 12 */
PTS = [{ id: "wp1", cat: "M", text: "Check their last move", created: new Date(NOW - 35 * DAY).toISOString() }, { id: "wp2", cat: "S", created: new Date(NOW - 35 * DAY).toISOString() }];
const G2 = G.map((g, i) => i >= 13 ? Object.assign({}, g, { ana: Object.assign({}, g.ana, { lk: i === 24 ? { S: 1 } : {} }) }) : g);
const fx = T.fixedPoints(G2);
t("Working Point fixed: the letter did not come back in the last 12 games after it was made", fx.length === 1 && fx[0].id === "wp1", fx.map((x) => x.id));
PTS = [{ id: "wp3", cat: "M", created: new Date(NOW - 3 * DAY).toISOString() }];
t("Working Point fixed: fewer than 12 games since it was made = not yet", T.fixedPoints(G2).length === 0);
store["lc148"] = JSON.stringify({ fixed: { wp1: 1 } });
PTS = [{ id: "wp1", cat: "M", created: new Date(NOW - 35 * DAY).toISOString() }];
t("Working Point fixed: never twice", T.fixedPoints(G2).length === 0);
delete store["lc148"];

/* today's puzzle from your own mistakes: the better move is checked on the board */
const W1 = [{ i: 6, san: "Qxe5+", best: "Qxf7#", fen: FEN, k: "P" }, { i: 9, san: "x", best: "Ke2e9", fen: FEN, k: "M" }, { i: 3, san: "x", best: "Qh5", fen: "not a fen", k: "M" }];
const P = T.pool([Object.assign(mk(30, 1, 0, 60), { worst: [] }), Object.assign(mk(31, 1, 0, 60), {}), { id: "gx", t: NOW, opp: "Bob", res: "loss", ana: { v: 1, worst: W1 } }]);
t("puzzle pool: only legal better moves, with SAN and UCI", P.length === 1 && P[0].best === "Qxf7#" && P[0].uci === "h5f7" && P[0].vs === "Bob" && P[0].id === "gx:6", P);
const P2 = P.concat([Object.assign({}, P[0], { id: "gy:1" }), Object.assign({}, P[0], { id: "gz:1" })]);
const d1 = T.today(P2), d2 = T.today(P2);
t("today's puzzle: the same one all day", d1 && d1.id === d2.id);

/* streak: +1 a day, one missed day a week forgiven, a second missed day in the same week starts again */
const ymd = T.ymd;
store["lc148"] = JSON.stringify({ streak: { n: 4, last: ymd(NOW - DAY), best: 4, fw: "" } });
t("streak: yesterday solved -> 5", T.solvedToday("a").n === 5 && T.liveStreak() === 5);
t("streak: solving again today changes nothing", T.solvedToday("b").n === 5);
store["lc148"] = JSON.stringify({ streak: { n: 4, last: ymd(NOW - 2 * DAY), best: 4, fw: "" } });
const s1 = T.solvedToday("c");
t("streak: one missed day is forgiven (once a week)", s1.n === 5 && s1.fw === T.isoWeek(NOW), s1);
store["lc148"] = JSON.stringify({ streak: { n: 4, last: ymd(NOW - 2 * DAY), best: 9, fw: T.isoWeek(NOW) } });
const s2 = T.solvedToday("d");
t("streak: a second missed day in the same week starts again at 1, the best is kept", s2.n === 1 && s2.best === 9, s2);
store["lc148"] = JSON.stringify({ streak: { n: 7, last: ymd(NOW - 3 * DAY), best: 7, fw: "" } });
t("streak: two missed days = the live streak is 0", T.liveStreak() === 0);
t("streak: a solved puzzle is remembered per day (never the same one as today's twice)", JSON.parse(store["lc148"] || "{}").solved === undefined && (T.solvedToday("e"), JSON.parse(store["lc148"]).solved.e === ymd(NOW)));
delete store["lc148"];

/* the no-account demo: one of Kyenzo's games, as a game list for LC42 */
t("demo: nothing stored = no games", T.demoGames().length === 0);
store["lc148"] = JSON.stringify({ demo: { id: "abc", pgn: "1. e4 e5 *", color: "b", rating: 1000, date: "2024-03-01" } });
const dg = T.demoGames();
t("demo: one game, Kyenzo's side, his rating named, never an opponent's name", dg.length === 1 && dg[0].color === "b" && /I was 1000/.test(dg[0].opp) && dg[0].id === "kg:abc");
delete store["lc148"];
t("demo: the link under the username box", /No Chess\.com or Lichess account\?/.test(L.demoLink()) && /data-lc148-noacc-open/.test(L.demoLink()));
t("why not Pro: four chips, once", (L.whyHTML().match(/data-lc148-whyc=/g) || []).length === 4);
t("feedback: every feature has a plain name", Object.keys(T.FEAT).length >= 10 && Object.values(T.FEAT).every((x) => /^[a-zA-Z' ]+$/.test(x)));

/* LC145: What's inside Pro (counted from the course data), the estimate, the pay box */
ctx.CONTENT = { openings: [{ group: "Colle", side: "w", tree: 1 }, { group: "Colle", side: "w", tree: 1 }, { group: "Caro", side: "b", tree: 1 }, { group: "Semi", side: "b", pgn: "x" }, { group: "Vienna", side: "w", tree: 1 }],
  courses: { middlegame: [{ steps: [{ fen: "x" }, { ref: "y" }, {}] }], endgame: [{ steps: [{ fen: "z" }] }] }, bridge: [1, 2], endgame: [1] };
const ins = ctx.LC145.inside();
t("What's inside Pro: lines, openings, repertoires, middlegame and endgame positions, all counted", ins.lines === 5 && ins.openings === 4 && ins.reps === 2 && ins.mg === 4 && ins.eg === 2, ins);
const ih = ctx.LC145.insideHTML();
t("What's inside Pro: the sentence Kyenzo asked for", /5<\/b> opening lines in 4 openings and 2 repertoires \(White and Black\)/.test(ih) && /middlegame positions and how to play them/.test(ih));
t("estimate: nothing analysed = no line (never a number out of nothing)", ctx.LC145.gainLine() === "" && ctx.LC145.gainHTML() === "");

/* fixed translations of the automatic messages */
const files = fs.readdirSync(path.join(ROOT, "data/i18n/auto")).filter((f) => /\.json$/.test(f));
t("translations: 18 languages", files.length === 18, files);
let phOk = true, cnt = new Set();
files.forEach((f) => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, "data/i18n/auto", f), "utf8")); cnt.add(j.lines.length);
  j.lines.forEach(([en, tr]) => { const a = (en.match(/\{\w+\}/g) || []).sort().join(), b = (tr.match(/\{\w+\}/g) || []).sort().join(); if (a !== b || !tr.trim() || tr === en) phOk = false; }); });
t("translations: every line translated, every placeholder kept, the same lines in every language", phOk && cnt.size === 1);
const nl = JSON.parse(fs.readFileSync(path.join(ROOT, "data/i18n/auto/nl.json"), "utf8")).lines;
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TPL = nl.map(([en, tr]) => { const keys = []; const re = new RegExp("^" + reEsc(en.trim()).replace(/\\\{(\w+)\\\}/g, (m, k) => { keys.push(k); return "(.+?)"; }) + "$"); return { re, tr, keys }; });
const ap = ctx.LC146._t.tplApply;
t("translations: a fixed line", ap(TPL, "Open today's session") === "Open de sessie van vandaag");
t("translations: a line with placeholders keeps the person's own words", ap(TPL, "Training day. Today: Think on your leak, about 20 minutes.") === "Trainingsdag. Vandaag: Think on your leak, ongeveer 20 minuten.");
t("translations: the offer, with the weakness inside it in the same language (9.130.0)", ap(TPL, "What costs you the most right now: missing what their last move threatens.") === "Wat je nu het meest kost: niet zien wat hun laatste zet dreigt." && ap(TPL, "Your first month is €9.99 until 10 January, then €39 a month. Cancel any time.") === "Je eerste maand kost €9.99 tot en met 10 januari, daarna €39 per maand. Opzeggen kan altijd." && ap(TPL, "Your first month is €19.99, then €39 a month. Cancel any time.") === "Je eerste maand kost €19.99, daarna €39 per maand. Opzeggen kan altijd.");
{ /* every line of the road as the server writes it today (sql lc173, lc182) stands in the list, so nobody waits for a machine translation of it */
  const src = fs.readFileSync(path.join(ROOT, "sql/20261226110000_lc173_month_first.sql"), "utf8") + fs.readFileSync(path.join(ROOT, "sql/20261229130000_lc182_month_messages.sql"), "utf8");
  const en = new Set(nl.map((x) => x[0])), must = nl.slice(29).map((x) => x[0]).filter((x) => x.length > 60 && !/\{(a|b)\}/.test(x) && !/^Made from/.test(x));
  t("translations: the long lines of the road are the live texts, word for word", must.length >= 12 && must.every((x) => src.includes(x.replace(/'/g, "''"))) && en.size === nl.length, must.filter((x) => !src.includes(x.replace(/'/g, "''")))); }
t("translations: Kyenzo's own words are never in the list", ap(TPL, "hey man, how is it going?") === null);

/* LC148: the training days in their own calendar */
const cal = ctx.LC148._t.calendar({ days: [1, 3, 6], s: [{ title: "Think", min: 20 }, { title: "Theory", min: 25 }] }, new Date(2026, 11, 25, 12, 0));   /* Friday 25 December */
t("calendar: starts on the first coming training day at 19:00", /dates=20261226T190000\/20261226T192500/.test(cal.google), cal.google);
t("calendar: the picked days, twelve weeks", decodeURIComponent(cal.google).includes("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,SA;COUNT=36") && cal.ics.includes("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,SA;COUNT=36"));
t("calendar: the file is complete and opens the session", /^BEGIN:VCALENDAR\r\n/.test(cal.ics) && /END:VCALENDAR$/.test(cal.ics) && /app\.html#schedule/.test(cal.ics) && /TRIGGER:-PT10M/.test(cal.ics));
t("calendar: today counts only before seven in the evening", /dates=20261226T19/.test(ctx.LC148._t.calendar({ days: [6], s: [] }, new Date(2026, 11, 26, 18, 0)).google) && /dates=20270102T19/.test(ctx.LC148._t.calendar({ days: [6], s: [] }, new Date(2026, 11, 26, 20, 0)).google));
t("calendar: without days nothing", ctx.LC148._t.calendar({ days: [] }) === null && ctx.LC148._t.calendar(null) === null);

/* LC140: the name on both sites -> ask which one */
const lc140 = load("lc140.js");
t("LC140: one username field and the both-sites choice", /name="cc"/.test(lc140) && /data-lc140-both/.test(lc140) && /is on both sites\. Which one is you\?/.test(lc140) && /LC148\.demoLink\(\)/.test(lc140));
const m = /async function whichSite\(u\)\{[\s\S]*?\n  \}/.exec(lc140);
const ctx2 = { fetch: fetchStub, setTimeout, clearTimeout, AbortController, encodeURIComponent, Promise, String };
vm.createContext(ctx2);
vm.runInContext("const SITES={};" + m[0] + ";this.whichSite=whichSite;", ctx2);
(async () => {
  SITE_OK = { "api.chess.com/pub/player/anna": true, "lichess.org/api/user/anna": true };
  t("whichSite: on both sites = both", (await ctx2.whichSite("anna")) === "both");
  SITE_OK = { "lichess.org/api/user/bob": true };
  t("whichSite: only on Lichess = lichess", (await ctx2.whichSite("bob")) === "lichess");
  SITE_OK = {};
  t("whichSite: nowhere = Chess.com (as before; the review then says no games)", (await ctx2.whichSite("nobody_x")) === "chesscom");
  console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
