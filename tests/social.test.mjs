// LC114 (9.85.0): the social Edge Function with a fake database and fake Instagram / TikTok. Run: node tests/social.test.mjs
// Covers the OAuth state, the consent URLs, the post rows, the winner and the draft matching, Instagram's two-step reel publish,
// TikTok's draft upload to the inbox, the cron key and the owner check; 9.90.0 the Facebook Login consent URL.
import { makeState, checkState, authUrl, igPost, ttPost, winner, matchDrafts, publish, handle } from "../functions/social/social.js";
let pass = 0, fail = 0; const ok = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "srv", IG_APP_ID: "123", IG_APP_SECRET: "s", TIKTOK_CLIENT_KEY: "ck", TIKTOK_CLIENT_SECRET: "cs", SOCIAL_CRON_KEY: "cron-key-0123456789" };

const st = await makeState(env, "instagram");
ok("state checks", await checkState(env, "instagram", st));
ok("state for another platform fails", !(await checkState(env, "tiktok", st)));
ok("tampered state fails", !(await checkState(env, "instagram", st.slice(0, -2) + "xx")));
ok("old state fails", !(await checkState(env, "instagram", await makeState(env, "instagram", Date.now() - 20 * 60e3))));
const u1 = authUrl(env, "instagram", st), u2 = authUrl(env, "tiktok", "s");
ok("instagram consent url", /instagram\.com\/oauth\/authorize/.test(u1) && /instagram_business_content_publish/.test(decodeURIComponent(u1)) && /functions%2Fv1%2Fsocial%2Fcallback%2Finstagram/.test(u1));
ok("tiktok consent url (9.96.1: the app's own scopes only, no video.upload by default)", /tiktok\.com\/v2\/auth\/authorize/.test(u2) && new URL(u2).searchParams.get("scope") === "user.info.basic,user.info.profile,user.info.stats,video.list");
ok("9.96.1 owner tiktok: video.upload only when TIKTOK_EXTRA_SCOPES switches it on", new URL(authUrl(Object.assign({}, env, { TIKTOK_EXTRA_SCOPES: "video.upload" }), "tiktok", "s")).searchParams.get("scope") === "user.info.basic,user.info.profile,user.info.stats,video.list,video.upload");
ok("no app id: no url", authUrl({}, "instagram", "s") === null);
/* 9.90.0: Facebook Login for Business when IG_FB_CONFIG_ID is set (owner's My Instagram & TikTok) */
const uF = new URL(authUrl(Object.assign({}, env, { IG_APP_ID: "29635135646126709", IG_FB_CONFIG_ID: "974247272234215" }), "instagram", st));
ok("fb: owner consent url is facebook.com/v21.0/dialog/oauth with config_id", uF.host === "www.facebook.com" && uF.pathname === "/v21.0/dialog/oauth" && uF.searchParams.get("config_id") === "974247272234215" && uF.searchParams.get("client_id") === "29635135646126709" && uF.searchParams.get("redirect_uri") === "https://x.supabase.co/functions/v1/social/callback/instagram" && uF.searchParams.get("state") === st);
ok("fb: tiktok is unchanged", /tiktok\.com\/v2\/auth\/authorize/.test(authUrl(Object.assign({}, env, { IG_FB_CONFIG_ID: "1" }), "tiktok", "s")));

const p = igPost({ id: "1", caption: "c", media_type: "VIDEO", media_product_type: "REELS", permalink: "https://ig/p/1", timestamp: "2026-12-01T10:00:00+0000", like_count: 3 },
  [{ name: "views", values: [{ value: 1200 }] }, { name: "reach", total_value: { value: 900 } }, { name: "saved", values: [{ value: 7 }] }]);
