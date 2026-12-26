/* push (LC166): the coach writes first, also when the app is closed (asked by Kyenzo on 24 Dec 2026: "a personal coach experience").
   POST /cron   header x-lc166-key = the vault secret lc166_cron_key (pg_cron, every 5 minutes):
                1. Kyenzo's own and automatic messages that a person has not seen yet (the guest DM and the coach chat, so also the training-day reminder);
                   the owner's devices get the messages of players and members.
                2. finished games: Chess.com and Lichess are asked for the newest finished games of a player (public APIs, once per player); when the
                   session is over (nothing finished in the last 4 minutes) one message says how it went and opens the review of the newest game.
   POST /hello  {device, endpoint}: one message right after somebody switched it on (once per subscription), so he sees that it works.
   Never more than 3 game messages a day per device, never between 00:00 and 08:00 where the person lives (it waits for the morning), never about a
   game of more than 12 hours ago. The text says only what is known: the engine runs on the player's own device, so "I found your mistake" is never
   said here. A push address that no longer exists (404 / 410) is removed.
   No library: Web Push encryption (RFC 8291, aes128gcm) and VAPID (RFC 8292) with WebCrypto. The key pair is made here on the first run and stays in
   public.lc166_keys (no grants). Test: node tests/push.test.mjs (it decrypts what is sent and checks the signature). */
const APP = String((globalThis.Deno && Deno.env && Deno.env.get("SITE_URL")) || "https://lanckrietchesstrainerhub.vercel.app").replace(/\/+$/, ""), enc = new TextEncoder();
const SUB = APP + "/", UA = "LanckrietChessTrainingHub/1.0 (+" + APP + ")";
export const b64u = (b) => { let s = ""; const a = b instanceof Uint8Array ? b : new Uint8Array(b); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const unb64u = (s) => { const t = atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
const cat = (...p) => { const n = p.reduce((a, x) => a + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };

/* ---------- keys and signature ---------- */
export async function newKeys() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64u(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
export async function vapid(endpoint, keys, now) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))), body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor((now || Date.now()) / 1000) + 12 * 3600, sub: SUB })));
  const key = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return "vapid t=" + head + "." + body + "." + b64u(sig) + ", k=" + keys.pub;
}
/* ---------- encryption ---------- */
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
export async function seal(text, p256dh, auth) {
  const ua = unb64u(p256dh), secret = unb64u(auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const mine = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", mine.publicKey));
  const theirs = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: theirs }, mine.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc.encode("WebPush: info\0"), ua, pub), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, body);
}
/* only the browsers' own push services: this function never calls an address a visitor made up */
export const hostOk = (u) => { try { const x = new URL(u); return x.protocol === "https:" && !x.port && /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(x.hostname); } catch (e) { return false; } };
export async function sendPush(ctx, keys, s, msg, ttl) {
  if (!hostOk(s.endpoint)) return { ok: false, gone: true, status: 0 };
  try {
    const r = await (ctx.fetch || fetch)(s.endpoint, { method: "POST", headers: { TTL: String(ttl || 21600), Urgency: "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapid(s.endpoint, keys, ctx.now) },
      body: await seal(JSON.stringify({ title: String(msg.title).slice(0, 80), body: String(msg.body).slice(0, 200), url: msg.url, tag: msg.tag }), s.p256dh, s.auth) });
    try { await r.body?.cancel(); } catch (e) { /* nothing to read */ }
    return { ok: r.status >= 200 && r.status < 300, gone: r.status === 404 || r.status === 410, status: r.status };
  } catch (e) { return { ok: false, gone: false, status: 0, error: String(e && e.message || e).slice(0, 120) }; }
}

/* ---------- what happened in the games (pure) ---------- */
const DRAWN = /^(agreed|repetition|stalemate|insufficient|50move|timevsinsufficient)$/;
export function fromChesscom(list, me) {
  const u = String(me).toLowerCase();
  return (list || []).filter((g) => g && g.rules === "chess" && g.end_time && g.white && g.black).map((g) => {
    const w = String(g.white.username || "").toLowerCase() === u, a = w ? g.white : g.black, b = w ? g.black : g.white, n = String(g.pgn || "").match(/\d+\.(?=\s)/g);
    return { at: g.end_time * 1000, r: a.result === "win" ? "w" : DRAWN.test(a.result) ? "d" : "l", opp: String(b.username || ""), n: n ? parseInt(n[n.length - 1], 10) : 0, how: a.result === "win" ? b.result : a.result };
  }).sort((a, b) => a.at - b.at);
}
export function fromLichess(text, me) {
  const u = String(me).toLowerCase(), out = [];
  for (const line of String(text || "").split("\n")) {
    let g; try { g = JSON.parse(line); } catch (e) { continue; }
    if (!g || g.variant !== "standard" || !g.lastMoveAt || !g.players || /^(started|created|aborted|noStart)$/.test(g.status || "")) continue;
    const nm = (p) => String((p && p.user && p.user.name) || ""), w = nm(g.players.white).toLowerCase() === u;
    out.push({ at: +g.lastMoveAt, r: !g.winner ? "d" : (g.winner === "white") === w ? "w" : "l", opp: nm(w ? g.players.black : g.players.white), n: g.moves ? Math.ceil(String(g.moves).split(" ").length / 2) : 0, how: g.status || "" });
  }
  return out.sort((a, b) => a.at - b.at);
}
/* the new games since the last one we know of; null = nothing to say, wait = the player is probably still playing */
export function session(games, since, now) {
  const x = games.filter((g) => g.at > since && g.at > now - 12 * 36e5); if (!x.length) return null;
  const last = x[x.length - 1], c = (k) => x.filter((g) => g.r === k).length;
  return { wait: last.at > now - 4 * 6e4, n: x.length, w: c("w"), l: c("l"), d: c("d"), last };
}
export function gameText(s) {
  const g = s.last, vs = (g.opp ? "vs " + g.opp : "Your last game") + (g.n ? ", " + g.n + " moves" : "");
  if (s.n > 1) return { title: "You played " + s.n + " games: " + [s.w ? s.w + " won" : "", s.d ? s.d + " drawn" : "", s.l ? s.l + " lost" : ""].filter(Boolean).join(", "), body: (s.l ? "" : "No losses. ") + "Tap and the review of your last game starts by itself." };
  if (g.r === "w") return { title: "Nice win. Did your Working Point hold?", body: vs + ". Tap and I check it with you." };
  if (g.r === "d") return { title: "A draw. Was there a win in it?", body: vs + ". Tap and I look with you." };
  return { title: "Tough loss. Let’s find the move that turned it.", body: vs + (g.how === "timeout" || g.how === "outoftime" ? ", lost on time" : "") + ". Tap and the review starts by itself." };
}
/* the hour where the person lives */
export function hourIn(tz, now) { try { return +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: tz || "Europe/Brussels" }).format(new Date(now)); } catch (e) { return new Date(now).getUTCHours(); } }
export const quiet = (tz, now) => hourIn(tz, now) < 8;

