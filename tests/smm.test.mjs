// LC122 (9.88.0): the Social Media Manager's engine (functions/social/smm.js) against the real SQL on a local PostgreSQL 16,
// with a fake Instagram and fake AI providers. Run: node tests/smm.test.mjs (needs `npm install` in tests/ and a local PostgreSQL;
// it creates the database lc122e; LC_PG_PASSWORD = the local postgres password, default "pg"). Covers: the pure helpers, a keyword comment -> lead + public reply + private reply (live) or a
// draft (test mode), the same comment twice (dedup), our own comment (loop guard), the cooldown, an inbound DM -> opener once,
// echoes never trigger and move the step, /smm/send inside and outside the 24 h window, the capture endpoint, the roles on the
// routes, the AI test / analysis through the Vault key, the workspace OAuth state, the token refresh in the cron.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const postgres = require("postgres");
const smm = await import("../functions/social/smm.js");
const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) { pass++; } else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); } };

/* ---------- pure helpers ---------- */
ok("fill", smm.fill("Hey {first_name}, {handle} {topic} {roadmap_link}", { first_name: "Anna Bell", handle: "ab", roadmap_link: "https://r" }) === "Hey Anna, @ab chess https://r");
ok("keyword whole word", smm.matchKeyword("Send me the ROADMAP pls!", ["roadmap"]) === "roadmap" && smm.matchKeyword("roadmaps", ["roadmap"]) === null && smm.matchKeyword("RM", ["rm"]) === "rm");
ok("any comment", smm.matchKeyword("nice", ["x"], true) === "*");
const now = Date.parse("2026-12-04T12:00:00Z");
ok("window open", smm.dmWindow({ last_in_at: "2026-12-04T01:00:00Z" }, now) === "open");
ok("window human", smm.dmWindow({ last_in_at: "2026-12-01T01:00:00Z" }, now) === "human");
ok("window closed", smm.dmWindow({ last_in_at: "2026-11-01T01:00:00Z" }, now) === "closed" && smm.dmWindow({}, now) === "closed");
ok("scrub", smm.scrub("mail a@b.co or @kyenzo, https://x.y/z +32 470 12 34 56") === "mail [email] or @[user], [link] [phone]");
const dg = smm.diagnose({ funnel: [{ stage: 1, name: "Opener", mature: 10, next: 3 }, { stage: 2, name: "Elo", mature: 3, next: 3 }], objections: { price: 4, time: 1 }, objection_stage: { price: 5 }, by_source: [{ source: "comment_keyword", leads: 10, replied: 6 }, { source: "follow_draft", leads: 5, replied: 1 }] });
ok("diagnose: drop, objection, source", dg[0].stage === 1 && dg[0].drop === 70 && dg[1].objection === "price" && dg[2].best === "comment_keyword" && dg[2].worst === "follow_draft", dg);
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "srv", IG_APP_ID: "123", IG_APP_SECRET: "s", SOCIAL_CRON_KEY: "cron-key-0123456789" };
const WS = "11111111-1111-1111-1111-111111111111";
const stt = await smm.wsState(env, "instagram", WS);
ok("workspace state", (await smm.wsCheck(env, "instagram", stt)) === WS && (await smm.wsCheck(env, "instagram", stt.slice(0, -2) + "xx")) === null && (await smm.wsCheck(env, "instagram", await smm.wsState(env, "instagram", WS, Date.now() - 20 * 60e3))) === null);

