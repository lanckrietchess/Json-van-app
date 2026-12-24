/* 9.125.0: the example review on the landing page (index.html, between the markers @@example).
   One real mistake of Kyenzo (his own public game, 680 Elo; no opponent name), explained by the SAME coach as in the app: every sentence of the
   four steps comes from lc83.js (LC83.diagnose), so the page never promises a review that the app does not write. The moves of both lines are
   checked with chess.js, and the pieces are the app's own drawings (PIECE_SVG in app.html).
     cd tests && npm install && cd .. && node tools/landing_example.mjs          prints what it would write
     node tools/landing_example.mjs --write                                      writes it into index.html
   Run it again after a change in lc83.js's wording. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { Chess } = createRequire(path.join(ROOT, "tests", "x.js"))("chess.js");

/* the mistake: moves and evaluations from tools/master_games.py (Stockfish), game 101469302636, half-move 23 */
const X = {
  fen: "r3kb1r/1p1b1ppp/p3p3/2ppPnB1/3P4/P1N2N2/1qPQ1PPP/R4RK1 w kq - 2 12", prevFen: "r3kb1r/1p1bnppp/p3p3/2ppP1B1/3P4/P1N2N2/1qPQ1PPP/R4RK1 b kq - 1 11",
  prev: "e7f5", side: "w", rating: 680, no: 12, played: "c3a4", best: "f1b1", before: 424, after: -378,
  line: ["f1b1", "b2b1", "a1b1", "h7h6", "g5e3", "a8c8", "c3e2", "d7b5", "g2g4", "f5e3", "d2e3"],
  reply: ["d7a4", "f1b1", "b2c2", "d2a5", "a4c6", "a3a4", "h7h6", "b1c1", "c2e4", "c1e1", "e4d3", "e1d1"]
};
/* what the board plays, and one plain line per move (checked below: every move is legal and is the engine's own) */
const PLAY = {
  bad: [["c3a4", "12.Na4?? It attacks the queen on b2. But look who sees a4."], ["d7a4", "12...Bxa4. Their bishop takes the knight, and nothing takes back."]],
  good: [["f1b1", "12.Rfb1! The rook attacks the queen, and she has no safe square."], ["b2b1", "12...Qxb1+. The most they can get for her is a rook."], ["a1b1", "13.Rxb1. A whole queen for one rook."]]
};

const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || "q" });
const die = m => { console.error("landing_example: " + m); process.exit(1); };

for (const k of ["bad", "good"]) {
  const c = new Chess(); if (!c.load(X.fen)) die("bad FEN");
  const want = k === "bad" ? [X.played].concat(X.reply) : X.line;
  PLAY[k].forEach(([u, say], i) => {
    if (want[i] !== u) die(k + " move " + (i + 1) + " is not the engine's");
    const m = c.move(mv(u)); if (!m) die("illegal " + u);
    if (say.indexOf(m.san) < 0) die("the caption of " + u + " does not name " + m.san);
  });
}

/* the coach's own words */
const store = {}, ctx = { console, Chess, setTimeout, clearTimeout, Date, Math, JSON, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} }, navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => k in store ? store[k] : d, set(k, v) { store[k] = v; } }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { return null; }, setItem() {} } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc83.js"), "utf8") + ";this.LC83=LC83;", ctx);
const d = ctx.LC83.diagnose({ fen: X.fen, color: X.side, played: mv(X.played), bestUci: X.best, bestPv: X.line, replyUci: X.reply[0], replyPv: X.reply, prevFen: X.prevFen, oppUci: X.prev, evBefore: X.before, evAfter: X.after });
if (!d || !d.what || !d.better || !d.ask || !d.wp) die("the coach has no full answer for this position");

