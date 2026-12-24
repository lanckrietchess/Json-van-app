/* backup (LC168, 24 Dec 2026): a copy of everything people made in the app, every night. The Supabase free plan keeps no backup at all.
   POST /cron  header x-lc168-key = the vault secret lc168_cron_key (pg_cron, every 3 minutes between 02:00 and 03:00 UTC): writes every table of the
               schemas public and arena, plus the accounts (auth.users, auth.identities), as JSON lines (gzip) into the private bucket lc168-backups,
               a few tables per call, until the day is complete; then a manifest, and the old copies go (14 days, and the Mondays of 8 weeks).
   POST /day   {day: "2026-12-25"}, the owner's JWT: that day as one .tar file, to keep on his own computer.
   Left out: what can be made again (his analysed games, the translation cache, voice clips) and every secret (tokens, signing keys): a backup on a
   laptop must not open an account. Put it back with tools/restore_backup.py (node tests/backup.test.mjs does exactly that on a real database). */
export const BUCKET = "lc168-backups";
export const AGAIN = new Set(["public.my_master_games", "public.master_puzzles", "public.master_sync", "public.lc146_tr_cache", "arena.voice_cache", "public.lc168_backup", "public.lc169_code"]);
export const SECRET = new Set(["public.social_tokens", "public.smm_tokens", "public.lc_stripe_whsec", "public.lc_ops_tokens", "public.lc166_keys"]);
const PER_CALL = 16e6, WALL = 9e4;   /* one call: at most about 16 MB of text or 90 seconds, the next one goes on */
const id = (x) => '"' + String(x).replace(/"/g, '""') + '"';
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

export async function tables(sql) {
  const r = await sql`select n.nspname as sch, c.relname as tbl from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and not c.relispartition and (n.nspname in ('public', 'arena') or (n.nspname = 'auth' and c.relname in ('users', 'identities'))) order by 1, 2`;
  return r.map((x) => ({ sch: x.sch, tbl: x.tbl, key: x.sch + "." + x.tbl })).filter((x) => !AGAIN.has(x.key) && !SECRET.has(x.key));
}
/* one table -> gzipped JSON lines */
export async function dump(sql, t) {
  const gz = new CompressionStream("gzip"), w = gz.writable.getWriter(), enc = new TextEncoder(), parts = [];
  const read = (async () => { const r = gz.readable.getReader(); for (;;) { const x = await r.read(); if (x.done) return; parts.push(x.value); } })();
  let rows = 0, bytes = 0;
  try {
    for await (const b of sql.unsafe("select row_to_json(lc168_row)::text as j from " + id(t.sch) + "." + id(t.tbl) + " lc168_row").cursor(500)) {
      const s = enc.encode(b.map((x) => x.j).join("\n") + "\n"); rows += b.length; bytes += s.length; await w.write(s);
    }
  } finally { await w.close(); await read; }
  const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; }
  return { rows, bytes, file: out };
}
function store(ctx) {
  const base = String(ctx.env.SUPABASE_URL || "").replace(/\/+$/, "") + "/storage/v1/object", key = ctx.env.SUPABASE_SERVICE_ROLE_KEY || "", f = ctx.fetch || fetch, H = { Authorization: "Bearer " + key, apikey: key };
  if (!key) throw new Error("no SUPABASE_SERVICE_ROLE_KEY");
  const chk = async (r, what) => { if (!r.ok) throw new Error(what + ": HTTP " + r.status + " " + (await r.text().catch(() => "")).slice(0, 160)); return r; };
  return {
    put: async (path, body, type) => { const r = await chk(await f(base + "/" + BUCKET + "/" + path, { method: "POST", headers: Object.assign({ "Content-Type": type, "x-upsert": "true" }, H), body }), "upload " + path); await r.body?.cancel(); },
    get: async (path) => new Uint8Array(await (await chk(await f(base + "/authenticated/" + BUCKET + "/" + path, { headers: H }), "read " + path)).arrayBuffer()),
    del: async (paths) => { const r = await chk(await f(base + "/" + BUCKET, { method: "DELETE", headers: Object.assign({ "Content-Type": "application/json" }, H), body: JSON.stringify({ prefixes: paths }) }), "delete"); await r.body?.cancel(); },
  };
}
/* which days may go: older than 14 days, except the Mondays of the last 8 weeks */
export function expired(days, today) {
  const T = Date.parse(today + "T00:00:00Z");
  return days.filter((d) => { const t = Date.parse(d + "T00:00:00Z"), age = Math.round((T - t) / 864e5); return age > 14 && !(new Date(t).getUTCDay() === 1 && age <= 56); });
}
export async function run(ctx) {
  const { sql } = ctx, now = ctx.now || Date.now(), t0 = Date.now(), day = dayOf(now), S = store(ctx), out = { day, tables: 0, rows: 0, left: 0, done: false, removed: 0, errors: [] };
  const have = new Set((await sql`select tbl from public.lc168_backup where day = ${day} and error is null`).map((x) => x.tbl));
  if (have.has("*")) { out.done = true; return out; }
  const all = await tables(sql), todo = all.filter((t) => !have.has(t.key)); let bytes = 0;
  while (todo.length && bytes < PER_CALL && Date.now() - t0 < WALL) {
    const t = todo.shift(), path = day + "/" + t.key + ".jsonl.gz";
    try {
      const d = await dump(sql, t); await S.put(path, d.file, "application/gzip"); bytes += d.bytes; out.tables++; out.rows += d.rows;
      await sql`insert into public.lc168_backup (day, tbl, rows, bytes, path) values (${day}, ${t.key}, ${d.rows}, ${d.file.length}, ${path}) on conflict (day, tbl) do update set rows = excluded.rows, bytes = excluded.bytes, path = excluded.path, at = now(), error = null`;
    } catch (e) {
      const m = String((e && e.message) || e).slice(0, 300); console.error("backup", t.key, m); out.errors.push(t.key + ": " + m);
      await sql`insert into public.lc168_backup (day, tbl, error) values (${day}, ${t.key}, ${m}) on conflict (day, tbl) do update set error = excluded.error, at = now()`;
    }
  }
  out.left = todo.length; if (todo.length || out.errors.length) return out;
  /* complete: what is in it and which columns the tables had */
  const L = await sql`select tbl, rows::int as rows, bytes::int as bytes from public.lc168_backup where day = ${day} and tbl <> '*' order by tbl`;
  const cols = {}; for (const c of await sql`select table_schema || '.' || table_name as t, column_name as c, udt_name as u from information_schema.columns where table_schema in ('public', 'arena', 'auth') order by 1, ordinal_position`) (cols[c.t] = cols[c.t] || []).push(c.c + ":" + c.u);
  const man = { app: "Lanckriet Chess", day, made: new Date(now).toISOString(), tables: L.map((x) => ({ table: x.tbl, rows: x.rows, columns: cols[x.tbl] || [] })), left_out: { can_be_made_again: [...AGAIN], secrets: [...SECRET] }, restore: "python3 tools/restore_backup.py <this file> --db <connection string>" };
  await S.put(day + "/manifest.json", new TextEncoder().encode(JSON.stringify(man, null, 1)), "application/json");
  await sql`insert into public.lc168_backup (day, tbl, rows, bytes, path) values (${day}, '*', ${L.reduce((a, x) => a + x.rows, 0)}, ${L.reduce((a, x) => a + x.bytes, 0)}, ${day + "/manifest.json"}) on conflict (day, tbl) do update set rows = excluded.rows, bytes = excluded.bytes, path = excluded.path, at = now(), error = null`;
  out.done = true;
  /* the old copies go only after a complete new one */
  const old = expired((await sql`select distinct day::text as d from public.lc168_backup`).map((x) => x.d), day);
  for (const d of old) {
    try { const p = (await sql`select path from public.lc168_backup where day = ${d} and path is not null`).map((x) => x.path); for (let i = 0; i < p.length; i += 100) await S.del(p.slice(i, i + 100)); await sql`delete from public.lc168_backup where day = ${d}`; out.removed++; }
    catch (e) { console.error("backup old", d, e); }
  }
  return out;
}

