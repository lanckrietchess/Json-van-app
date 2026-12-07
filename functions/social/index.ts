// Supabase Edge Function: social (build 9.93.0, LC114 + LC121 + LC122 + LC122b + Facebook Login for Business + LC122d Inbox / Playbook / TikTok per workspace + LC122e triggers, content, KPI model). Deploy with:  supabase functions deploy social --no-verify-jwt
// Secrets: IG_APP_ID, IG_APP_SECRET, IG_FB_CONFIG_ID (Facebook Login for Business: IG_APP_ID = the Meta app ID, IG_APP_SECRET = App settings > Basic), IG_WEBHOOK_VERIFY_TOKEN, TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET (optional: SOCIAL_CRON_KEY, TIKTOK_DIRECT=1, MEMBER_SOCIAL=on, TIKTOK_SMM_SCOPES). See functions/social/.env.example.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./social.js";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false });
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject() }));
