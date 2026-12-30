-- LC203 (9.139.0): the answers on /start are kept for 400 days at most, and a test device leaves nothing. Once a night. Run after 20270107100000_lc203_start.sql.
-- A file of its own because it deletes: the Supabase connector asks Kyenzo before it runs. Test: python3 tests/lc203_sql.test.py
create or replace function public.lc203_purge() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.lc203_starts s where exists (select 1 from public.lc94_excluded e where e.aid = s.device) or opened_at < now() - interval '400 days';
  get diagnostics n = row_count; return n;
end $$;
do $$ begin
  perform cron.unschedule('lc203-purge') where exists (select 1 from cron.job where jobname = 'lc203-purge');
  perform cron.schedule('lc203-purge', '41 3 * * *', 'select public.lc203_purge()');
exception when others then raise notice 'lc203: no pg_cron here (%)', sqlerrm; end $$;

revoke all on function public.lc203_purge() from public, anon, authenticated;
