/* social / content.js (9.130.0, LC179): one video, every channel. The Social Media Manager's Content tab uploads a video once and sends it to Instagram (smm.js contentIg), to YouTube
   and to TikTok, now or at a time. Every workspace posts to its own accounts: the owner, and each partner.
     POST /smm/content/upload  {name, mime, bytes}   a place for the video in the private bucket creator-content, under ws/<workspace>/ (at most 50 MB); the browser sends the file there itself
     POST /smm/content/yt      {id, at, privacy, title}
     POST /smm/content/ttinfo  {}                    what TikTok lets this account choose now (TikTok wants the app to ask that every time before a post)
     POST /smm/content/tt      {id, at, mode, opts}  mode "direct" = posted (scope video.publish), "draft" = in the TikTok inbox (scope video.upload)
     GET  /smm/callback/youtube                      the way back from Google
   TikTok's rules for posting from another app, all kept here AND on the screen (lc122.js): the person sees which account it goes to, picks who may see it himself (nothing is picked
   for him), comments / duet / stitch are off until he switches them on, advertising is declared, and the app never puts its own mark on the video. A post without those choices is
   refused here as well. */
import { ytReady, ytAuthUrl, ytExchange, ytRefresh, ytSync, ytUpload, ytMeta, ytSetup, ytPublic, YT_MAX } from "./youtube.js";
import { ttHas, ttExplain } from "./tiktok.js";
import { jfetch, log, videoOf, wsState, wsCheck, APP } from "./smm.js";

const TT = "https://open.tiktokapis.com/v2/post/publish";
export const MAX_FILE = 50 * 1024 * 1024, MAX_FILES = 40, MIME = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
const set = { yt: (sql, id, o) => sql`update public.smm_content set yt = ${sql.json(o)}, updated_at = now() where id = ${id}::uuid`, tt: (sql, id, o) => sql`update public.smm_content set tt = ${sql.json(o)}, updated_at = now() where id = ${id}::uuid` };
const conceptOf = async (sql, ws, id) => /^[0-9a-f-]{36}$/i.test(String(id || "")) ? (await sql`select * from public.smm_content where id = ${String(id)}::uuid and workspace_id = ${ws}::uuid`)[0] : null;
const nameOf = (c) => String(c.title || c.caption || "").slice(0, 80);
/* a time from the page: nothing = now; between two minutes and 75 days ahead */
export function when(at, now) {
  if (!at) return { at: null }; const t = Date.parse(at); now = now || Date.now();
  return !t || t < now - 60e3 ? { error: "Pick a time in the future." } : t > now + 75 * 864e5 ? { error: "At most 75 days ahead." } : { at: t > now + 120e3 ? new Date(t).toISOString() : null };
}

