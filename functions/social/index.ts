// Supabase Edge Function: social (build 9.85.0, LC114). Deploy with:  supabase functions deploy social --no-verify-jwt
// Secrets: IG_APP_ID, IG_APP_SECRET (9.90.0: with IG_FB_CONFIG_ID set, Instagram goes through Facebook Login for Business: IG_APP_ID = the Meta app ID, IG_APP_SECRET = App settings > Basic), TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET (SOCIAL_CRON_KEY optional: the vault key is read directly; optional TIKTOK_DIRECT=1 after TikTok's audit).
import postgres from "npm:postgres@3.4.4";
import { handle } from "./social.js";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false });
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject() }));
