// LC133 (9.97.0): the social function's new parts (functions/social/smm.js + fblogin.js) against the real SQL, with a fake Meta and
// a fake AI provider. Builds its database with tests/lc133_sql.test.py (PostgreSQL 16, database lc133), then:
//  - fblogin pure checks: missing permissions, a Page that was not ticked, a refused token
//  - the Page token Meta refuses ("impersonating a user's page") is made again from the stored long-lived user token, retried, and the
//    account stays connected; when that fails too the account asks for a Reconnect with the exact steps, never a token in the log
//  - /smm/meta_check names the Page, the Instagram account and the missing permissions
//  - Messenger: a page webhook becomes a facebook lead (name asked once), tagged at once (dm_fb, phase, rating); a reply inside the window
//    goes to graph.facebook.com/me/messages with messaging_type RESPONSE; Messenger sync reads platform=messenger
//  - Analyze & tag all leads: the rules for every lead, then the AI (scrubbed, 15 per call, the daily cap), merged; a second run reads
//    nobody again; no AI key = rules only
//  - AI drafts: one draft per person in a bulk job, {app_link} -> a personal link, an answer that fails the checks is skipped, the job
//    continues and ends; no key / no confirm is refused
// Run: node tests/lc133_engine.test.mjs (needs `npm install` in tests/; LC_PG_PASSWORD, default "pg").
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const postgres = require("postgres");
const smm = await import("../functions/social/smm.js");
const fbl = await import("../functions/social/fblogin.js");
const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };

/* ---------- pure ---------- */
const m1 = fbl.fbMissing(["pages_show_list", "instagram_basic", "instagram_manage_messages", "pages_manage_metadata"], [{ scope: "pages_show_list", target_ids: ["777"] }, { scope: "instagram_basic", target_ids: [] }], "1122", "1784");
ok("fbMissing: missing pages_read_engagement + pages_messaging, the Page 1122 not ticked for pages_show_list", m1.missing.join() === "pages_read_engagement,pages_messaging" && m1.unticked.join() === "pages_show_list" && !m1.messenger && m1.dms, m1);
/* 9.130.0 (LC184): the real login of 6 Dec 2026: one right was missing, posting was in it, and two rights nobody uses */
const real = "pages_show_list,ads_management,ads_read,business_management,pages_messaging,instagram_basic,instagram_manage_comments,instagram_content_publish,instagram_manage_messages,pages_manage_metadata,public_profile".split(","), m3 = fbl.fbMissing(real, [], "1122", "1784");
ok("the real login: what is missing, what cannot be done yet, what must go before the review", m3.missing.join() === "pages_read_engagement" && m3.nice.join() === "instagram_manage_insights,pages_read_user_content" && m3.extra.join() === "ads_management,ads_read", m3);
ok("a full login without extras asks for nothing", fbl.fbMissing(fbl.FB_NEED.concat(fbl.FB_NICE, ["public_profile", "email"]), [], "1", "2").extra.length === 0 && fbl.fbExtra(null).length === 0 && fbl.fbExtra(["facebook_login_for_business"]).length === 0);
const m2 = fbl.fbMissing(fbl.FB_NEED, [{ scope: "pages_messaging", target_ids: ["1122"] }], "1122", "1784");
ok("fbMissing: everything granted for the right Page", !m2.missing.length && !m2.unticked.length && m2.messenger, m2);
const imp = { data: { error: { message: "Any of the pages_read_engagement, pages_manage_metadata,\n pages_read_user_content, pages_manage_ads, pages_show_list or\n pages_messaging permission(s) must be granted before impersonating a\n user's page.", code: 190 } } };
ok("fbDead: the impersonating refusal and code 190 are a dead token; another error is not", fbl.fbDead(imp) && fbl.fbDead({ data: { error: { code: 190, message: "x" } } }) && !fbl.fbDead({ data: { error: { code: 10, message: "rate limit" } } }));
ok("the Meta dialog asks to re-show the permissions (auth_type=rerequest) and keeps the config id", /auth_type=rerequest/.test(fbl.fbDialog({ IG_APP_ID: "1", IG_FB_CONFIG_ID: "2" }, "https://x/cb", "s")) && /config_id=2/.test(fbl.fbDialog({ IG_APP_ID: "1", IG_FB_CONFIG_ID: "2" }, "https://x/cb", "s")));
const pt = smm.parseTags('ok {"leads":[{"i":0,"elo":1350,"budget_no":true,"struggles":["Blunders","Hacking"],"summary":"Hangs pieces, call me @bob at bob@x.be"},{"i":7,"elo":1}]}', 2);
ok("parseTags: only known struggles, a rating in range, a scrubbed summary, out-of-range rows dropped", pt.length === 1 && pt[0].elo === 1350 && pt[0].struggles.join() === "Blunders" && !/bob@x|@bob/.test(pt[0].summary), pt);
ok("parseTags: not JSON = null", smm.parseTags("sorry", 3) === null);
const pd = smm.parseDrafts('{"drafts":[{"i":0,"text":"Hey {first_name}, try this https://evil.example {app_link} {app_link} {coupon}"},{"i":1,"text":"short"},{"i":2,"text":"Hey, the app now reviews your last game, have a look"}]}', 3);
ok("parseDrafts: other links and placeholders out, {app_link} once, too short dropped, missing {app_link} added", pd.length === 2 && pd[0].text === "Hey {first_name}, try this {app_link}" && pd[1].text.endsWith(" {app_link}") && pd[1].i === 2, pd);
ok("the tag prompt has no names: it gets what it is given (scrubbed before)", /Tijdnood/.test(smm.tagPrompt([{ i: 0, msgs: [] }])));

