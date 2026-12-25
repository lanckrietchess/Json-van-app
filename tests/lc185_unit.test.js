/* LC185 (9.131.0): the pure parts of the review link page. Run: node tests/lc185_unit.test.js */
const path = require("path"), L = require(path.join(__dirname, "..", "lc185.js"))._t;
let P = 0, F = 0;
const ok = (c, m) => { c ? P++ : F++; console.log((c ? "  ok  " : "  FAIL ") + m); };
const n = v => { const r = L.pick(v); return r ? r.u + "|" + r.site : null; };
const yes = [["annab", "annab|"], ["  @anna_b ", "anna_b|"], ["https://www.chess.com/member/AnnaB?ref=1", "AnnaB|chesscom"], ["chess.com/nl/member/annab", "annab|chesscom"], ["https://lichess.org/@/annab", "annab|lichess"], ["lichess.org/annab", "annab|lichess"],
  ["my username is slowcooker, around 900", "slowcooker|"], ["username on chess.com: slowcooker", "slowcooker|chesscom"], ["sure! its slowcooker", "slowcooker|"], ["slowcooker on lichess", "slowcooker|lichess"], ["Yes thanks, chessking99 (900 elo)", "chessking99|"],
  ["ja graag, mijn naam is jantje", "jantje|"], ["it's Pawn_Storm77 bro", "Pawn_Storm77|"]];
let bad = yes.filter(x => n(x[0]) !== x[1]).map(x => [x[0], n(x[0])]);
ok(!bad.length, yes.length + " answers with a name are read " + JSON.stringify(bad));
const no = ["", "   ", "why do you need it?", "I don't have one", "chess.com", "👍", "I play 10min games", "what do you mean by username"];
bad = no.filter(x => n(x) !== null).map(x => [x, n(x)]); ok(!bad.length, no.length + " answers without a name give none " + JSON.stringify(bad));
const now = new Date(2026, 11, 25, 13, 0).getTime(), at = (y, m, d, h) => new Date(y, m, d, h || 12).getTime();
ok(L.when(at(2026, 11, 25, 1), now) === "today" && L.when(at(2026, 11, 24, 23), now) === "yesterday" && L.when(at(2026, 11, 21), now) === "on Monday" && L.when(at(2026, 11, 10), now) === "on 10 December" && L.when(0, now) === "", "the day in words");
const H = "https://lanckrietchesstrainerhub.vercel.app";
ok(L.linkOf("dm1", "annab", "chesscom") === H + "/r/annab" && L.linkOf("dm1", "annab", "lichess") === H + "/r/lc/annab" && L.linkOf("anna-club", "tom", "chesscom") === H + "/l/anna-club/tom" && L.linkOf("anna-club", "tom", "lichess") === H + "/l/anna-club/lc/tom", "the link: Kyenzo's short one, a partner's own code, Lichess");
const g = { res: "loss", oppR: 1310, t: at(2026, 11, 23), tc: "rapid" }, m = { no: 23, san: "Qxb2" }, link = H + "/r/annab", M = o => L.msgOf(Object.assign({ link, now }, o));
ok(M({ g, m }) === "Got it! I looked at your last lost game, against a 1310 on Wednesday. On move 23 you played Qxb2, and that is where it went wrong. Do you see the better move? Open this and I show you: " + link, "the message with the move: " + M({ g, m }));
ok(M({ g }) === "Got it! I see you lost to a 1310 on Wednesday. Open this and I show you the move that cost you that game: " + link, "before the move is found: " + M({ g }));
ok(M({ g: Object.assign({}, g, { oppR: null }) }).indexOf("I see you lost a game on Wednesday.") > 0 && M({ g: Object.assign({}, g, { res: "win" }), m }).indexOf("You didn't lose it, but on move 23 Qxb2 was a big mistake.") > 0 && M({}).indexOf("the biggest mistake of your last games: " + link) > 0, "no rating, a game that was won, no games at all");
ok([M({ g, m }), M({ g }), M({})].every(t => t.length < 420 && !/undefined|null|NaN/.test(t)), "short, and nothing undefined in it");
console.log(P + " passed, " + F + " failed"); process.exit(F ? 1 : 0);
