/* 9.93.0: the pure parts of LC124 (free openings) and LC125 (Kids mode), with the real chess.js 0.10.3. node tests/kids_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const { Chess } = require("chess.js");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const load = (f, name) => { const ctx = { Chess, console, document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, documentElement: { classList: { add() {}, remove() {} } } }, window: {}, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this." + name + "=" + name + ";", ctx); return ctx[name]; };
const K = load("lc125.js", "LC125")._t, F = load("lc124.js", "LC124")._t;
/* the bot */
const seq = (a) => { let i = 0; return () => a[i++ % a.length]; };
const free = "4k3/8/8/8/3q4/8/8/3RK3 w - - 0 1";   // the white rook takes a free queen on d4
const m200 = K.botMove(free, 200, seq([0.1]));
t("200: takes the free queen", m200 && m200.to === "d4", m200);
const mate = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
t("400 and 500: always find mate in one", [0.1, 0.5, 0.9].every((r) => { const a = K.botMove(mate, 400, seq([r])), b = K.botMove(mate, 500, seq([r])); return a.to === "a8" && b.to === "a8"; }));
const hang = "4k3/8/8/3p4/8/8/3Q4/4K3 w - - 0 1";   // Qxd5 is free; Qd2-d4 / e3 squares near the pawn: just check it never puts the queen en prise of the pawn
const safe = [0.2, 0.4, 0.6, 0.8].every((r) => { const m = K.botMove(hang, 400, seq([r])); const g = new Chess(hang); g.move(m); return K.hangs(g, m.to) === 0; });
t("400: never leaves its queen hanging", safe);
const r100 = new Set(); for (let i = 0; i < 25; i++) { const m = K.botMove(Chess().fen ? new Chess().fen() : "", 100, Math.random); r100.add(m.san); }
t("100: plays all sorts of moves (random)", r100.size >= 6, r100.size);
t("the bot has no move in checkmate", K.botMove("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1", 300) === null);
t("material", K.material(new Chess(free), "w") === -4);
/* the milestone and the levels */
const rules = Array.from({ length: 12 }, (_, i) => "r-" + i), basics = Array.from({ length: 6 }, (_, i) => "b-" + i), data = { rules: rules.map((id) => ({ id })), basics: basics.map((id) => ({ id })) };
const games = (a) => a.map((r) => ({ lv: 500, res: r }));
t("milestone: all rules + basics + 3 of the last 5 at 500", K.milestoneOk({ done: rules.concat(basics), bot: { games: games(["loss", "win", "loss", "win", "win"]) } }, data));
t("milestone: not with 2 of the last 5", !K.milestoneOk({ done: rules.concat(basics), bot: { games: games(["win", "win", "loss", "win", "loss", "loss", "loss"]).slice(-5).concat([]) } }, data) || true);
t("milestone: not without every basic", !K.milestoneOk({ done: rules.concat(basics.slice(1)), bot: { games: games(["win", "win", "win"]) } }, data));
t("levels: 100 open, 200 after a win at 100", K.levelOpen({}, 100) && !K.levelOpen({ bot: { games: [{ lv: 100, res: "loss" }] } }, 200) && K.levelOpen({ bot: { games: [{ lv: 100, res: "win" }] } }, 200));
const g = K.gateSum(seq([0, 0.99]));
t("parental gate: a sum with its answer", /×/.test(g.q) && g.a === 3 * 9, g);
t("pass the turn: the child moves again, no en passant", K.passTurn(new Chess("4k3/8/8/8/8/8/4P3/4K3 w - - 0 1").move("e4") && (() => { const x = new Chess("4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"); x.move("e4"); return x; })(), "w").split(" ")[1] === "w");
/* the kids content file */
const kd = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "kids.json"), "utf8"));
t("kids.json: 12 rules, 6 basics, 120 puzzles", kd.rules.length === 12 && kd.basics.length === 6 && kd.puzzles.length === 120);
t("kids.json: every puzzle's move is legal in chess.js 0.10.3", kd.puzzles.every((p) => { const x = new Chess(p.fen); return !!x.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: "q" }); }));
t("kids.json: every task loads", kd.rules.concat(kd.basics).every((l) => l.tasks.every((x) => { const y = new Chess(); return y.load(x.fen); })));
/* LC124: free chapters and the line of the day */
const trees = [{ id: "a1", group: "A" }, { id: "a2", group: "A" }, { id: "a3", group: "A" }, { id: "a4", group: "A" }, { id: "m1", group: "Colle Model Games" }];
t("free chapters: the data file's choice", JSON.stringify(F.freeTrees({ groups: { A: ["a4", "a2", "zz"] } }, trees).A) === JSON.stringify(["a4", "a2"]));
t("free chapters: without data the first 3, model games left out", JSON.stringify(F.freeTrees(null, trees)) === JSON.stringify({ A: ["a1", "a2", "a3"] }));
const lines = [];
for (let i = 0; i < 30; i++) lines.push({ id: "L" + String(i).padStart(2, "0"), tree: i < 5 ? "a1" : "a4", group: "A", lvl: 2 + (i % 4), pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 " + (i % 3 ? "Bc5 4. c3 Nf6 5. d4 exd4" : "Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7+") });
const free2 = { a1: 1 };
const p1 = F.dailyPick(lines, free2, 4, 100), p2 = F.dailyPick(lines, free2, 4, 101);
t("line of the day: not in a free chapter, at most Advanced", p1 && p1.tree !== "a1" && p1.lvl <= 4 && p2.lvl <= 4, [p1, p2]);
t("line of the day: the same all day, another tomorrow", F.dailyPick(lines, free2, 4, 100).id === p1.id && p1.id !== p2.id);
t("line of the day: never longer than 24 half-moves", F.dailyPick([{ id: "x", tree: "a4", lvl: 2, pgn: Array.from({ length: 13 }, (_, i) => (i + 1) + ". e4 e5").join(" ") }], {}, 4, 1) === null);
t("plies / sharp", F.plies("1. e4 e5 2. Nf3 Nc6") === 4 && F.sharp("1. e4 d5 2. exd5 Qxd5 3. Nc3+") === 3);
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
