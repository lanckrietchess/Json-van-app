/* 9.126.0: the DEPLOYED Arena code (arena/) moves the tokens that wait under an e-mail address into the wallet, deletes a player's data, and keeps the
   walkthrough video address. All three were asked for by the app for weeks while the server answered "unknown_action".
   The real SQL of public.lc36_token_credits is used; Supabase's /auth/v1/user is a small local stand-in (AUTH_API_BASE).
   Run: node tests/arena_wallet.test.mjs (PostgreSQL 16 on this machine, `npm install` in tests/; LC_PG_PASSWORD, default "pg"). */
import { execFileSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { makeHandler } from '../arena/handler.js';
import { PG_TYPES } from '../arena/db.js';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), DBN = 'arena_wallet', PW = process.env.LC_PG_PASSWORD || 'pg';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const psql = (args, input) => execFileSync('su', ['postgres', '-c', 'psql -q -v ON_ERROR_STOP=1 ' + args], { input: input || '', encoding: 'utf8' });
spawnSync('pg_ctlcluster', ['16', 'main', 'start']);
psql(`-c "alter user postgres password '${PW}'" -c "drop database if exists ${DBN}" -c "create database ${DBN}"`);
const file = (p) => readFileSync(join(ROOT, p), 'utf8');
const credits = file('sql/20261028110000_lc36_commerce.sql').match(/create table if not exists public\.lc36_token_credits \([\s\S]*?\n\);/)[0];
psql('-d ' + DBN, file('tests/sql/arena_lc35_stub.sql') + file('tests/sql/arena_tokens_stub.sql') + credits + `
  create table if not exists arena.token_grant_log (owner text, ref text, src text, n numeric, t bigint, primary key (owner, ref));
  create table arena.lc39_cfg (key text primary key, val text, updated bigint);
  create table arena.puzzles (id text primary key, pid text, name text);
  create table arena.elo_accounts (pid text, site text, uname text);
  create table arena.lc46_dm (id bigserial primary key, a text, b text, body text);`);
const sql = postgres({ host: '127.0.0.1', username: 'postgres', database: DBN, password: PW, max: 4, types: PG_TYPES, onnotice: () => {} });

const JWT = (x) => 'head.' + Buffer.from(x).toString('base64url') + '.sign', PEOPLE = { buyer: { email: 'Buyer@Example.com', email_confirmed_at: '2026-12-01' }, fresh: { email: 'new@example.com' }, other: { email: 'other@example.com', confirmed_at: '2026-12-01' } };
let authUp = true;
const auth = createServer((q, s) => { const who = PEOPLE[Buffer.from(String(q.headers.authorization || '').split('.')[1] || '', 'base64url').toString()]; if (!authUp) { s.statusCode = 503; return s.end('{}'); } s.statusCode = who ? 200 : 401; s.setHeader('content-type', 'application/json'); s.end(JSON.stringify(who || { msg: 'bad jwt' })); });
await new Promise((r) => auth.listen(0, '127.0.0.1', r));
const env = { PID_SALT: 'salt-salt-salt-salt', ADMIN_TOKEN: 'admin-token-admin-token', AUTH_API_BASE: 'http://127.0.0.1:' + auth.address().port, SUPABASE_ANON_KEY: 'anon' };
const h = makeHandler(sql, env), call = async (action, body) => { const r = await h(new Request('https://x.test/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ action }, body)) })); return Object.assign({ http: r.status }, await r.json()); };
const A = { device: 'wallet-device-aaaa-1' }, B = { device: 'wallet-device-bbbb-2' };
const credit = (email, tokens, pack, id) => sql`insert into public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) values (${email}, ${tokens}, ${pack}, 0, ${id})`;

/* ---- the token claim ---- */
await credit('buyer@example.com', 100, 't100', 'cs_1'); await credit('buyer@example.com', 14, 'sprint_week1', 'sprint:1'); await credit('other@example.com', 300, 't300', 'cs_2');
let r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A));
ok(r.http === 200 && r.granted === 114 && r.state.bonus === 114, 'a signed-in buyer gets every waiting token: 100 bought + 14 from the Sprint (' + JSON.stringify(r.granted) + ')');
r = await call('token_state', A); ok(r.state.bonus === 114, 'the wallet still has them on the next visit');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A)); ok(r.granted === 0 && r.state.bonus === 114, 'a second claim adds nothing');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, B)); ok(r.granted === 0 && r.state.bonus === 0, 'nor does a second device');
const row = (await sql`select count(*) filter (where claimed_at is not null)::int as c, count(*)::int as n, max(claimed_owner) as o from public.lc36_token_credits where email = 'buyer@example.com'`)[0];
ok(row.c === 2 && row.n === 2 && !!row.o, 'both credits are marked claimed, with the wallet they went to');
ok((await sql`select claimed_at from public.lc36_token_credits where session_id = 'cs_2'`)[0].claimed_at === null, "somebody else's tokens stay where they are");
await credit('new@example.com', 10, 'bonus', 'b_1');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('fresh') }, B)); ok(r.http === 401 && r.reason === 'not_signed_in', 'an address that is not confirmed gets nothing');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('nobody') }, B)); ok(r.http === 401, 'an unknown session is refused');
r = await call('tokens_claim_email', Object.assign({ jwt: 'not a token' }, B)); ok(r.http === 400 && r.reason === 'bad_input', 'a malformed token is refused');
r = await call('tokens_claim_email', B); ok(r.http === 400, 'no token at all is refused');
authUp = false; await credit('buyer@example.com', 5, 'welcome', 'w_1');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A)); ok(r.http === 401 && (await sql`select claimed_at from public.lc36_token_credits where session_id = 'w_1'`)[0].claimed_at === null, 'Supabase unreachable: nothing is lost, the credit waits');
authUp = true; r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A)); ok(r.granted === 5 && r.state.bonus === 119, 'and it arrives the next time');
await sql.unsafe('alter table arena.token_bonus add constraint stop check (n < 1000)'); await credit('buyer@example.com', 5000, 'vip_year', 'v_1');
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A));
ok(r.http === 500 && (await sql`select claimed_at from public.lc36_token_credits where session_id = 'v_1'`)[0].claimed_at === null, 'the wallet cannot be written: the credit is not marked claimed (one statement)');
await sql.unsafe('alter table arena.token_bonus drop constraint stop'); r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A)); ok(r.granted === 5000 && r.state.bonus === 5119, 'and arrives after that');
const two = await Promise.all([1, 2, 3, 4].map(async (i) => { if (i === 1) await credit('buyer@example.com', 50, 't', 'race'); return call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A)); }));
r = await call('tokens_claim_email', Object.assign({ jwt: JWT('buyer') }, A));
ok(two.reduce((n, x) => n + (x.granted || 0), 0) + r.granted === 50 && r.state.bonus === 5169, 'four claims at the same moment: every token once');
for (let i = 0; i < 3; i++) r = await call('token_spend', Object.assign({ kind: 'wallet', n: 1, ref: 's' + i }, A)); r = await call('token_spend', Object.assign({ kind: 'wallet', n: 4, ref: 's9' }, A));
ok(r.charged === true && r.fromBonus === 4 && r.state.bonus === 5165, 'the tokens can be spent once the free ones of today are gone');

