-- LC135 (9.99.0): the in-app DM after the personal link, part 2: the language, the Pro tour, the calm check-in and the book downsell.
-- Builds on LC129 (sql/20261209100000_lc129_dm_funnel_triggers.sql): the guest thread (lc129_guest), _lc129_deliver (the guest
-- thread, or the coach chat once the person signed in) and lc126_invites (one row per personal link).
--   1. lc135_event(token, event, data) (anon, by the invite token = a capability): lang, tour_start, tour_done, pro_click, gift,
--      no_budget. Every timestamp is set once; at most 60 events an hour per link.
--   2. The check-in: checkin_delay_min (15) minutes after the tour, when the person did not pay, did not say no and nobody wrote in
--      the last 5 minutes (a message from Kyenzo or from them postpones it, never cancels it). Once per link. pg_cron every minute.
--   3. The downsell: when the person says there is no budget or no interest (_smm_budget_rx() plus a few "not interested" words,
--      English and Dutch), in the guest thread or later in the coach chat, or taps "Not for me right now": ONE message with the
--      book (EUR 9.99, /buy/ebook). Never for a paying member. Once per link.
--   4. Kyenzo's own messages (lc129_owner_say) never touch any of these timestamps: the automatic flow goes on around them.
-- Settings live in lc129_cfg.settings -> 'lc135' (owner: lc135_cfg_save). Everything is security definer, no table grants.

-- ---------- columns ----------
alter table public.lc126_invites add column if not exists lang text;
alter table public.lc126_invites add column if not exists tour_mode text;
alter table public.lc126_invites add column if not exists tour_started_at timestamptz;
alter table public.lc126_invites add column if not exists tour_done_at timestamptz;
alter table public.lc126_invites add column if not exists checkin_at timestamptz;
alter table public.lc126_invites add column if not exists downsell_at timestamptz;
alter table public.lc126_invites add column if not exists pro_click_at timestamptz;
alter table public.lc126_invites add column if not exists gift_at timestamptz;
alter table public.lc126_invites add column if not exists ev_n int not null default 0;
alter table public.lc126_invites add column if not exists ev_at timestamptz;
create index if not exists lc126_invites_checkin on public.lc126_invites(tour_done_at) where tour_done_at is not null and checkin_at is null;
create index if not exists lc126_invites_claimed on public.lc126_invites(claimed_uid) where claimed_uid is not null;

-- the guest thread gets two more kinds of automatic message
alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell'));

-- ---------- settings ----------
create or replace function public._lc135_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'checkin_on', true, 'checkin_delay_min', 15, 'checkin_mode', 'sent',
    'checkin_body', 'Are you not convinced yet? Do you have any questions, or what do you need to allow me to help you?',
    'downsell_on', true,
    'downsell_body', 'No problem at all, {name}. If Pro is not for you right now, start with my book "The 2000+ Blueprint" for EUR 9.99: my whole story from 355 to 2105 in 2 years and 10 months, every system explained (Triple-T, MSPC, Working Points) and how to use them in your own training.',
    'downsell_label', 'Get the book · EUR 9.99', 'downsell_href', '/buy/ebook?src=dm_app')
  || coalesce((select settings -> 'lc135' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

create or replace function public.lc135_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; k text; h text;
begin
  perform public._lc_require_admin();
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  foreach k in array array['checkin_on', 'downsell_on'] loop
    if p ? k then o := o || jsonb_build_object(k, coalesce((p ->> k)::boolean, false)); end if;
  end loop;
  foreach k in array array['checkin_body', 'downsell_body'] loop
    if p ? k then
      if btrim(coalesce(p ->> k, '')) = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
      o := o || jsonb_build_object(k, left(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500));
    end if;
  end loop;
  if p ? 'downsell_label' then o := o || jsonb_build_object('downsell_label', left(regexp_replace(coalesce(p ->> 'downsell_label', ''), '[\u0000-\u001f<>]', ' ', 'g'), 40)); end if;
  if p ? 'downsell_href' then
    h := btrim(coalesce(p ->> 'downsell_href', ''));
    if h !~ '^(#[a-z0-9-]{1,40}|/[A-Za-z0-9/_?=&.-]{1,120}|https://[^\s<>"]{4,250})$' then return jsonb_build_object('ok', false, 'error', 'href'); end if;
    o := o || jsonb_build_object('downsell_href', h);
  end if;
  if p ? 'checkin_delay_min' then o := o || jsonb_build_object('checkin_delay_min', greatest(1, least(1440, coalesce((p ->> 'checkin_delay_min')::int, 15)))); end if;
  if p ->> 'checkin_mode' in ('sent', 'draft') then o := o || jsonb_build_object('checkin_mode', p ->> 'checkin_mode'); end if;
  insert into public.lc129_cfg(id, settings) values (1, '{}'::jsonb) on conflict (id) do nothing;
  update public.lc129_cfg set settings = jsonb_set(settings, '{lc135}', coalesce(settings -> 'lc135', '{}'::jsonb) || o), updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'cfg', public._lc135_cfg());
end $$;

-- ---------- helpers ----------
-- "no budget" or "not interested", English and Dutch
create or replace function public._lc135_no_rx() returns text language sql immutable as $$
  select public._smm_budget_rx() || '|(not interested|no interest|geen interesse|niet ge(ï|i)nteresseerd|no thanks|no thank you|nee bedankt|neen bedankt|not for me|niks voor mij|niets voor mij|pro is too much|too much money|te veel geld)' $$;

-- a member who pays (Pro, VIP or a running trial): never a check-in or a downsell
create or replace function public._lc135_paying(i public.lc126_invites) returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(i.claimed_email, '') = '' then return false; end if;
  begin return coalesce(public._lc100_paying(i.claimed_email), false); exception when others then return false; end;
end $$;

-- the downsell, once per link; returns true when it went out
create or replace function public._lc135_downsell(p_token text) returns boolean language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; cfg jsonb := public._lc135_cfg();
begin
  select * into i from public.lc126_invites where token = p_token for update;
  if not found or i.downsell_at is not null or not coalesce((cfg ->> 'downsell_on')::boolean, true) then return false; end if;
  if public._lc135_paying(i) then return false; end if;
  update public.lc126_invites set downsell_at = now() where token = p_token;
  perform public._lc129_deliver(p_token, 'downsell', public._lc126_fill(cfg ->> 'downsell_body', split_part(i.name, ' ', 1), '{}'::jsonb),
    jsonb_build_object('label', coalesce(nullif(cfg ->> 'downsell_label', ''), 'Get the book'), 'href', coalesce(nullif(cfg ->> 'downsell_href', ''), '/buy/ebook?src=dm_app')), 'sent');
  if i.lead_id is not null then
    begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'No budget / no interest: the book (EUR 9.99) was offered in the app', '{}'::jsonb); exception when others then null; end;
  end if;
  return true;
