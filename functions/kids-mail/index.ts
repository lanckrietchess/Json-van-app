// Supabase Edge Function: kids-mail (build 9.93.0, LC125). Deploy with:  supabase functions deploy kids-mail --no-verify-jwt
// The routes check their own key (the vault secret kids_cron_key, sent by pg_cron) or the owner's JWT, so --no-verify-jwt is right.
// Secrets: RESEND_API_KEY + WELCOME_FROM (the same as welcome-mail; without them every mail is logged as no_mail), optional KIDS_REPLY_TO, KIDS_CRON_KEY.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./kids.js";
const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject(), fetch }));
