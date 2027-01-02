/* 9.132.0: the automatic road (LC186), the list of what is in Pro (LC173.getsOf), the texts of both ways on the Review link page (LC185) and the slip in a typed
   address (LC155). Only the pure parts. node tests/lc186_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path"), ROOT = path.join(__dirname, "..");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 500) : "")); } };
const L = require("../lc186.js"), T = L._t, R = require("../lc185.js")._t, DAY = 864e5, NOW = Date.UTC(2026, 11, 25, 12);

/* 1. who gets the short schedule, and when the app opens on it */
t("on the road: the short schedule, for three days", T.wants({ road: true }, NOW) && T.wants({ road: true, at: NOW - 2 * DAY }, NOW) && !T.wants({ road: true, at: NOW - 4 * DAY }, NOW));
t("not for a member, the owner or somebody else; not after \"See my full schedule\"", !T.wants({ road: false }, NOW) && !T.wants({ road: true, full: NOW }, NOW));
t("a later visit without a page opens on it, a link to a page does not", T.starts({ road: true, reviewed: true, hash: "" }, NOW) && !T.starts({ road: true, reviewed: true, hash: "new-year" }, NOW) && !T.starts({ road: true, reviewed: false, hash: "" }, NOW));
t("their schedule opens on the first evening; from the second day on the training of the day does", T.starts({ road: true, reviewed: true, hash: "", at: NOW - 36e5 }, NOW) && !T.trains({ road: true, reviewed: true, hash: "", at: NOW - 36e5 }, NOW) && !T.starts({ road: true, reviewed: true, hash: "", at: NOW - DAY }, NOW) && T.trains({ road: true, reviewed: true, hash: "", at: NOW - DAY }, NOW));
t("who chose free training gets it at once, and keeps it", T.trains({ road: true, reviewed: true, hash: "", free: NOW, at: NOW }, NOW) && !T.starts({ road: true, reviewed: true, hash: "", free: NOW, at: NOW }, NOW) && !T.trains({ road: true, reviewed: true, hash: "openings", free: NOW }, NOW) && !T.trains({ road: false, reviewed: true, hash: "" }, NOW));
t("who said no in the chat sees the free days first", T.declined({ answer: "no" }) && T.declined({ no2: 1 }) && !T.declined({ answer: "yes" }) && !T.declined(null));

/* 2. what holds them back */
const W = (k, elo) => ({ k, elo }), m = (k, ph, o) => Object.assign({ k, ph, fen: "x", from: "e2", to: "e4", san: "e4" }, o);
let l = T.leaksOf({ wps: [W("M", 60), W("C", 50), W("P", 40)], mistakes: [m("M", "opening"), m("C", "middlegame")], phases: [] });
t("two leaks at most, one per kind of work (C and P train the same way)", l.length === 2 && l[0].cat === "review" && l[1].cat === "tactics" && l[1].k === "C" && l[0].elo === 60, l);
l = T.leaksOf({ wps: [W("S", 80)], mistakes: [m("S", "endgame")], phases: [{ k: "opening", src: "games", worst: true }] });
t("a leak in Specifics gets the words of its phase; a weak phase only from their games", l[0].cat === "endgame" && /endgame/.test(l[0].pain) && l[1].cat === "opening", l);
t("no Working Point yet: the mistakes of the review", T.leaksOf({ wps: [], phases: [], mistakes: [m("P", "middlegame"), m("P", "opening")] })[0].n === 2);
t("nothing known: nothing said", T.leaksOf(null).length === 0 && T.leaksOf({ wps: [], phases: [{ k: "endgame", src: "review", worst: true }], mistakes: [] }).length === 0);
t("no words that need more than one game", !/keep|always|every game/i.test(Object.values(T.PAIN).join(" ")), T.PAIN);
const M2 = { mistakes: [m("C", "x", { san: "Qh5" }), m("M", "x", { san: "Nxf7" })] };
t("the board shows their own mistake of that leak", T.example(M2, { k: "M" }).san === "Nxf7" && T.example(M2, { k: "S" }).san === "Qh5" && T.example({ mistakes: [] }, null) === null);

