-- LC173 (9.129.0, asked by Kyenzo on 24 Dec 2026): "dat hij altijd de eerste maand pro verkoopt in plaats van het jaarplan, en pas na die maand het jaarplan."
--   1. The messages of the DM road name the first month, with the price of today: {price} and {first_month} are filled by _lc173_price_line(), which reads
--      the same offer as the app and the checkout (_lc155_offer). No typed price, so nothing goes wrong on 11 January.
--   2. The short road: after the review the training schedule opens at once (the app tour is a choice): lc140_cfg.road = short | tour (owner: #dm-funnel).
--   3. The Sprint's 13th month waits 45 days (was 48 hours), long enough to take the first month before the year it goes on.
--   4. The day's exchange rates for "about £8.90" next to a price (lc173_fx, filled by the stripe function's route fx, one cron job a day).
--   5. The free days count as a start: no reminder, check-in or book offer after it, and the promised tokens arrive.
-- Safe to run more than once. Run after 20261224500000_lc155_test_month.sql and 20261213100000_lc140_dm_first.sql. Test: python3 tests/lc173_sql.test.py

-- ================= 1. the price of today, in words =================
create or replace function public._lc173_eur(p_cents int) returns text language sql immutable set search_path = public as $$
  select '€' || case when p_cents % 100 = 0 then (p_cents / 100)::text else to_char(p_cents / 100.0, 'FM999990.00') end $$;
create or replace function public._lc173_price_line() returns text language plpgsql stable security definer set search_path = public as $$
declare o jsonb; f int; s int;
begin
  o := public._lc155_offer(''); f := coalesce((o ->> 'first_cents')::int, 0); s := coalesce((o ->> 'std_cents')::int, 0);
  if coalesce(o ->> 'why', 'off') = 'off' or f <= 0 or s <= 0 then return 'You see the price before you pay. Cancel any time.'; end if;
  if f >= s then return 'Pro is ' || public._lc173_eur(s) || ' a month. Cancel any time.'; end if;
  return 'Your first month is ' || public._lc173_eur(f) || case when coalesce((o ->> 'newyear')::boolean, false) then ' until ' || to_char(((o ->> 'ends_at')::timestamptz - interval '1 second') at time zone 'Europe/Brussels', 'FMDD FMMonth') else '' end
    || ', then ' || public._lc173_eur(s) || ' a month. Cancel any time.';
exception when others then return 'You see the price before you pay. Cancel any time.';
end $$;
create or replace function public._lc173_words(p text) returns text language sql stable security definer set search_path = public as $$
  select case when p like '%{first_month}%' then replace(p, '{first_month}', public._lc173_price_line()) else p end $$;

create or replace function public._lc138_fill(p_body text, i public.lc126_invites, cfg jsonb) returns text language sql stable security definer set search_path = public as $$
  select public._lc126_fill(replace(replace(replace(replace(public._lc173_words(coalesce(p_body, '')),
    '{weak}', coalesce(nullif(i.weak, ''), 'the same kind of mistake coming back in your games')),
    '{price}', coalesce(nullif(nullif(cfg ->> 'price_line', ''), 'EUR 199.50 a year'), public._lc173_price_line())),
    '{tokens}', coalesce(cfg ->> 'bonus_tokens', '10')),
    '{minutes}', coalesce(cfg ->> 'bonus_minutes', '60')), split_part(coalesce(i.name, ''), ' ', 1), '{}'::jsonb) $$;

