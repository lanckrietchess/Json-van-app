/* 9.138.0: every alarm signal (LC61.detect) and every sentence of SpecificsEngine ("What is this position about?", step S of the review and the free coach) for a set of real positions, as JSON for
   tests/coach_board.test.py. The engine is read out of app.html itself. node tests/coach_board_run.js [positions.json] [out.json]  (needs npm install in tests/) */
const fs = require("fs"), vm = require("vm"), path = require("path"), Chess = require("./node_modules/chess.js").Chess;
const html = fs.readFileSync(path.join(__dirname, "..", "app.html"), "utf8"), grab = (start, end) => { const i = html.indexOf(start); if (i < 0) throw new Error("not in app.html: " + start); const j = html.indexOf(end, i); return html.slice(i, j + end.length); };
const fn = (name) => { const i = html.search(new RegExp("function " + name + "\\(")); if (i < 0) throw new Error("no function " + name); let d = 0, k = html.indexOf("{", i); for (let j = k; j < html.length; j++) { if (html[j] === "{") d++; else if (html[j] === "}" && !--d) return html.slice(i, j + 1); } };
const ctx = { console, Chess, Math, JSON, String, Object, ALL_SQUARES: [..."abcdefgh"].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r)), PVAL: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }, sideOf: (f) => String(f).split(" ")[1] === "b" ? "b" : "w",
  CoachCurriculum: { phase: (fen) => { const q = (fen.split(" ")[0].match(/[qrbn]/gi) || []).length; return q <= 6 ? "endgame" : "middlegame"; }, pick: () => null, find: () => null, search: () => [] }, CONTENT: { middlegame: [], endgame: [] } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext([fn("sideTo"), fn("attackersOf"), fn("loosePieces")].join("\n") + "\n" + grab("const SpecificsEngine=(()=>{", "})();") + "this.SE=SpecificsEngine;", ctx);
/* LC61: the alarm signals on the coach card */
Object.assign(ctx, { document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}, createElement() { return { style: {} }; }, head: { appendChild() {} }, body: {} }, localStorage: { getItem() { return null; }, setItem() {} }, Store: { get: (k, d) => d, set() {} }, navigator: { userAgent: "" }, location: { hash: "" }, setTimeout, clearTimeout, setInterval, clearInterval, MutationObserver: class { observe() {} } });
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc61.js"), "utf8") + ";this.LC61=LC61;", ctx);
const S = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, "fixtures/coach/mistakes.json"), "utf8")), out = [];
S.forEach((p, i) => { let f = []; try { f = ctx.SE.analyse(p.fen, p.side, null, { rating: 1500 }).features.map((x) => [x.id, x.facts]); } catch (e) { out.push({ i, fen: p.fen, side: p.side, err: String(e && e.stack || e).slice(0, 300) }); return; } out.push({ i, fen: p.fen, side: p.side, f, al: ctx.LC61.detect(p.fen, p.side).map((x) => [x.id, x.squares]) }); });
fs.writeFileSync(process.argv[3] || "/dev/stdout", JSON.stringify(out));
