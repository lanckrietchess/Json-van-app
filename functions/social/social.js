/* social (build 9.85.0, LC114): Kyenzo's own Instagram (professional account, Instagram API with Instagram Login) and TikTok
   (Login Kit + Display API + Content Posting API), server side only. Deploy: supabase functions deploy social --no-verify-jwt
   Secrets (Supabase > Edge Functions > Secrets; never in the repo or the page):
     IG_APP_ID, IG_APP_SECRET            the Instagram app (Meta developer console > your app > Instagram > API setup with Instagram login)
     TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET   the TikTok app (developers.tiktok.com)
     SOCIAL_CRON_KEY (optional)          else the function reads the vault secret social_cron_key itself (pg_cron sends it)
     optional TIKTOK_DIRECT=1            after TikTok's audit: post straight to the profile (public) instead of a draft in the inbox
   Routes (POST unless said):
     /connect   {platform}  owner JWT  -> {url} of the provider's consent page (state = HMAC, 15 minutes)
     GET /callback/instagram|tiktok     -> stores the tokens, redirects to /app.html#my-socials?connected=<platform> (or ?error=)
     /run       {what: sync|publish|rules|all, id?}  owner JWT  -> the same work as the cron, now
     /cron      header x-social-key     -> refresh tokens, sync posts + views, publish what is due, decide the winner rules
   What runs without any review: Instagram for an account with a role on the app (Standard Access: publish reels, read media + insights);
   TikTok in the sandbox / unaudited: read your videos, upload a video as a DRAFT to your TikTok inbox (you post it from the TikTok app).
   Public TikTok posting by the API needs TikTok's audit (TIKTOK_DIRECT=1 after it).
   9.87.0 (LC121): /webhook/instagram, /webhook/tiktok, /deauth/instagram, /delete/instagram, /delete/status and /member/* live in
   webhooks.js and are answered first (see its header; secrets in functions/social/.env.example).
   9.88.0 (LC122): /smm/* is the Social Media Manager (smm.js); Instagram webhooks also feed it; the owner scope now includes
   instagram_business_manage_messages (reconnect once). */

import { handleBoard } from "./board.js";
import { ttKey, ttSecret, ttAuthUrl, ttScopes, ttExplain, ttCheck, ttHas } from "./tiktok.js";
import { route as webhookRoute } from "./webhooks.js";
import { route as smmRoute, cron as smmCron } from "./smm.js";
import { FB_GRAPH, fbMode, isFb, fbDialog, fbExchange, appCheck } from "./fblogin.js";
/* 9.90.0: an account connected through Facebook Login (it has a page_id) calls graph.facebook.com and the Instagram id; an Instagram-login token graph.instagram.com and "me" */
const igHost = (row) => (isFb(row) ? FB_GRAPH : "https://graph.instagram.com");
export const APP_URL = String((globalThis.Deno && Deno.env && Deno.env.get("SITE_URL")) || "https://lanckrietchesstrainerhub.vercel.app").replace(/\/+$/, "") + "/app.html";
const IG_SCOPES = "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights,instagram_business_manage_comments,instagram_business_manage_messages";
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" } });

export async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg))));
}
const stateKey = (env) => String(env.SOCIAL_STATE_SECRET || env.SOCIAL_CRON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "");
export async function makeState(env, platform, now) {
  const body = platform + "." + Math.floor((now || Date.now()) / 1000) + "." + b64u(crypto.getRandomValues(new Uint8Array(9)));
  return body + "." + (await hmac(stateKey(env), body));
}
export async function checkState(env, platform, state, now) {
  const p = String(state || "").split(".");
  if (p.length !== 4 || p[0] !== platform) return false;
  const want = await hmac(stateKey(env), p.slice(0, 3).join("."));
  if (want !== p[3]) return false;
  const age = Math.floor((now || Date.now()) / 1000) - Number(p[1]);
  return age >= 0 && age <= 900;
}
export const redirectUri = (env, platform) => String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/callback/" + platform;
export function authUrl(env, platform, state) {
  if (platform === "instagram") {
    if (!env.IG_APP_ID) return null;
    if (fbMode(env)) return fbDialog(env, redirectUri(env, platform), state);
    return "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({ client_id: env.IG_APP_ID, redirect_uri: redirectUri(env, platform), response_type: "code", scope: IG_SCOPES, state }).toString();
  }
  if (platform === "tiktok") {
    if (!ttKey(env)) return null;
    return ttAuthUrl(env, state, { owner: true });   /* 9.96.1: ttScopes(env, false, true): the owner's base list + TIKTOK_EXTRA_SCOPES, no video.upload by default */
  }
  return null;
}

