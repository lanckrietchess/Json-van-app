/* LC168: the nightly copy (functions/backup/backup.js) and the way back (tools/restore_backup.py), on a real PostgreSQL: a database with awkward rows is
   copied in several calls, emptied, put back, and must be the same row for row.
   node tests/backup.test.mjs (needs `npm install` in tests/, psycopg2 and a local PostgreSQL; LC_PG_PASSWORD, default "pg") */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import * as B from "../functions/backup/backup.js";
const require = createRequire(import.meta.url), postgres = require("postgres"), ROOT = new URL("..", import.meta.url).pathname, PW = process.env.LC_PG_PASSWORD || "pg";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 700)); } };
const url = (d) => `postgresql://postgres:${PW}@127.0.0.1:5432/${d}`;

/* a small copy of the real thing */
const adm = postgres(url("postgres"), { max: 1, onnotice() {} }); await adm.unsafe("drop database if exists lc168"); await adm.unsafe("create database lc168"); await adm.end();
const sql = postgres(url("lc168"), { max: 1, prepare: false, onnotice() {} });
await sql.unsafe(`do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
  create schema auth; create schema arena; create schema vault; create schema storage; create schema extensions; create extension pgcrypto schema extensions;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, created_at timestamptz); create table auth.identities (id uuid primary key, user_id uuid references auth.users, provider text); create table auth.refresh_tokens (id int, token text);
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
  create table vault.secrets (id uuid default gen_random_uuid(), name text, secret text); create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets;
  create function vault.create_secret(s text, n text) returns uuid language sql as $f$ insert into vault.secrets (name, secret) values (n, s) returning id $f$;
  create function public.is_admin() returns boolean language sql as $f$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub' = '00000000-0000-0000-0000-00000000000a', false) $f$;
  create table public.threads (id bigint generated always as identity primary key, who uuid references auth.users, title text, tags text[], meta jsonb, price numeric(10,2), at timestamptz default now(), small text generated always as (lower(title)) stored);
  create table public.msgs (id bigserial primary key, thread bigint not null references public.threads on delete cascade, body text, raw bytea, day date, n double precision, ok boolean);
  create table public."Odd Name" ("Mixed Case" text primary key, "order" int); create table public.empty_one (id int primary key);
  create table arena.players (pid text primary key, last bigint); create table arena.voice_cache (k text, mp3 text); create table public.my_master_games (id text); create table public.smm_tokens (ws int, token text);
  create table public.big (id int primary key, t text);
  create function public.touch() returns trigger language plpgsql as $f$ begin raise exception 'a trigger ran while putting the copy back'; end $f$;`);
await sql.unsafe(readFileSync(ROOT + "sql/20261224800000_lc168_backup.sql", "utf8")); await sql.unsafe(readFileSync(ROOT + "sql/20261224800000_lc168_backup.sql", "utf8"));
await sql.unsafe(`insert into auth.users select ('00000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, 'player' || i || '@example.com', '{"name":"Zoë \\"Z\\" O''Neil"}', '2026-12-01 10:00:00.123456+01' from generate_series(1, 5) i;
  insert into auth.identities select id, id, 'google' from auth.users; insert into auth.refresh_tokens values (1, 'very-secret');
  insert into public.threads (who, title, tags, meta, price) values ('00000000-0000-0000-0000-000000000001', E'Quote " and \\\\ back\\nnew line ♞ 你好', array['a,b', null, '{x}'], '{"a": [1, null, {"b": "ü"}], "big": 12345678901234567890}', 199.50), (null, null, '{}', null, null), ('00000000-0000-0000-0000-000000000002', 'Third', null, '"text"', -0.01);
  insert into public.msgs (thread, body, raw, day, n, ok) values (1, E'tab\\there', '\\x00ff10', '2026-02-28', 0.1, true), (1, '', null, null, 'NaN', false), (3, 'last', '\\x', '0044-03-15', 1e300, null);
  insert into public."Odd Name" values ('ÅØ', 1), ('b', null); insert into arena.players values ('p1', 9007199254740993); insert into arena.voice_cache values ('x', 'mp3'); insert into public.my_master_games values ('g'); insert into public.smm_tokens values (1, 'IG-SECRET');
  insert into public.big select i, repeat('chess ♞ ' || i, 400) from generate_series(1, 6000) i;
  create trigger t_touch before insert on public.msgs for each row execute function public.touch();`);

