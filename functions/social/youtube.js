/* social / youtube.js (9.130.0, LC179): a YouTube channel per Social Media Manager workspace, the owner's and every partner's own. Post a video or a Short now or at a time, and
   read the channel's own numbers.
   Google's rules this follows:
     - only two permissions are asked: youtube.upload (post a video) and youtube.readonly (the name of the channel, its own videos and their views). Never youtube or
       youtube.force-ssl (those can remove videos and answer comments): the app does not need them, and every extra permission makes Google's review longer
     - at a time: the video goes up as private with publishAt, and YOUTUBE makes it public then, also when our server sleeps. Changing or stopping it is done in YouTube Studio
     - until Google verified the app, at most 100 people can connect, and Google first shows "Google hasn't verified this app" (Advanced, then continue)
   Secrets: YT_CLIENT_ID, YT_CLIENT_SECRET (Google Cloud > Credentials > OAuth client ID > Web application, with the YouTube Data API v3 switched on). Redirect address to register there:
     <SUPABASE_URL>/functions/v1/social/smm/callback/youtube
   Tokens: smm_tokens (an hour; the refresh token makes a new one when it is needed). They never go to a browser. */
export const YT_SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
const API = "https://www.googleapis.com/youtube/v3", UP = "https://www.googleapis.com/upload/youtube/v3/videos", TOK = "https://oauth2.googleapis.com/token";
export const YT_MAX = 100 * 1024 * 1024;   /* an Edge Function holds the file in memory while it goes up */
const clean = (v) => String(v == null ? "" : v).trim().replace(/^["'`]+|["'`]+$/g, "").trim();
export const ytId = (env) => clean(env && env.YT_CLIENT_ID), ytSecret = (env) => clean(env && env.YT_CLIENT_SECRET);
export const ytReady = (env) => !!(ytId(env) && ytSecret(env));
/* 9.130.0: with an own domain (SITE_URL) Google sends people back to <domain>/connect/youtube (connect.html passes them on). Google only checks an
   app whose addresses are all on a domain that the owner proved to own, and nobody can prove that for supabase.co. */
export const ytRedirect = (env) => { const s = String((env && env.SITE_URL) || "").replace(/\/+$/, "");
  return /^https:\/\/[^/]+$/.test(s) && !/\.(vercel\.app|workers\.dev|pages\.dev)$/.test(s) ? s + "/connect/youtube" : String((env && env.SUPABASE_URL) || "").replace(/\/+$/, "") + "/functions/v1/social/smm/callback/youtube"; };
export const ytHas = (scopes, name) => String(scopes || "").split(/\s+/).indexOf("https://www.googleapis.com/auth/" + name) >= 0;
/* prompt=consent: Google only hands out a refresh token when the person sees the permission screen */
export const ytAuthUrl = (env, state) => "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: ytId(env), redirect_uri: ytRedirect(env), response_type: "code", scope: YT_SCOPES, access_type: "offline", prompt: "consent", include_granted_scopes: "false", state: String(state || "") }).toString();

async function call(F, url, opt) {
  try { const r = await F(url, opt); let d = null; try { d = await r.json(); } catch (e) { d = null; } return { ok: r.ok, status: r.status, data: d || {}, headers: r.headers }; }
  catch (e) { return { ok: false, status: 0, data: {}, headers: null, net: String((e && e.message) || e) }; }
}
const form = (o) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o).toString() });
const iso = (secs, def) => new Date(Date.now() + Number(secs || def) * 1000).toISOString();
/* Google's reason -> what to do; the reason itself stays in the text so a search still finds it */
export function ytExplain(r) {
  const e = (r && r.data && r.data.error) || {}, reason = typeof e === "string" ? e : String(((e.errors || [])[0] || {}).reason || e.status || ""), msg = String((typeof e === "string" ? r.data.error_description : e.message) || (r && r.net) || ("HTTP " + ((r && r.status) || 0))).replace(/<[^>]*>/g, "").slice(0, 220);
  const say = (t) => t + (reason ? " (Google: " + reason + ")" : "");
  if (/youtubeSignupRequired/i.test(reason)) return say("This Google account has no YouTube channel yet: make one on youtube.com, then connect again.");
  if (/quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(reason)) return say("YouTube's daily limit for the app is used up: it opens again tomorrow morning.");
  if (/uploadLimitExceeded/i.test(reason)) return say("YouTube lets a channel upload only so many videos a day: try again tomorrow.");
  if (/accessNotConfigured|SERVICE_DISABLED|PERMISSION_DENIED/i.test(reason) && /YouTube Data API/i.test(msg)) return say("Switch on the YouTube Data API v3 in Google Cloud (APIs & Services > Library), wait five minutes and try again.");
  if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(reason)) return say("The permission to post was not ticked in the Google window: connect again and tick both boxes.");
  if (/invalid_grant/i.test(reason)) return say("The connection with Google ran out or was removed: press Reconnect.");
  if (/invalid_client|unauthorized_client/i.test(reason)) return say("Google does not accept YT_CLIENT_ID / YT_CLIENT_SECRET: copy both again from Google Cloud > Credentials.");
  if (/redirect_uri_mismatch/i.test(reason)) return say("Add the redirect address to the OAuth client in Google Cloud, exactly as the Setup check shows it.");
  if (/access_denied/i.test(reason)) return say("The Google window was closed or refused. While the app is in testing, only the test users you added in Google Cloud can connect.");
  if (/invalidTitle|invalidDescription|invalidTags|invalidPublishAt|invalidVideoMetadata/i.test(reason)) return say("YouTube does not accept the title, the text or the time: change it and try again.");
  return say(msg);
}
const channelOf = (r) => { const c = ((r.data && r.data.items) || [])[0]; if (!c) return null; const s = c.snippet || {}, n = c.statistics || {};
  return { id: String(c.id), title: String(s.title || ""), handle: String(s.customUrl || "").replace(/^@/, ""), uploads: String((((c.contentDetails || {}).relatedPlaylists) || {}).uploads || ""),
    stats: { channel_title: String(s.title || ""), followers: n.hiddenSubscriberCount ? null : Number(n.subscriberCount || 0), video_count: Number(n.videoCount || 0), view_count: Number(n.viewCount || 0), avatar_url: String((((s.thumbnails || {}).default) || {}).url || "") } }; };