/* ---------- one day as a .tar (the files are gzipped already) ---------- */
export function tarHead(name, size, ms) {
  const b = new Uint8Array(512), put = (s, at) => { for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); }, oct = (n, l) => n.toString(8).padStart(l - 1, "0") + "\0";
  put(name.slice(0, 99), 0); put(oct(0o600, 8), 100); put(oct(0, 8), 108); put(oct(0, 8), 116); put(oct(size, 12), 124); put(oct(Math.floor(ms / 1000), 12), 136); put("        ", 148); put("0", 156); put("ustar\0" + "00", 257);
  put(b.reduce((a, x) => a + x, 0).toString(8).padStart(6, "0") + "\0 ", 148); return b;
}
async function day(ctx, d) {
  const { sql } = ctx, S = store(ctx), L = await sql`select tbl, path, at from public.lc168_backup where day = ${d} and path is not null and error is null order by (tbl = '*') desc, tbl`;
  if (!L.length || L[0].tbl !== "*") return null; let i = 0;
  await sql`update public.lc168_backup set got_at = now() where day = ${d} and tbl = '*'`;
  return new ReadableStream({ async pull(c) {
    if (i >= L.length) { c.enqueue(new Uint8Array(1024)); c.close(); return; }
    const x = L[i++]; let f; try { f = await S.get(x.path); } catch (e) { console.error("backup day", e); c.error(e); return; }
    c.enqueue(tarHead(x.path.replace("/", "-files/"), f.length, +new Date(x.at))); c.enqueue(f); if (f.length % 512) c.enqueue(new Uint8Array(512 - (f.length % 512)));
  } });
}

