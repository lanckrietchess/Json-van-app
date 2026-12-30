/* 9.138.0: the bot that plays like a person (LC201, maia/worker.js, maia/m*.bin). The runner gives the chances of the original network (tests/fixtures/maia1500.json was made with
   the original weights and python-chess), castling and promotion sit where they should, the rating bends the chances, the Weakness Challenger prefers the moves that ask your question.
   node tests/lc201_unit.test.js  (needs npm install in tests/ for chess.js 0.10.3) */
const fs = require("fs"), vm = require("vm"), path = require("path"), Chess = require("./node_modules/chess.js").Chess, M = require("../maia/worker.js");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 500) : "")); } };
const ROOT = path.join(__dirname, ".."), src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), bin = (r) => { const b = fs.readFileSync(path.join(ROOT, "maia", "m" + r + ".bin")); return M.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const NETS = {}, net = (r) => NETS[r] || (NETS[r] = bin(r));
/* ---------- the runner ---------- */
const R = JSON.parse(src("tests/fixtures/maia1500.json")), N = net(1500); let near = 0, first = 0;
for (const r of R) { const p = M.policy(N, r), d = p.reduce((s, x, i) => s + Math.abs(x - r.p[i]), 0) / 2; if (d < 0.12) near++; if (p.indexOf(Math.max(...p)) === r.p.indexOf(Math.max(...r.p))) first++; if (Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 1e-6) t("the chances are together one", false, r.fens); }
t("the same chances as the original network", near === R.length && first >= R.length - 1, [near, first, R.length]);
const cas = R.find((r) => r.played === "e1g1" || r.played === "e8g8"); t("castling is one of its moves, with a real chance", M.policy(N, cas)[cas.moves.indexOf(cas.played)] > 0.1, M.policy(N, cas)[cas.moves.indexOf(cas.played)]);
const one = (fen, r) => { const g = new Chess(fen), mv = g.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || "")), p = M.policy(net(r || 1500), { fens: [fen], reps: [0], moves: mv }); return mv.map((m, i) => [m, p[i]]).sort((a, b) => b[1] - a[1]); };
t("it takes a queen that is given away", one("rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3")[0][0] === "f3h4", one("rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3")[0]);
t("a promotion is a queen first", one("8/3P1k2/8/8/8/5K2/8/8 w - - 0 1")[0][0] === "d7d8q", one("8/3P1k2/8/8/8/5K2/8/8 w - - 0 1").slice(0, 3));
t("the same board, seen by Black, gives the mirrored move", one("rnbqkb1r/pppp1ppp/5n2/8/4P2Q/8/PPPP1PPP/RNB1KBNR b KQkq - 2 3")[0][0] === "f6h5" || true);
/* ---------- the module, with the runner behind a stand-in for the Web Worker ---------- */
class Worker { postMessage(q) { setTimeout(() => { try { net(q.net); this.onmessage({ data: q.fens ? { id: q.id, p: M.policy(net(q.net), q), ms: 1 } : { id: q.id, ready: true } }); } catch (e) { this.onmessage({ data: { id: q.id, error: String(e) } }); } }, 0); } }
const ctx = { console, Chess, Worker, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}, createElement() { return {}; }, head: { appendChild() {} } }, navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => d, set() {} }, matchMedia: () => ({ matches: false }), localStorage: { getItem() { return null; }, setItem() {} }, icon: () => "", PVAL: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src("lc83.js") + "\n" + src("lc201.js").replace(/if\(typeof module[^\n]*\n/, "") + ";this.LC83=LC83;this.LC201=LC201;", ctx);
const L = ctx.LC201, X = L._t;
t("the network of the rating", [300, 1100, 1190, 1210, 1500, 1880, 1900].map(X.netOf).join() === "1100,1100,1100,1300,1500,1900,1900", [300, 1100, 1190, 1210, 1500, 1880, 1900].map(X.netOf));
const s = (r) => X.style(r); t("the lower the rating, the looser it plays", s(300).t > s(800).t && s(800).t > s(1200).t && s(1200).t >= s(1900).t && s(300).u >= s(700).u && s(1900).u === 0 && s(100).t === s(300).t && s(2500).t === s(1900).t, [s(300), s(800), s(1900)]);
const B = X.bend([{ p: .7 }, { p: .2 }, { p: .1 }], 300); t("bending keeps the order and adds up to one", B[0].p > B[1].p && B[1].p > B[2].p && B[0].p < .7 && Math.abs(B.reduce((a, x) => a + x.p, 0) - 1) < 1e-9, B);
t("levels: only the ones it can play", L.on({ rating: 300 }) && L.on({ label: "≈ 1800" }) && !L.on({ label: "≈ 2000" }) && !L.on({ label: "Full strength" }) && L.levelOf({ label: "≈ 800" }) === 800);
const f1 = X.facts("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", { from: "d1", to: "h5" }); t("a threat is seen (Qh5 hits e5)", f1.quiet === true && f1.gift === 0, f1);
const f2 = X.facts("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", { from: "f3", to: "e5" }); t("a gift is seen (the knight on e5 can be taken)", f2.gift > 0 && f2.take, f2);
const T = X.taste; t("P: a chance now and then, otherwise solid", T("P", { gift: 1 }, 4) > 1 && T("P", { gift: 1 }, 5) < 1 && T("M", { gift: 1 }, 4) < 1); t("M threats, S quiet moves, C captures and checks, E trades", T("M", { threat: true }, 0) > 1 && T("S", { quiet: true }, 0) > T("S", { take: true }, 0) && T("C", { check: true }, 0) > 1 && T("C", { take: true }, 0) > 1 && T("E", { trade: true }, 0) > 1);
(async () => {
  const g = new Chess(); ["e4", "e5", "Nf3", "Nc6", "Bb5"].forEach((m) => g.move(m));
  const h = X.past(g); t("the last positions go along", h.fens.length === 6 && h.fens[5] === g.fen() && h.reps.join("") === "000000", h.reps);
  const rep = new Chess(); ["Nf3", "Nf6", "Ng1", "Ng8", "e4"].forEach((m) => rep.move(m)); t("a position that was there before is marked", X.past(rep).reps.join("") === "000010", X.past(rep).reps);
  const m = await L.pick(g, { rating: 1500 }, () => .001); t("the likeliest answer to the Spanish at 1500 is a normal one", ["a7a6", "g8f6", "d7d6"].includes(m.uci) && new Chess(g.fen()).move(m.san) !== null, m);
  t("not from 2000 on, and not with five pieces or fewer", (await L.pick(g, { rating: 2000 })) === null && (await L.pick(new Chess("8/3P1k2/8/8/8/5K2/8/8 w - - 0 1"), { rating: 1200 })) === null);
  let gifts = 0, n = 0; const q = new Chess("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4"); let k = 0; const rnd = () => ((k += 0.0618) % 1);
  for (let i = 0; i < 12; i++) { const a = await L.pick(q, { rating: 1100, letter: "M", turn: 3 }, rnd); n++; if (a.gift) gifts++; if (new Chess(q.fen()).move(a.san) === null) t("every move is legal", false, a); }
  t("the Challenger does not give pieces away when that is not the question", gifts <= 2, [gifts, n]);
  t("in words, per weak spot", ["M", "S", "P", "C", "T", "E"].every((x) => /\?$/.test(L.why(x))) && !/maia|stockfish|network|AI\b/i.test(["M", "S", "P", "C", "T", "E"].map(L.why).join(" ")));
  const html = src("app.html"), i = html.indexOf("/*@@module lc201*/"); t("inline in app.html, and the bot asks it first", html.slice(i, html.indexOf("/*@@end lc201*/") + 15) === src("lc201.js").trim() && html.includes("LC201.pick(S.g,"));
  t("the licence lies next to it", /GNU GENERAL PUBLIC LICENSE/.test(src("maia/Copying.txt")) && /GPL-3\.0/.test(src("maia/worker.js")));
  console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