end $$;

-- ---------- the person (anon, by the token) ----------
create or replace function public.lc135_event(p_token text, p_event text, p_data jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; d jsonb := coalesce(p_data, '{}'::jsonb); l text; m text; sent boolean := false;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  if coalesce(p_event, '') not in ('lang', 'tour_start', 'tour_done', 'pro_click', 'gift', 'no_budget') then return jsonb_build_object('ok', false, 'error', 'event'); end if;
  if jsonb_typeof(d) <> 'object' then d := '{}'::jsonb; end if;
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  /* loop guard: at most 60 events an hour per link */
  if i.ev_at is not null and i.ev_at > now() - interval '1 hour' and i.ev_n >= 60 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  update public.lc126_invites set ev_n = case when ev_at is null or ev_at <= now() - interval '1 hour' then 1 else ev_n + 1 end,
    ev_at = case when ev_at is null or ev_at <= now() - interval '1 hour' then now() else ev_at end where token = p_token;
  if p_event = 'lang' then
    l := lower(coalesce(d ->> 'lang', ''));
    if l !~ '^[a-z]{2,3}$' then return jsonb_build_object('ok', false, 'error', 'lang'); end if;
    update public.lc126_invites set lang = l where token = p_token;
  elsif p_event = 'tour_start' then
    m := case when d ->> 'mode' in ('manual', 'auto') then d ->> 'mode' else 'manual' end;
    update public.lc126_invites set tour_started_at = coalesce(tour_started_at, now()), tour_mode = coalesce(tour_mode, m) where token = p_token;
  elsif p_event = 'tour_done' then
    update public.lc126_invites set tour_started_at = coalesce(tour_started_at, now()), tour_done_at = coalesce(tour_done_at, now()) where token = p_token;
    if i.tour_done_at is null and i.lead_id is not null then
      begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'Finished the Pro tour in the app', '{}'::jsonb); exception when others then null; end;
    end if;
  elsif p_event = 'pro_click' then
    update public.lc126_invites set pro_click_at = coalesce(pro_click_at, now()) where token = p_token;
  elsif p_event = 'gift' then
    update public.lc126_invites set gift_at = coalesce(gift_at, now()) where token = p_token;
  elsif p_event = 'no_budget' then
    sent := public._lc135_downsell(p_token);
  end if;
  select * into i from public.lc126_invites where token = p_token;
  return jsonb_build_object('ok', true, 'event', p_event, 'sent', sent,
    'state', jsonb_build_object('lang', i.lang, 'tour_mode', i.tour_mode, 'tour_done', i.tour_done_at is not null, 'checkin', i.checkin_at is not null,
      'downsell', i.downsell_at is not null, 'pro_click', i.pro_click_at is not null, 'claimed', i.claimed_uid is not null),
    'messages', case when i.claimed_uid is null then public._lc129_thread(p_token) else '[]'::jsonb end);
end $$;

