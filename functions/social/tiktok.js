/* social / tiktok.js (9.91.0, LC122d; 9.95.0 the "client_key" fix): a TikTok account per Social Media Manager workspace, through TikTok Login Kit.
   What TikTok allows an app like this (6 Dec 2026): the profile and its numbers (user.info.basic / profile / stats) and the
   videos with their views, likes, comments and shares (video.list). Direct messages are NOT open to it: TikTok's Business
   Messaging API is for approved messaging partners and is blocked for business accounts registered in the EEA, Switzerland
   and the UK. So TikTok DMs come in through "Import DM export" (TikTok's "Download your data") and are answered with
   Copy & open in TikTok; the inbox shows them next to the Instagram ones.
   Secrets (the same TikTok app as My Instagram & TikTok): TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET; optional TIKTOK_SMM_SCOPES.
   Redirect URIs to register in the TikTok developer portal (Login Kit > Web):
     <SUPABASE_URL>/functions/v1/social/smm/callback/tiktok   (Social Media Manager)
     <SUPABASE_URL>/functions/v1/social/callback/tiktok       (owner menu > My Instagram & TikTok)
   Tokens: smm_tokens (access 24 h, refresh_token 365 days), refreshed by cron; never sent to a browser.

   9.95.0: TikTok's own login page said "client_key" and never came back to our callback. That page shows when TikTok does not
   accept the key FOR THAT LOGIN: a key with a space, newline or quotes around it (pasted into the secret), the Sandbox key
   with a TikTok account that is not one of the sandbox's target users, or the Production key of an app that is not approved
   (or has no Login Kit / no Web platform). So: the key and secret are cleaned (ttKey / ttSecret), Connect first asks TikTok
   for a client token with the same key + secret (ttCheck, grant client_credentials: proves the pair is right without a user),
   tells which mode the key is (a Sandbox key starts with "sb"), and every TikTok error has a fix in plain words (ttExplain). */
export const TT_SMM_SCOPES = "user.info.basic,user.info.profile,user.info.stats,video.list,video.upload";   /* 9.93.0: video.upload for "Upload as draft" */
export const TT_BASIC_SCOPES = "user.info.basic,video.list";
/* the owner's own TikTok (My Instagram & TikTok, social.js): one list for both places (9.96.0: was a second copy in social.js) */
export const TT_OWNER_SCOPES = "user.info.basic,video.list,video.upload";
const TT = "https://open.tiktokapis.com/v2";
const USER_FIELDS = "open_id,union_id,avatar_url,display_name,username,follower_count,following_count,likes_count,video_count";
const clean = (v) => String(v == null ? "" : v).replace(/[​-‍﻿]/g, "").trim().replace(/^["'`]+|["'`]+$/g, "").trim();

export const ttKey = (env) => clean(env && env.TIKTOK_CLIENT_KEY);
export const ttSecret = (env) => clean(env && env.TIKTOK_CLIENT_SECRET);
export const ttMode = (env) => { const k = ttKey(env); return !k ? "missing" : /^sb/i.test(k) ? "sandbox" : "production"; };
export const ttRedirect = (env, owner) => String((env && env.SUPABASE_URL) || "").replace(/\/+$/, "") + (owner ? "/functions/v1/social/callback/tiktok" : "/functions/v1/social/smm/callback/tiktok");
export const ttReady = (env) => !!(ttKey(env) && ttSecret(env));
/* the scopes asked: TIKTOK_SMM_SCOPES (or the default), deduplicated; basic = only what Login Kit gives every app */
export function ttScopes(env, basic) {
  const raw = basic ? TT_BASIC_SCOPES : clean(env && env.TIKTOK_SMM_SCOPES) || TT_SMM_SCOPES, seen = new Set(), out = [];
  for (const s of raw.split(/[\s,]+/)) { const x = s.trim(); if (x && /^[a-z0-9_.]+$/i.test(x) && !seen.has(x)) { seen.add(x); out.push(x); } }
  if (!seen.has("user.info.basic")) out.unshift("user.info.basic");
  return out.join(",");
}
export function ttAuthUrl(env, state, o) {
  o = o || {};
  return "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({ client_key: ttKey(env), scope: o.scope || ttScopes(env, !!o.basic),
    response_type: "code", redirect_uri: o.redirect || ttRedirect(env, !!o.owner), state: String(state || "") }).toString();
}
async function call(F, url, opt) {
  try { const r = await F(url, opt); let d = null; try { d = await r.json(); } catch (e) { d = null; }
    const err = d && d.error && typeof d.error === "object" && d.error.code && d.error.code !== "ok" ? d.error
      : d && typeof d.error === "string" && d.error ? { code: d.error, message: d.error_description || d.error } : null;
    return { ok: r.ok && !err, status: r.status, data: d || {}, err };
  } catch (e) { return { ok: false, status: 0, data: {}, err: { code: "network", message: String((e && e.message) || e) } }; }
}
const why = (r, what) => what + ": " + ttExplain(String((r.err && r.err.code) || (r.data && r.data.error) || ""), String((r.err && r.err.message) || (r.data && r.data.error_description) || ("HTTP " + r.status)));
const form = (o) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Cache-Control": "no-cache" }, body: new URLSearchParams(o).toString() });
const iso = (secs, def) => new Date(Date.now() + Number(secs || def) * 1000).toISOString();

