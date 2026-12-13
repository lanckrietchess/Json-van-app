-- 9.107.0: three functions called gen_random_bytes (pgcrypto, in the schema "extensions" on Supabase) with search_path = public only,
-- so every DM session (lc136_session), every personal app link (smm_invite_create, _smm_invite_auto) failed live with
-- "function gen_random_bytes(integer) does not exist": nobody ever got a DM thread. Ran live on 13 Dec 2026.
alter function public._smm_invite_auto(uuid, uuid) set search_path = public, extensions;
alter function public.lc136_session(text, text, text, text, text, text) set search_path = public, extensions;
alter function public.smm_invite_create(uuid, uuid, text, text, text, text) set search_path = public, extensions;