/* the board: squares, pieces (one drawing per kind, used again), arrows */
const app = fs.readFileSync(path.join(ROOT, "app.html"), "utf8");
const at = app.indexOf("const PIECE_SVG={"); if (at < 0) die("PIECE_SVG not found in app.html");
const src = app.slice(at, app.indexOf("};", at) + 1).replace("const PIECE_SVG=", "");
const PIECE = vm.runInNewContext("(" + src + ")");
const board = new Chess(X.fen).board(), used = {}, list = [];
board.forEach((row, r) => row.forEach((p, f) => { if (!p) return; const k = p.color + p.type.toUpperCase(); used[k] = 1; list.push([k, "abcdefgh"[f] + (8 - r)]); }));
const sym = Object.keys(used).map(k => '<symbol id="ex-' + k + '" viewBox="0 0 45 45">' + PIECE[k].replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "") + "</symbol>").join("");
let sq = ""; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((r + f) % 2) sq += "M" + f + " " + r + "h1v1h-1z";
const xy = q => [("abcdefgh".indexOf(q[0]) + .5), (8 - q[1] + .5)];
const arrow = (u, col, k, hide) => { const a = xy(u.slice(0, 2)), b = xy(u.slice(2, 4)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, ex = b[0] - ux * .32, ey = b[1] - uy * .32, n = v => v.toFixed(2);
  return '<g data-ex-ar="' + k + '"' + (hide ? ' style="display:none"' : "") + '><path d="M' + n(a[0]) + " " + n(a[1]) + "L" + n(ex) + " " + n(ey) + '" stroke="' + col + '" stroke-width=".15" stroke-linecap="round" opacity=".85"/><path d="M' + n(b[0]) + " " + n(b[1]) + "L" + n(ex - ux * .12 - uy * .2) + " " + n(ey - uy * .12 + ux * .2) + "L" + n(ex - ux * .12 + uy * .2) + " " + n(ey - uy * .12 - ux * .2) + 'Z" fill="' + col + '"/></g>'; };
const pc = list.map(([k, q]) => '<i class="ex-p" data-o="' + q + '" data-q="' + q + '" style="left:' + ("abcdefgh".indexOf(q[0]) * 12.5) + "%;top:" + ((8 - q[1]) * 12.5) + '%"><svg viewBox="0 0 45 45"><use href="#ex-' + k + '"/></svg></i>').join("");
const cp = v => (v > 0 ? "+" : "−") + (Math.abs(v) / 100).toFixed(1);
const data = JSON.stringify({ bad: PLAY.bad.map(x => ({ m: x[0], s: x[1] })), good: PLAY.good.map(x => ({ m: x[0], s: x[1] })) }).replace(/</g, "\\u003c");

const html = `<section data-cms-sec="example" id="example" class="alt" aria-labelledby="h-example">
  <div class="wrap">
    <span data-cms="example.1" class="eyebrow">This is what you get first</span>
    <h2 data-cms="example.2" id="h-example">The move that lost your game, explained so you see it next time.</h2>
    <p data-cms="example.3" class="lead">Your free review opens your last lost game at your biggest mistake. This one is mine: I was rated ${X.rating}, I was winning, and one move later I was losing.</p>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${sym}</defs></svg>
    <div class="ex-grid">
      <div class="ex-l">
        <div class="ex-b" id="ex-b" role="img" aria-label="White to move. The knight on c3 went to a4, where the bishop on d7 takes it. The rook from f1 to b1 traps the queen on b2.">
          <svg class="ex-s" viewBox="0 0 8 8" aria-hidden="true"><path fill="#e2e8f0" d="M0 0h8v8H0z"/><path fill="#64748b" d="${sq}"/></svg>${pc}
          <svg class="ex-s ex-a" viewBox="0 0 8 8" aria-hidden="true">${arrow(X.played, "#ef4444", "bad")}${arrow(X.best, "#22c55e", "good", true)}</svg>
        </div>
        <p class="ex-cap" id="ex-cap" role="status" aria-live="polite">White to move. I played the red arrow.</p>
        <div class="ex-bar"><button type="button" class="btn ex-bad" data-ex="bad">▶ What happens</button><button type="button" class="btn ex-good" data-ex="good">▶ The better move</button></div>
      </div>
      <ol class="ex-steps">
        <li><b>You played</b><span>${E(X.no + "." + d.played)}. ${E(d.state)} <small>Stockfish: ${cp(X.before)} → ${cp(X.after)}</small></span></li>
        <li><b>What happens</b><span>${E(d.what)}</span></li>
        <li class="is-good"><b>Better</b><span>${E(d.better)}</span></li>
        <li class="is-ask"><b>Ask yourself</b><span>${E(d.ask)}</span></li>
        <li><b>Your Working Point</b><span>${E(d.wp.text)}</span></li>
      </ol>
    </div>
    <div class="cta-row"><a data-cms="example.4" class="btn primary big" data-app data-install href="/app.html?install=1">Get mine: download the app</a></div>
    <p data-cms="example.5" class="small mute">Free. In the app you type your Chess.com or Lichess username, and your own review opens. The coach only says what it can prove on the board.</p>
    <script type="application/json" id="ex-data">${data}</script>
  </div>
</section>`;

const f = path.join(ROOT, "index.html"), page = fs.readFileSync(f, "utf8"), A = "<!--@@example (tools/landing_example.mjs)-->", B = "<!--@@end example-->";
const i = page.indexOf(A), j = page.indexOf(B);
if (process.argv.includes("--write")) {
  if (i < 0 || j < i) die("the markers are missing in index.html");
  fs.writeFileSync(f, page.slice(0, i + A.length) + "\n" + html + "\n" + page.slice(j));
  console.log("written: " + html.length + " characters");
} else { console.log(html.replace(/<symbol[\s\S]*<\/symbol>/, "…").slice(0, 3600)); console.log(i >= 0 && page.slice(i + A.length + 1, j - 1) === html ? "index.html is up to date" : "index.html differs: run with --write"); }
