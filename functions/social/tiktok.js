/* social / tiktok.js (9.91.0, LC122d): a TikTok account per Social Media Manager workspace, through TikTok Login Kit.
   What TikTok allows an app like this (6 Dec 2026): the profile and its numbers (user.info.basic / profile / stats) and the
   videos with their views, likes, comments and shares (video.list). Direct messages are NOT open to it: TikTok's Business
   Messaging API is for approved messaging partners and is blocked for business accounts registered in the EEA, Switzerland
   and the UK. So TikTok DMs come in through "Import DM export" (TikTok's "Download your data") and are answered with
   Copy & open in TikTok; the inbox shows them next to the Instagram ones.
   Secrets (the same TikTok app as My Instagram & TikTok): TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET; optional TIKTOK_SMM_SCOPES.
   Redirect URI to register in the TikTok developer portal: <SUPABASE_URL>/functions/v1/social/smm/callback/tiktok
   Tokens: smm_tokens (access 24 h, refresh_token 365 days), refreshed by cron; never sent to a browser. */
export const TT_SMM_SCOPES = "user.info.basic,user.info.profile,user.info.stats,video.list,video.upload";   /* 9.93.0: video.upload for "Upload as draft" */
const TT = "https://open.tiktokapis.com/v2";
const USER_FIELDS = "open_id,union_id,avatar_url,display_name,username,follower_count,following_count,likes_count,video_count";

export const ttRedirect = (env) => String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/smm/callback/tiktok";
export const ttReady = (env) => !!(env.TIKTOK_CLIENT_KEY && env.TIKTOK_CLIENT_SECRET);
export function ttAuthUrl(env, state) {
  return "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({ client_key: String(env.TIKTOK_CLIENT_KEY || ""), scope: String(env.TIKTOK_SMM_SCOPES || TT_SMM_SCOPES),
    response_type: "code", redirect_uri: ttRedirect(env), state }).toString();
}
async function call(F, url, opt) {
  try { const r = await F(url, opt); let d = null; try { d = await r.json(); } catch (e) { d = null; }
    const err = d && d.error && d.error.code && d.error.code !== "ok" ? d.error : null;
    return { ok: r.ok && !err, status: r.status, data: d || {}, err };
  } catch (e) { return { ok: false, status: 0, data: {}, err: { message: String((e && e.message) || e) } }; }
}
const why = (r, what) => what + ": " + String((r.err && (r.err.message || r.err.code)) || (r.data && (r.data.error_description || r.data.error)) || ("HTTP " + r.status)).slice(0, 200);
const form = (o) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o).toString() });
const iso = (secs, def) => new Date(Date.now() + Number(secs || def) * 1000).toISOString();

/* the callback: code -> tokens -> the profile; returns what to store (never logs a token) */
export async function ttExchange(env, F, code) {
  const t = await call(F, TT + "/oauth/token/", form({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, code: String(code || ""), grant_type: "authorization_code", redirect_uri: ttRedirect(env) }));
  if (!t.ok || !t.data.access_token) return { ok: false, error: why(t, "TikTok token") };
  const u = await call(F, TT + "/user/info/?fields=" + USER_FIELDS, { headers: { Authorization: "Bearer " + t.data.access_token } });
  const user = (u.data && u.data.data && u.data.data.user) || {};
  return { ok: true, token: t.data.access_token, expires: iso(t.data.expires_in, 86400), refresh: t.data.refresh_token || null, refreshExpires: iso(t.data.refresh_expires_in, 31536000),
    openId: String(t.data.open_id || user.open_id || ""), username: String(user.username || user.display_name || ""), scopes: String(t.data.scope || ""), stats: user, userError: u.ok ? null : why(u, "TikTok profile") };
}
export async function ttRefresh(env, F, refresh) {
  const r = await call(F, TT + "/oauth/token/", form({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, grant_type: "refresh_token", refresh_token: String(refresh || "") }));
  return r.ok && r.data.access_token ? { ok: true, token: r.data.access_token, expires: iso(r.data.expires_in, 86400), refresh: r.data.refresh_token || refresh, refreshExpires: iso(r.data.refresh_expires_in, 31536000) } : { ok: false, error: why(r, "TikTok refresh") };
}
/* profile numbers + the latest videos (views, likes, comments, shares) */
export async function ttSync(F, token) {
  const u = await call(F, TT + "/user/info/?fields=" + USER_FIELDS, { headers: { Authorization: "Bearer " + token } });
  const v = await call(F, TT + "/video/list/?fields=id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ max_count: 20 }) });
  const videos = ((v.data && v.data.data && v.data.data.videos) || []).map((x) => ({ id: String(x.id), caption: String(x.title || x.video_description || "").slice(0, 2000), permalink: String(x.share_url || ""),
    posted_at: x.create_time ? new Date(Number(x.create_time) * 1000).toISOString() : null, likes: x.like_count == null ? null : Number(x.like_count), comments: x.comment_count == null ? null : Number(x.comment_count), views: x.view_count == null ? null : Number(x.view_count) }));
  return { ok: u.ok, user: (u.data && u.data.data && u.data.data.user) || null, videos, error: !u.ok ? why(u, "TikTok profile") : !v.ok ? why(v, "TikTok videos") : null };
}