/* ---------- pure: provider answers -> our rows ---------- */
export function igPost(m, ins) {
  const v = (n) => { const x = (ins || []).find((i) => i && i.name === n); const val = x && (x.values ? x.values[0] && x.values[0].value : x.total_value && x.total_value.value); return Number(val || 0) || 0; };
  return { platform: "instagram", post_id: String(m.id), caption: String(m.caption || "").slice(0, 2200), permalink: String(m.permalink || ""), media_type: String(m.media_product_type || m.media_type || ""),
    thumb: String(m.thumbnail_url || (m.media_type === "IMAGE" ? m.media_url || "" : "")), posted_at: m.timestamp || null,
    views: v("views"), likes: v("likes") || Number(m.like_count || 0), comments: v("comments") || Number(m.comments_count || 0), shares: v("shares"), saves: v("saved"), reach: v("reach") };
}
export function ttPost(x) {
  return { platform: "tiktok", post_id: String(x.id), caption: String(x.title || x.video_description || "").slice(0, 2200), permalink: String(x.share_url || ""), media_type: "VIDEO",
    thumb: String(x.cover_image_url || ""), posted_at: x.create_time ? new Date(Number(x.create_time) * 1000).toISOString() : null,
    views: Number(x.view_count || 0), likes: Number(x.like_count || 0), comments: Number(x.comment_count || 0), shares: Number(x.share_count || 0), saves: 0, reach: 0 };
}
/* the winner of a list of posts (the database has the same rule in _lc114_winner) */
export function winner(posts) {
  return (posts || []).slice().sort((a, b) => (b.views - a.views) || (b.likes - a.likes) || (Date.parse(a.posted_at) - Date.parse(b.posted_at)))[0] || null;
}
/* match TikTok drafts of a batch to the videos that appeared that day, in order (draft uploads give no video id) */
export function matchDrafts(drafts, videos) {
  const d = (drafts || []).slice().sort((a, b) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at));
  const v = (videos || []).filter((x) => !x.content_id).slice().sort((a, b) => Date.parse(a.posted_at) - Date.parse(b.posted_at));
  if (!d.length || d.length !== v.length) return [];
  return d.map((q, i) => ({ post_id: v[i].post_id, content_id: q.content_id })).filter((x) => x.content_id);
}

/* ---------- the work ---------- */
async function jfetch(F, url, opt) {
  const r = await F(url, opt);
  let d = null; try { d = await r.json(); } catch (e) { d = null; }
  return { ok: r.ok, status: r.status, data: d };
}
const form = (o) => ({ method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o).toString() });