const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: Object.assign({ "Content-Type": "application/json" }, H) });
async function keyOk(sql, env, given) {
  const g = String(given || ""); if (g.length < 16) return false; if (env.LC168_CRON_KEY && g === env.LC168_CRON_KEY) return true;
  try { const r = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'lc168_cron_key' limit 1`; return !!r.length && r[0].s === g; } catch (e) { return false; }
}
async function owner(ctx, req) {
  const { sql, env } = ctx, tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""); if (!tok) return false;
  const u = await (ctx.fetch || fetch)(String(env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + tok, apikey: env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "" } });
  const me = u.ok ? await u.json() : null; if (!me || !me.id) return false;
  return !!(await sql.begin(async (t) => { await t`select set_config('request.jwt.claims', ${JSON.stringify({ sub: me.id, role: "authenticated" })}, true)`; return (await t`select public.is_admin() as a`)[0].a; }));
}
export async function handle(req, ctx) {
  const { sql, env } = ctx, path = new URL(req.url).pathname.replace(/^.*\/backup(?=\/|$)/, "") || "/";
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  if (path === "/cron") {
    if (!(await keyOk(sql, env, req.headers.get("x-lc168-key")))) return J({ ok: false, error: "key" }, 401);
    try { const o = await run(ctx); return J(Object.assign({ ok: !o.errors.length }, o)); } catch (e) { console.error("backup", e); return J({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 500); }
  }
  if (path === "/day") {
    if (!(await owner(ctx, req))) return J({ ok: false, error: "not_allowed" }, 403);
    let b = {}; try { b = await req.json(); } catch (e) { b = {}; } const d = String(b.day || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return J({ ok: false, error: "bad_input" }, 400);
    const s = await day(ctx, d); if (!s) return J({ ok: false, error: "no_backup" }, 404);
    return new Response(s, { headers: Object.assign({ "Content-Type": "application/x-tar", "Content-Disposition": 'attachment; filename="lanckriet-chess-' + d + '.tar"', "Cache-Control": "no-store" }, H) });
  }
  return J({ ok: false, error: "not_found" }, 404);
}
