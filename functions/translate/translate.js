// Supabase Edge Function `translate` (9.112.0, LC146): the AUTOMATIC DM messages in the person's language, on phones too
// (Chrome's on-device translator only exists on computers). Only texts that are lines of real automatic messages are translated
// (deps.known -> public._lc146_tr_known), so this is never a free translation service; every answer is stored (deps.put ->
// public._lc146_tr_cache) and the app reads the cache first (lc146_tr_get), so each sentence is translated once per language.
// Providers: DeepL when the secret DEEPL_API_KEY is set (free plan: 500,000 characters a month), else MyMemory (no key; with
// MYMEMORY_EMAIL a bigger daily limit). Kyenzo's own messages and the person's own messages are never sent here.
export const LANGS = { nl: "NL", fr: "FR", de: "DE", es: "ES", pt: "PT-BR", pl: "PL", hu: "HU", hr: "HR", nb: "NB", ru: "RU", uk: "UK", ka: "", hy: "", kk: "", az: "", he: "", hi: "", fil: "", tr: "TR" };
const MM = { fil: "tl", nb: "no" };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: Object.assign({ "Content-Type": "application/json" }, cors) });

async function deepl(env, f, lang, texts) {
  const host = /:fx$/.test(env.DEEPL_API_KEY) ? "https://api-free.deepl.com" : "https://api.deepl.com";
  const r = await f(host + "/v2/translate", { method: "POST", headers: { "Authorization": "DeepL-Auth-Key " + env.DEEPL_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text: texts, source_lang: "EN", target_lang: LANGS[lang] }) });
  if (!r.ok) throw new Error("DeepL HTTP " + r.status);
  const j = await r.json();
  return (j.translations || []).map((t) => String(t.text || ""));
}
async function mymemory(env, f, lang, text) {
  const u = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=en|" + (MM[lang] || lang) + (env.MYMEMORY_EMAIL ? "&de=" + encodeURIComponent(env.MYMEMORY_EMAIL) : "");
  const r = await f(u);
  if (!r.ok) throw new Error("MyMemory HTTP " + r.status);
  const j = await r.json();
  const t = String(j && j.responseData && j.responseData.translatedText || "");
  if (+j.responseStatus !== 200 || !t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(t)) throw new Error("MyMemory: " + (t || j.responseDetails || "no answer").slice(0, 120));
  return t;
}

export async function handle(req, env, deps) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let b = null; try { b = await req.json(); } catch (e) { return json({ ok: false, error: "bad_json" }, 400); }
  const lang = String(b && b.lang || "");
  if (!Object.prototype.hasOwnProperty.call(LANGS, lang)) return json({ ok: false, error: "bad_lang" }, 400);
  const texts = Array.from(new Set((Array.isArray(b.texts) ? b.texts : []).map((t) => String(t || "").trim()).filter((t) => t.length >= 4 && t.length <= 900))).slice(0, 20);
  if (!texts.length) return json({ ok: true, out: {} });
  const known = new Set(await deps.known(texts));
  const todo = texts.filter((t) => known.has(t));
  const out = {}; let provider = "", err = "";
  if (todo.length) {
    const f = deps.fetch || fetch;
    try {
      if (env.DEEPL_API_KEY && LANGS[lang]) { const r = await deepl(env, f, lang, todo); todo.forEach((t, i) => { if (r[i]) out[t] = r[i]; }); provider = "deepl"; }
      else { provider = "mymemory"; for (const t of todo) { try { out[t] = await mymemory(env, f, lang, t); } catch (e) { err = String(e.message || e); break; } } }
    } catch (e) { err = String(e.message || e); }
    if (Object.keys(out).length) await deps.put(lang, out, provider);
  }
  return json({ ok: true, out, provider, skipped: texts.length - todo.length, error: err || undefined });
}
