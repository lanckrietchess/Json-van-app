/* feed (LC169, 24 Dec 2026, B3: the code goes private): what GitHub's jobs make for the app comes in here. Before, the database read it from the public
   address of the repository.
   POST /master/<games|puzzles>-YYYY-H.json   the weekly analysis of Kyenzo's own games (workflow "Kyenzo's Games (analysis)") -> _mg_load_games / _mg_load_puzzles
   POST /code/<commit>/<path>                 a source file of an Edge Function (workflow "Function code"); GET the same address gives it back for ONE hour,
                                              so a deploy can read it once (the commit of a private repository is a name nobody can guess)
   No key on either side: a running GitHub job can ask GitHub for a signed identity (OIDC). Here we check GitHub's signature, that the job is of THIS
   repository, on main, and that the token was made for us (audience) and is still fresh. Test: node tests/feed.test.mjs. */
const ISS = "https://token.actions.githubusercontent.com", AUD = "lanckriet-feed", REPO = "lanckrietchess/Json-van-app", MAX = 30e6;
const dec = new TextDecoder(), un = (s) => { const t = atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
let KEYS = null, AT = 0;
async function jwk(ctx, kid) {
  const now = ctx.now || Date.now();
  if (!KEYS || now - AT > 36e5 || !KEYS.some((k) => k.kid === kid)) { const r = await (ctx.fetch || fetch)(ISS + "/.well-known/jwks"); if (!r.ok) throw new Error("GitHub's keys: HTTP " + r.status); KEYS = (await r.json()).keys || []; AT = now; }
  return KEYS.find((k) => k.kid === kid && k.kty === "RSA");
}
/* the claims when everything is right, else the reason */
export async function identity(ctx, token) {
  const p = String(token || "").split("."); if (p.length !== 3) return { error: "no_token" };
  let h, c; try { h = JSON.parse(dec.decode(un(p[0]))); c = JSON.parse(dec.decode(un(p[1]))); } catch (e) { return { error: "no_token" }; }
  if (h.alg !== "RS256" || !h.kid) return { error: "algorithm" };
  const k = await jwk(ctx, h.kid); if (!k) return { error: "unknown_key" };
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, un(p[2]), new TextEncoder().encode(p[0] + "." + p[1])))) return { error: "signature" };
  const now = (ctx.now || Date.now()) / 1000;
  if (c.iss !== ISS || (Array.isArray(c.aud) ? !c.aud.includes(AUD) : c.aud !== AUD)) return { error: "audience" };
  if (!(c.exp > now) || c.nbf > now + 60) return { error: "expired" };
  if (c.repository !== REPO || c.ref !== "refs/heads/main" || !String(c.job_workflow_ref || "").startsWith(REPO + "/.github/workflows/") || !/@refs\/heads\/main$/.test(c.job_workflow_ref || "")) return { error: "not_this_job" };
  return { ok: true, claims: c };
}
const J = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
export async function handle(req, ctx) {
  const { sql } = ctx, path = new URL(req.url).pathname.replace(/^.*\/feed(?=\/|$)/, "") || "/", c = path.includes("..") ? null : path.match(/^\/code\/([0-9a-f]{40})\/((?:functions|arena)\/[A-Za-z0-9_\/.-]+\.(?:js|ts))$/);
  if (req.method === "GET" && c) {
    const r = await sql`select body from public.lc169_code where sha = ${c[1]} and path = ${c[2]} and at > now() - interval '1 hour'`; if (!r.length) return J({ ok: false, error: "not_found" }, 404);
    return new Response(r[0].body, { headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" } });
  }
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  let who; try { who = await identity(ctx, String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")); } catch (e) { console.error("feed", e); return J({ ok: false, error: "github_unreachable" }, 503); }
  if (!who.ok) return J({ ok: false, error: who.error }, 401);
  const text = await req.text(); if (text.length > MAX) return J({ ok: false, error: "too_big" }, 413);
  const m = path.match(/^\/master\/((games|puzzles)-\d{4}(-[12])?\.json)$/);
  if (m) {
    let j; try { j = JSON.parse(text); } catch (e) { return J({ ok: false, error: "not_json" }, 400); } if (!Array.isArray(j)) return J({ ok: false, error: "not_a_list" }, 400);
    try {
      const n = m[2] === "games" ? (await sql`select public._mg_load_games(${text}::text::jsonb) as n`)[0].n : (await sql`select public._mg_load_puzzles(${text}::text::jsonb) as n`)[0].n;
      await sql`insert into public.master_sync (file, state, rows, asked_at, loaded_at, detail) values (${m[1]}, 'loaded', ${n}, now(), now(), 'feed') on conflict (file) do update set state = 'loaded', rows = excluded.rows, req_id = null, asked_at = now(), loaded_at = now(), detail = 'feed'`;
      return J({ ok: true, file: m[1], sent: j.length, rows: n });
    } catch (e) { console.error("feed", m[1], e); return J({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 500); }
  }
  if (c) {
    if (c[1] !== who.claims.sha) return J({ ok: false, error: "another_commit" }, 403);
    await sql`delete from public.lc169_code where at < now() - interval '1 hour'`;
    await sql`insert into public.lc169_code (sha, path, body) values (${c[1]}, ${c[2]}, ${text}) on conflict (sha, path) do update set body = excluded.body, at = now()`;
    return J({ ok: true, path: c[1] + "/" + c[2], bytes: text.length });
  }
  return J({ ok: false, error: "not_found" }, 404);
}
