// node tests/translate.test.mjs : the Edge Function `translate` (9.112.0, LC146) with fake providers and a fake database.
import { handle } from "../functions/translate/translate.js";

let P = 0, F = 0;
const t = (name, ok) => { if (ok) { P++; console.log("  ok  " + name); } else { F++; console.log("  FAIL " + name); } };
const req = (body, method = "POST") => new Request("https://x/functions/v1/translate", { method, body: method === "POST" ? JSON.stringify(body) : undefined, headers: { "content-type": "application/json" } });
const AUTO = ["So happy that you made it!", "Your schedule is ready."];
function deps(over) {
  const d = { calls: [], stored: [], known: async (texts) => texts.filter((x) => AUTO.includes(x)), put: async (lang, rows, prov) => { d.stored.push([lang, rows, prov]); return Object.keys(rows).length; } };
  d.fetch = async (url, init) => {
    d.calls.push([String(url), init]);
    if (String(url).includes("deepl")) { const b = JSON.parse(init.body); return new Response(JSON.stringify({ translations: b.text.map((x) => ({ text: "DE:" + x })) }), { status: 200 }); }
    const q = new URL(url).searchParams.get("q");
    if (over && over.mmWarn) return new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY" } }), { status: 200 });
    return new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: "FR:" + q } }), { status: 200 });
  };
  return d;
}

(async () => {
  let d = deps(), r = await handle(req({ lang: "fr", texts: ["So happy that you made it!", "Translate my homework please"] }), {}, d), j = await r.json();
  t("only automatic messages are translated (MyMemory without a key), the rest is skipped", j.ok && j.out["So happy that you made it!"] === "FR:So happy that you made it!" && !j.out["Translate my homework please"] && j.skipped === 1 && j.provider === "mymemory");
  t("the answer is stored in the cache", d.stored.length === 1 && d.stored[0][0] === "fr" && d.stored[0][2] === "mymemory");
  t("only the known text reached the provider", d.calls.length === 1 && d.calls[0][0].includes("langpair=en|fr"));

  d = deps(); r = await handle(req({ lang: "de", texts: AUTO }), { DEEPL_API_KEY: "abc:fx" }, d); j = await r.json();
  t("DeepL when its key is set (the free host for a :fx key), one call for all texts", j.provider === "deepl" && d.calls.length === 1 && d.calls[0][0].startsWith("https://api-free.deepl.com") && j.out["Your schedule is ready."] === "DE:Your schedule is ready.");
  d = deps(); r = await handle(req({ lang: "ka", texts: AUTO }), { DEEPL_API_KEY: "abc:fx" }, d); j = await r.json();
  t("a language DeepL does not have goes to MyMemory", j.provider === "mymemory" && d.calls.every((c) => c[0].includes("mymemory")));

  d = deps({ mmWarn: true }); r = await handle(req({ lang: "fr", texts: AUTO }), {}, d); j = await r.json();
  t("a MyMemory quota warning is never stored as a translation", Object.keys(j.out).length === 0 && d.stored.length === 0 && /MyMemory/.test(j.error || ""));

  d = deps(); r = await handle(req({ lang: "en", texts: AUTO }), {}, d);
  t("English or an unknown language is refused", r.status === 400 && d.calls.length === 0);
  d = deps(); r = await handle(req({ lang: "fr", texts: AUTO.concat(Array(30).fill("x".repeat(950))) }), {}, d); j = await r.json();
  t("too long texts are dropped, at most 20 texts", j.ok && d.calls.length <= 2);
  r = await handle(req(null, "GET"), {}, deps());
  t("only POST", r.status === 405);
  r = await handle(new Request("https://x/", { method: "OPTIONS" }), {}, deps());
  t("CORS preflight", r.status === 200 && r.headers.get("Access-Control-Allow-Origin") === "*");

  console.log("\n" + P + " passed, " + F + " failed");
  process.exit(F ? 1 : 0);
})();
