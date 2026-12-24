/* LC170: the weekly mail (functions/mail/mail.js, sql/20261225100000_lc170_weekly_mail.sql) on a real PostgreSQL, with stand-ins for Chess.com, Lichess
   and the mail server (it speaks SMTP and keeps what it gets).
   node tests/mail.test.mjs (needs `npm install` in tests/ and a local PostgreSQL; LC_PG_PASSWORD, default "pg") */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import * as M from "../functions/mail/mail.js";
const require = createRequire(import.meta.url), postgres = require("postgres"), ROOT = new URL("..", import.meta.url).pathname, PW = process.env.LC_PG_PASSWORD || "pg";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 700)); } };
const MON = Date.UTC(2027, 0, 4, 7, 0), WED = Date.UTC(2027, 0, 6, 15, 0), day = (n) => MON - n * 864e5;

/* the week */
const cc = (d, res, me, opp, o) => Object.assign({ rules: "chess", time_class: "rapid", end_time: Math.floor(day(d) / 1000), white: { username: "Student_One", result: res, rating: me }, black: { username: "bo", result: res === "win" ? "resigned" : res === "agreed" ? "agreed" : "win", rating: opp } }, o || {});
const G = M.chesscom([cc(9, "win", 1400, 1390), cc(6, "win", 1408, 1420), cc(5, "win", 1417, 1502), cc(4, "resigned", 1409, 1400), cc(3, "agreed", 1410, 1430), cc(2, "win", 1700, 1700, { time_class: "blitz" }), cc(1, "win", 1, 2, { rules: "chess960" })], "student_one");
let w = M.week(G, MON); ok("the week: only the last seven days, no variants", w.n === 5 && w.w === 3 && w.l === 1 && w.d === 1, w);
ok("the rating of the time class played most, from the last game before it", w.rating.from === 1400 && w.rating.to === 1410 && w.rating.d === 10 && w.rating.tc === "rapid", w.rating); ok("the strongest one beaten", w.beat === 1502);
ok("nothing played: no week", M.week(G, MON + 30 * 864e5) === null);
const li = M.lichess([{ variant: "standard", speed: "blitz", lastMoveAt: day(2), winner: "black", players: { white: { user: { name: "Bo" }, rating: 1500 }, black: { user: { name: "Student_One" }, rating: 1480, ratingDiff: 7 } } }, { variant: "atomic", lastMoveAt: day(1), players: {} }].map((x) => JSON.stringify(x)).join("\n"), "student_one"); ok("Lichess: won as Black, the rating after the game", li.length === 1 && li[0].r === "w" && li[0].me === 1487 && li[0].opp === 1500, li);

/* the words */
const PLAN = { lead: "M", wps: [{ k: "S" }], mistakes: [{ fen: "r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5", san: "Nxf7", from: "e5", to: "f7", best: "Bxf7+", side: "w", no: 5 }] };
let m = M.weekMail(w, PLAN, "11111111-1111-1111-1111-111111111111", "https://x.supabase.co"); writeFileSync("/tmp/mail_week.html", m.html);
ok("the subject says what happened", m.subject === "5 games, +10 rating. And one position to fix.", m.subject);
ok("the text: the score, the rating, the leak and one question", /5 games: 3 won, 1 lost, 1 drawn\. Your rapid rating went from 1400 to 1410\. You beat a 1502\./.test(m.text) && /What costs you most: Move/.test(m.text) && /This was your move: 5\. Nxf7\. What was better\?/.test(m.text), m.text);
ok("the answer is not given away", !/Bxf7/.test(m.text + m.html)); ok("the way out is in it, on our own site", m.text.includes("mail-off.html?t=11111111") && m.html.includes("mail-off.html?t=11111111") && m.off.startsWith("https://x.supabase.co/functions/v1/mail/off?t="));
ok("the board with only the played move", m.html.includes("board.png?fen=r1b1kbnr") && m.html.includes("bad=e5f7") && !/best=/.test(m.html));
m = M.weekMail(M.week(G.slice(0, 4).map((g) => Object.assign({}, g, { me: g.me - (g.at > day(5) ? 60 : 0) })), MON), { mistakes: [{ fen: "x<script>", san: "Nf3", from: "g1", to: "f3" }], name: "<b>" }, "t", "https://x"); ok("a bad week is told as it is, strange data stays out", /went from 1400 to 1349/.test(m.text) && !/script|<b>/.test(m.html.replace(/<!doctype[\s\S]*?<body/, "")) && /4 games|3 games/.test(m.subject), [m.subject, m.text]);
ok("no schedule yet: the numbers and the way to the week", /See my chess week/.test(M.weekMail(w, null, "t", "https://x").text));

