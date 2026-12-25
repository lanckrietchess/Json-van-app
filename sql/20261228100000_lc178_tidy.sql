-- LC178 (9.129.0): the two new tables are kept clean every night. This file REMOVES rows, so it goes live only after a tap of the owner.
--   lc174_months   the goal and the numbers of somebody's month of Pro: gone when the account is gone
--   lc177_errors   what broke on a phone: 60 days, as the privacy page says
create or replace function public._lc178_tidy() returns jsonb language plpgsql security definer set search_path = public as $$
declare m int; e int;
begin
  delete from public.lc174_months x where not exists (select 1 from auth.users u where u.id = x.uid);
  get diagnostics m = row_count;
  delete from public.lc177_errors where at < now() - interval '60 days';
  get diagnostics e = row_count;
  return jsonb_build_object('ok', true, 'months', m, 'errors', e);
end $$;
revoke all on function public._lc178_tidy() from public, anon, authenticated;
do $c$ begin perform cron.schedule('lc178-tidy', '47 3 * * *', 'select public._lc178_tidy()'); exception when others then raise notice 'cron: %', sqlerrm; end $c$;