export async function exchange(ctx, platform, code) {
  const { env, sql } = ctx, F = ctx.fetch || fetch;
  if (platform === "instagram" && fbMode(env)) {
    const own = await sql`select username from public.social_tokens where platform = 'instagram'`;
    const f = await fbExchange(env, F, code, redirectUri(env, platform), own.length ? own[0].username : "");
    if (!f.ok) return { ok: false, error: f.error };
    await sql`insert into public.social_tokens (platform, access_token, refresh_token, expires_at, account_id, username, scopes, page_id, connected_at, updated_at, last_error)
      values ('instagram', ${f.token}, null, ${f.expires}, ${f.igId}, ${f.username}, ${f.scopes}, ${f.pageId}, now(), now(), ${f.subscribed ? null : f.subscribeError})
      on conflict (platform) do update set access_token = excluded.access_token, expires_at = excluded.expires_at, account_id = excluded.account_id, username = excluded.username, scopes = excluded.scopes, page_id = excluded.page_id, updated_at = now(), last_error = excluded.last_error`;
    return { ok: true };
  }
  if (platform === "instagram") {
    const a = await jfetch(F, "https://api.instagram.com/oauth/access_token", form({ client_id: env.IG_APP_ID, client_secret: env.IG_APP_SECRET, grant_type: "authorization_code", redirect_uri: redirectUri(env, platform), code }));
    const first = a.data && (a.data.access_token ? a.data : a.data.data && a.data.data[0]);
    if (!a.ok || !first || !first.access_token) return { ok: false, error: "instagram_token", detail: a.data };
    const l = await jfetch(F, "https://graph.instagram.com/access_token?" + new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: env.IG_APP_SECRET, access_token: first.access_token }));
    const tok = l.ok && l.data && l.data.access_token ? l.data.access_token : first.access_token, exp = l.ok && l.data && l.data.expires_in ? Number(l.data.expires_in) : 3600;
    const me = await jfetch(F, "https://graph.instagram.com/me?" + new URLSearchParams({ fields: "user_id,username", access_token: tok }));
    await sql`insert into public.social_tokens (platform, access_token, refresh_token, expires_at, account_id, username, scopes, connected_at, updated_at, last_error)
      values ('instagram', ${tok}, null, ${new Date(Date.now() + exp * 1000).toISOString()}, ${String((me.data && (me.data.user_id || me.data.id)) || first.user_id || "")}, ${String((me.data && me.data.username) || "")}, ${String(first.permissions || IG_SCOPES)}, now(), now(), null)
      on conflict (platform) do update set access_token = excluded.access_token, expires_at = excluded.expires_at, account_id = excluded.account_id, username = excluded.username, scopes = excluded.scopes, updated_at = now(), last_error = null`;
    return { ok: true };
  }
  const t = await jfetch(F, "https://open.tiktokapis.com/v2/oauth/token/", form({ client_key: ttKey(env), client_secret: ttSecret(env), code, grant_type: "authorization_code", redirect_uri: redirectUri(env, platform) }));
  if (!t.ok || !t.data || !t.data.access_token) return { ok: false, error: ttExplain(t.data && t.data.error, t.data && t.data.error_description) };
  const me = await jfetch(F, "https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username", { headers: { Authorization: "Bearer " + t.data.access_token } });
  const u = (me.data && me.data.data && me.data.data.user) || {};
  await sql`insert into public.social_tokens (platform, access_token, refresh_token, expires_at, refresh_expires_at, account_id, username, scopes, connected_at, updated_at, last_error)
    values ('tiktok', ${t.data.access_token}, ${t.data.refresh_token || null}, ${new Date(Date.now() + Number(t.data.expires_in || 86400) * 1000).toISOString()}, ${new Date(Date.now() + Number(t.data.refresh_expires_in || 31536000) * 1000).toISOString()},
            ${String(t.data.open_id || u.open_id || "")}, ${String(u.username || u.display_name || "")}, ${String(t.data.scope || ttScopes(env, false, true))}, now(), now(), null)
    on conflict (platform) do update set access_token = excluded.access_token, refresh_token = excluded.refresh_token, expires_at = excluded.expires_at, refresh_expires_at = excluded.refresh_expires_at,
      account_id = excluded.account_id, username = excluded.username, scopes = excluded.scopes, updated_at = now(), last_error = null`;
  return { ok: true };
}

async function tokens(sql) { const r = await sql`select * from public.social_tokens`; const o = {}; for (const t of r) o[t.platform] = t; return o; }
const note = (sql, p, err) => sql`update public.social_tokens set last_error = ${err ? String(err).slice(0, 300) : null}, updated_at = now() where platform = ${p}`;

export async function refresh(ctx) {
  const { env, sql } = ctx, F = ctx.fetch || fetch, T = await tokens(sql), out = {};
  const ig = T.instagram;
  if (ig && !isFb(ig) && ig.expires_at && Date.parse(ig.expires_at) - Date.now() < 15 * 864e5 && Date.now() - Date.parse(ig.updated_at) > 864e5) {
    const r = await jfetch(F, "https://graph.instagram.com/refresh_access_token?" + new URLSearchParams({ grant_type: "ig_refresh_token", access_token: ig.access_token }));
    if (r.ok && r.data && r.data.access_token) { await sql`update public.social_tokens set access_token = ${r.data.access_token}, expires_at = ${new Date(Date.now() + Number(r.data.expires_in || 5184000) * 1000).toISOString()}, updated_at = now(), last_error = null where platform = 'instagram'`; out.instagram = "refreshed"; }
    else { await note(sql, "instagram", "refresh: " + JSON.stringify(r.data).slice(0, 200)); out.instagram = "refresh_failed"; }
  }
  const tt = T.tiktok;
  if (tt && tt.refresh_token && (!tt.expires_at || Date.parse(tt.expires_at) - Date.now() < 2 * 3600e3)) {
    const r = await jfetch(F, "https://open.tiktokapis.com/v2/oauth/token/", form({ client_key: ttKey(env), client_secret: ttSecret(env), grant_type: "refresh_token", refresh_token: tt.refresh_token }));
    if (r.ok && r.data && r.data.access_token) { await sql`update public.social_tokens set access_token = ${r.data.access_token}, refresh_token = ${r.data.refresh_token || tt.refresh_token}, expires_at = ${new Date(Date.now() + Number(r.data.expires_in || 86400) * 1000).toISOString()}, updated_at = now(), last_error = null where platform = 'tiktok'`; out.tiktok = "refreshed"; }
    else { await note(sql, "tiktok", "refresh: " + JSON.stringify(r.data).slice(0, 200)); out.tiktok = "refresh_failed"; }
  }
  return out;
}

