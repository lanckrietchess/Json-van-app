// LC134 (9.98.0): the Outbound queue's server parts (functions/social/smm.js) against the real SQL, with a fake Meta.
// Builds its database with tests/lc134_sql.test.py (PostgreSQL 16, database lc134), then: the Instagram comments of the recent posts
// come into the queue with their exact text and post (our own comments and old posts left out), a second sync adds nothing; the
// Facebook Page's post comments too (by the Page token); a Page webhook "feed" comment is a queue item, never an automatic message;
// an Instagram comment webhook is a queue interaction as well; the capture endpoint passes is_private / can_message (a private
// follower goes to Not reachable); a refused Page token is renewed in the comment sync.
// Run: node tests/lc134_engine.test.mjs (needs `npm install` in tests/; LC_PG_PASSWORD, default "pg").
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const postgres = require("postgres");
const smm = await import("../functions/social/smm.js");
const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("FAIL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500)); } };
execFileSync("python3", [ROOT + "tests/lc134_sql.test.py"], { stdio: "ignore" });
const sql = postgres({ host: "127.0.0.1", database: "lc134", username: "postgres", password: process.env.LC_PG_PASSWORD || "pg", max: 1, onnotice: () => {} });
const ws = (await sql`select id from public.smm_workspaces where kind = 'owner'`)[0].id;
const PAGE = "1246488718553173", IG = "17841476721627199";
const acc = (await sql`insert into public.smm_accounts (workspace_id, platform, external_id, username, page_id, status, scopes, stats, connected_at)
  values (${ws}::uuid, 'instagram', ${IG}, 'lanckrietchess', ${PAGE}, 'connected', 'pages_show_list,pages_messaging,instagram_basic,instagram_manage_messages', ${sql.json({ page_id: PAGE, page_name: "Lanckriet Chess", messenger: true })}, now())
  on conflict (workspace_id, platform) do update set external_id = excluded.external_id, page_id = excluded.page_id, status = 'connected', username = excluded.username returning id`)[0].id;
await sql`insert into public.smm_tokens (account_id, access_token, refresh_token) values (${acc}::uuid, 'EAADEAD', 'EAAUSER') on conflict (account_id) do update set access_token = 'EAADEAD', refresh_token = 'EAAUSER'`;
const R = (s, d) => ({ ok: s < 400, status: s, json: async () => d });
const recent = new Date(Date.now() - 2 * 864e5).toISOString(), old = new Date(Date.now() - 90 * 864e5).toISOString();
let calls = [];
const fetchF = async (url) => {
  url = String(url); calls.push(url);
  const tok = url.indexOf("access_token=") > 0 ? new URL(url).searchParams.get("access_token") : "";
  if (tok === "EAADEAD") return R(400, { error: { code: 190, message: "Any of the pages_read_engagement ... must be granted before impersonating a user's page." } });
  if (url.startsWith("https://graph.facebook.com/v21.0/" + PAGE + "?")) return R(200, { id: PAGE, name: "Lanckriet Chess", access_token: "EAAPAGE" });
  if (url.startsWith("https://graph.facebook.com/v21.0/me?")) return R(200, { id: PAGE, name: "Lanckriet Chess" });
  if (url.startsWith("https://graph.facebook.com/v21.0/" + IG + "/media?")) return R(200, { data: [
    { id: "m1", caption: "Stop blundering in 3 steps\nmore", permalink: "https://instagram.com/p/m1", timestamp: recent, comments_count: 3 },
    { id: "m2", caption: "Old video", permalink: "https://instagram.com/p/m2", timestamp: old, comments_count: 5 },
    { id: "m3", caption: "No comments", timestamp: recent, comments_count: 0 }] });
  if (url.startsWith("https://graph.facebook.com/v21.0/m1/comments?")) return R(200, { data: [
    { id: "ic1", text: "How do I stop hanging pieces?", timestamp: recent, username: "Eva.Plays", from: { id: "u1", username: "Eva.Plays" } },
    { id: "ic2", text: "Thanks everyone!", timestamp: recent, username: "lanckrietchess", from: { id: IG, username: "lanckrietchess" } },
    { id: "ic3", text: "great video", timestamp: recent, username: "finn_1000", from: { id: "u3", username: "finn_1000" } }] });
  if (url.startsWith("https://graph.facebook.com/v21.0/m2/comments?")) return R(200, { data: [{ id: "old1", text: "old", username: "oldie" }] });
  if (url.startsWith("https://graph.facebook.com/v21.0/" + PAGE + "/posts?")) return R(200, { data: [
    { id: PAGE + "_p1", message: "New Caro-Kann video\nwatch", permalink_url: "https://facebook.com/p1", created_time: recent, comments: { data: [
      { id: "fc1", message: "Which line against the Advance?", from: { id: "9876543210", name: "Jan Peeters" }, created_time: recent, permalink_url: "https://facebook.com/p1?comment=fc1" },
      { id: "fc2", message: "our reply", from: { id: PAGE, name: "Lanckriet Chess" }, created_time: recent }] } }] });
  return R(404, { error: { message: "no fake " + url.slice(0, 90) } });
};
const ctx = { sql, env: { SUPABASE_URL: "https://x.supabase.co" }, fetch: fetchF, sleep: async () => {} };
const lead = async (plat, h) => (await sql`select * from public.smm_leads where workspace_id = ${ws}::uuid and platform = ${plat} and (lower(handle) = ${h} or display_name = ${h})`)[0];

let r = await smm.syncComments(ctx, ws, { platform: "instagram" });
const eva = await lead("instagram", "eva.plays");
const ev = eva && (await sql`select * from public.smm_interactions where lead_id = ${eva.id}::uuid`)[0];
ok("Instagram comments: the recent posts only, our own comment left out", r.ok && r.posts === 1 && r.comments === 2 && r.added === 2 && !calls.some((u) => u.includes("/m2/comments")) && !calls.some((u) => u.includes("/m3/comments")), r);
ok("the exact comment text and the post on the queue card", ev && ev.body === "How do I stop hanging pieces?" && ev.post_caption === "Stop blundering in 3 steps" && ev.permalink === "https://instagram.com/p/m1" && eva.queue_state === "open" && eva.queue_kind === "comment" && /How do I stop hanging pieces/.test(eva.queue_opener), { ev, eva: eva && eva.queue_opener });
ok("a refused Page token was renewed from the login for the sync", (await sql`select access_token from public.smm_tokens where account_id = ${acc}::uuid`)[0].access_token === "EAAPAGE");
r = await smm.syncComments(ctx, ws, { platform: "instagram" });
ok("a second sync adds nothing", r.ok && r.added === 0 && r.comments === 2, r);
r = await smm.syncComments(ctx, ws, { platform: "facebook" });
const jan = (await sql`select * from public.smm_leads where workspace_id = ${ws}::uuid and platform = 'facebook' and ext_user_id = '9876543210'`)[0];
const jc = jan && (await sql`select * from public.smm_interactions where lead_id = ${jan.id}::uuid`)[0];
ok("Facebook Page comments: our own Page left out, the commenter with name, text and link", r.ok && r.added === 1 && jan && jan.ext_user_id === "9876543210" && jc.body === "Which line against the Advance?" && jc.permalink.includes("comment=fc1") && jan.queue_state === "open", { r, jan: jan && jan.queue_state });

/* a Page webhook comment: a queue item, no message sent */
calls = [];
const ing = await smm.ingest(ctx, { object: "page", entry: [{ id: PAGE, time: 1, changes: [{ field: "feed", value: { item: "comment", verb: "add", comment_id: "fc9", post_id: PAGE + "_p2", message: "Love this!", from: { id: "555666777", name: "Lisa Fb" }, created_time: Math.floor(Date.now() / 1000) } }] }] });
const lisa = await lead("facebook", "Lisa Fb");
ok("a Page feed comment by webhook goes into the queue, nothing is sent", ing.includes("fb_comment") && lisa && lisa.queue_state === "open" && lisa.queue_kind === "comment" && !calls.some((u) => /messages|replies/.test(u)), { ing, lisa: lisa && lisa.queue_state });
const ing2 = await smm.ingest(ctx, { object: "page", entry: [{ id: PAGE, time: 1, changes: [{ field: "feed", value: { item: "comment", verb: "add", comment_id: "fc10", message: "x", from: { id: PAGE, name: "Lanckriet Chess" } } }] }] });
ok("our own Page's comment is not a lead", !ing2.includes("fb_comment"));
/* an Instagram comment webhook */
await smm.ingest(ctx, { object: "instagram", entry: [{ id: IG, time: 1, changes: [{ field: "comments", value: { id: "wc1", text: "what is the MSPC?", from: { id: "u77", username: "gina_g" }, media: { id: "m1" } } }] }] });
const gina = await lead("instagram", "gina_g");
ok("an Instagram comment webhook is a queue interaction with its text", gina && (await sql`select body from public.smm_interactions where lead_id = ${gina.id}::uuid and kind = 'comment'`)[0].body === "what is the MSPC?", gina && gina.queue_state);

/* the capture endpoint with privacy facts */
await sql`update public.smm_workspaces set capture_key = 'capture-key-0123456789abcdef' where id = ${ws}::uuid`;
const cap = async (b) => smm.route(new Request("https://x/functions/v1/social/smm/capture", { method: "POST", body: JSON.stringify(Object.assign({ key: "capture-key-0123456789abcdef" }, b)) }), ctx, "/smm/capture", new URL("https://x/functions/v1/social/smm/capture")).then((x) => x.json());
await cap({ handle: "hidden_hank", event: "follow", platform: "instagram", is_private: true });
await cap({ handle: "open_olga", event: "like", platform: "tiktok", can_message: "true" });
const hank = await lead("instagram", "hidden_hank"), olga = await lead("tiktok", "open_olga");
ok("capture: a private follower goes to Not reachable, a messageable liker is open", hank && hank.queue_state === "unreachable" && hank.is_private === true && olga && olga.queue_state === "open" && olga.can_message === true, { hank: hank && hank.queue_state, olga: olga && olga.queue_state });

await sql.end();
console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
