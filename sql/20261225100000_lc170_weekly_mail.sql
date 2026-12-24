-- LC170 (24 Dec 2026, G3): "Your chess week" by mail, for members who switch it on themselves (never on by default).
-- 1. lc170_mail: who, where, the token of the way out; 2. lc170_cfg: is there a mail server (written by the function "mail"), so the app only offers
-- what can be sent; 3. lc170_get / lc170_set for the member; 4. _lc170_due / _lc170_off for the function; 5. pg_cron on Monday morning.
-- Additive; run it after the function `mail` is live. Tests: node tests/mail.test.mjs (this file on a real PostgreSQL).

create table if not exists public.lc170_cfg (id int primary key default 1 check (id = 1), ready boolean not null default false, how text, at timestamptz not null default now());
insert into public.lc170_cfg (id) values (1) on conflict do nothing;
create table if not exists public.lc170_mail (
  user_id uuid primary key references auth.users on delete cascade, email text not null, site text not null default '', username text not null default '',
  token uuid not null default gen_random_uuid(), on_at timestamptz not null default now(), last_week timestamptz, last_sent timestamptz, next_at timestamptz,
  sent int not null default 0, tries int not null default 0, error text);
create unique index if not exists lc170_mail_token on public.lc170_mail (token);
alter table public.lc170_cfg enable row level security; alter table public.lc170_mail enable row level security;
revoke all on public.lc170_cfg, public.lc170_mail from anon, authenticated;

create or replace function public.lc170_get() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'ready', coalesce((select ready from public.lc170_cfg where id = 1), false), 'on', exists (select 1 from public.lc170_mail where user_id = auth.uid()),
    'email', (select email from auth.users where id = auth.uid())) where auth.uid() is not null
$$;
create or replace function public.lc170_set(p_on boolean, p_site text default '', p_username text default '') returns jsonb language plpgsql security definer set search_path = public as $$
declare e text; s text := case when p_site in ('chesscom', 'lichess') then p_site else '' end; n text := case when p_username ~ '^[A-Za-z0-9_-]{2,30}$' then p_username else '' end;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if not coalesce(p_on, false) then delete from public.lc170_mail where user_id = auth.uid(); return jsonb_build_object('ok', true, 'on', false); end if;
  if not coalesce((select ready from public.lc170_cfg where id = 1), false) then return jsonb_build_object('ok', false, 'error', 'not_ready'); end if;
  select email into e from auth.users where id = auth.uid() and email_confirmed_at is not null;   -- only an address that is proven to be theirs
  if e is null then return jsonb_build_object('ok', false, 'error', 'no_email'); end if;
  insert into public.lc170_mail as m (user_id, email, site, username) values (auth.uid(), e, s, n)
    on conflict (user_id) do update set email = excluded.email, site = case when excluded.username <> '' then excluded.site else m.site end, username = case when excluded.username <> '' then excluded.username else m.username end, tries = 0, next_at = null, error = null;
  return jsonb_build_object('ok', true, 'on', true, 'email', e);
end $$;
revoke all on function public.lc170_get(), public.lc170_set(boolean, text, text) from public, anon;
grant execute on function public.lc170_get(), public.lc170_set(boolean, text, text) to authenticated;

-- who gets one now: the first mail comes right after somebody switched it on, the others on Monday between 06:00 and 11:00 UTC; not twice a week, not
-- after five errors in a row (99 = that address does not exist); the newest training schedule comes along
create or replace function public._lc170_due(p_max int default 30, p_now timestamptz default now()) returns table (user_id uuid, email text, site text, username text, token uuid, plan jsonb)
language sql stable security definer set search_path = public as $$
  select m.user_id, m.email, coalesce(nullif(m.site, ''), l.site, ''), coalesce(nullif(m.username, ''), l.uname, ''), m.token,
    (select p.plan from public.lc150_plans p where p.uid = m.user_id or p.token in (select i.token from public.lc126_invites i where i.claimed_uid = m.user_id) order by p.at desc limit 1)
  from public.lc170_mail m left join public.lc59_links l on l.user_id = m.user_id
  where (m.last_week is null or (m.last_week < p_now - interval '5 days' and extract(isodow from p_now at time zone 'UTC') = 1 and extract(hour from p_now at time zone 'UTC') between 6 and 10))
    and (m.next_at is null or m.next_at < p_now) and m.tries < 5
  order by m.last_week nulls first limit greatest(least(coalesce(p_max, 30), 100), 1)
$$;
create or replace function public._lc170_off(p_token uuid) returns void language sql security definer set search_path = public as $$ delete from public.lc170_mail where token = p_token $$;
revoke all on function public._lc170_due(int, timestamptz), public._lc170_off(uuid) from public, anon, authenticated;

do $v$ begin
  if not exists (select 1 from vault.secrets where name = 'lc170_cron_key') then perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'lc170_cron_key'); end if;
exception when others then raise notice 'vault: %', sqlerrm; end $v$;
do $c$ begin
  -- every 10 minutes: a new one within minutes, everybody on Monday morning, and "ready" follows the mail server
  perform cron.unschedule(jobid) from cron.job where jobname in ('lc170-mail', 'lc170-tries');
  perform cron.schedule('lc170-mail', '*/10 * * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/mail/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-lc170-key', (select decrypted_secret from vault.decrypted_secrets where name = 'lc170_cron_key')), body := '{}'::jsonb, timeout_milliseconds := 120000)$j$);
  perform cron.schedule('lc170-tries', '0 5 * * 1', $j$update public.lc170_mail set tries = 0, next_at = null where tries between 1 and 98$j$);
exception when others then raise notice 'cron: %', sqlerrm; end $c$;
