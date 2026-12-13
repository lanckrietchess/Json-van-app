-- 9.105.0 LC140: every new player starts in Kyenzo's DM (asked by Kyenzo on 13 Dec 2026).
--  1. Settings (lc140_cfg): on / off, how a link opens (entry: 'app' = straight into the DM in the app, 'landing' = the download page
--     first, 'split' = half of the devices each, to measure which loses fewer people), the install step after the first mistake
--     (gate: 'smart' = required where installing is one tap, a "continue in the browser" link elsewhere; 'hard'; 'off').
--     lc140_cfg_public (anon) gives the app and the landing page only these switches; lc140_cfg_save is admin only.
--  2. Funnel steps (lc94): arm_app / arm_landing (which road a device got), dm_open, dm_claim (a Chess.com / Lichess name given in the
--     DM), gate_seen / gate_install / gate_skip, app_tour_done, plan_seen, pro_tour_done. lc140_entry_report (admin): per road the
--     devices that reached each step.
--  3. The texts of the DM (Kyenzo's words of 13 Dec): the welcome asks for the Chess.com / Lichess account, the message after the
--     review sends them on the app tour while the last 100 games are analysed, the schedule message says where it always is, the
--     Pro offer. Only the built-in defaults change: a text Kyenzo saved himself in #dm-funnel stays.
--  4. A Payment Link purchase made on a device (client_reference_id = the device id, sent by the app and by /buy/*) is kept with that
--     device; when the person signs in on that device with ANOTHER e-mail than the one they paid with, and nobody has an account
--     with the paid e-mail, lc140_claim_device moves the purchase (licence, book, tokens) to the signed-in account, once.
-- Idempotent (run twice = same result). Internal helpers are not callable by anon / authenticated.

-- ---------- 1. settings ----------
create table if not exists public.lc140_cfg (
  id int primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now());
alter table public.lc140_cfg enable row level security;
revoke all on table public.lc140_cfg from public, anon, authenticated;
insert into public.lc140_cfg (id) values (1) on conflict (id) do nothing;

create or replace function public._lc140_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'entry', 'app', 'gate', 'smart')
  || coalesce((select settings from public.lc140_cfg where id = 1), '{}'::jsonb) $$;
revoke all on function public._lc140_cfg() from public, anon, authenticated;

create or replace function public.lc140_cfg_public() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'on', coalesce((c ->> 'on')::boolean, true), 'entry', c ->> 'entry', 'gate', c ->> 'gate')
  from (select public._lc140_cfg() c) x $$;
revoke all on function public.lc140_cfg_public() from public;
grant execute on function public.lc140_cfg_public() to anon, authenticated;

create or replace function public.lc140_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb;
begin
  perform public._lc_require_admin();
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  if p ? 'on' then o := o || jsonb_build_object('on', coalesce((p ->> 'on')::boolean, true)); end if;
  if p ? 'entry' then
    if coalesce(p ->> 'entry', '') not in ('app', 'landing', 'split') then return jsonb_build_object('ok', false, 'error', 'entry'); end if;
    o := o || jsonb_build_object('entry', p ->> 'entry'); end if;
  if p ? 'gate' then
    if coalesce(p ->> 'gate', '') not in ('smart', 'hard', 'off') then return jsonb_build_object('ok', false, 'error', 'gate'); end if;
    o := o || jsonb_build_object('gate', p ->> 'gate'); end if;
  update public.lc140_cfg set settings = settings || o, updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'cfg', public._lc140_cfg());
end $$;
revoke all on function public.lc140_cfg_save(jsonb) from public, anon;
grant execute on function public.lc140_cfg_save(jsonb) to authenticated;

-- ---------- 2. funnel steps and the road report ----------
alter table public.lc94_funnel drop constraint if exists lc94_funnel_step;
alter table public.lc94_funnel add constraint lc94_funnel_step check (step in ('landing','iab_open','first_open','name_entered','first_review_done','signed_in',
  'install','day2_return','paywall_seen','checkout_started','paid','day7_return','day30_return','kids_visit','kids_start','kids_active3','calm_start','calm_active3',
  'arm_app','arm_landing','dm_open','dm_claim','gate_seen','gate_install','gate_skip','app_tour_done','plan_seen','pro_tour_done'));

create or replace function public.lc140_entry_report(p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(180, coalesce(p_days, 30))); r jsonb;
begin
  perform public._lc_require_admin();
  with arms as (
    select aid, case when step = 'arm_app' then 'app' else 'landing' end as arm, t
    from public.lc94_funnel
    where step in ('arm_app', 'arm_landing') and t > now() - make_interval(days => d)
      and not exists (select 1 from public.lc94_excluded x where x.aid = lc94_funnel.aid)),
  one as (select distinct on (aid) aid, arm from arms order by aid, t),
  hits as (
    select o.arm, f.step, count(distinct f.aid) as n
    from one o join public.lc94_funnel f on f.aid = o.aid
    group by o.arm, f.step)
  select jsonb_build_object('ok', true, 'days', d,
    'arms', coalesce((select jsonb_object_agg(arm, n) from (select arm, count(*) as n from one group by arm) a), '{}'::jsonb),
    'steps', coalesce((select jsonb_object_agg(arm, s) from (select arm, jsonb_object_agg(step, n) as s from hits group by arm) b), '{}'::jsonb))
  into r;
  return r;
end $$;
revoke all on function public.lc140_entry_report(int) from public, anon;
grant execute on function public.lc140_entry_report(int) to authenticated;

-- ---------- 3. the texts of the DM ----------
create or replace function public._lc129_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'welcome_on', true,
    'welcome_body', 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.',
    'feedback_on', true, 'feedback_delay_min', 3, 'feedback_mode', 'draft',
    'feedback_body', 'Here is the feedback on your last lost game, {name}.' || chr(10) || '{review}' || chr(10) || 'Tap the card and try to find the better move yourself first.',
    'pro_on', true, 'pro_delay_min', 10, 'pro_mode', 'draft',
    'pro_body', 'This kind of feedback you get for free in the app, on every game you play. To fix these mistakes for good, Pro is the best next step: the courses for your exact leaks, the MSPC trainer and a schedule that follows your games.' || chr(10) || 'Send PRO for the details and a short video, or LIST to see everything I offer.',
    'triggers_on', true, 'list_intro', 'Send one word and I send you the details:')
  || coalesce((select settings from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

create or replace function public._lc138_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'bonus_tokens', 10, 'bonus_minutes', 60,
    'wait_body', 'To make your personalized training schedule, I will take the time to analyse your last 100 games. This might take a while.' || chr(10) || 'So while we are waiting, you can go on the app tour: I show you around, with my voice or you tap Next yourself. Your schedule is ready when you are back.',
    'plan_body', 'Your personalized training schedule is ready, {name}: your As-Is situation, all your mistakes, and the action steps to get closer to 2000 Elo, step by step.' || chr(10) || 'You never have to come back to this chat for it: the newest version is always on the MSPC System page. It follows the games you play and keeps updating.',
    'offer_body', 'Knowing everything about you, I would highly recommend you to upgrade to Pro. For less than €4 a week, billed yearly, you will get the best results.',
    'price_line', 'EUR 199.50 a year',
    'choice_body', 'No problem. Two other ways to start:' || chr(10) || '- My book (EUR 9.99): the whole story, every system (Triple-T, MSPC, Working Points) and how to use them in your own training, so you can trust the method first.' || chr(10) || '- The free trial of Pro, or keep the free version: train with the app first and decide later.',
    'book_label', 'Get the book · EUR 9.99', 'book_href', '/buy/ebook?src=dm_offer', 'pro_href', '/buy/pro?src=dm_offer',
    'bonus_body', 'Thank you for joining Pro, {name}. Your {tokens} bonus tokens are on your account.')
  || coalesce((select settings -> 'lc138' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

-- ---------- 4. a purchase made on this device, claimed by the account signed in on it ----------
alter table public.lc45_payment_events add column if not exists device text;
alter table public.lc45_payment_events add column if not exists claimed_at timestamptz;
alter table public.lc45_payment_events add column if not exists claimed_from text;
create index if not exists lc45_payment_events_device on public.lc45_payment_events (device) where device is not null;

-- the move itself (the owner's lc113_move_purchase without its owner check): licence, book, tokens and the event rows
create or replace function public._lc140_move(p_session text, p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_new text := lower(btrim(coalesce(p_email, ''))); e record; n1 integer := 0; n2 integer := 0;
begin
  if v_new !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  select * into e from public.lc45_payment_events where session_id = p_session;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown_session'); end if;
  update public.licenses set email = v_new, flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('moved_from', e.email, 'moved_at', now(), 'moved_by', 'device')
   where source = 'payment_link' and (flags ->> 'session' = p_session or (coalesce(e.subscription_id, '') <> '' and flags ->> 'sub' = e.subscription_id));
  get diagnostics n1 = row_count;
  update public.lc70_grants set email = v_new where email = e.email and ref = left(p_session, 120)
     and not exists (select 1 from public.lc70_grants g2 where g2.email = v_new and g2.item_id = public.lc70_grants.item_id);
  get diagnostics n2 = row_count;
  update public.lc36_token_credits set email = v_new where session_id in (p_session, p_session || ':vip') and claimed_at is null;
  update public.lc45_payment_events set email = v_new, claimed_at = now(), claimed_from = e.email, updated_at = now()
   where session_id = p_session or (coalesce(e.subscription_id, '') <> '' and subscription_id = e.subscription_id);
  return jsonb_build_object('ok', true, 'licences', n1, 'grants', n2);
end $$;
revoke all on function public._lc140_move(text, text) from public, anon, authenticated;

create or replace function public.lc140_claim_device(p_device text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_email text; e record; n int := 0; what text[] := '{}'; r jsonb;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_device is null or p_device !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'device'); end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  if coalesce(v_email, '') = '' then return jsonb_build_object('ok', false, 'error', 'no_email'); end if;
  for e in
    select * from public.lc45_payment_events p
     where p.device = p_device and p.status = 'done' and p.claimed_at is null
       and p.created_at > now() - interval '60 days'
       and lower(coalesce(p.email, '')) <> v_email
       and not exists (select 1 from auth.users u where lower(u.email) = lower(p.email))
     order by p.created_at
     limit 5
  loop
    r := public._lc140_move(e.session_id, v_email);
    if coalesce((r ->> 'ok')::boolean, false) then n := n + 1; what := what || coalesce(e.tier, e.kind); end if;
  end loop;
  return jsonb_build_object('ok', true, 'moved', n, 'what', to_jsonb(what));
end $$;
revoke all on function public.lc140_claim_device(text) from public, anon;
grant execute on function public.lc140_claim_device(text) to authenticated;
