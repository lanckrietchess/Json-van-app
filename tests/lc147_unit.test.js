/* 9.112.0: LC147's pure parts: what a game sends to Kyenzo (moments, no opponent name, no clock comments), the schedule snapshot,
   the slides of the framework video, the video address check.  node tests/lc147_unit.test.js (needs npm install in tests/) */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const Chess = require("./node_modules/chess.js").Chess;
const store = {};
const ctx = { console, window: {}, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, setTimeout, clearTimeout, Date, Math, JSON, Chess, App: { access: { tier: "free" } }, icon: () => "",
  document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} }, navigator: { userAgent: "" }, location: { hash: "" }, Store: { get: (k, d) => d, set() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc83.js"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "..", "lc145.js"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "..", "lc147.js"), "utf8") + "\n;this.LC147=LC147;this.LC145=LC145;", ctx);
const T = ctx.LC147._t;
const pgn = '[Event "Live"]\n[White "anna_b"]\n[Black "SomeOpponent"]\n[WhiteElo "1180"]\n[BlackElo "1210"]\n[Result "0-1"]\n\n1. e4 {[%clk 0:09:58]} e5 {[%clk 0:09:57]} 2. Nf3 Nc6 0-1';
const g = { id: "cc:123", site: "chesscom", color: "w", res: "loss", t: 1765900000000, pgn: pgn,
  ana: { v: 1, op: "Italian Game", worst: [{ i: 8, san: "Nxe5", best: "d3", k: "M", ph: "opening", loss: 31, fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3" }],
    top: [{ i: 20, san: "Qh5", rank: 5, ph: "middlegame", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3" }] } };
const p = T.payload(g, "");
t("payload: the key, site, colour, result, rating from the player's own side, the opening", p.key === "cc:123" && p.site === "chesscom" && p.color === "w" && p.result === "loss" && p.rating === 1180 && p.opening === "Italian Game");
t("payload: one bad and one good moment, with ply and fen", p.moments.length === 2 && p.moments[0].kind === "bad" && p.moments[0].ply === 8 && p.moments[1].kind === "good" && p.moments[1].san === "Qh5");
t("payload: clock comments removed; the username only when given", !/%clk/.test(p.pgn) && p.username === "" && T.payload(g, "anna_b").username === "anna_b");
t("payload: no name leaves the device in the PGN (9.114.0: always \"Student\", the name is decided on the server when it is shown)", !/SomeOpponent/.test(p.pgn) && /\[Black "Opponent"\]/.test(p.pgn) && /\[White "Student"\]/.test(p.pgn) && !/anna_b/.test(T.payload(g, "anna_b").pgn));
const leaky = Object.assign({}, g, { pgn: '[Event "Live"]\n[White "anna_b"]\n[Black "SomeOpponent"]\n[Result "0-1"]\n[Termination "SomeOpponent won by resignation"]\n[Tournament "https://www.chess.com/tournament/x"]\n[ECOUrl "https://www.chess.com/openings/x"]\n\n1. e4 {SomeOpponent} e5 0-1' });
const lp = T.payload(leaky, "anna_b").pgn;
t("payload: only Date / Result / ratings / time control / ECO headers (Termination and Tournament named or led to the players)", !/SomeOpponent|anna_b|https?:|Termination|Tournament|ECOUrl/.test(lp) && /\[Result "0-1"\]/.test(lp) && /1\. e4 e5/.test(lp), lp);
t("payload: a game without moments or analysis sends nothing", T.payload(Object.assign({}, g, { ana: { v: 1, worst: [], top: [] } })) === null && T.payload({ pgn: pgn }) === null);
store["lc141"] = JSON.stringify({ c: { master: true, game: false } });
t("consent: games switched off = nothing is sent", T.consent().game === false);
store["lc141"] = JSON.stringify({ c: { master: true, game: true, username: true } });
t("consent: games on, username on", T.consent().game && T.consent().username);
delete store["lc141"];
t("consent: nothing stored = the defaults (games on, username off)", T.consent().game && !T.consent().username);
const M = { name: "Anna", user: "anna_b", est: { est: 1185, low: 1135, high: 1235, base: 1180 }, analysed: 12, lead: "S",
  wps: [{ k: "S", letter: "Specifics", elo: 105, share: 50 }, { k: "M", letter: "Move", elo: 35, share: 30 }],
  phases: [{ k: "opening", label: "Opening", verdict: "Strong" }, { k: "middlegame", label: "Middlegame", verdict: "Leak", worst: true }],
  mistakes: [{ fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", san: "Qxe5+", from: "h5", to: "e5", best: "Qxf7#", bfrom: "h5", bto: "f7", loss: 9.9, k: "P", ph: "opening", side: "w", no: 4 }] };
const s = T.snapshot(M);
t("snapshot: small, no PGN, the leaks with their Elo cost, the mistakes", s.name === "Anna" && s.wps.length === 2 && s.wps[0].elo === 105 && s.mistakes.length === 1 && !("pgn" in s) && JSON.stringify(s).length < 3000);
const sl = T.slides(s, "Anna");
t("slides: intro with the leaks and their pain + tag, one per mistake, then how Pro fixes it", sl.length === 3 && sl[0].kind === "intro" && sl[0].leaks[0].pain.length > 10 && sl[0].leaks[0].tag === "Fully covered in Pro" && sl[1].kind === "mistake" && sl[2].kind === "pro");
t("slides: the mistake says what happened in plain chess", sl[1].lines.some((l) => /You had checkmate: Qxf7#/.test(l)), sl[1].lines);
t("slides: no snapshot = the Pro slide still works", T.slides(null, "x").length === 2);
t("video address: only the public lc147-videos bucket of a Supabase project", T.VID.test("https://wllljllajadiwjdsageu.supabase.co/storage/v1/object/public/lc147-videos/tok12345/abcdef0123.webm") && !T.VID.test("https://evil.com/x.webm") && !T.VID.test("https://x.supabase.co/storage/v1/object/public/other/x.webm"));
t("videoHTML: a playable video, nothing for a bad address", /<video class="lc147-vid" controls playsinline/.test(ctx.LC147.videoHTML({ video: "https://a.supabase.co/storage/v1/object/public/lc147-videos/tok12345/x1234567.webm" })) && ctx.LC147.videoHTML({ video: "javascript:alert(1)" }) === "");
console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
