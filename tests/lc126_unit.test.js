/* 9.94.0: the pure parts of LC126 (funnel, framework, training), LC127 (endgames on the clock) and LC128 (money), with the real
   chess.js 0.10.3. node tests/lc126_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const { Chess } = require("chess.js");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const APP = fs.readFileSync(path.join(__dirname, "..", "app.html"), "utf8");
const PIECE_SVG = vm.runInNewContext("(" + APP.slice(APP.indexOf("const PIECE_SVG=") + 16, APP.indexOf("};", APP.indexOf("const PIECE_SVG=")) + 1) + ")");
const load = (f, name, extra) => { const ctx = Object.assign({ Chess, PIECE_SVG, console, document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, documentElement: { classList: { add() {}, remove() {} } } }, window: {},
    localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON }, extra || {});
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this." + name + "=" + name + ";", ctx); return ctx[name]; };
const A = load("lc126.js", "LC126")._t, B = load("lc127.js", "LC127")._t, C = load("lc128.js", "LC128")._t;
const content = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "content.json"), "utf8"));

/* Elo cost */
t("eloCost: 0 -> 0, 10 % a game -> 35, 35 % -> 120, capped at 400", A.eloCost(0) === 0 && A.eloCost(10) === 35 && A.eloCost(35) === 120 && A.eloCost(500) === 345 && A.eloCost(1e9) <= 400, [A.eloCost(10), A.eloCost(35), A.eloCost(500)]);
const P = { games: 10, wl: { M: 300, S: 80, P: 0, C: 20, T: 0 }, lk: { M: 9, S: 3, P: 0, C: 1, T: 0 } };
const c = A.costs(P);
t("costs: the biggest leak first, letters without loss left out", c.map((x) => x.k).join("") === "MSC" && c[0].elo === A.eloCost(30) && c[0].perGame === 30, c);
t("costs: old summaries without wl use lk", A.costs({ games: 4, lk: { M: 4, S: 0, P: 0, C: 0, T: 0 } })[0].perGame === 15);
/* one chapter */
const L = { mgthemes: content.mgthemes || content.lists && content.lists.mgthemes || [], egthemes: content.egthemes || content.lists && content.lists.egthemes || [] };
const ids = new Set(L.mgthemes.map((x) => x.id));
t("every lesson id of the table exists in the middlegame course", Object.values(A.MG).every((l) => l.every((id) => ids.has(id))), Object.values(A.MG).flat().filter((id) => !ids.has(id)));
const ch = A.chapterFor("M", 900, "", L), ch2 = A.chapterFor("M", 1700, "", L);
t("chapterFor: M at 900 = The Blunder Check, at 1700 = Prophylaxis", ch.id === "mgt-ch_t0_01" && /Blunder Check/.test(ch.title) && ch2.id === "mgt-ch_t2_01", [ch.id, ch2.id]);
t("chapterFor: the clock -> the premove trainer", A.chapterFor("T", 1200, "", L).href === "#premove");
const che = A.chapterFor("S", 1300, "endgame", L);
t("chapterFor: an endgame leak -> an endgame lesson", che.kind === "eg" && che.href === "#endgame" && !!che.title, che);
/* the opening exit */
const mk = (id, side, lines) => { const idx = {}, root = { kids: [] }; lines.forEach((ln) => { let n = root, p = ""; ln.split(" ").forEach((s) => { p = p ? p + " " + s : s; let k = n.kids.find((x) => x.san === s); if (!k) { k = { san: s, kids: [] }; n.kids.push(k); idx[p] = k; } n = k; }); }); return { id, side, group: "Caro-Kann", title: "Advance", root, idx }; };
const tr = [mk("caro-adv", "b", ["e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5"]), mk("white-x", "w", ["e4 e5 Nf3"])];
const sans = ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "Nd7", "O-O"];
const ex = A.openingExit(sans, "b", tr, (s) => s.replace(/[+#!?]+$/, ""));
t("openingExit: Black left at 5...Nd7, the course plays 5...c5", ex && ex.mine && ex.no === 5 && ex.label === "5..." && ex.played === "Nd7" && ex.course.join() === "c5", ex);
const ex2 = A.openingExit(["e4", "c6", "d4", "d5", "Nc3"], "b", tr);
t("openingExit: the opponent left first (3.Nc3)", ex2 && !ex2.mine && ex2.played === "Nc3" && ex2.no === 3, ex2);
t("openingExit: under 4 plies in the course = nothing", A.openingExit(["e4", "c6", "Nf3"], "b", tr) === null);
t("openingExit: only courses of the player's side", A.openingExit(sans, "w", tr) === null);
const line = A.exitLine(ex, [{ id: "l1", tree: "caro-adv", lvl: 3, treePath: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5" }, { id: "l0", tree: "caro-adv", lvl: 2, treePath: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Nc3" }, { id: "x", tree: "other", lvl: 1, treePath: "e4" }]);
t("exitLine: the lowest level line through the course's move", line && line.id === "l0", line);
/* the schedule */
const pl = A.planFor({ k: "P", text: "Missing tactics" }, { title: "Core Tactical Patterns", href: "#middlegame" }, [6, 1, 3]);
t("planFor: three sessions on the picked days, sorted", pl.days.join() === "1,3,6" && pl.s.length === 3 && /Priorities/.test(pl.s[0].title) && /Core Tactical/.test(pl.s[1].title));
t("sessionOn: Monday = A, Tuesday = none", A.sessionOn(pl, "2026-12-07T10:00:00").id === "A" && A.sessionOn(pl, "2026-12-08T10:00:00") === null);
t("planLine", A.planLine(pl) === "Mon Think, Wed Theory, Sat Play and review", A.planLine(pl));
/* cards */
const fen = "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
const card = A.cardOf({ fen, no: 4, played: { san: "Qxf7+", from: "h5", to: "f7" }, bestUci: "d2d3", bestSan: "d3", text: "x" }, "w");
t("cardOf: the squares of the played and the better move", card.from === "h5" && card.bto === "d3" && card.title === "Move 4: Qxf7+ · better: d3", card);
t("bestOf: the biggest loss", A.bestOf([{ fen, loss: 200 }, { fen, loss: 500 }, { loss: 900 }]).loss === 500);
const cw = A.cardOfWorst({ i: 6, san: "Qxf7+", best: "d3", k: "M", cls: "blunder", fen }, {});
t("cardOfWorst: squares from SAN, move number, text", cw.from === "h5" && cw.to === "f7" && cw.bfrom === "d2" && cw.no === 4 && /blunder on Move/.test(cw.text), cw);
const svg = A.boardSvg({ fen, from: "h5", to: "f7", bfrom: "d2", bto: "d3", flip: false, size: 400 });
t("boardSvg: 64 squares, 32 pieces, the red and the green arrow", (svg.match(/<rect /g) || []).length === 68 && (svg.match(/<g transform/g) || []).length === 32 && /#ef4444/.test(svg) && /#22c55e/.test(svg));
t("boardSvg: showBest false hides the better move (the card before they try)", !/#22c55e"/.test(A.boardSvg({ fen, from: "h5", to: "f7", bfrom: "d2", bto: "d3", showBest: false }).replace(/<rect[^>]*>/g, "")));
t("boardSvg: a bad FEN = nothing", A.boardSvg({ fen: "nope" }) === null);
/* progress windows */
const now = Date.parse("2026-12-08T12:00:00Z"), day = 864e5;
const g = (d, bl, mi, acc) => ({ t: now - d * day, ana: { v: 1, bl, mi, acc } });
const W = A.windowStats([g(1, 1, 1, 80), g(3, 0, 1, 84), g(9, 3, 2, 70), g(10, 2, 2, 72)], { "2026-12-01": 1000, "2026-12-08": 1600 }, { "2026-12-01": 1150, "2026-12-08": 1190 }, { done: { "2026-12-07": "A", "2026-12-05": "B", "2026-11-20": "C" } }, 7, now);
t("windowStats: this week vs the week before", W.games === 2 && W.prevGames === 2 && W.err === 1.5 && W.prevErr === 4.5 && W.acc === 82 && W.xp === 600 && W.elo === 40 && W.sessions === 2 && W.target === 3, W);
/* the note after a game */
const pgn = '[White "Bob"]\n[Black "Anna"]\n\n1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 Nd7 6. O-O *';
const n1 = A.noteOf({ id: "cc:1", t: Date.now() - 3600e3, pgn, color: "b", opp: "Bob", res: "loss", ana: { v: 1, worst: [{ i: 9, san: "Nd7", best: "c5", k: "S", cls: "blunder" }] } });
t("noteOf: a loss says why, with the move and its number (9.113.0)", n1 && n1.kind === "move" && /^You lost because of move 5\.\.\.Nd7 \(a blunder on Specifics\): c5 was better\. Fix it in today\'s puzzle\./.test(n1.text), n1);
t("noteOf: an old game (bulk import) gives no note", A.noteOf({ id: "x", t: Date.now() - 10 * day, pgn, ana: { v: 1, worst: [{ i: 9, san: "Nd7", cls: "blunder" }] } }) === null);
/* LC127 */
t("secondsFor: 60 s under 1000, then 45 / 35 / 25 / 20", [0, 999, 1000, 1400, 1800, 2200].map(B.secondsFor).join() === "60,60,45,35,25,20");
let okF = true, bad = [];
B.EG.forEach((e) => e.fens.forEach((f) => { const x = new Chess(); if (!x.load(f) || x.game_over() || x.turn() !== "w" || x.in_check()) { okF = false; bad.push(f); } }));
t("every endgame start is legal, White to move, not over, no check", okF, bad);
t("six endgames, each with its technique and its premove rules", B.EG.length === 6 && B.EG.every((e) => e.how.length >= 2 && e.pre.length >= 2));
const hangF = "8/8/8/8/3k4/3Q4/8/7K b - - 0 1";
t("defend: takes a queen you leave hanging", (() => { const m = B.defend(hangF, () => 0.5); return m && m.to === "d3"; })());
t("defend: never takes a defended piece over running", (() => { const m = B.defend("8/8/8/8/3k4/3Q4/4K3/8 b - - 0 1", () => 0.5); return m && m.to !== "d3"; })());
t("defend: always a legal move, none in mate", (() => { for (const f of ["4k3/8/4K3/8/8/8/8/7Q b - - 0 1", "8/8/8/4k3/8/8/8/3QK3 b - - 0 1"]) { const m = B.defend(f, Math.random); const x = new Chess(f); if (!m || !x.move(m)) return false; } return B.defend("4k3/4Q3/4K3/8/8/8/8/8 b - - 0 1") === null; })());
t("pieces: counts the attacker's pieces", B.pieces("8/8/8/8/3k4/3Q4/8/R6K w - - 0 1", "w") === 2);
/* the defence runs to the centre: from a8 it goes to b7, not a7 */
t("defend: keeps away from the edge (a8 -> b7)", [0.1, 0.5, 0.9].every((r) => { const m = B.defend("k7/8/8/8/8/8/7Q/4K3 b - - 0 1", () => r); return m && m.to === "b7"; }));
/* LC128 */
const an = C.anchor(19950);
t("anchor: EUR 199.50 a year = EUR 16.63 a month = EUR 3.84 a week, a coach hour EUR 80", an.month === 1663 && an.week === 384 && an.coach === 8000, an);
t("offerFor: price -> yearly, time -> schedule, progress -> Kyenzo, every reason has one", C.offerFor("price").href === "#upgrades" && C.offerFor("time").href === "#schedule" && C.offerFor("progress").href === "#coach-chat" && C.REASONS.every((r) => C.offerFor(r[0])));
t("the GPS table: 7 rows, engine review only the first", C.GPS.length === 7 && C.GPS.filter((r) => r[1] === "✓").length === 1);
console.log("RESULT " + pass + " passed " + fail + " failed"); process.exit(fail ? 1 : 0);