async function upsert(sql, p) {
  await sql`insert into public.social_posts (platform, post_id, caption, permalink, media_type, thumb, posted_at, views, likes, comments, shares, saves, reach, synced_at)
    values (${p.platform}, ${p.post_id}, ${p.caption}, ${p.permalink}, ${p.media_type}, ${p.thumb}, ${p.posted_at}, ${p.views}, ${p.likes}, ${p.comments}, ${p.shares}, ${p.saves}, ${p.reach}, now())
    on conflict (platform, post_id) do update set caption = excluded.caption, permalink = excluded.permalink, media_type = excluded.media_type, thumb = excluded.thumb, posted_at = excluded.posted_at,
      views = excluded.views, likes = excluded.likes, comments = excluded.comments, shares = excluded.shares, saves = excluded.saves, reach = excluded.reach, synced_at = now()`;
}
export async function sync(ctx) {
  const { sql } = ctx, F = ctx.fetch || fetch, T = await tokens(sql), out = {};
  if (T.instagram) {
    const t = T.instagram.access_token;
    const m = await jfetch(F, igHost(T.instagram) + "/" + (isFb(T.instagram) ? T.instagram.account_id : "me") + "/media?" + new URLSearchParams({ fields: "id,caption,media_type,media_product_type,permalink,timestamp,thumbnail_url,media_url,like_count,comments_count", limit: "30", access_token: t }));
    if (!m.ok || !m.data || !Array.isArray(m.data.data)) { await note(sql, "instagram", "media: " + JSON.stringify(m.data).slice(0, 200)); out.instagram = { ok: false }; }
    else {
      let n = 0;
      for (const it of m.data.data) {
        let ins = [];
        const metrics = it.media_type === "IMAGE" || it.media_type === "CAROUSEL_ALBUM" ? "reach,likes,comments,shares,saved,views" : "views,reach,likes,comments,shares,saved";
        const r = await jfetch(F, igHost(T.instagram) + "/" + it.id + "/insights?" + new URLSearchParams({ metric: metrics, access_token: t }));
        if (r.ok && r.data && Array.isArray(r.data.data)) ins = r.data.data;
        await upsert(sql, igPost(it, ins)); n++;
      }
      await note(sql, "instagram", null); out.instagram = { ok: true, posts: n };
    }
  }
  if (T.tiktok) {
    const r = await jfetch(F, "https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,create_time,cover_image_url,share_url,view_count,like_count,comment_count,share_count,duration",
      { method: "POST", headers: { Authorization: "Bearer " + T.tiktok.access_token, "Content-Type": "application/json" }, body: JSON.stringify({ max_count: 20 }) });
    const vids = r.data && r.data.data && r.data.data.videos;
    if (!r.ok || !Array.isArray(vids)) { await note(sql, "tiktok", "video.list: " + JSON.stringify((r.data && r.data.error) || r.data).slice(0, 200)); out.tiktok = { ok: false }; }
    else { for (const v of vids) await upsert(sql, ttPost(v)); await note(sql, "tiktok", null); out.tiktok = { ok: true, posts: vids.length }; }
  }
  return out;
}

