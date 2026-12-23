/* 9.125.0: every explanation of the coach (LC83.diagnose) for a set of real mistakes, as JSON for tests/coach_truth.test.py.
   The set: positions from Kyenzo's own games where a move lost a pawn or more, with Stockfish's two lines (moves only, no names).
   node tests/coach_truth_run.js [mistakes.json] [out.json]   (needs npm install in tests/ for chess.js 0.10.3) */
const fs = require("fs"), vm = require("vm"), path = require("path"), Chess = require("./node_modules/chess.js").Chess;
const store = {}, ctx = { console, Chess, setTimeout, clearTimeout, Date, Math, JSON, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} },
  navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => (k in store ? store[k] : d), set(k, v) { store[k] = v; } }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { return null; }, setItem() {} } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc83.js"), "utf8") + ";this.LC83=LC83;", ctx);
const S = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, "fixtures/coach/mistakes.json"), "utf8")), out = [];
S.forEach((p, i) => {
  const r = { fen: p.fen, color: p.side, played: { from: p.played.slice(0, 2), to: p.played.slice(2, 4), promotion: p.played[4] || "q" }, bestUci: p.best, replyUci: (p.reply || [])[0] || "", bestPv: p.line, replyPv: p.reply,
    prevFen: p.prev_fen || null, oppUci: p.prev || null, evBefore: p.eval_before, evAfter: p.eval_after, replyMate: p.mate_after != null ? (p.side === "w" ? -1 : 1) * p.mate_after : null };
  const d = ctx.LC83.diagnose(r);
  out.push({ i, p, d: d ? { id: d.id, k: d.k, what: d.what, error: d.error, better: d.better, why: d.why, say: d.alarm.say, ask: d.ask, state: d.state, blind: d.blind ? d.blind.text : "" } : null });
});
fs.writeFileSync(process.argv[3] || "/dev/stdout", JSON.stringify(out));