/* the mail server */
const INBOX = [], TALK = []; let mood = "ok";
function server() {
  let out = [], wake = null, data = null, buf = "", to = ""; const dec = new TextDecoder(), enc = new TextEncoder(), push = (s) => { out.push(enc.encode(s)); if (wake) { wake(); wake = null; } };
  setTimeout(() => push("220 smtp.test ready\r\n"), 0);
  return { read: async () => { if (!out.length) await new Promise((r) => { wake = r; }); return out.shift(); }, close() { TALK.push("closed"); }, write: async (b) => {
    buf += dec.decode(b); let i;
    while ((i = buf.indexOf("\r\n")) >= 0) {
      const l = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data !== null) { if (l === ".") { INBOX.push({ to, raw: data }); data = null; push("250 2.0.0 OK\r\n"); } else data += (l.startsWith("..") ? l.slice(1) : l) + "\r\n"; continue; }
      TALK.push(l.slice(0, 60));
      if (/^EHLO/.test(l)) push("250-smtp.test\r\n250-SIZE 35882577\r\n250 AUTH PLAIN LOGIN\r\n");      // in one piece
      else if (/^AUTH/.test(l)) { const a = Buffer.from(l.split(" ")[2], "base64").toString(); push(a === "\0coach@example.com\0abcdefgh" && mood !== "auth" ? "235 2.7.0 Accepted\r\n" : "535 5.7.8 Username and Password not accepted\r\n"); }
      else if (/^MAIL/.test(l)) push("250 OK\r\n"); else if (/^RCPT/.test(l)) { to = l.match(/<(.*)>/)[1]; push(mood === "full" ? "550 5.4.5 Daily user sending limit exceeded\r\n" : /^gone/.test(to) ? "550 5.1.1 no such user\r\n" : "250 OK\r\n"); }
      else if (l === "DATA") { data = ""; push("354 Go ahead\r\n"); } else if (l === "RSET") push("250 OK\r\n"); else if (l === "QUIT") push("221 bye\r\n"); else push("500 what\r\n");
    } } };
}
const adm = postgres(`postgresql://postgres:${PW}@127.0.0.1:5432/postgres`, { max: 1, onnotice() {} }); await adm.unsafe("drop database if exists lc170"); await adm.unsafe("create database lc170"); await adm.end();
const sql = postgres(`postgresql://postgres:${PW}@127.0.0.1:5432/lc170`, { max: 1, prepare: false, onnotice() {} });
await sql.unsafe(`do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; create schema auth; create schema vault; create schema extensions; create extension pgcrypto schema extensions;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql as $f$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub' $f$ ;
  `.replace("language sql as $f$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub' $f$", "language sql as $f$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $f$"));
