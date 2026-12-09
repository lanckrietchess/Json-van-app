/* 9.93.0 (LC125): the kids-mail function's pure parts and its key check. node tests/kids_mail.test.mjs */
import { weeklyMail, milestoneMail, esc, handle } from "../functions/kids-mail/kids.js";
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n); } };
const w = { kid: "Lou <b>", to: "mum@x.be", opt: true, minutes: 95, days: 4, done_new: 3, done: ["r-board", "r-rook", "b-centre"], puzzles_new: 12, games: 6, wins: 4, bot_level: 300 };
const m = weeklyMail(w);
t("weekly: subject with time and wins", m.subject === "Lou <b>'s chess week: 1 h 35 min, 4 bot wins");
t("weekly: the numbers, and the name escaped in the HTML", /1 h 35 min on 4 days/.test(m.html) && /2 of 12/.test(m.html) && /1 of 6/.test(m.html) && /6 \(4 won\)/.test(m.html) && /300 Elo/.test(m.html) && /Lou &lt;b&gt;/.test(m.html) && !/Lou <b>/.test(m.html));
t("weekly: the next step follows the progress", /the rest of the rules \(10 left\)/.test(m.html) && /beat the 600|basics \(/.test(weeklyMail(Object.assign({}, w, { done: Array.from({ length: 12 }, (_, i) => "r-" + i) })).html) && /3 times out of 5/.test(weeklyMail(Object.assign({}, w, { bot_level: 500, done: Array.from({ length: 12 }, (_, i) => "r-" + i).concat(Array.from({ length: 6 }, (_, i) => "b-" + i)) })).html));
const mm = milestoneMail(Object.assign({}, w, { milestone_code: "KIDS500-ABC123" }), 20);
t("milestone: the code and the 20 % in the mail", /KIDS500-ABC123/.test(mm.html) && /20% off/.test(mm.html) && /#upgrades/.test(mm.html));
t("esc", esc('<a href="x">') === "&lt;a href=&quot;x&quot;&gt;");
const sql = async () => [];
const ctx = { sql, env: {}, fetch: async () => new Response("{}") };
const r = await handle(new Request("https://x/functions/v1/kids-mail/cron", { method: "POST", headers: { "x-kids-key": "wrong-key-0123456789" } }), ctx);
t("cron without the right key: 401", r.status === 401);
const r2 = await handle(new Request("https://x/functions/v1/kids-mail/nope", { method: "POST" }), ctx);
t("unknown route: 404", r2.status === 404);
/* 9.95.0 (LC130): daily / weekly / monthly reports in the parent's language, with the reward time */
{ const m = await import("../functions/kids-mail/kids.js");
  const w = { kid: "Lou", lang: "nl", minutes: 75, days: 3, done: ["r-a", "r-b", "b-c"], done_new: 2, puzzles_new: 5, games: 2, wins: 1, bot_level: 200, reward_earned: 45, reward_given: 30, apps: ["TikTok"] };
  const d = m.reportMail(w, "daily"), mo = m.reportMail(Object.assign({}, w, { lang: "fr" }), "monthly"), de = m.reportMail(Object.assign({}, w, { lang: "de" }), "weekly"), en = m.reportMail(Object.assign({}, w, { lang: "xx", kid: "<b>" }), "weekly");
  t("report nl daily: title, reward rows, the parents' footer in Dutch", d.subject.indexOf("De schaakdag van Lou") === 0 && /Beloningstijd verdiend/.test(d.html) && /45 min \(TikTok\)/.test(d.html) && /Voor ouders/.test(d.html));
  t("report fr monthly and de weekly", /Le mois d'échecs de Lou/.test(mo.subject) && /Schachwoche/.test(de.subject));
  t("an unknown language falls back to English, the name is escaped", /chess week/.test(en.subject) && en.html.indexOf("<b>'s") < 0);
  t("no reward rows when nothing was earned or given", !/Reward time/.test(m.reportMail(Object.assign({}, w, { lang: "en", reward_earned: 0, reward_given: 0 }), "weekly").html));
  const calls = []; const sqlR = async (q, ...v) => { const txt = q.join("?"); calls.push(txt); if (/_kids_report_due/.test(txt)) return [{ u: "u1" }]; if (/_kids_report\(/.test(txt)) return [{ w: Object.assign({}, w, { to: "p@x.be", opt: true }) }]; return []; };
  const sent = [];
  const out = await m.report({ sql: sqlR, env: { RESEND_API_KEY: "k", WELCOME_FROM: "a@b.c" }, fetch: async (u, o) => { sent.push(JSON.parse(o.body)); return new Response("{}", { status: 200 }); } }, "daily", 0);
  t("report(): the due child gets the daily mail and it is logged", out.join() === "sent" && sent[0].to[0] === "p@x.be" && /schaakdag/.test(sent[0].subject) && calls.some((c) => /_kids_report_done/.test(c)));
}
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
