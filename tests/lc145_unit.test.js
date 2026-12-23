/* 9.111.0: the pure parts of LC145: where every leak is fixed (the tags), the MSPC strip, the empty state and the review in plain
   chess (concrete: what you played, the punishment, the better move; every move checked with chess.js, no guessing).
   node tests/lc145_unit.test.js  (needs npm install in tests/ for chess.js 0.10.3) */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 400) : "")); } };
const Chess = require("./node_modules/chess.js").Chess;
const store = {};
const ctx = { console, window: {}, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } },
  setTimeout, clearTimeout, Date, Math, JSON, Chess, document: { querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} }, navigator: { userAgent: "" }, location: { hash: "" },
  Store: { get: (k, d) => d, set() {} }, App: { access: { tier: "free" } }, icon: (n) => "<i class=\"fa-" + n + "\"></i>" };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc83.js"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "..", "lc145.js"), "utf8") + "\n;this.LC145=LC145;", ctx);
const L = ctx.LC145, T = L._t;

/* 1. leak -> solution */
const s = (o) => L.solFor(o);
t("opening theory (a plan mistake in the first moves) -> Fully covered in Pro", s({ k: "S", ph: "opening" }).tag === "Fully covered in Pro" && s({ k: "S", ph: "opening" }).cat === "opening");
t("middlegame plans / positional -> Fully covered in Pro", s({ k: "S", ph: "middlegame" }).tag === "Fully covered in Pro" && s({ k: "S", ph: "middlegame" }).cat === "middlegame");
t("blunders that keep coming back (no review framework) -> Covered in Book", s({ k: "M", rec: true }).tag === "Covered in Book" && s({ k: "P", rec: true }).cat === "review");
t("9.112.0: tactics and calculation -> Fully covered in Pro (the MSPC trainer in the app)", s({ k: "C", ph: "middlegame" }).tag === "Fully covered in Pro" && s({ k: "P" }).cat === "tactics");
t("9.112.0: almost everything leads to Pro: only the thinking system (repeated blunders) is the Book", ["opening", "middlegame", "endgame", "tactics", "clock"].every((c) => T.CATS[c].sol === "pro") && T.CATS.review.sol === "book" && /included in Pro/.test(T.CATS.review.promise));
t("every category names the pain and the promise", Object.keys(T.CATS).every((c) => T.CATS[c].pain.length > 15 && T.CATS[c].promise.length > 20 && ["think", "theory", "trim"].indexOf(T.CATS[c].ttt) >= 0));
const lk = L.leakHTML({ k: "S", ph: "opening", elo: 120 }, false);
t("leakHTML: the pain, the cost, the tag + promise, Work on this (free) and the paid course for a theory leak", /You lose games in the first 15 moves/.test(lk) && /≈ 120 Elo/.test(lk) && /Fully covered in Pro<\/a> Get my whole repertoire/.test(lk) && /data-lc145-work="opening" data-k="S"/.test(lk) && /Work on this · free/.test(lk) && /href="#openings"/.test(lk) && (lk.match(/<button/g) || []).length === 1 && /data-lc145-paid="opening"/.test(lk) && /Full opening course · Pro/.test(lk) && /data-lc145-res="S"/.test(lk));
const tac = L.leakHTML({ k: "C", ph: "middlegame" }, false);
t("leakHTML for a tactics leak: free work + only a small Pro link (the paid button comes here and there)", /data-lc145-work="tactics"/.test(tac) && !/data-lc145-paid/.test(tac) && /data-lc145-support="tactics"/.test(tac) && /lc145-lnk/.test(tac));
t("leakHTML for a Pro member: Work on this opens the full course, no sales button", /Work on this/.test(L.leakHTML({ k: "S" }, true)) && !/data-lc145-support|data-lc145-paid/.test(L.leakHTML({ k: "S" }, true)));
const G = (t0, n, s) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 1e3, ana: { v: 1, lk: { M: 0, S: s, P: 0, C: 0, T: 0 } } }));
const since = 1e6;
t("workResult: wait until 5 games since the start", L.workResult(G(0, 10, 2).concat(G(since, 3, 0)), "S", since).st === "wait");
const rb = L.workResult(G(0, 10, 2).concat(G(since, 6, 1)), "S", since);
t("workResult: better (2 -> 1 per game, -50 %)", rb.st === "better" && rb.a === 2 && rb.b === 1 && rb.pct === 50, rb);
t("workResult: not better yet is said honestly", L.workResult(G(0, 10, 1).concat(G(since, 6, 1)), "S", since).st === "same");
t("resText: plain words", /It works: Specifics mistakes per game 2 → 1 \(−50 %\)/.test(L.resText(rb, "S")) && /Not better yet/.test(L.resText({ st: "same", a: 1, b: 1, n: 6 }, "S")));
const sup = L.supportHTML("endgame", 90);
t("the support sheet: pain + cost, Think / Theory / Trim with Theory first, the coach anchor, Upgrade + the Pro Tour", /Good positions slip away/.test(sup) && /≈ 90 Elo/.test(sup) && sup.indexOf("<b>Theory</b>") < sup.indexOf("<b>Think</b>") && /private coach costs about €80 an hour/.test(sup) && /data-lc138-pro/.test(sup) && /data-lc145-tour/.test(sup));
t("one schedule bar: Overview, Full plan, This week, the current one marked", (() => { const h = L.snavHTML("my-plan"); return /href="#system"[^>]*>Overview/.test(h) && /href="#my-plan" class="is-on"/.test(h) && /This week/.test(h); })());
t("endgame leaks -> Fully covered in Pro (any letter)", s({ k: "M", ph: "endgame" }).tag === "Fully covered in Pro" && s({ k: "C", ph: "endgame", rec: true }).cat === "endgame");
t("a whole phase -> its own category", s({ ph: "opening", phase: true }).cat === "opening" && s({ ph: "middlegame", phase: true }).cat === "middlegame" && s({ ph: "endgame", phase: true }).cat === "endgame");
t("every tag links to the page that trains it", ["opening", "middlegame", "endgame", "review", "tactics", "clock"].every((c) => /^#[a-z-]+$/.test(T.CATS[c].href)));
t("VIP is never a tag", Object.keys(T.SOL).every((k) => !/VIP/.test(T.SOL[k].tag)));
t("tagHTML for a free player: the tag and the link", /class="lc145-tag is-pro" href="#openings"[^>]*>Fully covered in Pro</.test(L.tagHTML({ k: "S", ph: "opening" }, false)));
t("tagHTML for a Pro member: In your Pro", /is-mine[^>]*>.*In your Pro</.test(L.tagHTML({ k: "M", rec: true }, true)));
t("9.112.0: VIP is never pushed for a leak (it is Pro + tokens + future courses)", !L.vipFits({ elo: 400, pers: 3 }));
const card = L.proCardHTML({});
t("the Pro card: the line, Think / Theory / Trim, the anchor, Upgrade + the tour", /Your best support to fix these leaks fast is Pro/.test(card) && /<b>Think<\/b>/.test(card) && /€80 an hour/.test(card) && (card.match(/data-lc138-pro/g) || []).length === 1 && /data-lc145-tour/.test(card));
t("the Pro card never names VIP", !/VIP/.test(card) && !/VIP/.test(L.proCardHTML({ vip: true })));
ctx.App.access.tier = "pro"; t("no Pro card for a paying member", L.proCardHTML({}) === ""); ctx.App.access.tier = "free";

/* 2. the MSPC strip */
const m = L.mspcHTML({ lead: "S", games: 37, at: Date.UTC(2026, 11, 17, 9, 5) });
t("MSPC strip: the four letters, the lead marked, the games counted", /Built on the MSPC System/.test(m) && (m.match(/<li/g) || []).length === 4 && /is-lead"><b>S<\/b>/.test(m) && /37 most recent analysed games/.test(m));
t("MSPC strip without games: the reviewed game", /Built from your reviewed game/.test(L.mspcHTML({})));

/* 3. the empty state */
const em = L.emptyHTML({});
t("empty state: ONE primary step (the username form), then the example and the three options", (em.match(/btn-primary/g) || []).length === 1 && /data-lc145-form/.test(em) && /data-lc145-example/.test(em) && /€9\.99/.test(em) && /Free trial/.test(em) && /data-lc138-pro/.test(em));
t("parseName: a name, a profile link, junk", T.parseName("anna_b").u === "anna_b" && T.parseName("https://www.chess.com/member/Anna_B").site === "chesscom" && T.parseName("lichess.org/@/bob99").site === "lichess" && T.parseName("a b c") === null);
t("pawnsOf: centipawns and pawns", T.pawnsOf(312) === 3.12 && T.pawnsOf(2.1) === 2.1);

/* 4. the review in plain chess: one coach for every screen (9.125.0: LC83.diagnose; tests/coach_truth.test.py checks its sentences) */
const C = (x) => L.concrete(x, Chess);
// a) the knight walks into a pawn: hanging
const a = C({ fen: "rnbqkbnr/ppp1pppp/8/3p4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2", no: 2, played: { from: "c3", to: "e4", san: "Ne4" }, bestUci: "d2d4", replyUci: "d5e4", before: 20, after: -290, loss: 310, k: "S" });
t("hanging piece: names the piece, the square, who takes it and that nothing takes back", a && a.kind === "hanging" && a.punish === "Ne4 puts your knight on e4, where their pawn on d5 takes it: dxe4. Nothing takes back." && a.tags[0] === "Hanging piece" && a.level === "Easy to see", a);
t("hanging piece: the swing, the loss and the words for it", a.swing === "Stockfish: +0.2 → −2.9" && a.loss === "−3.1 pawns" && a.state === "You were about equal; after this move you are clearly worse.", [a.swing, a.loss, a.state]);
t("hanging piece: the question names the square, the better move is there", /^C · Calculation: Which of their pieces can take on e4\? The pawn on d5 can\.$/.test(a.fix) && a.best === "2. d4", [a.fix, a.best]);
// b) the Scholar's mate: their threat was already on the board
const b = C({ fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3", no: 3, played: { from: "g8", to: "f6", san: "Nf6" }, bestUci: "g7g6", replyUci: "h5f7", before: 0, after: -100000, loss: 900, k: "M" });
t("allowed mate: the mate was already threatened, so it is a Move mistake", b && b.kind === "allowedMate" && /The mate was already threatened\. Nf6 does not stop it: Qxf7#/.test(b.punish) && /their bishop on c4 covers it/.test(b.punish) && b.k === "M" && b.tags[0] === "Allowed mate", b);
t("allowed mate: the evaluation says mate, the better move stops it", /mate against you/.test(b.swing) && /^g6 stops the mate\. It attacks their queen on h5\.$/.test(b.bestWhy), [b.swing, b.bestWhy]);
// c) the knight fork Nc7+
const c = C({ fen: "1r2k3/8/8/1N6/8/8/8/7K b - - 0 30", no: 30, played: { from: "b8", to: "a8", san: "Ra8" }, bestUci: "b8b5", replyUci: "b5c7", replyPv: ["b5c7", "e8d7", "c7a8"], before: 480, after: -480, loss: 960, k: "C" });
t("a fork further in the line is found, or the free piece that was missed is named", c && (c.kind === "fork" && /Nc7\+ forks your king on e8 and your rook on a8/.test(c.punish) || c.kind === "missedTactic"), c);
t("the better move that takes a free piece is named", c.best === "30...Rxb5" && /Rxb5 wins a knight/.test(c.bestWhy || ""), [c.best, c.bestWhy]);
// d) a missed back-rank mate
const d = C({ fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 25", no: 25, played: { from: "h2", to: "h3", san: "h3" }, bestUci: "a1a8", replyUci: "g8f8", before: 100000, after: 500, loss: 900, k: "P" });
t("missed mate: Ra8# was checkmate, a Priorities mistake", d && d.kind === "missedMate" && /You had checkmate: Ra8#/.test(d.punish) && /^P · Priorities: What are my checks\?/.test(d.fix) && d.tags[0] === "Missed mate", d);
// e) a bad trade: the rook takes a guarded pawn
const e = C({ fen: "4k3/8/4p3/3p4/8/8/8/3RK3 w - - 0 40", no: 40, played: { from: "d1", to: "d5", san: "Rxd5" }, bestUci: "e1e2", replyUci: "e6d5", before: 0, after: -400, loss: 400, k: "C" });
t("rook for a pawn: a trade that does not add up, with the count", e && e.kind === "badTrade" && e.punish === "Rxd5 takes a pawn, but their pawn on e6 takes back. That costs you a rook for a pawn.", e);
// f) a pawn that is guarded is never called hanging
const f = C({ fen: "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/3B4/PPPP1PPP/RNBQK1NR w KQkq - 2 3", no: 3, played: { from: "a2", to: "a3", san: "a3" }, bestUci: "b1c3", replyUci: "f8c5", oppSan: "Nf6", before: 30, after: -60, loss: 90, k: "M" });
t("a quiet opening move: development, nothing invented", f && f.kind === "positional" && /a3 brings no new piece into the game, with 3 knights and bishops still at home/.test(f.punish) && f.tags[0] === "Development" && !/hang|takes your/.test(f.punish), f);
// g) king safety: a king walk that gives up castling
const g = C({ fen: "r1bq1rk1/ppp2ppp/2n5/3pp3/1b1P4/2N1PN2/PPP1BPPP/R2QK2R w KQ - 0 8", no: 8, played: { from: "e1", to: "f1", san: "Kf1" }, bestUci: "e1g1", replyUci: "e5e4", before: 0, after: -120, loss: 120, k: "S" });
t("king safety: a king walk that gives up castling is said and tagged", g && /Kf1 gives up castling/.test(g.punish + g.diag.error) && /brings your king out of the centre/.test(g.bestWhy), g);
t("illegal input never throws or invents: an impossible move = null", C({ fen: "8/8/8/8/8/8/8/K6k w - - 0 1", played: { from: "a1", to: "a8" }, bestUci: "a1b1" }) === null);
t("only the names of the moves are known (the schedule, the framework video): no claim about their answer", (() => { const z = C({ fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", no: 4, played: { san: "d3" }, bestSan: "Qxf7#", loss: 900, k: "P" }); return z && z.kind === "missedMate" && !z.reply && /Qxf7#/.test(z.punish); })());
const h = L.concreteHTML(a);
t("concreteHTML: four numbered lines, the tag and how easy it is to see", (h.match(/lc145-n/g) || []).length === 4 && /What happens:/.test(h) && /Ask yourself:/.test(h) && /lc145-chip">Hanging piece/.test(h) && /Easy to see/.test(h), h);

console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