/* 3. four weeks */
const wk = (cs) => T.weeksOf(cs.map((c) => ({ cat: c }))).map((x) => x.cat).join();
t("their leaks first, the numbers last", wk(["review", "endgame"]) === "review,endgame,opening,proof" && wk(["middlegame"]) === "middlegame,opening,endgame,proof", [wk(["review", "endgame"]), wk(["middlegame"])]);
t("looking at threats and at shots is one week, not two", wk(["review", "tactics"]) === "review,opening,middlegame,proof" && wk(["tactics", "review"]) === "tactics,opening,middlegame,proof", wk(["review", "tactics"]));
t("no leak known: a complete month", wk([]) === "tactics,opening,middlegame,proof" && T.weeksOf([]).map((x) => x.w).join("") === "1234");
const C = { op: 96, lines: 1239, groups: 4, mg: 38, eg: 42, games: 6208, pos: 24998 };
t("what a week uses is counted, never typed in", T.inPro("opening", C) === "96 opening chapters" && T.inPro("review", C) === "24,998 positions from my games" && T.inPro("proof", C) === "" && T.inPro("opening", null) === "");

/* 4. where the page comes from */
t("one game, more on the way", T.madeFrom({ analysed: 0 }).busy && /just went through/.test(T.madeFrom(null).t));
t("some games read", T.madeFrom({ analysed: 3, target: 10 }).t === "Made from 3 of your games. I am reading 7 more, so this page gets sharper by itself." && T.madeFrom({ analysed: 40, target: 40 }).t === "Made from your last 40 games.");
t("without an account it says whose game it was", /my own lost games/.test(T.madeFrom({ site: "kyenzo" }).t) && T.demo({ site: "kyenzo" }) && !T.demo({ site: "chesscom", user: "anna" }));
const f = T.FAQ.map((x) => x[1]({ days: 7, first: "€9.99", std: "€39" })).join(" "), f0 = T.FAQ.map((x) => x[1]({ days: 0, first: "€9.99", std: "€39" })).join(" ");
t("the questions: what they pay today, with and without free days, and the money back", /Nothing\. You get 7 free days first/.test(f) && /^€9\.99 for your first month/.test(f0) && /14 days/.test(f) && !/undefined|NaN/.test(f + f0), f);
t("the review's buttons: on, or straight to the schedule; the end asks no sign-up", /data-lc42-next/.test(L.stepHTML(true)) && /data-lc186-go/.test(L.stepHTML(true)) && !/data-lc42-next/.test(L.stepHTML(false)) && /no sign-up/.test(L.endHTML(true)) && !/no sign-up/.test(L.endHTML(false)));

/* 5. what is in Pro: the list of his New Year message */
const doc = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({}), head: { appendChild() {} }, readyState: "loading" };
const ctx = { console, document: doc, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, Date, Math, JSON, Intl, location: { hash: "" }, navigator: { language: "en-GB" }, addEventListener() {}, matchMedia: () => ({ matches: false }) };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, "lc173.js"), "utf8") + "\n;this.LC173=LC173;", ctx);
const g = ctx.LC173._t.getsOf(null, C).join(" | "), g2 = ctx.LC173._t.getsOf({ promise: "Never lose the opening" }, null).join(" | ");
t("counted: openings, chapters, lines, middlegame, endgame, his games", ["4 openings, 96 chapters, 1,239 lines", "38 middlegame chapters", "42 endgame chapters", "6,208 of my own games", "MSPC", "before and after"].every((x) => g.includes(x)), g);
t("no counts yet: no numbers, and the promise for their leak first", /^Never lose the opening\. \| Every course and every level open\./.test(g2) && !/undefined|NaN|\b0 /.test(g2), g2);

