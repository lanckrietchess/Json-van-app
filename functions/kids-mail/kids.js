/* kids-mail (9.93.0, LC125): the parents' mails of Kids mode.
   POST /cron        (header x-kids-key = the vault secret kids_cron_key, or KIDS_CRON_KEY): the weekly report to every parent who
                     opted in and whose child used kids mode this week (pg_cron, Sunday 16:07 UTC); at most once every 6 days.
   POST /milestones  (same key): the 500 Elo milestone mail with the Pro code, once per child (pg_cron, every hour).
   POST /test        (the owner's JWT): the weekly report of the owner's own kids row, or a sample, to the owner's e-mail.
   Mails go through Resend (RESEND_API_KEY + WELCOME_FROM, optional KIDS_REPLY_TO); without them every mail is logged as no_mail and
   the parent still sees the same report in the app (kids mode > Grown-ups). Nothing personal leaves the database except to that parent.
   Pure parts (weeklyMail, milestoneMail, esc) are tested: node tests/kids_mail.test.mjs. */
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const APP = "https://lanckrietchesstrainerhub.vercel.app";
const RULE_N = 12, BASIC_N = 6;
const wrap = (title, body) => '<!doctype html><html><body style="margin:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0">' +
  '<div style="max-width:560px;margin:0 auto;padding:24px 18px"><p style="margin:0 0 6px;color:#38bdf8;font-weight:bold;font-size:12px;letter-spacing:.08em;text-transform:uppercase">Lanckriet Chess Kids</p>' +
  '<h1 style="margin:0 0 14px;font-size:22px;color:#fff">' + esc(title) + "</h1>" + body +
  '<p style="margin:24px 0 0;font-size:12px;color:#94a3b8">You get this because you use Lanckriet Chess Kids. Stop these mails in the app: Kids mode &gt; Grown-ups &gt; Weekly report. Questions? Just reply.</p></div></body></html>';