await sql.unsafe(`create table vault.secrets (id uuid default gen_random_uuid(), name text, secret text); create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets; create function vault.create_secret(s text, n text) returns uuid language sql as $f$ insert into vault.secrets (name, secret) values (n, s) returning id $f$;
  create table public.lc59_links (user_id uuid primary key, email text, site text, uname text); create table public.lc126_invites (token text primary key, claimed_uid uuid); create table public.lc150_plans (id bigserial, who text, token text, uid uuid, plan jsonb, at timestamptz default now());
  insert into auth.users select ('00000000-0000-0000-0000-00000000000' || i)::uuid, (array['one@example.com','two@example.com','gone@example.com','four@example.com','five@example.com','six@example.com'])[i], case when i <> 5 then now() end from generate_series(1, 6) i;
  insert into public.lc59_links values ('00000000-0000-0000-0000-000000000001', 'one@example.com', 'chesscom', 'student_one'), ('00000000-0000-0000-0000-000000000002', 'two@example.com', 'lichess', 'student_two');
  insert into public.lc126_invites values ('inv2', '00000000-0000-0000-0000-000000000002');`);
for (let i = 0; i < 2; i++) await sql.unsafe(readFileSync(ROOT + "sql/20261225100000_lc170_weekly_mail.sql", "utf8"));
await sql`insert into public.lc150_plans (who, uid, plan, at) values ('a', '00000000-0000-0000-0000-000000000001', ${sql.json(PLAN)}, now()), ('a', '00000000-0000-0000-0000-000000000001', ${sql.json({ lead: "C" })}, now() - interval '9 days')`;
await sql`insert into public.lc150_plans (who, token, plan) values ('b', 'inv2', ${sql.json({ lead: "P" })})`;
const as = async (i, q) => { await sql`select set_config('request.jwt.claims', ${i ? JSON.stringify({ sub: "00000000-0000-0000-0000-00000000000" + i }) : ""}, false)`; const r = (await sql.unsafe("select " + q + " as r"))[0].r; await sql`select set_config('request.jwt.claims', '', false)`; return r; };
let down = false; const fetchMem = async (u) => {
  if (/student_one\/games\/2027\/01/.test(u)) return new Response(JSON.stringify({ games: [cc(2, "win", 1417, 1502), cc(1, "resigned", 1409, 1400)] })); if (/student_one\/games\/2026\/12/.test(u)) return down ? new Response("", { status: 500 }) : new Response(JSON.stringify({ games: [cc(9, "win", 1400, 1390), cc(6, "win", 1408, 1420)] }));
  if (/student_two/.test(u)) return new Response(""); if (/chess\.com/.test(u)) return new Response("{}", { status: 404 }); return new Response("", { status: 404 }); };
const env = { SUPABASE_URL: "https://x.supabase.co", LC170_CRON_KEY: "k".repeat(24) }, SMTP = { SMTP_USER: "coach@example.com", SMTP_PASS: "abcd efgh" }, ctx = (o) => Object.assign({ sql, env: Object.assign({}, env, SMTP), fetch: fetchMem, connect: async () => server(), now: MON, pause: 0 }, o);

/* switching it on */
ok("no mail server yet: the app hears it and nobody can switch it on", (await as(1, "public.lc170_get()")).ready === false && (await as(1, "public.lc170_set(true)")).error === "not_ready");
let r = await M.run(ctx({ env })); ok("nothing set: nothing sent", r.how === "" && r.sent === 0 && (await as(1, "public.lc170_get()")).ready === false, r);
r = await M.run(ctx()); ok("a mail server set: the app may offer it", r.how === "smtp" && (await as(1, "public.lc170_get()")).ready === true, r);
ok("off until somebody asks for it", (await as(1, "public.lc170_get()")).on === false && r.sent === 0);
ok("not for a guest, not for an address nobody confirmed", (await as(0, "public.lc170_set(true)")).error === "sign_in" && (await as(5, "public.lc170_set(true)")).error === "no_email");
for (const i of [1, 2, 3, 4]) await as(i, i === 3 ? "public.lc170_set(true, 'chesscom', 'student_one')" : i === 4 ? "public.lc170_set(true, 'chesscom', 'x y;drop')" : "public.lc170_set(true)"); ok("on", (await as(1, "public.lc170_get()")).on === true && (await sql`select username from public.lc170_mail where email = 'four@example.com'`)[0].username === "");

