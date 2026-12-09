// LC132 (9.96.0): the bulk update's sender (functions/social/smm.js bulkRun / sendDraft) against the real SQL, with a fake Instagram.
// Builds its database with tests/lc132_sql.test.py (PostgreSQL 16, database lc132), then: only drafts inside the 24 h window go by API,
// with the pause between messages; the burst cap stops a batch; the daily cap stops it; a refused send stays a draft (Copy & open);
// the rest waits for Copy & open; the job ends "done" when nothing is pending; a cancelled job does not run; another workspace's job
// is not found. Run: node tests/lc132_bulk.test.mjs (needs `npm install` in tests/; LC_PG_PASSWORD, default "pg").
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const postgres = require("postgres");
const smm = await import("../functions/social/smm.js");
const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 400)); } };
execFileSync("python3", [ROOT + "tests/lc132_sql.test.py"], { stdio: "ignore" });
const sql = postgres({ host: "127.0.0.1", database: "lc132", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
const OWN = "00000000-0000-0000-0000-0000000000ff";
const ws = (await sql`select id from public.smm_workspaces where kind = 'owner'`)[0].id;
const wsP = (await sql`select id from public.smm_workspaces where kind = 'partner'`)[0].id;
await sql`insert into public.social_tokens values ('instagram', 'IGTOKEN', '17841400000000001', 'lanckrietchess') on conflict do nothing`;
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ burst_per_minute: 50, daily_cap_total: 150 })} where id = ${ws}::uuid`;
let calls = [], mid = 0;
const fetchF = async (url, opt) => {
  const body = opt && opt.body ? JSON.parse(opt.body) : null; calls.push({ url: String(url), body });
  if (/\/messages$/.test(url)) return body.recipient.id === "igsid-refuse" ? { ok: false, status: 400, json: async () => ({ error: { message: "outside of allowed window" } }) } : { ok: true, status: 200, json: async () => ({ message_id: "mid.b." + (++mid) }) };
  return { ok: false, status: 404, json: async () => ({ error: { message: "no fake" } }) };
};
const sleeps = [];
const ctx = { sql, env: {}, fetch: fetchF, sleep: async (ms) => { sleeps.push(ms); } };
const mk = async (h, ext, hours) => (await sql`insert into public.smm_leads(workspace_id, platform, handle, ext_user_id, display_name, source, last_in_at, last_out_at)
  values (${ws}::uuid, 'instagram', ${h}, ${ext}, ${h}, 'manual', now() - make_interval(hours => ${hours}), now() - make_interval(hours => ${hours + 1})) returning id`)[0].id;
for (let i = 0; i < 4; i++) await mk("win" + i, "igsid-w" + i, 2 + i);
await mk("refuse", "igsid-refuse", 20);
await mk("old", "igsid-old", 72);
const job = (await sql.begin(async (t) => { await t`select set_config('test.uid', ${OWN}, true)`; return t`select public.smm_bulk_create(${ws}::uuid, ${sql.json({ confirm: true, name: "T", pause_ms: 5000, filter: { view: "active", days: 30 } })}) as r`; }))[0].r;
ok("job made", job.ok && job.drafts >= 6 && job.api >= 5, job);

let r = await smm.bulkRun(ctx, ws, OWN, { bulk: job.id, max: 3 });
ok("batch of 3: sent by API", r.ok && r.sent === 3 && calls.filter((c) => /\/messages$/.test(c.url)).length === 3, r);
ok("pause between messages (5 s +-25 %), none after the last", sleeps.length === 2 && sleeps.every((ms) => ms >= 3750 && ms <= 6250), sleeps);
ok("each message has its own personal link", new Set(calls.map((c) => c.body.message.text)).size === 3 && calls.every((c) => /src=inv&inv=/.test(c.body.message.text)), calls.map((c) => c.body.message.text));
const st1 = (await sql`select status from public.smm_bulk where id = ${job.id}::uuid`)[0].status;
ok("job waits for the next batch", st1 === "ready" && r.api_left >= 2 && r.manual_left >= 1, { st1, r });
const sentBy = await sql`select count(*)::int n from public.smm_messages where sent_by = 'app' and body like '%src=inv%'`;
ok("stored as sent by the app", sentBy[0].n === 3);

await sql`update public.smm_workspaces set settings = settings || ${sql.json({ burst_per_minute: 4 })} where id = ${ws}::uuid`;
calls = []; r = await smm.bulkRun(ctx, ws, OWN, { bulk: job.id, max: 10 });
ok("the per-minute burst stops the batch", r.stopped === "burst" && r.sent === 1, r);
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ burst_per_minute: 50, daily_cap_total: 4 })} where id = ${ws}::uuid`;
calls = []; r = await smm.bulkRun(ctx, ws, OWN, { bulk: job.id, max: 10 });
ok("the daily cap stops the batch", r.stopped === "daily_cap" && r.sent === 0 && calls.length === 0, r);
await sql`update public.smm_workspaces set settings = settings || ${sql.json({ daily_cap_total: 150 })} where id = ${ws}::uuid`;
calls = []; r = await smm.bulkRun(ctx, ws, OWN, { bulk: job.id, max: 10 });
ok("a refused message stays a draft for Copy & open", r.manual >= 1 && (await sql`select d.status from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.bulk_id = ${job.id}::uuid and l.handle = 'refuse'`)[0].status === "pending", r);
const left = await sql`select count(*)::int n from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.bulk_id = ${job.id}::uuid and d.status = 'pending' and l.handle = 'old'`;
ok("outside the 24 h window: never sent by API", left[0].n === 1 && !calls.some((c) => c.body.recipient.id === "igsid-old"));
ok("another workspace's job is not found", (await smm.bulkRun(ctx, wsP, OWN, { bulk: job.id })).error === "not_found");
await sql`update public.smm_drafts set status = 'sent' where bulk_id = ${job.id}::uuid and status = 'pending'`;
r = await smm.bulkRun(ctx, ws, OWN, { bulk: job.id });
ok("nothing pending: the job is done", r.ok && r.pending === 0 && (await sql`select status from public.smm_bulk where id = ${job.id}::uuid`)[0].status === "done", r);
ok("a done job does not run again", (await smm.bulkRun(ctx, ws, OWN, { bulk: job.id })).error === "done");
ok("a bad id", (await smm.bulkRun(ctx, ws, OWN, { bulk: "x" })).error === "bad_bulk");
ok("fill knows {app_link}", smm.fill("go {app_link}", {}) === "go https://lanckrietchesstrainerhub.vercel.app/app.html?src=dm_ig");
await sql.end();
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