/* a signed address for a library clip (private bucket creator-content), one hour */
async function videoUrl(ctx, q) {
  if (q.video_url) return q.video_url;
  const { sql, env } = ctx, F = ctx.fetch || fetch;
  const c = await sql`select path from arena.lc35_content where id = ${q.content_id}`;
  if (!c.length || !c[0].path) return null;
  const base = String(env.SUPABASE_URL || "").replace(/\/+$/, "");
  const r = await jfetch(F, base + "/storage/v1/object/sign/creator-content/" + String(c[0].path).split("/").map(encodeURIComponent).join("/"),
    { method: "POST", headers: { Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, apikey: env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
  const u = r.data && (r.data.signedURL || r.data.signedUrl);
  return r.ok && u ? base + "/storage/v1" + (u.charAt(0) === "/" ? u : "/" + u) : null;
}
const qset = (sql, id, st, extra) => sql`update public.social_queue set status = ${st}, result = result || ${JSON.stringify(extra || {})}::jsonb, updated_at = now(), tries = tries + 1 where id = ${id}`;

export async function publish(ctx, onlyId) {
  const { sql, env } = ctx, F = ctx.fetch || fetch, T = await tokens(sql), out = [];
  const due = onlyId ? await sql`select * from public.social_queue where id = ${onlyId} and status in ('scheduled', 'processing', 'failed')`
                     : await sql`select * from public.social_queue where (status = 'scheduled' and scheduled_at <= now()) or status = 'processing' order by scheduled_at limit 5`;
  for (const q of due) {
    try {
      if (q.platform === "instagram") {
        const t = T.instagram; if (!t) { await qset(sql, q.id, "failed", { error: "instagram_not_connected" }); out.push([q.id, "not_connected"]); continue; }
        const ig = t.account_id || "me";
        if (q.status !== "processing" || !q.container_id) {
          const url = await videoUrl(ctx, q); if (!url) { await qset(sql, q.id, "failed", { error: "no_video" }); out.push([q.id, "no_video"]); continue; }
          const c = await jfetch(F, igHost(t) + "/" + ig + "/media", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ media_type: "REELS", video_url: url, caption: q.caption || "", share_to_feed: "true", access_token: t.access_token }).toString() });
          if (!c.ok || !c.data || !c.data.id) { await qset(sql, q.id, "failed", { error: "container", detail: c.data }); out.push([q.id, "container_failed"]); continue; }
          await sql`update public.social_queue set status = 'processing', container_id = ${c.data.id}, updated_at = now() where id = ${q.id}`;
          out.push([q.id, "processing"]); continue;      /* Instagram needs a minute or more: the next run publishes it */
        }
        const st = await jfetch(F, igHost(t) + "/" + q.container_id + "?" + new URLSearchParams({ fields: "status_code,status", access_token: t.access_token }));
        const code = st.data && st.data.status_code;
        if (code === "ERROR" || code === "EXPIRED") { await qset(sql, q.id, "failed", { error: "processing_" + code, detail: st.data }); out.push([q.id, "failed"]); continue; }
        if (code !== "FINISHED") { out.push([q.id, "still_processing"]); continue; }
        const p = await jfetch(F, igHost(t) + "/" + ig + "/media_publish", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: q.container_id, access_token: t.access_token }).toString() });
        if (!p.ok || !p.data || !p.data.id) { await qset(sql, q.id, "failed", { error: "publish", detail: p.data }); out.push([q.id, "publish_failed"]); continue; }
        await sql`update public.social_queue set status = 'posted', post_id = ${p.data.id}, updated_at = now() where id = ${q.id}`;
        if (q.content_id) await sql`insert into public.social_posts (platform, post_id, caption, content_id, posted_at) values ('instagram', ${p.data.id}, ${q.caption || ""}, ${q.content_id}, now()) on conflict (platform, post_id) do update set content_id = excluded.content_id`;
        out.push([q.id, "posted"]);
      } else {
        const t = T.tiktok; if (!t) { await qset(sql, q.id, "failed", { error: "tiktok_not_connected" }); out.push([q.id, "not_connected"]); continue; }
        /* 9.96.1: without video.upload TikTok refuses the upload: say so instead of a failed init */
        if (t.scopes && !ttHas(t.scopes, "video.upload")) { await qset(sql, q.id, "failed", { error: "tiktok_no_video_upload", detail: "Add video.upload to the secret TIKTOK_EXTRA_SCOPES once TikTok approved the Content Posting API, then connect TikTok again." }); out.push([q.id, "no_video_upload"]); continue; }
        const url = await videoUrl(ctx, q); if (!url) { await qset(sql, q.id, "failed", { error: "no_video" }); out.push([q.id, "no_video"]); continue; }
        const vid = await F(url); if (!vid.ok) { await qset(sql, q.id, "failed", { error: "video_download_" + vid.status }); out.push([q.id, "no_video"]); continue; }
        const bytes = new Uint8Array(await vid.arrayBuffer()), size = bytes.length;
        if (size > 64 * 1024 * 1024) { await qset(sql, q.id, "failed", { error: "too_big_for_one_chunk" }); out.push([q.id, "too_big"]); continue; }
        const direct = String(env.TIKTOK_DIRECT || "") === "1";
        const initUrl = direct ? "https://open.tiktokapis.com/v2/post/publish/video/init/" : "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/";
        const body = { source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: size, total_chunk_count: 1 } };
        if (direct) body.post_info = { title: String(q.caption || "").slice(0, 2200), privacy_level: "PUBLIC_TO_EVERYONE", disable_comment: false, disable_duet: false, disable_stitch: false };
        const init = await jfetch(F, initUrl, { method: "POST", headers: { Authorization: "Bearer " + t.access_token, "Content-Type": "application/json; charset=UTF-8" }, body: JSON.stringify(body) });
        const d = init.data && init.data.data;
        if (!init.ok || !d || !d.upload_url) { await qset(sql, q.id, "failed", { error: "tiktok_init", detail: init.data && init.data.error }); out.push([q.id, "init_failed"]); continue; }
        const put = await F(d.upload_url, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Length": String(size), "Content-Range": "bytes 0-" + (size - 1) + "/" + size }, body: bytes });
        if (!put.ok) { await qset(sql, q.id, "failed", { error: "tiktok_upload_" + put.status }); out.push([q.id, "upload_failed"]); continue; }
        await sql`update public.social_queue set status = ${direct ? "posted" : "draft_sent"}, post_id = ${String(d.publish_id || "")}, result = result || ${JSON.stringify({ publish_id: d.publish_id, direct })}::jsonb, updated_at = now() where id = ${q.id}`;
        out.push([q.id, direct ? "posted" : "draft_sent"]);
      }
    } catch (e) { await qset(sql, q.id, "failed", { error: String(e && e.message || e).slice(0, 200) }); out.push([q.id, "error"]); }
  }
  return out;
}

