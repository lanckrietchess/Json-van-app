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
ok("views (9.103.0): the value of a views / plays insight in both answer shapes, null when Meta gives none", smm.insightValue({ data: [{ name: "views", values: [{ value: 412 }] }] }) === 412 && smm.insightValue({ data: [{ name: "plays", total_value: { value: 37 } }] }) === 37 && smm.insightValue({ data: [] }) === null && smm.insightValue(null) === null);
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
psql("-d lc122e", readFileSync(ROOT + "sql/20261204180000_lc122b_dm_corpus_challenger.sql", "utf8"));
psql("-d lc122e", readFileSync(ROOT + "sql/20261206100000_lc122c_fb_login.sql", "utf8"));
psql("-d lc122e", readFileSync(ROOT + "sql/20261206200000_lc122d_playbook_inbox.sql", "utf8"));
psql("-d lc122e", readFileSync(ROOT + "sql/20261207200000_lc122e_triggers_crm_content_kpi.sql", "utf8"));
psql("-d lc122e", readFileSync(ROOT + "sql/20261229100000_lc179_every_channel.sql", "utf8"));   /* 9.130.0: YouTube and own video files on a concept */
for (let i = 0; i < 2; i++) psql("-d lc122e", readFileSync(ROOT + "sql/20261229110000_lc180_stop_word.sql", "utf8"));   /* 9.130.0: "stop" means stop; may run twice */
/* 9.130.0 (LC183): the tables of the road into the app are tested in tests/lc183_sql.test.py; here only the shapes this file needs */
psql("-d lc122e", `create table if not exists public.lc126_invites(token text primary key, lead_id uuid, claimed_uid uuid, context jsonb default '[]', name text default '', username text default '');
create table if not exists public.lc129_guest(id bigserial primary key, token text, from_owner boolean, kind text, status text, body text, created_at timestamptz default now());
create table if not exists public.lc72_msgs(id bigserial primary key, user_id uuid, from_owner boolean, kind text, body text, created_at timestamptz default now());
create table if not exists public.smm_interactions(id bigserial primary key, lead_id uuid, body text, permalink text);`);
psql("-d lc122e", readFileSync(ROOT + "sql/20261229140000_lc183_take_back_and_forget.sql", "utf8"));
for (let i = 0; i < 2; i++) psql("-d lc122e", readFileSync(ROOT + "sql/20261229150000_lc184_workspace_access.sql", "utf8"));   /* 9.130.0: one rule for who may open a workspace */
const sql = postgres({ host: "127.0.0.1", database: "lc122e", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
const asUser = async (uid, q) => sql.begin(async (t) => { await t`select set_config('test.uid', ${uid}, true)`; return q(t); });
const ws = (await asUser(OWN, (t) => t`select public.smm_bootstrap() as b`))[0].b.workspaces[0].id;
const wsP = (await asUser(PART, (t) => t`select public.smm_bootstrap() as b`))[0].b.workspaces[0].id;
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ roadmap_link: "https://lanckriet/roadmap" })} where id = ${ws}::uuid`;
await sql`insert into public.social_tokens values ('instagram', 'IGTOKEN', '17841400000000001', 'lanckrietchess')`;

/* ---------- fake providers ---------- */
let calls = [], midN = 0, aiJson = null;
const resp = (status, data) => ({ ok: status < 400, status, json: async () => data });
const fakeFetch = async (url, opt) => {
  url = String(url); const body = opt && opt.body ? (typeof opt.body === "string" && opt.body[0] === "{" ? JSON.parse(opt.body) : String(opt.body)) : null;
  calls.push({ url, body, headers: (opt && opt.headers) || {} });
  if (url.endsWith("/auth/v1/user")) { const a = String(opt.headers.Authorization || ""); return a === "Bearer owner-jwt" ? resp(200, { id: OWN }) : a === "Bearer partner-jwt" ? resp(200, { id: PART }) : a === "Bearer member-jwt" ? resp(200, { id: MEM }) : resp(401, {}); }
  if (url === "https://api.anthropic.com/v1/messages") return resp(200, { content: [{ type: "text", text: aiJson && /copywriter/.test(body.system || "") ? JSON.stringify(aiJson) : "OK. 1. What works: replies come fast." }] });
  if (/\/conversations\?/.test(url)) {
    const after = new URL(url).searchParams.get("after");
    const me = { id: "17841400000000001", username: "lanckrietchess" };
    if (!after) return resp(200, { data: [
      { id: "conv1", participants: { data: [me, { id: "igsid-anna", username: "anna_sync" }] }, messages: { data: [
        { id: "m-a3", created_time: "2026-11-02T10:05:00+0000", from: { id: "igsid-anna", username: "anna_sync" }, to: { data: [me] }, message: "1350 rapid" },
        { id: "m-a2", created_time: "2026-11-02T10:01:00+0000", from: me, to: { data: [{ id: "igsid-anna" }] }, message: "Hey Anna! What is your rating right now?" },
        { id: "m-a1", created_time: "2026-11-02T10:00:00+0000", from: { id: "igsid-anna", username: "anna_sync" }, to: { data: [me] }, message: "hi, saw your reel" }] } },
      { id: "conv2", participants: { data: [me, { id: "igsid-ben", username: "ben_sync" }] }, messages: { data: [
        { id: "m-b1", created_time: "2026-11-03T09:00:00+0000", from: me, to: { data: [{ id: "igsid-ben" }] }, message: "Hey Ben, what is your rating?" }] } }],
      paging: { cursors: { after: "c2" }, next: "https://graph.instagram.com/next" } });
    return resp(200, { data: [{ id: "conv3", participants: { data: [me, { id: "igsid-cleo", username: "cleo_sync" }] }, messages: { data: [
      { id: "m-c1", created_time: "2026-11-04T09:00:00+0000", from: { id: "igsid-cleo", username: "cleo_sync" }, to: { data: [me] }, attachments: { data: [{}] } }] } }], paging: { cursors: { after: "c3" } } });
  }
  if (/\/replies$/.test(url)) return resp(200, { id: "reply1" });
  /* 9.93.0: content publishing */
  if (url === "https://cdn.example/v.mp4") return { ok: true, status: 200, json: async () => ({}), arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer };
  if (/\/media$/.test(url) && opt && opt.method === "POST") return /video_url=https%3A%2F%2Fcdn.example%2Fbad/.test(String(body)) ? resp(400, { error: { message: "Media download has failed" } }) : resp(200, { id: "cont1" });
  if (/\/cont1\?/.test(url)) return resp(200, { status_code: "FINISHED" });
  if (/\/media_publish$/.test(url)) return resp(200, { id: "media99" });
  if (/\/media99\?/.test(url)) return resp(200, { permalink: "https://www.instagram.com/reel/abc/" });
  if (url === "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/") return resp(200, { data: { publish_id: "pub1", upload_url: "https://upload.tiktok.example/u1" }, error: { code: "ok" } });
  if (url === "https://upload.tiktok.example/u1") return resp(201, {});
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
ok("9.93.0: no keyword: still a new lead with the tag new_lead, nothing sent", r[0] === "comment_lead" && (await sql`select 'new_lead' = any(tags) as t, ref_comment from public.smm_leads where handle = 'dora'`)[0].t, r);
await sql`update public.smm_workspaces set settings = settings || '{"comment_all_leads": false}'::jsonb where id = ${ws}::uuid`;
r = await smm.ingest(ctx, comment("c6b", "u8", "eve", "nice game"));
ok("9.93.0: comment_all_leads off: nothing", r[0] === "no_match", r);
await sql`update public.smm_workspaces set settings = settings - 'comment_all_leads' where id = ${ws}::uuid`;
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
/* 9.130.0 (LC184): the owner of the app opens a partner's workspace only while that partner lets him in; a closed workspace opens for nobody but him */
ok("the owner of the app on a partner's workspace: 403", (await call("/smm/sync", { ws: wsP }, "owner-jwt")).status === 403 && (await call("/smm/meta_check", { ws: wsP }, "owner-jwt")).status === 403);
await asUser(PART, (t) => t`select public.smm_support_access(${wsP}::uuid, true)`);
ok("the partner lets him in: allowed", (await call("/smm/meta_check", { ws: wsP }, "owner-jwt")).status !== 403);
await asUser(PART, (t) => t`select public.smm_support_access(${wsP}::uuid, false)`);
ok("switched off again: 403", (await call("/smm/meta_check", { ws: wsP }, "owner-jwt")).status === 403);
await asUser(OWN, (t) => t`select public.smm_access_set('partner@x.be', '', false)`);
ok("access stopped: the partner's own calls are refused too", (await call("/smm/meta_check", { ws: wsP }, "partner-jwt")).status === 403);
await asUser(OWN, (t) => t`select public.smm_access_set('partner@x.be', '', true)`);
ok("and work again after that", (await call("/smm/meta_check", { ws: wsP }, "partner-jwt")).status !== 403);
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
ok("9.93.0: send to a commenter who never wrote: ONE private reply to the comment", s.ok && s.private_reply, s);
did = (await asUser(OWN, (t) => t`select public._smm_draft(${ws}::uuid, (select id from public.smm_leads where handle = 'bob'), 'reply', 'One more?', 'test', null, null) as d`))[0].d;
s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("the second message to that commenter: manual, with the Instagram link", !s.ok && s.manual && /ig\.me\/m\/bob/.test(s.open), s);
await sql`update public.smm_leads set last_in_at = now() - interval '3 days' where ext_user_id = 'u10'`;
did = (await asUser(OWN, (t) => t`select public._smm_draft(${ws}::uuid, (select id from public.smm_leads where ext_user_id = 'u10'), 'follow_up', 'Still there?', 'test', null, null) as d`))[0].d;
calls = []; s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("9.91.0: after 24 h WITHOUT Meta's Human Agent approval: never a tagged API call, Copy & open instead", !s.ok && s.manual && /Human Agent/.test(s.error) && !calls.some((c) => /\/messages$/.test(c.url)), s);
await sql`update public.smm_workspaces set settings = settings || '{"human_agent": true}'::jsonb where id = ${ws}::uuid`;
calls = []; s = await js(call("/smm/send", { ws, draft: did }, "owner-jwt"));
ok("send after 1-7 days with the approval switched on: human agent tag", s.ok && calls.some((c) => c.body && c.body.tag === "HUMAN_AGENT"), s);
ok("9.91.0: a message sent from the app is marked sent_by app with the member", (await sql`select sent_by, sent_uid from public.smm_messages where lead_id = (select id from public.smm_leads where ext_user_id = 'u10') and body = 'Still there?'`).some((m) => m.sent_by === "app" && m.sent_uid === OWN));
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

/* ---------- 9.89.0: corpus engine (pure) ---------- */
const cp = await import("../functions/social/corpus.js");
{
  const T0 = Date.parse("2026-10-01T10:00:00Z"), h = 3600e3, leads = [], messages = [], hist = [];
  const mk = (i, name, opener, replies, maxStage, outcome) => {
    const id = "L" + i; leads.push({ id, display_name: name, max_stage: maxStage, stage: outcome ? 6 : maxStage, outcome: outcome || null, opener_at: new Date(T0 + i * h).toISOString(), first_reply_at: replies ? new Date(T0 + i * h + 30 * 60e3).toISOString() : null, won_at: outcome === "won" ? new Date(T0 + i * h + 50 * h).toISOString() : null });
    messages.push({ lead_id: id, dir: "out", body: opener.replace("NAME", name), at: new Date(T0 + i * h).toISOString(), stage: 0 });
    if (replies) { messages.push({ lead_id: id, dir: "in", body: "about 1200, is it expensive?", at: new Date(T0 + i * h + 30 * 60e3).toISOString(), stage: 1 }); messages.push({ lead_id: id, dir: "out", body: "Nice " + name + ". Where do you want to be in 3 months?", at: new Date(T0 + i * h + 40 * 60e3).toISOString(), stage: 2 }); }
    hist.push({ lead_id: id, from_stage: 0, to_stage: 1, at: new Date(T0 + i * h).toISOString() });
    if (maxStage >= 3) hist.push({ lead_id: id, from_stage: 2, to_stage: 3, at: new Date(T0 + i * h + 2 * h).toISOString() });
  };
  const A = "Hey NAME, what is your rating right now?", Bx = "Hello! I am Kyenzo, a chess coach with a full coaching program for players. Do you want coaching? Do you play rapid? Let me know what you think.";
  ["Anna", "Bob", "Carl", "Dora", "Eva"].forEach((n, i) => mk(i, n, A, i < 4, i < 2 ? 3 : 2, i === 0 ? "won" : null));
  ["Finn", "Gus", "Hana", "Ivo", "Jan"].forEach((n, i) => mk(10 + i, n, Bx, i === 0, 1, i ? "stalled" : null));
  const stages = [1, 2, 3, 4, 5].map((n) => ({ n, name: "Step " + n, script: n === 2 ? "Nice. And where do you want to be in 3 months? What is holding you back? Tell me everything." : "s" + n }));
  const m = cp.corpus({ leads, messages, hist, stages, settings: {}, now: Date.parse("2026-12-01T00:00:00Z") });
  ok("corpus: names become {first_name}, so one script is one group", m.openers[0].text === "Hey {first_name}, what is your rating right now?" && m.openers[0].n === 5 && m.openers[0].reply === 80, m.openers);
  ok("corpus: the weak opener ranks last", m.openers[m.openers.length - 1].reply === 20, m.openers);
  ok("corpus: totals", m.totals.threads === 10 && m.totals.openers === 10 && m.totals.reply_rate === 50 && m.totals.won === 1, m.totals);
  ok("corpus: funnel step 1 reached by all, step 2 by those who answered", m.funnel[0].reached === 10 && m.funnel[1].reached === 5 && m.funnel[2].reached === 2, m.funnel);
  ok("corpus: dead ends at step 1 are the long opener", m.dead_ends[0].stage === 1 && /coaching program/.test(m.dead_ends[0].text) && m.dead_ends[0].n === 4, m.dead_ends);
  ok("corpus: a phrase that stalls", m.stall_phrases.some((x) => /do you want|coaching program/.test(x.phrase)), m.stall_phrases);
  ok("corpus: objection price at step 1, length and question effect", m.objections[0].objection === "price" && m.objections[0].leads === 5 && m.length[0].label === "up to 60 characters" && m.question.with_question.n > 0, { o: m.objections, l: m.length });
  const ins = cp.insights(m);
  ok("insights: opener finding with both numbers", ins.some((i) => i.kind === "opener" && /80%/.test(i.text) && /20%/.test(i.text)), ins.map((i) => i.text));
  const tg = cp.pickTarget(m, stages, []);
  ok("pickTarget: the opener first when it loses half the leads", tg.target === "opener" && tg.metric === "reply", tg);
  const ch = cp.ruleChallenger(tg, Bx, m, {});
  ok("ruleChallenger: the workspace's own best opener when it clearly beats the champion", ch.proposed_by === "data" && ch.text === "Hey {first_name}, what is your rating right now?" && /80%/.test(ch.hypothesis.why), ch);
  const ch2 = cp.ruleChallenger({ target: "stage", stage: 2, metric: "progress", baseline: 40, reason: "Step 2 loses 60%" }, stages[1].script, m, {});
  ok("ruleChallenger: a rewrite with one question, their name, short, a hypothesis", ch2.proposed_by === "rules" && (ch2.text.match(/\?/g) || []).length === 1 && /\{first_name\}/.test(ch2.text) && ch2.text.length <= 240 && /one clear question/.test(ch2.hypothesis.principle), ch2);
  const tg2 = cp.pickTarget(m, stages, [{ target: "opener", stage: null }]);
  ok("pickTarget: skips a step that has a running / proposed test", !tg2 || tg2.target !== "opener", tg2);
  const pr = cp.aiPrompt(m, ins, tg, Bx, stages);
  ok("aiPrompt: aggregates only, no names, compact", !/Anna|Finn/.test(pr.user) && pr.user.length < 12000 && /Return exactly this JSON/.test(pr.user), pr.user.length);
  const good = { text: "Hey {first_name}! What is your rating right now?", hypothesis: { why: "short", principle: "one question", expected: "+20 pts" }, insights: ["a", "b"] };
  ok("parseAi: valid JSON passes", cp.parseAi("here: " + JSON.stringify(good), Bx).text === good.text);
  ok("parseAi: an invented placeholder, a raw link or the champion's own text fail", cp.parseAi(JSON.stringify(Object.assign({}, good, { text: "Hey {name}! rating?" })), Bx) === null && cp.parseAi(JSON.stringify(Object.assign({}, good, { text: "Go to https://evil.example now please" })), Bx) === null && cp.parseAi(JSON.stringify(Object.assign({}, good, { text: Bx })), Bx) === null && cp.parseAi("no json", Bx) === null);
  ok("wilson: 2 of 2 ranks below 40 of 50", cp.wilson(2, 2) < cp.wilson(40, 50));
}
/* ---------- 9.89.0: Sync All DMs (fake Instagram), corpus route, challenger ---------- */
{
  const th = smm.convToThread({ participants: { data: [{ id: "me", username: "me" }, { id: "x1", username: "xx" }] }, messages: { data: [{ id: "1", created_time: "2026-01-01T00:00:00Z", from: { id: "me" }, message: "hi" }] } }, { igId: "me", username: "me" });
  ok("convToThread: the other side, our message is out", th.ext === "x1" && th.handle === "xx" && th.messages[0].dir === "out", th);
  calls = [];
  let sy = await js(call("/smm/sync_dms", { ws }, "owner-jwt"));
  ok("sync: both pages in one call, three threads, done", sy.ok && sy.done && sy.job.threads === 3 && sy.job.added === 5 && sy.job.new_leads === 3 && calls.filter((c) => /conversations/.test(c.url)).length === 2, sy);
  const anna = (await sql`select * from public.smm_leads where ext_user_id = 'igsid-anna'`)[0];
  ok("sync: real times, step 2 from 'rating', created at the first message", anna && anna.handle === "anna_sync" && anna.max_stage === 2 && anna.source === "dm_sync" && new Date(anna.created_at).toISOString().startsWith("2026-11-02T10:00"), anna);
  ok("sync: an attachment-only message is kept as [attachment]", (await sql`select body from public.smm_messages where ext_id = 'm-c1'`)[0].body === "[attachment]");
  sy = await js(call("/smm/sync_dms", { ws }, "owner-jwt"));
  ok("sync again: nothing doubled", sy.ok && sy.job.added === 0 && sy.job.duplicates === 5, sy.job);
  ok("sync: a viewer may not", (await call("/smm/sync_dms", { ws }, "member-jwt")).status === 403);
  const syP = await js(call("/smm/sync_dms", { ws: wsP }, "partner-jwt"));
  ok("sync: a partner's own account fills only its own workspace", syP.ok && (await sql`select count(*)::int as n from public.smm_leads where ext_user_id = 'igsid-anna' and workspace_id = ${wsP}::uuid`)[0].n === 1 && (await sql`select count(*)::int as n from public.smm_leads where ext_user_id = 'igsid-anna'`)[0].n === 2, syP);
  await sql`update public.smm_accounts set status = 'disconnected' where workspace_id = ${wsP}::uuid`;
  ok("sync: a workspace without Instagram gets a clear message", /not connected/.test((await js(call("/smm/sync_dms", { ws: wsP }, "partner-jwt"))).error));
  await sql`delete from public.smm_abtests where workspace_id = ${ws}::uuid`;
  let co = await js(call("/smm/corpus", { ws, days: 3650, generate: true, ai: true }, "owner-jwt"));
  const snap = (await sql`select * from public.smm_snapshots where id = ${co.snapshot.id}::uuid`)[0];
  ok("corpus route: snapshot stored with metrics and insights", co.ok && snap && snap.metrics.totals.threads >= 3 && Array.isArray(snap.insights), co);
  const champOf = async (c) => c.target === "opener" ? (await sql`select config->>'template' as t from public.smm_automations where workspace_id = ${ws}::uuid and kind = 'dm_opener'`)[0].t : (await sql`select script as t from public.smm_stages where workspace_id = ${ws}::uuid and n = ${c.stage}`)[0].t;
  ok("corpus route: a challenger proposed, not live, A = the champion of its step", co.challenger && co.challenger.status === "proposed" && co.challenger.kind === "challenger" && co.challenger.a_text === (await champOf(co.challenger)), co.challenger);
  const first = co.challenger;
  ok("corpus route: the AI answer was no JSON, so the rules wrote it, and the note says so", co.challenger.proposed_by !== "ai" && /rules/.test(co.note || ""), co.note);
  co = await js(call("/smm/corpus", { ws, generate: true }, "owner-jwt"));
  ok("corpus route: no second challenger for a busy step", !co.challenger ? /already has a running or proposed test/.test(co.note || "") : !(co.challenger.target === first.target && co.challenger.stage === first.stage), co.note || co.challenger);
  await sql`update public.smm_abtests set status = 'rejected' where workspace_id = ${ws}::uuid`;
  aiJson = { text: "Hey {first_name}! Quick one: what is your rating right now?", hypothesis: { why: "Short openers with one question get 80% in your DMs", principle: "one clear question", expected: "reply rate +20 points", risk: "too short" }, insights: ["Openers under 60 characters get 2x more replies."] };
  calls = [];
  co = await js(call("/smm/corpus", { ws, generate: true, ai: true }, "owner-jwt"));
  const aiCallBody = (calls.find((c) => c.url === "https://api.anthropic.com/v1/messages") || {}).body;
  ok("corpus route with AI: the challenger and its hypothesis come from the AI", co.challenger && co.challenger.proposed_by === "ai" && co.challenger.b_text === aiJson.text && /80%/.test(co.challenger.hypothesis.why) && co.snapshot.ai_text === aiJson.insights[0], co);
  ok("corpus route with AI: only aggregates went to the provider, no handles", aiCallBody && !/anna_sync|igsid|carl/.test(JSON.stringify(aiCallBody)) && JSON.stringify(aiCallBody).length < 20000, aiCallBody && JSON.stringify(aiCallBody).length);
  ok("corpus route: a viewer may not", (await call("/smm/corpus", { ws }, "member-jwt")).status === 403);
}

/* ---------- 9.90.0: Facebook Login for Business (IG_FB_CONFIG_ID) ---------- */
{
  const APPID = "29635135646126709", CFG = "974247272234215", IG2 = "17841400000000099", PAGE2 = "1122334455";
  const envFB = Object.assign({}, env, { IG_APP_ID: APPID, IG_APP_SECRET: "good-secret", IG_FB_CONFIG_ID: CFG });
  let fbCalls = [];
  const fbFetch = async (url, opt) => {
    url = String(url); fbCalls.push({ url, body: opt && opt.body ? String(opt.body) : null });
    if (url.startsWith("https://graph.facebook.com/v21.0/oauth/access_token?")) {
      const q = new URL(url).searchParams;
      if (q.get("client_secret") !== "good-secret") return resp(400, { error: { message: "Error validating client secret." } });
      if (q.get("grant_type") === "client_credentials") return resp(200, { access_token: APPID + "|apptoken" });
      if (q.get("grant_type") === "fb_exchange_token") return resp(200, { access_token: "EAALONGUSER", expires_in: 5184000 });
      return q.get("code") === "good-code" && /smm%2Fcallback%2Finstagram|smm\/callback\/instagram/.test(url) ? resp(200, { access_token: "EAASHORTUSER" }) : resp(400, { error: { message: "Invalid verification code format." } });
    }
    if (url.startsWith("https://graph.facebook.com/v21.0/me/accounts?")) return new URL(url).searchParams.get("access_token") === "EAALONGUSER"
      ? resp(200, { data: [{ id: "999", name: "Old page", access_token: "EAAOLDPAGE" }, { id: PAGE2, name: "Lanckriet Chess", access_token: "EAAPAGETOKEN", instagram_business_account: { id: IG2, username: "partner_ig", followers_count: 1200 } }] })
      : resp(400, { error: { message: "bad user token" } });
    if (url.startsWith("https://graph.facebook.com/v21.0/me/permissions?")) return resp(200, { data: [{ permission: "instagram_basic", status: "granted" }, { permission: "instagram_manage_messages", status: "granted" }, { permission: "pages_show_list", status: "granted" }, { permission: "pages_read_engagement", status: "granted" }, { permission: "pages_manage_metadata", status: "granted" }, { permission: "pages_messaging", status: "granted" }, { permission: "instagram_manage_insights", status: "declined" }] });
    if (url === "https://graph.facebook.com/v21.0/" + PAGE2 + "/subscribed_apps") return resp(200, { success: true });
    /* 9.97.0: a Page token answers /me as the Page; debug_token of a Page token says PAGE */
    const tq = url.indexOf("?") > 0 ? new URL(url).searchParams : new URLSearchParams();
    if (url.startsWith("https://graph.facebook.com/v21.0/me?")) return /^EAA(PAGETOKEN|SHAREDPAGE)$/.test(tq.get("access_token") || "") ? resp(200, { id: PAGE2, name: "Lanckriet Chess" }) : resp(200, { id: "fbuser1", name: "Kyenzo" });
    if (url.startsWith("https://graph.facebook.com/v21.0/debug_token?") && /^EAA(PAGETOKEN|SHAREDPAGE)$/.test(tq.get("input_token") || "")) return resp(200, { data: { type: "PAGE", is_valid: true, profile_id: PAGE2 } });
    if (url.startsWith("https://graph.facebook.com/v21.0/debug_token?")) return resp(200, { data: { type: "USER", is_valid: true, scopes: ["instagram_basic", "pages_show_list"], granular_scopes: [{ scope: "pages_show_list", target_ids: [PAGE2] }, { scope: "instagram_basic", target_ids: [IG2] }] } });
    return fakeFetch(url, opt);
  };
  const ctxFB = { sql, env: envFB, fetch: fbFetch };
  const callFB = (path, body, jwt, method, qs) => smm.route(new Request("https://x.supabase.co/functions/v1/social" + path + (qs || ""), { method: method || "POST", headers: jwt ? { authorization: "Bearer " + jwt } : {}, body: method === "GET" ? undefined : JSON.stringify(body || {}) }), ctxFB, path, new URL("https://x.supabase.co/functions/v1/social" + path + (qs || "")));
  const fc = await js(callFB("/smm/connect", { ws: wsP, platform: "instagram" }, "partner-jwt"));
  const fu = fc.url ? new URL(fc.url) : null;
  ok("fb connect: facebook.com/v21.0/dialog/oauth with client_id and config_id, never instagram.com", fc.ok && fu.host === "www.facebook.com" && fu.pathname === "/v21.0/dialog/oauth" && fu.searchParams.get("client_id") === APPID && fu.searchParams.get("config_id") === CFG && fu.searchParams.get("response_type") === "code" && !/instagram\.com\/oauth/.test(fc.url), fc);
  ok("fb connect: redirect = the SMM callback, state = this workspace", fu && fu.searchParams.get("redirect_uri") === "https://x.supabase.co/functions/v1/social/smm/callback/instagram" && (await smm.wsCheck(envFB, "instagram", fu.searchParams.get("state"))) === wsP);
  const bad = await smm.route(new Request("https://x/functions/v1/social/smm/connect", { method: "POST", headers: { authorization: "Bearer partner-jwt" }, body: JSON.stringify({ ws: wsP, platform: "instagram" }) }), { sql, env: Object.assign({}, envFB, { IG_APP_SECRET: "wrong" }), fetch: fbFetch }, "/smm/connect", new URL("https://x/functions/v1/social/smm/connect"));
  const bj = await bad.json();
  ok("fb connect: a secret of another app is caught before Meta, with where to copy the right one", !bj.ok && /App settings > Basic/.test(bj.error) && new RegExp(APPID).test(bj.error), bj);
  const st = await smm.wsState(envFB, "instagram", wsP);
  fbCalls = [];
  const cb = await callFB("/smm/callback/instagram", null, null, "GET", "?code=good-code&state=" + encodeURIComponent(st));
  const acc = (await sql`select a.external_id, a.page_id, a.username, a.status, a.scopes, t.access_token, t.expires_at from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${wsP}::uuid and a.platform = 'instagram'`)[0];
  ok("fb callback: back to #smm?connected=instagram", cb.status === 302 && /#smm\?connected=instagram$/.test(cb.headers.get("location")), cb.headers.get("location"));
  ok("fb callback: the Page with the Instagram account is picked, its Page token kept server side, no expiry", acc && acc.external_id === IG2 && acc.page_id === PAGE2 && acc.username === "partner_ig" && acc.status === "connected" && acc.access_token === "EAAPAGETOKEN" && acc.expires_at === null, acc);
  ok("fb callback: granted permissions stored (messages), declined ones not", acc && /instagram_manage_messages/.test(acc.scopes) && !/insights/.test(acc.scopes), acc && acc.scopes);
  const tok2 = (await sql`select t.refresh_token, a.stats from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.workspace_id = ${wsP}::uuid and a.platform = 'instagram'`)[0];
  ok("9.97.0 fb callback: the long-lived user token is kept server side to renew the Page token; the Page name and Messenger are on the account", tok2 && tok2.refresh_token === "EAALONGUSER" && tok2.stats.page_name === "Lanckriet Chess" && tok2.stats.messenger === true && Array.isArray(tok2.stats.perm_missing) && tok2.stats.perm_missing.length === 0, tok2);
  /* 9.97.0: a login where the Page was not ticked (granular scopes for another Page) is refused with what to tick */
  const unticked = async (url, opt) => String(url).startsWith("https://graph.facebook.com/v21.0/debug_token?") && !/input_token=EAAPAGETOKEN/.test(String(url)) ? resp(200, { data: { type: "USER", is_valid: true, granular_scopes: [{ scope: "pages_show_list", target_ids: ["999"] }] } }) : fbFetch(url, opt);
  const urlU = "https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP));
  const cbU = await smm.route(new Request(urlU), { sql, env: envFB, fetch: unticked }, "/smm/callback/instagram", new URL(urlU));
  ok("9.97.0 fb callback: a Page that was not ticked is refused: tick the Page and its Instagram account", /did%20not%20include%20the%20Page%20Lanckriet%20Chess/.test(cbU.headers.get("location")), cbU.headers.get("location"));
  /* 9.97.0: a personal token where the Page token should be ("impersonating a user's page" later) is refused at once */
  const personal = async (url, opt) => String(url).startsWith("https://graph.facebook.com/v21.0/me?") ? resp(200, { id: "fbuser1", name: "Kyenzo" }) : fbFetch(url, opt);
  const urlP = "https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP));
  const cbP = await smm.route(new Request(urlP), { sql, env: envFB, fetch: personal }, "/smm/callback/instagram", new URL(urlP));
  ok("9.97.0 fb callback: a token that is not the Page's (a personal profile) is refused with the Reconnect steps", /not%20to%20the%20Page/.test(cbP.headers.get("location")) && /Reconnect/.test(cbP.headers.get("location")), cbP.headers.get("location"));
  await callFB("/smm/callback/instagram", null, null, "GET", "?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP)));
  ok("fb callback: the Page is subscribed to the app's webhooks", fbCalls.some((c) => c.url.endsWith("/" + PAGE2 + "/subscribed_apps") && /subscribed_fields=messages/.test(c.body || "")));
  const cbBad = await callFB("/smm/callback/instagram", null, null, "GET", "?code=nope&state=" + encodeURIComponent(st));
  ok("fb callback: a refused code goes back with Meta's own words", /#smm\?error=.*Facebook%20token/.test(cbBad.headers.get("location")), cbBad.headers.get("location"));
  const errRow = (await sql`select detail, meta from public.smm_log where workspace_id = ${wsP}::uuid and kind = 'error' order by at desc limit 1`)[0];
  ok("9.90.1: a failed connect is kept in the Activity log with the step and Meta's words, never a token", errRow && /connect failed \(code_to_token\)/.test(errRow.detail) && /verification code/.test(errRow.detail) && errRow.meta.trace[0].step === "code_to_token" && !/EAA/.test(JSON.stringify(errRow.meta)), errRow);
  /* a login that lists no Page with an Instagram account: the trace says what WAS granted */
  const noPage = async (url, opt) => String(url).startsWith("https://graph.facebook.com/v21.0/me/accounts?") ? resp(200, { data: [{ id: "777", name: "Page without IG", access_token: "EAAX" }] })
    : String(url).startsWith("https://graph.facebook.com/v21.0/debug_token?") ? resp(200, { data: { type: "USER", is_valid: true, scopes: ["instagram_basic", "pages_show_list"], granular_scopes: [{ scope: "pages_show_list", target_ids: ["777"] }, { scope: "instagram_basic", target_ids: ["17841400000000777"] }] } }) : fbFetch(url, opt);
  const cbNo = await smm.route(new Request("https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP))), { sql, env: envFB, fetch: noPage }, "/smm/callback/instagram", new URL("https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP))));
  const noRow = (await sql`select detail, meta from public.smm_log where workspace_id = ${wsP}::uuid and kind = 'error' order by at desc limit 1`)[0];
  const steps = noRow.meta.trace.map((x) => x.step), dbgStep = noRow.meta.trace.find((x) => x.step === "debug_token") || {};
  ok("9.90.1: no Page with Instagram: error back to the app, trace has the Pages, the permissions and the granular scopes", /#smm\?error=/.test(cbNo.headers.get("location")) && /\(shared_page\)/.test(noRow.detail) && steps.join() === "code_to_token,long_lived,me,permissions,me_accounts,debug_token,shared_page" && noRow.meta.trace.find((x) => x.step === "me_accounts").pages[0].name === "Page without IG" && dbgStep.granular.some((g) => g.scope === "instagram_basic" && g.targets[0] === "17841400000000777"), noRow);
  /* 9.90.2: a Page shared only through the granular scopes (not in /me/accounts) is found and used */
  const viaGran = async (url, opt) => { url = String(url);
    if (url.startsWith("https://graph.facebook.com/v21.0/me/accounts?")) return resp(200, { data: [] });
    if (url.startsWith("https://graph.facebook.com/v21.0/debug_token?") && /input_token=EAASHAREDPAGE/.test(url)) return resp(200, { data: { type: "PAGE", is_valid: true } });
    if (url.startsWith("https://graph.facebook.com/v21.0/debug_token?")) return resp(200, { data: { type: "SYSTEM_USER", is_valid: true, granular_scopes: [{ scope: "pages_show_list", target_ids: [PAGE2] }, { scope: "instagram_basic", target_ids: [IG2] }] } });
    if (url.startsWith("https://graph.facebook.com/v21.0/" + PAGE2 + "?")) return resp(200, { id: PAGE2, name: "Lanckriet Chess", access_token: "EAASHAREDPAGE", instagram_business_account: { id: IG2, username: "partner_ig" } });
    return fbFetch(url, opt); };
  const stG = await smm.wsState(envFB, "instagram", wsP), urlG = "https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(stG);
  const cbG = await smm.route(new Request(urlG), { sql, env: envFB, fetch: viaGran }, "/smm/callback/instagram", new URL(urlG));
  const accG = (await sql`select a.page_id, a.external_id, t.access_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${wsP}::uuid and a.platform = 'instagram'`)[0];
  ok("9.90.2: a Page shared through the granular scopes (system-user login, empty /me/accounts) is connected", /connected=instagram/.test(cbG.headers.get("location")) && accG.page_id === PAGE2 && accG.external_id === IG2 && accG.access_token === "EAASHAREDPAGE", accG);
  /* a system-user token with nothing shared: the message says what to change in Meta */
  const empty = async (url, opt) => { url = String(url);
    if (url.startsWith("https://graph.facebook.com/v21.0/me/accounts?")) return resp(200, { data: [] });
    if (url.startsWith("https://graph.facebook.com/v21.0/me?")) return resp(200, { id: "122094627045580574", name: "LanckrietChess TrainingHub System User" });
    if (url.startsWith("https://graph.facebook.com/v21.0/debug_token?")) return resp(200, { data: { type: "SYSTEM_USER", is_valid: true, granular_scopes: [{ scope: "pages_show_list" }, { scope: "instagram_basic" }] } });
    return fbFetch(url, opt); };
  const urlE = "https://x.supabase.co/functions/v1/social/smm/callback/instagram?code=good-code&state=" + encodeURIComponent(await smm.wsState(envFB, "instagram", wsP));
  const cbE = await smm.route(new Request(urlE), { sql, env: envFB, fetch: empty }, "/smm/callback/instagram", new URL(urlE));
  ok("9.90.2: a system-user token with nothing shared says: use a User access token configuration", /User%20access%20token/.test(cbE.headers.get("location")) && /System%20User/.test(cbE.headers.get("location")), cbE.headers.get("location"));
  fbCalls = [];
  const syF = await js(callFB("/smm/sync_dms", { ws: wsP }, "partner-jwt"));
  ok("fb sync: conversations come from graph.facebook.com/v21.0/me/conversations (the Page)", syF.ok && fbCalls.some((c) => c.url.startsWith("https://graph.facebook.com/v21.0/me/conversations?")) && !fbCalls.some((c) => /graph\.instagram\.com/.test(c.url)), fbCalls.map((c) => c.url.slice(0, 60)));
  const before = await cnt(sql`select count(*) as n from public.smm_leads where workspace_id = ${wsP}::uuid and ext_user_id = 'igsid-zed'`);
  const ing = await smm.ingest(ctxFB, { object: "instagram", entry: [{ id: PAGE2, time: 1, messaging: [{ sender: { id: "igsid-zed" }, recipient: { id: IG2 }, timestamp: 1, message: { mid: "m-fb-1", text: "hi coach" } }] }] });
  ok("fb webhook: an entry with the Page id lands in that workspace", before === 0 && (await cnt(sql`select count(*) as n from public.smm_leads where workspace_id = ${wsP}::uuid and ext_user_id = 'igsid-zed'`)) === 1 && ing.indexOf("no_workspace") < 0, ing);
  const ing2 = await smm.ingest(ctxFB, { object: "instagram", entry: [{ id: PAGE2, time: 1, messaging: [{ sender: { id: IG2 }, recipient: { id: "igsid-zed" }, timestamp: 2, message: { mid: "m-fb-2", text: "our own", is_echo: false } }] }] });
  ok("fb webhook: our own Instagram id under a Page entry never becomes a lead (loop guard)", (await cnt(sql`select count(*) as n from public.smm_leads where workspace_id = ${wsP}::uuid and ext_user_id = ${IG2}`)) === 0, ing2);
  await sql`update public.smm_tokens set expires_at = now() + interval '1 day' where account_id = (select id from public.smm_accounts where workspace_id = ${wsP}::uuid and platform = 'instagram')`;
  const tokBefore = (await sql`select t.access_token from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.workspace_id = ${wsP}::uuid`)[0].access_token;
  const cr = await smm.cron(ctxFB);
  ok("fb cron: a Page token is never sent to Instagram's refresh", cr.indexOf("page_token") >= 0 && (await sql`select t.access_token from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.workspace_id = ${wsP}::uuid`)[0].access_token === tokBefore && /^EAA/.test(tokBefore), cr);
  const su = await js(callFB("/smm/setup", null, null, "GET"));
  ok("setup: login facebook, app + config id, the secret matches, the addresses to paste", su.ok && su.login === "facebook" && su.app_id === APPID && su.config_id === CFG && su.secret_ok === true && su.redirects[0].endsWith("/social/smm/callback/instagram") && !JSON.stringify(su).includes("good-secret"), su);
}

/* ---------- 9.91.0 (LC122d): own steps, champion / challenger per step, the inbox, TikTok ---------- */
{
  const rpc = async (uid, q) => (await asUser(uid, q))[0].r;
  const finalOf = async () => (await sql`select public._smm_final(${ws}::uuid) as f`)[0].f;
  ok("lc122d: the closing step is the last one (6 by default)", (await finalOf()) === 6);
  /* a lead at step 4 with a step-words rule for step 4 and a stage version, then a step is added after step 2 */
  const lid = (await sql`insert into public.smm_leads (workspace_id, platform, handle, ext_user_id, stage, max_stage, stage_variants) values (${ws}::uuid, 'instagram', 'stepper', 'st1', 4, 4, '{"4":"B"}') returning id`)[0].id;
  await sql`update public.smm_workspaces set settings = settings || '{"stage_rules":{"2":["rating"],"4":["roadmap"],"5":["/buy/"]}}'::jsonb where id = ${ws}::uuid`;
  let r = await rpc(OWN, (t) => t`select public.smm_stage_add(${ws}::uuid, 2, 'Chess goal') as r`);
  const st = await sql`select n, name from public.smm_stages where workspace_id = ${ws}::uuid order by n`;
  const L = (await sql`select stage, max_stage, stage_variants from public.smm_leads where id = ${lid}::uuid`)[0], rules = (await sql`select settings->'stage_rules' as r from public.smm_workspaces where id = ${ws}::uuid`)[0].r;
  ok("lc122d: add a step after step 2: it is step 3, later steps move one up, the closing step stays last", r.ok && r.n === 3 && st.length === 7 && st[2].name === "Chess goal" && (await finalOf()) === 7, st);
  ok("lc122d: leads, A/B step versions and step words move with their step", L.stage === 5 && L.max_stage === 5 && L.stage_variants["5"] === "B" && !L.stage_variants["4"] && rules["5"][0] === "roadmap" && rules["2"][0] === "rating" && rules["6"][0] === "/buy/", { L, rules });
  r = await rpc(OWN, (t) => t`select public.smm_stage_remove(${ws}::uuid, 1) as r`);
  ok("lc122d: the opener and the closing step cannot be removed", r.ok === false && r.error === "fixed_step" && (await rpc(OWN, (t) => t`select public.smm_stage_remove(${ws}::uuid, 7) as r`)).error === "fixed_step");
  ok("lc122d: a viewer cannot change the steps", (await rpc(MEM, (t) => t`select public.smm_stage_add(${ws}::uuid, 2, 'x') as r`)).ok === false);
  await sql`update public.smm_leads set stage = 3 where id = ${lid}::uuid`;
  r = await rpc(OWN, (t) => t`select public.smm_stage_remove(${ws}::uuid, 3) as r`);
  const L2 = (await sql`select stage from public.smm_leads where id = ${lid}::uuid`)[0];
  ok("lc122d: removing a step moves its leads back one step and renumbers the rest", r.ok && r.moved === 1 && L2.stage === 2 && (await finalOf()) === 6 && (await sql`select settings->'stage_rules'->'4'->>0 as w from public.smm_workspaces where id = ${ws}::uuid`)[0].w === "roadmap", { r, L2 });
  r = await rpc(OWN, (t) => t`select public.smm_step_save(${ws}::uuid, 3, ${sql.json({ name: "Goal / gap", goal: "Find what holds them back", timer_minutes: 720, words: ["goal", "stuck"] })}) as r`);
  const s3 = (await sql`select name, goal, timer_minutes from public.smm_stages where workspace_id = ${ws}::uuid and n = 3`)[0];
  ok("lc122d: a step's card saves its name, what we do there, timer and step words", r.ok && s3.goal === "Find what holds them back" && s3.timer_minutes === 720 && (await sql`select settings->'stage_rules'->'3' as w from public.smm_workspaces where id = ${ws}::uuid`)[0].w[1] === "stuck");
  const stt = await rpc(OWN, (t) => t`select public.smm_state(${ws}::uuid) as r`);
  ok("lc122d: smm_state gives every step its goal and marks the closing step", stt.stages.find((x) => x.n === 3).goal === "Find what holds them back" && stt.stages.find((x) => x.n === 6).final === true);
  /* champion: edit, and edit while a test runs */
  r = await rpc(OWN, (t) => t`select public.smm_champion_save(${ws}::uuid, 'stage', 3, 'What is your goal this year, {first_name}?', false) as r`);
  ok("lc122d: edit a step's champion", r.ok && (await sql`select script from public.smm_stages where workspace_id = ${ws}::uuid and n = 3`)[0].script === "What is your goal this year, {first_name}?");
  r = await rpc(OWN, (t) => t`select public.smm_challenger_new(${ws}::uuid, 'stage', 3, 'Where do you lose most games: opening, middle or end?', 'a concrete question') as r`);
  const tid = r.test;
  ok("lc122d: a challenger written by hand is proposed, A = the champion, never live before Approve & Launch", r.ok && (await sql`select status, a_text, proposed_by from public.smm_abtests where id = ${tid}::uuid`)[0].status === "proposed" && (await sql`select a_text from public.smm_abtests where id = ${tid}::uuid`)[0].a_text === "What is your goal this year, {first_name}?");
  ok("lc122d: one challenger per message at a time", (await rpc(OWN, (t) => t`select public.smm_challenger_new(${ws}::uuid, 'stage', 3, 'other', '') as r`)).error === "busy");
  r = await rpc(OWN, (t) => t`select public.smm_challenger_edit(${ws}::uuid, ${tid}::uuid, 'Where do you lose most games?') as r`);
  ok("lc122d: edit a proposed challenger in place", r.ok && r.test === tid && (await sql`select b_text from public.smm_abtests where id = ${tid}::uuid`)[0].b_text === "Where do you lose most games?");
  await rpc(OWN, (t) => t`select public.smm_challenger_launch(${ws}::uuid, ${tid}::uuid, null, null) as r`);
  r = await rpc(OWN, (t) => t`select public.smm_champion_save(${ws}::uuid, 'stage', 3, 'Your goal for 2027?', false) as r`);
  ok("lc122d: editing the champion while its test runs asks first (test_running)", r.ok === false && r.error === "test_running" && r.test === tid);
  r = await rpc(OWN, (t) => t`select public.smm_champion_save(${ws}::uuid, 'stage', 3, 'Your goal for 2027?', true) as r`);
  const old = (await sql`select status from public.smm_abtests where id = ${tid}::uuid`)[0], nw = (await sql`select status, a_text, b_text from public.smm_abtests where id = ${r.restarted}::uuid`)[0];
  ok("lc122d: with OK the test restarts: A = the new champion, B kept, the old numbers stay as history", r.ok && old.status === "done" && nw.status === "running" && nw.a_text === "Your goal for 2027?" && nw.b_text === "Where do you lose most games?", { old, nw });
  r = await rpc(OWN, (t) => t`select public.smm_challenger_edit(${ws}::uuid, ${r.restarted}::uuid, 'Which part of the game costs you most?') as r`);
  ok("lc122d: editing a running challenger restarts it with the new B", r.ok && r.restarted && (await sql`select b_text, a_text, status from public.smm_abtests where id = ${r.test}::uuid`)[0].b_text === "Which part of the game costs you most?");
  r = await rpc(OWN, (t) => t`select public.smm_champion_save(${ws}::uuid, 'opener', null, 'Hey {first_name}! What is your rating?', false) as r`);
  ok("lc122d: the opener champion is the first-reply template", r.ok && (await sql`select config->>'template' as t from public.smm_automations where workspace_id = ${ws}::uuid and kind = 'dm_opener'`)[0].t === "Hey {first_name}! What is your rating?");
  /* a step's champion message is the draft when a lead at that step answers, also without a test */
  await rpc(OWN, (t) => t`select public.smm_champion_save(${ws}::uuid, 'stage', 2, 'Nice! And what is your goal, {first_name}?', false) as r`);
  const l2 = (await sql`insert into public.smm_leads (workspace_id, platform, handle, ext_user_id, stage, opener_at) values (${ws}::uuid, 'instagram', 'stepper2', 'st2', 2, now()) returning id`)[0].id;
  await sql`select public._smm_msg(${ws}::uuid, ${l2}::uuid, 'in', 'I am 1100', 'm-st2', false, null)`;
  const d2 = (await sql`select body, reason, status from public.smm_drafts where lead_id = ${l2}::uuid`)[0];
  ok("lc122d: no test on step 2: when a lead there answers, the step's champion message is the draft", d2 && d2.status === "pending" && /Step 2 message \(champion\)/.test(d2.reason) && /what is your goal, /.test(d2.body) && !/\{first_name\}/.test(d2.body), d2);
  await sql`select public._smm_msg(${ws}::uuid, ${l2}::uuid, 'in', 'still there?', 'm-st2b', false, null)`;
  ok("lc122d: once per step: a second answer does not draft it again", (await sql`select count(*)::int n from public.smm_drafts where lead_id = ${l2}::uuid`)[0].n === 1);
  /* the inbox */
  const ib = await sql`insert into public.smm_leads (workspace_id, platform, handle, ext_user_id, stage, last_in_at, last_out_at) values (${ws}::uuid, 'instagram', 'inboxer', 'ib1', 2, now(), now() - interval '1 hour') returning id`;
  await sql`insert into public.smm_messages (workspace_id, lead_id, dir, body, at) values (${ws}::uuid, ${ib[0].id}::uuid, 'in', 'Is it good for 1200?', now())`;
  let inbox = await rpc(OWN, (t) => t`select public.smm_inbox(${ws}::uuid, ${sql.json({ view: "unread" })}, 50) as r`);
  const row = inbox.leads.find((x) => x.handle === "inboxer");
  ok("lc122d: inbox: newest first, unread and needs a reply, the last message and who wrote it", inbox.ok && row && row.unread && row.needs_reply && row.last_text === "Is it good for 1200?" && row.last_dir === "in" && inbox.counts.unread >= 1, row);
  await rpc(OWN, (t) => t`select public.smm_lead_seen(${ws}::uuid, ${ib[0].id}::uuid) as r`);
  inbox = await rpc(OWN, (t) => t`select public.smm_inbox(${ws}::uuid, ${sql.json({ view: "unread" })}, 50) as r`);
  ok("lc122d: opened = read; it still needs a reply", !inbox.leads.some((x) => x.handle === "inboxer") && (await rpc(OWN, (t) => t`select public.smm_inbox(${ws}::uuid, ${sql.json({ view: "reply", q: "inbox" })}, 50) as r`)).leads.some((x) => x.handle === "inboxer"));
  r = await rpc(OWN, (t) => t`select public.smm_reply_draft(${ws}::uuid, ${ib[0].id}::uuid, 'Yes {first_name}, it is built for 800-2000.') as r`);
  const dr = (await sql`select kind, status, body from public.smm_drafts where id = ${r.draft}::uuid`)[0];
  ok("lc122d: a reply typed in the inbox is a pending draft (same Send path), placeholders filled", r.ok && dr.kind === "reply" && dr.status === "pending" && !/\{first_name\}/.test(dr.body), dr);
  ok("lc122d: someone outside the workspace sees no inbox and cannot write a reply", (await rpc(MEM, (t) => t`select public.smm_inbox(${ws}::uuid, '{}'::jsonb, 5) as r`)).ok === false && (await rpc(MEM, (t) => t`select public.smm_reply_draft(${ws}::uuid, ${ib[0].id}::uuid, 'x') as r`)).ok === false);
  r = await rpc(OWN, (t) => t`select public.smm_draft_update(${ws}::uuid, ${r.draft}::uuid, null, 'sent') as r`);
  ok("lc122d: 'I sent it' marks the message as sent by hand by the member", (await sql`select sent_by, sent_uid from public.smm_messages where lead_id = ${ib[0].id}::uuid and dir = 'out' order by id desc limit 1`)[0].sent_by === "manual");
  /* an echo from the Instagram app is marked 'instagram' */
  await smm.ingest(ctx, { object: "instagram", entry: [{ id: IG, time: 1, messaging: [{ sender: { id: IG }, recipient: { id: "ib1" }, timestamp: 1, message: { mid: "m-echo-91", text: "typed in Instagram", is_echo: true } }] }] });
  ok("lc122d: a message typed in the Instagram app is marked sent_by instagram", (await sql`select sent_by from public.smm_messages where ext_id = 'm-echo-91'`)[0].sent_by === "instagram");
  /* TikTok per workspace */
  const envT = Object.assign({}, env, { TIKTOK_CLIENT_KEY: "ttkey", TIKTOK_CLIENT_SECRET: "ttsecret" });
  const ttFetch = async (url, opt) => { url = String(url);
    if (url === "https://open.tiktokapis.com/v2/oauth/token/") { const b = new URLSearchParams(String(opt.body)); if (b.get("grant_type") === "client_credentials") return b.get("client_key") === "ttkey" && b.get("client_secret") === "ttsecret" ? resp(200, { access_token: "clt.1", expires_in: 7200, token_type: "Bearer" }) : resp(200, { error: "invalid_client", error_description: "Client key or secret is incorrect.", log_id: "x" }); return b.get("grant_type") === "refresh_token" ? resp(200, { access_token: "act.NEW", expires_in: 86400, refresh_token: "rft.NEW", refresh_expires_in: 31536000 }) : b.get("code") === "tt-code" ? resp(200, { access_token: "act.1", expires_in: 86400, refresh_token: "rft.1", refresh_expires_in: 31536000, open_id: "tt-open-1", scope: "user.info.basic,user.info.profile,user.info.stats,video.list" }) : resp(400, { error: "invalid_grant", error_description: "Authorization code is expired." }); }
    if (url.startsWith("https://open.tiktokapis.com/v2/user/info/")) return resp(200, { data: { user: { open_id: "tt-open-1", username: "lanckrietchess", follower_count: 5400, video_count: 120 } }, error: { code: "ok" } });
    if (url.startsWith("https://open.tiktokapis.com/v2/video/list/")) return resp(200, { data: { videos: [{ id: "v1", title: "The Vienna trap", create_time: 1765000000, share_url: "https://www.tiktok.com/@lanckrietchess/video/v1", view_count: 12000, like_count: 900, comment_count: 40 }] }, error: { code: "ok" } });
    return fakeFetch(url, opt); };
  const ctxT = { sql, env: envT, fetch: ttFetch };
  const callT = (path, body, jwt, method, qs) => smm.route(new Request("https://x.supabase.co/functions/v1/social" + path + (qs || ""), { method: method || "POST", headers: jwt ? { authorization: "Bearer " + jwt } : {}, body: method === "GET" ? undefined : JSON.stringify(body || {}) }), ctxT, path, new URL("https://x.supabase.co/functions/v1/social" + path + (qs || "")));
  const noKey = await js(call("/smm/connect", { ws, platform: "tiktok" }, "owner-jwt"));
  ok("tiktok: without the app keys Connect names them", !noKey.ok && /TIKTOK_CLIENT_KEY/.test(noKey.error));
  const tc = await js(callT("/smm/connect", { ws, platform: "tiktok" }, "owner-jwt")), tu = new URL(tc.url);
  ok("tiktok: Connect = TikTok Login Kit with the stats + video scopes and the SMM callback", tc.ok && tu.host === "www.tiktok.com" && /video\.list/.test(tu.searchParams.get("scope")) && tu.searchParams.get("redirect_uri") === "https://x.supabase.co/functions/v1/social/smm/callback/tiktok" && (await smm.wsCheck(envT, "tiktok", tu.searchParams.get("state"))) === ws, tc);
  const cbT = await callT("/smm/callback/tiktok", null, null, "GET", "?code=tt-code&state=" + encodeURIComponent(tu.searchParams.get("state")));
  const ta = (await sql`select a.username, a.external_id, a.status, t.access_token, t.refresh_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok'`)[0];
  ok("tiktok: the callback stores the account and both tokens server side", /#smm\?connected=tiktok$/.test(cbT.headers.get("location")) && ta && ta.username === "lanckrietchess" && ta.external_id === "tt-open-1" && ta.status === "connected" && ta.access_token === "act.1" && ta.refresh_token === "rft.1", { loc: cbT.headers.get("location"), ta });
  const cbBadT = await callT("/smm/callback/tiktok", null, null, "GET", "?code=old&state=" + encodeURIComponent(await smm.wsState(envT, "tiktok", ws)));
  ok("tiktok: a refused code goes back with TikTok's words and lands in the Activity log", /error=.*expired/i.test(cbBadT.headers.get("location")) && /TikTok connect failed/.test((await sql`select detail from public.smm_log where workspace_id = ${ws}::uuid and kind = 'error' order by at desc limit 1`)[0].detail));
  const sy = await js(callT("/smm/sync", { ws, platform: "tiktok" }, "owner-jwt"));
  ok("tiktok: sync = profile numbers + videos with views", sy.ok && sy.posts === 1 && (await sql`select views from public.smm_posts where workspace_id = ${ws}::uuid and platform = 'tiktok' and post_id = 'v1'`)[0].views === 12000, sy);
  await sql`update public.smm_tokens set expires_at = now() + interval '30 minutes' where account_id = (select id from public.smm_accounts where workspace_id = ${ws}::uuid and platform = 'tiktok')`;
  const crT = await smm.cron(ctxT);
  ok("tiktok: cron refreshes the 24 h token with the refresh token (and never sends it to Instagram)", crT.includes("tiktok_refreshed") && (await sql`select t.access_token from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok'`)[0].access_token === "act.NEW", crT);
  const su2 = await js(callT("/smm/setup", null, null, "GET"));
  ok("tiktok: setup says whether the TikTok keys are set and which redirect to register", su2.tiktok_ready === true && /smm\/callback\/tiktok$/.test(su2.tiktok_redirect));
  /* 9.95.0: the "client_key" fix */
  const tk = await import("../functions/social/tiktok.js");
  const envQ = Object.assign({}, env, { TIKTOK_CLIENT_KEY: ' "ttkey"\n', TIKTOK_CLIENT_SECRET: "ttsecret " });
  ok("9.95 tiktok: a key pasted with quotes / newline / spaces is cleaned before it goes to TikTok", tk.ttKey(envQ) === "ttkey" && new URL(tk.ttAuthUrl(envQ, "s")).searchParams.get("client_key") === "ttkey" && tk.ttSecret(envQ) === "ttsecret");
  const cq = await tk.ttCheck(envQ, ttFetch);
  ok("9.95 tiktok: the setup check proves the key + secret with a client token and says the key was cleaned", cq.credentials_ok === true && cq.key_cleaned === true && cq.mode === "production" && cq.redirects.length === 2 && /callback\/tiktok$/.test(cq.redirects[1]), cq);
  ok("9.95 tiktok: a Sandbox key (sb…) is named as Sandbox with the target-user fix", tk.ttMode({ TIKTOK_CLIENT_KEY: "sbawabc123" }) === "sandbox" && /Target users/.test((await tk.ttCheck({ TIKTOK_CLIENT_KEY: "sbawabc123", TIKTOK_CLIENT_SECRET: "x" }, ttFetch)).fix.join(" ")));
  const ctxW = { sql, env: Object.assign({}, env, { TIKTOK_CLIENT_KEY: "ttkey", TIKTOK_CLIENT_SECRET: "WRONG" }), fetch: ttFetch };
  const cw = await js(smm.route(new Request("https://x.supabase.co/functions/v1/social/smm/connect", { method: "POST", headers: { authorization: "Bearer owner-jwt" }, body: JSON.stringify({ ws, platform: "tiktok" }) }), ctxW, "/smm/connect", new URL("https://x.supabase.co/functions/v1/social/smm/connect")));
  ok("9.95 tiktok: a wrong key / secret stops Connect BEFORE TikTok's page, with the fix and the check", !cw.ok && !cw.url && /client key/i.test(cw.error) && /Credentials/.test(cw.error) && cw.check && cw.check.credentials_ok === false, cw);
  const cbCk = await callT("/smm/callback/tiktok", null, null, "GET", "?error=invalid_request&error_type=client_key&error_description=client_key&state=" + encodeURIComponent(await smm.wsState(envT, "tiktok", ws)));
  ok("9.95 tiktok: TikTok's client_key answer comes back as a fix in plain words", /Target%20users|Target users/.test(decodeURIComponent(cbCk.headers.get("location") || "")), cbCk.headers.get("location"));
  const tb = await js(callT("/smm/connect", { ws, platform: "tiktok", basic: true }, "owner-jwt"));
  ok("9.95 tiktok: 'Connect with basic permissions' asks only user.info.basic + video.list", tb.ok && new URL(tb.url).searchParams.get("scope") === "user.info.basic,video.list", tb);
  const chk2 = await js(callT("/smm/connect", { ws, platform: "tiktok_check" }, "owner-jwt"));
  ok("9.95 tiktok: Setup check answers for the owner", chk2.ok && chk2.check && chk2.check.credentials_ok === true, chk2);
  await sql`update public.smm_tokens set expires_at = now() - interval '1 hour' where account_id = (select id from public.smm_accounts where workspace_id = ${ws}::uuid and platform = 'tiktok')`;
  const sy2 = await js(callT("/smm/sync", { ws, platform: "tiktok" }, "owner-jwt"));
  ok("9.95 tiktok: Sync refreshes an expired 24 h token first, then syncs", sy2.ok && (await sql`select t.expires_at > now() as fresh from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok'`)[0].fresh, sy2);
  /* 9.96.1: the scope fix: no video.upload unless TIKTOK_EXTRA_SCOPES switches it on */
  const DEF = "user.info.basic,user.info.profile,user.info.stats,video.list";
  ok("9.96.1 tiktok: Connect asks exactly the app's scopes (no video.upload)", tu.searchParams.get("scope") === DEF, tu.searchParams.get("scope"));
  ok("9.96.1 tiktok: TIKTOK_EXTRA_SCOPES adds the extras once, cleaned, after the base list", tk.ttScopes({ TIKTOK_EXTRA_SCOPES: " Video.Upload , video.manage,video.list video.collab " }) === DEF + ",video.upload,video.manage,video.collab", tk.ttScopes({ TIKTOK_EXTRA_SCOPES: " Video.Upload , video.manage,video.list video.collab " }));
  ok("9.96.1 tiktok: a base list (TIKTOK_SMM_SCOPES) never brings video.upload in by itself", tk.ttScopes({ TIKTOK_SMM_SCOPES: "video.list,video.upload,user.info.stats" }) === "user.info.basic,video.list,user.info.stats");
  ok("9.96.1 tiktok: the owner's login has the same default and its own extras", tk.ttScopes({}, false, true) === DEF && new URL(tk.ttAuthUrl({ TIKTOK_CLIENT_KEY: "k", TIKTOK_EXTRA_SCOPES: "discovery.cml.read" }, "s", { owner: true })).searchParams.get("scope") === DEF + ",discovery.cml.read");
  ok("9.96.1 tiktok: basic stays basic, extras never join it", tk.ttScopes({ TIKTOK_EXTRA_SCOPES: "video.upload" }, true) === "user.info.basic,video.list");
  const tcX = await js(smm.route(new Request("https://x.supabase.co/functions/v1/social/smm/connect", { method: "POST", headers: { authorization: "Bearer owner-jwt" }, body: JSON.stringify({ ws, platform: "tiktok" }) }), { sql, env: Object.assign({}, envT, { TIKTOK_EXTRA_SCOPES: "video.upload" }), fetch: ttFetch }, "/smm/connect", new URL("https://x.supabase.co/functions/v1/social/smm/connect")));
  ok("9.96.1 tiktok: with TIKTOK_EXTRA_SCOPES=video.upload Connect asks it", tcX.ok && new URL(tcX.url).searchParams.get("scope") === DEF + ",video.upload", tcX.url);
  const ck3 = await tk.ttCheck(envT, ttFetch);
  ok("9.96.1 tiktok: the setup check shows the scopes asked and the extras", ck3.scopes === DEF && ck3.owner_scopes === DEF && Array.isArray(ck3.extra_scopes) && ck3.extra_scopes.length === 0);
  ok("9.96.1 tiktok: the stored account keeps TikTok's granted scopes, without video.upload", !/video\.upload/.test((await sql`select scopes from public.smm_accounts where workspace_id = ${ws}::uuid and platform = 'tiktok'`)[0].scopes || ""));
  ok("9.96.1 tiktok: ttHas reads granted scopes", tk.ttHas("user.info.basic, video.list,video.upload", "video.upload") && !tk.ttHas("user.info.basic,video.list", "video.upload") && !tk.ttHas("", "video.upload"));
  ok("9.95 tiktok: every TikTok error code has a fix", /redirect/i.test(tk.ttExplain("redirect_uri", "")) && /scope/i.test(tk.ttExplain("scope_not_authorized", "")) && /again/.test(tk.ttExplain("access_denied", "")));
}

