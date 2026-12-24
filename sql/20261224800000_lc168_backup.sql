-- LC168 (24 Dec 2026, S1 of the improvement projects): a copy of the database every night. The Supabase free plan makes none.
-- 1. lc168_backup: what was copied, per day and table ('*' = the day is complete); 2. the private bucket; 3. lc168_status() for the owner;
-- 4. pg_cron: the function "backup" every 3 minutes between 02:00 and 03:00 UTC, until the day is complete.
-- Additive. Test: node tests/backup.test.mjs (it copies a real database, empties it and puts everything back).

create table if not exists public.lc168_backup (
  day date not null, tbl text not null, rows bigint, bytes bigint, path text, at timestamptz not null default now(), error text, got_at timestamptz, primary key (day, tbl));
alter table public.lc168_backup enable row level security;
revoke all on public.lc168_backup from anon, authenticated;

do $b$ begin
  insert into storage.buckets (id, name, public, file_size_limit) values ('lc168-backups', 'lc168-backups', false, 52428800) on conflict (id) do update set public = false;
exception when others then raise notice 'bucket: %', sqlerrm; end $b$;

create or replace function public.lc168_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_admin(), false) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  return jsonb_build_object('ok', true, 'now', now(),
    'days', coalesce((select jsonb_agg(x order by x.day desc) from (select day::text, rows, bytes, at, got_at, (select count(*) from public.lc168_backup t where t.day = b.day and t.tbl <> '*') as tables from public.lc168_backup b where tbl = '*') x), '[]'::jsonb),
    'got_at', (select max(got_at) from public.lc168_backup),
    'errors', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'tbl', tbl, 'error', left(error, 160))) from public.lc168_backup where error is not null and day > current_date - 3), '[]'::jsonb));
end $$;
revoke all on function public.lc168_status() from public, anon;
grant execute on function public.lc168_status() to authenticated;

do $v$ begin
  if not exists (select 1 from vault.secrets where name = 'lc168_cron_key') then perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'lc168_cron_key'); end if;
exception when others then raise notice 'vault: %', sqlerrm; end $v$;

do $c$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'lc168-backup';
  perform cron.schedule('lc168-backup', '*/3 2 * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/backup/cron', headers := jsonb_build_object('Content-Type', 'application/json', 'x-lc168-key', (select decrypted_secret from vault.decrypted_secrets where name = 'lc168_cron_key')), body := '{}'::jsonb, timeout_milliseconds := 140000)$j$);
exception when others then raise notice 'cron: %', sqlerrm; end $c$;
