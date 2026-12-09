/* social / smm.js (build 9.88.0, LC122): the Social Media Manager's server side. All of it runs inside the `social` Edge Function,
   so tokens and AI keys never reach a browser. The data model, the guards, the timer and the KPIs are SQL
   (sql/20261204100000_lc122_social_media_manager.sql); this file talks to Instagram and the AI providers.

   ingest(ctx, body)       an Instagram webhook (called by webhooks.js after the signature check):
                             comments  -> lead (comment_keyword) + the comment automation: public reply + ONE private-reply DM
                             messages  -> lead (inbound_dm) + message in + the opener automation for a new thread
                             echoes    -> our own sent DMs (the app, the Instagram app): message out, step words move the stage
                           Guards on every automated send: the event is seen once (_smm_event), never our own account / an echo
                           (loop guard), _smm_guard (cooldown per person, daily cap per automation and in total, a per-minute burst
                           cap), and test mode: an automation that is not "live" writes a draft and a "would send" log line.
   Routes (under /functions/v1/social/smm, a member session; the workspace role is checked in SQL-backed helpers here):
     POST /smm/connect {ws, platform}   the consent URL for that workspace (state = HMAC of ws + time, 15 minutes)
     GET  /smm/callback/instagram       the code -> a long-lived token in smm_tokens, the account in smm_accounts
     POST /smm/sync {ws}                profile numbers + the last 30 posts (likes, comments) into smm_accounts / smm_posts
     POST /smm/send {ws, draft}         a draft sent by the API when Instagram allows it (24 h after their last message, or a
                                        private reply to a comment); otherwise {manual:true} and the app offers Copy & open
     POST /smm/ai {ws, action}          test (lists models, saves the result) | rephrase {text} | analyze {days} | draft {lead}
     POST /smm/capture {key, handle, event, platform, post, topic, name}   another tool reporting a follow / like (workspace
                                        capture key), -> the same lead card + opener draft as an import
   cron(ctx): refreshes long-lived Instagram tokens of the workspaces (called by social's /cron every 15 minutes).
   9.90.0: with the secret IG_FB_CONFIG_ID, Connect goes through Facebook Login for Business (fblogin.js): the token is the
   Page token of the Page that holds the Instagram account (host graph.facebook.com, never refreshed: it does not expire),
   the account keeps the Page id (smm_accounts.page_id) so webhooks match it by either id. GET /smm/setup = the public set-up
   facts (login mode, app id, config id, whether the secret matches the app, the addresses to paste in Meta).
   9.91.0 (LC122d): /smm/send records who sent a message (smm_messages.sent_by 'app' + the member's id; echoes from the
   Instagram app are 'instagram'), and uses the HUMAN_AGENT tag only when the workspace's setting human_agent is on (Meta
   approved the Human Agent permission): without it a reply after 24 h is Copy & open, never a refused API call. TikTok per
   workspace (tiktok.js): /smm/connect {platform: tiktok}, GET /smm/callback/tiktok, /smm/sync {platform: tiktok}; cron
   refreshes the TikTok tokens. TikTok DMs have no API for this app (EEA): import + Copy & open.
   9.96.0 (LC132): one sendDraft() for /smm/send and the bulk update (was the same steps written out in the route);
   POST /smm/bulk/run {bulk, max} sends a bulk job's drafts that Instagram allows now (inside the 24 h window, or 7 days with the
   workspace's human_agent setting), in batches with a pause between messages (the job's pause_ms with some jitter), stops at the
   workspace's daily cap (daily_cap_total) and the per-minute burst (burst_per_minute) and after ~40 s; the rest waits as Copy & open.
   fill() knows {app_link} / {general_link} (the general link; personal links are made by the SQL). */

