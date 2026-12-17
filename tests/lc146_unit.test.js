/* 9.112.0: LC146 (the automatic messages in the person's language, free AI in two taps) and the Edge Function `translate`.
   node tests/lc146_unit.test.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log("  ok  " + n); } else { fail++; console.log("  FAIL " + n + (x !== undefined ? " " + JSON.stringify(x).slice(0, 300) : "")); } };
const store = {}, calls = [];
const fetchStub = async (u, o) => { calls.push([u, o && o.body]); if (/lc146_tr_get/.test(u)) return { ok: true, json: async () => ({ ok: true, out: { "Cached line here.": "Ligne en cache." } }) };
  if (/functions\/v1\/translate/.test(u)) { const b = JSON.parse(o.body); const out = {}; b.texts.forEach((x) => out[x] = "FR:" + x); return { ok: true, json: async () => ({ ok: true, out }) }; } return { ok: false }; };
const ctx = { console, window: {}, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }, setTimeout, Date, Math, JSON, fetch: fetchStub,
  CONFIG: { features: { supabase: { url: "https://x.supabase.co", anonKey: "anon" } } } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "lc146.js"), "utf8") + "\n;this.LC146=LC146;", ctx);
const L = ctx.LC146;
t("provOf: the provider is read from the key", L.provOf("AIzaSyA1234567890abcdefghijkl") === "gemini" && L.provOf("gsk_abcdefghijklmnopqrstuvwxyz") === "groq" && L.provOf("sk-or-v1-abcdefghijklmnopqrstuvwxyz") === "openrouter"
  && L.provOf("sk-ant-api03-abcdefghijklmnopqrstuvwxyz") === "anthropic" && L.provOf("sk-proj-abcdefghijklmnopqrstuvwxyz") === "openai" && L.provOf("hello") === "");
(async () => {
  const out = await L.mt("fr", ["Cached line here.", "A new automatic line."]);
  t("mt: 9.113.0: the fixed translations first, then the cache, then the translate function for what is missing", out["Cached line here."] === "Ligne en cache." && out["A new automatic line."] === "FR:A new automatic line." && calls.length === 3 && /data\/i18n\/auto\/fr\.json/.test(calls[0][0]) && /lc146_tr_get/.test(calls[1][0]) && /translate/.test(calls[2][0]));
  const n = calls.length; const again = await L.mt("fr", ["A new automatic line."]);
  t("mt: a translated line is kept on the device (no second call)", again["A new automatic line."] === "FR:A new automatic line." && calls.length === n);
  t("mt: English is never sent", Object.keys(await L.mt("en", ["x y z"])).length === 0 && calls.length === n);
  /* the Edge Function */
  const T = await import(path.join(__dirname, "..", "functions", "translate", "translate.js"));
  const put = []; const deps = { known: async (tx) => tx.filter((x) => /automatic/.test(x)), put: async (l, r, p) => put.push([l, r, p]),
    fetch: async (u) => ({ ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: "NL:" + decodeURIComponent(/q=([^&]+)/.exec(u)[1]) } }) }) };
  const req = (b) => new Request("https://f/translate", { method: "POST", body: JSON.stringify(b) });
  let r = await (await T.handle(req({ lang: "nl", texts: ["An automatic message line.", "Translate my essay for free please"] }), {}, deps)).json();
  t("translate: only lines of real automatic messages are translated (never a free translation service)", r.ok && r.out["An automatic message line."] === "NL:An automatic message line." && !r.out["Translate my essay for free please"] && r.skipped === 1 && r.provider === "mymemory");
  t("translate: every answer is stored", put.length === 1 && put[0][0] === "nl" && put[0][2] === "mymemory");
  r = await (await T.handle(req({ lang: "xx", texts: ["An automatic message line."] }), {}, deps)).json();
  t("translate: an unknown language is refused", r.ok === false && r.error === "bad_lang");
  const deeplDeps = Object.assign({}, deps, { fetch: async (u, o) => { t("translate: DeepL with the secret (free plan host for a :fx key)", /api-free\.deepl\.com/.test(u) && /DeepL-Auth-Key/.test(o.headers.Authorization)); return { ok: true, json: async () => ({ translations: [{ text: "DE!" }] }) }; } });
  r = await (await T.handle(req({ lang: "de", texts: ["An automatic message line."] }), { DEEPL_API_KEY: "k:fx" }, deeplDeps)).json();
  t("translate: DeepL answer used", r.out["An automatic message line."] === "DE!" && r.provider === "deepl");
  const warn = Object.assign({}, deps, { fetch: async () => ({ ok: true, json: async () => ({ responseStatus: 429, responseData: { translatedText: "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY" } }) }) });
  r = await (await T.handle(req({ lang: "fr", texts: ["An automatic message line."] }), {}, warn)).json();
  t("translate: a MyMemory quota warning is never stored as a translation", r.ok && !Object.keys(r.out).length && /MyMemory/.test(r.error));
  console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
