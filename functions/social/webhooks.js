/* social / webhooks.js (build 9.87.0, LC121): the parts the Instagram (Meta) and TikTok APIs need around the owner's connection
   (LC114), ready before the apps are reviewed, so switching them on later changes no existing route.

   Routes (all handled before the owner check in social.js; none needs a member or the owner signed in):
     GET  /webhook/instagram    Meta's verification: hub.mode=subscribe + hub.verify_token == IG_WEBHOOK_VERIFY_TOKEN -> hub.challenge
     POST /webhook/instagram    a Meta event (comments, mentions, messages): X-Hub-Signature-256 checked with IG_APP_SECRET, stored
     POST /webhook/tiktok       a TikTok event: TikTok-Signature (t=…,s=…) checked with TIKTOK_CLIENT_SECRET, stored
     POST /deauth/instagram     Meta's "Deauthorize callback URL" (signed_request): the member's member link is removed, stored
     POST /delete/instagram     Meta's "Data deletion request URL" (signed_request): the data is deleted, answers {url, confirmation_code}
     GET  /delete/status?code=  the status page Meta links to (plain JSON)
     POST /member/connect {platform}   a signed-in MEMBER links their own Instagram / TikTok. Off until MEMBER_SOCIAL=on:
                                       answers {ok:false, error:"not_enabled"} so the app can hide the button. With it on: the consent URL
                                       (state = HMAC with the member id, 15 minutes), callback /callback/member/<platform>
     POST /member/status        the member's own links (platform, username, connected_at), never a token
     POST /member/disconnect {platform}
   Events are stored raw in public.social_webhook_events (service role only) and handled later by the cron (nothing acts on them yet).
   Secrets (Supabase > Edge Functions > Secrets, never in the repo): IG_APP_SECRET, IG_WEBHOOK_VERIFY_TOKEN, TIKTOK_CLIENT_SECRET,
   optional MEMBER_SOCIAL=on, optional SOCIAL_STATE_SECRET. See functions/social/.env.example. */
import { ingest as smmIngest } from "./smm.js";

const enc = new TextEncoder();
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" } });
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmacHex(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
async function hmacB64u(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg))));
}
/* constant-time compare of two strings */
export function same(a, b) { a = String(a || ""); b = String(b || ""); if (a.length !== b.length || !a.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* ---------- pure checks (tests/social_webhooks.test.mjs) ---------- */
export async function metaSigOk(secret, raw, header) {
  if (!secret || !header) return false;
  const m = /^sha256=([0-9a-f]{64})$/i.exec(String(header).trim()); if (!m) return false;
  return same(await hmacHex(secret, raw), m[1].toLowerCase());
}
export async function tiktokSigOk(secret, raw, header, now, maxAgeSec) {
  if (!secret || !header) return false;
  const p = {}; String(header).split(",").forEach((kv) => { const i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); });
  if (!p.t || !p.s) return false;
  const age = Math.floor((now || Date.now()) / 1000) - Number(p.t);
  if (!(age >= -300 && age <= (maxAgeSec || 300))) return false;
  return same(await hmacHex(secret, p.t + "." + raw), String(p.s).toLowerCase());
}
/* Meta's signed_request: "<sig>.<payload>", both base64url; sig = HMAC-SHA256(app secret, payload) */
export async function signedRequest(secret, sr) {
  const parts = String(sr || "").split(".");
  if (parts.length !== 2 || !secret) return null;
  if (!same(await hmacB64u(secret, parts[1]), parts[0])) return null;
  try { return JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch (e) { return null; }
}
const stateKey = (env) => String(env.SOCIAL_STATE_SECRET || env.SOCIAL_CRON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "");
export async function memberState(env, platform, uid, now) {
  const body = "m." + platform + "." + uid + "." + Math.floor((now || Date.now()) / 1000);
  return body + "." + (await hmacB64u(stateKey(env), body));
}
export async function checkMemberState(env, platform, state, now) {
  const p = String(state || "").split(".");
  if (p.length !== 5 || p[0] !== "m" || p[1] !== platform || !/^[0-9a-f-]{36}$/.test(p[2])) return null;
  if (!same(await hmacB64u(stateKey(env), p.slice(0, 4).join(".")), p[4])) return null;
  const age = Math.floor((now || Date.now()) / 1000) - Number(p[3]);
  return age >= 0 && age <= 900 ? p[2] : null;
}

/* ---------- storage ---------- */
/* 9.130.0 (LC183): the log of events keeps who and when, never the words of a DM or a comment (those live in the inbox only, where they can be taken back or removed) */
export function lean(o, depth) {
  if (depth > 12 || o === null || typeof o !== "object") return o;
  if (Array.isArray(o)) return o.map((x) => lean(x, (depth || 0) + 1));
  const out = {}; for (const [k, v] of Object.entries(o)) out[k] = (k === "text" || k === "title" || k === "payload") && typeof v === "string" ? "(" + v.length + " characters)" : k === "attachments" ? "(" + (Array.isArray(v) ? v.length : 1) + ")" : lean(v, (depth || 0) + 1);
  return out;
}
async function store(sql, platform, kind, payload, sigOk) {
  try {
    await sql`insert into public.social_webhook_events (platform, kind, payload, sig_ok) values (${platform}, ${String(kind || "").slice(0, 60)}, ${sql.json(payload || {})}, ${!!sigOk})`;
    return true;
  } catch (e) { console.error("social webhook store", e); return false; }
}
async function memberOf(ctx, req) {
  const { env } = ctx, F = ctx.fetch || fetch;
  const tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  try {
    const r = await F(String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + tok, apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "" } });
    const d = await r.json().catch(() => null);
    return r.ok && d && d.id ? String(d.id) : null;
  } catch (e) { return null; }
}
const memberOn = (env) => String(env.MEMBER_SOCIAL || "").toLowerCase() === "on";
const memberRedirect = (env, platform) => String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/callback/member/" + platform;
export function memberAuthUrl(env, platform, state) {
  if (platform === "instagram" && env.IG_APP_ID) return "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({ client_id: env.IG_APP_ID, redirect_uri: memberRedirect(env, platform), response_type: "code", scope: "instagram_business_basic", state }).toString();
  if (platform === "tiktok" && env.TIKTOK_CLIENT_KEY) return "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({ client_key: env.TIKTOK_CLIENT_KEY, scope: "user.info.basic", response_type: "code", redirect_uri: memberRedirect(env, platform), state }).toString();
  return null;
}

