/* mail (LC170, 24 Dec 2026, G3 + S4): the weekly mail, and the one place that sends mail.
   POST /cron  header x-lc170-key = the vault secret lc170_cron_key (pg_cron, every 10 minutes): "Your chess week" to everybody who asked for it (a switch
               he sets himself, never on by default): the first one right away, then every Monday morning, 30 a call. The games come from the public Chess.com / Lichess APIs, the leak and the
               position from the training schedule the app stored last. No games that week = no mail. It also tells the database whether a mail server is
               set, so the app only offers the mail when it can be sent. First of all it sends what waits in public.lc170_out: single messages of other
               features (LC171: "your gift is ready", "Tom opened your gift"), never a list, so without an unsubscribe link.
   POST /send  the same header: {to, subject, html, text} for the other functions.
   POST /off?t=<token>  out of the list without signing in: the "Unsubscribe" button of the mail program (RFC 8058) and the page mail-off.html on the
               site (Supabase does not serve web pages from a function). A GET never does it: scanners open links by themselves.
   Sends through any SMTP server on port 465 (Gmail: an app password; Supabase allows 465, not 25 or 587), else through Resend.
   Test: node tests/mail.test.mjs. */
const APP = String((globalThis.Deno && Deno.env && Deno.env.get("SITE_URL")) || "https://lanckrietchesstrainerhub.vercel.app").replace(/\/+$/, ""), enc = new TextEncoder(), dec = new TextDecoder();
const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const b64 = (s) => { const b = enc.encode(s); let o = ""; for (let i = 0; i < b.length; i++) o += String.fromCharCode(b[i]); return btoa(o); };
const lines = (s) => b64(s).replace(/.{76}/g, "$&\r\n");
const word = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : (s.match(/[\s\S]{1,30}/gu) || []).map((x) => "=?UTF-8?B?" + b64(x) + "?=").join("\r\n "));
export const mailOk = (a) => /^[^\s<>"',;:\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(a || "")) && String(a).length < 255;
export const ready = (env) => (env.SMTP_USER && env.SMTP_PASS ? "smtp" : env.RESEND_API_KEY && env.WELCOME_FROM ? "resend" : "");

/* ---------- sending ---------- */
export function message(env, m, now) {
  const from = env.MAIL_FROM || "Kyenzo Lanckriet <" + env.SMTP_USER + ">", p = from.match(/^(.*)<([^>]+)>\s*$/), id = crypto.randomUUID(), B = "lc" + id.replace(/-/g, "");
  const H = ["From: " + (p ? word(p[1].trim()) + " <" + p[2].trim() + ">" : from), "To: <" + m.to + ">", "Subject: " + word(String(m.subject).replace(/[\r\n]+/g, " ").slice(0, 160)), "Date: " + new Date(now).toUTCString().replace("GMT", "+0000"), "Message-ID: <" + id + "@lanckrietchess>", "MIME-Version: 1.0"];
  if (m.off) H.push("List-Unsubscribe: <" + m.off + ">", "List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  H.push('Content-Type: multipart/alternative; boundary="' + B + '"');
  const part = (t, s) => "--" + B + "\r\nContent-Type: " + t + "; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" + lines(s) + "\r\n";
  return H.join("\r\n") + "\r\n\r\n" + part("text/plain", m.text) + part("text/html", m.html) + "--" + B + "--\r\n";
}
/* one connection, many mails: open() then send(m)…, end() */
export async function smtp(ctx) {
  const { env } = ctx, c = await ctx.connect(env.SMTP_HOST || "smtp.gmail.com", +(env.SMTP_PORT || 465)); let buf = "";
  const say = (s) => c.write(enc.encode(s + "\r\n"));
  const hear = async (want, what) => {
    for (;;) {
      const m = buf.match(/^((?:\d{3}-[^\n]*\n)*)(\d{3})(?: [^\n]*)?\n/); if (m) { buf = buf.slice(m[0].length); if (!want.includes(+m[2])) throw Object.assign(new Error(what + ": " + m[0].trim().slice(0, 160)), { code: +m[2] }); return m[0]; }
      const x = await c.read(); if (!x) throw new Error(what + ": the mail server closed the line"); buf += dec.decode(x);
    }
  };
  try {
    await hear([220], "greeting"); await say("EHLO lanckrietchess"); await hear([250], "EHLO");
    await say("AUTH PLAIN " + b64("\0" + env.SMTP_USER + "\0" + String(env.SMTP_PASS).replace(/\s+/g, ""))); await hear([235], "sign in");
  } catch (e) { c.close(); throw e; }
  const me = ((env.MAIL_FROM || "").match(/<([^>]+)>/) || [0, env.SMTP_USER])[1];
  return {
    send: async (m) => {
      if (!mailOk(m.to)) throw new Error("address");
      try { await say("MAIL FROM:<" + me + ">"); await hear([250], "from"); await say("RCPT TO:<" + m.to + ">"); await hear([250, 251], "to"); await say("DATA"); await hear([354], "data"); await c.write(enc.encode(message(env, m, ctx.now || Date.now()).replace(/\r\n\./g, "\r\n.."))); await say("."); await hear([250], "sent"); }
      catch (e) { if (e.code) { await say("RSET"); await hear([250], "reset"); } throw e; }
    },
    end: async () => { try { await say("QUIT"); await hear([221], "bye"); } catch (e) { /* the mails are gone already */ } c.close(); },
  };
}
async function post(ctx) {
  const how = ready(ctx.env); if (!how) return null; if (how === "smtp") return smtp(ctx);
  return { end: async () => {}, send: async (m) => {
    const r = await (ctx.fetch || fetch)("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + ctx.env.RESEND_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from: ctx.env.WELCOME_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.off ? { "List-Unsubscribe": "<" + m.off + ">", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined }) });
    if (!r.ok) throw new Error("Resend HTTP " + r.status + " " + (await r.text()).slice(0, 160));
  } };
}

/* ---------- the week (pure) ---------- */
const DRAWN = /^(agreed|repetition|stalemate|insufficient|50move|timevsinsufficient)$/;
export function chesscom(list, me) {
  const u = String(me).toLowerCase();
  return (list || []).filter((g) => g && g.rules === "chess" && g.end_time && g.white && g.black).map((g) => { const w = String(g.white.username || "").toLowerCase() === u, a = w ? g.white : g.black, b = w ? g.black : g.white; return { at: g.end_time * 1000, r: a.result === "win" ? "w" : DRAWN.test(a.result) ? "d" : "l", tc: g.time_class || "", me: +a.rating || 0, opp: +b.rating || 0 }; });
}
export function lichess(text, me) {
  const u = String(me).toLowerCase(), out = [];
  for (const l of String(text || "").split("\n")) {
    let g; try { g = JSON.parse(l); } catch (e) { continue; } if (!g || g.variant !== "standard" || !g.lastMoveAt || !g.players) continue;
    const w = String((g.players.white.user || {}).name || "").toLowerCase() === u, a = w ? g.players.white : g.players.black, b = w ? g.players.black : g.players.white;
    out.push({ at: +g.lastMoveAt, r: !g.winner ? "d" : (g.winner === "white") === w ? "w" : "l", tc: g.speed || "", me: (+a.rating || 0) + (+a.ratingDiff || 0), opp: +b.rating || 0 });
  }
  return out;
}
export function week(games, now) {
  const a = now - 7 * 864e5, L = games.filter((g) => g.at > a && g.at <= now).sort((x, y) => x.at - y.at); if (!L.length) return null;
  const n = (k) => L.filter((g) => g.r === k).length, T = {}; L.forEach((g) => { T[g.tc] = (T[g.tc] || 0) + 1; }); const tc = Object.keys(T).sort((x, y) => T[y] - T[x])[0];
  const q = L.filter((g) => g.tc === tc && g.me), b4 = games.filter((g) => g.at <= a && g.tc === tc && g.me).sort((x, y) => y.at - x.at)[0], from = b4 ? b4.me : q.length > 1 ? q[0].me : 0, to = q.length ? q[q.length - 1].me : 0;
  const best = L.filter((g) => g.r === "w" && g.opp && g.me && g.opp - g.me >= 40).sort((x, y) => y.opp - x.opp)[0];
  return { n: L.length, w: n("w"), l: n("l"), d: n("d"), rating: from && to ? { from, to, d: to - from, tc } : null, beat: best ? best.opp : 0 };
}
const LET = { M: ["Move", "What did their last move change?"], S: ["Specifics", "Which of my pieces is loose after my move?"], P: ["Priorities", "My checks, captures and attacks first, then theirs."], C: ["Calculation", "What is their best reply?"], T: ["Time", "Is this a critical moment? Then take your time."] };
const sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n), sq = (s) => /^[a-h][1-8]$/.test(s || "");
export function weekMail(w, plan, token, base) {
  const off = base + "/functions/v1/mail/off?t=" + token, stop = APP + "/mail-off.html?t=" + token, p = plan || {}, k = LET[p.lead] ? p.lead : (p.wps || []).map((x) => x.k).find((x) => LET[x]) || "", x = (p.mistakes || []).find((m) => m && /^[1-8a-zA-Z\/]+ [wb] /.test(m.fen || "") && m.san && sq(m.from) && sq(m.to));
  const r = w.rating, score = w.w + " won, " + w.l + " lost" + (w.d ? ", " + w.d + " drawn" : ""), gm = w.n + (w.n === 1 ? " game" : " games");
  const subject = gm + (r && r.d > 0 ? ", " + sign(r.d) + " rating" : ", " + w.w + " won") + (x ? ". And one position to fix." : ". Your chess week.");
  const img = x ? base + "/functions/v1/social/board.png?fen=" + encodeURIComponent(x.fen) + "&bad=" + x.from + x.to + (x.side === "b" ? "&flip=1" : "") : "", no = x ? (x.no ? x.no + (x.side === "b" ? "…" : ". ") : "") + x.san : "";
  const L = [["Your chess week", gm + ": " + score + "." + (r ? " " + (r.d === 0 ? "Your rating stayed at " + r.to + "." : "Your " + (r.tc || "") + " rating went from " + r.from + " to " + r.to + ".") : "") + (w.beat ? " You beat a " + w.beat + "." : "")]];
  if (k) L.push(["What costs you most: " + LET[k][0], "Ask it on every move this week: “" + LET[k][1] + "”"]);
  const cta = x ? ["Find the better move", APP + "/app.html?src=mail#my-mistakes"] : ["See my chess week", APP + "/app.html?src=mail#week"];
  const text = L.map((a) => a[0] + "\n" + a[1]).join("\n\n") + (x ? "\n\nThis was your move: " + no + ". What was better?" : "") + "\n\n" + cta[0] + ": " + cta[1] + "\n\nKyenzo\n\n--\nYou get this because you asked for your weekly mail in the Lanckriet Chess app. Stop it: " + stop + "\nKyenzo Lanckriet, Middelkerke, Belgium";
  const P = 'style="margin:0 0 18px;font-size:16px;line-height:1.55;color:#334155"', H2 = 'style="margin:0 0 4px;font-size:18px;line-height:1.3;color:#0f172a"';
  const html = '<!doctype html><html lang="en"><body style="margin:0;background:#eef2f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">'
    + '<tr><td style="background:#0f172a;padding:26px 28px"><p style="margin:0;color:#38bdf8;font-size:14px;font-weight:700">Lanckriet Chess</p><h1 style="margin:6px 0 0;color:#f8fafc;font-size:28px;line-height:1.15">' + E(r && r.d > 0 ? sign(r.d) + " this week" : gm + " this week") + "</h1></td></tr>"
    + '<tr><td style="padding:26px 28px 6px">' + L.map((a) => "<h2 " + H2 + ">" + E(a[0]) + "</h2><p " + P + ">" + E(a[1]) + "</p>").join("")
    + (x ? "<h2 " + H2 + ">This was your move: " + E(no) + "</h2><p " + P + '>What was better? Look first, then check it in the app.</p><a href="' + E(cta[1]) + '"><img src="' + E(img) + '" width="464" alt="The position, with your move in red" style="display:block;width:100%;height:auto;border-radius:12px"></a>' : "")
    + '<p style="margin:22px 0 26px"><a href="' + E(cta[1]) + '" style="display:inline-block;background:#38bdf8;color:#0f172a;font-weight:700;font-size:16px;text-decoration:none;padding:14px 24px;border-radius:12px">' + E(cta[0]) + "</a></p><p " + P + ">Kyenzo</p></td></tr>"
    + '<tr><td style="padding:16px 28px 24px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#64748b">You get this because you asked for your weekly mail in the app. <a href="' + E(stop) + '" style="color:#64748b">Stop this mail</a>.<br>Kyenzo Lanckriet, Middelkerke, Belgium</td></tr></table></td></tr></table></body></html>';
  return { subject, text, html, off };
}

/* one message of another feature: the text, one button, my name */
export function plainMail(m) {
  const href = /^https:\/\//.test(m.href || "") ? m.href : APP + (/^\//.test(m.href || "") ? m.href : "/app.html" + (/^#/.test(m.href || "") ? m.href : "")), label = String(m.label || "Open the app"), body = String(m.body || "");
  const text = body + "\n\n" + label + ": " + href + "\n\nKyenzo\n\n--\nKyenzo Lanckriet, Middelkerke, Belgium";
  const html = '<!doctype html><html lang="en"><body style="margin:0;background:#eef2f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">'
    + '<tr><td style="background:#0f172a;padding:24px 28px"><p style="margin:0;color:#38bdf8;font-size:14px;font-weight:700">Lanckriet Chess</p><h1 style="margin:6px 0 0;color:#f8fafc;font-size:24px;line-height:1.2">' + E(m.subject) + "</h1></td></tr>"
    + '<tr><td style="padding:26px 28px 10px"><p style="margin:0 0 22px;font-size:16px;line-height:1.55;color:#334155">' + E(body).replace(/\n/g, "<br>") + '</p><p style="margin:0 0 26px"><a href="' + E(href) + '" style="display:inline-block;background:#38bdf8;color:#0f172a;font-weight:700;font-size:16px;text-decoration:none;padding:14px 24px;border-radius:12px">' + E(label) + '</a></p><p style="margin:0 0 18px;font-size:16px;color:#334155">Kyenzo</p></td></tr>'
    + '<tr><td style="padding:16px 28px 24px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#64748b">Kyenzo Lanckriet, Middelkerke, Belgium</td></tr></table></td></tr></table></body></html>';
  return { to: m.to_email, subject: m.subject, text, html };
}
/* ---------- the job ---------- */
const errOf = (e) => { const t = String((e && e.message) || e).slice(0, 200); return { t, gone: /\b5\.1\.\d/.test(t) || t === "address", full: !e.code || e.code === 421 || (e.code >= 530 && e.code < 550) || /\b[45]\.4\.5/.test(t) }; };
const UA = { "User-Agent": "LanckrietChessTrainingHub/1.0 (+" + APP + ")" };
async function gamesOf(ctx, site, name, now) {
  const f = ctx.fetch || fetch;
  if (site === "lichess") { const r = await f("https://lichess.org/api/games/user/" + encodeURIComponent(name) + "?max=300&moves=false&finished=true&perfType=bullet,blitz,rapid,classical,correspondence&since=" + (now - 21 * 864e5), { headers: Object.assign({ Accept: "application/x-ndjson" }, UA) }); return r.ok ? lichess(await r.text(), name) : null; }
  const m = new Set([new Date(now), new Date(now - 21 * 864e5)].map((d) => d.getUTCFullYear() + "/" + String(d.getUTCMonth() + 1).padStart(2, "0"))); let all = [], ok = false;
  for (const x of m) { const r = await f("https://api.chess.com/pub/player/" + encodeURIComponent(String(name).toLowerCase()) + "/games/" + x, { headers: UA }); if (r.status === 404) { ok = true; continue; } if (!r.ok) return null; ok = true; all = all.concat(chesscom(((await r.json()) || {}).games, name)); }
  return ok ? all : null;
}
export async function run(ctx) {
  const { sql, env } = ctx, now = ctx.now || Date.now(), how = ready(env), out = { how, sent: 0, quiet: 0, failed: 0, later: 0 }, base = String(env.SUPABASE_URL || "").replace(/\/+$/, "");
  await sql`update public.lc170_cfg set ready = ${!!how}, how = ${how}, at = now()`; if (!how) return out;
  let W = []; try { W = await sql`select * from public._lc170_out_due(20)`; } catch (e) { W = []; }                                   // before 9.128.0 there is no such list
  const L = await sql`select * from public._lc170_due(${ctx.max || 30}, ${new Date(now)}::timestamptz)`; if (!L.length && !W.length) return out; const box = await post(ctx);
  try {
    for (const m of W) {
      try { await box.send(plainMail(m)); out.sent++; await sql`update public.lc170_out set sent_at = now(), error = null where id = ${m.id}`; }
      catch (e) { const x = errOf(e); out.failed++; console.error("mail", x.t); await sql`update public.lc170_out set error = ${x.t}, tries = ${x.gone ? 99 : x.full ? m.tries : m.tries + 1}, next_at = now() + interval '1 hour' where id = ${m.id}`; if (x.full && !x.gone) return out; }
      if (ctx.pause !== 0) await new Promise((r) => setTimeout(r, ctx.pause || 700));
    }
    for (const s of L) {
      let g = null; try { g = s.username ? await gamesOf(ctx, s.site, s.username, now) : []; } catch (e) { g = null; }
      if (g === null) { out.later++; await sql`update public.lc170_mail set next_at = now() + interval '30 minutes', tries = tries + 1 where user_id = ${s.user_id}`; continue; }
      const w = week(g, now); if (!w) { out.quiet++; await sql`update public.lc170_mail set last_week = ${new Date(now)}, tries = 0 where user_id = ${s.user_id}`; continue; }
      const m = weekMail(w, s.plan, s.token, base);
      try { await box.send(Object.assign({ to: s.email }, m)); out.sent++; await sql`update public.lc170_mail set last_week = ${new Date(now)}, last_sent = now(), sent = sent + 1, tries = 0, error = null where user_id = ${s.user_id}`; }
      catch (e) {
        const { t, gone, full } = errOf(e); out.failed++; console.error("mail", t);
        if (gone) await sql`update public.lc170_mail set error = ${t}, tries = 99 where user_id = ${s.user_id}`;                     // nobody lives there: not again until he switches it on with a new address
        else await sql`update public.lc170_mail set error = ${t}, tries = tries + ${full ? 0 : 1}, next_at = now() + interval '2 hours' where user_id = ${s.user_id}`;
        if (full) break;                                                                                                            // the server itself says no (sign-in, today's limit): the rest later
      }
      if (ctx.pause !== 0) await new Promise((r) => setTimeout(r, ctx.pause || 700));
    }
  } finally { await box.end(); }
  return out;
}
const J = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
async function keyOk(sql, env, given) {
  const g = String(given || ""); if (g.length < 16) return false; if (env.LC170_CRON_KEY && g === env.LC170_CRON_KEY) return true;
  try { const r = await sql`select decrypted_secret as s from vault.decrypted_secrets where name = 'lc170_cron_key' limit 1`; return !!r.length && r[0].s === g; } catch (e) { return false; }
}
export async function handle(req, ctx) {
  const { sql, env } = ctx, u = new URL(req.url), path = u.pathname.replace(/^.*\/mail(?=\/|$)/, "") || "/";
  if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
  if (path === "/off") {
    const t = String(u.searchParams.get("t") || ""); if (!/^[0-9a-f-]{36}$/.test(t)) return J({ ok: false, error: "bad_link" }, 400);
    await sql`select public._lc170_off(${t}::uuid)`; return J({ ok: true });   // the same answer for an unknown token: nothing to learn here
  }
  if (!(await keyOk(sql, env, req.headers.get("x-lc170-key")))) return J({ ok: false, error: "key" }, 401);
  if (path === "/cron") { try { return J(Object.assign({ ok: true }, await run(ctx))); } catch (e) { console.error("mail", e); return J({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 500); } }
  if (path === "/send") {
    let b = {}; try { b = await req.json(); } catch (e) { b = {}; } if (!mailOk(b.to) || !b.subject || !b.text) return J({ ok: false, error: "bad_input" }, 400); if (!ready(env)) return J({ ok: false, error: "no_mail" }, 503);
    let box; try { box = await post(ctx); await box.send({ to: b.to, subject: String(b.subject), text: String(b.text), html: String(b.html || "<pre>" + E(b.text) + "</pre>") }); return J({ ok: true }); } catch (e) { return J({ ok: false, error: String((e && e.message) || e).slice(0, 200) }, 502); } finally { if (box) await box.end(); }
  }
  return J({ ok: false, error: "not_found" }, 404);
}