/* ---------- the two jobs ---------- */
export async function loadKeys(sql) {
  let r = await sql`select pub, jwk from public.lc166_keys where id = 1`;
  if (!r.length) { const k = await newKeys(); await sql`insert into public.lc166_keys (id, pub, jwk) values (1, ${k.pub}, ${sql.json(k.jwk)}) on conflict (id) do nothing`; r = await sql`select pub, jwk from public.lc166_keys where id = 1`; }
  return { pub: r[0].pub, jwk: typeof r[0].jwk === "string" ? JSON.parse(r[0].jwk) : r[0].jwk };
}
async function settle(sql, id, kind, r) {
  if (r.gone) await sql`delete from public.lc166_subs where id = ${id}`;
  else if (r.ok) await sql`update public.lc166_subs set last_ok = now(), fails = 0 where id = ${id}`;
  else { await sql`update public.lc166_subs set fails = fails + 1 where id = ${id}`; await sql`delete from public.lc166_subs where id = ${id} and fails >= 12`; }
  await sql`insert into public.lc166_log (sub, kind, status) values (${id}, ${kind}, ${r.status})`;
}
export async function messages(ctx, keys, out) {
  const { sql } = ctx, now = ctx.now || Date.now();
  /* 9.134.0 (LC187): the same list plus what is Kyenzo's turn (a lesson finished, the end of the road, today's drafts); before that SQL the old list */
  let list; try { list = await sql`select * from public._lc187_msgs(60)`; } catch (e) { list = await sql`select * from public._lc166_msgs(60)`; }
  for (const m of list) {
    if (!m.owner && quiet(m.tz, now)) continue;
    const text = String(m.body || "").replace(/\s+/g, " ").trim();
    const r = await sendPush(ctx, keys, m, { title: m.title || (m.owner ? (m.who || "A player") + " wrote to you" : "Message from Kyenzo"), body: text.length > 150 ? text.slice(0, 147) + "…" : text, url: m.url || "/app.html?src=push#" + (m.owner ? (m.member ? "coach-chat" : "dm-funnel") : m.member ? "coach-chat" : "dm"), tag: "lc166-msg" }, 86400);
    await sql`update public.lc166_subs set last_msg_at = ${new Date(+new Date(m.at) + 1)} where id = ${m.id}`;   // the database counts in microseconds, a Date in milliseconds
    await settle(sql, m.id, "msg", r); out[r.ok ? "msgs" : r.gone ? "gone" : "failed"]++;
  }
}
async function newest(ctx, site, name, now) {
  const f = ctx.fetch || fetch, H = { "User-Agent": UA };
  if (site === "lichess") {
    const r = await f("https://lichess.org/api/games/user/" + encodeURIComponent(name) + "?max=12&moves=true&finished=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&since=" + (now - 12 * 36e5), { headers: Object.assign({ Accept: "application/x-ndjson" }, H) });
    return r.ok ? fromLichess(await r.text(), name) : null;
  }
  const d = new Date(now), months = [d]; if (d.getUTCDate() === 1 && d.getUTCHours() < 13) months.unshift(new Date(now - 13 * 36e5));
  let all = [];
  for (const m of months) {
    const r = await f("https://api.chess.com/pub/player/" + encodeURIComponent(String(name).toLowerCase()) + "/games/" + m.getUTCFullYear() + "/" + String(m.getUTCMonth() + 1).padStart(2, "0"), { headers: H });
    if (r.status === 404) continue; if (!r.ok) return null;
    all = all.concat(fromChesscom(((await r.json()) || {}).games, name));
  }
  return all;
}
export async function games(ctx, keys, out) {
  const { sql } = ctx, now = ctx.now || Date.now(), seen = {};
  for (const s of await sql`select * from public._lc166_due(80)`) {
    const k = s.site + ":" + String(s.username).toLowerCase(); let g = seen[k];
    if (g === undefined) { try { g = await newest(ctx, s.site, s.username, now); } catch (e) { g = null; } seen[k] = g; out.checked++; }
    const last = +new Date(s.last_game_at), x = g && session(g, last, now);
    /* somebody who did not play for days is asked less often */
    const idle = now - Math.max(last, +new Date(s.created_at)), wait = x ? 4 : idle > 14 * 864e5 ? 180 : idle > 3 * 864e5 ? 30 : 4;
    await sql`update public.lc166_subs set next_at = ${new Date(now + wait * 6e4)} where id = ${s.id}`;
    if (!x || x.wait || quiet(s.tz, now)) continue;
    await sql`update public.lc166_subs set last_game_at = ${new Date(x.last.at)} where id = ${s.id}`;
    if ((await sql`select count(*)::int as n from public.lc166_log where sub = ${s.id} and kind = 'game' and at > now() - interval '20 hours'`)[0].n >= 3) continue;
    const t = gameText(x), r = await sendPush(ctx, keys, s, { title: t.title, body: t.body, url: "/app.html?src=push#trim", tag: "lc166-game" }, 21600);
    await settle(sql, s.id, "game", r); out[r.ok ? "games" : r.gone ? "gone" : "failed"]++;
  }
}
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: Object.assign({ "Content-Type": "application/json" }, H) });
async function keyOk(sql, env, given) {
  const g = String(given || ""); if (g.length < 16) return false; if (env.LC166_CRON_KEY && g === env.LC166_CRON_KEY) return true;
  try { const r = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'lc166_cron_key' limit 1`; return !!r.length && r[0].s === g; } catch (e) { return false; }
}
export async function handle(req, ctx) {
  const { sql, env } = ctx, path = new URL(req.url).pathname.replace(/^.*\/push(?=\/|$)/, "") || "/";
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  if (path === "/cron") {
    if (!(await keyOk(sql, env, req.headers.get("x-lc166-key")))) return J({ ok: false, error: "key" }, 401);
    const out = { checked: 0, games: 0, msgs: 0, gone: 0, failed: 0 }, keys = await loadKeys(sql);
    try { await messages(ctx, keys, out); } catch (e) { console.error("push messages", e); out.error = "messages"; }
    try { await games(ctx, keys, out); } catch (e) { console.error("push games", e); out.error = "games"; }
    return J(Object.assign({ ok: !out.error }, out));
  }
  if (path === "/hello") {
    const raw = await req.text(); if (raw.length > 4000) return J({ ok: false, error: "too_big" }, 413);
    let b = {}; try { b = JSON.parse(raw); } catch (e) { return J({ ok: false, error: "bad_input" }, 400); }
    const r = await sql`update public.lc166_subs set hello_at = now() where device = ${String(b.device || "").slice(0, 64)} and endpoint = ${String(b.endpoint || "").slice(0, 1000)} and hello_at is null returning *`;
    if (!r.length) return J({ ok: true, sent: false });
    const s = r[0], t = s.owner ? { title: "Messages are on", body: "You hear it here when a player writes to you." } : { title: "Messages are on", body: s.username && s.games ? "After your next game I write to you here, win or lose." : "I write to you here on your training days and when I answer you." };
    const x = await sendPush(ctx, await loadKeys(sql), s, Object.assign(t, { url: "/app.html?src=push#home", tag: "lc166-hello" }), 600);
    await settle(sql, s.id, "hello", x); return J({ ok: x.ok, sent: x.ok, status: x.status });
  }
  return J({ ok: false, error: "not_found" }, 404);
}
