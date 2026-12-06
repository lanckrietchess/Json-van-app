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

/* the whole callback; `want` = an Instagram username to prefer when several Pages carry an Instagram account.
   9.90.1: every step goes into `trace` (step, ok, Meta's own words, counts, ids, never a token) so a failed connect can be
   read back from the Activity log (smm_log kind 'error') and the function's logs; when /me/accounts holds no Page with an
   Instagram account, the trace also says what the login DID grant (/me/permissions, debug_token's granular scopes). */
export async function fbExchange(env, F, code, redirect, want) {
  const id = String(env.IG_APP_ID || "").trim(), sec = String(env.IG_APP_SECRET || "").trim(), trace = [];
  const t = (step, r, info) => { const e = r && !r.ok ? String((r.data && r.data.error && (r.data.error.error_user_msg || r.data.error.message)) || "no answer").slice(0, 300) : null;
    trace.push(Object.assign({ step, ok: !!(r && r.ok) }, e ? { error: e, code: r.data && r.data.error && r.data.error.code, subcode: r.data && r.data.error && r.data.error.error_subcode } : {}, info || {})); };
  const fail = (error) => ({ ok: false, error, trace });
  const a = await call(F, FB_GRAPH + "/oauth/access_token?" + new URLSearchParams({ client_id: id, client_secret: sec, redirect_uri: redirect, code: String(code || "") }));
  t("code_to_token", a, { token_type: a.data && a.data.token_type || null, expires_in: a.data && a.data.expires_in || null });
  if (!a.ok || !a.data.access_token) return fail(why(a, "Facebook token"));
  let user = a.data.access_token, long = false;
  const l = await call(F, FB_GRAPH + "/oauth/access_token?" + new URLSearchParams({ grant_type: "fb_exchange_token", client_id: id, client_secret: sec, fb_exchange_token: user }));
  t("long_lived", l);
  if (l.ok && l.data.access_token) { user = l.data.access_token; long = true; }
  const me = await call(F, FB_GRAPH + "/me?" + new URLSearchParams({ fields: "id,name", access_token: user }));
  t("me", me, { me: me.ok ? { id: me.data.id, name: me.data.name } : null });
  const perm = await call(F, FB_GRAPH + "/me/permissions?" + new URLSearchParams({ access_token: user }));
  const plist = (perm.data && perm.data.data) || [];
  t("permissions", perm, { granted: plist.filter((x) => x.status === "granted").map((x) => x.permission), declined: plist.filter((x) => x.status !== "granted").map((x) => x.permission) });
  const p = await call(F, FB_GRAPH + "/me/accounts?" + new URLSearchParams({ fields: "id,name,access_token,instagram_business_account{id,username,followers_count,follows_count,media_count}", limit: "100", access_token: user }));
  const all = (p.data && p.data.data) || [];
  t("me_accounts", p, { pages: all.map((x) => ({ id: x.id, name: x.name, has_token: !!x.access_token, ig: x.instagram_business_account ? { id: x.instagram_business_account.id, username: x.instagram_business_account.username } : null })) });
  if (!p.ok) return fail(why(p, "Facebook Pages"));
  let pages = all.filter((x) => x && x.access_token && x.instagram_business_account && x.instagram_business_account.id);
  if (!pages.length) {
    const dbg = await call(F, FB_GRAPH + "/debug_token?" + new URLSearchParams({ input_token: user, access_token: id + "|" + sec }));
    const d = (dbg.data && dbg.data.data) || {}, gran = d.granular_scopes || [];
    t("debug_token", dbg, { type: d.type || null, is_valid: d.is_valid, scopes: d.scopes || [], granular: gran.map((g) => ({ scope: g.scope, targets: g.target_ids || [] })) });
    /* 9.90.2: a login can share a Page through its granular scopes without listing it in /me/accounts (a business-owned
       Page, a system-user token): ask each shared Page for its token and its Instagram account */
    const pageIds = [...new Set(gran.filter((g) => /^pages_/.test(g.scope)).flatMap((g) => g.target_ids || []))].slice(0, 20);
    const igIds = [...new Set(gran.filter((g) => /^instagram_/.test(g.scope)).flatMap((g) => g.target_ids || []))];
    const found = [];
    for (const pid of pageIds) {
      const r = await call(F, FB_GRAPH + "/" + encodeURIComponent(pid) + "?" + new URLSearchParams({ fields: "id,name,access_token,instagram_business_account{id,username,followers_count,follows_count,media_count}", access_token: user }));
      if (r.ok && r.data.access_token && r.data.instagram_business_account && r.data.instagram_business_account.id) found.push(r.data);
      t("shared_page", r, { page: pid, has_token: !!(r.data && r.data.access_token), ig: r.data && r.data.instagram_business_account ? r.data.instagram_business_account.id : null });
    }
    pages = found;
    if (!pages.length) {
      if (String(d.type || "") === "SYSTEM_USER" && !pageIds.length && !igIds.length)
        return fail("The Meta login gave a system-user token (" + ((me.data && me.data.name) || "system user") + ") with no Facebook Page and no Instagram account shared, so there is nothing to read. In the Meta app, use a Facebook Login for Business configuration with the token type \"User access token\" (or add your Page and Instagram account as assets of this configuration and tick them in the login window).");
      return fail("No Facebook Page with a linked Instagram professional account came back from the login (" + all.length + " Page(s) listed, " + pageIds.length + " shared, " + igIds.length + " Instagram account(s) shared). Link your Instagram to a Facebook Page, then tick that Page and the Instagram account in the Meta window.");
    }
  }
  const w = String(want || "").replace(/^@/, "").toLowerCase();
  const pick = (w && pages.find((x) => String(x.instagram_business_account.username || "").toLowerCase() === w)) || pages[0];
  const ig = pick.instagram_business_account;
  const scopes = plist.filter((x) => x.status === "granted").map((x) => x.permission).join(",");
  /* webhooks for the Page's Instagram account only arrive when the Page is subscribed to the app */
  const sub = async (fields) => call(F, FB_GRAPH + "/" + pick.id + "/subscribed_apps", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ subscribed_fields: fields, access_token: pick.access_token }).toString() });
  let s = await sub("messages,feed"); if (!s.ok) s = await sub("feed");
  t("subscribe_page", s, { page: pick.id });
  return { ok: true, token: pick.access_token, expires: long ? null : new Date(Date.now() + 3600e3).toISOString(),
    igId: String(ig.id), username: String(ig.username || ""), pageId: String(pick.id), pageName: String(pick.name || ""),
    stats: { id: String(ig.id), username: ig.username || "", followers_count: ig.followers_count, follows_count: ig.follows_count, media_count: ig.media_count, page_id: String(pick.id), page_name: pick.name || "" },
    scopes: scopes || "facebook_login_for_business", subscribed: !!s.ok, subscribeError: s.ok ? null : why(s, "Webhook subscription"), pages: pages.length, trace };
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