/* returns a Response when the path is one of ours, else null (social.js goes on with its own routes) */
export async function route(req, ctx, path, url) {
  const { env, sql } = ctx, F = ctx.fetch || fetch;
  if (req.method === "GET" && path === "/webhook/instagram") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && !!env.IG_WEBHOOK_VERIFY_TOKEN && same(url.searchParams.get("hub.verify_token"), env.IG_WEBHOOK_VERIFY_TOKEN);
    return ok ? new Response(String(url.searchParams.get("hub.challenge") || ""), { status: 200, headers: { "Content-Type": "text/plain" } }) : new Response("forbidden", { status: 403 });
  }
  if (req.method === "POST" && (path === "/webhook/instagram" || path === "/webhook/tiktok")) {
    const raw = await req.text();
    if (raw.length > 256000) return J({ ok: false, error: "too_large" }, 413);
    const platform = path.endsWith("instagram") ? "instagram" : "tiktok";
    const ok = platform === "instagram" ? await metaSigOk(env.IG_APP_SECRET, raw, req.headers.get("x-hub-signature-256")) : await tiktokSigOk(env.TIKTOK_CLIENT_SECRET, raw, req.headers.get("tiktok-signature"));
    if (!ok) return J({ ok: false, error: "signature" }, 401);
    let body = {}; try { body = JSON.parse(raw); } catch (e) { body = { raw: raw.slice(0, 2000) }; }
    const kind = platform === "instagram" ? String((body.entry && body.entry[0] && body.entry[0].changes && body.entry[0].changes[0] && body.entry[0].changes[0].field) || body.object || "event") : String(body.event || "event");
    await store(sql, platform, kind, platform === "instagram" ? lean(body, 0) : body, true);
    /* 9.88.0 (LC122): the Social Media Manager reads comments and DMs at once (its own dedup, guards and test mode); a failure never fails the webhook */
    if (platform === "instagram" && (body.object === "instagram" || body.object === "page")) {   /* 9.97.0: "page" = Messenger of the same Page */ try { await smmIngest(ctx, body); } catch (e) { console.error("smm ingest", e); } }
    return J({ ok: true });
  }
  if (req.method === "POST" && (path === "/deauth/instagram" || path === "/delete/instagram")) {
    const form = new URLSearchParams(await req.text());
    const data = await signedRequest(env.IG_APP_SECRET, form.get("signed_request"));
    if (!data || !data.user_id) return J({ ok: false, error: "signed_request" }, 400);
    const ext = String(data.user_id), code = "del-" + crypto.randomUUID().slice(0, 13);
    try { await sql`delete from public.social_member_links where platform = 'instagram' and external_id = ${ext}`; } catch (e) { console.error("social deauth", e); }
    if (path.startsWith("/delete")) { try { await sql`delete from public.smm_leads where platform = 'instagram' and ext_user_id = ${ext}`; } catch (e) { console.error("smm delete", e); } }
    await store(sql, "instagram", path.startsWith("/deauth") ? "deauthorize" : "data_deletion", { user_id: ext, code: code }, true);
    if (path.startsWith("/deauth")) return J({ ok: true });
    return J({ url: String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/delete/status?code=" + code, confirmation_code: code });
  }
  if (req.method === "GET" && path === "/delete/status") {
    const code = String(url.searchParams.get("code") || "").slice(0, 40);
    let found = false; try { const r = await sql`select 1 from public.social_webhook_events where kind = 'data_deletion' and payload->>'code' = ${code} limit 1`; found = r.length > 0; } catch (e) { found = false; }
    return J({ code: code, status: found ? "deleted" : "unknown", note: found ? "Your Instagram data linked to Lanckriet Chess was deleted." : "No deletion request with this code." });
  }
  if (req.method === "GET" && path.startsWith("/callback/member/")) {
    const platform = path.split("/")[3], back = (q) => Response.redirect(String((globalThis.Deno && Deno.env && Deno.env.get("SITE_URL")) || "https://lanckrietchesstrainerhub.vercel.app").replace(/\/+$/, "") + "/app.html#account?" + q, 302);
    if (!memberOn(env)) return back("social=not_enabled");
    const uid = await checkMemberState(env, platform, url.searchParams.get("state"));
    if (!uid) return back("social=state");
    const code = String(url.searchParams.get("code") || "");
    let ext = "", name = "";
    try {
      if (platform === "instagram") {
        const r = await F("https://api.instagram.com/oauth/access_token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.IG_APP_ID, client_secret: env.IG_APP_SECRET, grant_type: "authorization_code", redirect_uri: memberRedirect(env, platform), code }).toString() });
        const a = await r.json().catch(() => ({})), t = a.access_token || (a.data && a.data[0] && a.data[0].access_token);
        if (!t) return back("social=token");
        const me = await (await F("https://graph.instagram.com/me?" + new URLSearchParams({ fields: "user_id,username", access_token: t }))).json().catch(() => ({}));
        ext = String(me.user_id || me.id || ""); name = String(me.username || "");
      } else if (platform === "tiktok") {
        const r = await F("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: memberRedirect(env, platform) }).toString() });
        const a = await r.json().catch(() => ({}));
        if (!a.access_token) return back("social=token");
        const me = await (await F("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username", { headers: { Authorization: "Bearer " + a.access_token } })).json().catch(() => ({}));
        const u = (me.data && me.data.user) || {}; ext = String(a.open_id || u.open_id || ""); name = String(u.username || u.display_name || "");
      } else return back("social=platform");
      /* only who the member is on that platform is kept: no token is stored for members (nothing uses one yet) */
      await sql`insert into public.social_member_links (user_id, platform, external_id, username, connected_at) values (${uid}::uuid, ${platform}, ${ext}, ${name}, now())
        on conflict (user_id, platform) do update set external_id = excluded.external_id, username = excluded.username, connected_at = now()`;
      return back("social=connected&platform=" + platform);
    } catch (e) { console.error("social member callback", e); return back("social=server"); }
  }
  if (req.method === "POST" && path.startsWith("/member/")) {
    const uid = await memberOf(ctx, req);
    if (!uid) return J({ ok: false, error: "sign_in" }, 401);
    let body = {}; try { body = await req.json(); } catch (e) { body = {}; }
    const p = String(body.platform || "");
    if (path === "/member/status") {
      let rows = []; try { rows = await sql`select platform, username, connected_at from public.social_member_links where user_id = ${uid}::uuid`; } catch (e) { rows = []; }
      return J({ ok: true, enabled: memberOn(env), links: rows });
    }
    if (path === "/member/disconnect") { try { await sql`delete from public.social_member_links where user_id = ${uid}::uuid and platform = ${p}`; } catch (e) {} return J({ ok: true }); }
    if (path === "/member/connect") {
      if (!memberOn(env)) return J({ ok: false, error: "not_enabled" });
      if (p !== "instagram" && p !== "tiktok") return J({ ok: false, error: "platform" });
      const u = memberAuthUrl(env, p, await memberState(env, p, uid));
      return u ? J({ ok: true, url: u }) : J({ ok: false, error: p === "instagram" ? "IG_APP_ID is not set" : "TIKTOK_CLIENT_KEY is not set" });
    }
    return J({ ok: false, error: "route" }, 404);
  }
  return null;
}
