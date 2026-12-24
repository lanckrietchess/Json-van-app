// Supabase Edge Function: mail (LC170). Deploy with:  supabase functions deploy mail --no-verify-jwt
// Secrets: SMTP_USER + SMTP_PASS (a Gmail address and its app password; optional SMTP_HOST, SMTP_PORT, MAIL_FROM), or RESEND_API_KEY + WELCOME_FROM.
// Without them nothing is sent and the app does not offer the mail.
import postgres from "npm:postgres@3.4.4";
import { handle } from "./mail.js";
const dbUrl = Deno.env.get("SUPABASE_DB_URL");
const sql = dbUrl ? postgres(dbUrl, { max: 1, prepare: false }) : null;
const connect = async (hostname: string, port: number) => {
  const c = await Deno.connectTls({ hostname, port }), b = new Uint8Array(8192);
  return { read: async () => { const n = await c.read(b); return n === null ? null : b.slice(0, n); }, write: async (x: Uint8Array) => { let i = 0; while (i < x.length) i += await c.write(x.subarray(i)); }, close: () => { try { c.close(); } catch (_e) { /* closed already */ } } };
};
Deno.serve((req: Request) => handle(req, { sql, env: Deno.env.toObject(), fetch, connect }));