/* ---- delete my account ---- */
const pidA = (await call('token_state', A)).pid, pidB = (await call('token_state', B)).pid;
await sql`insert into arena.elo_accounts values (${pidA}, 'chesscom', 'anna'), (${pidB}, 'chesscom', 'bob')`; await sql`insert into arena.puzzles values ('p1', ${pidA}, 'Anna'), ('p2', ${pidB}, 'Bob')`; await sql`insert into arena.lc46_dm (a, b, body) values (${pidA}, ${pidB}, 'hi'), (${pidB}, 'x', 'yo')`;
r = await call('account_delete', A); ok(r.http === 400 && (await sql`select 1 from arena.elo_accounts where pid = ${pidA}`).length === 1, 'without the word DELETE nothing happens');
r = await call('account_delete', Object.assign({ confirm: 'DELETE' }, A)); ok(r.http === 200 && r.ok === true && r.deleted >= 4, 'DELETE removes the data of this player (' + r.deleted + ' rows)');
const left = async (p) => (await sql`select (select count(*) from arena.players where pid = ${p})::int + (select count(*) from arena.token_bonus where owner = ${p})::int + (select count(*) from arena.token_ledger where owner = ${p})::int + (select count(*) from arena.token_spend where owner = ${p})::int + (select count(*) from arena.elo_accounts where pid = ${p})::int + (select count(*) from arena.quota where pid = ${p})::int + (select count(*) from arena.lc46_dm where a = ${p} or b = ${p})::int as n`)[0].n;
ok(await left(pidA) === 0, 'nothing of this player is left in the Arena');
ok((await sql`select pid, name from arena.puzzles where id = 'p1'`)[0].pid === null && (await sql`select name from arena.puzzles where id = 'p1'`)[0].name === '', 'a puzzle they submitted stays, without the name');
ok((await sql`select uname from arena.elo_accounts`)[0].uname === 'bob' && (await sql`select name from arena.puzzles where id = 'p2'`)[0].name === 'Bob' && (await sql`select count(*)::int as n from arena.lc46_dm`)[0].n === 1, 'other players keep everything');
ok((await sql`select count(*)::int as n from public.lc36_token_credits`)[0].n >= 6, 'the payment records stay (tax rules)');
await sql`update arena.players set banned = 1, name = 'Bob' where pid = ${pidB}`;
r = await call('account_delete', Object.assign({ confirm: 'delete' }, B)); const bob = (await sql`select banned, name from arena.players where pid = ${pidB}`)[0];
ok(r.ok === true && +bob.banned === 1 && bob.name === '', 'a banned player is deleted too, but the ban stays (without the name)');

/* ---- the walkthrough video ---- */
r = await call('video_get', A); ok(r.ok === true && r.url === '', 'no walkthrough video yet: an empty address');
r = await call('video_set', Object.assign({ url: 'https://youtu.be/abcdefghijk' }, A)); ok(r.http === 403, 'a player cannot set it');
r = await call('video_set', Object.assign({ url: 'javascript:alert(1)', secret: env.ADMIN_TOKEN }, A)); ok(r.http === 400, 'only an https address');
r = await call('video_set', Object.assign({ url: 'https://youtu.be/abcdefghijk', secret: env.ADMIN_TOKEN }, A)); r = await call('video_get', B); ok(r.url === 'https://youtu.be/abcdefghijk' && r.updated > 0, 'the owner saves it, everybody reads it');
r = await call('video_set', Object.assign({ url: '', secret: env.ADMIN_TOKEN }, A)); r = await call('video_get', B); ok(r.url === '', 'and can take it away');

console.log(`\n${pass} passed, ${fail} failed`); await sql.end(); auth.close(); process.exit(fail ? 1 : 0);
