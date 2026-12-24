/* 9.125.0: the line player (LC158): the positions it shows are the positions the coach (LC83) talks about.
   node tests/lc158_unit.test.js  (needs npm install in tests/ for chess.js 0.10.3) */
const fs = require("fs"), vm = require("vm"), path = require("path"), Chess = require("./node_modules/chess.js").Chess;
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 500) : "")); } };
const ctx = { console, Chess, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}, createElement() { return {}; }, head: { appendChild() {} } },
  navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => d, set() {} }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { return null; }, setItem() {} }, icon: (n) => '<i class="fa-' + n + '"></i>' };
ctx.window = ctx; vm.createContext(ctx);
const src = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
vm.runInContext(src("lc83.js") + "\n" + src("lc158.js") + ";this.LC83=LC83;this.LC158=LC158;", ctx);
const L = ctx.LC158, C = ctx.LC83;
const NG4 = { fen: "2r2r2/1bq1bpk1/p4n2/1p3R2/3P4/P1NQ4/1PB3PP/R5K1 b - - 0 22", color: "b", played: { from: "f6", to: "g4" }, bestUci: "f8h8", bestPv: ["f8h8", "h2h3", "c8g8"], replyUci: "f5f7", replyPv: ["f5f7", "f8f7", "d3h7", "g7f8", "h7h8"], replyMate: 3, evBefore: 286, evAfter: -9997 };
const d = C.diagnose(NG4), l = L.linesOf(d, { from: "f6", to: "g4" });
t("the bad line starts with the move that was played and ends where the point is: mate", l.bad.join(" ") === "f6g4 f5f7 f8f7 d3h7 g7f8 h7h8", l);
t("the good line starts with the better move", l.good[0] === "f8h8", l);
const f = L.frames(NG4.fen, l.bad);
t("frames: every position on the way with its move number", f.length === 6 && f[0].label === "22...Ng4" && f[1].label === "23.Rxf7+" && f[5].label === "25.Qh8#", f.map((x) => x.label));
t("frames: the last position is checkmate", (() => { const g = new Chess(f[5].fen); return g.in_checkmate(); })());
t("frames: an impossible move stops the line, never an error", L.frames(NG4.fen, ["f6g4", "a1a8", "f8f7"]).length === 1 && L.frames("x", ["e2e4"]).length === 0);
const h = L.bar(d, { fen: NG4.fen, flip: true, played: "f6g4" });
t("bar: both buttons, big enough to read, the step line hidden until a tap", / What happens</.test(h) && / The better move</.test(h) && /class="lc158-s" hidden/.test(h));
t("bar: the end of each line in words", /Checkmate\./.test(h) && /Stockfish’s line stops/.test(h), h.slice(0, 700));
t("bar: the better line ends with what you keep", L._t.endOf({ state: "You were winning; after this move you are a bit worse.", line: {} }, "good") === "You stay winning." && L._t.endOf({ state: "You were a bit worse; after this move you are lost.", line: {} }, "good") === "Here Stockfish’s line stops.");
t("bar: the board is turned to the player's side", /&quot;flip&quot;:true/.test(h));
t("bar: no lines = no buttons", L.bar({ line: {} }, { fen: NG4.fen }) === "" && L.bar(null, {}) === "");
const only = L.bar({ line: { refU: [], bestU: ["f8h8"], bestN: 1 } }, { fen: NG4.fen, played: "f6g4" });
t("bar: only the better move known = one button", !/ What happens</.test(only) && / The better move</.test(only));
/* every mistake of the truth set can be played out: the frames follow the coach's own lines */
const S = JSON.parse(src("tests/fixtures/coach/mistakes.json")); let ok = 0, lines = 0;
S.forEach((p) => { const x = C.diagnose({ fen: p.fen, color: p.side, played: { from: p.played.slice(0, 2), to: p.played.slice(2, 4), promotion: p.played[4] || "q" }, bestUci: p.best, replyUci: (p.reply || [])[0] || "", bestPv: p.line, replyPv: p.reply, evBefore: p.eval_before, evAfter: p.eval_after, replyMate: p.mate_after != null ? (p.side === "w" ? -1 : 1) * p.mate_after : null });
  const q = L.linesOf(x, p.played), a = L.frames(p.fen, q.bad), b = L.frames(p.fen, q.good); lines++; if (a.length === q.bad.length && b.length === q.good.length && a.length >= 2 && b.length >= 1) ok++; });
t("all " + lines + " mistakes of the truth set can be played out on the board", ok === lines, [ok, lines]);
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
