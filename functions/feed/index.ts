// Supabase Edge Function: feed (LC169). Deploy with:  supabase functions deploy feed --no-verify-jwt
// It checks GitHub's own signed identity of the running workflow, so there is no key to keep on either side.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./feed.js";
const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject(), fetch }));
