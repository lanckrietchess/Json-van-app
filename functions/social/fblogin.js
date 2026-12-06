/* 9.90.0: Instagram through Facebook Login for Business (Meta's "Instagram API with Facebook Login").

   On when the secret IG_FB_CONFIG_ID is set (the Configuration ID of a "Facebook Login for Business" configuration in the
   Meta app; its permissions live in that configuration). Connect then opens
     https://www.facebook.com/v21.0/dialog/oauth?client_id=<IG_APP_ID>&redirect_uri=…&config_id=<IG_FB_CONFIG_ID>&response_type=code&state=…
   instead of instagram.com/oauth/authorize (Instagram Login needs the separate "Instagram app ID"; with the Meta app ID it
   ends on instagram.com/oauth/authorize/third_party/error). IG_APP_ID is then the Meta app ID and IG_APP_SECRET the secret
   of App settings > Basic.

   The callback: code -> user token (graph.facebook.com/oauth/access_token) -> long-lived user token (fb_exchange_token)
   -> /me/accounts: the Page that holds the Instagram professional account and that Page's token (a Page token made from
   a long-lived user token does not expire) -> the Page is subscribed to the app's webhooks (subscribed_apps, best effort).
   The token is kept server side only (smm_tokens / social_tokens, RLS on, no grants), like the Instagram-login tokens.

   API host per account: an account connected through Facebook Login keeps its Page id (smm_accounts.page_id,
   social_tokens.page_id) and calls graph.facebook.com; an Instagram-login account has none and calls graph.instagram.com.
   With a Page token, "me" is the Page (messages, conversations); media and the profile go through the Instagram id. */
export const FB_GRAPH = "https://graph.facebook.com/v21.0";
export const IG_GRAPH = "https://graph.instagram.com/v21.0";
export const fbMode = (env) => !!String((env && env.IG_FB_CONFIG_ID) || "").trim();
/* tk = a token row / object: Facebook Login when it carries a Page id */
export const isFb = (tk) => !!(tk && (tk.pageId || tk.page_id));
export const hostOf = (tk) => (isFb(tk) ? FB_GRAPH : IG_GRAPH);

export function fbDialog(env, redirect, state) {
  return "https://www.facebook.com/v21.0/dialog/oauth?" + new URLSearchParams({
    client_id: String(env.IG_APP_ID || "").trim(), redirect_uri: redirect, config_id: String(env.IG_FB_CONFIG_ID || "").trim(),
    response_type: "code", override_default_response_type: "true", state }).toString();
}

async function call(F, url, opt) {
  try {
    const r = await F(url, opt);
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    return { ok: r.ok && !(d && d.error), data: d || {} };
  } catch (e) { return { ok: false, data: { error: { message: String((e && e.message) || e) } } }; }
}
const why = (r, what) => what + ": " + String((r.data && r.data.error && (r.data.error.error_user_msg || r.data.error.message)) || "no answer").slice(0, 180);

/* does IG_APP_SECRET belong to IG_APP_ID? (an app token can only be made with the right pair) */
export async function appCheck(env, F) {
  const id = String(env.IG_APP_ID || "").trim(), sec = String(env.IG_APP_SECRET || "").trim();
  if (!id || !sec) return { ok: false, error: "IG_APP_ID / IG_APP_SECRET are not set on the social function yet." };
  const r = await call(F, FB_GRAPH + "/oauth/access_token?" + new URLSearchParams({ client_id: id, client_secret: sec, grant_type: "client_credentials" }));
  return r.ok && r.data.access_token ? { ok: true }
    : { ok: false, error: "IG_APP_SECRET does not match app " + id + " (copy the App secret from App settings > Basic of that app). " + why(r, "Meta") };
}

/* the whole callback; `want` = an Instagram username to prefer when several Pages carry an Instagram account */
export async function fbExchange(env, F, code, redirect, want) {
  const id = String(env.IG_APP_ID || "").trim(), sec = String(env.IG_APP_SECRET || "").trim();
  const a = await call(F, FB_GRAPH + "/oauth/access_token?" + new URLSearchParams({ client_id: id, client_secret: sec, redirect_uri: redirect, code: String(code || "") }));
  if (!a.ok || !a.data.access_token) return { ok: false, error: why(a, "Facebook token") };
  let user = a.data.access_token, long = false;
  const l = await call(F, FB_GRAPH + "/oauth/access_token?" + new URLSearchParams({ grant_type: "fb_exchange_token", client_id: id, client_secret: sec, fb_exchange_token: user }));
  if (l.ok && l.data.access_token) { user = l.data.access_token; long = true; }
  const p = await call(F, FB_GRAPH + "/me/accounts?" + new URLSearchParams({ fields: "id,name,access_token,instagram_business_account{id,username,followers_count,follows_count,media_count}", limit: "100", access_token: user }));
  if (!p.ok) return { ok: false, error: why(p, "Facebook Pages") };
  const pages = (p.data.data || []).filter((x) => x && x.access_token && x.instagram_business_account && x.instagram_business_account.id);
  if (!pages.length) return { ok: false, error: "No Facebook Page with a linked Instagram professional account came back from the login. Link your Instagram to a Facebook Page, then tick that Page and the Instagram account in the Meta window." };
  const w = String(want || "").replace(/^@/, "").toLowerCase();
  const pick = (w && pages.find((x) => String(x.instagram_business_account.username || "").toLowerCase() === w)) || pages[0];
  const ig = pick.instagram_business_account;
  const perm = await call(F, FB_GRAPH + "/me/permissions?" + new URLSearchParams({ access_token: user }));
  const scopes = ((perm.data && perm.data.data) || []).filter((x) => x.status === "granted").map((x) => x.permission).join(",");
  /* webhooks for the Page's Instagram account only arrive when the Page is subscribed to the app */
  const sub = async (fields) => call(F, FB_GRAPH + "/" + pick.id + "/subscribed_apps", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ subscribed_fields: fields, access_token: pick.access_token }).toString() });
  let s = await sub("messages,feed"); if (!s.ok) s = await sub("feed");
  return { ok: true, token: pick.access_token, expires: long ? null : new Date(Date.now() + 3600e3).toISOString(),
    igId: String(ig.id), username: String(ig.username || ""), pageId: String(pick.id), pageName: String(pick.name || ""),
    stats: { id: String(ig.id), username: ig.username || "", followers_count: ig.followers_count, follows_count: ig.follows_count, media_count: ig.media_count, page_id: String(pick.id), page_name: pick.name || "" },
    scopes: scopes || "facebook_login_for_business", subscribed: !!s.ok, subscribeError: s.ok ? null : why(s, "Webhook subscription"), pages: pages.length };
}

/* what an owner needs to see on the set-up screen; every value here is public (the app id and config id are in every login URL) */
export async function setupInfo(env, F) {
  const base = String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/functions/v1/social";
  const login = fbMode(env) ? "facebook" : env.IG_APP_ID ? "instagram" : "none";
  const chk = env.IG_APP_ID && env.IG_APP_SECRET && login === "facebook" ? await appCheck(env, F) : null;
  return { ok: true, login, app_id: String(env.IG_APP_ID || ""), config_id: String(env.IG_FB_CONFIG_ID || ""), secret_set: !!env.IG_APP_SECRET,
    secret_ok: chk ? chk.ok : null, secret_error: chk && !chk.ok ? chk.error : null, verify_token_set: !!env.IG_WEBHOOK_VERIFY_TOKEN,
    redirects: [base + "/smm/callback/instagram", base + "/callback/instagram"], webhook: base + "/webhook/instagram",
    deauth: base + "/deauth/instagram", deletion: base + "/delete/instagram" };
}
