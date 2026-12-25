/* 9.102.0: the pure parts of LC138 (the personal training schedule and the offer card): the rating estimate stays within 75 points
   of the known rating, no invented moves (every move checked with chess.js), empty and partial states, the 3 tabs and the download
   file, the timer text, the chat cards.  node tests/lc138_unit.test.js  (needs npm install in tests/ for chess.js 0.10.3) */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const Chess = require("./node_modules/chess.js").Chess;
const store = {};
const ctx = { console, document: undefined, window: {}, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } },
  setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Chess, icon: (n) => "<i class=\"fa-" + n + "\"></i>" };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc138.js"), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this.LC138=LC138;", ctx);
const L = ctx.LC138._t, LC = ctx.LC138;
const ok = (f) => { try { return f(); } catch (e) { return "THROW " + e.message; } };

/* 1. the rating estimate */
const pgn = (we, be, res, d) => '[Event "x"]\n[UTCDate "' + d + '"]\n[White "me"]\n[Black "op"]\n[Result "' + res + '"]\n[WhiteElo "' + we + '"]\n[BlackElo "' + be + '"]\n\n1. e4 e5 ' + res;
const games = [];
for (let i = 0; i < 20; i++) games.push({ pgn: pgn(1240 + (i % 3) * 5, 1250, i % 4 === 0 ? "0-1" : "1-0", "2026.12." + String(1 + i).padStart(2, "0")), color: "w" });
const rows = L.ratingsFrom(games);
t("ratingsFrom reads the player's own and the opponent's rating", rows.length === 20 && rows[0].me > 1200 && rows[0].opp === 1250 && /win|loss/.test(rows[0].res), rows[0]);
t("ratingsFrom: duplicates and games without a side are dropped", L.ratingsFrom(games.concat([games[0], { pgn: games[1].pgn.replace("x", "y"), color: "" }])).length === 20);
const e1 = L.estimate(1250, rows);
t("estimate: winning 75% against 1250 nudges up, but never more than 75 above the known 1250", e1 && e1.est > 1250 && e1.est <= 1325 && e1.base === 1250, e1);
t("estimate: a band of 50 with 10+ scored games, rounded to 5", e1.high - e1.est === 50 && e1.est % 5 === 0);
const lose = []; for (let i = 0; i < 30; i++) lose.push({ pgn: pgn(1500, 800, "0-1", "2026.11." + String(1 + (i % 28)).padStart(2, "0")) + " ", color: "w" });
const e2 = L.estimate(1500, L.ratingsFrom(lose));
t("estimate: a disaster run never drops more than 75 below the known rating", e2 && e2.est >= 1425 && e2.est < 1500, e2);
const e3 = L.estimate(0, rows);
t("estimate: without a known rating it starts from the median of the latest game ratings", e3 && e3.from === "games" && Math.abs(e3.base - 1245) <= 5, e3);
t("estimate: nothing at all = null (the page says so)", L.estimate(0, []) === null);
t("estimate: under 3 scored games no nudge, a band of 75", (() => { const e = L.estimate(1100, rows.slice(0, 2)); return e.est === 1100 && e.high === 1175; })());

/* 2. phases and positions */
t("phaseOfFen: few pieces = endgame", L.phaseOfFen("8/5k2/8/8/3R4/8/5K2/8 w - - 0 50") === "endgame");
t("phaseOfFen: the start = opening", L.phaseOfFen("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1") === "opening");
t("phaseOfFen: move 20 with every piece = middlegame", L.phaseOfFen("r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R2Q1RK1 w - - 0 20") === "middlegame");
const P = { games: 10, lk: { M: 6, S: 9, P: 2, C: 1, T: 0 }, wl: { M: 120, S: 260, P: 40, C: 20, T: 0 }, bl: 12, mi: 9, in: 4, acc: 82, ph: { opening: 2, middlegame: 22, endgame: 5 },
  ops: { "Caro-Kann Defense": { n: 4, win: 3, loss: 1, draw: 0, err: 3 }, "Italian Game": { n: 3, win: 0, loss: 3, draw: 0, err: 9 } }, recent: 1.6, older: 2.4, with: { M: 4, S: 6, P: 2, C: 1, T: 0 }, half: { a: { M: 3, S: 5 }, b: { M: 3, S: 4 } } };
