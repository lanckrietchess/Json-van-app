/* 9.125.0: what lost Kyenzo's own games, per rating.
   Input: the analysed games on the branch master-data (tools/master_games.py: his rated rapid and blitz games, Stockfish on every move).
   For every rated Chess.com game he LOST, the biggest mistake on record (the largest drop in win chance) goes through the app's own coach
   (lc83.js, LC83.diagnose); its tag falls into one of seven plain groups. Nothing is estimated or rounded up: a game without a stored mistake is
   left out and counted as such.
   Writes 1. data/lost-games.json (the counts), 2. the table in lc145.js (between the markers @@lost: "I know this one ..." in the reviews),
   3. the section "I lost N rated games" on the landing page (index.html, between the markers @@lost).
     git fetch origin master-data && mkdir -p /tmp/md && for f in $(git ls-tree -r --name-only FETCH_HEAD | grep 'data/.*json$'); do git show FETCH_HEAD:$f > /tmp/md/$(basename $f); done
     node tools/lost_games.mjs --games /tmp/md            prints the table
     node tools/lost_games.mjs --games /tmp/md --write    writes the three places (then: python3 tools/modsync.py write lc145) */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ""; };
const DIR = arg("--games"); if (!DIR) { console.error("Give the folder with the analysed games: --games <folder>"); process.exit(1); }
const { Chess } = createRequire(path.join(ROOT, "tests", "x.js"))("chess.js");

/* the tags of LC83 in plain groups; q = the question of the method that finds this kind of mistake */
export const GROUPS = {
  piece: { l: "I put or left a piece where they could win it", q: "Which of their pieces can take there?", t: ["Hanging piece", "Bad trade", "Piece under attack", "Left something loose", "Guard left", "Guard taken", "Guard pulled away", "Trapped piece"] },
  threat: { l: "I did not see what their last move threatened", q: "What does their last move threaten?", t: ["Ignored their threat", "Missed a threat"] },
  mate: { l: "I allowed a forced mate", q: "Which checks do they have after my move?", t: ["Allowed mate"] },
  two: { l: "One move of theirs hit two things at once", q: "What is their most annoying reply?", t: ["Allowed fork", "Two threats at once", "Allowed pin", "Allowed skewer", "Discovered attack", "Check with a point", "In-between check", "Opened a line"] },
  win: { l: "I had a win on the board and missed it", q: "Checks, captures, attacks: did I look at all of them?", t: ["Missed win", "Missed chance", "Missed mate", "Missed free piece", "Missed fork"] },
  line: { l: "A longer line I did not calculate to the end", q: "What happens after their best reply, and after that?", t: ["Forced line", "Pawn gets through"] },
  quiet: { l: "A quiet mistake: structure, king safety, a plan", q: "What does this position ask for?", t: ["Their move with a point", "Quiet mistake", "King safety", "Pawn structure", "Development", "Passed pawn", "King activity", "Rook activity"] }
};
const groupOf = t => Object.keys(GROUPS).find(k => GROUPS[k].t.includes(t)) || "";
const BANDS = [["0-800", 0, 800], ["800-1200", 800, 1200], ["1200-1600", 1200, 1600], ["1600-2000", 1600, 2000], ["2000-plus", 2000, 9999]];

const ctx = { console, Chess, setTimeout, clearTimeout, Date, Math, JSON, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} }, navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => d, set() {} }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { return null; }, setItem() {} } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lc83.js"), "utf8") + ";this.LC83=LC83;", ctx);

const read = p => JSON.parse(fs.readFileSync(path.join(DIR, p), "utf8"));
const files = fs.readdirSync(DIR), games = files.filter(f => /^games-.*\.json$/.test(f)).flatMap(read), moments = files.filter(f => /^puzzles-.*\.json$/.test(f)).flatMap(read);
const by = {}; moments.forEach(p => { if (/^(blunder|mistake|missed)$/.test(p.kind)) (by[p.game_id] = by[p.game_id] || []).push(p); });
const cc = games.filter(g => /chess\.com/.test(g.url || "")), lost = cc.filter(g => g.result === "loss");
const bands = {}, all = { n: 0, one: 0, g: {} }; BANDS.forEach(b => bands[b[0]] = { n: 0, one: 0, g: {} });
let none = 0, odd = {};
for (const g of lost) {
  const ps = by[g.id]; if (!ps) { none++; continue; }
  const p = ps.slice().sort((a, b) => (b.loss || 0) - (a.loss || 0))[0], s = p.played;
  const r = { fen: p.fen, color: p.side, played: { from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4] || "q" }, bestUci: p.best, bestPv: p.line, replyUci: (p.reply || [])[0] || "", replyPv: p.reply, prevFen: p.prev_fen || null, oppUci: p.prev || null, evBefore: p.eval_before, evAfter: p.eval_after };
  if (p.mate_after != null) r.replyMate = (p.side === "w" ? -1 : 1) * p.mate_after;
  const d = ctx.LC83.diagnose(r), k = d && groupOf(d.tag); if (!k) { odd[d && d.tag] = (odd[d && d.tag] || 0) + 1; none++; continue; }
  const b = bands[BANDS.find(x => g.my_rating >= x[1] && g.my_rating < x[2])[0]];
  [b, all].forEach(o => { o.n++; o.g[k] = (o.g[k] || 0) + 1; if (d.depth === 1) o.one++; });
}
const out = { made: new Date().toISOString().slice(0, 10), games: cc.length, lost: lost.length, counted: all.n, all, bands };
console.log(JSON.stringify(out, null, 1), Object.keys(odd).length ? odd : "");