export async function rules(ctx) {
  const { sql } = ctx, out = [];
  /* drafts sent to TikTok on a day -> link them to the videos that day, in order, when the counts match */
  const days = await sql`select distinct (scheduled_at at time zone 'Europe/Brussels')::date as d from public.social_queue where platform = 'tiktok' and status in ('draft_sent', 'posted') and content_id is not null and scheduled_at > now() - interval '10 days'`;
  for (const r of days) {
    const drafts = await sql`select content_id, scheduled_at from public.social_queue where platform = 'tiktok' and status in ('draft_sent', 'posted') and content_id is not null and (scheduled_at at time zone 'Europe/Brussels')::date = ${r.d}`;
    const vids = await sql`select post_id, posted_at, content_id from public.social_posts where platform = 'tiktok' and (posted_at at time zone 'Europe/Brussels')::date = ${r.d}`;
    for (const m of matchDrafts(drafts, vids)) await sql`update public.social_posts set content_id = ${m.content_id} where platform = 'tiktok' and post_id = ${m.post_id} and content_id is null`;
  }
  const due = await sql`select id from public.social_rules where status = 'waiting' and evaluate_at <= now() order by evaluate_at limit 10`;
  for (const r of due) { const g = await sql`select public._lc114_decide(${r.id}) as r`; out.push([r.id, g[0] && g[0].r]); }
  return out;
}

export async function ownerOf(ctx, req) {
  const { env, sql } = ctx, F = ctx.fetch || fetch;
  const h = req.headers.get("authorization") || "", tok = h.replace(/^Bearer\s+/i, "");
  if (!tok) return false;
  const r = await jfetch(F, String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + tok, apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "" } });
  const id = r.ok && r.data && r.data.id;
  if (!id) return false;
  const a = await sql`select 1 from public.admin_users where user_id = ${id}::uuid`;
  return a.length > 0;
}