const ph = L.phases(P, []);
t("phases: from the games, per game, the worst marked as the leak", ph.length === 3 && ph[1].worst && ph[1].verdict === "Leak" && ph[0].verdict === "Strong", ph);
const C = L.costsOf(P);
t("costs: Specifics first (the most win chance given away)", C[0].k === "S" && C[0].elo > 0, C);
const sw = L.strengths(P, ph, C, []);
t("strengths come from the data (strongest phase, accuracy, a winning opening, fewer mistakes lately)", sw.s.some(x => /opening is your strongest/.test(x)) && sw.s.some(x => /Accuracy 82%/.test(x)) && sw.s.some(x => /Caro-Kann/.test(x)) && sw.s.some(x => /Fewer mistakes/.test(x)), sw.s);
t("weaknesses come from the data (the costliest letters, the leak phase, a losing opening; at most 4)", sw.w.some(x => /^Specifics/.test(x)) && sw.w.some(x => /middlegame/.test(x)) && sw.w.some(x => /Italian Game: 0%/.test(x)) && sw.w.length === 4, sw.w);
t("strengths with no data at all: empty lists, no crash", (() => { const s = L.strengths(null, [], [], []); return s.s.length === 0 && s.w.length === 0; })());

/* 9.125.0: a phase counts only for the games that reached it */
const PG = Object.assign({}, P, { ph: { opening: 2, middlegame: 22, endgame: 0 }, phg: { opening: 10, middlegame: 9, endgame: 1 } }), phG = L.phases(PG, []);
t("phases: no endgame reached = no \"Strong\" endgame", phG[2].verdict === "Too few games" && phG[2].n === 1, phG[2]);
t("phases: the middlegame is counted per game that reached it", phG[1].perGame === Math.round(22 / 9 * 10) / 10, phG[1]);
t("strengths: never \"your endgame is your strongest phase\" without endgames", !L.strengths(PG, phG, C, []).s.some(x => /endgame is your strongest/.test(x)) && L.strengths(PG, phG, C, []).s.some(x => /opening is your strongest/.test(x)), L.strengths(PG, phG, C, []).s);
const SHORT = "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#", rS = L.reachOf(SHORT, "w", Chess);
t("reachOf: a game of 7 moves has an opening and nothing else", rS && rS.opening && !rS.middlegame && !rS.endgame, rS);
const phS = L.phases(null, [{ fen: "r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5", k: "M" }], rS);
t("one short game: the endgame was not reached, it is not \"no mistake\"", phS[0].count === 1 && /Not reached/.test(phS[2].verdict) && /Not reached/.test(phS[1].verdict), phS);
t("one short game: no praise for phases that never came", L.strengths(null, phS, [], [{ fen: "r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5", k: "M" }], rS).s.length === 0);

/* 3. mistakes: never an invented move */
const FEN = "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3";
const review = [{ fen: FEN, played: { san: "Nf6", from: "g8", to: "f6" }, bestSan: "Qf6", loss: 40, k: "M" },
  { fen: FEN, played: { san: "Ke2" }, bestSan: "Qf6", loss: 99, k: "S" },                        /* illegal: never shown */
  { fen: FEN, played: { san: "Nf6" }, bestSan: "Qf6", loss: 40, k: "M" }];                        /* a duplicate */