/* TikTok's error codes -> what to do (the code itself stays in the text, so a search still finds it) */
export function ttExplain(code, desc) {
  const c = String(code || "").toLowerCase(), d = String(desc || "").slice(0, 200), say = (fix) => (d && d.toLowerCase() !== c ? d + " · " : "") + fix + (c ? " (TikTok: " + c + ")" : "");
  if (/client_key|invalid_client|unauthorized_client/.test(c) || /client_key|client key/i.test(d))
    return say("TikTok does not accept this client key for this login. 1) Copy the Client key and Client secret again from developers.tiktok.com > your app > Credentials into the Supabase secrets TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET (same environment: Sandbox and Production have different keys). 2) Sandbox: add the TikTok account you log in with under Sandbox > Target users. 3) Production: the app must be approved, with Login Kit added and Web as a platform.");
  if (/redirect/.test(c) || /redirect_uri/i.test(d)) return say("The redirect address is not registered: add it exactly under Login Kit > Web > Redirect URI (see Setup check).");
  if (/scope/.test(c) || /scope/i.test(d)) return say("A permission is not added to the TikTok app yet: add the scopes (user.info.profile, user.info.stats, video.list; video.upload needs the Content Posting API) or press \"Connect with basic permissions\".");
  if (/access_denied|cancel/.test(c)) return say("The TikTok login was cancelled: press Connect again and allow the permissions.");
  if (/invalid_grant|expired/.test(c) || /expired/i.test(d)) return say("The TikTok login code ran out or was already used: press Connect again.");
  if (/access_token_invalid|invalid_token/.test(c)) return say("The TikTok token is no longer valid: press Reconnect.");
  if (/rate_limit/.test(c)) return say("TikTok's rate limit: try again in a few minutes.");
  if (c === "network") return say("TikTok could not be reached from the server: try again.");
  return d || c || "TikTok refused without a reason";
}

/* 9.95.0: is the key + secret pair right? A client token needs no user, so this works before anyone logs in. */
export async function ttCheck(env, F) {
  const raw = String((env && env.TIKTOK_CLIENT_KEY) || ""), key = ttKey(env), sec = ttSecret(env);
  const out = { ready: !!(key && sec), mode: ttMode(env), key_hint: key ? key.slice(0, 4) + "… (" + key.length + " characters)" : "", key_cleaned: !!raw && raw !== key,
    secret_set: !!sec, scopes: ttScopes(env, false), redirects: [ttRedirect(env, false), ttRedirect(env, true)], credentials_ok: null, error: null, fix: [] };
  if (!key) { out.error = "TIKTOK_CLIENT_KEY is not set in the Supabase secrets."; return out; }
  if (!sec) { out.error = "TIKTOK_CLIENT_SECRET is not set in the Supabase secrets."; return out; }
  if (out.key_cleaned) out.fix.push("The client key in the secret has spaces, a newline or quotes around it: the app cleans it, but set the secret again without them.");
  if (!/^[A-Za-z0-9]{8,64}$/.test(key)) out.fix.push("The client key has characters a TikTok key never has: copy it again from Credentials.");
  const r = await call(F, TT + "/oauth/token/", form({ client_key: key, client_secret: sec, grant_type: "client_credentials" }));
  out.credentials_ok = !!(r.ok && r.data && r.data.access_token);
  /* only a real TikTok answer (invalid_client, …) blocks Connect; no answer / a server error = unknown, the login may still work */
  if (!out.credentials_ok) { out.error = why(r, "Key check"); if (!(r.err && r.err.code && r.err.code !== "network")) out.credentials_ok = null; }
  out.fix.push(out.mode === "sandbox" ? "Sandbox key: log in with a TikTok account that is listed under Sandbox > Target users, and add the scopes to the sandbox too."
    : "Production key: the app must be approved by TikTok with Login Kit (Web) and these scopes; until then use the Sandbox key + secret.");
  out.fix.push("Register both redirect addresses under Login Kit > Web > Redirect URI, exactly as shown.");
  return out;
}

