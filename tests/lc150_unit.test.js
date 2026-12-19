/* 9.115.0: the pure parts of LC150, the Content Studio: the three rankings, the name rule (anonymous unless allowed + ticked +
   Anonymize off), the expected gain, "before vs now", the Elo words (never "k"), the scenes (every format, every size, the
   EXAMPLE ribbon on examples, the estimate line next to a gain), the board on the scene (tap two squares, back / forward),
   the feedback question's rules, stage.html speaks the same channel.
   node tests/lc150_unit.test.js  (needs npm install in tests/ for chess.js) */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 400) : "")); } };
const Chess = require("./node_modules/chess.js").Chess;
const ROOT = path.join(__dirname, "..");
const store = {};
const ls = { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } };
const doc = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, body: { appendChild() {} } };
const ctx = { console, window: {}, document: doc, location: { hash: "" }, localStorage: ls, setTimeout, clearTimeout, setInterval, Date, Math, JSON, Chess, Promise,
  requestAnimationFrame: (f) => f(), cancelAnimationFrame() {}, deviceId: () => "dev-1", App: { access: { tier: "free" }, profile: {} },
  LC126: { _t: { boardSvg: (o) => '<svg data-fen="' + o.fen + '" data-from="' + (o.from || "") + '" data-bto="' + (o.bto || "") + '"></svg>' } } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc150.js"), "utf8") + "\n;this.LC150=LC150;", ctx);
const L = ctx.LC150, T = L._t;
const F1 = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3";
const big = { ref: "p:t:big", plan: { analysed: 40, wps: [{ k: "M", elo: 140, share: 0.5 }, { k: "S", elo: 90, share: 0.3 }], mistakes: [{ fen: F1, san: "Nf6", k: "M", ph: "opening" }, { fen: F1, san: "x", k: "S" }] }, first: { wps: [] }, recorded: [] };
const small = { ref: "p:t:small", plan: { analysed: 5, wps: [{ k: "C", elo: 20, share: 0.2 }], mistakes: [] }, recorded: [] };

/* ranking */
t("schedules: the biggest, clearest pain first", T.rank([small, big], "schedules")[0].ref === "p:t:big");
t("schedules: the reasons say why (leak, positions, share)", T.scoreSchedule(big).why.join("|") === "≈ 230 Elo leak|2 real positions|50 % on one letter|40 games", T.scoreSchedule(big).why);
const p1 = { ref: "u:1", start: 1200, now: 1330, days: 21, tier: "Pro", first: { wps: [{ k: "M" }, { k: "S" }] }, last: { wps: [{ k: "S" }] }, recorded: [] };
const p2 = { ref: "u:2", start: 1500, now: 1490, days: 60, tier: "Free", recorded: [] };
t("proof: a measured gain + a fixed Working Point + Pro beats a loss", T.rank([p2, p1], "proof").map((x) => x.ref).join() === "u:1,u:2" && T.scoreProof(p1).why.indexOf("1 Working Point fixed") >= 0, T.scoreProof(p1));
const f1 = { ref: "f:1", result: "I followed the training schedule for 2 weeks and gained 80 Elo.", rating: 5, quote_ok: true, recorded: [] }, f2 = { ref: "f:2", praise: "nice", rating: 3, recorded: [] };
t("feedback: a concrete result with a feature first", T.rank([f2, f1], "feedback")[0].ref === "f:1" && T.scoreFeedback(f1).why.indexOf("concrete result") >= 0);
t("recorded items leave the list unless asked", T.rank([Object.assign({}, big, { recorded: ["schedule"] })], "schedules").length === 0 && T.rank([Object.assign({}, big, { recorded: ["schedule"] })], "schedules", { recorded: true }).length === 1);
t("recorded in another format does not count", T.rank([Object.assign({}, big, { recorded: ["board"] })], "schedules").length === 1);
t("plan filter", T.rank([p1, p2], "proof", { tier: "pro" }).length === 1 && T.rank([p1, p2], "proof", { tier: "paid" }).length === 1 && T.rank([p1, p2], "proof", { tier: "free" })[0].ref === "u:2");

/* names */
const it = { ref: "p:t:x", names: { chess: "carla_c" } };
t("anonymous by default: Student #NNN, stable", /^Student #\d{3}$/.test(T.nameOf(it, { anon: true, showName: { "p:t:x": true } })) && T.nameOf(it, { anon: true }) === T.alias("p:t:x"));
t("the name only with Anonymize off AND ticked", T.nameOf(it, { anon: false, showName: { "p:t:x": true } }) === "carla_c" && T.nameOf(it, { anon: false, showName: {} }) !== "carla_c");
t("no permission = never a name, even ticked", /^Student #/.test(T.nameOf({ ref: "p:t:y", names: {} }, { anon: false, showName: { "p:t:y": true } })));

/* numbers */
t("Elo words, never shortened", T.elo(1480) === "1480 Elo" && T.delta(120) === "+120 Elo" && T.delta(-35) === "−35 Elo" && T.delta(0) === "±0 Elo" && T.elo(12000) === "12000 Elo");
t("expected gain: ~60 % of the leak, rounded to 10, capped at 400, 0 without a leak", T.potential(big.plan) === 140 && T.potential({ wps: [{ elo: 900 }] }) === 400 && T.potential({ wps: [] }) === 0);
const d = T.diffWps({ wps: [{ k: "C", share: 0.4 }, { k: "M", share: 0.5 }] }, { wps: [{ k: "M", share: 0.5 }, { k: "S", share: 0.3 }] });
t("before vs now: gone = fixed, still there, new", d.map((x) => x.k + ":" + x.st).join() === "C:fixed,M:still,S:new", d);
t("a share that fell by 60 %+ counts as fixed (part)", T.diffWps({ wps: [{ k: "M", share: 0.5 }] }, { wps: [{ k: "M", share: 0.1 }] })[0].st === "fixed");

/* scenes */
const sizes = Object.keys(T.SIZES);
let okAll = true;
for (const a of sizes) for (const mode of ["schedule", "diff", "board", "proof", "feedback"]) {
  const h = L.sceneHTML({ mode, aspect: a, who: "Student #123", rating: 1310, plan: big.plan, first: big.plan, mi: -1, gain: 140, start: 1200, now: 1330, days: 21, result: "gained 80 Elo", board: T.newBoard(F1, {}) });
  if (h.indexOf('class="lc150-scene a' + a + '"') < 0 || /could not be drawn/.test(h)) { okAll = false; console.log(a, mode, h.slice(0, 200)); }
}
t("every format draws in every size (9:16, 4:5, 1:1, 16:9)", okAll);
const sch = L.sceneHTML({ mode: "schedule", aspect: "916", who: "Student #123", rating: 1310, plan: big.plan, mi: -1, gain: 150 });
t("schedule overview: the gain line + the estimate line", /Estimated potential gain over 12 months with Pro/.test(sch) && /\+150 Elo/.test(sch) && /not a promise/.test(sch));
t("no gain = no gain line", !/potential gain/.test(L.sceneHTML({ mode: "schedule", aspect: "916", plan: { wps: [] }, mi: -1, gain: 0 })));
const B = T.newBoard(F1, { from: "g8", to: "f6", bfrom: "g7", bto: "g6", flip: true });
const mis = L.sceneHTML({ mode: "schedule", aspect: "916", who: "S", plan: big.plan, mi: 0, board: B });
t("a mistake: the board with its arrows, played vs better, the Alarm Signal, the Active Thought, where it is fixed", /data-from="g8"/.test(mis) && /You played Nf6/.test(mis) && /Alarm Signal/.test(mis) && /Active Thought/.test(mis) && /Where it is fixed/.test(mis) && /Fully covered in Pro/.test(mis));
t("the board is tappable: 64 squares, flipped for Black", (mis.match(/data-sq=/g) || []).length === 64 && mis.indexOf('<i data-sq="h1">') < mis.indexOf('<i data-sq="a8">'));
t("tap two squares plays the move", T.boardSq(B, "g7") && B.sel === "g7" && T.boardSq(B, "g6") && B.idx === 1 && B.sans[0] === "g6");
t("an empty square or the other side's piece does not select", T.boardSq(B, "e5") && B.sel === "");
t("back and forward", T.boardNav(B, "prev") && B.idx === 0 && T.boardNav(B, "next") && B.idx === 1 && !T.boardNav(B, "next"));
t("a new move in the middle cuts the old line", T.boardNav(B, "first") && T.boardMove(B, "d7", "d6") && B.sans.join() === "d6" && B.fens.length === 2);
t("the EXAMPLE ribbon on an example, never on real data", /EXAMPLE · not a real student/.test(L.sceneHTML({ mode: "feedback", aspect: "916", example: true, result: "x" })) && !/EXAMPLE/.test(L.sceneHTML({ mode: "feedback", aspect: "916", result: "x" })));
t("text is escaped", L.sceneHTML({ mode: "feedback", aspect: "916", who: "<b>x</b>", result: "<img src=x onerror=1>" }).indexOf("<img") < 0);
t("the proof scene: start → now, the delta, never 'k'", (() => { const h = L.sceneHTML({ mode: "proof", aspect: "916", who: "S", start: 1200, now: 1330, days: 21, site: "chesscom" }); return /1200 Elo → 1330 Elo/.test(h) && /\+130 Elo/.test(h) && /Chess\.com rating/.test(h) && !/\dk\b/.test(h); })());
const ex = T.examples();
t("examples: one per list, all marked", ["schedules", "proof", "feedback"].every((k) => ex[k].length === 1 && ex[k][0].example === true));
const ec = new ctx.Chess(ex.schedules[0].plan.mistakes[0].fen);
t("the example positions are legal and their moves too", ex.schedules[0].plan.mistakes.every((m) => { const c = new ctx.Chess(m.fen); return c.move({ from: m.from, to: m.to }) && new ctx.Chess(m.fen).move({ from: m.bfrom, to: m.bto }); }) && !!ec);

/* the feedback question */
const N = Date.now(), DAY = 864e5;
t("ask: not on the first day", !T.askDue({ first: N - 1000 }, "record", N));
t("ask: once a week at most", !T.askDue({ first: 1, last: N - 3 * DAY }, "record", N) && T.askDue({ first: 1, last: N - 8 * DAY }, "record", N));
t("ask: once per moment", !T.askDue({ first: 1, asked: { good_game: 1 } }, "good_game", N) && T.askDue({ first: 1, asked: { good_game: 1 } }, "schedule", N));
t("ask: not again within 30 days of an answer", !T.askDue({ first: 1, sent: N - 10 * DAY }, "schedule", N));
t("ask: unknown moments never", !T.askDue({ first: 1 }, "random", N));

/* the bus and stage.html */
const st = fs.readFileSync(path.join(ROOT, "stage.html"), "utf8");
t("stage.html listens on the same channel and fallback key", st.indexOf('"' + T.CH + '"') > 0 && st.indexOf('"' + T.LSK + '"') > 0 && /requestFullscreen/.test(st) && /obs/.test(st));
t("stage.html knows the same sizes", Object.keys(T.SIZES).every((k) => st.indexOf('"' + k + '":[' + T.SIZES[k].join(",") + "]") > 0));
t("stage.html loads no other script (nothing to break on Screen 2)", !/<script[^>]+src=/.test(st));
const sent = [];
ctx.BroadcastChannel = function () { this.postMessage = (m) => sent.push(m); };
T.busSend({ t: "scene", html: "<div></div>" });
t("the scene goes out on the channel AND the fallback", sent.length === 1 && sent[0].from === "studio" && JSON.parse(store[T.LSK]).id === sent[0].id);

/* 9.117.0: where they lose, how I help, the drawings */
const PL = { est: { est: 1310 }, analysed: 40, wps: [{ k: "C", elo: 90, share: 0.5 }], phases: [{ k: "opening", perGame: 0.7 }, { k: "middlegame", perGame: 2.1, worst: true }, { k: "endgame", perGame: 0.4 }],
  lost: { games: 40, lost: 17, by: { opening: 3, middlegame: 11, endgame: 3 }, most: "middlegame" }, letters: { M: 0.18, C: 0.48, T: 0 } };
const wh = T.whereOf(PL);
t("where: the lost games decide, in words", wh.most === "middlegame" && wh.line === "Loses most games in the middlegame: 11 of 17 lost games" && wh.trainer.h === "mg-lab", wh);
t("where: bars scaled to the biggest, the worst one hot", wh.rows.find((r) => r.k === "middlegame").frac === 1 && wh.rows.find((r) => r.k === "middlegame").hot && wh.rows.find((r) => r.k === "opening").frac < 0.3);
t("where: MSPC steps sorted, empty ones out", wh.letters.map((x) => x.k).join() === "C,M");
const wh2 = T.whereOf({ phases: [{ k: "endgame", perGame: 1.2 }, { k: "opening", perGame: 0.3 }] });
t("where: without results the mistakes per game decide (older snapshots)", wh2.most === "endgame" && /^Most mistakes in the endgame: 1.2 per game$/.test(wh2.line), wh2.line);
t("where: too little to say", T.whereOf({ lost: { games: 2, lost: 1, by: { opening: 1 }, most: "opening" } }).line === "" && T.whereOf(null).line === "");
const hp = T.helpOf({ plan: PL, gain: 140, rating: 1310 });
t("help: Free says the 3 positions a day; Pro starts with the weak phase", hp.free.some((x) => /3 positions a day/.test(x)) && /Middlegame Lab/.test(hp.pro[0]) && hp.pro.length <= 4, hp.pro);
t("help: the target is the estimate + the expectation, rounded to 50", hp.est === 1310 && hp.target === 1450, hp.target);
t("help: no estimate, no target", T.helpOf({ plan: {}, gain: 100 }).target === 0);
const L2 = []; T.toggleIn(L2, { f: "e2", t: "e4", c: "g" }); T.toggleIn(L2, { s: "d4", c: "g" });
t("draw: an arrow and a ring", L2.length === 2);
T.toggleIn(L2, { f: "e2", t: "e4", c: "r" });
t("draw: the same arrow in another colour is recoloured", L2.length === 2 && L2[0].c === "r");
T.toggleIn(L2, { f: "e2", t: "e4", c: "r" }); T.toggleIn(L2, { s: "d4", c: "g" });
t("draw: the same again takes it away", L2.length === 0);
t("draw: drawings belong to a position, not to the move counters", T.fk("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1") === "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3");

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