/* Wednesday: the first one right away */
r = await M.run(ctx({ now: WED - 2 * 864e5 + 1 })); ok("the first mail comes right away: one sent, two without games stay quiet, one address does not exist", r.sent === 1 && r.quiet === 2 && r.failed === 1, r);
const x = INBOX[0], part = (t) => Buffer.from(x.raw.split("Content-Type: " + t)[1].split("\r\n\r\n")[1].split("\r\n--")[0], "base64").toString();
ok("it arrived as a proper mail", x.to === "one@example.com" && /^From: Kyenzo Lanckriet <coach@example\.com>\r\n/.test(x.raw) && /\r\nTo: <one@example\.com>\r\n/.test(x.raw) && /\r\nMIME-Version: 1\.0\r\n/.test(x.raw) && /List-Unsubscribe-Post: List-Unsubscribe=One-Click/.test(x.raw), x.raw.slice(0, 700));
ok("the newest schedule is used", /What costs you most: Move/.test(part("text/plain")) && /One position|This was your move: 5\. Nxf7/.test(part("text/html")), part("text/plain")); ok("no line is too long for a mail server", x.raw.split("\r\n").every((l) => l.length <= 998));
ok("the password went without its spaces, and only to the server", TALK.filter((l) => /^AUTH/.test(l)).length >= 1 && !JSON.stringify(await sql`select * from public.lc170_mail`).includes("abcd"));
ok("an address that does not exist is not tried again", (await sql`select tries from public.lc170_mail where email = 'gone@example.com'`)[0].tries === 99); const n0 = INBOX.length; r = await M.run(ctx({ now: WED })); ok("not twice in a week", r.sent === 0 && INBOX.length === n0, r);
/* the next Monday */
await sql`update public.lc170_mail set last_week = ${new Date(MON - 864e5 * 6)} where last_week is not null`; r = await M.run(ctx({ now: WED })); ok("not on a Wednesday", r.sent === 0, r);
down = true; r = await M.run(ctx()); ok("Chess.com does not answer: later, nothing lost", r.sent === 0 && r.later === 1, r); down = false; await sql`update public.lc170_mail set next_at = null`; r = await M.run(ctx()); ok("Monday morning: there it is", r.sent === 1, r);
mood = "auth"; await sql`update public.lc170_mail set last_week = null, next_at = null, tries = 0`; r = await M.run(ctx()).catch((e) => e.message); ok("a wrong password is said, nobody loses a week", /sign in: 535/.test(String(r)) && (await sql`select count(*)::int as n from public.lc170_mail where last_week is null`)[0].n === 4 && (await sql`select max(tries) as t from public.lc170_mail`)[0].t === 0, r); mood = "full"; await sql`update public.lc170_mail set next_at = null`; r = await M.run(ctx()); ok("the server's limit of the day: the round stops, the rest comes later", r.sent === 0 && r.failed === 1 && (await sql`select count(*)::int as n from public.lc170_mail where last_week is null`)[0].n >= 1 && (await sql`select max(tries) as t from public.lc170_mail`)[0].t === 0, r); mood = "ok";

/* the way out */
const call = (path, o) => M.handle(new Request("https://x.supabase.co/functions/v1/mail" + path, o), ctx()), tk = (await sql`select token from public.lc170_mail where email = 'one@example.com'`)[0].token;
ok("a scanner that opens the link changes nothing", (await call("/off?t=" + tk, { method: "GET" })).status === 405 && (await sql`select 1 from public.lc170_mail where email = 'one@example.com'`).length === 1);
ok("one tap and he is out", (await call("/off?t=" + tk, { method: "POST" })).status === 200 && (await sql`select 1 from public.lc170_mail where email = 'one@example.com'`).length === 0); ok("a made-up token tells nothing", (await call("/off?t=" + "0".repeat(8) + "-0000-0000-0000-" + "0".repeat(12), { method: "POST" })).status === 200 && (await call("/off?t=x", { method: "POST" })).status === 400);
ok("the switch in the app does the same", (await as(2, "public.lc170_set(false)")).on === false && (await as(2, "public.lc170_get()")).on === false);