/* the storage, in memory */
const FILES = new Map(), LOG = []; let broken = "";
const fetchMem = async (u, o) => {
  o = o || {}; const x = new URL(u); LOG.push([o.method || "GET", x.pathname]);
  if (x.pathname === "/auth/v1/user") return new Response(JSON.stringify({ id: "00000000-0000-0000-0000-00000000000" + (/owner/.test(o.headers.Authorization) ? "a" : "1") }), { status: /bad/.test(o.headers.Authorization) ? 401 : 200 });
  if (o.headers.Authorization !== "Bearer service") return new Response("no", { status: 403 });
  const p = decodeURIComponent(x.pathname).replace(/^\/storage\/v1\/object\/(authenticated\/)?lc168-backups\/?/, "");
  if (o.method === "POST") { if (broken && p.includes(broken)) return new Response("quota", { status: 507 }); FILES.set(p, new Uint8Array(await new Response(o.body).arrayBuffer())); return new Response("{}"); }
  if (o.method === "DELETE") { JSON.parse(o.body).prefixes.forEach((k) => FILES.delete(k)); return new Response("[]"); }
  return FILES.has(p) ? new Response(FILES.get(p)) : new Response("missing", { status: 404 });
};
const DAY = Date.parse("2026-12-28T02:03:00Z"), env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service", LC168_CRON_KEY: "k".repeat(24) }, ctx = (o) => Object.assign({ sql, env, fetch: fetchMem, now: DAY }, o);
const call = (path, body, h) => B.handle(new Request("https://x.supabase.co/functions/v1/backup" + path, { method: "POST", headers: h || {}, body: JSON.stringify(body || {}) }), ctx());

ok("the job needs its key", (await call("/cron")).status === 401 && (await call("/cron", {}, { "x-lc168-key": "wrong-wrong-wrong-wrong" })).status === 401);
/* one table cannot be stored: the day is not complete, the next call tries it again */
const cron = async () => (await call("/cron", {}, { "x-lc168-key": "k".repeat(24) })).json(); broken = "public.threads";
let r = await cron(); ok("one call does not do too much: it stops after the big table", r.ok && !r.done && r.left > 0 && r.tables > 3, r);
r = await cron(); ok("a table that fails is said and leaves the day open", r.ok === false && !r.done && r.left === 0 && r.errors.length === 1 && /public\.threads.*507/.test(r.errors[0]), r);
broken = ""; r = await cron(); ok("the next call finishes the day", r.ok && r.done && r.tables === 1 && r.left === 0, r);
const n0 = LOG.length; r = await B.run(ctx()); ok("a complete day is left alone", r.done && LOG.length === n0, r);
const L = [...FILES.keys()].map((k) => k.split("/")[1]).sort();
ok("the accounts and every table are in it", ["auth.users", "auth.identities", "public.threads", "public.msgs", "public.Odd Name", "public.empty_one", "public.big", "arena.players"].every((t) => L.includes(t + ".jsonl.gz")) && L.includes("manifest.json"), L);
ok("no secrets, nothing that can be made again, no sign-in tokens", !L.some((x) => /smm_tokens|voice_cache|my_master_games|refresh_tokens|lc168_backup/.test(x)), L);
ok("gzip really makes it small", FILES.get("2026-12-28/public.big.jsonl.gz").length < 3e5 && gunzipSync(FILES.get("2026-12-28/public.big.jsonl.gz")).toString().trim().split("\n").length === 6000, FILES.get("2026-12-28/public.big.jsonl.gz").length);

