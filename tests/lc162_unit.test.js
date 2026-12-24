/* LC162 (9.125.0): the result of a review in one sentence, from the evaluations of the whole game. node tests/lc162_unit.test.js */
"use strict";
const LC162 = require("../lc162.js"), T = LC162._t;
let n = 0, bad = 0;
const ok = (name, got, want) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log("FAIL " + name + "\n  got  " + JSON.stringify(got) + "\n  want " + JSON.stringify(want)); } };
/* evaluations are White's; items i = 0, 1, 2 ... alternate White and Black */
const game = (evals, cls) => evals.slice(0, -1).map((b, i) => ({ i, color: i % 2 ? "b" : "w", num: Math.floor(i / 2) + 1, san: "m" + i, best: "a2a3", cls: (cls || {})[i] || "good", before: b, after: evals[i + 1], loss: Math.abs(b - evals[i + 1]) / 10, acc: 90 }));

/* White is fine, loses it with move 3 (i = 4), and never comes back */
const A = game([20, 10, 30, 20, 25, -420, -400, -520, -510], { 4: "blunder", 6: "mistake" });
ok("your mistakes in the order of the game", T.mistakes(A, "w").map(x => x.i), [4, 6]);
ok("the other side has none", T.mistakes(A, "b").length, 0);
ok("the most expensive one", T.biggest(T.mistakes(A, "w")).i, 4);
ok("the move that decided it", T.decisive(A, "w").i, 4);
ok("said when the game was lost", T.verdict(A, "w", "0-1").h, "One move decided this game: 3. m4");
ok("said when the result is not known", T.verdict(A, "w", "*").h, "One move decided this game: 3. m4");
ok("won anyway", T.verdict(A, "w", "1-0").h, "After 3. m4 you were losing, and you still got the win.");
ok("drawn anyway", T.verdict(A, "w", "1/2-1/2").h, "After 3. m4 you were losing, and you still got a draw.");
ok("the counts and the accuracy", T.verdict(A, "w", "0-1").sub, "90% accuracy as White · 1 blunder, 1 mistake");
ok("the first position to show", T.verdict(A, "w", "0-1").first, 4);

/* they gave it back: no single move decided it */
const B = game([20, 10, 30, 20, 25, -420, 60, 50, 40, 30, -300, -310], { 4: "blunder", 10: "mistake" });
ok("a chance came back after the first mistake: the last crossing counts", T.decisive(B, "w"), null);
ok("then the biggest mistake is named", T.verdict(B, "w", "0-1").h, "Your biggest mistake: 3. m4");
const C = game([20, 10, 30, 20, 25, -420, 60, 50, -300, -310, -400], { 4: "blunder" });
ok("the opponent's evaluations count for a comeback", T.decisive(C, "w"), null);

/* Black's side: the signs turn */
const D = game([20, 10, 0, -30, -20, 10, 480, 500, 510], { 5: "blunder" });
ok("Black: the move that decided it", T.decisive(D, "b").i, 5);
ok("Black: the move with three dots", T.verdict(D, "b", "1-0").h, "One move decided this game: 3...m5");
ok("Black: the side in the line", T.verdict(D, "b", "1-0").sub, "90% accuracy as Black · 1 blunder");

/* already lost before the mistake: it did not decide anything */
const E = game([-300, -310, -320, -700, -720], { 2: "blunder" });
ok("a mistake in a lost game decides nothing", T.decisive(E, "w"), null);

ok("a clean win", T.verdict(game([20, 25, 30, 35]), "w", "1-0").h, "A clean win.");
ok("a clean game that was lost on time", T.verdict(game([20, 25, 30, 35]), "w", "0-1").h, "A clean game: no blunders, no mistakes.");
ok("small things are counted when there is nothing else", T.verdict(game([20, 25, 30, 35], { 0: "inaccuracy" }), "w", "1-0").sub, "90% accuracy as White · 1 inaccuracy");
ok("no moves", T.verdict([], "w", "").n, 0);

/* what goes to the coach: the mover's side, the move before, the threat */
const S = { moves: [{ from: "e2", to: "e4" }, { from: "e7", to: "e5" }], fens: ["f0", "f1", "f2"] };
const it = { i: 1, color: "b", num: 1, san: "e5", from: "e7", to: "e5", best: "c7c5", bestPv: ["c7c5"], reply: "g1f3", replyPv: ["g1f3"], replyMate: null, before: -40, after: 120, threat: { best: "d2d4", cp: 90 } };
const x = T.itemOf(it, S);
ok("evaluations from the mover's side", [x.before, x.after, x.threatCp], [40, -120, -90]);
ok("the position, the move before it and the threat", [x.fen, x.prevFen, x.oppUci, x.threatUci, x.no], ["f1", "f0", "e2e4", "d2d4", 1]);
console.log((bad ? "FAILED " + bad + " of " : "LC162 unit: ") + n + (bad ? "" : " checks ok"));
process.exit(bad ? 1 : 0);