/* ---------------- the video ---------------- */
export async function uploadSign(ctx, ws, b) {
  const { sql, env } = ctx, F = ctx.fetch || fetch, mime = String(b.mime || "").split(";")[0].trim().toLowerCase(), ext = MIME[mime], bytes = Math.floor(Number(b.bytes));
  if (!ext) return { ok: false, error: "Pick an MP4 or MOV video." };
  if (!(bytes > 0)) return { ok: false, error: "This file is empty." };
  if (bytes > MAX_FILE) return { ok: false, error: "This video is " + Math.round(bytes / 1048576) + " MB. The limit is 50 MB: export it at 1080p, or a little shorter." };
  const n = Number((await sql`select count(*) n from public.smm_content where workspace_id = ${ws}::uuid and video_path <> ''`)[0].n);
  if (n >= MAX_FILES) return { ok: false, error: "There are " + MAX_FILES + " videos waiting here. Remove the ones that are posted, then add a new one." };
  const base = String(env.SUPABASE_URL || "").replace(/\/+$/, ""), path = "ws/" + ws + "/" + crypto.randomUUID() + "." + ext;
  const r = await jfetch(F, base + "/storage/v1/object/upload/sign/creator-content/" + path, { method: "POST", headers: { Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, apikey: env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" }, body: "{}" });
  const u = r.data && r.data.url; if (!r.ok || !u) return { ok: false, error: "The video could not be stored now (" + r.status + "). Try again in a minute." };
  return { ok: true, path, mime, url: /^https?:/.test(u) ? u : base + "/storage/v1" + (u.charAt(0) === "/" ? u : "/" + u) };
}
/* the file goes when the owner of the workspace says so (a posted video, a concept he throws away); the posts themselves stay on their channels */
export async function fileDrop(ctx, ws, b) {
  const { sql, env } = ctx, F = ctx.fetch || fetch, c = await conceptOf(sql, ws, b.id); if (!c) return { ok: false, error: "not_found" };
  if (!c.video_path) return { ok: true };
  if ([c.ig, c.tt, c.yt].some((x) => ["scheduled", "container", "sending", "processing"].indexOf((x || {}).status) >= 0 && !(x === c.yt && x.status === "scheduled"))) return { ok: false, error: "This video still has to go somewhere: wait until it is posted, or cancel it first." };
  const own = "ws/" + ws + "/"; if (String(c.video_path).indexOf(own) !== 0) return { ok: false, error: "not_found" };
  const r = await F(String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/storage/v1/object/creator-content", { method: "DELETE", headers: { Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, apikey: env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [c.video_path] }) });
  if (!r.ok && r.status !== 404) return { ok: false, error: "The file could not be removed now (" + r.status + ")." };
  await sql`update public.smm_content set video_path = '', updated_at = now() where id = ${c.id}::uuid`; return { ok: true };
}
async function fileOf(ctx, c, max) {
  const F = ctx.fetch || fetch, url = await videoOf(ctx, c); if (!url) return { ok: false, manual: true, error: "This post has no video yet: add one first." };
  const r = await F(url); if (!r.ok) return { ok: false, error: "The video could not be read (" + r.status + ")." };
  const hd = (k) => String((r.headers && r.headers.get && r.headers.get(k)) || ""), len = Number(hd("content-length") || 0); if (len > max) return { ok: false, manual: true, error: "This video is too big to send from here (" + Math.round(len / 1048576) + " MB): upload it in the app yourself." };
  const bytes = new Uint8Array(await r.arrayBuffer()); if (!bytes.length) return { ok: false, error: "The video is empty." }; if (bytes.length > max) return { ok: false, manual: true, error: "This video is too big to send from here: upload it in the app yourself." };
  const t = hd("content-type").split(";")[0]; return { ok: true, bytes, type: /^video\//.test(t) ? t : "video/mp4" };
}

/* ---------------- YouTube ---------------- */
export async function ytToken(ctx, ws) {
  const { sql, env } = ctx, a = (await sql`select a.id, a.username, a.scopes, a.stats, t.access_token, t.expires_at, t.refresh_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'youtube' and a.status in ('connected', 'error')`)[0];
  if (!a) return { ok: false, manual: true, error: "YouTube is not connected yet: connect it under Settings > Accounts." };
  if (a.expires_at && new Date(a.expires_at).getTime() > Date.now() + 120e3) return { ok: true, token: a.access_token, acc: a };
  const r = await ytRefresh(env, ctx.fetch || fetch, a.refresh_token);
  if (!r.ok) { if (r.gone) await sql`update public.smm_accounts set status = 'error', last_error = ${r.error}, updated_at = now() where id = ${a.id}::uuid`; return { ok: false, manual: true, error: r.error }; }
  await sql`update public.smm_tokens set access_token = ${r.token}, expires_at = ${r.expires}, updated_at = now() where account_id = ${a.id}::uuid`;
  return { ok: true, token: r.token, acc: a };
}
export async function ytConnect(ctx, ws) {
  if (!ytReady(ctx.env)) return { ok: false, error: "YouTube is not switched on yet: YT_CLIENT_ID and YT_CLIENT_SECRET are missing in the Supabase secrets.", check: ytSetup(ctx.env) };
  return { ok: true, login: "youtube", url: ytAuthUrl(ctx.env, await wsState(ctx.env, "youtube", ws)), check: ytSetup(ctx.env) };
}
export async function ytCallback(ctx, url) {
  const { env, sql } = ctx, F = ctx.fetch || fetch, back = (q) => Response.redirect(APP + "#smm?" + q, 302), ws = await wsCheck(env, "youtube", url.searchParams.get("state"));
  const fail = async (step, reason) => { console.error("smm-callback-youtube FAILED", JSON.stringify({ ws, step, reason })); if (ws) { try { await log(sql, ws, "error", null, "YouTube connect failed (" + step + "): " + reason, { step }); } catch (e) {} } return back("error=" + encodeURIComponent(String(reason).slice(0, 500)) + "&p=youtube"); };
  if (!ws) return fail("state", "The login link was older than 15 minutes or not made by this app: press Connect again.");
  if (url.searchParams.get("error")) return fail("google_refused", url.searchParams.get("error") === "access_denied" ? "The Google window was closed or refused. While the app is in testing, only the test users you added in Google Cloud can connect." : String(url.searchParams.get("error")));
  const t = await ytExchange(env, F, url.searchParams.get("code")); if (!t.ok) return fail("token", t.error);
  try {
    const c = t.channel, taken = await sql`select 1 from public.smm_accounts where platform = 'youtube' and external_id = ${c.id} and workspace_id <> ${ws}::uuid and status = 'connected'`;
    if (taken.length) return fail("taken", "This YouTube channel is already connected to another workspace.");
    const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, scopes, stats, connected_at, last_sync_at, last_error, updated_at)
      values (${ws}::uuid, 'youtube', ${c.id}, ${c.handle || c.title}, 'connected', ${t.scopes}, ${sql.json(Object.assign({}, c.stats, { public: ytPublic(env) }))}, now(), now(), null, now())
      on conflict (workspace_id, platform) do update set external_id = excluded.external_id, username = excluded.username, status = 'connected', scopes = excluded.scopes, stats = excluded.stats, connected_at = now(), last_sync_at = now(), last_error = null, updated_at = now() returning id`)[0].id;
    await sql`insert into public.smm_tokens (account_id, access_token, expires_at, refresh_token, refresh_expires_at, updated_at) values (${acc}::uuid, ${t.token}, ${t.expires}, ${t.refresh}, null, now())
      on conflict (account_id) do update set access_token = excluded.access_token, expires_at = excluded.expires_at, refresh_token = excluded.refresh_token, refresh_expires_at = null, updated_at = now()`;
    await log(sql, ws, "sync", null, "YouTube " + (c.handle ? "@" + c.handle : c.title) + " connected", {});
    return back("connected=youtube");
  } catch (e) { return fail("database", "Saving the connection failed: " + String((e && e.message) || e).slice(0, 200)); }
}
export async function syncYt(ctx, ws) {
  const { sql } = ctx, k = await ytToken(ctx, ws); if (!k.ok) return k;
  const r = await ytSync(ctx.fetch || fetch, k.token);
  if (!r.ok) { await sql`update public.smm_accounts set last_error = ${r.error}, updated_at = now() where id = ${k.acc.id}::uuid`; return { ok: false, error: r.error }; }
  await sql`update public.smm_accounts set stats = ${sql.json(Object.assign({}, r.channel.stats, { public: ytPublic(ctx.env) }))}, username = ${r.channel.handle || r.channel.title}, status = 'connected', last_sync_at = now(), last_error = ${r.error || null}, updated_at = now() where id = ${k.acc.id}::uuid`;
  for (const v of r.videos) await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, permalink, posted_at, likes, comments, views, synced_at) values (${ws}::uuid, 'youtube', ${v.id}, ${v.caption}, ${v.permalink}, ${v.posted_at}, ${v.likes}, ${v.comments}, ${v.views}, now())
    on conflict (workspace_id, platform, post_id) do update set caption = excluded.caption, likes = excluded.likes, comments = excluded.comments, views = excluded.views, synced_at = now()`;
  return { ok: true, posts: r.videos.length, error: r.error || null };
}
export async function contentYt(ctx, ws, b) {
  const { sql } = ctx, F = ctx.fetch || fetch, c = await conceptOf(sql, ws, b.id); if (!c) return { ok: false, error: "not_found" };
  if (["published", "private", "scheduled", "sending"].indexOf((c.yt || {}).status) >= 0 && !(c.yt.status === "sending" && Date.now() - Date.parse(c.yt.at || 0) > 6e5)) return { ok: false, error: "This video is already on its way to YouTube." };
  const w = when(b.at), open = ytPublic(ctx.env); if (w.error) return { ok: false, error: w.error };
  if (!open && w.at) return { ok: false, manual: true, error: "Google has not checked this app yet: until then YouTube keeps its videos private, so planning does not work. Post this one in YouTube yourself." };
  const k = await ytToken(ctx, ws); if (!k.ok) return k;
  await set.yt(sql, c.id, { status: "sending", at: new Date().toISOString() });
  const bad = async (e, manual) => { await set.yt(sql, c.id, { status: "error", error: e }); await log(sql, ws, "error", null, "YouTube: " + e, { content: c.id }); return { ok: false, manual: !!manual, error: e }; };
  const f = await fileOf(ctx, c, YT_MAX); if (!f.ok) return bad(f.error, f.manual);
  const r = await ytUpload(F, k.token, ytMeta({ title: b.title || c.title, caption: c.caption, at: w.at, privacy: open ? b.privacy : "private", kids: b.kids === true }), f.bytes, f.type);
  if (!r.ok) return bad(r.error);
  const priv = !w.at && r.privacy === "private", locked = priv && (!open || !b.privacy || b.privacy === "public");
  const o = { status: w.at ? "scheduled" : priv ? "private" : "published", at: w.at || new Date().toISOString(), video_id: r.id, permalink: r.url }; if (locked) o.note = "YouTube keeps it private until Google has checked this app, also afterwards. For a public video: upload it in YouTube yourself.";
  await set.yt(sql, c.id, o);
  if (!w.at && !priv) { try { await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, permalink, posted_at, synced_at) values (${ws}::uuid, 'youtube', ${r.id}, ${String(c.caption || c.title).slice(0, 2000)}, ${r.url}, now(), now()) on conflict (workspace_id, platform, post_id) do nothing`; } catch (e) {} }
  await log(sql, ws, "sent", null, (w.at ? "Scheduled on YouTube for " + w.at + ": " : priv ? "Put on YouTube, private: " : "Posted on YouTube: ") + nameOf(c), { content: c.id, video: r.id });
  return { ok: true, status: o.status, permalink: r.url, at: o.at, note: locked ? o.note : w.at ? "It is on YouTube already, private. YouTube makes it public at that time by itself." : "It is on YouTube. It can take a few minutes before it is sharp." };
}

/* ---------------- TikTok ---------------- */
const ttAcc = async (sql, ws) => (await sql`select a.id, a.username, a.scopes, t.access_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok' and a.status = 'connected'`)[0];
const ttHead = (a) => ({ Authorization: "Bearer " + a.access_token, "Content-Type": "application/json; charset=UTF-8" });
const ttWhy = (r) => { const e = (r.data && r.data.error) || {}, c = String(e.code || "");
  if (/unaudited_client_can_only_post_to_private_accounts/.test(c)) return "TikTok has not checked this app yet: until then it only posts to a private account, and only you see it. Set your TikTok account to private to try it, or send it as a draft.";
  if (/spam_risk_too_many_posts|spam_risk_too_many_pending_share/.test(c)) return "TikTok's limit for today is reached (posts through an app): try again tomorrow. (TikTok: " + c + ")";
  if (/privacy_level_option_mismatch/.test(c)) return "Your TikTok account no longer allows this choice of who can see it: choose again.";
  return ttExplain(c, e.message || ("HTTP " + r.status)); };
export async function ttInfo(ctx, ws) {
  const a = await ttAcc(ctx.sql, ws); if (!a) return { ok: true, connected: false };
  const draft = ttHas(a.scopes, "video.upload"), out = { ok: true, connected: true, name: a.username, username: a.username, draft, direct: false };
  if (!ttHas(a.scopes, "video.publish")) return out;
  const r = await jfetch(ctx.fetch || fetch, TT + "/creator_info/query/", { method: "POST", headers: ttHead(a), body: "{}" }), d = r.data && r.data.data;
  if (!r.ok || !d || !Array.isArray(d.privacy_level_options)) return Object.assign(out, { error: ttWhy(r) });
  return Object.assign(out, { direct: true, name: String(d.creator_nickname || a.username), username: String(d.creator_username || a.username), avatar: String(d.creator_avatar_url || ""), privacy: d.privacy_level_options.map(String), comment_off: !!d.comment_disabled, duet_off: !!d.duet_disabled, stitch_off: !!d.stitch_disabled, max: Number(d.max_video_post_duration_sec || 0) || null });
}
/* the choices TikTok wants from the person himself; a missing one is said, never filled in */
export function ttChoices(o, info) {
  o = o || {}; const bad = (e) => ({ error: e });
  if (!o.privacy) return bad("Choose who can see this video on TikTok.");
  if (info && info.privacy.indexOf(o.privacy) < 0) return bad("Your TikTok account does not allow this choice of who can see it: choose again.");
  if (o.promo && !o.own && !o.paid) return bad("You said this video promotes something: say what, your own brand or a paid partnership.");
  if (o.promo && o.paid && o.privacy === "SELF_ONLY") return bad("A paid partnership cannot be visible to only you: choose who can see it.");
  if (!o.music) return bad("Tick that you agree with TikTok's Music Usage Confirmation.");
  return { post: { privacy_level: o.privacy, disable_comment: !(o.comment && !(info && info.comment_off)), disable_duet: !(o.duet && !(info && info.duet_off)), disable_stitch: !(o.stitch && !(info && info.stitch_off)), brand_organic_toggle: !!(o.promo && o.own), brand_content_toggle: !!(o.promo && o.paid) } };
}
export async function contentTt(ctx, ws, b) {
  const { sql } = ctx, F = ctx.fetch || fetch, c = await conceptOf(sql, ws, b.id); if (!c) return { ok: false, error: "not_found" };
  const st = (c.tt || {}).status; if (["sending", "processing", "published"].indexOf(st) >= 0 && !(st === "sending" && Date.now() - Date.parse(c.tt.at || 0) > 6e5)) return { ok: false, error: "This video is already on its way to TikTok." };
  const a = await ttAcc(sql, ws); if (!a) return { ok: false, manual: true, error: "TikTok is not connected for this workspace: copy the caption, then post it in TikTok yourself." };
  const direct = b.mode === "direct", need = direct ? "video.publish" : "video.upload";
  if (!ttHas(a.scopes, need)) return { ok: false, manual: true, error: "Your TikTok connection may not " + (direct ? "post" : "send drafts") + " yet (" + need + "). TikTok has to approve it for the app first; then add it to the secret TIKTOK_EXTRA_SCOPES and connect TikTok again. Until then: Copy caption & open." };
  const w = when(b.at); if (w.error) return { ok: false, error: w.error };
  let info = null, ch = null;
  if (direct) { info = await ttInfo(ctx, ws); if (!info.direct) return { ok: false, error: info.error || "TikTok does not let this account post now." }; ch = ttChoices(b.opts, info); if (ch.error) return { ok: false, error: ch.error }; }
  if (w.at) { await set.tt(sql, c.id, { status: "scheduled", at: w.at, mode: direct ? "direct" : "draft", opts: direct ? b.opts : null }); await log(sql, ws, "setting", null, "Scheduled for TikTok: " + nameOf(c) + " at " + w.at, { content: c.id }); return { ok: true, scheduled: true, at: w.at }; }
  await set.tt(sql, c.id, { status: "sending", at: new Date().toISOString(), mode: direct ? "direct" : "draft" });
  const bad = async (e, manual) => { await set.tt(sql, c.id, { status: "error", error: e }); await log(sql, ws, "error", null, "TikTok: " + e, { content: c.id }); return { ok: false, manual: !!manual, error: e }; };
  const f = await fileOf(ctx, c, 64 * 1024 * 1024); if (!f.ok) return bad(f.error, f.manual);
  const n = f.bytes.length, source_info = { source: "FILE_UPLOAD", video_size: n, chunk_size: n, total_chunk_count: 1 };
  const init = await jfetch(F, TT + (direct ? "/video/init/" : "/inbox/video/init/"), { method: "POST", headers: ttHead(a), body: JSON.stringify(direct ? { post_info: Object.assign({ title: String(c.caption || c.title || "").slice(0, 2200) }, ch.post), source_info } : { source_info }) }), d = init.data && init.data.data;
  if (!init.ok || !d || !d.upload_url) return bad(ttWhy(init), true);
  const put = await F(d.upload_url, { method: "PUT", headers: { "Content-Type": f.type, "Content-Length": String(n), "Content-Range": "bytes 0-" + (n - 1) + "/" + n }, body: f.bytes }); if (!put.ok) return bad("The upload to TikTok failed (" + put.status + "): try again.");
  const o = { status: direct ? "processing" : "draft", at: new Date().toISOString(), publish_id: String(d.publish_id || ""), mode: direct ? "direct" : "draft" }; await set.tt(sql, c.id, o);
  await log(sql, ws, "sent", null, (direct ? "Sent to TikTok: " : "Sent to the TikTok inbox as a draft: ") + nameOf(c), { content: c.id });
  return direct ? { ok: true, status: "processing", note: "TikTok has your video. It can take a few minutes before it shows on your profile." } : { ok: true, status: "draft", note: "Open TikTok: the video waits in your inbox (notifications). Add the caption there and post it." };
}
/* is a sent video on the profile yet? */
export async function ttStep(ctx, ws, id) {
  const { sql } = ctx, c = await conceptOf(sql, ws, id), t = (c && c.tt) || {}; if (!c || t.status !== "processing") return { ok: true, status: t.status || "idle" };
  const a = await ttAcc(sql, ws); if (!a) return { ok: false, error: "TikTok is not connected." };
  const r = await jfetch(ctx.fetch || fetch, TT + "/status/fetch/", { method: "POST", headers: ttHead(a), body: JSON.stringify({ publish_id: t.publish_id }) }), d = (r.data && r.data.data) || {};
  if (d.status === "PUBLISH_COMPLETE") { const p = (d.publicaly_available_post_id || [])[0]; await set.tt(sql, c.id, Object.assign({}, t, { status: "published", at: new Date().toISOString(), permalink: p && a.username ? "https://www.tiktok.com/@" + a.username + "/video/" + p : "" })); return { ok: true, status: "published" }; }
  if (d.status === "FAILED") { const e = ttExplain(d.fail_reason, d.fail_reason); await set.tt(sql, c.id, { status: "error", error: e }); await log(sql, ws, "error", null, "TikTok: " + e, { content: c.id }); return { ok: false, error: e }; }
  if (Date.now() - Date.parse(t.at || 0) > 864e5) await set.tt(sql, c.id, Object.assign({}, t, { status: "published", note: "TikTok gave no last answer: look on your profile." }));
  return { ok: true, status: "processing" };
}
/* every 15 minutes: TikTok videos that are due or still being handled, YouTube videos whose time has come */
export async function contentCron(ctx) {
  const { sql } = ctx, out = []; let due = [];
  try { due = await sql`select id, workspace_id, tt from public.smm_content where (tt->>'status' = 'scheduled' and (tt->>'at')::timestamptz <= now() + interval '1 minute') or tt->>'status' = 'processing' order by updated_at limit 8`; } catch (e) { return out; }
  for (const c of due) { try { if (c.tt.status === "processing") { const r = await ttStep(ctx, c.workspace_id, c.id); out.push("tt_" + (r.status || "error")); continue; }
    const r = await contentTt(ctx, c.workspace_id, { id: c.id, mode: c.tt.mode, opts: c.tt.opts }); if (!r.ok) await set.tt(sql, c.id, { status: "error", error: r.error }); out.push("tt_" + (r.status || "error")); } catch (e) { out.push("tt_error"); } }
  try { const y = await sql`update public.smm_content set yt = yt || '{"status":"published"}'::jsonb, updated_at = now() where yt->>'status' = 'scheduled' and (yt->>'at')::timestamptz < now() - interval '3 minutes' returning id`; if (y.length) out.push("yt_public_" + y.length); } catch (e) {}
  return out;
}
/* the routes of this file; null = not one of ours */
export async function contentRoute(ctx, path, ws, b) {
  if (path === "/smm/content/upload") return J(await uploadSign(ctx, ws, b));
  if (path === "/smm/content/drop") return J(await fileDrop(ctx, ws, b));
  if (path === "/smm/content/yt") return J(await contentYt(ctx, ws, b));
  if (path === "/smm/content/tt") return J(await contentTt(ctx, ws, b));
  if (path === "/smm/content/ttinfo") return J(await ttInfo(ctx, ws));
  if (path === "/smm/content/ttcheck") return J(await ttStep(ctx, ws, b.id));
  return null;
}