/* the owner takes it home */
ok("only the owner", (await call("/day", { day: "2026-12-28" }, { authorization: "Bearer member" })).status === 403 && (await call("/day", { day: "2026-12-28" })).status === 403 && (await call("/day", { day: "2026-12-28" }, { authorization: "Bearer bad" })).status === 403);
ok("no such day", (await call("/day", { day: "2026-12-01" }, { authorization: "Bearer owner" })).status === 404 && (await call("/day", { day: "../x" }, { authorization: "Bearer owner" })).status === 400);
const res = await call("/day", { day: "2026-12-28" }, { authorization: "Bearer owner" }), tar = new Uint8Array(await res.arrayBuffer()), dir = mkdtempSync(tmpdir() + "/lc168-"), file = dir + "/copy.tar"; writeFileSync(file, tar);
const list = execFileSync("tar", ["-tf", file], { encoding: "utf8" }).trim().split("\n"); ok("a normal tar file, the list of contents first", list[0] === "2026-12-28-files/manifest.json" && list.length === FILES.size, list);
ok("it remembers that he has it", (await sql`select got_at from public.lc168_backup where tbl = '*'`)[0].got_at !== null);
await sql`select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false)`; const s = (await sql`select public.lc168_status() as s`)[0].s; await sql`select set_config('request.jwt.claims', '', false)`;
ok("the owner's page: the day, its tables, no open errors", s.ok && s.days.length === 1 && s.days[0].day === "2026-12-28" && s.days[0].tables === FILES.size - 1 && s.errors.length === 0 && !!s.got_at, s);
ok("nobody else reads it", (await sql`select public.lc168_status() as s`)[0].s.error === "forbidden" && !(await sql`select has_table_privilege('anon', 'public.lc168_backup', 'select') or has_function_privilege('anon', 'public.lc168_status()', 'execute') as x`)[0].x);

/* everything gone, everything back */
const T = ["auth.users", "auth.identities", "public.threads", "public.msgs", 'public."Odd Name"', "public.empty_one", "public.big", "arena.players"], sum = async () => { const o = {}; for (const t of T) o[t] = (await sql.unsafe(`select count(*)::int as n, coalesce(md5(string_agg(x::text, '|' order by x::text)), '') as h from ${t} x`))[0]; return o; };
const before = await sum(); await sql.unsafe("truncate " + T.join(", ") + " restart identity cascade"); ok("the tables are empty now", Object.values(await sum()).every((x) => x.n === 0));
const py = (...a) => { try { return execFileSync("python3", [ROOT + "tools/restore_backup.py", file, ...a], { encoding: "utf8" }); } catch (e) { return "EXIT " + e.status + "\n" + e.stdout + e.stderr; } };
ok("--dry only tells what is in it", /copy of 2026-12-28 · \d+ tables · 6\d\d\d rows/.test(py("--dry")) && (await sum())["auth.users"].n === 0, py("--dry"));
const said = py("--db", url("lc168")), after = await sum(); ok("every row is back, byte for byte", JSON.stringify(after) === JSON.stringify(before) && /done$/.test(said.trim()), { said, before, after });
const again = py("--db", url("lc168")); ok("a second time changes nothing", JSON.stringify(await sum()) === JSON.stringify(before) && !/EXIT/.test(again), again);
await sql.unsafe("drop trigger t_touch on public.msgs"); const nx = await sql`insert into public.threads (title) values ('new') returning id`, nm = await sql`insert into public.msgs (thread) values (1) returning id`; ok("new rows get the next number", +nx[0].id === 4 && +nm[0].id === 4, [nx[0], nm[0]]);

/* old copies go, only after a complete new one */
ok("14 days and the Mondays of 8 weeks stay", JSON.stringify(B.expired(["2026-12-28", "2026-12-15", "2026-12-14", "2026-12-13", "2026-12-07", "2026-11-09", "2026-11-02", "2026-11-01", "2026-10-26"], "2026-12-28")) === JSON.stringify(["2026-12-13", "2026-11-01", "2026-10-26"]), B.expired(["2026-12-28", "2026-12-15", "2026-12-14", "2026-12-13", "2026-12-07", "2026-11-09", "2026-11-02", "2026-11-01", "2026-10-26"], "2026-12-28"));
FILES.set("2026-10-26/public.old.jsonl.gz", new Uint8Array(3)); await sql`insert into public.lc168_backup (day, tbl, rows, bytes, path) values ('2026-10-26', 'public.old', 1, 3, '2026-10-26/public.old.jsonl.gz'), ('2026-10-26', '*', 1, 3, null)`;
r = await B.run(ctx({ now: DAY + 864e5 })); ok("a half copy never removes an old one", !r.done && r.removed === 0 && FILES.has("2026-10-26/public.old.jsonl.gz"), r);
r = await B.run(ctx({ now: DAY + 864e5 })); ok("the next night: a new copy, the old one gone, yesterday stays", r.done && r.removed === 1 && !FILES.has("2026-10-26/public.old.jsonl.gz") && FILES.has("2026-12-28/manifest.json") && FILES.has("2026-12-29/manifest.json"), r);
await sql.end(); console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
