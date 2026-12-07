-- 9.92.2 (7 Dec 2026): one-time tokens for the stripe function's owner-only `ops` route (list / replay the webhook events Stripe could
-- not deliver). Service role only: RLS on, no grants. A token is inserted by SQL with a short expiry and deleted after use.
create table if not exists public.lc_ops_tokens (token text primary key, note text, expires_at timestamptz not null, created_at timestamptz not null default now());
alter table public.lc_ops_tokens enable row level security;
revoke all on public.lc_ops_tokens from anon, authenticated, public;
-- The signing secret of a webhook endpoint the stripe function created itself (ops `endpoint`): Stripe shows it only once, at creation.
create table if not exists public.lc_stripe_whsec (endpoint_id text primary key, secret text not null, active boolean not null default true, created_at timestamptz not null default now());
alter table public.lc_stripe_whsec enable row level security;
revoke all on public.lc_stripe_whsec from anon, authenticated, public;