if (process.argv.includes("--write")) {
  const pc = (a, n) => Math.round(100 * a / n), E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), num = n => n.toLocaleString("en-US");
  const put = (f, a, b, txt) => { const p = path.join(ROOT, f), s = fs.readFileSync(p, "utf8"), i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i) throw new Error("markers missing in " + f); fs.writeFileSync(p, s.slice(0, i + a.length) + "\n" + txt + "\n" + s.slice(j)); };
  fs.writeFileSync(path.join(ROOT, "data", "lost-games.json"), JSON.stringify(out) + "\n");
  put("lc145.js", "/*@@lost (tools/lost_games.mjs)*/", "/*@@end lost*/", "  const LOST=" + JSON.stringify({ all: all, bands: Object.fromEntries(BANDS.map(b => [b[0], bands[b[0]]])) }) + ";\n  const LOSTG=" + JSON.stringify(Object.fromEntries(Object.keys(GROUPS).map(k => [k, GROUPS[k].t]))) + ";");
  const show = BANDS.slice(0, 4), first = "800-1200";
  const panel = b => { const o = bands[b[0]], L = Object.keys(GROUPS).map(k => [k, o.g[k] || 0]).sort((x, y) => y[1] - x[1]).slice(0, 5), top = L[0][1];
    return `<div class="lost-p" id="lost-p-${b[0]}" role="tabpanel" aria-labelledby="lost-t-${b[0]}"${b[0] === first ? "" : " hidden"}>
        <p class="lost-big"><b>${pc(o.one, o.n)}%</b><span>of the ${num(o.n)} games I lost at this rating: my biggest mistake could be seen <strong>one move ahead</strong>.</span></p>
        <ol class="lost-l">${L.map(([k, c]) => `<li><span class="lost-t"><b>${E(GROUPS[k].l)}</b><em>${pc(c, o.n)}%</em></span><i style="width:${Math.max(4, Math.round(100 * c / top))}%"></i><small>The question that finds it: ${E(GROUPS[k].q)}</small></li>`).join("")}</ol>
      </div>`; };
  put("index.html", "<!--@@lost (tools/lost_games.mjs)-->", "<!--@@end lost-->", `<section data-cms-sec="lost" id="lost" aria-labelledby="h-lost">
  <div class="wrap">
    <span data-cms="lost.1" class="eyebrow">My own numbers</span>
    <h2 data-cms="lost.2" id="h-lost">I lost ${num(lost.length)} rated games. This is what lost them.</h2>
    <p data-cms="lost.3" class="lead">Stockfish checked every move of my own games on Chess.com, and the coach in the app named the biggest mistake of each lost one. Pick your rating: these are the leaks to close first.</p>
    <div class="seg-bar lost-bar" role="tablist" aria-label="Rating">${show.map(b => `<button type="button" role="tab" class="seg-b" id="lost-t-${b[0]}" data-lost="${b[0]}" aria-controls="lost-p-${b[0]}" aria-selected="${b[0] === first}">${b[1]} - ${b[2]} Elo</button>`).join("")}</div>
    <div class="lost-ps">${show.map(panel).join("\n      ")}</div>
    <div class="cta-row"><a data-cms="lost.4" class="btn primary" data-app data-install href="/app.html?install=1">Find out what loses yours</a></div>
    <p data-cms="lost.5" class="small mute">Counted on ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}: ${num(cc.length)} rated rapid and blitz games on my account, ${num(all.n)} of the lost ones with a clear mistake on record. The five biggest causes per rating are shown.</p>
  </div>
</section>`);
  console.log("written: data/lost-games.json, lc145.js, index.html");
}