ok("instagram row", p.views === 1200 && p.reach === 900 && p.saves === 7 && p.likes === 3 && p.media_type === "REELS");
const t = ttPost({ id: "v1", title: "Mate in 2", create_time: 1796112000, view_count: 5000, like_count: 50, share_url: "https://tt/v1" });
ok("tiktok row", t.views === 5000 && t.posted_at && t.caption === "Mate in 2");
ok("winner = most views", winner([{ views: 10, likes: 1, posted_at: "2026-12-01T09:00:00Z", post_id: "a" }, { views: 30, likes: 0, posted_at: "2026-12-01T10:00:00Z", post_id: "b" }]).post_id === "b");
ok("tie on views -> likes", winner([{ views: 10, likes: 1, post_id: "a" }, { views: 10, likes: 5, post_id: "b" }]).post_id === "b");
const m = matchDrafts([{ content_id: "c2", scheduled_at: "2026-12-01T12:00:00Z" }, { content_id: "c1", scheduled_at: "2026-12-01T09:00:00Z" }],
  [{ post_id: "v2", posted_at: "2026-12-01T13:00:00Z" }, { post_id: "v1", posted_at: "2026-12-01T09:30:00Z" }]);
ok("drafts matched in order", m.length === 2 && m[0].post_id === "v1" && m[0].content_id === "c1" && m[1].content_id === "c2");
ok("no match when the counts differ", matchDrafts([{ content_id: "c1", scheduled_at: "2026-12-01T09:00:00Z" }], [{ post_id: "v1" }, { post_id: "v2" }]).length === 0);

/* fake database + providers */
let Q = [], calls = [], fetches = [], TTSCOPES = undefined;
const sql = (strings, ...vals) => { const q = strings.join("?"); calls.push({ q, vals });
  if (/from public\.social_tokens/.test(q)) return Promise.resolve([{ platform: "instagram", access_token: "IGT", account_id: "17841", updated_at: new Date().toISOString(), expires_at: new Date(Date.now() + 50 * 864e5).toISOString() },
    { platform: "tiktok", access_token: "TTT", refresh_token: "R", expires_at: new Date(Date.now() + 20 * 3600e3).toISOString(), scopes: TTSCOPES }]);
  if (/from public\.social_queue where/.test(q)) return Promise.resolve(Q);
  if (/from arena\.lc35_content/.test(q)) return Promise.resolve([{ path: "kyenzo/clip 1.mp4" }]);
  if (/from public\.admin_users/.test(q)) return Promise.resolve(vals[0] === "owner-id" ? [{ x: 1 }] : []);
  return Promise.resolve([]); };
const res = (o, status) => ({ ok: (status || 200) < 400, status: status || 200, json: async () => o, arrayBuffer: async () => new Uint8Array(1024).buffer });
let igStatus = "IN_PROGRESS";
const F = async (url, opt) => { fetches.push({ url: String(url), opt: opt || {} });
  if (/storage\/v1\/object\/sign\/creator-content\/kyenzo\/clip%201\.mp4/.test(url)) return res({ signedURL: "/object/sign/creator-content/kyenzo/clip%201.mp4?token=t" });
  if (/graph\.instagram\.com\/17841\/media$/.test(url)) return res({ id: "CONT1" });
  if (/graph\.instagram\.com\/CONT1\?/.test(url)) return res({ status_code: igStatus });
  if (/graph\.instagram\.com\/17841\/media_publish/.test(url)) return res({ id: "MEDIA1" });
  if (/storage\/v1\/object\/sign/.test(url) || /token=t$/.test(url)) return res({});
  if (/inbox\/video\/init/.test(url)) return res({ data: { publish_id: "PUB1", upload_url: "https://upload.tiktok/put1" }, error: { code: "ok" } });
  if (/upload\.tiktok\/put1/.test(url)) return res({});
  if (/auth\/v1\/user/.test(url)) return res(opt.headers.Authorization === "Bearer good" ? { id: "owner-id" } : {}, opt.headers.Authorization === "Bearer good" ? 200 : 401);
  return res({}, 404); };
const ctx = { env, sql, fetch: F };

