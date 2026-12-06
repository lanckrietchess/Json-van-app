-- 9.90.0 (server only): Instagram through Facebook Login for Business (functions/social/fblogin.js).
-- The token is then the Page token of the Page that holds the Instagram account; the account keeps that Page id so a
-- webhook entry matches the workspace by the Instagram id or the Page id. No grants change (both tables stay RLS on, no grants).
alter table public.smm_accounts  add column if not exists page_id text;
alter table public.social_tokens add column if not exists page_id text;
create index if not exists smm_accounts_page_idx on public.smm_accounts (page_id) where page_id is not null;