const row = (k, v) => '<tr><td style="padding:8px 10px;border-bottom:1px solid #334155;color:#94a3b8">' + esc(k) + '</td><td style="padding:8px 10px;border-bottom:1px solid #334155;color:#fff;font-weight:bold;text-align:right">' + esc(v) + "</td></tr>";
export function weeklyMail(w) {
  const kid = (w.kid || "").trim() || "Your child", rules = (w.done || []).filter((x) => /^r-/.test(x)).length, basics = (w.done || []).filter((x) => /^b-/.test(x)).length;
  const t = w.minutes >= 60 ? Math.floor(w.minutes / 60) + " h " + (w.minutes % 60) + " min" : w.minutes + " min";
  const next = rules < RULE_N ? "Next: the rest of the rules (" + (RULE_N - rules) + " left)." : basics < BASIC_N ? "Next: the basics (" + (BASIC_N - basics) + " left)." : w.bot_level < 500 ? "Next: beat the " + (w.bot_level + 100) + " Elo bot." : "Next: beat the 500 Elo bot 3 times out of 5 for the big milestone.";
  const subject = kid + "'s chess week: " + t + (w.wins ? ", " + w.wins + " bot win" + (w.wins > 1 ? "s" : "") : "");
  const body = '<p style="margin:0 0 12px;line-height:1.5">Here is what ' + esc(kid) + " did in Kids mode in the last 7 days.</p>" +
    '<table style="width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px">' + row("Time on the app", t + " on " + w.days + " day" + (w.days === 1 ? "" : "s")) +
    row("Lessons finished this week", String(w.done_new || 0)) + row("Rules learned", rules + " of " + RULE_N) + row("Basics learned", basics + " of " + BASIC_N) +
    row("Puzzles solved this week", String(w.puzzles_new || 0)) + row("Bot games this week", (w.games || 0) + (w.games ? " (" + (w.wins || 0) + " won)" : "")) + row("Bot level", w.bot_level + " Elo") + "</table>" +
    '<p style="margin:14px 0 0;line-height:1.5">' + esc(next) + "</p>" +
    '<p style="margin:14px 0 0"><a href="' + APP + '/app.html#kids" style="display:inline-block;background:#38bdf8;color:#0f172a;font-weight:bold;text-decoration:none;padding:10px 16px;border-radius:999px">Open Kids mode</a></p>';
  return { subject, html: wrap(kid + "'s chess week", body), text: subject + "\n" + "Time: " + t + ", lessons " + (w.done_new || 0) + ", puzzles " + (w.puzzles_new || 0) + ", bot games " + (w.games || 0) + ", bot level " + w.bot_level + ".\n" + next + "\n" + APP + "/app.html#kids" };
}
export function milestoneMail(w, pct) {
  const kid = (w.kid || "").trim() || "Your child";
  const subject = kid + " beat the 500 Elo bot: a milestone!";
  const body = '<p style="margin:0 0 12px;line-height:1.5">' + esc(kid) + " learned every rule and all the basics, and now beats the 500 Elo bot again and again. That is a real milestone: well done!</p>" +
    '<p style="margin:0 0 12px;line-height:1.5">Ready for the next step? The full app has the openings, the endgames, puzzles from real games, game reviews and the MSPC thinking system Kyenzo uses. Pro is ' + (pct || 20) + "% off the first payment, for you:</p>" +
    '<p style="margin:0 0 12px;font-size:20px;font-weight:bold;color:#4ade80;letter-spacing:.06em">' + esc(w.milestone_code || "") + "</p>" +
    '<p style="margin:0 0 12px;line-height:1.5;color:#cbd5e1">The discount is added by itself when you upgrade with this e-mail address within 60 days. Your child can grow step by step: the full app starts with only the main features, and Kids mode stays one tap away.</p>' +
    '<p style="margin:14px 0 0"><a href="' + APP + '/app.html#upgrades" style="display:inline-block;background:#38bdf8;color:#0f172a;font-weight:bold;text-decoration:none;padding:10px 16px;border-radius:999px">See Pro</a></p>';
  return { subject, html: wrap("A chess milestone", body), text: subject + "\nCode: " + (w.milestone_code || "") + " (" + (pct || 20) + "% off the first Pro payment, within 60 days, with this e-mail)\n" + APP + "/app.html#upgrades" };
}
async function send(env, f, to, m, key) {
  if (!env.RESEND_API_KEY || !env.WELCOME_FROM) return { status: "no_mail", error: "RESEND_API_KEY / WELCOME_FROM not set" };
  const r = await f("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ from: env.WELCOME_FROM, to: [to], subject: m.subject, html: m.html, text: m.text, reply_to: env.KIDS_REPLY_TO || undefined }) });
  if (r.ok) return { status: "sent", error: null };
  let d = ""; try { d = JSON.stringify(await r.json()).slice(0, 300); } catch (e) { d = "HTTP " + r.status; }
  return { status: "error", error: d };
}
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-kids-key" } });
async function keyOk(sql, env, k) {
  if (!k || String(k).length < 16) return false;
  if (env.KIDS_CRON_KEY && k === env.KIDS_CRON_KEY) return true;
  try { const r = await sql`select decrypted_secret as k from vault.decrypted_secrets where name = 'kids_cron_key'`; return !!(r[0] && r[0].k) && r[0].k === k; } catch (e) { return false; }
}
export async function weekly(ctx, now) {
  const { sql, env } = ctx, f = ctx.fetch || fetch, out = [];
  const rows = await sql`select user_id from public.kids_progress where parent_opt and parent_email <> '' and (weekly_sent_at is null or weekly_sent_at < now() - interval '6 days') and updated_at > now() - interval '8 days' limit 500`;
  for (const r of rows) {
    const w = (await sql`select public._kids_week(${r.user_id}::uuid) as w`)[0].w;
    if (!w || !w.to || !w.opt) continue;
    if (!w.minutes && !w.done_new && !w.games && !w.puzzles_new) { out.push("idle"); continue; }   /* no mail for a week without any use */
    const m = weeklyMail(w), s = await send(env, f, w.to, m, "kids-week-" + r.user_id + "-" + Math.floor((now || Date.now()) / (6 * 864e5)));
    await sql`select public._kids_week_done(${r.user_id}::uuid, ${s.status}, ${s.error})`;
    out.push(s.status);
  }
  return out;
}
export async function milestones(ctx) {
  const { sql, env } = ctx, f = ctx.fetch || fetch, out = [];
  const rows = await sql`select user_id from public.kids_progress where milestone_at is not null and milestone_mailed_at is null and parent_email <> '' limit 100`;
  for (const r of rows) {
    const w = (await sql`select public._kids_week(${r.user_id}::uuid) as w`)[0].w; if (!w) continue;
    const s = await send(env, f, w.to, milestoneMail(w, 20), "kids-milestone-" + r.user_id);
    if (s.status !== "error") await sql`update public.kids_progress set milestone_mailed_at = now() where user_id = ${r.user_id}::uuid`;
    await sql`insert into public.kids_mail_log (user_id, kind, to_email, status, error) values (${r.user_id}::uuid, 'milestone', ${w.to}, ${s.status}, ${s.error})`;
    out.push(s.status);
  }
  return out;
}
export async function handle(req, ctx) {
  const { sql, env } = ctx, url = new URL(req.url), path = url.pathname.replace(/^.*\/kids-mail/, "") || "/";
  if (req.method === "OPTIONS") return J({ ok: true });
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  if (path === "/cron" || path === "/milestones") {
    if (!(await keyOk(sql, env, req.headers.get("x-kids-key")))) return J({ ok: false, error: "key" }, 401);
    try { return J({ ok: true, done: path === "/cron" ? await weekly(ctx) : await milestones(ctx) }); } catch (e) { console.error("kids-mail", e); return J({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 500); }
  }
  if (path === "/test") {
    const tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const f = ctx.fetch || fetch;
    const u = await f(String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + tok, apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "" } });
    const me = u.ok ? await u.json() : null; if (!me || !me.id) return J({ ok: false, error: "sign_in" }, 401);
    const adm = (await sql.begin(async (t) => { await t`select set_config('request.jwt.claims', ${JSON.stringify({ sub: me.id, role: "authenticated" })}, true)`; return (await t`select public.is_admin() as a`)[0].a; }));
    if (!adm) return J({ ok: false, error: "not_allowed" }, 403);
    let w = (await sql`select public._kids_week(${me.id}::uuid) as w`)[0].w;
    if (!w) w = { kid: "Lou (sample)", to: me.email, opt: true, minutes: 95, days: 4, done_new: 5, done: ["r-board", "r-rook", "r-bishop", "r-queen", "r-king"], puzzles_new: 12, games: 6, wins: 4, bot_level: 300 };
    const s = await send(env, f, me.email, weeklyMail(w), "kids-test-" + me.id + "-" + Date.now());
    return J({ ok: s.status === "sent", status: s.status, error: s.error, preview: weeklyMail(w).subject });
  }
  return J({ ok: false, error: "not_found" }, 404);
}
