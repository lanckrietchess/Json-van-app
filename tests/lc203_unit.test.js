/* 9.139.0: the road behind one link (LC203): the pure parts, the words of the page, and that the page promises nothing the app does not say. node tests/lc203_unit.test.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 500) : "")); } };
const L = require("../lc203.js"), T = L._t, DAY = 864e5, NOW = Date.UTC(2027, 0, 20, 12), iso = d => new Date(NOW - d * DAY).toISOString();

/* 1. the links */
t("a link per place, with the source in it", T.linkOf("tt").endsWith("/start/tt") && T.linkOf("yt").endsWith("/start/yt"));
t("ManyChat's link carries the name and the Instagram name", T.linkOf("ig").endsWith("/start/ig?n={{first_name}}&ig={{ig_username}}"));
const msg = k => T.textOf(T.PLACES.find(p => p.k === k));
t("a chat in his own words: the question without a link, the offer to help without a link, and then the link", /^Hey, how’s your chess going\?$/.test(msg("m1")) && /^Want to see how I can help you\?.*free and paid\.$/.test(msg("m2")) && !/http|lanckriet/.test(msg("m1") + msg("m2")) && /https:\/\/[^ ]+\/start\/dm /.test(msg("m3")));
t("five minutes a day for free: every day, or three days, and nothing else in it", L.schedOf("all").days.length === 7 && L.schedOf("3").days.join() === "1,3,5" && L.schedOf("all").sessions.length === 7 && L.schedOf("3").sessions.every(x => x.min === 5 && x.href === "#today"), L.schedOf("3"));
t("they answer with a number: the next message has it in the link", [2, 5, 8, 9, 10].every(n => T.nextOf(n).endsWith("/start/dm?s=" + n)) && [2, 5, 8, 9, 10].every(n => (T.nextOf(n).match(/\?(?!s=)/g) || []).length <= 1), [2, 5, 8, 9, 10].map(T.nextOf));
t("its words fit the number: thanks, a 5, an 8, nice", /^Thanks for being honest\. What holds you back/.test(T.nextOf(2)) && /^A 5\. What holds you back/.test(T.nextOf(5)) && /^An 8\. What stands between you and a 10\?/.test(T.nextOf(8)) && /^Nice, a 10! Then/.test(T.nextOf(10)));

/* 2. where people stop */
let r = T.steps({ opened: 40, score: 30, struggle: 28, done: 15, ask: 14, yes: 8, pay: 4, paid: 2 });
t("the step that loses the most people", r.L[r.worst].k === "pay" || r.L[r.worst].k === "done", r.L[r.worst]);
t("the shares are of everybody who opened it", r.L[0].p === 100 && r.L[1].p === 75 && r.L[7].p === 5, r.L.map(x => x.p));
t("under ten people nothing is pointed at", T.steps({ opened: 6, score: 1 }).worst === -1 && T.steps({}).worst === -1);