/* 6. the two ways: the texts he copies */
t("one link for everybody", R.appMsg("https://x/l/dm1").endsWith(": https://x/l/dm1") && /for free/.test(R.appMsg("")));
const d = { no: 5, side: "w", played: "Nxf7", best: "Bxf7+", punish: "Qxg2 attacks your rook on h1. That costs you a rook.", better: "Bxf7+ comes with check.", k: "M" };
t("about one game: what happened, the better move, one question", R.talkMsg(d) === "About that game: you played 5. Nxf7. Qxg2 attacks your rook on h1. That costs you a rook. Better was Bxf7+: it comes with check. Does it happen more often that you miss what their last move threatens?", R.talkMsg(d));
t("a habit is only named when at least half of the games show it", /In 4 of them your biggest mistake was the same kind/.test(R.talkMsg(Object.assign({ more: { n: 6, hits: 4 } }, d))) && /^About that game/.test(R.talkMsg(Object.assign({ more: { n: 6, hits: 2 } }, d))) && /^About that game/.test(R.talkMsg(Object.assign({ more: { n: 1, hits: 1 } }, d))));
t("Black's move has three dots; nothing is made up when the reason is not known", R.talkMsg({ no: 12, side: "b", played: "Qd8", k: "" }) === "About that game: you played 12...Qd8. Do you see why?", R.talkMsg({ no: 12, side: "b", played: "Qd8", k: "" }));
const P = { first: "€9.99", std: "€39", days: 7, last: "10 January", cut: true }, o = R.offerMsg("M", C, P);
t("the offer: their habit, what is in it, the first month, the last day, the free days, the money back", ["before every move you ask what their last move threatens", "4 openings with 96 chapters, 38 middlegame chapters, 42 endgame chapters and a training schedule", "€9.99 instead of €39 (until 10 January)", "7 free days first", "all your money back"].every((x) => o.includes(x)), o);
const o2 = R.offerMsg("", C, { first: "€19.99", std: "€39", days: 0, last: "", cut: true });
t("after the sale: the price of that day, no old date; without a price no price", /€19\.99 instead of €39\./.test(o2) && !/January|free days/.test(o2) && !/€/.test(R.offerMsg("", C, null)), o2);
t("yes: the link and what to do", R.yesMsg("https://x/newyear").startsWith("Here it is: https://x/newyear ") && /e-mail address/.test(R.yesMsg("")));
const all = [g, g2, f, f0, o, o2, R.yesMsg(""), R.appMsg(""), R.talkMsg(d)].join(" ") + Object.values(T.WEEK).map((x) => x.t + x.d).join(" ");
t("no promise of a rating and never \"lifetime\"", !/lifetime|for life|forever|guarantee|\+\d+ ?elo|elo in/i.test(all));

/* 7. a slip in a well-known mail address */
const c5 = Object.assign({}, ctx, { document: Object.assign({}, doc, { documentElement: { classList: { add() {} } } }), CONFIG: {}, URLSearchParams, URL }); c5.window = c5; vm.createContext(c5);
let S5 = null; try { vm.runInContext(fs.readFileSync(path.join(ROOT, "lc155.js"), "utf8") + "\n;this.LC155=LC155;", c5); S5 = c5.LC155._t; } catch (e) { console.log(e.message); }
t("anna@gmial.com -> gmail.com; a good or a rare address stays", S5 && S5.slip("anna@gmial.com") === "anna@gmail.com" && S5.slip("a@hotmail.con") === "a@hotmail.com" && S5.slip("a@gmail.com") === "" && S5.slip("a@mycompany.be") === "" && S5.slip("nope") === "");

/* 8. three positions for free (9.132.1) */
const T0 = 1e12, tr = { r: "kgames", at: T0 };
t("the calm page: only on this road, only the page they tapped, two hours, not after the full schedule", T.tries({ road: true, tr, route: "kgames" }, T0 + 6e4) && !T.tries({ road: false, tr, route: "kgames" }, T0) && !T.tries({ road: true, tr, route: "trim" }, T0) && !T.tries({ road: true, tr, route: "kgames" }, T0 + 3 * 36e5) && !T.tries({ road: true, full: 1, tr, route: "kgames" }, T0) && !T.tries({ road: true, route: "kgames" }, T0));
t("how it went, as it was", T.doneTitle(3, 3) === "All 3 at the first try." && T.doneTitle(1, 3) === "You found 1 of 3 at the first try." && T.doneTitle(0, 3) === "That was your first taste of week 1.");
t("the texts claim nothing the courses do not have", !/every move/.test(T.WEEK.opening.d) && !/day 1/i.test(Object.values(T.WEEK).map((x) => x.d).join(" ")));

console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
