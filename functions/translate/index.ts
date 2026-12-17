// Supabase Edge Function: translate (build 9.112.0, LC146). Deploy with:  supabase functions deploy translate --no-verify-jwt
// Optional secrets: DEEPL_API_KEY (DeepL API Free, 500,000 characters a month), MYMEMORY_EMAIL (bigger MyMemory limit).
// Run sql/20261217100000_lc146_lc147_translate_students_video.sql first.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./translate.js";

const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;

const deps = {
  fetch,
  async known(texts: string[]) {
    if (!sql) return [];
    const r = await sql`select public._lc146_tr_known(${texts}::text[]) as k`;
    return r[0].k || [];
  },
  async put(lang: string, rows: Record<string, string>, provider: string) {
    if (!sql) return 0;
    const r = await sql`select public._lc146_tr_put(${lang}, ${sql.json(rows)}, ${provider}) as n`;
    return r[0].n;
  },
};

Deno.serve((req: Request) => handle(req, Deno.env.toObject(), deps));