/* 3. "Not right now" */
const p = { days: 7, first: 999, std: 3900 };
t("wants to try first: the free days, or the 14 days when there are none", /7 free days/.test(T.fits("try", p)[0]) && /14 days/.test(T.fits("try", { days: 0 })[0]) && /14 days/.test(T.fits("try", null)[0]));
t("no subscription: the book, one payment", /€9\.99, one payment/.test(T.fits("sub", p)[1]) && /\/buy\/ebook\?src=road/.test(T.fits("sub", p)[2]));
t("too much money: training for free, and the link for a friend", /stay free/.test(T.fits("money", p)[1]) && /#refer/.test(T.fits("money", p)[2]));
t("anything else: Kyenzo himself", /answer it myself/.test(T.fits("else", p)[1]) && /answer it myself/.test(T.fits("nonsense", p)[1]));

/* 4. the number of the first day and the number of today */
const first = (s, g, d) => ({ score: s, goal: g, struggle: "think", at: iso(d) });
t("nothing known yet: the first question; a week later: again; in between: silence", T.turn({ first: null, marks: [] }, NOW) === "first" && T.turn({ first: first(4, 7, 21), marks: [] }, NOW) === "again" && T.turn({ first: first(4, 7, 2), marks: [] }, NOW) === "wait");
t("asked and answered: said, and ten days later again", T.turn({ first: first(4, 7, 21), marks: [{ day: iso(1).slice(0, 10), score: 6 }] }, NOW) === "said" && T.turn({ first: first(4, 7, 30), marks: [{ day: iso(12).slice(0, 10), score: 6 }] }, NOW) === "again");
const S = (a, b, y) => T.saidHTML({ score: a, goal: 7, at: iso(21) }, { score: b, at: iso(0) }, y);
t("up: their own numbers, the wish, and at the end of the month the year", /From a 4 to a 6/.test(S(4, 6, true)) && /You wanted a 7/.test(S(4, 6, true)) && /data-lc174-year/.test(S(4, 6, true)) && !/data-lc174-year/.test(S(4, 6, false)));
t("the same or down: a question, never a sale", /missing/.test(S(6, 5, true)) && /Still a 6/.test(S(6, 6, true)) && !/year/.test(S(6, 5, true)));
T.set({ ok: true, first: first(4, 7, 21), marks: [{ day: iso(0).slice(0, 10), score: 6 }] }); t("the line in the step to the year", /<b>4<\/b>/.test(L.line()) && /<b>6<\/b> now/.test(L.line()) && /Your own goal is a 7/.test(L.line()));
T.set({ ok: true, first: first(6, 7, 21), marks: [{ day: iso(0).slice(0, 10), score: 5 }] }); t("no line when it went down", L.line() === "");
t("a 4, but an 8", L.an("You gave your chess a <b>8</b>, and you want a 9. A 8. a 80") === "You gave your chess an <b>8</b>, and you want a 9. An 8. a 80", L.an("a <b>8</b>"));

/* 5. the page */
const Y = JSON.parse(rd("data/learn/start.json")), html = rd("learn.html"), KINDS = ["think", "openings", "plans", "endgames", "review", "time"], all = JSON.stringify(Y);
t("six lessons and their own words", Y.opts.map(o => o[0]).sort().join() === KINDS.concat("other").sort().join() && KINDS.every(k => fs.existsSync(path.join(ROOT, "data/learn/" + k + ".json")) && Y.gets[k]));
t("an answer for every number", [1, 3, 4, 6, 7, 9, 10].every(n => Y.re.some(x => n <= x[0])) && Y.re[Y.re.length - 1][0] === 10);
t("no promise nobody can keep", !/forever|guarantee|for life|no brainer|limited spots|only \d+ (left|spots)/i.test(all) && /Results differ per person/.test(Y.chart.cap));
t("the climb of Mathijs is 650 points", Y.chart.to - Y.chart.from === 650 && /^525 → 1175 in two months, in 403 rated games/.test(Y.chart.cap));
t("the wire from every lesson to their own game", KINDS.every(k => { const s = JSON.parse(rd("data/learn/" + k + ".json")).steps, b = s[s.length - 1]; return b.k === "bridge" && /username/.test(b.x.join(" ")) && /last lost game/.test(b.x.join(" ")) || k === "time" && /lost your last game/.test(b.x.join(" ")); }));
const grab = (src, name) => { const i = src.indexOf("function " + name + "("), j = src.indexOf("\n", i); return src.slice(i, j); };
const fx = grab(html, "eur") + ";" + grab(html, "words") + ";" + grab(html, "askFor"), P = new Function("Y", fx + ";return {words:words,askFor:askFor}")(Y);
t("what the question asks for is what it costs", P.askFor({ first: 999, month: 1999, ny: true }) === "10 to 20 euros" && P.askFor({ first: 1999, month: 1999, ny: false }) === "20 euros" && P.askFor({ first: 349, month: 699, ny: true }) === "4 to 7 euros" && P.askFor(null) === "10 to 20 euros");
const A = rd("lc155.js"), i = A.indexOf('return"I ask for Pro to start right away. "'), a = A.lastIndexOf("function ", i), name = A.slice(a + 9, A.indexOf("(", a)), keepLine = (A.match(/const keep="[^"]+"/) || A.match(/keep="[^"]+"/) || [""])[0];
t("the box says the same as the box in the app (LC155 " + name + ")", (() => { try { const body = A.slice(a, A.indexOf("\n", i)).replace(/\s+$/, ""), eur = grab(html, "eur"), f = new Function(eur + ";" + (keepLine ? (keepLine.startsWith("const") ? keepLine : "var " + keepLine) + ";" : "") + body + ";return " + name)(); return [{ days: 7, first: 999, std: 3900, cut: true }, { days: 0, first: 999, std: 3900, cut: true }, { days: 7, first: 1999, std: 1999, cut: false }].every(x => f(x) === P.words(x)); } catch (e) { console.log(String(e)); return false; } })());
console.log("lc203_unit: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
