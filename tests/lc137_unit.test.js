/* 9.101.0: the pure parts of LC137 (the Growth dashboard): it renders with no data, partial data and full data without throwing,
   the A/B verdict never names a winner on too little data, the pacing marks, how each step was measured.
   node tests/lc137_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const ctx = { console, document: undefined, window: {}, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, Date, Math, JSON, icon: (n) => "<i class=\"fa-" + n + "\"></i>" };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc137.js"), "utf8").replace(/^\/\*@@module \w+\*\//, "") + "\n;this.LC137=LC137;", ctx);
const L = ctx.LC137._t;

/* 1. empty and broken answers */
const ok = (f) => { try { return f(); } catch (e) { return "THROW " + e.message; } };
t("no data yet: a loading line", /Loading/.test(L.html(null)));
t("an error answer: the plain reason, nothing else", /not in the database yet/.test(L.html({ ok: false, error: "sql" })));
const empty = ok(() => L.html({ ok: true }, { mode: "full", edit: true }));
t("an answer with no fields at all renders (0 everywhere, empty states)", typeof empty === "string" && !/THROW|undefined|NaN/.test(empty) && /No leads in this period yet/.test(empty) && /No variants yet/.test(empty) && /No imports or syncs yet/.test(empty), String(empty).slice(0, 300));
const zero = { ok: true, days: 30, records: 0, goals: { reels_day: 1, pro_week: 4, pro_month: 16, outreach_day: 40, ab_min_n: 30 },
  rhythm: { today: 0, week: 0, week_days: 4, streak: 0, days: [] }, outreach: { today: 0, week: 0, period: 0, leads_period: 0, queue_open: 0, queue_today: 0 },
  funnel: { n: 0, outreach: 0, replied: 0, clicked: 0, linked: 0, tour: 0, pro: 0, book: 0, paid: 0, steps: [], worst: null },
  general: { clicked: 0, linked: 0, tour: 0, pro: 0, book: 0 }, by_source: [], via: {}, sales: { pro_week: 0, pro_month: 0, book_week: 0, book_month: 0, pace_week: 2, pace_month: 5, need_per_day_month: 0.7 },
  ab: [], imports: { runs: [], period: {} } };
const z = L.html(zero, { mode: "full", edit: true });
t("0 leads: the KPI cards show 0 / goal, never NaN", /0 \/ 1/.test(z) && /0 \/ 4/.test(z) && /0 \/ 16/.test(z) && !/NaN|undefined/.test(z));
t("0 leads: the goals form is there for an editor", /data-lc137-goals/.test(z) && /name="pro_week" value="4"/.test(z));
t("0 leads: no goals form for a viewer", !/data-lc137-goals/.test(L.html(zero, { mode: "full", edit: false })));
const c0 = L.html(zero, { mode: "compact" });
t("compact (Data Briefing): KPI cards + funnel + the link, no A/B or log", /Open the Growth dashboard/.test(c0) && !/A\/B tests per variant/.test(c0) && !/Import & Sync log/.test(c0));

/* 2. full data */
const full = JSON.parse(JSON.stringify(zero));
Object.assign(full, { records: 170,
  rhythm: { today: 1, week: 3, week_days: 4, streak: 3, days: [] }, outreach: { today: 12, week: 40, period: 120, leads_period: 140, queue_open: 30, queue_today: 10 },
  funnel: { n: 140, outreach: 120, replied: 36, clicked: 9, linked: 6, tour: 4, pro: 1, book: 2, paid: 3,
    steps: [{ from: "Outreach", to: "Replies", prev: 120, next: 36, rate: 30, lost: 84, few: false }, { from: "Replies", to: "Link clicks", prev: 36, next: 9, rate: 25, lost: 27, few: false },
      { from: "Link clicks", to: "Account linked", prev: 9, next: 6, rate: 66.7, lost: 3, few: true }, { from: "Account linked", to: "Tour done", prev: 6, next: 4, rate: 66.7, lost: 2, few: true },
      { from: "Tour done", to: "Pro / Book", prev: 4, next: 3, rate: 75, lost: 1, few: true }], worst: { from: "Replies", to: "Link clicks", prev: 36, next: 9, rate: 25, lost: 27, few: false } },
  general: { clicked: 5, linked: 2, tour: 1, pro: 0, book: 1 },
  sales: { pro_week: 1, pro_month: 3, book_week: 1, book_month: 2, pro_cents_month: 59850, book_cents_month: 1998, book_month_funnel: 2, pace_week: 2.3, pace_month: 5.2, need_per_day_month: 0.6 },
  by_source: [{ source: "instagram", interaction_type: "follow", n: 80, replied: 20, clicked: 5, linked: 3, tour: 2, pro: 1, book: 1 }],
  via: { outreach_sent: { app: 10, api: 20, import: 0, manual: 90, stripe: 0 }, dm_replied: { app: 0, api: 30, import: 6, manual: 0, stripe: 0 }, converted_pro: { stripe: 1 } },
  ab: [{ test: "Opener: Follow opener", need: 30, enough: false, smallest: 12, total: 25, z: 2.4, metric: "reply_rate", variants: [{ variant: "A", n: 12, replied: 2, reply_rate: 16.7 }, { variant: "B", n: 13, replied: 7, reply_rate: 53.8, manual: true }] },
    { test: "Link: tiktok", need: 30, enough: true, smallest: 40, z: -0.5, metric: "click_rate", variants: [{ variant: "A", n: 40, clicked: 10, click_rate: 25 }, { variant: "B", n: 41, clicked: 9, click_rate: 22 }] }],
  imports: { period: { runs: 4, rows: 900, duplicates: 120, private: 30, unreachable: 12, new_leads: 140, errors: 1, last_sync_all: new Date().toISOString() },
    runs: [{ source: "queue_import", label: "followers_1.json", status: "done", rows: 500, new_leads: 120, duplicates: 100, private: 30, unreachable: 2, started_at: new Date().toISOString(), platform: "instagram" },
      { source: "sync_all", label: "Update & Sync All Channels", status: "error", error: "TikTok: not connected", rows: 0, started_at: new Date().toISOString(), platform: "all" },
      { source: "sync_dms", label: "DM sync", status: "stopped", rows: 40, messages: 300, started_at: new Date().toISOString(), platform: "instagram" }] } });
