-- 9.109.0 (LC143): Kyenzo's test accounts (two Gmail addresses) are TESTERS: the whole road runs for them
-- (they are not the owner, so the DM-first flow is not skipped), but nothing they do counts in the data. The addresses themselves are
-- NOT in this public file: they were inserted live (insert into public.lc143_testers (email) values (...)) on 16 Dec 2026.
-- 1. lc143_testers: the e-mail addresses. _lc139_admin_email() now also answers true for a tester, so every place that already leaves the
--    owner out (smm_funnel's trigger, the sales ledger, the book -> Pro reminder) leaves the testers out too.
-- 2. lc143_tester_me(device) (signed in): a tester's device joins lc94_excluded (the funnel, the entry report and lc139's reasons skip it)
--    and that device's rows are removed at once. The app calls it after every sign-in.
-- 3. lc143_tester_device(device) (anon): ?test=1 on any link, and the owner's "Simulate first login", mark the device the same way before
--    any sign-in. Abuse can only remove the caller's own device from the statistics.
-- 4. lc143_purge() (pg_cron hourly, and once now): the DM threads (lc126_invites + lc129_guest), the app-link leads they made, the funnel
--    records, consent / feedback and the attribution rows of tester devices and tester e-mails go away once they are 6 hours old, so a test
--    that is still running keeps working. Accounts, licences, purchases, chat messages and withdrawal records are never touched.

create table if not exists public.lc143_testers (email text primary key check (email = lower(email)), note text, added_at timestamptz not null default now());
alter table public.lc143_testers enable row level security;

create or replace function public._lc143_tester(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_email, '') <> '' and exists (select 1 from public.lc143_testers t where t.email = lower(p_email)) $$;

create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_email, '') <> '' and (lower(p_email) = lower(public._lc72_owner_email())
    or exists (select 1 from public.admin_users a join auth.users u on u.id = a.user_id where lower(u.email) = lower(p_email))
    or public._lc143_tester(p_email)) $$;

-- the device's analytics rows, right away
create or replace function public._lc143_wipe_device(p_aid text) returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_aid, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return; end if;
  delete from public.lc94_funnel where aid = p_aid;
  delete from public.lc139_reasons where aid = p_aid;
  begin delete from public.lc73_hits where device = p_aid; exception when undefined_table or undefined_column then null; end;
  begin delete from public.lc30_attribution where device = p_aid; exception when undefined_table or undefined_column then null; end;
end $$;

create or replace function public.lc143_tester_me(p_aid text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is null or not (public._lc143_tester(v_email) or public._lc139_admin_email(v_email)) then return jsonb_build_object('ok', true, 'tester', false); end if;
  if coalesce(p_aid, '') ~ '^[A-Za-z0-9_-]{8,64}$' then
    insert into public.lc94_excluded (aid, why) values (p_aid, case when public._lc143_tester(v_email) then 'tester' else 'owner' end) on conflict (aid) do nothing;
    perform public._lc143_wipe_device(p_aid);
  end if;
  return jsonb_build_object('ok', true, 'tester', true, 'owner', not public._lc143_tester(v_email));
end $$;

create or replace function public.lc143_tester_device(p_aid text) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(p_aid, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  select count(*) into n from public.lc94_excluded where why = 'tester_link' and at > now() - interval '1 hour';
  if n > 200 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  insert into public.lc94_excluded (aid, why) values (p_aid, 'tester_link') on conflict (aid) do nothing;
  perform public._lc143_wipe_device(p_aid);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc143_purge() returns jsonb language plpgsql security definer set search_path = public as $$
declare toks text[]; leads uuid[]; devs text[]; n_inv int := 0; n_lead int := 0;
begin
  select coalesce(array_agg(distinct aid), '{}') into devs from public.lc94_excluded;
  select coalesce(array_agg(device), '{}') into devs from (
    select unnest(devs) device
    union select opened_device from public.lc126_invites where public._lc139_admin_email(claimed_email) and opened_device is not null) d;
  select coalesce(array_agg(token), '{}'), coalesce(array_agg(lead_id) filter (where lead_id is not null), '{}') into toks, leads
    from public.lc126_invites i
    where (i.opened_device = any(devs) or public._lc139_admin_email(i.claimed_email))
      and coalesce(i.ev_at, i.opened_at, i.created_at) < now() - interval '6 hours';
  delete from public.lc129_guest where token = any(toks);
  delete from public.smm_funnel where token = any(toks) or lead_id = any(leads) or public._lc139_admin_email(email);
  delete from public.lc126_invites where token = any(toks);
  get diagnostics n_inv = row_count;
  delete from public.smm_leads l where l.id = any(leads) and l.source = 'app_link'
    and not exists (select 1 from public.lc126_invites i where i.lead_id = l.id);
  get diagnostics n_lead = row_count;
  delete from public.smm_leads l where public._lc139_admin_email(l.app_email) and l.source = 'app_link';
  delete from public.lc141_consent where device = any(devs);
  delete from public.lc141_feedback where device = any(devs);
  delete from public.lc94_funnel where aid = any(devs);
  delete from public.lc139_reasons where aid = any(devs);
  begin delete from public.lc30_attribution where device = any(devs) or public._lc139_admin_email(email); exception when undefined_table or undefined_column then null; end;
  begin delete from public.lc73_hits where device = any(devs); exception when undefined_table or undefined_column then null; end;
  return jsonb_build_object('ok', true, 'devices', coalesce(array_length(devs, 1), 0), 'invites', n_inv, 'leads', n_lead);
end $$;

-- once: Kyenzo's earlier test runs. They used his own Chess.com name (Lanckrietchess_YT) and his two test addresses; those devices join
-- lc94_excluded and lc143_purge (below, and every hour) removes their rows once they are 6 hours old.
insert into public.lc94_excluded (aid, why)
  select distinct opened_device, 'tester' from public.lc126_invites
  where opened_device is not null and (lower(coalesce(username, '')) = 'lanckrietchess_yt' or public._lc143_tester(claimed_email))
  on conflict (aid) do nothing;
select public.lc143_purge();

revoke all on function public._lc143_tester(text), public._lc143_wipe_device(text), public.lc143_purge() from public, anon, authenticated;
revoke all on function public.lc143_tester_me(text) from public, anon;
grant execute on function public.lc143_tester_me(text) to authenticated;
grant execute on function public.lc143_tester_device(text) to anon, authenticated;

do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc143-purge';
    perform cron.schedule('lc143-purge', '17 * * * *', 'select public.lc143_purge()');
  end if;
exception when others then raise notice 'lc143-purge not scheduled: %', sqlerrm;
end $c$;