Q = [{ id: "q1", platform: "instagram", content_id: "c1", caption: "Winner", status: "scheduled", scheduled_at: "2026-12-02T09:00:00Z" }];
let r = await publish(ctx);
const cont = fetches.find(f => /17841\/media$/.test(f.url));
ok("instagram: container made with the signed clip", r[0][1] === "processing" && cont && /REELS/.test(cont.opt.body) && /clip%25201\.mp4/.test(cont.opt.body));
ok("instagram: container stored", calls.some(c => /status = 'processing', container_id/.test(c.q) && c.vals[0] === "CONT1"));
Q = [{ id: "q1", platform: "instagram", content_id: "c1", caption: "Winner", status: "processing", container_id: "CONT1" }];
r = await publish(ctx);
ok("instagram: waits while processing", r[0][1] === "still_processing" && !fetches.some(f => /media_publish/.test(f.url)));
igStatus = "FINISHED";
r = await publish(ctx);
ok("instagram: published when finished", r[0][1] === "posted" && calls.some(c => /status = 'posted', post_id/.test(c.q) && c.vals[0] === "MEDIA1"));
fetches = []; calls = [];
Q = [{ id: "q2", platform: "tiktok", content_id: "c1", caption: "Mate in 2", status: "scheduled", scheduled_at: "2026-12-01T09:00:00Z" }];
r = await publish(ctx);
const put = fetches.find(f => /put1/.test(f.url)), init = fetches.find(f => /inbox\/video\/init/.test(f.url));
ok("tiktok: draft to the inbox (unaudited)", r[0][1] === "draft_sent" && init && JSON.parse(init.opt.body).source_info.source === "FILE_UPLOAD" && !JSON.parse(init.opt.body).post_info);
ok("tiktok: one-chunk upload with Content-Range", put && put.opt.method === "PUT" && /^bytes 0-1023\/1024$/.test(put.opt.headers["Content-Range"]));
ok("tiktok: draft_sent stored", calls.some(c => /status = \?, post_id/.test(c.q) && c.vals[0] === "draft_sent"));
fetches = [];
r = await publish({ env: Object.assign({}, env, { TIKTOK_DIRECT: "1" }), sql, fetch: F });
ok("tiktok direct after audit uses the publish route", fetches.some(f => /post\/publish\/video\/init/.test(f.url)));
/* 9.96.1: a TikTok connection without video.upload: the queue says so and never calls TikTok's upload */
fetches = []; calls = []; TTSCOPES = "user.info.basic,user.info.profile,user.info.stats,video.list";
r = await publish(ctx);
ok("9.96.1 tiktok without video.upload: no upload, a clear reason", r[0][1] === "no_video_upload" && !fetches.some(f => /tiktokapis/.test(f.url)) && calls.some(c => c.vals.some(v => /TIKTOK_EXTRA_SCOPES/.test(String(v)))));
TTSCOPES = "user.info.basic,video.list,video.upload"; fetches = [];
r = await publish(ctx);
ok("9.96.1 tiktok with video.upload granted: the draft upload runs", r[0][1] === "draft_sent");
TTSCOPES = undefined;

const call = (path, opt) => handle(new Request("https://x.supabase.co/functions/v1/social" + path, opt), ctx).then(x => x.json());
ok("cron needs the key", (await call("/cron", { method: "POST", headers: { "x-social-key": "nope" } })).error === "key");
ok("connect needs the owner", (await call("/connect", { method: "POST", headers: { authorization: "Bearer bad" }, body: "{}" })).error === "owner_only");
const c = await call("/connect", { method: "POST", headers: { authorization: "Bearer good" }, body: JSON.stringify({ platform: "tiktok" }) });
ok("owner gets the consent url", c.ok && /tiktok\.com/.test(c.url) && /callback\/tiktok$/.test(c.redirect_uri));
const bad = await handle(new Request("https://x.supabase.co/functions/v1/social/callback/instagram?code=1&state=forged"), ctx);
ok("callback with a forged state goes back with an error", bad.status === 302 && /error=state/.test(bad.headers.get("location")));
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