const auth = (t) => ({ headers: { Authorization: "Bearer " + t } });
const myChannel = (F, t) => call(F, API + "/channels?part=snippet,statistics,contentDetails&mine=true", auth(t));

export async function ytExchange(env, F, code) {
  const t = await call(F, TOK, form({ client_id: ytId(env), client_secret: ytSecret(env), code: String(code || ""), grant_type: "authorization_code", redirect_uri: ytRedirect(env) }));
  if (!t.ok || !t.data.access_token) return { ok: false, error: ytExplain(t) };
  const scopes = String(t.data.scope || "");
  if (!ytHas(scopes, "youtube.upload") || !ytHas(scopes, "youtube.readonly")) return { ok: false, error: "Both boxes in the Google window have to be ticked: seeing your videos, and posting one. Connect again." };
  if (!t.data.refresh_token) return { ok: false, error: "Google gave no lasting permission. Remove the app at myaccount.google.com/permissions and connect again." };
  const c = await myChannel(F, t.data.access_token); if (!c.ok) return { ok: false, error: ytExplain(c) };
  const ch = channelOf(c); if (!ch) return { ok: false, error: "This Google account has no YouTube channel yet: make one on youtube.com, then connect again." };
  return { ok: true, token: t.data.access_token, expires: iso(t.data.expires_in, 3600), refresh: t.data.refresh_token, scopes, channel: ch };
}
/* Disconnect: Google takes the permission back at once (9.130.0). true = Google said yes, or the token was gone already */
export async function ytRevoke(F, token) { const r = await call(F, "https://oauth2.googleapis.com/revoke", form({ token: String(token || "") })); return !!(r.ok || /invalid_token/.test(String(r.data && r.data.error))); }
export async function ytRefresh(env, F, refresh) {
  const r = await call(F, TOK, form({ client_id: ytId(env), client_secret: ytSecret(env), refresh_token: String(refresh || ""), grant_type: "refresh_token" }));
  if (r.ok && r.data.access_token) return { ok: true, token: r.data.access_token, expires: iso(r.data.expires_in, 3600) };
  return { ok: false, gone: r.data && r.data.error === "invalid_grant", error: ytExplain(r) };
}
/* the channel and its latest 25 videos with their numbers (3 small requests) */
export async function ytSync(F, token) {
  const c = await myChannel(F, token), ch = c.ok ? channelOf(c) : null; if (!ch) return { ok: false, expired: c.status === 401, error: c.ok ? "no channel" : ytExplain(c), videos: [] };
  if (!ch.uploads) return { ok: true, channel: ch, videos: [] };
  const l = await call(F, API + "/playlistItems?part=contentDetails&maxResults=25&playlistId=" + encodeURIComponent(ch.uploads), auth(token)), ids = ((l.data && l.data.items) || []).map((x) => x.contentDetails && x.contentDetails.videoId).filter(Boolean);
  if (!ids.length) return { ok: true, channel: ch, videos: [], error: l.ok || l.status === 404 ? null : ytExplain(l) };   /* 404: a channel without videos has no such list yet */
  const v = await call(F, API + "/videos?part=snippet,statistics,status&id=" + ids.join(","), auth(token)), num = (x) => (x == null ? null : Number(x));
  return { ok: true, channel: ch, error: v.ok ? null : ytExplain(v), videos: ((v.data && v.data.items) || []).filter((x) => (x.status || {}).privacyStatus === "public").map((x) => ({ id: String(x.id), caption: String((x.snippet || {}).title || "").slice(0, 2000),
    permalink: "https://www.youtube.com/watch?v=" + x.id, posted_at: (x.snippet || {}).publishedAt || null, likes: num((x.statistics || {}).likeCount), comments: num((x.statistics || {}).commentCount), views: num((x.statistics || {}).viewCount) })) };
}