/* ---------- database ---------- */
execFileSync("python3", [ROOT + "tests/lc133_sql.test.py"], { stdio: "ignore" });
const sql = postgres({ host: "127.0.0.1", database: "lc133", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
const OWN = "00000000-0000-0000-0000-0000000000ff";
const ws = (await sql`select id from public.smm_workspaces where kind = 'owner'`)[0].id;
const PAGE = "1246488718553173", IG = "17841476721627199";
const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, page_id, status, scopes, stats, connected_at)
  values (${ws}::uuid, 'instagram', ${IG}, 'lanckrietchess', ${PAGE}, 'connected', 'pages_show_list,pages_messaging,instagram_basic,instagram_manage_messages,pages_manage_metadata', ${sql.json({ page_id: PAGE, page_name: "Lanckriet Chess", messenger: true })}, now())
  on conflict (workspace_id, platform) do update set external_id = excluded.external_id, page_id = excluded.page_id, status = 'connected', scopes = excluded.scopes, stats = excluded.stats returning id`)[0].id;
await sql`insert into public.smm_tokens (account_id, access_token, refresh_token) values (${acc}::uuid, 'EAADEADPAGE', 'EAALONGUSER') on conflict (account_id) do update set access_token = 'EAADEADPAGE', refresh_token = 'EAALONGUSER'`;
let calls = [], mid = 0, pageTok = "EAANEWPAGE", userOk = true, aiAnswers = [];
const R = (s, d) => ({ ok: s < 400, status: s, json: async () => d });
const fetchF = async (url, opt) => {
  url = String(url); const body = opt && opt.body ? (/^\{/.test(String(opt.body)) ? JSON.parse(opt.body) : String(opt.body)) : null; calls.push({ url, body });
  const tok = url.indexOf("access_token=") >= 0 ? new URL(url).searchParams.get("access_token") : String((opt && opt.headers && opt.headers.Authorization) || "").replace(/^Bearer /, "");
  if (url.startsWith("https://api.anthropic.com/v1/messages")) { const a = aiAnswers.shift(); return a ? R(200, { content: [{ text: a }] }) : R(500, { error: { message: "no fake answer" } }); }
  if (url.startsWith("https://graph.facebook.com/v21.0/")) {
    if (tok === "EAADEADPAGE") return R(400, imp.data);
    if (url.startsWith("https://graph.facebook.com/v21.0/" + PAGE + "?")) return userOk && tok === "EAALONGUSER" ? R(200, { id: PAGE, name: "Lanckriet Chess", access_token: pageTok }) : R(400, imp.data);
    if (url.startsWith("https://graph.facebook.com/v21.0/me?")) return R(200, { id: PAGE, name: "Lanckriet Chess" });
    if (url.startsWith("https://graph.facebook.com/v21.0/" + IG + "?")) return R(200, { id: IG, username: "lanckrietchess", followers_count: 5000, media_count: 300 });
    if (url.startsWith("https://graph.facebook.com/v21.0/" + IG + "/media?")) return R(200, { data: [] });
    if (url.startsWith("https://graph.facebook.com/v21.0/psid-")) return R(200, { first_name: "Frank", last_name: "Smith" });
    if (url.startsWith("https://graph.facebook.com/v21.0/me/conversations?")) {
      const plat = new URL(url).searchParams.get("platform");
      return R(200, { data: plat === "messenger" ? [{ id: "c1", participants: { data: [{ id: "psid-m1", name: "Mia Messenger" }, { id: PAGE, name: "Lanckriet Chess" }] },
        messages: { data: [{ id: "mm1", created_time: new Date(Date.now() - 3600e3).toISOString(), from: { id: "psid-m1", name: "Mia Messenger" }, message: "I keep losing on time, 1100 blitz" },
          { id: "mm0", created_time: new Date(Date.now() - 7200e3).toISOString(), from: { id: PAGE, name: "Lanckriet Chess" }, message: "Hey Mia, how is your chess going?" }] } }] : [] });
    }
    if (/\/me\/messages$/.test(url)) return R(200, { message_id: "mid.fb." + (++mid) });
    return R(404, { error: { message: "no fake " + url.slice(0, 80) } });
  }
  return R(404, { error: { message: "no fake" } });
};
const ctx = { sql, env: { SUPABASE_URL: "https://x.supabase.co" }, fetch: fetchF, sleep: async () => {} };

/* the dead Page token is renewed from the login and the sync goes on */
let r = await smm.syncIg(ctx, ws);
let tk = (await sql`select access_token from public.smm_tokens where account_id = ${acc}::uuid`)[0].access_token;
ok("a refused Page token is made again from the stored user token, the sync succeeds", r.ok && tk === "EAANEWPAGE" && calls.some((c) => c.url.startsWith("https://graph.facebook.com/v21.0/" + PAGE + "?") && /access_token=EAALONGUSER/.test(c.url)), r);
ok("the account stays connected and the renewal is in the Activity log", (await sql`select status from public.smm_accounts where id = ${acc}::uuid`)[0].status === "connected" && (await sql`select count(*)::int n from public.smm_log where workspace_id = ${ws}::uuid and detail like 'Meta Page token renewed%'`)[0].n === 1);
/* when the login itself is gone: Reconnect with the exact steps */
await sql`update public.smm_tokens set access_token = 'EAADEADPAGE' where account_id = ${acc}::uuid`; userOk = false;
r = await smm.syncIg(ctx, ws);
const a2 = (await sql`select status, last_error, stats from public.smm_accounts where id = ${acc}::uuid`)[0];
ok("the login is gone too: the account asks for a Reconnect (tick the Page AND the Instagram account)", !r.ok && r.reconnect && a2.status === "error" && /Reconnect/.test(a2.last_error) && /tick your Facebook Page AND your Instagram account/.test(a2.last_error) && a2.stats.needs_reconnect === true, { r, a2 });
ok("no token in the Activity log", !(await sql`select count(*)::int n from public.smm_log where workspace_id = ${ws}::uuid and (detail like '%EAA%' or meta::text like '%EAA%')`)[0].n);
userOk = true;
const mc = await smm.metaCheck(ctx, ws);
ok("meta_check: renews the token, names the Page and the Instagram account, no token in the answer", mc.ok && mc.alive && mc.healed && mc.page.name === "Lanckriet Chess" && mc.instagram.username === "lanckrietchess" && mc.missing.join() === "pages_read_engagement" && mc.messenger && !JSON.stringify(mc).includes("EAA"), mc);
ok("after meta_check the account is connected again", (await sql`select status from public.smm_accounts where id = ${acc}::uuid`)[0].status === "connected");

/* Messenger: a page webhook */
calls = [];
const ing = await smm.ingest(ctx, { object: "page", entry: [{ id: PAGE, time: 1, messaging: [{ sender: { id: "psid-f1" }, recipient: { id: PAGE }, timestamp: 1, message: { mid: "m.fb.in1", text: "Hi! I'm rated 950 and I blunder my queen every game" } }] }] });
const fl = (await sql`select * from public.smm_leads where workspace_id = ${ws}::uuid and ext_user_id = 'psid-f1'`)[0];
if (!fl) { console.log("ingest", ing, await sql`select kind, detail from public.smm_log where workspace_id = ${ws}::uuid order by at desc limit 5`); }
ok("a Messenger message becomes a facebook lead in the Page's workspace, with the person's name", fl && fl.platform === "facebook" && fl.display_name === "Frank Smith" && ing.indexOf("no_workspace") < 0, { ing, fl });
ok("tagged at once: phase, rating 950, Blunders", fl && fl.elo === 950 && fl.tags.includes("ELO 800-1200") && fl.tags.includes("Struggle: Blunders") && fl.tags.some((t) => /^Fase 1/.test(t)), fl && fl.tags);
const ing2 = await smm.ingest(ctx, { object: "page", entry: [{ id: PAGE, time: 2, messaging: [{ sender: { id: PAGE }, recipient: { id: "psid-f1" }, timestamp: 2, message: { mid: "m.fb.echo", text: "our own", is_echo: true } }] }] });
ok("our own Page never becomes a lead (loop guard)", !(await sql`select count(*)::int n from public.smm_leads where ext_user_id = ${PAGE}`)[0].n, ing2);
const dr = (await sql`insert into public.smm_drafts (workspace_id, lead_id, kind, body, reason) values (${ws}::uuid, ${fl.id}::uuid, 'reply', 'Hey Frank, which opening do you play?', 'test') returning *`)[0];
calls = [];
const sd = await smm.sendDraft(ctx, ws, OWN, Object.assign({}, dr, { ext_user_id: fl.ext_user_id, last_in_at: new Date().toISOString(), handle: fl.handle, platform: "facebook" }), dr.body);
const sent = calls.find((c) => /\/me\/messages$/.test(c.url));
ok("a Messenger reply inside the window: graph.facebook.com/me/messages, messaging_type RESPONSE, the Page token", sd.ok && sent && sent.url === "https://graph.facebook.com/v21.0/me/messages" && sent.body.messaging_type === "RESPONSE" && sent.body.recipient.id === "psid-f1", { sd, sent });
const old = await smm.sendDraft(ctx, ws, OWN, Object.assign({}, dr, { ext_user_id: fl.ext_user_id, last_in_at: new Date(Date.now() - 50 * 3600e3).toISOString(), handle: "", platform: "facebook" }), dr.body);
ok("after 24 h: Copy & open in the Page inbox", !old.ok && old.manual && /Messenger/.test(old.error) && /business\.facebook\.com/.test(old.open), old);
calls = [];
const sy = await smm.syncDms(ctx, ws, { platform: "facebook" });
const mia = (await sql`select * from public.smm_leads where workspace_id = ${ws}::uuid and ext_user_id = 'psid-m1'`)[0];
ok("Messenger sync: platform=messenger, the conversation with its name and both sides", sy.ok && sy.done && calls.some((c) => /platform=messenger/.test(c.url)) && mia && mia.platform === "facebook" && mia.display_name === "Mia Messenger"
  && (await sql`select count(*)::int n from public.smm_messages where lead_id = ${mia.id}::uuid`)[0].n === 2, { sy: sy.job && sy.job.label, mia });

/* Analyze & tag all leads */
r = await smm.tagAll(ctx, ws, {});
ok("no AI key: the rules tag every lead, the AI part says no_key", r.ok && r.tagged >= 5 && r.ai.error === "no_key" && r.counts["Struggle: Tijdnood"] >= 1, r);
const sec = (await sql`insert into vault.secrets (secret, name) values ('sk-ant-test', ${"smm_ai_" + ws}) returning id`)[0].id;
await sql`insert into public.smm_ai (workspace_id, provider, model, key_hint, secret_id) values (${ws}::uuid, 'anthropic', 'claude-test', '••••test', ${sec}::uuid) on conflict (workspace_id) do update set secret_id = excluded.secret_id, provider = 'anthropic'`;
const waiting = (await sql`select count(*)::int n from public.smm_leads where workspace_id = ${ws}::uuid and last_in_at is not null and (ai_tagged_at is null or ai_tagged_at < last_in_at)`)[0].n;
aiAnswers = [JSON.stringify({ leads: Array.from({ length: 15 }, (_, i) => ({ i, elo: i === 0 ? 1777 : null, budget_no: false, struggles: i === 0 ? ["Opening"] : [], summary: i === 0 ? "Struggles with openings" : "" })) })];
calls = [];
r = await smm.tagAll(ctx, ws, { ai_only: true });
const aiCall = calls.find((c) => c.url.startsWith("https://api.anthropic.com"));
ok("with the workspace's key: one AI call for up to 15 people, then the rest", r.ok && r.ai.calls >= 1 && r.ai.tagged >= 1 && aiCall && aiCall.body.model === "claude-test", r);
ok("what goes to the AI is scrubbed: no handles, e-mails or links", aiCall && !/@\w|https?:\/\/|psid-/.test(aiCall.body.messages[0].content), aiCall && aiCall.body.messages[0].content.slice(0, 300));
const leftAfter = (await sql`select count(*)::int n from public.smm_leads where workspace_id = ${ws}::uuid and last_in_at is not null and (ai_tagged_at is null or ai_tagged_at < last_in_at)`)[0].n;
ok("a second run reads nobody again who has nothing new", waiting > 0 && leftAfter === 0, { waiting, leftAfter });
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ ai_tags_daily: 1 })} where id = ${ws}::uuid`;
await sql`update public.smm_leads set ai_tagged_at = null where workspace_id = ${ws}::uuid`;
r = await smm.tagAll(ctx, ws, { ai_only: true });
ok("the AI daily cap is kept", r.ok && r.ai.capped && r.ai.calls === 0, r);
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ ai_tags_daily: 40 })} where id = ${ws}::uuid`;

/* AI drafts for an app update */
ok("AI drafts need a confirm", (await smm.aiDrafts(ctx, ws, OWN, { note: "The app now reviews your last game." })).error === "confirm");
const people = (await sql`select id from public.smm_leads where workspace_id = ${ws}::uuid and last_in_at is not null order by last_in_at desc limit 4`).map((x) => x.id);
aiAnswers = [JSON.stringify({ drafts: [{ i: 0, text: "Hey {first_name}, the app now reviews your last game for free: {app_link}" }, { i: 1, text: "Hey, quick update https://spam.example take a look {app_link}" }, { i: 2, text: "no" }] })];
calls = [];
await sql`update public.smm_bulk set created_at = now() - interval '2 days' where workspace_id = ${ws}::uuid`;   /* the SQL test made 6 jobs today */
r = await smm.aiDrafts(ctx, ws, OWN, { confirm: true, name: "Update test", note: "The app now reviews your last game for free.", leads: people });
if (!r.bulk) console.log("aiDrafts", r);
const drafts = r.bulk ? await sql`select d.body, l.platform from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.bulk_id = ${r.bulk}::uuid` : [];
const dc = calls.find((c) => c.url.startsWith("https://api.anthropic.com"));
ok("AI drafts: one draft per person that passed the checks, each with a personal link, the rest skipped", r.ok && r.done && r.drafted === 2 && r.skipped === 2 && drafts.length === 2 && drafts.every((d) => /app\.html\?src=inv&inv=/.test(d.body) && !/spam\.example/.test(d.body)), { r, drafts });
ok("the prompt carries his own DMs as the style examples and the update", dc && /His own DMs/.test(dc.body.messages[0].content) && /reviews your last game for free/.test(dc.body.messages[0].content));
const job = r.bulk ? (await sql`select status, filter from public.smm_bulk where id = ${r.bulk}::uuid`)[0] : null;
ok("it is a normal bulk job (send / Copy & open as in 9.96.0)", job && job.filter.ai === true && job.status === "ready");
await sql`delete from public.smm_ai where workspace_id = ${ws}::uuid`;
ok("without an AI key the drafts are refused with what to do", /AI key/.test((await smm.aiDrafts(ctx, ws, OWN, { confirm: true, note: "x".repeat(20) })).error));

await sql.end();
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