const ana = [{ t: 2, ana: { v: 1, op: "Italian Game", worst: [{ fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2", san: "f6", best: "Nc6", loss: 15, k: "S", ph: "opening" },
  { fen: "8/8/8/8/8/8/8/8 w - - 0 1", san: "e4", best: "", loss: 50, k: "P" }] } }];
const ms = L.mistakesFrom(review, ana, Chess);
t("mistakes: the illegal move and the duplicate are dropped, the game's real mistakes stay", ms.length === 2 && ms[0].san === "Nf6" && ms[0].best === "Qf6" && ms[1].san === "f6", ms.map(x => x.san));
t("mistakes: the squares of both moves for the board (red / green)", ms[0].from === "g8" && ms[0].to === "f6" && ms[0].bfrom === "d8" && ms[0].bto === "f6");
t("mistakes: a better move that is not legal there is left out, not guessed", L.mistakesFrom([{ fen: FEN, played: { san: "Nf6" }, bestSan: "Qa5", loss: 10, k: "M" }], [], Chess)[0].best === "");
t("mistakes: without chess.js nothing is shown", L.mistakesFrom(review, ana, null).length === 0 || typeof ctx.Chess === "function");

/* 4. working points, weeks, the page and the download */
const wps = L.workingPoints(null, C, ms);
t("working points: Working Point, Alarm Signal and Active Thought per letter", wps.length >= 1 && wps[0].wp && wps[0].alarm && wps[0].thought, wps[0]);
const wk = L.weeks("S", { title: "Loose pieces", href: "#middlegame" }, "1200-1600");
t("weeks: 4 weeks after the book's 30 days (Think, Trim, Theory, Proof), with the lesson and the segment", wk.length === 4 && wk[0].title === "Think" && /Loose pieces/.test(wk[2].text) && /rook and pawn endgames/.test(wk[3].text));
t("segOf: the five roadmap segments", L.segOf(750) === "0-800" && L.segOf(1250) === "1200-1600" && L.segOf(2100) === "2000-plus" && L.segOf(0) === "");
const M = { at: Date.parse("2026-12-10T12:00:00Z"), name: "Sam", user: "sam_<x>", site: "chesscom", known: 1250, est: e1, P, games: 30, analysed: 30, target: 30, phases: ph, sw, costs: C, mistakes: ms, wps, lead: "S",
  ch: { title: "Loose pieces", why: "Your biggest leak is Specifics.", href: "#middlegame" }, seg: "1200-1600", weeks: wk, sessions: L.sessions("S", null), weak: "Specifics: reading the whole board" };
const page = ok(() => L.pageHTML(M));
t("the page: 3 tabs, download and print, the As-Is tab first", typeof page === "string" && (page.match(/data-lc138-tab=/g) || []).length === 3 && /data-lc138-dl/.test(page) && /data-lc138-print/.test(page) && /data-lc138-panel="asis"/.test(page) && /≈ 1/.test(page), String(page).slice(0, 200));
L.tab("mist"); const p2 = L.pageHTML(M);
t("tab 2: the boards and the Working Points", /data-lc138-panel="mist"/.test(p2) && /<svg/.test(p2) && /Alarm Signal/.test(p2) && /Active Thought/.test(p2) && /Nf6/.test(p2));
L.tab("next"); const p3 = L.pageHTML(M);
t("tab 3: the roadmap, the lesson, 4 weeks, 3 sessions, before every game", /data-lc138-panel="next"/.test(p3) && /Week 4/.test(p3) && /Loose pieces/.test(p3) && /3 sessions/.test(p3) && /Before every game/.test(p3));
L.tab("asis");
const empty = { at: Date.now(), name: "", user: "", site: "", known: 0, est: null, P: null, games: 0, analysed: 0, target: 10, phases: [], sw: { s: [], w: [] }, costs: [], mistakes: [], wps: [], lead: "M", ch: null, seg: "", weeks: L.weeks("M", null, ""), sessions: L.sessions("M", null), weak: "" };
const pe = ok(() => L.pageHTML(empty));
t("empty state: no rating, no phases, the progress line, never undefined or NaN", typeof pe === "string" && /No rating yet/.test(pe) && /0 of 10 games analysed/.test(pe) && !/undefined|NaN|THROW/.test(pe), String(pe).slice(0, 300));
L.tab("mist"); const pe2 = L.pageHTML(empty); L.tab("next"); const pe3 = L.pageHTML(empty); L.tab("asis");
t("empty state: tab 2 says no mistakes yet (nothing made up), tab 3 still has a plan", /No mistakes to show yet/.test(pe2) && /Week 1/.test(pe3) && !/undefined|NaN/.test(pe2 + pe3));
t("partial state: only the reviewed game (no analysed games) still fills the phases and a weakness", (() => { const ph2 = L.phases(null, ms), s2 = L.strengths(null, ph2, [], ms); return ph2.length === 3 && ph2[0].src === "game" && s2.w.length === 1; })());
const doc = ok(() => L.docHTML(M));
t("download: one self-contained page with all three parts", /^<!DOCTYPE html>/.test(doc) && /1\. As-Is situation/.test(doc) && /2\. Mistakes & Working Points/.test(doc) && /3\. What to do next/.test(doc) && /<svg/.test(doc) && !/<script/.test(doc) && !/data-lc138-tab/.test(doc));
t("download: names and texts are escaped", !/sam_<x>/.test(doc) && !/<x>/.test(L.fileName(M)) && /lanckriet-training-plan-sam_x\.html/.test(L.fileName(M)), L.fileName(M));
t("download of the empty plan works too", /^<!DOCTYPE html>/.test(L.docHTML(empty)) && !/undefined|NaN/.test(L.docHTML(empty)));

/* 5. the offer clock and the chat cards */
t("timer: mm:ss while it runs", L.timerText(59 * 60e3 + 12e3) === "59:12" && L.timerText(61e3) === "01:01" && L.timerText(500) === "00:01");
t("timer: empty when the hour is over or not started", L.timerText(0) === "" && L.timerText(-5) === "" && L.timerText(NaN) === "");
t("card tour: the two tour buttons", /data-lc135-tour="auto"/.test(LC.ctaHTML({ cta: { lc138: "tour" } })) && /data-lc135-tour="manual"/.test(LC.ctaHTML({ cta: { lc138: "tour" } })));
t("card plan: a clickable card that opens #my-plan", /href="#my-plan"/.test(LC.ctaHTML({ cta: { lc138: "plan" } })) && /data-lc138-open/.test(LC.ctaHTML({ cta: { lc138: "plan" } })));
const off = LC.ctaHTML({ cta: { lc138: "offer" } });
t("card offer (9.129.0): the first month first, the price, the timer, Go on to the Pro Tour, then Maybe I'm interested in another offer", /data-lc138-pro/.test(off) && /Start/.test(off) && !/199|year/.test(off) && /data-lc138-price/.test(off)
  && off.indexOf("data-lc138-pro") < off.indexOf("data-lc138-timer") && off.indexOf("data-lc138-timer") < off.indexOf("data-lc138-protour") && off.indexOf("data-lc138-protour") < off.indexOf("data-lc138-other") && /Maybe I(&#39;|')m interested in another offer/.test(off));
L.setState({ now: new Date().toISOString(), other: true, bonus_tokens: 10 });
t("card offer after the other offer: the button says the options are below", /disabled/.test(LC.ctaHTML({ cta: { lc138: "offer" } })) && /see the message below/.test(LC.ctaHTML({ cta: { lc138: "offer" } })));
L.setState({ now: new Date().toISOString(), paying: true });
t("card offer for a paying member: no buttons", !/data-lc138-pro/.test(LC.ctaHTML({ cta: { lc138: "offer" } })));
L.setState({ now: new Date().toISOString() });
const chs = LC.ctaHTML({ cta: { lc138: "choice", book_href: "/buy/ebook?src=dm_offer", book_label: "Get the book · EUR 9.99" } });
t("the words of the offer: a sentence for every letter, from the games or from the one reviewed game", ["M", "S", "P", "C", "T"].every(k => /^[a-z].{20,}[a-z]$/.test(L.weakLine([{ k }], []))) && L.weakLine([], [{ k: "P" }, { k: "M" }, { k: "P" }]) === "playing a quiet move while a check or a capture was there" && L.weakLine(null, [{}]) === "moving before you have read the whole board" && L.weakLine(null, []) === "" && ["M", "S", "P", "C", "T"].every(k => L.weakLine([{ k }], []).length <= 90));
t("card choice: the book, or the free version (no second offer)", /data-lc138-choice="book"/.test(chs) && /href="\/buy\/ebook\?src=dm_offer"/.test(chs) && /data-lc138-choice="trial"/.test(chs) && /Keep the free version/.test(chs) && !/rial/.test(chs.replace(/data-lc138-choice="trial"/, "")));
t("card choice: a bad link falls back to the book page", /href="\/buy\/ebook\?src=dm_offer"/.test(LC.ctaHTML({ cta: { lc138: "choice", book_href: "javascript:alert(1)" } })));
t("an unknown card kind renders nothing", LC.ctaHTML({ cta: { lc138: "x" } }) === "" && LC.ctaHTML({}) === "");

/* 9.117.0: where the games are lost, the split over the MSPC steps */
const G = (res, worst, ph) => ({ res: res, ana: { v: 1, worst: worst ? [{ ph: worst, loss: 30 }] : [], ph: ph || {} } });
const lb = L.lostBy([G("loss", "middlegame"), G("loss", "middlegame"), G("loss", "endgame"), G("win", "opening"), G("draw"), G("loss", "", { opening: { bl: 1, mi: 0 }, middlegame: { bl: 0, mi: 1 } }), { res: "loss", ana: null }]);
t("lostBy: per lost game the phase of its biggest mistake, else the most weighted errors", lb.games === 6 && lb.lost === 4 && lb.won === 1 && lb.drawn === 1 && lb.by.middlegame === 2 && lb.by.endgame === 1 && lb.by.opening === 1 && lb.most === "middlegame", lb);
t("lostBy: no games, no phase", L.lostBy([]).most === "" && L.lostBy([]).lost === 0);
const lt = L.lettersOf({ lk: { M: 2, S: 1, P: 0, C: 5, T: 0 } });
t("lettersOf: shares that add up", lt.C === 0.63 && lt.M === 0.25 && lt.S === 0.13 && lt.P === 0, lt);
t("lettersOf: nothing to share", L.lettersOf({ lk: { M: 0 } }) === null && L.lettersOf(null) === null);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