const f = L.html(full, { mode: "full", edit: true });
t("full: reels 1 / 1 today, 3 / 7 this week, a 3-day streak", /1 \/ 1/.test(f) && /This week 3 \/ 7/.test(f) && /3 days in a row/.test(f));
t("full: Pro this week 1 / 4 behind pace, this month 3 / 16 with what is needed a day", /1 \/ 4/.test(f) && /Behind: 3 by today/.test(f) && /3 \/ 16/.test(f) && /0\.6 a day from now/.test(f));
t("full: book downsells and their revenue", /2 this month · €19\.98/.test(f));
t("full: the worst step is marked (the step row and the sentence)", (f.match(/is-worst/g) || []).length === 1 && /Biggest drop: <b>Replies → Link clicks<\/b>/.test(f));
t("full: a step with few people says so", /few<\/small>/.test(f));
t("full: the general link on its own line", /General link \(TikTok, bio\): 5 clicks/.test(f));
t("full: A/B with too little data never names a winner, even with a big z", /Too little data: 30 leads per variant needed, the smallest has 12/.test(f) && !/B leads on reply rate/.test(f));
t("full: A/B with enough data and a small z says no clear difference", /No clear difference on click rate yet/.test(f));
t("full: a variant set by hand is labelled", /by hand<\/small>/.test(f));
t("full: the import log (rows, new leads, a failed sync, a stopped run)", /followers_1\.json/.test(f) && /TikTok: not connected/.test(f) && />Stopped</.test(f) && /900 rows read/.test(f) && /42 private \/ not reachable/.test(f));
t("full: the steps that lean on imports / hand marks are named", /Still leans on imports or hand marks: <b>Outreach<\/b>/.test(f));
t("full: no NaN or undefined anywhere", !/NaN|undefined/.test(f));

/* 3. the verdict, the pacing, reliance */
const V = L.verdict;
t("verdict: enough data and z >= 1.96 -> B leads", V({ enough: true, z: 2.1, variants: [{}, {}] }).k === "b");
t("verdict: enough data and z <= -1.96 -> A leads", V({ enough: true, z: -3, variants: [{}, {}] }).k === "a");
t("verdict: too few -> few, whatever z says", V({ enough: false, z: 5, smallest: 3, need: 30, variants: [{}, {}] }).k === "few");
t("verdict: one variant -> asks for a B version", V({ variants: [{}] }).k === "one");
const p = L.pace(2, 4, 2.3);
t("pace: 2 of 4 with 2.3 expected = on pace (whole Pro), 50 %, mark near 58 %", p.on && p.pct === 50 && (p.mark === 57 || p.mark === 58));
t("pace: 1 of 4 with 2.3 expected = behind", !L.pace(1, 4, 2.3).on && L.pace(4, 4, 3).done);
const r = L.reliance({ dm_replied: { api: 3, import: 1 }, outreach_sent: { manual: 9, app: 1 } });
t("reliance: share of import / by hand per step, in funnel order", r.length === 2 && r[0].step === "outreach_sent" && r[0].share === 90 && r[1].share === 25);
t("daysOf: week / month / numbers / nonsense", L.daysOf("week") === 7 && L.daysOf("month") === 31 && L.daysOf("90") === 90 && L.daysOf("x") === 30 && L.daysOf("9999") === 365);

/* 4. the lead card */
const lh = L.leadHTML({ ok: true, funnel: { source: "instagram", interaction_type: "follow", outreach_sent_at: "2026-12-01T10:00:00Z", outreach_sent_via: "manual", dm_replied_at: "2026-12-02T10:00:00Z", dm_replied_via: "api", converted_pro_at: "2026-12-05T10:00:00Z", converted_pro_via: "stripe", pro_cents: 19950, ab_test: "Offer", ab_variant: "B", ab_manual: true } }, true);
t("lead card: every step, measured steps cannot be unticked, a hand mark can", (lh.match(/data-lc137-mark=/g) || []).length === 7 && /data-lc137-mark="dm_replied" checked disabled/.test(lh) && /data-lc137-mark="outreach_sent" checked>/.test(lh) && /data-lc137-mark="link_clicked">/.test(lh));
t("lead card: how each step was measured and the payment", />By hand</.test(lh) && />API</.test(lh) && />Stripe</.test(lh) && /Pro €199\.50/.test(lh) && /variant <b>B<\/b> \(by hand\)/.test(lh));
t("lead card: a viewer cannot tick anything", !/data-lc137-mark="link_clicked">/.test(L.leadHTML({ ok: true, funnel: {} }, false)) && !/data-lc137-var/.test(L.leadHTML({ ok: true, funnel: {} }, false)));
t("lead card: no SQL yet = nothing (no error in the card)", L.leadHTML({ ok: false, error: "sql" }, true) === "");
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
