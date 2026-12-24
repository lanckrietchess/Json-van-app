// Supabase Edge Function: backup (LC168). Deploy with:  supabase functions deploy backup --no-verify-jwt
// /cron checks its own key (the vault secret lc168_cron_key, sent by pg_cron); /day asks for the owner's JWT.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./backup.js";
const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject(), fetch }));