/* ---------- database ---------- */
const OWN = "00000000-0000-0000-0000-00000000000a", PART = "00000000-0000-0000-0000-00000000000b", MEM = "00000000-0000-0000-0000-00000000000c";
const SETUP = `
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth; create table auth.users(id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('test.uid',true),''), nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create schema vault; create table vault.secrets(id uuid primary key default gen_random_uuid(), secret text, name text unique, description text);
create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
create or replace function vault.create_secret(s text, n text, d text) returns uuid language sql as $$ insert into vault.secrets(secret,name,description) values (s,n,d) returning id $$;
create or replace function vault.update_secret(i uuid, s text, n text, d text) returns void language sql as $$ update vault.secrets set secret = s where id = i $$;
create table public.admin_users(user_id uuid primary key);
create table public.lc7_members(email text, account_type text, banned boolean);
create table public.lc45_payment_events(id bigserial, source text, status text, created_at timestamptz default now());
create table public.social_tokens(platform text primary key, access_token text, account_id text, username text);
create or replace function public._lc26_email() returns text language sql stable as $$ select email from auth.users where id = auth.uid() $$;
grant usage on schema public, auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
insert into auth.users values ('${OWN}','owner@x.be'), ('${PART}','partner@x.be'), ('${MEM}','member@x.be');
insert into public.admin_users values ('${OWN}');
insert into public.lc7_members values ('partner@x.be','business',false), ('member@x.be','free',false);`;
const psql = (args, input) => execFileSync("su", ["postgres", "-c", "psql -q -v ON_ERROR_STOP=1 " + args], { input, encoding: "utf8" });
try { execFileSync("pg_ctlcluster", ["16", "main", "start"], { stdio: "ignore" }); } catch (e) {}
psql('-c "drop database if exists lc122e" -c "create database lc122e"', "");
psql("-d lc122e", SETUP);
psql("-d lc122e", readFileSync(ROOT + "sql/20261204100000_lc122_social_media_manager.sql", "utf8"));
const sql = postgres({ host: "127.0.0.1", database: "lc122e", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
const asUser = async (uid, q) => sql.begin(async (t) => { await t`select set_config('test.uid', ${uid}, true)`; return q(t); });
const ws = (await asUser(OWN, (t) => t`select public.smm_bootstrap() as b`))[0].b.workspaces[0].id;
const wsP = (await asUser(PART, (t) => t`select public.smm_bootstrap() as b`))[0].b.workspaces[0].id;
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ roadmap_link: "https://lanckriet/roadmap" })} where id = ${ws}::uuid`;
await sql`insert into public.social_tokens values ('instagram', 'IGTOKEN', '17841400000000001', 'lanckrietchess')`;

/* ---------- fake providers ---------- */
let calls = [], midN = 0;
const resp = (status, data) => ({ ok: status < 400, status, json: async () => data });
const fakeFetch = async (url, opt) => {
  url = String(url); const body = opt && opt.body ? (typeof opt.body === "string" && opt.body[0] === "{" ? JSON.parse(opt.body) : String(opt.body)) : null;
  calls.push({ url, body, headers: (opt && opt.headers) || {} });
  if (url.endsWith("/auth/v1/user")) { const a = String(opt.headers.Authorization || ""); return a === "Bearer owner-jwt" ? resp(200, { id: OWN }) : a === "Bearer partner-jwt" ? resp(200, { id: PART }) : a === "Bearer member-jwt" ? resp(200, { id: MEM }) : resp(401, {}); }
  if (url === "https://api.anthropic.com/v1/messages") return resp(200, { content: [{ type: "text", text: "OK. 1. What works: replies come fast." }] });
  if (/\/replies$/.test(url)) return resp(200, { id: "reply1" });
  if (/\/messages$/.test(url)) return body.recipient && body.recipient.id === "blocked" ? resp(400, { error: { message: "outside of allowed window" } }) : resp(200, { recipient_id: "x", message_id: "mid.out." + (++midN) });
  if (url.startsWith("https://graph.instagram.com/refresh_access_token")) return resp(200, { access_token: "NEWTOKEN", expires_in: 5184000 });
  if (url.startsWith("https://api.anthropic.com/v1/models")) return opt.headers["x-api-key"] === "sk-ant-good-key-0123456789" ? resp(200, { data: [{ id: "claude-sonnet-4-5" }, { id: "claude-haiku-4-5" }] }) : resp(401, { error: { message: "invalid x-api-key" } });
  if (url === "https://api.anthropic.com/v1/messages") return resp(200, { content: [{ type: "text", text: "OK. 1. What works: replies come fast." }] });
  return resp(404, { error: { message: "no fake for " + url } });
};
const ctx = { sql, env, fetch: fakeFetch };
const IG = "17841400000000001";
const comment = (id, uid, user, text) => ({ object: "instagram", entry: [{ id: IG, time: 1, changes: [{ field: "comments", value: { id, text, from: { id: uid, username: user }, media: { id: "media1" } } }] }] });
const dm = (mid, from, text, echo) => ({ object: "instagram", entry: [{ id: IG, time: 1, messaging: [{ sender: { id: echo ? IG : from }, recipient: { id: echo ? from : IG }, timestamp: 1, message: { mid, text, is_echo: !!echo } }] }] });
const cnt = async (q) => Number((await q)[0].n);

/* comment automation off: lead only */
let r = await smm.ingest(ctx, comment("c1", "u1", "anna", "roadmap please"));
ok("comment off: lead made, nothing sent", r[0] === "comment_off" && (await cnt(sql`select count(*) n from public.smm_leads where workspace_id = ${ws}::uuid and handle = 'anna'`)) === 1 && !calls.some((c) => /messages|replies/.test(c.url)), r);
/* test mode: draft + would_send */
await sql`update public.smm_automations set enabled = true where workspace_id = ${ws}::uuid and kind in ('comment_reply','dm_opener')`;
calls = [];
r = await smm.ingest(ctx, comment("c2", "u2", "bob", "RM"));
const dB = await sql`select d.body, d.kind from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where l.handle = 'bob'`;
ok("test mode: draft with the filled template, no API call", r[0] === "comment_drafted" && dB.length === 1 && /https:\/\/lanckriet\/roadmap/.test(dB[0].body) && !calls.some((c) => /messages|replies/.test(c.url)), { r, dB });
ok("test mode logs would_send", (await cnt(sql`select count(*) n from public.smm_log where workspace_id = ${ws}::uuid and kind = 'would_send'`)) === 1);
/* live */
await sql`update public.smm_automations set live = true where workspace_id = ${ws}::uuid and kind in ('comment_reply','dm_opener')`;
calls = [];
r = await smm.ingest(ctx, comment("c3", "u3", "carl", "can I get the roadmap?"));
const pub = calls.find((c) => /\/c3\/replies$/.test(c.url)), priv = calls.find((c) => /\/messages$/.test(c.url));
ok("live: public reply + private reply to the comment", r[0] === "comment_sent" && pub && priv && priv.body.recipient.comment_id === "c3" && /roadmap/.test(priv.body.message.text), { r, calls: calls.map((c) => c.url) });
const carl = (await sql`select * from public.smm_leads where handle = 'carl'`)[0];
ok("live: the DM shared the roadmap (step 4 by its words), opener stamped, intent tagged", carl.stage === 4 && carl.opener_at && carl.intents.includes("roadmap") && carl.source === "comment_keyword", carl);
/* dedup and loop guard */
calls = [];
r = await smm.ingest(ctx, comment("c3", "u3", "carl", "can I get the roadmap?"));
ok("same comment twice: skipped", r[0] === "dup" && !calls.some((c) => /messages|replies/.test(c.url)), r);
r = await smm.ingest(ctx, comment("c4", IG, "lanckrietchess", "roadmap"));
ok("our own comment: loop guard", r[0] === "own_comment", r);
r = await smm.ingest(ctx, comment("c5", "u3", "carl", "roadmap again"));
ok("same person again within the cooldown: no second DM", r[0] === "comment_drafted" && (await cnt(sql`select count(*) n from public.smm_log where kind = 'skipped_dup' and detail like 'comment_reply: cooldown%'`)) === 1, r);
r = await smm.ingest(ctx, comment("c6", "u7", "dora", "nice game"));
ok("no keyword: nothing", r[0] === "no_match", r);
/* inbound DM -> opener once; echo never triggers */
calls = [];
r = await smm.ingest(ctx, dm("m1", "u10", "hi coach, I'm 1200 and stuck"));
const op = calls.find((c) => /\/messages$/.test(c.url));
ok("inbound DM: opener sent to the person", r[0] === "opener_sent" && op && op.body.recipient.id === "u10", { r, calls: calls.map((c) => c.url) });
calls = [];
r = await smm.ingest(ctx, dm("m2", "u10", "my rating is 1200"));
ok("second DM in the same thread: no second opener", r[0] === "not_new" && !calls.some((c) => /\/messages$/.test(c.url)), r);
r = await smm.ingest(ctx, dm("m2", "u10", "my rating is 1200"));
ok("the same message id twice: dedup", r[0] === "dup_msg", r);
r = await smm.ingest(ctx, dm("e1", "u10", "Got it. What is your goal, and what is holding you back?", true));
const u10 = (await sql`select * from public.smm_leads where ext_user_id = 'u10'`)[0];
ok("echo: no automation, message out, step words move to step 3", r[0] === "echo" && u10.stage === 3 && u10.replies === 2, { r, stage: u10.stage, replies: u10.replies });

/* ---------- routes ---------- */
const call = (path, body, jwt, method) => smm.route(new Request("https://x.supabase.co/functions/v1/social" + path, { method: method || "POST", headers: jwt ? { authorization: "Bearer " + jwt } : {}, body: method === "GET" ? undefined : JSON.stringify(body || {}) }), ctx, path, new URL("https://x.supabase.co/functions/v1/social" + path));
const js = async (p) => (await p).json();
ok("not an smm path: null", (await smm.route(new Request("https://x/functions/v1/social/connect", { method: "POST" }), ctx, "/connect", new URL("https://x/connect"))) === null);
ok("no session: 401", (await call("/smm/sync", { ws }, null)).status === 401);
ok("a partner on the owner's workspace: 403", (await call("/smm/sync", { ws }, "partner-jwt")).status === 403);
ok("a member without a workspace: 403", (await call("/smm/sync", { ws: wsP }, "member-jwt")).status === 403);
const cn = await js(call("/smm/connect", { ws: wsP, platform: "instagram" }, "partner-jwt"));
ok("connect: consent url with the messages scope and a workspace state", cn.ok && /instagram_business_manage_messages/.test(decodeURIComponent(cn.url)) && /smm%2Fcallback%2Finstagram/.test(cn.url) && (await smm.wsCheck(env, "instagram", new URL(cn.url).searchParams.get("state"))) === wsP, cn);
ok("connect tiktok: explains, no url", !(await js(call("/smm/connect", { ws: wsP, platform: "tiktok" }, "partner-jwt"))).ok);
/* send: inside the window by API, outside -> manual */
const pendingFor = async (h) => (await sql`select d.id from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where l.ext_user_id = ${h} or l.handle = ${h} order by d.created_at desc limit 1`)[0];
let did = (await asUser(OWN, (t) => t`select public._smm_draft(${ws}::uuid, (select id from public.smm_leads where ext_user_id = 'u10'), 'reply', 'Here is your roadmap: {roadmap_link}', 'test', null, null) as d`))[0].d;
calls = [];
let s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
const u10b = (await sql`select stage from public.smm_leads where ext_user_id = 'u10'`)[0];
ok("send inside 24 h: by the API, draft sent, step 4 from the word roadmap", s.ok && calls.some((c) => /\/messages$/.test(c.url) && c.body.recipient.id === "u10" && !c.body.tag) && u10b.stage === 4 && (await sql`select status from public.smm_drafts where id = ${did}::uuid`)[0].status === "sent", { s, stage: u10b.stage });
s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("send twice: refused", !s.ok && s.error === "done");
did = (await pendingFor("bob")).id;
s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("send to a commenter who never wrote: manual, with the Instagram link", !s.ok && s.manual && /ig\.me\/m\/bob/.test(s.open), s);
await sql`update public.smm_leads set last_in_at = now() - interval '3 days' where ext_user_id = 'u10'`;
did = (await asUser(OWN, (t) => t`select public._smm_draft(${ws}::uuid, (select id from public.smm_leads where ext_user_id = 'u10'), 'follow_up', 'Still there?', 'test', null, null) as d`))[0].d;
calls = []; s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("send after 1-7 days: human agent tag", s.ok && calls.some((c) => c.body && c.body.tag === "HUMAN_AGENT"), s);
await sql`update public.smm_leads set last_in_at = now() - interval '9 days' where ext_user_id = 'u10'`;
did = (await asUser(OWN, (t) => t`select public._smm_draft(${ws}::uuid, (select id from public.smm_leads where ext_user_id = 'u10'), 'follow_up', 'Still there?', 'test', null, null) as d`))[0].d;
s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("send after 7 days: manual", !s.ok && s.manual, s);
ok("a viewer may not send", (await call("/smm/send", { ws, draft: did }, "member-jwt")).status === 403);
/* capture */
const key = (await sql`select capture_key from public.smm_workspaces where id = ${ws}::uuid`)[0].capture_key;
const cap = (b) => smm.route(new Request("https://x/functions/v1/social/smm/capture", { method: "POST", body: JSON.stringify(b) }), ctx, "/smm/capture", new URL("https://x/smm/capture"));
ok("capture: wrong key 401", (await cap({ key: "x".repeat(30), handle: "eve" })).status === 401);
let c1 = await (await cap({ key, handle: "@eve.chess", event: "like", topic: "the Vienna trap", post: "p9", name: "Eve Adams" })).json();
const eve = (await sql`select l.*, (select body from public.smm_drafts where lead_id = l.id) as d from public.smm_leads l where handle = 'eve.chess'`)[0];
ok("capture: like -> lead + opener draft with the topic", c1.ok && eve && eve.source === "like_draft" && /Hey Eve, saw you liked my post on the Vienna trap/.test(eve.d), { c1, eve });
c1 = await (await cap({ key, handle: "eve.chess", event: "like", post: "p9" })).json();
ok("capture: same like twice -> duplicate", c1.duplicate === true);
ok("capture: a bad handle is refused", (await cap({ key, handle: "<script>" })).status === 400);
/* AI */
ok("AI without a key", (await js(call("/smm/ai", { ws, action: "test" }, "owner-jwt"))).error === "no_key");
const saved = (await asUser(OWN, (t) => t`select public.smm_ai_save(${ws}::uuid, 'anthropic', '', 'sk-ant-good-key-0123456789') as r`))[0].r;
let a = await js(call("/smm/ai", { ws, action: "test" }, "owner-jwt"));
const aiRow = (await sql`select model, validated_at from public.smm_ai where workspace_id = ${ws}::uuid`)[0];
ok("AI test: lists models, picks one, marks the key valid", saved.ok && a.ok && a.model === "claude-sonnet-4-5" && aiRow.validated_at, { a, aiRow });
ok("AI test: the key never comes back", !JSON.stringify(a).includes("good-key"));
calls = [];
a = await js(call("/smm/ai", { ws, action: "analyze", days: 30 }, "owner-jwt"));
const sent = calls.find((c) => c.url === "https://api.anthropic.com/v1/messages");
ok("AI analysis: runs as the member, numbers + rules + anonymised messages", a.ok && Array.isArray(a.rules) && sent && sent.headers["x-api-key"] === "sk-ant-good-key-0123456789" && /funnel/.test(sent.body.messages[0].content) && !/u10|@carl/.test(sent.body.messages[0].content), a);
a = await js(call("/smm/ai", { ws, action: "draft", lead: (await sql`select id from public.smm_leads where ext_user_id = 'u10'`)[0].id }, "owner-jwt"));
ok("AI next-message draft", a.ok && a.text, a);
ok("AI on another workspace: 403", (await call("/smm/ai", { ws, action: "test" }, "partner-jwt")).status === 403);
await asUser(OWN, (t) => t`select public.smm_ai_save(${ws}::uuid, 'anthropic', '', 'sk-ant-bad-key-01234567890') as r`);
a = await js(call("/smm/ai", { ws, action: "test" }, "owner-jwt"));
ok("AI test with a wrong key: the provider's own error", !a.ok && /invalid x-api-key/.test(a.error), a);
/* cron: refresh workspace tokens */
const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status) values (${wsP}::uuid, 'instagram', '178400002', 'partnerclub', 'connected') returning id`)[0].id;
await sql`insert into public.smm_tokens (account_id, access_token, expires_at) values (${acc}::uuid, 'OLD', now() + interval '2 days')`;
const cr = await smm.cron(ctx);
ok("cron refreshes a token that expires soon", cr.includes("refreshed") && (await sql`select access_token from public.smm_tokens where account_id = ${acc}::uuid`)[0].access_token === "NEWTOKEN", cr);
/* a partner's own account receives its own webhooks */
await sql`update public.smm_automations set enabled = true, live = true where workspace_id = ${wsP}::uuid and kind = 'dm_opener'`;
calls = [];
r = await smm.ingest(ctx, { object: "instagram", entry: [{ id: "178400002", messaging: [{ sender: { id: "p1" }, recipient: { id: "178400002" }, message: { mid: "pm1", text: "hello" } }] }] });
ok("partner account: its own workspace, its own token", r[0] === "opener_sent" && calls.some((c) => /\/messages$/.test(c.url) && /178400002\/messages/.test(c.url)) && (await cnt(sql`select count(*) n from public.smm_leads where workspace_id = ${wsP}::uuid and ext_user_id = 'p1'`)) === 1 && (await cnt(sql`select count(*) n from public.smm_leads where workspace_id = ${ws}::uuid and ext_user_id = 'p1'`)) === 0, r);
r = await smm.ingest(ctx, { object: "instagram", entry: [{ id: "999", messaging: [{ sender: { id: "z" }, recipient: { id: "999" }, message: { mid: "zz", text: "hi" } }] }] });
ok("an unknown account: ignored", r[0] === "no_workspace");

await sql.end();
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