/* ---------- 9.93.0: openers per trigger, new leads, follow-ups per answer, CRM, content, KPI model ---------- */
{
  await sql`update public.smm_automations set enabled = true, live = false where workspace_id = ${ws}::uuid and kind in ('comment_reply','dm_opener')`;
  const save = async (o) => (await asUser(OWN, (t) => t`select public.smm_opener_save(${ws}::uuid, ${t.json(o)}) as r`))[0].r;
  let o1 = await save({ trigger: "comment", name: "Chess roadmap", keywords: ["CHESS", ""], a_text: "Hey {first_name}! You asked about chess: what is your rating?", b_text: "Quick one {first_name}: your rating?", b_on: true,
    followups: [{ when: "rating", text: "Nice. Here is the roadmap for your rating: {roadmap_link}" }, { when: "no", text: "No problem!" }, { when: "any", text: "Got it. What is your rating?" }, { when: "bogus", text: "x" }] });
  ok("9.93.0 opener saved (keywords cleaned, a bad answer kind dropped)", o1.ok && (await sql`select keywords, jsonb_array_length(followups) n from public.smm_openers where id = ${o1.id}::uuid`)[0].n === 3);
  ok("9.93.0 opener: a viewer may not save", (await asUser(MEM, (t) => t`select public.smm_opener_save(${ws}::uuid, ${t.json({ trigger: "like", a_text: "x" })}) as r`))[0].r.error === "not_allowed");
  ok("9.93.0 opener: a bad trigger is refused", (await save({ trigger: "poke", a_text: "x" })).error === "trigger");
  let r = await smm.ingest(ctx, comment("c90", "u90", "frank", "I love chess so much"));
  const fr = (await sql`select * from public.smm_leads where handle = 'frank'`)[0];
  const frd = (await sql`select body from public.smm_drafts where lead_id = ${fr.id}::uuid and status = 'pending' and kind = 'opener'`)[0];
  ok("9.93.0 a comment that matches a trigger opener (not the automation's keywords): lead, tag new_lead, the opener as the draft (A or B)", r[0] === "comment_drafted" && fr.opener_id === o1.id && ["A", "B"].includes(fr.opener_variant) && fr.tags.includes("new_lead") && fr.ref_comment === "c90" && frd && /rating\?$/.test(frd.body), { r, fr, frd });
  await asUser(OWN, (t) => t`select public._smm_msg(${ws}::uuid, ${fr.id}::uuid, 'out', 'Hey Frank! your rating?', 'mo-90', false, null)`);
  ok("9.93.0 our first message ends 'new lead'", !(await sql`select tags from public.smm_leads where id = ${fr.id}::uuid`)[0].tags.includes("new_lead"));
  await sql`update public.smm_leads set ext_user_id = 'u90' where id = ${fr.id}::uuid`;
  r = await smm.ingest(ctx, dm("m90", "u90", "I am 1350 rapid"));
  const ord = await sql`select kind, body from public.smm_drafts where lead_id = ${fr.id}::uuid and status = 'pending' order by created_at`;
  ok("9.93.0 their answer to the opener (a rating): the opener's rating follow-up is the draft, the step script waits", ord.some((d) => d.kind === "opener_reply" && /roadmap for your rating: https:\/\/lanckriet\/roadmap/.test(d.body)) && !ord.some((d) => d.kind === "reply"), ord);
  r = await smm.ingest(ctx, dm("m91", "u90", "no thanks"));
  ok("9.93.0 only the first answer gets the opener's follow-up", (await cnt(sql`select count(*) n from public.smm_drafts where lead_id = ${fr.id}::uuid and kind = 'opener_reply'`)) === 1);
  ok("reply class", (await sql`select public._smm_reply_class('No thanks') a, public._smm_reply_class('what does it cost?') b, public._smm_reply_class('yes please') c, public._smm_reply_class('I am 1450') d, public._smm_reply_class('cool') e`)[0].e === "any");
  const o2 = await save({ trigger: "story", name: "Story", a_text: "Thanks for watching my story, {first_name}! What is your rating?" });
  r = await smm.ingest(ctx, { object: "instagram", entry: [{ id: IG, time: 1, messaging: [{ sender: { id: "u91" }, recipient: { id: IG }, timestamp: 1, message: { mid: "ms91", text: "🔥", reply_to: { story: { id: "st1", url: "x" } } } }] }] });
  const st = (await sql`select * from public.smm_leads where ext_user_id = 'u91'`)[0];
  ok("9.93.0 a story reply: its own trigger, the story opener drafted (test mode), tag new_lead", r[0] === "opener_drafted" && st.trigger === "story" && st.opener_id === o2.id && st.tags.includes("new_lead") && (await cnt(sql`select count(*) n from public.smm_drafts where lead_id = ${st.id}::uuid and body like 'Thanks for watching my story%'`)) === 1, { r, st });
  await save({ trigger: "like", name: "Like", a_text: "Hey {first_name}, thanks for the like! Do you play on chess.com?", followups: [{ when: "yes", text: "Great, what is your username?" }] });
  const cp = await (await smm.route(new Request("https://x.supabase.co/functions/v1/social/smm/capture", { method: "POST", body: JSON.stringify({ key, event: "like", handle: "@gina_chess", post: "reel9", topic: "Caro-Kann trap" }) }), ctx, "/smm/capture", new URL("https://x/smm/capture"))).json();
  const gi = (await sql`select * from public.smm_leads where handle = 'gina_chess'`)[0];
  ok("9.93.0 capture: a like = a new lead with the like opener as the draft", cp.ok && cp.drafted && gi.tags.includes("new_lead") && gi.trigger === "like" && (await cnt(sql`select count(*) n from public.smm_drafts where lead_id = ${gi.id}::uuid and body like '%thanks for the like%'`)) === 1, { cp, gi });
  const cp2 = await (await smm.route(new Request("https://x.supabase.co/functions/v1/social/smm/capture", { method: "POST", body: JSON.stringify({ key, event: "comment", handle: "hugo", text: "chess is life", comment: "cc1" }) }), ctx, "/smm/capture", new URL("https://x/smm/capture"))).json();
  ok("9.93.0 capture: a comment too (with the comment opener)", cp2.ok && cp2.drafted && (await sql`select trigger from public.smm_leads where handle = 'hugo'`)[0].trigger === "comment");
  const man = (await asUser(OWN, (t) => t`select public.smm_trigger_add(${ws}::uuid, 'follow', 'instagram', '@ivy', '', '') as r`))[0].r;
  ok("9.93.0 a follow added by hand: a new lead", man.ok && (await sql`select 'new_lead' = any(tags) t from public.smm_leads where handle = 'ivy'`)[0].t);
  const ib = (await asUser(OWN, (t) => t`select public.smm_inbox(${ws}::uuid, ${t.json({ view: "new" })}, 100) as r`))[0].r;
  ok("9.93.0 inbox view 'New leads': only people with the tag, and its count", ib.ok && ib.leads.length >= 4 && ib.leads.every((l) => l.tags.includes("new_lead")) && ib.counts.new === ib.leads.length && ib.app === false, { n: ib.leads.length, c: ib.counts });
  ok("9.93.0 inbox: a partner workspace never gets app data", (await asUser(PART, (t) => t`select public.smm_inbox(${wsP}::uuid, ${t.json({ view: "pro" })}, 100) as r`))[0].r.leads.length === 0);
  const pf = (await asUser(OWN, (t) => t`select public.smm_profile(${ws}::uuid, ${gi.id}::uuid, null) as r`))[0].r;
  ok("9.93.0 profile card without admin: the lead only, no app data", pf.ok && pf.app === false && pf.lead.handle === "gina_chess" && !pf.account);
  ok("9.93.0 link to an app account: admin only", (await asUser(OWN, (t) => t`select public.smm_lead_link(${ws}::uuid, ${gi.id}::uuid, 'gina@x.be') as r`))[0].r.error === "not_allowed");
  const ol = (await asUser(OWN, (t) => t`select public.smm_openers_list(${ws}::uuid) as r`))[0].r;
  const fo = ol.openers.find((x) => x.id === o1.id);
  ok("9.93.0 openers list with numbers per version", ol.ok && fo && (fo.numbers.A.sent + fo.numbers.B.sent) === 1 && (fo.numbers.A.replied + fo.numbers.B.replied) === 1, fo && fo.numbers);
  /* the B generator */
  let ch = await js(call("/smm/challenger", { ws, target: "stage", stage: 2, champion: "Nice. Tell me everything about your chess, let me know. What is your rating? And how long do you play?", goal: "Learn their rating" }, "owner-jwt"));
  ok("9.93.0 Generate B: a new version (AI on the workspace key)", ch.ok && ch.text && ch.by === "ai", ch);
  await asUser(OWN, (t) => t`select public.smm_ai_delete(${ws}::uuid)`);
  ch = await js(call("/smm/challenger", { ws, target: "stage", stage: 2, champion: "Nice. Tell me everything about your chess, let me know. What is your rating? And how long do you play?", goal: "Learn their rating" }, "owner-jwt"));
  ok("9.93.0 Generate B without a key: the rules (one question, no filler)", ch.ok && ch.by === "rules" && (ch.text.match(/\?/g) || []).length === 1 && !/let me know/i.test(ch.text), ch);
  ok("9.93.0 Generate B: a viewer may not", (await call("/smm/challenger", { ws, champion: "x" }, "member-jwt")).status === 403);
  ok("9.93.0 Generate B: no champion, a clear message", /champion/.test((await js(call("/smm/challenger", { ws, champion: "" }, "owner-jwt"))).error));
  /* content concepts */
  const cs = (await asUser(OWN, (t) => t`select public.smm_content_save(${ws}::uuid, ${t.json({ title: "Caro trap", caption: "The trap #chess", video_url: "https://cdn.example/v.mp4" })}) as r`))[0].r;
  ok("9.93.0 content saved; a non-https video refused", cs.ok && (await asUser(OWN, (t) => t`select public.smm_content_save(${ws}::uuid, ${t.json({ title: "x", video_url: "http://a/b.mp4" })}) as r`))[0].r.error === "url");
  const future = new Date(Date.now() + 3 * 3600e3).toISOString();
  let ci = await js(call("/smm/content/ig", { ws, id: cs.id, at: future }, "owner-jwt"));
  ok("9.93.0 Instagram: Schedule at = scheduled, nothing sent yet", ci.ok && ci.scheduled && !calls.some((c) => /media_publish/.test(c.url)) && (await sql`select ig->>'status' s from public.smm_content where id = ${cs.id}::uuid`)[0].s === "scheduled", ci);
  ok("9.93.0 Instagram: a time in the past is refused", /future/.test((await js(call("/smm/content/ig", { ws, id: cs.id, at: "2020-01-01T00:00:00Z" }, "owner-jwt"))).error));
  await sql`update public.smm_content set ig = jsonb_build_object('status', 'scheduled', 'at', now() - interval '1 minute') where id = ${cs.id}::uuid`;
  calls = [];
  const crc = await smm.cron(ctx);
  const igc = (await sql`select ig from public.smm_content where id = ${cs.id}::uuid`)[0].ig;
  ok("9.93.0 cron publishes what is due: container, then media_publish, permalink kept", crc.includes("content_published") && igc.status === "published" && igc.permalink === "https://www.instagram.com/reel/abc/" && calls.some((c) => /\/media$/.test(c.url) && /media_type=REELS/.test(String(c.body))), { crc, igc });
  ok("9.93.0 Instagram: publishing twice is refused", !(await js(call("/smm/content/ig", { ws, id: cs.id }, "owner-jwt"))).ok);
  const cs2 = (await asUser(OWN, (t) => t`select public.smm_content_save(${ws}::uuid, ${t.json({ title: "Bad", caption: "x", video_url: "https://cdn.example/bad.mp4" })}) as r`))[0].r;
  ci = await js(call("/smm/content/ig", { ws, id: cs2.id }, "owner-jwt"));
  ok("9.93.0 Instagram refuses the video: the exact reason, manual fallback", !ci.ok && ci.manual && /Media download has failed/.test(ci.error) && (await sql`select ig->>'status' s from public.smm_content where id = ${cs2.id}::uuid`)[0].s === "error", ci);
  let tt = await js(call("/smm/content/tt", { ws: wsP, id: cs.id }, "partner-jwt"));
  ok("9.93.0 TikTok: another workspace's concept is not found", !tt.ok && tt.error === "not_found");
  const tacc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, scopes) values (${ws}::uuid, 'tiktok', 'tt-open', 'lanckrietchess', 'connected', 'user.info.basic,video.list') on conflict (workspace_id, platform) do update set status = 'connected', scopes = excluded.scopes returning id`)[0].id;
  await sql`insert into public.smm_tokens (account_id, access_token, expires_at) values (${tacc}::uuid, 'TT', now() + interval '1 day') on conflict (account_id) do update set access_token = 'TT'`;
  tt = await js(call("/smm/content/tt", { ws, id: cs.id }, "owner-jwt"));
  ok("9.93.0 TikTok without video.upload: reconnect message, manual", !tt.ok && tt.manual && /video\.upload/.test(tt.error), tt);
  await sql`update public.smm_accounts set scopes = 'user.info.basic,video.list,video.upload' where id = ${tacc}::uuid`;
  calls = [];
  tt = await js(call("/smm/content/tt", { ws, id: cs.id }, "owner-jwt"));
  ok("9.93.0 TikTok: Upload as draft = inbox init + upload, status draft", tt.ok && tt.status === "draft" && calls.some((c) => /inbox\/video\/init/.test(c.url)) && calls.some((c) => c.url === "https://upload.tiktok.example/u1") && (await sql`select tt->>'status' s from public.smm_content where id = ${cs.id}::uuid`)[0].s === "draft", tt);
  /* the KPI model */
  const km = (await asUser(OWN, (t) => t`select public.smm_kpi_model(${ws}::uuid, null) as r`))[0].r;
  ok("9.93.0 KPI model: 16 Pro worked back (46 offers, 92 qualified, 184 conversations, 526 leads, 210,400 views)", km.ok && km.target.pro === 16 && km.target.offers === 46 && km.target.qualified === 92 && km.target.conversations === 184 && km.target.leads === 526 && km.target.views === 210400, km.target);
  ok("9.93.0 KPI model: actuals for the month (leads, conversations)", km.actual.leads >= 5 && km.actual.conversations >= 1 && km.actual.pro != null, km.actual);
  const kms = (await asUser(OWN, (t) => t`select public.smm_kpi_model_save(${ws}::uuid, ${t.json({ target_pro: 20, close_rate: 500, reply_rate: "x" })}) as r`))[0].r;
  ok("9.93.0 KPI model save: clamped, bad values ignored", kms.ok && kms.model.target_pro === 20 && kms.model.close_rate === 100 && kms.model.reply_rate === 35);
  ok("9.93.0 KPI model save: a viewer may not", (await asUser(MEM, (t) => t`select public.smm_kpi_model_save(${ws}::uuid, ${t.json({ target_pro: 1 })}) as r`))[0].r.error === "not_allowed");
}

/* ---------- 9.130.0 (LC180): "stop" means stop ---------- */
{
  const is = async (t) => (await sql`select public._smm_is_stop(${t}) as s`)[0].s, Y = ["stop", "STOP!", "Stop please.", "please stop", "unsubscribe", "Stop messaging me", "don't message me again", "dont dm me", "leave me alone", "No more messages!", "stoppen", "stop met die berichten", "geen berichten meer", "laat me met rust"],
    N = ["how do I stop blundering?", "I want to stop playing the Sicilian", "stop taking on f7 was a great reel", "I can't stop laughing", "ok", "", "stopping by to say thanks", "when should I stop calculating", "start with e4 or d4?"];
  const bad = []; for (const t of Y) if (!(await is(t))) bad.push(t); for (const t of N) if (await is(t)) bad.push("NOT: " + t);
  ok("stop words: the whole message, English and Dutch, never a chess sentence", !bad.length, bad);
  await smm.ingest(ctx, dm("st1", "u77", "hi, I'm 900")); const L = (await sql`select lead_id from public.smm_messages where ext_id = 'st1'`)[0].lead_id;
  await sql`select public._smm_draft(${ws}::uuid, ${L}::uuid, 'follow_up', 'Hey, still there?', 'No reply', null, null)`;
  ok("before: a follow-up waits for them", (await sql`select count(*)::int n from public.smm_drafts where lead_id = ${L}::uuid and status = 'pending'`)[0].n >= 1);
  await smm.ingest(ctx, dm("st2", "u77", "Stop.")); const st = (await sql`select tags from public.smm_leads where id = ${L}::uuid`)[0];
  ok("they say stop: tagged, nothing waits for them any more, one line in the log", st.tags.includes("opt_out") && (await sql`select count(*)::int n from public.smm_drafts where lead_id = ${L}::uuid and status = 'pending'`)[0].n === 0 && (await sql`select count(*)::int n from public.smm_log where lead_id = ${L}::uuid and detail like 'Asked us to stop%'`)[0].n === 1, st);
  const none = (await sql`select public._smm_draft(${ws}::uuid, ${L}::uuid, 'follow_up', 'Hey again', 'No reply', null, null) as d`)[0].d, g = (await sql`select public._smm_guard(${ws}::uuid, 'dm_opener', ${L}::uuid) as g`)[0].g;
  ok("no automatic draft and no automatic message any more", none === null && (g === "opt_out" || g === "off"), [none, g]);
  const rd = (await asUser(OWN, (t) => t`select public.smm_reply_draft(${ws}::uuid, ${L}::uuid, 'Sorry, you will not hear from me again.') as r`))[0].r; ok("what Kyenzo types himself still works", rd.ok && !!rd.draft, rd);
  await smm.ingest(ctx, dm("st3", "u77", "start")); ok("start switches it on again", !(await sql`select tags from public.smm_leads where id = ${L}::uuid`)[0].tags.includes("opt_out") && !!(await sql`select public._smm_draft(${ws}::uuid, ${L}::uuid, 'follow_up', 'Welcome back', 'x', null, null) as d`)[0].d);
  ok("the functions are not for visitors", (await sql`select bool_or(has_function_privilege('anon', p.oid, 'execute')) as a from pg_proc p where p.proname in ('_smm_is_stop', '_smm_is_start', '_smm_tg_stop', '_smm_draft', '_smm_guard')`)[0].a === false);
}

/* ---------- 9.130.0 (LC183): what Meta's reviewers try: a message taken back, a message changed; and a real Disconnect ---------- */
{
  await smm.ingest(ctx, dm("tb1", "u88", "I am 1150 and I lose on time")); const M = async (id) => (await sql`select lead_id, body, unsent_at, edited_at from public.smm_messages where ext_id = ${id}`)[0], m0 = await M("tb1");
  const back = (mid, from) => ({ object: "instagram", entry: [{ id: IG, messaging: [{ sender: { id: from }, recipient: { id: IG }, timestamp: Date.now(), message: { mid, is_deleted: true } }] }] });
  const edit = (mid, from, text) => ({ object: "instagram", entry: [{ id: IG, messaging: [{ sender: { id: from }, recipient: { id: IG }, message_edit: { mid, text, num_edit: 1 } }] }] });
  let o = await smm.ingest(ctx, edit("tb1", "u88", "I am 1150 and I hang pieces")); let m = await M("tb1");
  ok("a changed message: the new words, marked", o.includes("edited") && m.body === "I am 1150 and I hang pieces" && !!m.edited_at, [o, m]);
  o = await smm.ingest(ctx, back("tb1", "u88")); m = await M("tb1");
  ok("a message taken back: its words are gone, no new lead, nothing sent", o.includes("taken_back") && m.body === "" && !!m.unsent_at && m.lead_id === m0.lead_id && o.length === 1, [o, m]);
  ok("its words are gone from the log too", (await sql`select count(*)::int n from public.smm_log where lead_id = ${m0.lead_id}::uuid and detail like '%lose on time%' or detail like '%hang pieces%'`)[0].n === 0);
  o = await smm.ingest(ctx, back("never-seen", "u88")); ok("an unknown one: noted, nothing breaks", o.includes("taken_back_unknown"), o);
  o = await smm.ingest(ctx, dm("tb1", "u88", "I am 1150 and I lose on time")); ok("the same id again: the words do not come back", (await M("tb1")).body === "", o);
  /* the newest conversations without a webhook: one request, a new DM comes in once, an old conversation is left to the full sync */
  const meC = { id: "17841400000000001", username: "lanckrietchess" }, iso2 = (min) => new Date(Date.now() - min * 6e4).toISOString().replace("Z", "+0000"), asked = [];
  const Ffresh = async (u, op) => { if (!/\/conversations\?/.test(String(u))) return ctx.fetch(u, op); asked.push(String(u)); return new Response(JSON.stringify({ data: [
    { id: "cf1", updated_time: iso2(3), participants: { data: [meC, { id: "igsid-fresh", username: "fresh_fan" }] }, messages: { data: [{ id: "m-f1", created_time: iso2(3), from: { id: "igsid-fresh", username: "fresh_fan" }, to: { data: [meC] }, message: "hey, can you look at my game?" }] } },
    { id: "cf2", updated_time: iso2(60 * 24 * 9), participants: { data: [meC, { id: "igsid-long", username: "long_ago" }] }, messages: { data: [{ id: "m-l1", created_time: iso2(60 * 24 * 9), from: { id: "igsid-long", username: "long_ago" }, to: { data: [meC] }, message: "old" }] } }] }), { status: 200, headers: { "Content-Type": "application/json" } }); };
  const conn = (await sql`select count(*)::int n from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'instagram' and a.status = 'connected'`)[0].n;
  if (!conn) { const ia = await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, last_sync_at) values (${ws}::uuid, 'instagram', ${IG}, 'lanckrietchess', 'connected', now()) on conflict (workspace_id, platform) do update set status = 'connected', external_id = excluded.external_id, last_sync_at = now() returning id`; await sql`insert into public.smm_tokens (account_id, access_token) values (${ia[0].id}::uuid, 'IGTOK') on conflict (account_id) do nothing`; }
  const f1 = await smm.freshDms(Object.assign({}, ctx, { fetch: Ffresh }), ws, false), f2 = await smm.freshDms(Object.assign({}, ctx, { fetch: Ffresh }), ws, false);
  ok("new DMs without a webhook: one request, the new one comes in once, the old conversation waits for the full sync", f1.ok && f1.added === 1 && f2.ok && f2.added === 0 && asked.length === 2 && (await sql`select count(*)::int n from public.smm_messages where body = 'hey, can you look at my game?'`)[0].n === 1 && (await sql`select count(*)::int n from public.smm_messages where ext_id = 'm-l1'`)[0].n === 0, [f1, f2, asked.length]);
  ok("no connection: nothing asked", (await smm.freshDms(Object.assign({}, ctx, { fetch: Ffresh }), "00000000-0000-0000-0000-00000000dead", false)).error === "not_connected" && asked.length === 2);
  /* Disconnect: YouTube takes the permission back at Google, the token, the videos and their numbers leave the app; the leads stay */
  const acc = async (p, ext) => { await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status) values (${ws}::uuid, ${p}, ${ext}, 'chan', 'connected') on conflict (workspace_id, platform) do update set external_id = excluded.external_id, status = 'connected'`; return (await sql`select id from public.smm_accounts where workspace_id = ${ws}::uuid and platform = ${p}`)[0].id; };
  const yid = await acc("youtube", "UC1"); await sql`insert into public.smm_tokens (account_id, access_token, refresh_token) values (${yid}::uuid, 'ya29.x', '1//refresh') on conflict (account_id) do update set access_token = 'ya29.x', refresh_token = '1//refresh'`;
  await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, views, synced_at) values (${ws}::uuid, 'youtube', 'v1', 'My Short', 900, now()), (${ws}::uuid, 'instagram', 'keep1', 'A reel', 10, now()) on conflict do nothing`;
  const seen = [], F2 = async (u, op) => { const U = String(u); if (/oauth2\.googleapis\.com\/revoke|\/oauth\/revoke\/|subscribed_apps/.test(U)) { seen.push([U.replace(/access_token=[^&]+/, "access_token=…"), (op && op.method) || "GET", String((op && op.body) || "")]); return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }); } return ctx.fetch(u, op); };
  const cut = async (platform, jwt, w) => { const u = "https://x.supabase.co/functions/v1/social/smm/disconnect"; return js(smm.route(new Request(u, { method: "POST", headers: { authorization: "Bearer " + jwt }, body: JSON.stringify({ ws: w || ws, platform }) }), Object.assign({}, ctx, { fetch: F2 }), "/smm/disconnect", new URL(u))); };
  const leads = async () => (await sql`select count(*)::int n from public.smm_leads where workspace_id = ${ws}::uuid`)[0].n, posts = async (p) => (await sql`select count(*)::int n from public.smm_posts where workspace_id = ${ws}::uuid and platform = ${p}`)[0].n, l0 = await leads(), ig0 = await posts("instagram");
  ok("disconnect: another coach may not", (await cut("youtube", "partner-jwt")).ok === false && seen.length === 0);
  let d = await cut("youtube", "owner-jwt"); const ya = (await sql`select status, external_id from public.smm_accounts where id = ${yid}::uuid`)[0];
  ok("disconnect YouTube: Google takes the permission back (the refresh token, by POST), the token and the videos' numbers are gone", d.ok && d.revoked === true && d.posts === 1 && seen.length === 1 && seen[0][1] === "POST" && /token=1%2F%2Frefresh/.test(seen[0][2]) && ya.status === "disconnected" && ya.external_id === "" && (await posts("youtube")) === 0 && (await sql`select count(*)::int n from public.smm_tokens where account_id = ${yid}::uuid`)[0].n === 0, [d, seen, ya]);
  ok("disconnect: the leads, the chats and the Instagram posts stay", (await leads()) === l0 && (await posts("instagram")) === ig0 && ig0 >= 1);
  ok("disconnect: what was never connected says so", (await cut("facebook", "owner-jwt")).error === "not_connected");
  await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, views, synced_at) values (${ws}::uuid, 'youtube', 'old1', 'Old', 5, now() - interval '31 days'), (${ws}::uuid, 'youtube', 'new1', 'New', 5, now() - interval '2 days') on conflict do nothing`;
  await smm.cron(Object.assign({}, ctx, { fetch: F2 })); ok("the cron: YouTube numbers that were not read again for 30 days go away, fresh ones stay", (await sql`select string_agg(post_id, ',') s from public.smm_posts where workspace_id = ${ws}::uuid and platform = 'youtube'`)[0].s === "new1");
}

await sql.end();
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
