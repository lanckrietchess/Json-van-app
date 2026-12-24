/* LC166: the push function (functions/push/push.js). 1. what is sent can be opened by the browser that asked for it, and by nobody else (RFC 8291), the
   signature is right (RFC 8292). 2. the games: won, lost, drawn, on time, several in one session, still playing, old ones. 3. the whole run on the real SQL
   (database lc166, built by tests/lc166_sql.test.py) with stand-ins for Chess.com, Lichess and the push services.
   node tests/push.test.mjs (needs `npm install` in tests/ and a local PostgreSQL; LC_PG_PASSWORD, default "pg") */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import * as P from "../functions/push/push.js";
const require = createRequire(import.meta.url), postgres = require("postgres"), ROOT = new URL("..", import.meta.url).pathname;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };
const enc = new TextEncoder(), dec = new TextDecoder();

/* a browser: its own key pair, and how it opens a message */
async function browser() {
  const k = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  const hk = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));
  return { p256dh: P.b64u(pub), auth: P.b64u(auth), async open(b) {
    const salt = b.slice(0, 16), rs = new DataView(b.buffer, b.byteOffset + 16, 4).getUint32(0), n = b[20], as = b.slice(21, 21 + n), body = b.slice(21 + n);
    if (rs !== 4096 || n !== 65) throw new Error("header");
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", as, { name: "ECDH", namedCurve: "P-256" }, false, []) }, k.privateKey, 256));
    const info = new Uint8Array([...enc.encode("WebPush: info\0"), ...pub, ...as]), ikm = await hk(auth, shared, info, 32);
    const key = await crypto.subtle.importKey("raw", await hk(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
    const out = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: await hk(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12) }, key, body));
    if (out[out.length - 1] !== 2) throw new Error("padding"); return JSON.parse(dec.decode(out.slice(0, -1)));
  } };
}
const A = await browser(), B = await browser(), sealed = await P.seal(JSON.stringify({ title: "Tough loss. Let’s find it", body: "é ♞" }), A.p256dh, A.auth);
ok("the browser opens its own message, accents and all", (await A.open(sealed)).body === "é ♞");
let other = "opened"; try { await B.open(sealed); } catch (e) { other = "no"; } ok("another browser cannot", other === "no");
ok("every message has its own key", P.b64u(sealed.slice(0, 86)) !== P.b64u((await P.seal("{}", A.p256dh, A.auth)).slice(0, 86)));
const K = await P.newKeys(), EP = "https://fcm.googleapis.com/fcm/send/abc", h = await P.vapid(EP, K, 1.8e12), [, t, k] = h.match(/^vapid t=([^,]+), k=(.+)$/), [a1, a2, a3] = t.split(".");
const claims = JSON.parse(dec.decode(P.unb64u(a2)));
ok("signature: the right audience, 12 hours, who we are, our key", claims.aud === "https://fcm.googleapis.com" && claims.exp === 1.8e9 + 43200 && /^https:/.test(claims.sub) && k === K.pub && P.unb64u(K.pub).length === 65, claims);
const vk = await crypto.subtle.importKey("raw", P.unb64u(k), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
ok("signature: it verifies", await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, vk, P.unb64u(a3), enc.encode(a1 + "." + a2)));
ok("only push services of browsers", ["https://web.push.apple.com/Q1", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://db5p.notify.windows.com/w/?t=1", EP].every(P.hostOk) && ["https://evil.com/x", "http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.com/x", "https://fcm.googleapis.com:444/x", "https://169.254.169.254/", "nonsense"].every((u) => !P.hostOk(u)));

/* games */
const NOW = Date.UTC(2027, 0, 12, 15, 0), min = (n) => NOW - n * 6e4;
const cc = (m, res, opp, o) => Object.assign({ rules: "chess", time_class: "rapid", end_time: Math.floor(min(m) / 1000), pgn: "[Event \"x\"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Nf3 {[%clk 0:09:50]} 23. Qh5 {[%clk 0:01:00]} 0-1",
  white: { username: "Student_One", result: res }, black: { username: opp || "Bo", result: res === "win" ? "resigned" : res === "agreed" ? "agreed" : "win" } }, o || {});
const S = (list) => P.session(P.fromChesscom(list, "student_one"), min(600), NOW);
let s = S([cc(10, "checkmated")]); ok("one loss", s.n === 1 && s.l === 1 && !s.wait && s.last.n === 23 && s.last.opp === "Bo", s); let g = P.gameText(s);
ok("the words after a loss: no claim about a move nobody looked at yet", g.title === "Tough loss. Let’s find the move that turned it." && g.body === "vs Bo, 23 moves. Tap and the review starts by itself.", g);
ok("lost on time is said", /lost on time/.test(P.gameText(S([cc(9, "timeout")])).body)); ok("a win", P.gameText(S([cc(9, "win")])).title === "Nice win. Did your Working Point hold?"); ok("a draw", /^A draw/.test(P.gameText(S([cc(9, "agreed")])).title));
s = S([cc(50, "win"), cc(40, "checkmated"), cc(30, "resigned"), cc(20, "agreed")]); ok("a session is one message", P.gameText(s).title === "You played 4 games: 1 won, 1 drawn, 2 lost" && /review of your last game starts/.test(P.gameText(s).body), P.gameText(s));
ok("still playing: wait", S([cc(30, "win"), cc(2, "win")]).wait === true); ok("nothing new, too old, no chess variants", S([]) === null && P.session(P.fromChesscom([cc(13 * 60, "win")], "student_one"), 0, NOW) === null && S([cc(9, "win", "x", { rules: "chess960" })]) === null);
const li = (m, winner, st) => JSON.stringify({ id: "a", variant: "standard", status: st || "mate", lastMoveAt: min(m), winner, moves: "e4 e5 Nf3 Nc6 Bb5", players: { white: { user: { name: "Other" } }, black: { user: { name: "Student_One" } } } });
s = P.session(P.fromLichess([li(20, "white"), li(15, "black"), li(12, undefined, "draw"), li(11, "white", "aborted"), "", "{bad"].join("\n"), "student_one"), min(600), NOW); ok("Lichess: colours, a draw, no aborted games", s.n === 3 && s.l === 1 && s.w === 1 && s.d === 1 && s.last.n === 3, s);
ok("quiet hours where the person lives", P.quiet("Europe/Brussels", Date.UTC(2027, 0, 12, 2, 0)) && !P.quiet("America/New_York", Date.UTC(2027, 0, 12, 2, 0)) && P.hourIn("nonsense/zone", Date.UTC(2027, 0, 12, 2, 0)) === 2);

/* the whole run */
execFileSync("python3", [ROOT + "tests/lc166_sql.test.py"], { stdio: "ignore" });
const sql = postgres({ host: "127.0.0.1", database: "lc166", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
await sql`truncate public.lc166_subs, public.lc166_log, public.lc166_keys`; await sql`delete from public.lc129_guest`; await sql`delete from public.lc72_msgs`;
const now = Date.now(), zone = (h) => { let d = new Date(now).getUTCHours() - h; if (d > 12) d -= 24; return "Etc/GMT" + (d >= 0 ? "+" : "-") + Math.abs(d); }, noon = zone(13), night = zone(3);   // a place where it is 13:00 / 03:00 now (the zones go from +12 to -14)
const D = {}; for (const n of ["one", "two", "gone", "night", "li", "guest", "own"]) D[n] = await browser();
const add = async (n, o) => (await sql`insert into public.lc166_subs ${sql(Object.assign({ endpoint: "https://fcm.googleapis.com/fcm/send/" + n + "-0000000000", p256dh: D[n].p256dh, auth: D[n].auth, device: "d-" + n + "0000000000", site: "", username: "", tz: noon, last_game_at: new Date(now - 6 * 36e5), last_msg_at: new Date(now - 36e5), next_at: new Date(now - 1000) }, o))} returning id`)[0].id;
const id1 = await add("one", { site: "chesscom", username: "Student_One" }), id2 = await add("two", { site: "chesscom", username: "student_one", messages: false }); await add("gone", { site: "chesscom", username: "goneplayer" });
const idN = await add("night", { site: "chesscom", username: "nightowl", tz: night }); await add("li", { site: "lichess", username: "Student_One" }); await add("guest", { token: "tokPUSH01" }); await add("own", { owner: true });
await sql`insert into public.lc129_guest (token, from_owner, kind, body, created_at) values ('tokPUSH01', true, 'owner', ${"I looked at your game.\n" + "Nice idea on move 12. ".repeat(12)}, now() - interval '9 minutes'), ('tokPUSH01', false, 'chat', 'Thanks!', now() - interval '6 minutes')`;
let asked = [], sent = [];
const at = (m) => Math.floor((now - m * 6e4) / 1000), game = (m, r) => Object.assign(cc(0, r), { end_time: at(m) });
const F = { student_one: [game(60 * 9, "win"), game(30, "checkmated"), game(12, "resigned")], goneplayer: [game(20, "win")], nightowl: [game(20, "win")] };
const fetchF = async (u, o) => { u = String(u);
  if (/api\.chess\.com/.test(u)) { asked.push(u); const n = u.match(/player\/([^/]+)/)[1]; return new Response(JSON.stringify({ games: F[n] || [] })); }
  if (/lichess\.org/.test(u)) { asked.push(u); return new Response(JSON.stringify({ variant: "standard", status: "resign", lastMoveAt: now - 15 * 6e4, winner: "white", moves: "e4 e5 Nf3", players: { white: { user: { name: "Student_One" } }, black: { user: { name: "Zed" } } } })); }
  const n = u.match(/send\/(\w+)-/)[1]; sent.push({ n, m: await D[n].open(new Uint8Array(o.body)), h: o.headers }); return new Response(null, { status: n === "gone" ? 410 : 201 }); };
const run = async (when) => { asked = []; sent = []; const r = await P.handle(new Request("https://x/functions/v1/push/cron", { method: "POST", headers: { "x-lc166-key": "k".repeat(32) }, body: "{}" }), { sql, env: { LC166_CRON_KEY: "k".repeat(32) }, fetch: fetchF, now: when }); return r.json(); };
ok("the wrong key is refused", (await P.handle(new Request("https://x/functions/v1/push/cron", { method: "POST", headers: { "x-lc166-key": "wrong-wrong-wrong-wrong" } }), { sql, env: { LC166_CRON_KEY: "k".repeat(32) }, fetch: fetchF })).status === 401);
let r = await run(now); const of = (n) => sent.filter((x) => x.n === n).map((x) => x.m);
ok("run: every player asked once, also with two devices", asked.length === 4 && r.ok && r.checked === 4, [asked, r]);
ok("run: both devices of one player hear about the session", of("one").length === 1 && of("two").length === 1 && of("one")[0].title === "You played 2 games: 2 lost" && of("one")[0].url === "/app.html?src=push#trim", sent.map((x) => [x.n, x.m.title]));
ok("run: Lichess", of("li")[0] && of("li")[0].title === "Nice win. Did your Working Point hold?" && /vs Zed, 2 moves/.test(of("li")[0].body), of("li"));
ok("run: a message of Kyenzo, cut to one line, opens the DM", of("guest").length === 1 && of("guest")[0].title === "Message from Kyenzo" && of("guest")[0].body.length <= 150 && !/\n/.test(of("guest")[0].body) && /#dm$/.test(of("guest")[0].url), of("guest"));
ok("run: Kyenzo hears what a player writes", of("own").length === 1 && of("own")[0].title === "Anna B wrote to you" && of("own")[0].body === "Thanks!" && /#dm-funnel$/.test(of("own")[0].url), of("own"));
ok("run: at night nothing, it waits for the morning", of("night").length === 0 && +new Date((await sql`select last_game_at from public.lc166_subs where id = ${idN}`)[0].last_game_at) < now - 5 * 36e5);
ok("run: an address that no longer exists is removed", (await sql`select 1 from public.lc166_subs where username = 'goneplayer'`).length === 0 && r.gone === 1, r);
ok("headers of a push", sent[0].h["Content-Encoding"] === "aes128gcm" && /^vapid t=/.test(sent[0].h.Authorization) && +sent[0].h.TTL > 0);
await sql`update public.lc166_subs set next_at = now() - interval '1 minute'`; r = await run(now); ok("the same games and messages are never announced twice", sent.length === 0, sent.map((x) => [x.n, x.m.title]));
for (let i = 0; i < 4; i++) { F.student_one.push(Object.assign(game(0, "win"), { end_time: Math.floor((now + (i * 10 + 1) * 6e4) / 1000) })); await sql`update public.lc166_subs set next_at = now() - interval '1 minute'`; r = await run(now + (i * 10 + 8) * 6e4); if (i < 2) ok("game " + (i + 2) + " of the day is announced", of("one").length === 1, sent.length); else ok("not more than 3 a day (" + (i + 2) + ")", of("one").length === 0, of("one")); }
ok("the key pair is made once and stays on the server", (await sql`select count(*)::int as n from public.lc166_keys`)[0].n === 1 && (await sql`select public.lc166_pub() as p`)[0].p.ok === true && !/"d"/.test(JSON.stringify((await sql`select public.lc166_pub() as p`)[0].p)));
/* right after switching it on */
const hello = async (d, e) => { sent = []; return (await P.handle(new Request("https://x/functions/v1/push/hello", { method: "POST", body: JSON.stringify({ device: d, endpoint: e }) }), { sql, env: {}, fetch: fetchF })).json(); };
const E1 = "https://fcm.googleapis.com/fcm/send/one-0000000000"; ok("hello: somebody else's address does nothing", (await hello("d-stranger00000", E1)).sent === false && sent.length === 0);
ok("hello: once, it works", (await hello("d-one0000000000", E1)).sent === true && /After your next game/.test(sent[0].m.body)); ok("hello: never a second time", (await hello("d-one0000000000", E1)).sent === false && sent.length === 0);
ok("a player with several devices keeps his switches apart", id1 !== id2);
await sql.end(); console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