create or replace function public._lc138_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'bonus_tokens', 10, 'bonus_minutes', 60,
    'wait_body', 'Your personal training schedule is ready. It starts from the mistake you just saw, and it gets sharper while I go through your last 100 games.' || chr(10) || 'Have a look, and tell me here what you think of it.',
    'plan_body', 'Your personalized training schedule is ready, {name}: your As-Is situation, all your mistakes, and the action steps to get closer to 2000 Elo, step by step.' || chr(10) || 'You never have to come back to this chat for it: the newest version is always on the MSPC System page. It follows the games you play and keeps updating.',
    'offer_body', 'What costs you the most right now: {weak}.' || chr(10) || chr(10) || 'My advice is one month of Pro. You fix exactly that, every course and level is open, and the app coaches you on every game you play. At the end of the month you see your own numbers, before and after.' || chr(10) || chr(10) || '{price}',
    'price_line', '',
    'choice_body', 'No problem. Two other ways to start:' || chr(10) || '- My book (EUR 9.99): the whole story, every system (Triple-T, MSPC, Working Points) and how to use them in your own training, so you can trust the method first.' || chr(10) || '- Keep the free version: every game review and your training schedule stay free. Decide later.',
    'book_label', 'Get the book · EUR 9.99', 'book_href', '/buy/ebook?src=dm_offer', 'pro_href', '/buy/pro?src=dm_offer',
    'bonus_body', 'Thank you for joining Pro, {name}. Your {tokens} bonus tokens are on your account.')
  || coalesce((select settings -> 'lc138' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

-- the trigger words (PRO, VIP, BOOK ...): the same live price
create or replace function public._lc129_render(t public.lc129_triggers, p_n int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o jsonb; b text; c jsonb := null;
begin
  if t.id is null then return null; end if;
  if t.kind = 'menu' and p_n is not null then
    select x into o from jsonb_array_elements(t.options) x where (x ->> 'n')::int = p_n limit 1;
    if o is null then return null; end if;
    b := coalesce(o ->> 'body', '');
    if coalesce(o ->> 'video_url', '') <> '' then b := b || chr(10) || (o ->> 'video_url');
    elsif lower(coalesce(o ->> 'label', '')) like '%video%' then b := 'My ' || initcap(lower(t.word)) || ' video is on its way. The tour shows you the same in one minute.';
    end if;
    b := b || chr(10) || chr(10) || 'Send LIST to see everything I offer.';
    if coalesce(o ->> 'href', '') <> '' then c := jsonb_build_object('label', coalesce(nullif(o ->> 'link_label', ''), 'Open'), 'href', o ->> 'href'); end if;
    return jsonb_build_object('word', t.word, 'option', p_n, 'body', left(public._lc173_words(b), 2000), 'cta', c);
  end if;
  if t.kind = 'menu' then
    b := t.body || chr(10) || coalesce((select string_agg((x ->> 'n') || '. ' || (x ->> 'label'), chr(10) order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x), '')
      || chr(10) || 'Reply 1, 2 or 3.';
    c := jsonb_build_object('opts', coalesce((select jsonb_agg(jsonb_build_object('label', (x ->> 'n') || ' · ' || (x ->> 'label'), 'say', x ->> 'n') order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x), '[]'::jsonb));
    return jsonb_build_object('word', t.word, 'body', left(public._lc173_words(b), 2000), 'cta', c, 'menu', true);
  end if;
  if t.kind = 'list' then b := public._lc129_list();
  else b := t.body || case when t.video_url <> '' then chr(10) || 'Video: ' || t.video_url else '' end || chr(10) || chr(10) || public._lc129_list(); end if;
  if t.link_href <> '' then c := jsonb_build_object('label', coalesce(nullif(t.link_label, ''), 'Open'), 'href', t.link_href); end if;
  return jsonb_build_object('word', t.word, 'body', left(public._lc173_words(b), 2000), 'cta', c);
end $$;

-- the texts that sold the year (only where they still have the old words: a text he changes himself after today stays)
update public.lc129_cfg set settings = jsonb_set(settings, '{lc138}', coalesce(settings -> 'lc138', '{}'::jsonb) || jsonb_build_object(
  'offer_body', 'What costs you the most right now: {weak}.' || chr(10) || chr(10) || 'My advice is one month of Pro. You fix exactly that, every course and level is open, and the app coaches you on every game you play. At the end of the month you see your own numbers, before and after.' || chr(10) || chr(10) || '{price}')), updated_at = now()
  where id = 1 and settings #>> '{lc138,offer_body}' ~* '(€4 a week|billed yearly|199)';
update public.lc129_cfg set settings = jsonb_set(settings, '{lc138,wait_body}', to_jsonb('I went from 304 Elo to 2105 myself in less than 3 years, and one of my students gained 630 Elo in 6 weeks. Everything I learned along the way is now inside this one app.' || chr(10) || chr(10)
  || 'Your personal training schedule is ready. It starts from the mistake you just saw, and it gets sharper while I go through your last 100 games.' || chr(10) || chr(10)
  || 'Have a look. And tell me what you like and what should be better: use the Feedback button at the top of this chat, or just write it here.')), updated_at = now()
  where id = 1 and settings #>> '{lc138,wait_body}' ~* 'take the app tour first';
update public.lc129_cfg set settings = jsonb_set(settings, '{lc138,plan_body}', to_jsonb(replace(settings #>> '{lc138,plan_body}', 'Your schedule is being built from your games right now. Tap below as soon as it is ready.', 'Your schedule is open, and it gets sharper while I read your other games. Tap below.'))), updated_at = now()
  where id = 1 and settings #>> '{lc138,plan_body}' like '%Tap below as soon as it is ready.%';
update public.lc129_triggers t set options = (select jsonb_agg(case when (x ->> 'n') = '1' then x || jsonb_build_object('body', replace(x ->> 'body', 'EUR 199.50 a year (about EUR 3.84 a week) or EUR 39 a month, and you can try it 7 days for EUR 0.', '{first_month} A new account gets 7 free days first.')) else x end order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x), updated_at = now()
  where word = 'PRO' and options::text like '%EUR 199.50 a year%';
update public.lc129_triggers set body = replace(body, 'EUR 299.50 a year.', 'EUR 59 a month, or EUR 299.50 a year.'), updated_at = now() where word = 'VIP' and body like '% community. EUR 299.50 a year.%';
update public.lc129_triggers set body = replace(body, 'from 355 to 2105', 'from 304 to 2105'), updated_at = now() where word = 'BOOK' and body like '%from 355 to 2105%';

-- ================= 2. the road after the review =================
create or replace function public.lc140_cfg_public() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'on', coalesce((c ->> 'on')::boolean, true), 'entry', c ->> 'entry', 'gate', c ->> 'gate', 'road', case when c ->> 'road' = 'tour' then 'tour' else 'short' end)
  from (select public._lc140_cfg() c) x $$;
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
  if p ? 'road' then
    if coalesce(p ->> 'road', '') not in ('short', 'tour') then return jsonb_build_object('ok', false, 'error', 'road'); end if;
    o := o || jsonb_build_object('road', p ->> 'road'); end if;
  update public.lc140_cfg set settings = settings || o, updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'cfg', public._lc140_cfg());
end $$;

-- ================= 3. the Sprint bonus waits for the first month =================
create or replace function public.lc106_cfg_save(p_v jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v jsonb := public._lc106_cfg();
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'reason', 'owner_only'); end if;
  if p_v ? 'on' then v := v || jsonb_build_object('on', (p_v ->> 'on')::boolean); end if;
  if p_v ? 'days' then v := v || jsonb_build_object('days', least(greatest((p_v ->> 'days')::int, 3), 60)); end if;
  if p_v ? 'xp_goal' then v := v || jsonb_build_object('xp_goal', least(greatest((p_v ->> 'xp_goal')::int, 100), 100000)); end if;
  if p_v ? 'xp_day_max' then v := v || jsonb_build_object('xp_day_max', least(greatest((p_v ->> 'xp_day_max')::int, 100), 100000)); end if;
  if p_v ? 'pct' then v := v || jsonb_build_object('pct', least(greatest((p_v ->> 'pct')::int, 0), 60)); end if;
  if p_v ? 'reward_days' then v := v || jsonb_build_object('reward_days', least(greatest((p_v ->> 'reward_days')::int, 1), 90)); end if;
  if p_v ->> 'reward' in ('month', 'pct') then v := v || jsonb_build_object('reward', p_v ->> 'reward'); end if;
  if p_v ? 'reward_hours' then v := v || jsonb_build_object('reward_hours', least(greatest((p_v ->> 'reward_hours')::int, 1), 2160)); end if;
  if p_v ? 'week1_xp' then v := v || jsonb_build_object('week1_xp', least(greatest((p_v ->> 'week1_xp')::int, 50), 50000)); end if;
  if p_v ? 'week1_days' then v := v || jsonb_build_object('week1_days', least(greatest((p_v ->> 'week1_days')::int, 1), 14)); end if;
  if p_v ? 'week1_tokens' then v := v || jsonb_build_object('week1_tokens', least(greatest((p_v ->> 'week1_tokens')::int, 0), 100)); end if;
  if jsonb_typeof(p_v -> 'targets') = 'array' then v := v || jsonb_build_object('targets', p_v -> 'targets'); end if;
  insert into public.lc106_cfg (k, v, updated_at) values ('main', v, now()) on conflict (k) do update set v = excluded.v, updated_at = now();
  return jsonb_build_object('ok', true, 'cfg', v);
end $$;
update public.lc106_cfg set v = v || jsonb_build_object('reward_hours', 1080), updated_at = now() where k = 'main' and coalesce((v ->> 'reward_hours')::int, 48) = 48;

-- ================= 4. exchange rates of the day =================
create table if not exists public.lc173_fx (id int primary key default 1 check (id = 1), rates jsonb not null, at timestamptz not null default now());
alter table public.lc173_fx enable row level security;
revoke all on public.lc173_fx from public, anon, authenticated;
do $c$ begin
  perform cron.schedule('lc173-fx', '37 15 * * *', $j$select net.http_post(url := 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/stripe/fx', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb)$j$);
exception when others then raise notice 'cron: %', sqlerrm; end $c$;

-- ================= 5. the free days count as a start =================
-- Somebody who starts with the 7 free days has Pro and no payment yet. Before, the "did something stop you?" message, the check-in and the book offer
-- still went to him, and the tokens promised for joining inside the hour never came (all three only looked at payments).
create or replace function public._lc173_started(p_email text, p_from timestamptz) returns timestamptz language plpgsql stable security definer set search_path = public as $$
declare a timestamptz; b timestamptz; e text := lower(coalesce(p_email, ''));
begin
  if e = '' then return null; end if;
  select min(s.at) into a from public._lc137_sales() s where s.kind = 'pro' and s.email = e and s.at >= p_from;
  begin select min(t.started_at) into b from public.lc73_trials t where lower(t.email) = e and t.started_at >= p_from; exception when undefined_table then b := null; end;
  return least(a, b);
end $$;
create or replace function public._lc135_paying(i public.lc126_invites) returns boolean language plpgsql stable security definer set search_path = public as $$
declare e text := coalesce(i.claimed_email, ''); r boolean := false;
begin
  if e = '' then return false; end if;
  begin r := coalesce(public._lc100_paying(e), false); exception when others then r := false; end;
  if r then return true; end if;
  begin r := coalesce(public._lc72_tier(e), 0) >= 2; exception when others then r := false; end;
  return r;
end $$;
create or replace function public.lc138_bonus_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc138_cfg(); i public.lc126_invites; n int := 0; mins int; tok int; paid timestamptz;
begin
  mins := greatest(5, least(1440, coalesce((cfg ->> 'bonus_minutes')::int, 60))); tok := greatest(0, least(100, coalesce((cfg ->> 'bonus_tokens')::int, 10)));
  if tok = 0 or to_regclass('public.lc36_token_credits') is null then return jsonb_build_object('bonus', 0); end if;
  for i in select * from public.lc126_invites where offer_seen_at is not null and bonus_at is null and offer_seen_at > now() - interval '3 days'
      and coalesce(claimed_email, '') <> '' order by offer_seen_at limit 100 loop
    paid := public._lc173_started(i.claimed_email, i.offer_seen_at);
    if paid is null or paid > i.offer_seen_at + make_interval(mins => mins) then continue; end if;
    update public.lc126_invites set bonus_at = now() where token = i.token and bonus_at is null;
    if not found then continue; end if;
    if not exists (select 1 from public.lc36_token_credits where session_id = 'lc138:' || i.token) then
      insert into public.lc36_token_credits(email, tokens, pack, amount_cents, session_id) values (lower(i.claimed_email), tok, 'pro_hour_bonus', 0, 'lc138:' || i.token);
    end if;
    perform public._lc129_deliver(i.token, 'pro', public._lc138_fill(cfg ->> 'bonus_body', i, cfg), null, 'sent');
    n := n + 1;
  end loop;
  return jsonb_build_object('bonus', n);
end $$;
create or replace function public.lc139_checkout_tick() returns int language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc139_cfg(); i public.lc126_invites; n int := 0; mins int; nm text; body text; href text; c138 jsonb;
begin
  if not coalesce((c ->> 'nudge_on')::boolean, true) then return 0; end if;
  mins := coalesce((c ->> 'nudge_minutes')::int, 60);
  begin c138 := public._lc138_cfg(); exception when others then c138 := '{}'::jsonb; end;
  for i in select * from public.lc126_invites
    where nudge_at is null and (
      (pro_click_at is not null and pro_click_at < now() - make_interval(mins => mins) and pro_click_at > now() - interval '2 days')
      or (choice = 'book' and choice_at is not null and choice_at < now() - make_interval(mins => mins) and choice_at > now() - interval '2 days'))
    order by coalesce(pro_click_at, choice_at) limit 50 loop
    -- paid already (by the e-mail they signed in with)? then nothing, and never again
    if i.claimed_email is not null and (public._lc135_paying(i)
        or exists (select 1 from public._lc137_sales() s where lower(s.email) = lower(i.claimed_email) and s.at > coalesce(i.pro_click_at, i.choice_at) - interval '5 minutes'
                   and s.kind = case when i.pro_click_at is not null then 'pro' else 'book' end)) then
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'paid' where token = i.token;
      continue;
    end if;
    nm := coalesce(nullif(i.name, ''), 'there');
    if i.pro_click_at is not null then
      body := replace(c ->> 'nudge_pro_body', '{name}', nm); href := coalesce(nullif(c138 ->> 'pro_href', ''), '/buy/pro?src=dm_nudge');
      perform public._lc129_deliver(i.token, 'nudge', body, jsonb_build_object('label', 'Join Pro', 'href', href), 'sent');
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'pro' where token = i.token;
    else
      body := replace(c ->> 'nudge_book_body', '{name}', nm); href := coalesce(nullif(c138 ->> 'book_href', ''), '/buy/ebook?src=dm_nudge');
      perform public._lc129_deliver(i.token, 'nudge', body, jsonb_build_object('label', 'Get the book', 'href', href), 'sent');
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'book' where token = i.token;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('_lc173_eur', '_lc173_price_line', '_lc173_words', '_lc138_fill', '_lc138_cfg', '_lc129_render', 'lc140_cfg_public', 'lc140_cfg_save', 'lc106_cfg_save',
      '_lc173_started', '_lc135_paying', 'lc138_bonus_tick', 'lc139_checkout_tick') loop
    execute 'revoke all on function ' || r.sig || ' from public, anon, authenticated';
    if r.proname = 'lc140_cfg_public' then execute 'grant execute on function ' || r.sig || ' to anon, authenticated'; end if;
    if r.proname in ('lc140_cfg_save', 'lc106_cfg_save') then execute 'grant execute on function ' || r.sig || ' to authenticated'; end if;
    if r.proname ~ '^_' and exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function ' || r.sig || ' to service_role'; end if;
  end loop;
end $g$;