-- ---------- the clock: the calm check-in after the tour ----------
create or replace function public.lc135_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc135_cfg(); i public.lc126_invites; n int := 0; st text; dl int;
begin
  if not coalesce((cfg ->> 'checkin_on')::boolean, true) then return jsonb_build_object('checkin', 0); end if;
  dl := greatest(1, least(1440, coalesce((cfg ->> 'checkin_delay_min')::int, 15)));
  st := case when cfg ->> 'checkin_mode' = 'draft' then 'draft' else 'sent' end;
  for i in select v.* from public.lc126_invites v
      where v.tour_done_at is not null and v.checkin_at is null and v.downsell_at is null
        and v.tour_done_at <= now() - make_interval(mins => dl) and v.tour_done_at > now() - interval '7 days'
        /* a message in the last 5 minutes (from Kyenzo or from them): wait, the conversation is live */
        and not exists (select 1 from public.lc129_guest g where g.token = v.token and g.status = 'sent' and g.kind in ('chat', 'owner') and g.created_at > now() - interval '5 minutes')
        and not (v.claimed_uid is not null and exists (select 1 from public.lc72_msgs c where c.user_id = v.claimed_uid and c.kind = 'chat' and c.created_at > now() - interval '5 minutes'))
      order by v.tour_done_at limit 50 loop
    update public.lc126_invites set checkin_at = now() where token = i.token;
    if public._lc135_paying(i) then continue; end if;      /* they paid: nothing to check */
    perform public._lc129_deliver(i.token, 'checkin', public._lc126_fill(cfg ->> 'checkin_body', split_part(i.name, ' ', 1), '{}'::jsonb), null, st);
    if i.lead_id is not null then
      begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, case when st = 'sent' then 'Check-in after the Pro tour sent in the app' else 'Check-in after the Pro tour ready to send (#dm-funnel)' end, '{}'::jsonb); exception when others then null; end;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('checkin', n);
end $$;

-- ---------- "no budget" / "not interested" in their own words ----------
create or replace function public._lc135_tg_guest() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.from_owner or new.kind <> 'chat' then return new; end if;          /* our own messages never trigger: no loops */
  begin
    if new.body ~* public._lc135_no_rx() then perform public._lc135_downsell(new.token); end if;
  exception when others then null; end;                                    /* never block their message */
  return new;
end $$;
drop trigger if exists lc135_guest_no on public.lc129_guest;
create trigger lc135_guest_no after insert on public.lc129_guest for each row execute function public._lc135_tg_guest();

create or replace function public._lc135_tg_member() returns trigger language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if new.from_owner or new.kind <> 'chat' then return new; end if;
  begin
    if new.body ~* public._lc135_no_rx() then
      select token into t from public.lc126_invites where claimed_uid = new.user_id and downsell_at is null order by claimed_at desc nulls last limit 1;
      if t is not null then perform public._lc135_downsell(t); end if;
    end if;
  exception when others then null; end;
  return new;
end $$;
drop trigger if exists lc135_member_no on public.lc72_msgs;
create trigger lc135_member_no after insert on public.lc72_msgs for each row execute function public._lc135_tg_member();

-- ---------- owner: the state per link, for #dm-funnel ----------
create or replace function public.lc135_admin(p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc135_cfg(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('token', v.token, 'lang', v.lang, 'tour_mode', v.tour_mode, 'tour_started_at', v.tour_started_at,
        'tour_done_at', v.tour_done_at, 'checkin_at', v.checkin_at, 'downsell_at', v.downsell_at, 'pro_click_at', v.pro_click_at, 'gift_at', v.gift_at))
      from (select * from public.lc126_invites where coalesce(arrived_at, created_at) > now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30)))) order by coalesce(arrived_at, created_at) desc limit 100) v), '[]'::jsonb),
    'totals', (select jsonb_build_object('arrived', count(*) filter (where arrived_at is not null), 'tour_started', count(*) filter (where tour_started_at is not null),
        'tour_done', count(*) filter (where tour_done_at is not null), 'auto', count(*) filter (where tour_mode = 'auto'), 'checkin', count(*) filter (where checkin_at is not null),
        'downsell', count(*) filter (where downsell_at is not null), 'pro_click', count(*) filter (where pro_click_at is not null), 'gift', count(*) filter (where gift_at is not null))
      from public.lc126_invites where coalesce(arrived_at, created_at) > now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30))))));
end $$;

-- ---------- grants ----------
revoke all on function public._lc135_cfg(), public._lc135_no_rx(), public._lc135_paying(public.lc126_invites), public._lc135_downsell(text),
  public.lc135_tick(), public._lc135_tg_guest(), public._lc135_tg_member() from public, anon, authenticated;
revoke all on function public.lc135_event(text, text, jsonb), public.lc135_cfg_save(jsonb), public.lc135_admin(int) from public;
grant execute on function public.lc135_event(text, text, jsonb) to anon, authenticated;
revoke execute on function public.lc135_cfg_save(jsonb), public.lc135_admin(int) from anon;   /* Supabase grants new functions to anon by default */
grant execute on function public.lc135_cfg_save(jsonb), public.lc135_admin(int) to authenticated;

-- ---------- the clock (pg_cron in Supabase; skipped where pg_cron is not installed, as in the local tests) ----------
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc135-tick';
    perform cron.schedule('lc135-tick', '* * * * *', 'select public.lc135_tick()');
  end if;
exception when others then raise notice 'lc135-tick not scheduled: %', sqlerrm;
end $c$;