// the cron key: the SOCIAL_CRON_KEY secret when set, otherwise the vault secret social_cron_key itself (so no secret has to be copied by hand)
export async function cronOk(ctx, key) {
  key = String(key || ""); if (key.length < 16) return false;
  if (ctx.env.SOCIAL_CRON_KEY) return key === ctx.env.SOCIAL_CRON_KEY;
  try { const r = await ctx.sql`select decrypted_secret as k from vault.decrypted_secrets where name = 'social_cron_key'`; return !!(r[0] && r[0].k) && r[0].k === key; } catch (e) { return false; }
}
export async function handle(req, ctx) {
  const { env } = ctx;
  if (req.method === "OPTIONS") return J({ ok: true });
  const url = new URL(req.url), path = url.pathname.replace(/^.*\/social/, "") || "/";
  try {
    /* 9.94.0 (LC126): a board as a picture for ManyChat / Instagram cards (public, nothing secret): GET /board.png | /board.svg */
    if (req.method === "GET" && (path === "/board.png" || path === "/board.svg")) return await handleBoard(req, url, ctx);
    /* 9.87.0 (LC121): webhooks, Meta's deauthorize / data-deletion callbacks and the member scaffold (functions/social/webhooks.js) */
    const w = await webhookRoute(req, ctx, path, url);
    if (w) return w;
    /* 9.88.0 (LC122): the Social Media Manager (functions/social/smm.js), per workspace, roles checked there */
    const m = await smmRoute(req, ctx, path, url);
    if (m) return m;
    if (req.method === "GET" && path.startsWith("/callback/")) {
      const platform = path.split("/")[2], back = (q) => Response.redirect(APP_URL + "#my-socials?" + q, 302);
      if (platform !== "instagram" && platform !== "tiktok") return back("error=platform");
      if (url.searchParams.get("error")) return back("error=" + encodeURIComponent((platform === "tiktok" ? ttExplain(url.searchParams.get("error_type") || url.searchParams.get("error"), url.searchParams.get("error_description")) : String(url.searchParams.get("error_description") || url.searchParams.get("error"))).slice(0, 700)) + "&p=" + platform);
      if (!(await checkState(env, platform, url.searchParams.get("state")))) return back("error=state");
      const r = await exchange(ctx, platform, String(url.searchParams.get("code") || ""));
      return back(r.ok ? "connected=" + platform : "error=" + encodeURIComponent(String(r.error + (r.detail ? ": " + JSON.stringify(r.detail).slice(0, 120) : "")).slice(0, 400)) + "&p=" + platform);
    }
    if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
    if (path === "/cron") {
      if (!(await cronOk(ctx, req.headers.get("x-social-key")))) return J({ ok: false, error: "key" }, 401);
      const out = { refresh: await refresh(ctx), sync: await sync(ctx) };
      out.rules = await rules(ctx); out.publish = await publish(ctx);
      try { out.smm = await smmCron(ctx); } catch (e) { out.smm = String(e && e.message || e); }
      return J({ ok: true, out });
    }
    if (!(await ownerOf(ctx, req))) return J({ ok: false, error: "owner_only" }, 403);
    let body = {}; try { body = await req.json(); } catch (e) { body = {}; }
    if (path === "/connect") {
      const p = String(body.platform || "");
      if (p === "instagram" && fbMode(env)) { const chk = await appCheck(env, ctx.fetch || fetch); if (!chk.ok) return J({ ok: false, error: chk.error }); }
      /* 9.95.0: the TikTok key + secret are proved first (TikTok's own page only says "client_key") */
      if (p === "tiktok") { const chk = await ttCheck(env, ctx.fetch || fetch); if (chk.credentials_ok === false || !chk.ready) return J({ ok: false, error: chk.error, check: chk }); }
      const u = authUrl(env, p, await makeState(env, p));
      if (!u) return J({ ok: false, error: p === "instagram" ? "IG_APP_ID is not set in the Supabase secrets" : p === "tiktok" ? "TIKTOK_CLIENT_KEY is not set in the Supabase secrets" : "platform" });
      return J({ ok: true, url: u, redirect_uri: redirectUri(env, p) });
    }
    if (path === "/run") {
      const w = String(body.what || "all"), out = {};
      if (w === "sync" || w === "all") { out.refresh = await refresh(ctx); out.sync = await sync(ctx); }
      if (w === "rules" || w === "all") out.rules = await rules(ctx);
      if (w === "publish" || w === "all") out.publish = await publish(ctx, body.id || null);
      return J({ ok: true, out });
    }
    if (path === "/disconnect") { await ctx.sql`delete from public.social_tokens where platform = ${String(body.platform || "")}`; return J({ ok: true }); }
    return J({ ok: false, error: "route" }, 404);
  } catch (e) {
    console.error("social", e);
    return J({ ok: false, error: "server", detail: String(e && e.message || e).slice(0, 200) }, 500);
  }
}