/* the callback: code -> tokens -> the profile; returns what to store (never logs a token) */
export async function ttExchange(env, F, code, owner) {
  const t = await call(F, TT + "/oauth/token/", form({ client_key: ttKey(env), client_secret: ttSecret(env), code: String(code || ""), grant_type: "authorization_code", redirect_uri: ttRedirect(env, !!owner) }));
  if (!t.ok || !t.data.access_token) return { ok: false, error: why(t, "TikTok token") };
  const u = await call(F, TT + "/user/info/?fields=" + USER_FIELDS, { headers: { Authorization: "Bearer " + t.data.access_token } });
  let user = (u.data && u.data.data && u.data.data.user) || {};
  /* without user.info.profile / stats TikTok refuses the extra fields: ask the basic ones */
  if (!u.ok) { const b = await call(F, TT + "/user/info/?fields=open_id,union_id,avatar_url,display_name", { headers: { Authorization: "Bearer " + t.data.access_token } }); if (b.ok) user = (b.data && b.data.data && b.data.data.user) || {}; }
  return { ok: true, token: t.data.access_token, expires: iso(t.data.expires_in, 86400), refresh: t.data.refresh_token || null, refreshExpires: iso(t.data.refresh_expires_in, 31536000),
    openId: String(t.data.open_id || user.open_id || ""), username: String(user.username || user.display_name || ""), scopes: String(t.data.scope || ""), stats: user, userError: u.ok ? null : why(u, "TikTok profile") };
}
export async function ttRefresh(env, F, refresh) {
  const r = await call(F, TT + "/oauth/token/", form({ client_key: ttKey(env), client_secret: ttSecret(env), grant_type: "refresh_token", refresh_token: String(refresh || "") }));
  return r.ok && r.data.access_token ? { ok: true, token: r.data.access_token, expires: iso(r.data.expires_in, 86400), refresh: r.data.refresh_token || refresh, refreshExpires: iso(r.data.refresh_expires_in, 31536000) } : { ok: false, error: why(r, "TikTok refresh") };
}
/* profile numbers + the latest videos (views, likes, comments, shares); expired = the token must be refreshed first */
export async function ttSync(F, token) {
  let u = await call(F, TT + "/user/info/?fields=" + USER_FIELDS, { headers: { Authorization: "Bearer " + token } });
  if (!u.ok && !(u.err && /access_token_invalid|invalid_token/.test(u.err.code)) && u.status !== 401) {
    const b = await call(F, TT + "/user/info/?fields=open_id,union_id,avatar_url,display_name", { headers: { Authorization: "Bearer " + token } }); if (b.ok) u = b;
  }
  const expired = !u.ok && (u.status === 401 || !!(u.err && /access_token_invalid|invalid_token/.test(u.err.code)));
  const v = expired ? { ok: false, data: {} } : await call(F, TT + "/video/list/?fields=id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ max_count: 20 }) });
  const videos = ((v.data && v.data.data && v.data.data.videos) || []).map((x) => ({ id: String(x.id), caption: String(x.title || x.video_description || "").slice(0, 2000), permalink: String(x.share_url || ""),
    posted_at: x.create_time ? new Date(Number(x.create_time) * 1000).toISOString() : null, likes: x.like_count == null ? null : Number(x.like_count), comments: x.comment_count == null ? null : Number(x.comment_count), views: x.view_count == null ? null : Number(x.view_count) }));
  return { ok: u.ok, expired, user: (u.data && u.data.data && u.data.data.user) || null, videos, error: !u.ok ? why(u, "TikTok profile") : !v.ok ? why(v, "TikTok videos") : null };
}