import { corpus, insights, pickTarget, ruleChallenger, aiPrompt, parseAi } from "./corpus.js";
import { ttScopes, ttHas, ttReady, ttAuthUrl, ttRedirect, ttExchange, ttRefresh, ttSync, ttCheck, ttExplain } from "./tiktok.js";
/* 9.95.0: one key check per 5 minutes is plenty (Connect and the public setup page both ask it) */
let TT_CHECK = null;
async function ttChecked(env, F, fresh) { if (!fresh && TT_CHECK && Date.now() - TT_CHECK.at < 300000 && TT_CHECK.key === String(env.TIKTOK_CLIENT_KEY || "")) return TT_CHECK.r; const r = await ttCheck(env, F); TT_CHECK = { at: Date.now(), key: String(env.TIKTOK_CLIENT_KEY || ""), r }; return r; }
import { fbMode, isFb, hostOf, fbDialog, fbExchange, appCheck, setupInfo } from "./fblogin.js";
const GRAPH = "https://graph.instagram.com/v21.0";
/* the Instagram id for media / profile calls, "me" (= the Page) for messages and conversations with a Facebook token */
const dmNode = (tk) => (isFb(tk) ? "me" : (tk.igId || "me"));
const enc = new TextEncoder();
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" } });
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(secret, msg) { const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)))); }
const same = (a, b) => { a = String(a || ""); b = String(b || ""); if (a.length !== b.length || !a.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function jfetch(F, url, opt, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 15000);
  try { const r = await F(url, Object.assign({}, opt || {}, { signal: c.signal })); let d = null; try { d = await r.json(); } catch (e) { d = null; } return { ok: r.ok, status: r.status, data: d }; }
  catch (e) { return { ok: false, status: 0, data: { error: { message: String(e && e.message || e) } } }; }
  finally { clearTimeout(t); }
}
const errOf = (r) => String((r && r.data && (r.data.error && (r.data.error.message || r.data.error.error_user_msg) || r.data.message)) || ("HTTP " + (r && r.status))).slice(0, 300);
export const IG_SMM_SCOPES = "instagram_business_basic,instagram_business_manage_messages,instagram_business_manage_comments,instagram_business_manage_insights";
const APP = "https://lanckrietchesstrainerhub.vercel.app/app.html";

/* ---------------- pure helpers (tests/smm.test.mjs) ---------------- */
export function fill(tpl, v) {
  const first = String(v.first_name || "").trim().split(/\s+/)[0] || "there";
  return String(tpl || "").replace(/\{first_name\}/g, first).replace(/\{handle\}/g, v.handle ? "@" + v.handle : "there").replace(/\{topic\}/g, v.topic || "chess")
    .replace(/\{keyword\}/g, v.keyword || "").replace(/\{roadmap_link\}/g, v.roadmap_link || "").replace(/\{offer_link\}/g, v.offer_link || "")
    .replace(/\{app_link\}|\{general_link\}/g, v.app_link || APP + "?src=dm_ig").replace(/[ \t]{2,}/g, " ").trim();
}
/* does a comment match the rule: any comment, or one of the keywords as a whole word (RM, roadmap, "review") */
export function matchKeyword(text, keywords, any) {
  const t = " " + String(text || "").toLowerCase().replace(/[^\p{L}\p{N}#@ ]+/gu, " ") + " ";
  for (const k of keywords || []) { const w = String(k || "").toLowerCase().trim(); if (w && t.indexOf(" " + w + " ") >= 0) return w; }
  return any ? "*" : null;
}
const pick = (a, seed) => (a && a.length ? a[Math.abs(seed) % a.length] : "");
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
/* what Instagram lets an app send to a person: 'open' (24 h window), 'human' (24 h - 7 days, HUMAN_AGENT tag, a person pressing Send),
   'comment' (one private reply to a comment within 7 days), or 'closed' */
export function dmWindow(lead, now, comment) {
  now = now || Date.now();
  const lastIn = lead && lead.last_in_at ? Date.parse(lead.last_in_at) : 0;
  if (lastIn && now - lastIn < 24 * 3600e3) return "open";
  if (comment && comment.id && now - comment.at < 7 * 86400e3 && !comment.used) return "comment";
  if (lastIn && now - lastIn < 7 * 86400e3) return "human";
  return "closed";
}
/* leave names, handles, links, e-mails and phone numbers out of what goes to an AI provider */
export function scrub(s) {
  return String(s || "").replace(/https?:\/\/\S+/g, "[link]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/@[\w.]{2,30}/g, "@[user]").replace(/\+?\d[\d \-]{7,}\d/g, "[phone]");
}
/* the steps where most leads drop: the analysis rules the app also shows without AI */
export function diagnose(an) {
  const out = []; const f = (an && an.funnel) || [];
  f.forEach((s) => { const drop = s.mature ? 1 - (s.next || 0) / Math.max(1, s.mature) : null; s.drop = drop; });
  const ranked = f.filter((s) => s.mature >= 3 && s.drop != null).sort((a, b) => b.drop - a.drop);
  if (ranked[0]) out.push({ kind: "drop", stage: ranked[0].stage, name: ranked[0].name, drop: Math.round(ranked[0].drop * 100) });
  const obj = (an && an.objections) || {}; const top = Object.keys(obj).sort((a, b) => obj[b] - obj[a])[0];
  if (top) out.push({ kind: "objection", objection: top, leads: obj[top], stage: (an.objection_stage || {})[top] || null });
  const src = ((an && an.by_source) || []).filter((x) => x.leads >= 3).map((x) => Object.assign({ rate: x.replied / x.leads }, x)).sort((a, b) => b.rate - a.rate);
  if (src.length > 1) out.push({ kind: "source", best: src[0].source, best_rate: Math.round(src[0].rate * 100), worst: src[src.length - 1].source, worst_rate: Math.round(src[src.length - 1].rate * 100) });
  return out;
}

/* ---------------- who is asking ---------------- */
async function uidOf(ctx, req) {
  const { env } = ctx, F = ctx.fetch || fetch;
  const tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const r = await jfetch(F, String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + tok, apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "" } });
  return r.ok && r.data && r.data.id ? String(r.data.id) : null;
}
const RANK = { viewer: 1, editor: 2, owner: 3 };
async function roleOf(sql, uid, ws) {
  if (!uid || !/^[0-9a-f-]{36}$/.test(String(ws || ""))) return 0;
  const a = await sql`select 1 from public.admin_users where user_id = ${uid}::uuid`;
  if (a.length) return 3;
  const m = await sql`select role from public.smm_members where workspace_id = ${ws}::uuid and user_id = ${uid}::uuid`;
  return m.length ? RANK[m[0].role] || 0 : 0;
}
const stateKey = (env) => String(env.SOCIAL_STATE_SECRET || env.SOCIAL_CRON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "");
export async function wsState(env, platform, ws, now) { const b = "w." + platform + "." + ws + "." + Math.floor((now || Date.now()) / 1000); return b + "." + (await hmac(stateKey(env), b)); }
export async function wsCheck(env, platform, state, now) {
  const p = String(state || "").split("."); if (p.length !== 5 || p[0] !== "w" || p[1] !== platform || !/^[0-9a-f-]{36}$/.test(p[2])) return null;
  if (!same(await hmac(stateKey(env), p.slice(0, 4).join(".")), p[4])) return null;
  const age = Math.floor((now || Date.now()) / 1000) - Number(p[3]); return age >= 0 && age <= 900 ? p[2] : null;
}

/* ---------------- tokens and the AI key ---------------- */
async function igToken(sql, ws) {
  const r = await sql`select a.id, a.external_id, a.username, a.page_id, t.access_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'instagram' and a.status = 'connected'`;
  if (r.length) return { token: r[0].access_token, igId: r[0].external_id, username: r[0].username, accountId: r[0].id, pageId: r[0].page_id || null };
  /* the owner's workspace may use the account connected in LC114 (#my-socials) */
  const o = await sql`select 1 from public.smm_workspaces where id = ${ws}::uuid and kind = 'owner'`;
  if (!o.length) return null;
  try { const s = await sql`select * from public.social_tokens where platform = 'instagram'`; if (s.length) return { token: s[0].access_token, igId: s[0].account_id, username: s[0].username, accountId: null, pageId: s[0].page_id || null }; } catch (e) {}
  return null;
}
async function aiKey(sql, ws) {
  const r = await sql`select a.provider, a.model, s.decrypted_secret as key from public.smm_ai a join vault.decrypted_secrets s on s.id = a.secret_id where a.workspace_id = ${ws}::uuid`;
  return r.length ? r[0] : null;
}
export async function aiCall(F, ai, system, user, max) {
  const p = ai.provider, key = ai.key;
  if (p === "anthropic") {
    const r = await jfetch(F, "https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: ai.model || "claude-sonnet-4-5", max_tokens: max || 900, system, messages: [{ role: "user", content: user }] }) }, 30000);
    return r.ok ? { ok: true, text: ((r.data && r.data.content) || []).map((c) => c.text || "").join("").trim() } : { ok: false, error: errOf(r) };
  }
  if (p === "openai") {
    const r = await jfetch(F, "https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: ai.model || "gpt-4o-mini", max_tokens: max || 900, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) }, 30000);
    return r.ok ? { ok: true, text: String(r.data.choices[0].message.content || "").trim() } : { ok: false, error: errOf(r) };
  }
  if (p === "gemini") {
    const r = await jfetch(F, "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(ai.model || "gemini-2.0-flash") + ":generateContent?key=" + encodeURIComponent(key), { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { maxOutputTokens: max || 900 } }) }, 30000);
    return r.ok ? { ok: true, text: (((r.data.candidates || [])[0] || {}).content || { parts: [] }).parts.map((x) => x.text || "").join("").trim() } : { ok: false, error: errOf(r) };
  }
  return { ok: false, error: "provider" };
}
async function aiModels(F, ai) {
  if (ai.provider === "anthropic") { const r = await jfetch(F, "https://api.anthropic.com/v1/models?limit=20", { headers: { "x-api-key": ai.key, "anthropic-version": "2023-06-01" } }); return r.ok ? { ok: true, models: (r.data.data || []).map((m) => m.id) } : { ok: false, error: errOf(r) }; }
  if (ai.provider === "openai") { const r = await jfetch(F, "https://api.openai.com/v1/models", { headers: { Authorization: "Bearer " + ai.key } }); return r.ok ? { ok: true, models: (r.data.data || []).map((m) => m.id).filter((x) => /^(gpt|o\d)/.test(x)).sort() } : { ok: false, error: errOf(r) }; }
  if (ai.provider === "gemini") { const r = await jfetch(F, "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(ai.key)); return r.ok ? { ok: true, models: (r.data.models || []).filter((m) => (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0).map((m) => String(m.name).replace(/^models\//, "")) } : { ok: false, error: errOf(r) }; }
  return { ok: false, error: "provider" };
}
const SYS_DM = "You write Instagram DMs for a chess coach (Kyenzo, Lanckriet Chess). Plain, warm, short (max 3 sentences), no emojis spam, no hype, never promise a rating, keep every link and every {placeholder} exactly. Answer with the message only.";

/* ---------------- Instagram calls ---------------- */
async function igSend(F, tk, recipient, text, tag) {
  const body = { recipient, message: { text: String(text).slice(0, 1000) } };
  if (tag) { body.messaging_type = "MESSAGE_TAG"; body.tag = tag; }
  return jfetch(F, hostOf(tk) + "/" + dmNode(tk) + "/messages", { method: "POST", headers: { Authorization: "Bearer " + tk.token, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
async function igReply(F, tk, commentId, text) {
  return jfetch(F, hostOf(tk) + "/" + encodeURIComponent(commentId) + "/replies", { method: "POST", headers: { Authorization: "Bearer " + tk.token, "Content-Type": "application/json" }, body: JSON.stringify({ message: String(text).slice(0, 300) }) });
}

/* ---------------- the webhook engine ---------------- */
async function wsOfAccount(sql, igId) {
  const r = await sql`select workspace_id from public.smm_accounts where platform = 'instagram' and (external_id = ${String(igId)} or page_id = ${String(igId)}) and status = 'connected' limit 1`;
  if (r.length) return r[0].workspace_id;
  try { const o = await sql`select w.id from public.smm_workspaces w, public.social_tokens s where w.kind = 'owner' and s.platform = 'instagram' and (s.account_id = ${String(igId)} or s.page_id = ${String(igId)}) limit 1`; if (o.length) return o[0].id; } catch (e) {}
  return null;
}
async function automation(sql, ws, kind) { const r = await sql`select enabled, live, config from public.smm_automations where workspace_id = ${ws}::uuid and kind = ${kind}`; return r[0] || null; }
async function settingsOf(sql, ws) { const r = await sql`select settings from public.smm_workspaces where id = ${ws}::uuid`; return (r[0] && r[0].settings) || {}; }
async function log(sql, ws, kind, lead, detail, meta) { await sql`select public._smm_log(${ws}::uuid, ${kind}, ${lead}::uuid, ${String(detail || "").slice(0, 500)}, ${sql.json(meta || {})})`; }

async function phrase(ctx, ws, a, text) {
  if (!a.config || !a.config.ai_phrasing) return text;
  try { const ai = await aiKey(ctx.sql, ws); if (!ai) return text; const r = await aiCall(ctx.fetch || fetch, ai, SYS_DM, "Rephrase this DM so it sounds natural and personal, same meaning:\n\n" + text, 300); return r.ok && r.text && r.text.length < 900 ? r.text : text; } catch (e) { return text; }
}
/* send or (test mode / no token) draft: one function for every automated message */
async function autoSend(ctx, ws, kind, a, leadId, recipient, text, extra) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const g = (await sql`select public._smm_guard(${ws}::uuid, ${kind}, ${leadId}::uuid) as g`)[0].g;
  if (g !== "ok") {
    await log(sql, ws, g === "cooldown" ? "skipped_dup" : g === "off" ? "skipped_guard" : "skipped_cap", leadId, kind + ": " + g, { auto: kind });
    /* 9.93.0: a cap or a guard never loses the message: it waits as a draft (only the same person's cooldown drafts nothing) */
    if (g !== "cooldown" && text) await sql`select public._smm_draft(${ws}::uuid, ${leadId}::uuid, 'opener', ${text}, ${"Not sent automatically (" + g + "): send it by hand"}, ${(extra && extra.test) || null}::uuid, ${(extra && extra.variant) || null})`;
    return { sent: false, why: g };
  }
  const tk = await igToken(sql, ws);
  if (!a.live || !tk) {
    await sql`select public._smm_draft(${ws}::uuid, ${leadId}::uuid, 'opener', ${text}, ${(a.live ? "No Instagram connection: " : "Test mode: ") + kind.replace("_", " ")}, ${(extra && extra.test) || null}::uuid, ${(extra && extra.variant) || null})`;
    await log(sql, ws, "would_send", leadId, (a.live ? "No connection, drafted: " : "Test mode, would send: ") + text.slice(0, 160), { auto: kind });
    return { sent: false, why: a.live ? "no_token" : "test" };
  }
  const r = await igSend(F, tk, recipient, text);
  if (!r.ok) { await log(sql, ws, "error", leadId, kind + " DM failed: " + errOf(r), { auto: kind }); await sql`select public._smm_draft(${ws}::uuid, ${leadId}::uuid, 'opener', ${text}, ${"Instagram refused: " + errOf(r).slice(0, 120)}, null, null)`; return { sent: false, why: "api" }; }
  const mid = r.data && (r.data.message_id || r.data.id);
  await sql`select public._smm_msg(${ws}::uuid, ${leadId}::uuid, 'out', ${text}, ${mid ? String(mid) : null}, true, ${(extra && extra.variant) || null})`;
  if (extra && extra.test) await sql`update public.smm_leads set abtest_id = ${extra.test}::uuid, variant = ${extra.variant} where id = ${leadId}::uuid and abtest_id is null`;
  await log(sql, ws, "sent", leadId, kind + ": " + text.slice(0, 160), { auto: kind, variant: (extra && extra.variant) || null });
  return { sent: true };
}

/* 9.96.0: one send for a draft (the Send button and the bulk update): the comment's private reply, the 24 h window, HUMAN_AGENT only
   with the workspace's approval, the message stored as sent by the app (or by "bulk"), the draft closed. Never throws. */
export async function sendDraft(ctx, ws, uid, d, text) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const manual = (why) => ({ ok: false, manual: true, error: why, open: d.platform === "instagram" && d.handle ? "https://ig.me/m/" + encodeURIComponent(d.handle) : null });
  if (d.platform !== "instagram") return manual("This platform has no DM API: copy the message and send it in the app, then press “I sent it”.");
  /* 9.93.0: a lead from a comment who never wrote us gets ONE private reply to that comment (Instagram allows it within 7 days) */
  const pr = (await sql`select ref_comment, ref_comment_at, private_reply_at, last_in_at from public.smm_leads where id = ${d.lead_id}::uuid`)[0] || {};
  if (pr.ref_comment && !pr.last_in_at && !pr.private_reply_at && pr.ref_comment_at && Date.parse(pr.ref_comment_at) > Date.now() - 7 * 864e5) {
    const tkc = await igToken(sql, ws); if (!tkc) return manual("Instagram is not connected for this workspace.");
    const rc = await igSend(F, tkc, { comment_id: pr.ref_comment }, text);
    if (!rc.ok) { await log(sql, ws, "error", d.lead_id, "Private reply failed: " + errOf(rc), {}); return { ok: false, manual: true, error: "Instagram refused the private reply: " + errOf(rc), open: d.handle ? "https://ig.me/m/" + encodeURIComponent(d.handle) : null }; }
    const midc = rc.data && (rc.data.message_id || rc.data.id);
    await sql`update public.smm_drafts set status = 'sent', body = ${text}, done_at = now() where id = ${d.id}::uuid`;
    await sql`select public._smm_msg(${ws}::uuid, ${d.lead_id}::uuid, 'out', ${text}, ${midc ? String(midc) : null}, false, ${d.variant})`;
    await sql`update public.smm_messages set sent_by = 'app', sent_uid = ${uid}::uuid where id = (select id from public.smm_messages where lead_id = ${d.lead_id}::uuid and dir = 'out' order by id desc limit 1)`;
    await sql`update public.smm_leads set private_reply_at = now() where id = ${d.lead_id}::uuid`;
    await log(sql, ws, "sent", d.lead_id, "Private reply to their comment: " + text.slice(0, 160), {});
    return { ok: true, private_reply: true };
  }
  if (!d.ext_user_id) return manual("This person has not messaged you yet, so Instagram does not let an app write first: copy the message, send it in Instagram, then press “I sent it”.");
  const w = dmWindow({ last_in_at: d.last_in_at });
  if (w === "closed") return manual("Their last message is more than 7 days old: Instagram only lets you write in the app now.");
  /* after 24 h Instagram only accepts a reply with the HUMAN_AGENT tag, and only from an app Meta approved for it: without that
     approval the API call is refused (and tagging without approval breaks Meta's rules), so it is Copy & open */
  if (w === "human" && !(await settingsOf(sql, ws)).human_agent) return manual("Their last message is more than 24 hours old. After 24 hours Instagram only accepts a reply from an app with Meta's Human Agent approval, which this app does not have yet: copy the message, send it in Instagram, then press “I sent it”.");
  const tk = await igToken(sql, ws); if (!tk) return manual("Instagram is not connected for this workspace.");
  const r = await igSend(F, tk, { id: d.ext_user_id }, text, w === "human" ? "HUMAN_AGENT" : null);
  if (!r.ok) { await log(sql, ws, "error", d.lead_id, "Send failed: " + errOf(r), {}); return { ok: false, manual: true, error: "Instagram refused: " + errOf(r), open: "https://ig.me/m/" + encodeURIComponent(d.handle || "") }; }
  const mid = r.data && (r.data.message_id || r.data.id);
  await sql`update public.smm_drafts set status = 'sent', body = ${text}, done_at = now() where id = ${d.id}::uuid`;
  await sql`select public._smm_msg(${ws}::uuid, ${d.lead_id}::uuid, 'out', ${text}, ${mid ? String(mid) : null}, false, ${d.variant})`;
  if (mid) await sql`update public.smm_messages set sent_by = 'app', sent_uid = ${uid}::uuid where workspace_id = ${ws}::uuid and ext_id = ${String(mid)}`;
  else await sql`update public.smm_messages set sent_by = 'app', sent_uid = ${uid}::uuid where id = (select id from public.smm_messages where lead_id = ${d.lead_id}::uuid and dir = 'out' and sent_by is null and at > now() - interval '2 minutes' order by id desc limit 1)`;
  if (d.kind === "opener" && d.abtest_id) await sql`update public.smm_leads set abtest_id = ${d.abtest_id}::uuid, variant = ${d.variant} where id = ${d.lead_id}::uuid and abtest_id is null`;
  if (d.kind === "follow_up") await sql`update public.smm_leads set pinned = false, pinned_reason = '' where id = ${d.lead_id}::uuid`;
  await log(sql, ws, "sent", d.lead_id, "Sent by API: " + d.kind + (w === "human" ? " (human agent)" : ""), { draft: d.id, variant: d.variant });
  return { ok: true };
}

/* 9.96.0: the bulk update, a batch at a time (the app calls again until nothing is left): only drafts Instagram allows now,
   a pause between messages, the workspace's daily cap and per-minute burst, at most ~40 s per call */
export async function bulkRun(ctx, ws, uid, b) {
  const { sql } = ctx, sleep = ctx.sleep || ((ms) => new Promise((r) => setTimeout(r, ms))), t0 = Date.now(), budget = ctx.budgetMs || 40000;
  const id = String(b.bulk || "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "bad_bulk" };
  const job0 = (await sql`select workspace_id, status from public.smm_bulk where id = ${id}::uuid`)[0];
  if (!job0 || job0.workspace_id !== ws) return { ok: false, error: "not_found" };
  if (job0.status === "cancelled" || job0.status === "done") return { ok: false, error: job0.status };
  const max = Math.max(1, Math.min(20, +b.max || 10));
  const st = (await sql`select public._smm_bulk_next(${id}::uuid, ${max}) as s`)[0].s, s = st.settings || {}, job = st.job || {};
  const cap = +s.daily_cap_total || 150, burst = +s.burst_per_minute || 8, pause = Math.max(2000, +job.pause_ms || 8000);
  await sql`update public.smm_bulk set status = 'running', updated_at = now() where id = ${id}::uuid`;
  let sent = 0, failed = 0, manual = 0, stop = "", today = +st.sent_today || 0;
  for (const did of st.next || []) {
    if (today >= cap) { stop = "daily_cap"; break; }
    if (Date.now() - t0 > budget) { stop = "time"; break; }
    const recent = +(await sql`select count(*) n from public.smm_log where workspace_id = ${ws}::uuid and kind = 'sent' and at > now() - interval '1 minute'`)[0].n;
    if (recent >= burst) { stop = "burst"; break; }
    const d = (await sql`select d.*, l.ext_user_id, l.last_in_at, l.handle, l.platform from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.id = ${did}::uuid and d.status = 'pending'`)[0];
    if (!d) continue;
    const r = await sendDraft(ctx, ws, uid, d, String(d.body || "").slice(0, 1000));
    if (r.ok) { sent++; today++; await sql`update public.smm_log set meta = meta || ${sql.json({ bulk: id })} where id = (select id from public.smm_log where workspace_id = ${ws}::uuid and lead_id = ${d.lead_id}::uuid and kind = 'sent' order by at desc limit 1)`; }
    else if (r.manual) manual++; else failed++;
    if (did !== st.next[st.next.length - 1]) await sleep(Math.round(pause * (0.75 + Math.random() * 0.5)));
  }
  const left = (await sql`select public._smm_bulk_next(${id}::uuid, 20) as s`)[0].s;
  const apiLeft = (left.next || []).length, pending = +left.pending || 0;
  await sql`update public.smm_bulk set status = ${pending === 0 ? "done" : "ready"}, updated_at = now() where id = ${id}::uuid`;
  await log(sql, ws, "bulk", null, "Bulk update: " + sent + " sent" + (failed ? ", " + failed + " refused" : "") + (stop ? " (stopped: " + stop + ")" : ""), { bulk: id, sent, failed, manual });
  return { ok: true, sent, failed, manual, stopped: stop || null, api_left: apiLeft, pending, manual_left: pending - apiLeft };
}

export async function ingest(ctx, body) {
  const { sql } = ctx, out = [];
  for (const entry of (body && body.entry) || []) {
    const igId = String(entry.id || ""), ws = await wsOfAccount(sql, igId);
    if (!ws) { out.push("no_workspace"); continue; }
    const own = new Set([igId]); try { for (const x of await sql`select external_id, page_id from public.smm_accounts where workspace_id = ${ws}::uuid and platform = 'instagram'`) { if (x.external_id) own.add(String(x.external_id)); if (x.page_id) own.add(String(x.page_id)); } } catch (e) {}
    const s = await settingsOf(sql, ws), vars0 = { roadmap_link: s.roadmap_link || "", offer_link: s.offer_link || "" };
    /* comments */
    for (const ch of entry.changes || []) {
      if (ch.field !== "comments" && ch.field !== "live_comments") continue;
      const v = ch.value || {}, from = v.from || {};
      if (!v.id || !from.id) continue;
      if (own.has(String(from.id)) || (from.username && s.own_username && from.username === s.own_username)) { out.push("own_comment"); continue; }   /* loop guard */
      if (!(await sql`select public._smm_event(${ws}::uuid, 'instagram', 'comment', ${"c:" + v.id}, ${sql.json(v)}) as n`)[0].n) { await log(sql, ws, "skipped_dup", null, "Comment seen before", { comment: v.id }); out.push("dup"); continue; }
      const a = await automation(sql, ws, "comment_reply"); const cfg = (a && a.config) || {};
      const kw = matchKeyword(v.text, cfg.keywords, !!cfg.any_comment);
      let topic = ""; try { const p = await sql`select caption from public.smm_posts where workspace_id = ${ws}::uuid and post_id = ${String((v.media && v.media.id) || "")}`; topic = p.length ? String(p[0].caption || "").split("\n")[0].slice(0, 80) : ""; } catch (e) {}
      /* 9.93.0: a trigger opener for comments (keyword or any comment) decides the DM text when one matches */
      let tko = (await sql`select public._smm_opener_pick(${ws}::uuid, 'comment', ${String(v.text || "")}, null) as o`)[0].o;
      if (!kw && !tko) {
        /* 9.93.0: every other comment is still a new lead with a draft (setting comment_all_leads, on unless switched off); never sent by itself */
        if (s.comment_all_leads === false) { out.push("no_match"); continue; }
        const r = (await sql`select public._smm_trigger_lead(${ws}::uuid, 'comment', 'instagram', ${String(from.id)}, ${String(from.username || "")}, ${String(v.text || "")}, ${String(v.id)}, ${topic}) as r`)[0].r;
        await log(sql, ws, "trigger", r.lead, "Comment: " + String(v.text || "").slice(0, 120), { comment: v.id });
        if (s.public_reply_all && a && a.enabled && a.live && (cfg.public_templates || []).length) {
          const tk = await igToken(sql, ws);
          if (tk) { const pr = await igReply(ctx.fetch || fetch, tk, v.id, fill(pick(cfg.public_templates, seedOf(v.id)), Object.assign({ handle: from.username, keyword: "", topic }, vars0))); await log(sql, ws, pr.ok ? "sent" : "error", r.lead, pr.ok ? "Public reply posted" : "Public reply failed: " + errOf(pr), { auto: "comment_public" }); }
        }
        out.push(r.draft ? "comment_lead_drafted" : "comment_lead"); continue;
      }
      const kwHit = kw || (tko && tko.keyword) || "*";
      const lid = (await sql`select public._smm_touch_lead(${ws}::uuid, 'instagram', ${String(from.id)}, ${String(from.username || "")}, 'comment_keyword', ${kwHit === "*" ? String((v.media && v.media.id) || "") : kwHit}, ${topic || (kwHit === "*" ? "" : kwHit)}) as id`)[0].id;
      await sql`update public.smm_leads set intents = (select array(select distinct unnest(intents || public._smm_intents(${ws}::uuid, ${String(v.text || "")})))), trigger = coalesce(trigger, 'comment'), ref_comment = ${String(v.id)}, ref_comment_at = now() where id = ${lid}::uuid`;
      if (tko) tko = (await sql`select public._smm_opener_pick(${ws}::uuid, 'comment', ${String(v.text || "")}, ${lid}::uuid) as o`)[0].o || tko;   /* A or B per person */
      await log(sql, ws, "trigger", lid, "Comment" + (kwHit === "*" ? "" : " with \"" + kwHit + "\"") + ": " + String(v.text || "").slice(0, 120), { comment: v.id });
      if (!a || !a.enabled) {
        /* the automation is off: the trigger opener (if any) still waits as a draft for a private reply by hand */
        if (tko) { await sql`update public.smm_leads set opener_id = ${tko.id}::uuid, opener_variant = ${tko.variant} where id = ${lid}::uuid and opener_at is null`; await sql`select public._smm_draft(${ws}::uuid, ${lid}::uuid, 'opener', ${tko.text}, ${"New comment: “" + (tko.name || "opener") + "” (" + tko.variant + ")"}, null, null)`; }
        out.push("comment_off"); continue;
      }
      const vars = Object.assign({ handle: from.username, keyword: kwHit === "*" ? "" : kwHit, topic }, vars0);
      if (cfg.public_reply && a.live) {
        const tk = await igToken(sql, ws);
        if (tk) { const r = await igReply(ctx.fetch || fetch, tk, v.id, fill(pick(cfg.public_templates, seedOf(v.id)), vars)); await log(sql, ws, r.ok ? "sent" : "error", lid, r.ok ? "Public reply posted" : "Public reply failed: " + errOf(r), { auto: "comment_public" }); }
      }
      let text, extra = null;
      if (tko) { await sql`update public.smm_leads set opener_id = ${tko.id}::uuid, opener_variant = ${tko.variant} where id = ${lid}::uuid and opener_at is null`; text = await phrase(ctx, ws, a, fill(tko.text, vars)); }
      else { const ab = (await sql`select public._smm_variant(${ws}::uuid, 'opener', null, ${lid}::uuid) as v`)[0].v; text = await phrase(ctx, ws, a, fill((ab && ab.text) || cfg.dm_template, vars)); extra = ab ? { test: ab.test, variant: ab.variant } : null; }
      const sres = await autoSend(ctx, ws, "comment_reply", a, lid, { comment_id: v.id }, text, extra);
      if (sres.sent) await sql`update public.smm_leads set private_reply_at = now() where id = ${lid}::uuid`;
      out.push(sres.sent ? "comment_sent" : "comment_drafted");
    }
    /* direct messages and our own echoes */
    for (const m of entry.messaging || []) {
      const msg = m.message; if (!msg || msg.is_deleted || msg.is_unsupported) continue;
      const echo = !!msg.is_echo, other = String(echo ? (m.recipient && m.recipient.id) : (m.sender && m.sender.id) || "");
      if (!other || own.has(other)) continue;
      const lid = (await sql`select public._smm_touch_lead(${ws}::uuid, 'instagram', ${other}, '', ${echo ? "manual" : "inbound_dm"}, '', '') as id`)[0].id;
      const text = String(msg.text || (msg.attachments ? "[attachment]" : ""));
      const isNew = (await sql`select public._smm_msg(${ws}::uuid, ${lid}::uuid, ${echo ? "out" : "in"}, ${text}, ${String(msg.mid || "")}, false, null) as n`)[0].n;
      if (!isNew) { out.push("dup_msg"); continue; }
      if (echo) { if (msg.mid) await sql`update public.smm_messages set sent_by = coalesce(sent_by, 'instagram') where workspace_id = ${ws}::uuid and ext_id = ${String(msg.mid)}`; out.push("echo"); continue; }   /* loop guard: our own messages never trigger an automation */
      /* 9.93.0: a reply to our story is its own trigger (story openers), every other first DM uses the dm openers */
      const story = !!(msg.reply_to && msg.reply_to.story), trig = story ? "story" : "dm";
      if (story) await sql`update public.smm_leads set trigger = 'story', tags = case when opener_at is null then (select array(select distinct unnest(tags || array['new_lead']))) else tags end where id = ${lid}::uuid and (trigger is null or trigger = 'dm')`;
      await log(sql, ws, "trigger", lid, (story ? "Story reply: " : "DM: ") + text.slice(0, 120), {});
      const a = await automation(sql, ws, "dm_opener");
      const L = (await sql`select opener_at, (select count(*) from public.smm_messages where lead_id = ${lid}::uuid and dir = 'out') as outs, handle, display_name from public.smm_leads where id = ${lid}::uuid`)[0];
      const fresh = !(L.opener_at || Number(L.outs) > 0);
      const tko = fresh ? (await sql`select public._smm_opener_pick(${ws}::uuid, ${trig}, ${text}, ${lid}::uuid) as o`)[0].o : null;
      if (tko) await sql`update public.smm_leads set opener_id = ${tko.id}::uuid, opener_variant = ${tko.variant} where id = ${lid}::uuid and opener_at is null`;
      if (!a || !a.enabled) {
        if (tko) { await sql`select public._smm_draft(${ws}::uuid, ${lid}::uuid, 'opener', ${tko.text}, ${"New " + trig + ": “" + (tko.name || "opener") + "” (" + tko.variant + ")"}, null, null)`; out.push("trigger_drafted"); }
        else out.push("dm_off");
        continue;
      }
      if ((a.config || {}).only_new_threads !== false && !fresh) { await log(sql, ws, "skipped_dup", lid, "Opener not sent: this thread already had a message from you", { auto: "dm_opener" }); out.push("not_new"); continue; }
      const ab = tko ? null : (await sql`select public._smm_variant(${ws}::uuid, 'opener', null, ${lid}::uuid) as v`)[0].v;
      const t2 = await phrase(ctx, ws, a, fill((tko && tko.text) || (ab && ab.text) || (a.config || {}).template, Object.assign({ handle: L.handle, first_name: L.display_name }, vars0)));
      out.push((await autoSend(ctx, ws, "dm_opener", a, lid, { id: other }, t2, ab ? { test: ab.test, variant: ab.variant } : null)).sent ? "opener_sent" : "opener_drafted");
    }
  }
  return out;
}

/* ---------------- routes ---------------- */
export async function route(req, ctx, path, url) {
  if (!path.startsWith("/smm/")) return null;
  const { env, sql } = ctx, F = ctx.fetch || fetch;
  if (req.method === "GET" && path === "/smm/callback/instagram") {
    const back = (q) => Response.redirect(APP + "#smm?" + q, 302);
    /* 9.90.1: a failed connect is never silent: it goes to the function log and, once the workspace is known, the Activity log */
    const wsGuess = (String(url.searchParams.get("state") || "").split(".")[2] || "").slice(0, 36);
    const failed = async (ws, step, reason, trace) => {
      console.error("smm-callback FAILED", JSON.stringify({ ws: ws || wsGuess, step, reason, trace: trace || [] }));
      if (ws) { try { await log(sql, ws, "error", null, "Instagram connect failed (" + step + "): " + reason, { step, trace: trace || [] }); } catch (e) { console.error("smm-callback log", String(e && e.message || e)); } }
      return back("error=" + encodeURIComponent(String(reason).slice(0, 300)));
    };
    if (url.searchParams.get("error")) { const ws0 = await wsCheck(env, "instagram", url.searchParams.get("state")); return failed(ws0, "meta_refused", String(url.searchParams.get("error_description") || url.searchParams.get("error")), [{ step: "meta_redirect", error: url.searchParams.get("error"), reason: url.searchParams.get("error_reason") }]); }
    const ws = await wsCheck(env, "instagram", url.searchParams.get("state")); if (!ws) return failed(null, "state", "state (the login link was older than 15 minutes or not made by this app: press Connect again)");
    const redirect = String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/smm/callback/instagram";
    let ext = "", name = "", tok = "", expAt = null, scopes = IG_SMM_SCOPES, stats = {}, pageId = null, note = "", trace = [];
    if (fbMode(env)) {
      const want = ((await sql`select settings->>'own_username' as u from public.smm_workspaces where id = ${ws}::uuid`)[0] || {}).u || "";
      const f = await fbExchange(env, F, url.searchParams.get("code"), redirect, want);
      console.log("smm-callback trace", JSON.stringify({ ws, ok: f.ok, trace: f.trace }));
      if (!f.ok) return failed(ws, (f.trace[f.trace.length - 1] || {}).step || "facebook", f.error, f.trace);
      trace = f.trace;
      ext = f.igId; name = f.username; tok = f.token; expAt = f.expires; scopes = f.scopes; stats = f.stats; pageId = f.pageId;
      note = (f.pages > 1 ? " (" + f.pages + " Pages with Instagram: picked " + f.pageName + ")" : "") + (f.subscribed ? "" : "; " + f.subscribeError);
    } else {
      const a = await jfetch(F, "https://api.instagram.com/oauth/access_token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.IG_APP_ID || "", client_secret: env.IG_APP_SECRET || "", grant_type: "authorization_code", redirect_uri: redirect, code: String(url.searchParams.get("code") || "") }).toString() });
      const first = a.data && (a.data.data ? a.data.data[0] : a.data);
      if (!a.ok || !first || !first.access_token) return failed(ws, "instagram_token", errOf(a), [{ step: "instagram_token", status: a.status, error: errOf(a) }]);
      const l = await jfetch(F, "https://graph.instagram.com/access_token?" + new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: env.IG_APP_SECRET || "", access_token: first.access_token }));
      tok = (l.ok && l.data && l.data.access_token) || first.access_token; expAt = new Date(Date.now() + Number((l.data && l.data.expires_in) || 3600) * 1000).toISOString();
      const me = await jfetch(F, GRAPH + "/me?" + new URLSearchParams({ fields: "user_id,username,followers_count,follows_count,media_count", access_token: tok }));
      ext = String((me.data && (me.data.user_id || me.data.id)) || first.user_id || ""); name = String((me.data && me.data.username) || ""); scopes = String(first.permissions || IG_SMM_SCOPES); stats = me.data || {};
    }
    try {
      const taken = await sql`select workspace_id from public.smm_accounts where platform = 'instagram' and external_id = ${ext} and workspace_id <> ${ws}::uuid and status = 'connected'`;
      if (ext && taken.length) return failed(ws, "taken", "This Instagram account is already connected to another workspace.", trace);
      const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, scopes, stats, connected_at, last_sync_at, last_error, updated_at)
        values (${ws}::uuid, 'instagram', ${ext}, ${name}, 'connected', ${scopes}, ${sql.json(stats)}, now(), now(), null, now())
        on conflict (workspace_id, platform) do update set external_id = excluded.external_id, username = excluded.username, status = 'connected', scopes = excluded.scopes, stats = excluded.stats, connected_at = now(), last_sync_at = now(), last_error = null, updated_at = now() returning id`)[0].id;
      await sql`update public.smm_accounts set page_id = ${pageId} where id = ${acc}::uuid`;
      await sql`insert into public.smm_tokens (account_id, access_token, expires_at, updated_at) values (${acc}::uuid, ${tok}, ${expAt}, now())
        on conflict (account_id) do update set access_token = excluded.access_token, expires_at = excluded.expires_at, updated_at = now()`;
      await sql`update public.smm_workspaces set settings = settings || ${sql.json({ own_username: name })} where id = ${ws}::uuid`;
      await log(sql, ws, "sync", null, "Instagram @" + name + " connected" + (pageId ? " through Facebook Login" : "") + note, { trace });
      return back("connected=instagram");
    } catch (e) { return failed(ws, "database", "Saving the connection failed: " + String((e && e.message) || e).slice(0, 200), trace); }
  }
  if (req.method === "GET" && path === "/smm/callback/tiktok") {
    const back = (q) => Response.redirect(APP + "#smm?" + q, 302);
    const ws = await wsCheck(env, "tiktok", url.searchParams.get("state"));
    const fail = async (step, reason) => { console.error("smm-callback-tiktok FAILED", JSON.stringify({ ws, step, reason })); if (ws) { try { await log(sql, ws, "error", null, "TikTok connect failed (" + step + "): " + reason, { step }); } catch (e) {} } return back("error=" + encodeURIComponent(String(reason).slice(0, 700)) + "&p=tiktok"); };
    if (url.searchParams.get("error")) return fail("tiktok_refused", ttExplain(url.searchParams.get("error_type") || url.searchParams.get("error"), url.searchParams.get("error_description")));
    if (!ws) return fail("state", "state (the login link was older than 15 minutes or not made by this app: press Connect again)");
    const t = await ttExchange(env, F, url.searchParams.get("code"));
    if (!t.ok) return fail("token", t.error);
    try {
      const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, scopes, stats, connected_at, last_sync_at, last_error, updated_at)
        values (${ws}::uuid, 'tiktok', ${t.openId}, ${t.username}, 'connected', ${t.scopes || ttScopes(env, false)}, ${sql.json(t.stats || {})}, now(), now(), ${t.userError}, now())
        on conflict (workspace_id, platform) do update set external_id = excluded.external_id, username = excluded.username, status = 'connected', scopes = excluded.scopes, stats = excluded.stats, connected_at = now(), last_sync_at = now(), last_error = excluded.last_error, updated_at = now() returning id`)[0].id;
      await sql`insert into public.smm_tokens (account_id, access_token, expires_at, refresh_token, refresh_expires_at, updated_at) values (${acc}::uuid, ${t.token}, ${t.expires}, ${t.refresh}, ${t.refreshExpires}, now())
        on conflict (account_id) do update set access_token = excluded.access_token, expires_at = excluded.expires_at, refresh_token = excluded.refresh_token, refresh_expires_at = excluded.refresh_expires_at, updated_at = now()`;
      await log(sql, ws, "sync", null, "TikTok @" + t.username + " connected" + (t.userError ? " (" + t.userError + ")" : ""), {});
      return back("connected=tiktok");
    } catch (e) { return fail("database", "Saving the connection failed: " + String((e && e.message) || e).slice(0, 200)); }
  }
  if (req.method === "GET" && path === "/smm/setup") return J(Object.assign(await setupInfo(env, F), { tiktok_ready: ttReady(env), tiktok_redirect: ttRedirect(env), tiktok_owner_redirect: ttRedirect(env, true), tiktok: await ttChecked(env, F) }));
  if (req.method === "POST" && path === "/smm/capture") {
    let b = {}; try { b = await req.json(); } catch (e) { b = {}; }
    const key = String(b.key || ""); if (key.length < 20) return J({ ok: false, error: "key" }, 401);
    const w = await sql`select id from public.smm_workspaces where capture_key = ${key}`; if (!w.length) return J({ ok: false, error: "key" }, 401);
    const ws = w[0].id, ev = ["like", "follow", "comment", "story"].indexOf(b.event) >= 0 ? b.event : "follow", plat = ["instagram", "tiktok", "youtube", "facebook", "other"].indexOf(b.platform) >= 0 ? b.platform : "instagram";
    const handle = String(b.handle || "").replace(/^@/, "").slice(0, 60); if (!/^[\w.]{1,60}$/.test(handle)) return J({ ok: false, error: "handle" }, 400);
    if ((await sql`select count(*) as n from public.smm_events where workspace_id = ${ws}::uuid and kind = 'capture' and at > now() - interval '1 hour'`)[0].n >= 600) return J({ ok: false, error: "rate" }, 429);
    const fresh = (await sql`select public._smm_event(${ws}::uuid, ${plat}, 'capture', ${"cap:" + ev + ":" + handle.toLowerCase() + ":" + String(b.post || "") + ":" + String(b.comment || "")}, ${sql.json({ ev, handle, post: b.post || "", topic: b.topic || "", text: String(b.text || "").slice(0, 500) })}) as n`)[0].n;
    if (!fresh) return J({ ok: true, duplicate: true });
    /* 9.93.0: every captured like / follow / comment / story reply is a new lead (tag new_lead) with its trigger opener as a draft */
    const r = (await sql`select public._smm_trigger_lead(${ws}::uuid, ${ev}, ${plat}, '', ${handle}, ${String(b.text || "").slice(0, 1000)}, ${String(b.comment || b.post || "").slice(0, 200)}, ${String(b.topic || "").slice(0, 120)}) as r`)[0].r;
    const lid = r.lead;
    if (b.name) await sql`update public.smm_leads set display_name = ${String(b.name).slice(0, 80)} where id = ${lid}::uuid and display_name = ''`;
    if (!r.draft && (ev === "like" || ev === "follow")) {
      const a = await automation(sql, ws, ev + "_draft");
      if (a && a.enabled) { const ab = (await sql`select public._smm_variant(${ws}::uuid, 'opener', null, ${lid}::uuid) as v`)[0].v; await sql`select public._smm_draft(${ws}::uuid, ${lid}::uuid, 'opener', ${(ab && ab.text) || a.config.template || ""}, ${"New " + ev + (b.topic ? " on " + String(b.topic).slice(0, 60) : "")}, ${(ab && ab.test) || null}::uuid, ${(ab && ab.variant) || null})`; }
    }
    return J({ ok: true, lead: lid, fresh: r.fresh, drafted: !!r.draft });
  }
  /* everything else: a signed-in member with a role in the workspace */
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  let b = {}; try { b = await req.json(); } catch (e) { b = {}; }
  const uid = await uidOf(ctx, req); if (!uid) return J({ ok: false, error: "sign_in" }, 401);
  const ws = String(b.ws || ""), role = await roleOf(sql, uid, ws);
  if (!role) return J({ ok: false, error: "not_allowed" }, 403);
  const need = { "/smm/connect": 3, "/smm/sync": 2, "/smm/send": 2, "/smm/ai": 2, "/smm/sync_dms": 2, "/smm/corpus": 2, "/smm/challenger": 2, "/smm/content/ig": 2, "/smm/content/tt": 2, "/smm/content/check": 2 }[path] || 3;
  if (role < need) return J({ ok: false, error: "not_allowed" }, 403);
  if (path === "/smm/connect") {
    if (b.platform === "tiktok") {
      if (!ttReady(env)) return J({ ok: false, error: "TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET are not set on the social function yet.", check: await ttChecked(env, F, true) });
      /* 9.95.0: prove the key + secret first; a wrong pair would only show TikTok's "client_key" page */
      const chk = await ttChecked(env, F, true);
      if (chk.credentials_ok === false) { await log(sql, ws, "error", null, "TikTok connect stopped before the login: " + chk.error, { check: chk }); return J({ ok: false, error: chk.error, check: chk }); }
      return J({ ok: true, login: "tiktok", mode: chk.mode, check: chk, url: ttAuthUrl(env, await wsState(env, "tiktok", ws), { basic: !!b.basic }) });
    }
    if (b.platform === "tiktok_check") return J({ ok: true, check: await ttChecked(env, F, true) });
    if (b.platform !== "instagram") return J({ ok: false, error: "This platform has no DM API for this app yet: keep it as a manual account (stats by hand, leads by import)." });
    if (!env.IG_APP_ID || !env.IG_APP_SECRET) return J({ ok: false, error: "IG_APP_ID / IG_APP_SECRET are not set on the social function yet." });
    const redirect = String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social/smm/callback/instagram";
    if (fbMode(env)) {
      const chk = await appCheck(env, F); if (!chk.ok) return J({ ok: false, error: chk.error });
      return J({ ok: true, login: "facebook", url: fbDialog(env, redirect, await wsState(env, "instagram", ws)) });
    }
    return J({ ok: true, url: "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({ client_id: env.IG_APP_ID, redirect_uri: redirect, response_type: "code", scope: IG_SMM_SCOPES, state: await wsState(env, "instagram", ws) }).toString() });
  }
  if (path === "/smm/corpus") return J(await runCorpus(ctx, ws, uid, b));
  if (path === "/smm/sync" && b.platform === "tiktok") return J(await syncTt(ctx, ws));
  if (path === "/smm/sync") return J(await syncIg(ctx, ws));
  if (path === "/smm/sync_dms") return J(await syncDms(ctx, ws, b));
  if (path === "/smm/challenger") return J(await challenger(ctx, ws, b));
  if (path === "/smm/content/ig") return J(await contentIg(ctx, ws, b));
  if (path === "/smm/content/tt") return J(await contentTt(ctx, ws, b));
  if (path === "/smm/content/check") return J(await contentStep(ctx, ws, String(b.id || "")));
  if (path === "/smm/send") {
    const d = (await sql`select d.*, l.ext_user_id, l.last_in_at, l.handle, l.platform from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.id = ${String(b.draft || "")}::uuid and d.workspace_id = ${ws}::uuid`)[0];
    if (!d) return J({ ok: false, error: "not_found" });
    if (d.status !== "pending") return J({ ok: false, error: "done" });
    return J(await sendDraft(ctx, ws, uid, d, String(b.text || d.body || "").slice(0, 1000)));
  }
  if (path === "/smm/bulk/run") return J(await bulkRun(ctx, ws, uid, b));
  if (path === "/smm/ai") {
    const ai = await aiKey(sql, ws); if (!ai) return J({ ok: false, error: "no_key" });
    const act = String(b.action || "");
    if (act === "test") {
      const m = await aiModels(F, ai);
      if (!m.ok) { await sql`update public.smm_ai set last_error = ${m.error}, validated_at = null where workspace_id = ${ws}::uuid`; return J({ ok: false, error: m.error }); }
      const model = ai.model && m.models.indexOf(ai.model) >= 0 ? ai.model : (m.models.find((x) => /sonnet|gpt-4o-mini|flash/.test(x)) || m.models[0] || ai.model);
      const r = await aiCall(F, Object.assign({}, ai, { model }), "Answer with one word.", "Say OK.", 20);
      await sql`update public.smm_ai set model = ${model || ""}, validated_at = ${r.ok ? new Date().toISOString() : null}, last_error = ${r.ok ? null : r.error} where workspace_id = ${ws}::uuid`;
      await log(sql, ws, "ai", null, r.ok ? "AI key works (" + model + ")" : "AI key test failed: " + r.error, {});
      return J({ ok: r.ok, model, models: m.models.slice(0, 40), error: r.ok ? null : r.error });
    }
    if (act === "rephrase") {
      const r = await aiCall(F, ai, SYS_DM, "Rewrite this DM" + (b.goal ? " (" + String(b.goal).slice(0, 200) + ")" : "") + ":\n\n" + String(b.text || "").slice(0, 1500), 400);
      await log(sql, ws, "ai", null, r.ok ? "Draft rephrased" : "Rephrase failed: " + r.error, {}); return J(r);
    }
    if (act === "analyze") {
      /* smm_analysis checks the caller's role through auth.uid(): run it as the signed-in member */
      const days = Math.max(7, Math.min(365, Number(b.days) || 60));
      const an = await sql.begin(async (t) => { await t`select set_config('request.jwt.claims', ${JSON.stringify({ sub: uid, role: "authenticated" })}, true)`; return (await t`select public.smm_analysis(${ws}::uuid, ${days}) as a`)[0].a; });
      if (!an || an.ok === false) return J({ ok: false, error: (an && an.error) || "analysis" });
      const st = await sql`select n, name, script, followup from public.smm_stages where workspace_id = ${ws}::uuid order by n`;
      const rules = diagnose(an);
      const facts = { funnel: an.funnel, objections: an.objections, objection_stage: an.objection_stage, by_source: an.by_source, rules, scripts: st,
        samples: (an.samples || []).slice(0, 60).map((x) => ({ stage: x.stage, dir: x.dir, body: scrub(x.body) })) };
      const r = await aiCall(F, ai, "You are a DM sales coach for a chess coaching business. Use only the numbers and messages given. Be concrete and short.",
        "Here are the DM pipeline numbers, the scripts per step and anonymised recent messages (JSON):\n" + JSON.stringify(facts).slice(0, 24000) +
        "\n\nAnswer in this format:\n1. What works (2-3 bullets, with the numbers)\n2. What does not work (2-3 bullets, with the numbers)\n3. The step to fix first and why\n4. A rewrite of that step's message (and of the opener if its reply rate is under 30%)\n5. How to answer the most common objection", 1400);
      await log(sql, ws, "ai", null, r.ok ? "Script analysis written" : "Analysis failed: " + r.error, {});
      return J(Object.assign({ rules }, r));
    }
    if (act === "draft") {
      const L = await sql`select l.*, (select coalesce(json_agg(json_build_object('dir', dir, 'body', left(body, 400)) order by at), '[]') from (select * from public.smm_messages where lead_id = l.id order by at desc limit 12) m) as msgs,
        (select name from public.smm_stages where workspace_id = l.workspace_id and n = l.stage) as stage_name, (select script from public.smm_stages where workspace_id = l.workspace_id and n = l.stage) as script
        from public.smm_leads l where l.id = ${String(b.lead || "")}::uuid and l.workspace_id = ${ws}::uuid`;
      if (!L.length) return J({ ok: false, error: "not_found" });
      const l = L[0];
      const r = await aiCall(F, ai, SYS_DM, "The lead is at step " + l.stage + " (" + (l.stage_name || "") + "). Intents: " + (l.intents || []).join(", ") + ". The step's script: " + (l.script || "-") +
        "\nThe conversation, oldest first (anonymised):\n" + (l.msgs || []).reverse().map((m) => (m.dir === "in" ? "Them: " : "Me: ") + scrub(m.body)).join("\n") + "\n\nWrite the next message I should send.", 400);
      await log(sql, ws, "ai", l.id, r.ok ? "Next message drafted" : "Draft failed: " + r.error, {}); return J(r);
    }
    return J({ ok: false, error: "action" });
  }
  return J({ ok: false, error: "route" }, 404);
}

/* ---------------- 9.89.0: Sync All DMs (Instagram conversations API, resumable) ---------------- */
/* Instagram gives the conversations of a professional account and, per conversation, the details of its most recent messages
   (Meta keeps older ones out of the API): older history comes in through "Import DM export". One call works ~20 s, keeps its
   cursor in smm_sync, and the app calls again until `done`. Every message goes through _smm_ingest_thread: deduplicated by its
   Instagram id, by a content hash and by "same text, same side, within 2 minutes", so a re-sync never doubles anything. */
export function convToThread(c, me) {
  const mine = (x) => !!x && (String(x.id || "") === String(me.igId || "") || (!!me.username && x.username === me.username));
  const parts = ((c.participants && c.participants.data) || []).filter((p) => !mine(p));
  const msgs = (c.messages && c.messages.data) || [];
  let other = parts[0] || null;
  if (!other) for (const m of msgs) { const x = mine(m.from) ? ((m.to && m.to.data) || [])[0] : m.from; if (x && !mine(x)) { other = x; break; } }
  return { ext: String((other && other.id) || ""), handle: String((other && other.username) || ""),
    messages: msgs.filter((m) => m && m.created_time).map((m) => ({ id: String(m.id || ""), at: m.created_time, dir: mine(m.from) ? "out" : "in", body: String(m.message || (m.attachments ? "[attachment]" : "")).slice(0, 4000) })) };
}
/* our own side of the conversations: the stored account id / username, or else the one participant present in every conversation */
export function whoAmI(convs, tk) {
  const parts = (c) => (c.participants && c.participants.data) || [];
  if (convs.some((c) => parts(c).some((p) => String(p.id) === String(tk.igId || "") || (!!tk.username && p.username === tk.username)))) return tk;
  if (convs.length < 2) return null;
  const n = new Map();
  for (const c of convs) for (const id of new Set(parts(c).map((p) => String(p.id)))) n.set(id, (n.get(id) || 0) + 1);
  const all = [...n].filter(([, k]) => k === convs.length).map(([id]) => id);
  if (all.length !== 1) return null;
  const p = convs.map((c) => parts(c).find((x) => String(x.id) === all[0])).find(Boolean) || {};
  return { igId: all[0], username: p.username || "", token: tk.token };
}
export async function syncDms(ctx, ws, b) {
  const { sql } = ctx, F = ctx.fetch || fetch, t0 = Date.now(), budget = Number(ctx.syncBudgetMs || 20000);
  const tk = await igToken(sql, ws);
  if (!tk) return { ok: false, error: "Instagram is not connected for this workspace. Connect it in Accounts & AI, or use Import DM export." };
  let job = b.job ? (await sql`select * from public.smm_sync where id = ${String(b.job)}::uuid and workspace_id = ${ws}::uuid`)[0] : null;
  if (!job) job = (await sql`insert into public.smm_sync (workspace_id, platform, kind, label) values (${ws}::uuid, 'instagram', 'api', 'Instagram DMs (API)') returning *`)[0];
  if (job.status !== "running") return { ok: true, done: true, job };
  let cursor = job.cursor || null, threads = 0, msgs = 0, added = 0, dup = 0, nl = 0, err = null, done = false, me = null;
  while (Date.now() - t0 < budget) {
    const q = { platform: "instagram", fields: "id,updated_time,participants,messages.limit(50){id,created_time,from,to,message,attachments}", limit: "10", access_token: tk.token };
    if (cursor) q.after = cursor;
    const r = await jfetch(F, hostOf(tk) + "/" + dmNode(tk) + "/conversations?" + new URLSearchParams(q), {}, 15000);
    if (!r.ok) { err = errOf(r); break; }
    const convs = (r.data && r.data.data) || [];
    if (!me) me = whoAmI(convs, tk);
    for (const c of convs) {
      const th = convToThread(c, me || tk);
      if (!th.ext && !th.handle) continue;
      const res = (await sql`select public._smm_ingest_thread(${ws}::uuid, 'instagram', ${th.ext}, ${th.handle}, '', 'dm_sync', ${sql.json(th.messages)}, 'api') as r`)[0].r || {};
      threads++; msgs += th.messages.length; added += Number(res.added || 0); dup += Number(res.duplicates || 0); if (res.new) nl++;
    }
    const pg = r.data && r.data.paging;
    cursor = pg && pg.next && pg.cursors && pg.cursors.after ? pg.cursors.after : null;
    if (!cursor) { done = true; break; }
  }
  job = (await sql`update public.smm_sync set cursor = ${cursor}, threads = threads + ${threads}, messages = messages + ${msgs}, added = added + ${added}, duplicates = duplicates + ${dup}, new_leads = new_leads + ${nl},
      status = ${err ? "error" : done ? "done" : "running"}, last_error = ${err}, finished_at = ${err || done ? new Date().toISOString() : null} where id = ${job.id}::uuid returning *`)[0];
  if (err || done) await log(sql, ws, err ? "error" : "sync", null, err ? "DM sync stopped: " + err : "DM sync done: " + job.added + " messages added, " + job.duplicates + " already known, " + job.new_leads + " new leads", { job: job.id });
  return { ok: !err, done: done || !!err, error: err, job };
}

/* ---------------- 9.89.0: Full DM Corpus Analysis + the next challenger ---------------- */
export async function loadCorpus(sql, ws, days) {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const messages = await sql`select lead_id, dir, body, at, stage, automated, variant from public.smm_messages where workspace_id = ${ws}::uuid and at > ${since} order by at limit 60000`;
  const ids = [...new Set(messages.map((m) => m.lead_id))];
  const leads = ids.length ? await sql`select id, source, stage, max_stage, outcome, display_name, handle, opener_at, first_reply_at, won_at, created_at, abtest_id, variant from public.smm_leads where id in ${sql(ids)}` : [];
  const hist = ids.length ? await sql`select lead_id, from_stage, to_stage, outcome, at from public.smm_stage_hist where workspace_id = ${ws}::uuid and lead_id in ${sql(ids)}` : [];
  const stages = await sql`select n, name, script, followup, timer_minutes from public.smm_stages where workspace_id = ${ws}::uuid order by n`;
  const settings = await settingsOf(sql, ws);
  return { leads, messages, hist, stages, settings, now: Date.now() };
}
export async function runCorpus(ctx, ws, uid, b) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const days = Math.max(7, Math.min(3650, Number(b.days) || 365));
  const data = await loadCorpus(sql, ws, days);
  const metrics = corpus(data), ins = insights(metrics);
  let aiText = null, aiModel = null, note = null, test = null, prop = null, tg = null;
  const wantAi = !!b.ai;
  let ai = null;
  if (wantAi) {
    ai = await aiKey(sql, ws);
    if (!ai) note = "No AI key: the findings and the challenger come from the rules.";
    else if (Number((await sql`select count(*) as n from public.smm_snapshots where workspace_id = ${ws}::uuid and ai_model is not null and created_at > now() - interval '1 day'`)[0].n) >= Number(ctx.aiDailyRuns || 10)) { ai = null; note = "AI limit of 10 runs a day reached: the rules are used."; }
  }
  if (b.generate) {
    const busy = await sql`select target, stage from public.smm_abtests where workspace_id = ${ws}::uuid and status in ('running', 'proposed')`;
    tg = pickTarget(metrics, data.stages, busy);
    if (!tg) note = "Every step already has a running or proposed test. Finish one first.";
    else {
      const champ = (await sql`select public._smm_champion(${ws}::uuid, ${tg.target}, ${tg.stage}) as t`)[0].t || "";
      if (!String(champ).trim()) note = "That step has no script yet: write one in Steps & timers first.";
      else {
        if (ai) {
          const p = aiPrompt(metrics, ins, tg, champ, data.stages);
          const r = await aiCall(F, ai, p.system, p.user, 1200);
          if (r.ok) { prop = parseAi(r.text, champ); aiModel = ai.model || ai.provider; if (prop) aiText = prop.insights.join("\n"); else note = "The AI answer did not pass the checks (placeholders, length, JSON): the rules wrote the challenger."; }
          else note = "AI: " + r.error + " (the rules wrote the challenger)";
        }
        if (!prop) prop = ruleChallenger(tg, champ, metrics, data.settings);
        const stageName = tg.target === "opener" ? "Opener" : "Step " + tg.stage;
        const hyp = Object.assign({ bottleneck: tg.reason, metric: tg.metric, baseline: tg.baseline, n: tg.n }, prop.hypothesis || {});
        test = (await sql`insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, split, status, kind, hypothesis, proposed_by)
          values (${ws}::uuid, ${"Challenger: " + stageName + " (" + new Date().toISOString().slice(0, 10) + ")"}, ${tg.target}, ${tg.stage}, ${champ}, ${prop.text}, 0.5, 'proposed', 'challenger', ${sql.json(hyp)}, ${prop.proposed_by}) returning *`)[0];
      }
    }
  } else if (ai) {
    const p = aiPrompt(metrics, ins, { target: "opener", stage: null, metric: "reply", baseline: metrics.totals.reply_rate, reason: "overall review" }, "(no challenger asked)", data.stages);
    const r = await aiCall(F, ai, p.system, p.user.replace(/Return exactly this JSON[\s\S]*$/, "Return JSON {\"insights\": [up to 5 short findings about what works, what fails and why, with numbers]}"), 700);
    if (r.ok) { try { const o = JSON.parse(r.text.slice(r.text.indexOf("{"), r.text.lastIndexOf("}") + 1)); aiText = (o.insights || []).slice(0, 5).map((x) => String(x).slice(0, 300)).join("\n"); aiModel = ai.model || ai.provider; } catch (e) { note = "The AI answer was not JSON."; } }
    else note = "AI: " + r.error;
  }
  const snap = (await sql`insert into public.smm_snapshots (workspace_id, created_by, days, metrics, insights, ai_text, ai_model, challenger_id)
    values (${ws}::uuid, ${uid}::uuid, ${days}, ${sql.json(metrics)}, ${sql.json(ins)}, ${aiText}, ${aiModel}, ${test ? test.id : null}) returning id, created_at`)[0];
  if (test) await sql`update public.smm_abtests set snapshot_id = ${snap.id}::uuid where id = ${test.id}::uuid`;
  await log(sql, ws, "analysis", null, "DM corpus analysed: " + metrics.totals.threads + " threads, " + metrics.totals.messages + " messages" + (test ? "; challenger proposed for " + (tg.target === "opener" ? "the opener" : "step " + tg.stage) + " (" + test.proposed_by + ")" : ""), { snapshot: snap.id, ai: !!aiModel });
  return { ok: true, snapshot: { id: snap.id, created_at: snap.created_at, days, metrics, insights: ins, ai_text: aiText, ai_model: aiModel }, challenger: test, target: tg, note };
}

/* long-lived Instagram tokens last 60 days: refresh the ones with less than 10 days left */
export async function syncIg(ctx, ws, auto) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const tk = await igToken(sql, ws);
  if (!tk) { await log(sql, ws, "sync", null, "Sync skipped: Instagram is not connected", {}); return { ok: false, error: "not_connected" }; }
  const fb = isFb(tk), H = hostOf(tk), node = fb ? String(tk.igId || "") : "me";
  const me = await jfetch(F, H + "/" + node + "?" + new URLSearchParams({ fields: (fb ? "id" : "user_id") + ",username,followers_count,follows_count,media_count", access_token: tk.token }));
  const med = await jfetch(F, H + "/" + node + "/media?" + new URLSearchParams({ fields: "id,caption,permalink,timestamp,like_count,comments_count,media_product_type", limit: "30", access_token: tk.token }));
  const err = !me.ok ? errOf(me) : !med.ok ? errOf(med) : null;
  if (me.ok) await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, status, stats, last_sync_at, last_error, connected_at) values (${ws}::uuid, 'instagram', ${String(me.data.user_id || me.data.id || tk.igId || "")}, ${String(me.data.username || "")}, 'connected', ${sql.json(me.data)}, now(), ${err}, now())
    on conflict (workspace_id, platform) do update set stats = excluded.stats, username = excluded.username, last_sync_at = now(), last_error = ${err}, status = 'connected', external_id = case when smm_accounts.external_id = '' then excluded.external_id else smm_accounts.external_id end, updated_at = now()`;
  else await sql`update public.smm_accounts set last_error = ${err}, status = ${auto ? 'connected' : 'error'}, last_sync_at = ${auto ? new Date().toISOString() : null}::timestamptz, updated_at = now() where workspace_id = ${ws}::uuid and platform = 'instagram'`;   /* 9.93.0: an automatic sync never takes the account offline (webhooks keep finding it) */
  let n = 0, nv = 0;
  for (const p of (med.ok && med.data && med.data.data) || []) {
    await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, permalink, posted_at, likes, comments, synced_at) values (${ws}::uuid, 'instagram', ${String(p.id)}, ${String(p.caption || "").slice(0, 2000)}, ${String(p.permalink || "")}, ${p.timestamp || null}, ${p.like_count == null ? null : Number(p.like_count)}, ${p.comments_count == null ? null : Number(p.comments_count)}, now())
      on conflict (workspace_id, platform, post_id) do update set caption = excluded.caption, likes = excluded.likes, comments = excluded.comments, synced_at = now()`; n++;
    /* 9.93.0: views per post (Instagram's "views" insight, best effort; posts of the last 60 days, at most 25 a run) */
    if (nv < 25 && p.timestamp && Date.parse(p.timestamp) > Date.now() - 60 * 864e5) {
      const ins = await jfetch(F, H + "/" + encodeURIComponent(String(p.id)) + "/insights?" + new URLSearchParams({ metric: "views", access_token: tk.token }));
      const val = ins.ok && ins.data && ins.data.data && ins.data.data[0] && (ins.data.data[0].values ? ins.data.data[0].values[0].value : ins.data.data[0].total_value && ins.data.data[0].total_value.value);
      if (val != null && !isNaN(Number(val))) { await sql`update public.smm_posts set views = ${Number(val)} where workspace_id = ${ws}::uuid and platform = 'instagram' and post_id = ${String(p.id)}`; nv++; }
    }
  }
  await log(sql, ws, err ? "error" : "sync", null, err ? "Sync: " + err : "Synced profile and " + n + " posts", {});
  return { ok: !err, error: err, posts: n, views: nv, stats: me.ok ? me.data : null };
}

export async function syncTt(ctx, ws) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const a = (await sql`select a.id, t.access_token, t.refresh_token, t.expires_at from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok' and a.status in ('connected', 'error')`)[0];
  if (!a) return { ok: false, error: "not_connected" };
  /* 9.95.0: an access token lives 24 h: refresh it first when it ran out (or TikTok says it did), then sync once more */
  const renew = async () => { if (!a.refresh_token) return false; const t = await ttRefresh(ctx.env || {}, F, a.refresh_token);
    if (!t.ok) { await sql`update public.smm_accounts set last_error = ${t.error}, status = 'error', updated_at = now() where id = ${a.id}::uuid`; return false; }
    await sql`update public.smm_tokens set access_token = ${t.token}, expires_at = ${t.expires}, refresh_token = ${t.refresh}, refresh_expires_at = ${t.refreshExpires}, updated_at = now() where account_id = ${a.id}::uuid`;
    await sql`update public.smm_accounts set status = 'connected', updated_at = now() where id = ${a.id}::uuid`; a.access_token = t.token; return true; };
  if (a.expires_at && Date.parse(a.expires_at) < Date.now() + 60000) await renew();
  let r = await ttSync(F, a.access_token);
  if (r.expired && (await renew())) r = await ttSync(F, a.access_token);
  if (r.user) await sql`update public.smm_accounts set stats = ${sql.json(r.user)}, username = coalesce(nullif(${String(r.user.username || r.user.display_name || "")}, ''), username), last_sync_at = now(), last_error = ${r.error}, updated_at = now() where id = ${a.id}::uuid`;
  else await sql`update public.smm_accounts set last_error = ${r.error}, updated_at = now() where id = ${a.id}::uuid`;
  for (const v of r.videos) await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, permalink, posted_at, likes, comments, views, synced_at) values (${ws}::uuid, 'tiktok', ${v.id}, ${v.caption}, ${v.permalink}, ${v.posted_at}, ${v.likes}, ${v.comments}, ${v.views}, now())
    on conflict (workspace_id, platform, post_id) do update set caption = excluded.caption, likes = excluded.likes, comments = excluded.comments, views = excluded.views, synced_at = now()`;
  await log(sql, ws, r.error ? "error" : "sync", null, r.error ? "TikTok sync: " + r.error : "TikTok: profile and " + r.videos.length + " videos synced", {});
  return { ok: !r.error, error: r.error, posts: r.videos.length, stats: r.user };
}

/* ---------------- 9.93.0: "Generate B (Challenger)": the AI on the workspace's own key, or the rules ---------------- */
export async function challenger(ctx, ws, b) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const champ = String(b.champion || "").slice(0, 1500).trim(), goal = String(b.goal || "").slice(0, 400).trim(), target = ["opener", "stage", "followup", "trigger"].indexOf(b.target) >= 0 ? b.target : "stage";
  const stage = Math.max(1, Math.min(12, Number(b.stage) || 1));
  if (!champ) return { ok: false, error: "Write the champion first: the challenger is a new version of it." };
  /* the style: our own last sent messages (anonymised) */
  let style = []; try { style = (await sql`select body from public.smm_messages where workspace_id = ${ws}::uuid and dir = 'out' and length(body) between 20 and 400 order by at desc limit 12`).map((x) => scrub(x.body)); } catch (e) { style = []; }
  const ai = await aiKey(sql, ws).catch(() => null);
  if (ai) {
    const r = await aiCall(F, ai, SYS_DM + " Answer with ONLY the new message, no quotes, no comments.",
      "Write a CHALLENGER (version B) for an A/B test of this " + (target === "opener" || target === "trigger" ? "first message" : target === "followup" ? "follow-up after silence" : "message at step " + stage) +
      ".\nThe goal of this step: " + (goal || "move the talk one step forward") + (b.trigger ? "\nTrigger: " + String(b.trigger).slice(0, 40) : "") +
      "\nThe champion (version A):\n" + champ + "\n\nMy writing style (my last messages, anonymised):\n" + style.map((x) => "- " + x).join("\n") +
      "\n\nRules: same goal, my style, keep every {placeholder} the champion uses, change ONE clear thing (the hook, the question or the length) so the test teaches something, max 3 sentences, end on one easy question.", 300);
    if (r.ok && r.text && r.text.trim() && r.text.trim() !== champ) {
      const text = r.text.trim().replace(/^["“]|["”]$/g, "").slice(0, 1000);
      const missing = (champ.match(/\{[a-z_]+\}/g) || []).filter((ph) => text.indexOf(ph) < 0);
      if (!missing.length || missing.every((ph) => ph === "{first_name}")) { await log(sql, ws, "ai", null, "Challenger written for " + target, {}); return { ok: true, text, by: "ai" }; }
    }
  }
  const rc = ruleChallenger({ target: target === "trigger" ? "opener" : target, stage, reason: "the button", baseline: null, metric: "reply" }, champ, {}, {});
  const t2 = rc && rc.text && rc.text !== champ ? rc.text : null;
  if (!t2) return { ok: false, error: "No new version found: the champion already follows the rules (one question, short, their name). Write B by hand or add an AI key." };
  return { ok: true, text: t2, by: "rules", why: rc.hypothesis && rc.hypothesis.principle || "" };
}

/* ---------------- 9.93.0: content concepts: Instagram publish / schedule, TikTok draft ---------------- */
async function videoOf(ctx, c) {
  if (c.video_url && /^https:\/\//.test(c.video_url)) return c.video_url;
  if (!c.library_id) return null;
  const { sql, env } = ctx, F = ctx.fetch || fetch;
  let row = []; try { row = await sql`select path from arena.lc35_content where id::text = ${String(c.library_id)}`; } catch (e) { row = []; }
  if (!row.length || !row[0].path) return null;
  const base = String(env.SUPABASE_URL || "").replace(/\/+$/, "");
  const r = await jfetch(F, base + "/storage/v1/object/sign/creator-content/" + String(row[0].path).split("/").map(encodeURIComponent).join("/"),
    { method: "POST", headers: { Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, apikey: env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
  const u = r.data && (r.data.signedURL || r.data.signedUrl);
  return r.ok && u ? base + "/storage/v1" + (u.charAt(0) === "/" ? u : "/" + u) : null;
}
const igSet = (sql, id, o) => sql`update public.smm_content set ig = ${sql.json(o)}, updated_at = now() where id = ${id}::uuid`;
const ttSet = (sql, id, o) => sql`update public.smm_content set tt = ${sql.json(o)}, updated_at = now() where id = ${id}::uuid`;
export async function contentIg(ctx, ws, b) {
  const { sql } = ctx;
  const c = (await sql`select * from public.smm_content where id = ${String(b.id || "")}::uuid and workspace_id = ${ws}::uuid`)[0];
  if (!c) return { ok: false, error: "not_found" };
  if (["container", "published"].indexOf((c.ig || {}).status) >= 0) return { ok: false, error: "Already " + c.ig.status + "." };
  const at = b.at ? Date.parse(b.at) : 0;
  if (b.at && (!at || at < Date.now() - 60e3)) return { ok: false, error: "Pick a time in the future." };
  if (at && at > Date.now() + 75 * 864e5) return { ok: false, error: "At most 75 days ahead." };
  if (!(await videoOf(ctx, c))) return { ok: false, manual: true, error: "This concept has no video address Instagram can fetch: add an https link or a Creator Studio clip, or post it in the app yourself (Copy caption & open)." };
  if (!(await igToken(sql, ws))) return { ok: false, manual: true, error: "Instagram is not connected for this workspace: Copy caption & open, and post it in the app." };
  if (at && at > Date.now() + 90e3) { await igSet(sql, c.id, { status: "scheduled", at: new Date(at).toISOString(), tries: 0 }); await log(sql, ws, "setting", null, "Scheduled for Instagram: " + (c.title || c.caption).slice(0, 80) + " at " + new Date(at).toISOString(), {}); return { ok: true, scheduled: true, at: new Date(at).toISOString() }; }
  await igSet(sql, c.id, { status: "scheduled", at: new Date().toISOString(), tries: 0 });
  return contentStep(ctx, ws, c.id, 20000);
}
/* one step of the Instagram publish: scheduled and due -> container; container -> (FINISHED) media_publish. waitMs polls a while for a quick answer */
export async function contentStep(ctx, ws, id, waitMs) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const c = (await sql`select * from public.smm_content where id = ${id}::uuid and workspace_id = ${ws}::uuid`)[0];
  if (!c) return { ok: false, error: "not_found" };
  const ig = c.ig || {}, tk = await igToken(sql, ws);
  if (!tk) { await igSet(sql, c.id, Object.assign({}, ig, { status: "error", error: "Instagram is not connected" })); return { ok: false, error: "Instagram is not connected" }; }
  const H = hostOf(tk), node = isFb(tk) ? String(tk.igId || "") : (tk.igId || "me");
  if (ig.status === "scheduled") {
    if (ig.at && Date.parse(ig.at) > Date.now() + 30e3) return { ok: true, scheduled: true, at: ig.at };
    const url = await videoOf(ctx, c);
    if (!url) { await igSet(sql, c.id, Object.assign({}, ig, { status: "error", error: "no video" })); return { ok: false, error: "no video" }; }
    const r = await jfetch(F, H + "/" + node + "/media", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ media_type: "REELS", video_url: url, caption: String(c.caption || "").slice(0, 2200), share_to_feed: "true", access_token: tk.token }).toString() });
    if (!r.ok || !r.data || !r.data.id) { const e = errOf(r); await igSet(sql, c.id, Object.assign({}, ig, { status: "error", error: e })); await log(sql, ws, "error", null, "Instagram container: " + e, { content: c.id }); return { ok: false, manual: true, error: "Instagram refused: " + e }; }
    Object.assign(ig, { status: "container", container_id: String(r.data.id), started: new Date().toISOString() });
    await igSet(sql, c.id, ig);
  }
  if (ig.status !== "container") return { ok: true, status: ig.status, ig };
  const t0 = Date.now();
  for (;;) {
    const st = await jfetch(F, H + "/" + ig.container_id + "?" + new URLSearchParams({ fields: "status_code,status", access_token: tk.token }));
    const code = st.data && st.data.status_code;
    if (code === "ERROR" || code === "EXPIRED") { const e = "processing " + code + (st.data.status ? ": " + st.data.status : ""); await igSet(sql, c.id, Object.assign({}, ig, { status: "error", error: e })); await log(sql, ws, "error", null, "Instagram: " + e, { content: c.id }); return { ok: false, error: e }; }
    if (code === "FINISHED") break;
    if (!waitMs || Date.now() - t0 > waitMs) return { ok: true, status: "container", note: "Instagram is still processing the video: it is published automatically within 15 minutes." };
    await new Promise((res) => setTimeout(res, 3000));
  }
  const p = await jfetch(F, H + "/" + node + "/media_publish", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: ig.container_id, access_token: tk.token }).toString() });
  if (!p.ok || !p.data || !p.data.id) { const e = errOf(p); await igSet(sql, c.id, Object.assign({}, ig, { status: "error", error: "publish: " + e })); return { ok: false, error: "publish: " + e }; }
  let link = ""; try { const m = await jfetch(F, H + "/" + p.data.id + "?" + new URLSearchParams({ fields: "permalink", access_token: tk.token })); link = (m.data && m.data.permalink) || ""; } catch (e) {}
  await igSet(sql, c.id, { status: "published", at: new Date().toISOString(), media_id: String(p.data.id), permalink: link });
  try { await sql`insert into public.smm_posts (workspace_id, platform, post_id, caption, permalink, posted_at, synced_at) values (${ws}::uuid, 'instagram', ${String(p.data.id)}, ${String(c.caption || "").slice(0, 2000)}, ${link}, now(), now()) on conflict (workspace_id, platform, post_id) do nothing`; } catch (e) {}
  await log(sql, ws, "sent", null, "Published on Instagram: " + (c.title || c.caption).slice(0, 80), { content: c.id, media: p.data.id });
  return { ok: true, status: "published", permalink: link };
}
/* TikTok: the video goes to the creator's TikTok inbox as a draft (Content Posting API, video.upload); they finish and post it in TikTok */
export async function contentTt(ctx, ws, b) {
  const { sql } = ctx, F = ctx.fetch || fetch;
  const c = (await sql`select * from public.smm_content where id = ${String(b.id || "")}::uuid and workspace_id = ${ws}::uuid`)[0];
  if (!c) return { ok: false, error: "not_found" };
  const a = (await sql`select a.id, a.scopes, t.access_token from public.smm_accounts a join public.smm_tokens t on t.account_id = a.id where a.workspace_id = ${ws}::uuid and a.platform = 'tiktok' and a.status = 'connected'`)[0];
  if (!a) return { ok: false, manual: true, error: "TikTok is not connected for this workspace: download the video, then upload it in TikTok yourself." };
  if (!ttHas(a.scopes, "video.upload")) return { ok: false, manual: true, error: "Your TikTok connection has no video.upload permission: it is off by default. Once TikTok approved the Content Posting API for the app, add video.upload to the secret TIKTOK_EXTRA_SCOPES and press Connect TikTok again (Accounts & AI). Until then: Copy caption & open." };
  const url = await videoOf(ctx, c); if (!url) return { ok: false, manual: true, error: "This concept has no video: add an https link or a Creator Studio clip." };
  const vid = await F(url); if (!vid.ok) { await ttSet(sql, c.id, { status: "error", error: "video download " + vid.status }); return { ok: false, error: "The video could not be downloaded (" + vid.status + ")." }; }
  const bytes = new Uint8Array(await vid.arrayBuffer()), size = bytes.length;
  if (size > 64 * 1024 * 1024) return { ok: false, manual: true, error: "The video is over 64 MB: upload it in TikTok yourself." };
  const init = await jfetch(F, "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/", { method: "POST", headers: { Authorization: "Bearer " + a.access_token, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: size, total_chunk_count: 1 } }) });
  const d = init.data && init.data.data;
  if (!init.ok || !d || !d.upload_url) { const e = (init.data && init.data.error && (init.data.error.message || init.data.error.code)) || ("HTTP " + init.status); await ttSet(sql, c.id, { status: "error", error: e }); await log(sql, ws, "error", null, "TikTok draft: " + e, { content: c.id }); return { ok: false, manual: true, error: "TikTok refused: " + e }; }
  const put = await F(d.upload_url, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Length": String(size), "Content-Range": "bytes 0-" + (size - 1) + "/" + size }, body: bytes });
  if (!put.ok) { await ttSet(sql, c.id, { status: "error", error: "upload " + put.status }); return { ok: false, error: "The upload to TikTok failed (" + put.status + ")." }; }
  await ttSet(sql, c.id, { status: "draft", at: new Date().toISOString(), publish_id: String(d.publish_id || "") });
  await log(sql, ws, "sent", null, "Sent to the TikTok inbox as a draft: " + (c.title || c.caption).slice(0, 80), { content: c.id });
  return { ok: true, status: "draft", note: "Open TikTok: the video waits in your inbox (notifications). Add the caption there and post it." };
}

export async function cron(ctx) {
  const { sql } = ctx, F = ctx.fetch || fetch, out = [];
  let rows = []; try { rows = await sql`select t.account_id, t.access_token, a.page_id from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.platform = 'instagram' and t.expires_at < now() + interval '10 days' limit 50`; } catch (e) { return ["no_tables"]; }
  for (const t of rows) {
    if (isFb(t)) { out.push("page_token"); continue; }   /* a Page token does not expire: nothing to refresh */
    const r = await jfetch(F, "https://graph.instagram.com/refresh_access_token?" + new URLSearchParams({ grant_type: "ig_refresh_token", access_token: t.access_token }));
    if (r.ok && r.data && r.data.access_token) { await sql`update public.smm_tokens set access_token = ${r.data.access_token}, expires_at = ${new Date(Date.now() + Number(r.data.expires_in || 5184000) * 1000).toISOString()}, updated_at = now() where account_id = ${t.account_id}::uuid`; out.push("refreshed"); }
    else { await sql`update public.smm_accounts set last_error = ${"Token refresh: " + errOf(r)}, status = 'error' where id = ${t.account_id}::uuid`; out.push("error"); }
  }
  /* TikTok access tokens last 24 h: refresh the ones with less than 2 hours left (the refresh token lasts a year) */
  let tts = []; try { tts = await sql`select t.account_id, t.refresh_token from public.smm_tokens t join public.smm_accounts a on a.id = t.account_id where a.platform = 'tiktok' and t.refresh_token is not null and t.expires_at < now() + interval '2 hours' limit 50`; } catch (e) { tts = []; }
  for (const t of tts) {
    const r = await ttRefresh(ctx.env || {}, F, t.refresh_token);
    if (r.ok) { await sql`update public.smm_tokens set access_token = ${r.token}, expires_at = ${r.expires}, refresh_token = ${r.refresh}, refresh_expires_at = ${r.refreshExpires}, updated_at = now() where account_id = ${t.account_id}::uuid`; out.push("tiktok_refreshed"); }
    else { await sql`update public.smm_accounts set last_error = ${r.error}, status = 'error' where id = ${t.account_id}::uuid`; out.push("tiktok_error"); }
  }
  /* 9.93.0: content that is due (scheduled) or still processing on Instagram */
  let due = []; try { due = await sql`select id, workspace_id from public.smm_content where (ig->>'status' = 'scheduled' and coalesce((ig->>'at')::timestamptz, now()) <= now() + interval '1 minute') or ig->>'status' = 'container' order by updated_at limit 10`; } catch (e) { due = []; }
  for (const c of due) { try { const r = await contentStep(ctx, c.workspace_id, c.id, 0); out.push("content_" + (r.status || (r.ok ? "ok" : "error"))); } catch (e) { out.push("content_error"); } }
  /* 9.93.0: the numbers come in by themselves: posts + views and the DMs of every connected workspace, at most every 6 hours each */
  const budget0 = Date.now();
  let accs = []; try { accs = await sql`select workspace_id, platform from public.smm_accounts where status = 'connected' and platform in ('instagram', 'tiktok') and (last_sync_at is null or last_sync_at < now() - interval '6 hours') order by last_sync_at nulls first limit 4`; } catch (e) { accs = []; }
  for (const a of accs) {
    if (Date.now() - budget0 > 40000) break;
    try {
      if (a.platform === "tiktok") { const r = await syncTt(ctx, a.workspace_id); out.push("auto_tt_" + (r.ok ? "ok" : "error")); continue; }
      const r = await syncIg(ctx, a.workspace_id, true); out.push("auto_ig_" + (r.ok ? "ok" : "error"));
      const d = await syncDms(Object.assign({}, ctx, { syncBudgetMs: 8000 }), a.workspace_id, {}); out.push("auto_dms_" + (d.ok ? (d.done ? "done" : "more") : "error"));
    } catch (e) { out.push("auto_error"); }
  }
  return out;
}
