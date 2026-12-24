// Supabase Edge Function: push (LC166). Deploy with:  supabase functions deploy push --no-verify-jwt
// /cron checks its own key (the vault secret lc166_cron_key, sent by pg_cron); /hello only writes to the push address that belongs to the device.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./push.js";
const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject(), fetch }));