/* single messages of other features (LC171: "Tom opened your gift"), before the weekly list */
const GIFT = readFileSync(ROOT + "sql/20261225200000_lc171_gifts.sql", "utf8"), cut = (a, b) => GIFT.slice(GIFT.indexOf(a), GIFT.indexOf(b, GIFT.indexOf(a)));
await sql.unsafe(cut("create table if not exists public.lc170_out", "create or replace function public._lc171_txt") + cut("create or replace function public._lc170_out_due", "-- a removed account"));
await sql`insert into public.lc170_out (to_email, subject, body, href, label) values ('giver@example.com', 'Tom opened your gift', ${"Tom <b> opened it.\nIt runs until 25 January."}, '/gift?k=abc', 'See my gift'), ('gone@example.com', 'x', 'y', '#system', 'z')`;
r = await M.run(ctx({ now: WED })); let z = INBOX[INBOX.length - 1], zt = (t) => Buffer.from(z.raw.split("Content-Type: " + t)[1].split("\r\n\r\n")[1].split("\r\n--")[0], "base64").toString();
ok("a single message goes out in the next round, on any day", r.sent === 1 && z.to === "giver@example.com" && /Subject: Tom opened your gift/.test(z.raw) && !/List-Unsubscribe/.test(z.raw), r);
ok("its words, its button, no tags", zt("text/plain").includes("See my gift: https://lanckrietchesstrainerhub.vercel.app/gift?k=abc") && zt("text/html").includes("Tom &lt;b&gt; opened it.<br>It runs"), zt("text/plain"));
const n9 = INBOX.length; r = await M.run(ctx({ now: WED })); ok("once; the address that does not exist is not tried again", r.sent === 0 && INBOX.length === n9 && (await sql`select tries from public.lc170_out where to_email = 'gone@example.com'`)[0].tries === 99, r);
mood = "auth"; await sql`insert into public.lc170_out (to_email, subject, body) values ('late@example.com', 's', 'b')`; await M.run(ctx({ now: WED })).catch(() => {}); mood = "ok"; await sql`update public.lc170_out set next_at = now()`; r = await M.run(ctx({ now: WED })); ok("the mail server refused: it goes out later, not lost", r.sent === 1 && INBOX[INBOX.length - 1].to === "late@example.com", r);

/* the other functions */
const K = { "x-lc170-key": "k".repeat(24), "content-type": "application/json" }; ok("sending needs the key", (await call("/send", { method: "POST", body: "{}" })).status === 401);
r = await call("/send", { method: "POST", headers: K, body: JSON.stringify({ to: "parent@example.com", subject: "Lou’s week ♞\r\nBcc: x@evil.example", text: "Hallo\n.\nPunt", html: "<p>Hallo</p>" }) }); const y = INBOX[INBOX.length - 1];
ok("a mail of another function, accents in the subject, no smuggled lines", r.status === 200 && y.to === "parent@example.com" && /Subject: =\?UTF-8\?B\?/.test(y.raw) && !/\r\nBcc:/i.test(y.raw), y.raw.slice(0, 400)); ok("a wrong address is refused", (await call("/send", { method: "POST", headers: K, body: JSON.stringify({ to: "a@b", subject: "x", text: "y" }) })).status === 400);
ok("a member who deletes his account is out of the list", (await sql`delete from auth.users where id = '00000000-0000-0000-0000-000000000004'`).count === 1 && (await sql`select 1 from public.lc170_mail where email = 'four@example.com'`).length === 0);
ok("nobody reads the list", !(await sql`select has_table_privilege('anon', 'public.lc170_mail', 'select') or has_table_privilege('authenticated', 'public.lc170_mail', 'select') or has_function_privilege('authenticated', 'public._lc170_due(int, timestamptz)', 'execute') or has_function_privilege('anon', 'public.lc170_set(boolean, text, text)', 'execute') as x`)[0].x);
await sql.end(); console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