/* what YouTube takes: a title up to 100 letters and a text up to 5,000 bytes, both without < and >; the first line of the caption is the title when none was typed */
export function ytMeta(o) {
  const strip = (s) => String(s == null ? "" : s).replace(/[<>]/g, "").replace(/\r/g, ""), cap = strip(o.caption).trim();
  let title = strip(o.title).replace(/\s+/g, " ").trim() || cap.split("\n")[0].replace(/\s+/g, " ").trim() || "Chess"; if ([...title].length > 100) title = [...title].slice(0, 97).join("").replace(/\s+\S*$/, "") + "…";
  let text = cap; const enc = new TextEncoder(); while (enc.encode(text).length > 4900) text = text.slice(0, -100);
  const tags = [...new Set((cap.match(/#[\p{L}\p{N}_]{2,30}/gu) || []).map((x) => x.slice(1)))].slice(0, 15), at = o.at ? new Date(o.at) : null;
  return { snippet: { title, description: text, tags, categoryId: "20" }, status: Object.assign({ selfDeclaredMadeForKids: !!o.kids }, at ? { privacyStatus: "private", publishAt: at.toISOString() } : { privacyStatus: ["public", "unlisted", "private"].indexOf(o.privacy) >= 0 ? o.privacy : "public" }) };
}
/* the resumable upload: tell YouTube what comes, then send the file to the address it answers */
export async function ytUpload(F, token, meta, bytes, type) {
  const open = await call(F, UP + "?uploadType=resumable&part=snippet,status", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(bytes.length), "X-Upload-Content-Type": type || "video/mp4" }, body: JSON.stringify(meta) });
  const to = open.headers && open.headers.get("location"); if (!open.ok || !to) return { ok: false, expired: open.status === 401, error: ytExplain(open) };
  const put = await call(F, to, { method: "PUT", headers: { "Content-Type": type || "video/mp4", "Content-Length": String(bytes.length) }, body: bytes });
  if (!put.ok || !put.data.id) return { ok: false, error: ytExplain(put) };
  return { ok: true, id: String(put.data.id), privacy: String((put.data.status || {}).privacyStatus || ""), url: "https://www.youtube.com/watch?v=" + put.data.id };
}
/* what the Setup check shows (never the secret) */
/* Google keeps EVERY video that an app uploads private until Google has audited that app (videos.insert, API projects made after 28 July 2020), and such a video stays private
   afterwards too. The secret YT_AUDITED=1 says that the audit is done; until then the app says it beforehand and never calls such a video public */
export const ytPublic = (env) => /^(1|on|true|yes)$/i.test(String((env && env.YT_AUDITED) || "").trim());
export const ytSetup = (env) => ({ ready: ytReady(env), id_hint: ytId(env) ? ytId(env).slice(0, 12) + "…" : "", id_ok: /\.apps\.googleusercontent\.com$/.test(ytId(env)), secret_set: !!ytSecret(env), redirect: ytRedirect(env), scopes: YT_SCOPES.split(" "), audited: ytPublic(env) });
