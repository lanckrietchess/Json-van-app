/* LC169: the function "feed" (functions/feed/feed.js): only a running job of this repository, on main, with a fresh identity made for us, may bring
   something in; the weekly games land in the real tables of LC95; the code of a function can be read back for one hour.
   node tests/feed.test.mjs (needs `npm install` in tests/ and a local PostgreSQL; LC_PG_PASSWORD, default "pg") */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import * as F from "../functions/feed/feed.js";
const require = createRequire(import.meta.url), postgres = require("postgres"), ROOT = new URL("..", import.meta.url).pathname, PW = process.env.LC_PG_PASSWORD || "pg";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };
const b64 = (b) => Buffer.from(b).toString("base64url"), NOW = Date.UTC(2027, 0, 4, 8, 0);
const pair = () => crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const GH = await pair(), EVIL = await pair(), pub = Object.assign(await crypto.subtle.exportKey("jwk", GH.publicKey), { kid: "k1", use: "sig" });
const SHA = "a".repeat(40), GOOD = { iss: "https://token.actions.githubusercontent.com", aud: "lanckriet-feed", exp: NOW / 1000 + 300, nbf: NOW / 1000 - 5, repository: "lanckrietchess/Json-van-app", ref: "refs/heads/main", sha: SHA, job_workflow_ref: "lanckrietchess/Json-van-app/.github/workflows/master-games.yml@refs/heads/main" };
async function token(o, k, head) { const h = b64(JSON.stringify(Object.assign({ alg: "RS256", kid: "k1", typ: "JWT" }, head))), c = b64(JSON.stringify(Object.assign({}, GOOD, o))); return h + "." + c + "." + b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", (k || GH).privateKey, Buffer.from(h + "." + c))); }

const adm = postgres(`postgresql://postgres:${PW}@127.0.0.1:5432/postgres`, { max: 1, onnotice() {} }); await adm.unsafe("drop database if exists lc169"); await adm.unsafe("create database lc169"); await adm.end();
const sql = postgres(`postgresql://postgres:${PW}@127.0.0.1:5432/lc169`, { max: 1, prepare: false, onnotice() {} });
await sql.unsafe(`do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; create schema extensions; create schema net;
  create table net._http_response (id bigint, status_code int, content text, error_msg text); create function net.http_get(url text, timeout_milliseconds int) returns bigint language sql as $f$ select 1::bigint $f$; create function public.is_admin() returns boolean language sql as $f$ select false $f$;`);
await sql.unsafe(readFileSync(ROOT + "sql/20261118150000_lc95_master_games.sql", "utf8")); for (let i = 0; i < 2; i++) await sql.unsafe(readFileSync(ROOT + "sql/20261224900000_lc169_feed.sql", "utf8"));
let asked = 0; const ctx = (o) => Object.assign({ sql, env: {}, now: NOW, fetch: async (u) => { asked++; return u.endsWith("/.well-known/jwks") ? new Response(JSON.stringify({ keys: [pub] })) : new Response("", { status: 404 }); } }, o);
const send = async (path, body, t, m) => { const r = await F.handle(new Request("https://x.supabase.co/functions/v1/feed" + path, { method: m || "POST", headers: t ? { authorization: "Bearer " + t } : {}, body: m === "GET" ? undefined : body }), ctx()); return Object.assign({ status: r.status, type: r.headers.get("content-type") }, /json/.test(r.headers.get("content-type")) ? await r.json() : { text: await r.text() }); };

/* who may come in */
const no = async (n, t, why) => { const r = await send("/master/games-2026-2.json", "[]", t); ok("refused: " + n, r.status === 401 && r.error === why, r); };
await no("nobody", "", "no_token"); await no("nonsense", "a.b.c", "no_token"); await no("signed by somebody else", await token({}, EVIL), "signature"); await no("without a signature", (await token({}, GH, { alg: "none" })), "algorithm");
await no("another key name", await token({}, GH, { kid: "k9" }), "unknown_key"); await no("made for another service", await token({ aud: "https://github.com/lanckrietchess" }), "audience"); await no("another issuer", await token({ iss: "https://evil.example" }), "audience");
await no("too old", await token({ exp: NOW / 1000 - 1 }), "expired"); await no("a fork", await token({ repository: "somebody/Json-van-app" }), "not_this_job"); await no("a branch", await token({ ref: "refs/heads/try" }), "not_this_job");
await no("a workflow of another repository", await token({ job_workflow_ref: "somebody/x/.github/workflows/a.yml@refs/heads/main" }), "not_this_job"); await no("a workflow file on a branch", await token({ job_workflow_ref: GOOD.job_workflow_ref.replace("main", "try") }), "not_this_job");
const t = await token({}), swapped = t.split("."); swapped[1] = b64(JSON.stringify(Object.assign({}, GOOD, { sha: "b".repeat(40) }))); await no("changed after signing", swapped.join("."), "signature");
ok("GitHub's keys are asked once an hour, not every time", asked <= 3, asked);

/* the weekly games */
const G = JSON.parse(readFileSync(ROOT + "tests/fixtures/master_data/games-2026-2.json", "utf8")), P = JSON.parse(readFileSync(ROOT + "tests/fixtures/master_data/puzzles-2026-2.json", "utf8"));
let r = await send("/master/games-2026-2.json", JSON.stringify(G), t); ok("the games are in", r.ok && r.rows === G.length && (await sql`select count(*)::int as n from public.my_master_games`)[0].n === G.length, r);
r = await send("/master/puzzles-2026-2.json", JSON.stringify(P), t); const n = (await sql`select count(*)::int as n from public.master_puzzles`)[0].n; ok("the positions are in (the ones worth training)", r.ok && r.rows === n && n > 0 && n <= P.length, [r, n]);
r = await send("/master/games-2026-2.json", JSON.stringify(G), t); ok("the same file again changes nothing", r.ok && (await sql`select count(*)::int as n from public.my_master_games`)[0].n === G.length, r);
ok("the owner's page sees it", (await sql`select state, detail from public.master_sync where file = 'games-2026-2.json'`)[0].detail === "feed");
ok("other names and other things are refused", (await send("/master/../x.json", "[]", t)).status === 404 && (await send("/master/users-2026-2.json", "[]", t)).status === 404 && (await send("/master/games-2026-2.json", "{}", t)).status === 400 && (await send("/master/games-2026-2.json", "x", t)).status === 400);

/* the code of a function, for one hour */
const A = "/code/" + SHA + "/functions/push/push.js", src = "export const x = \"é ♞\";\n"; r = await send(A, src, t); ok("a file is kept", r.ok && r.bytes === src.length, r);
r = await send(A, null, "", "GET"); ok("and read back as JavaScript, without a token (a deploy has none)", r.status === 200 && /javascript/.test(r.type) && r.text === src, r);
ok("only under its own commit", (await send("/code/" + "b".repeat(40) + "/functions/push/push.js", src, t)).status === 403 && (await send("/code/" + "b".repeat(40) + "/functions/push/push.js", null, "", "GET")).status === 404);
ok("only code of functions, no way out of the folder", (await send("/code/" + SHA + "/app.html", src, t)).status === 404 && (await send("/code/" + SHA + "/functions/../sql/x.js", src, t)).status === 404 && (await send("/code/" + SHA + "/functions/x.env", src, t)).status === 404);
await sql`update public.lc169_code set at = now() - interval '61 minutes'`; ok("gone after an hour", (await send(A, null, "", "GET")).status === 404);
ok("nobody reads the table", !(await sql`select has_table_privilege('anon', 'public.lc169_code', 'select') or has_table_privilege('authenticated', 'public.lc169_code', 'select') as x`)[0].x);
await sql.end(); console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
