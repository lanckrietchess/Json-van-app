-- LC188 (9.135.0, asked by Kyenzo on 26 Dec 2026): today's session, the week in three questions, and the right message at the right moment.
--   lc188_days    who trained on which day (one row per person and day, how many of the three parts). For "who trains" and "who needs a nudge"
--   lc188_weeks   the three answers at the end of the week; Kyenzo sees them with the person (lc188_person)
--   lc188_texts   the messages below, his own words when he changes them
--   lc188_said    what was said to whom, so nothing is ever said twice
--   lc188_tick    every hour: a member on day 3, 10 and 21, a new hundred on Chess.com or Lichess, a year that renews in 30 days, and for a chat of Instagram,
--                 Messenger or TikTok one draft after a month of silence. In the chat of the app by itself; a draft for the other chats: he presses send
--   the mails     three in the first week after somebody bought Pro, two after the book, through the outbox of LC170 (they only leave when his mailbox is set)
-- Never to him, his testers, or in the middle of a conversation. Run after LC187. May run twice. Tests: python3 tests/lc188_sql.test.py

-- ---------------------------------------------------------------- 1. days and weeks
create table if not exists public.lc188_days (
  who text not null, uid uuid, device text, day date not null, parts int not null default 0 check (parts between 0 and 9), at timestamptz not null default now(), primary key (who, day));
create index if not exists lc188_days_uid on public.lc188_days (uid, day desc);
create table if not exists public.lc188_weeks (
  who text not null, uid uuid, device text, week text not null check (week ~ '^[0-9]{4}-W[0-9]{2}$'), went text not null default '', kept text not null default '',
  cost text not null default '', goal text not null default '', n int not null default 0, at timestamptz not null default now(), primary key (who, week));
create index if not exists lc188_weeks_uid on public.lc188_weeks (uid, week desc);
create table if not exists public.lc188_said (who text not null, event text not null, ref text not null default '', at timestamptz not null default now(), primary key (who, event, ref));
alter table public.lc188_days enable row level security;
alter table public.lc188_weeks enable row level security;
alter table public.lc188_said enable row level security;
revoke all on table public.lc188_days, public.lc188_weeks, public.lc188_said from public, anon, authenticated;
-- somebody who closes the account takes these along (the list of LC164, 9.134.0)
insert into public.lc164_list (tbl, col, k, acct) values ('lc188_days','uid','u',''), ('lc188_days','device','d','uid'), ('lc188_weeks','uid','u',''), ('lc188_weeks','device','d','uid'), ('lc188_said','who','u',''), ('lc188_said','who','e','') on conflict do nothing;

create or replace function public._lc188_who(p_device text) returns text language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null then return 'u:' || auth.uid()::text; end if;
  return case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then 'd:' || p_device else null end;
end $$;

-- a finished session of today; the first sign-in takes the days of this device along
create or replace function public.lc188_day_put(p_device text, p_parts int) returns jsonb language plpgsql security definer set search_path = public as $$
declare w text := public._lc188_who(p_device); d text := case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then p_device end;
begin
  if w is null then return jsonb_build_object('ok', false, 'error', 'device'); end if;
  if not public.lc7_rate_ok('lc188_day', w, 12, interval '1 day') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  if auth.uid() is not null and d is not null then update public.lc188_days x set who = w, uid = auth.uid() where x.who = 'd:' || d and not exists (select 1 from public.lc188_days y where y.who = w and y.day = x.day); end if;
  insert into public.lc188_days (who, uid, device, day, parts) values (w, auth.uid(), d, (now() at time zone 'Europe/Brussels')::date, greatest(0, least(3, coalesce(p_parts, 0))))
    on conflict (who, day) do update set parts = greatest(lc188_days.parts, excluded.parts), at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc188_week_put(p_device text, p_week text, p_went text, p_kept text, p_cost text, p_goal text, p_n int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := public._lc188_who(p_device); g text := left(btrim(regexp_replace(regexp_replace(coalesce(p_goal, ''), '[<>]', '', 'g'), '[[:cntrl:][:space:]]+', ' ', 'g')), 120);
begin
  if w is null or coalesce(p_week, '') !~ '^20[0-9]{2}-W[0-5][0-9]$' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  if not public.lc7_rate_ok('lc188_week', w, 8, interval '1 day') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  insert into public.lc188_weeks (who, uid, device, week, went, kept, cost, goal, n) values (w, auth.uid(), case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then p_device end, p_week,
      case when p_went in ('up', 'same', 'down') then p_went else '' end, case when p_kept in ('yes', 'some', 'no') then p_kept else '' end,
      case when p_cost in ('M', 'S', 'P', 'C', 'T', 'O', 'E') then p_cost else '' end, g, greatest(0, least(7, coalesce(p_n, 0))))
    on conflict (who, week) do update set went = excluded.went, kept = excluded.kept, cost = excluded.cost, goal = excluded.goal, n = excluded.n, at = now();
  return jsonb_build_object('ok', true);
end $$;

-- what holds this person back, for the card beside the chat: the weeks, the days, the lessons and the newest training schedule
create or replace function public.lc188_person(p_ws uuid, p_lead uuid, p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text; u uuid; tok text[]; dev text[]; pl jsonb;
begin
  if not public._smm_can(p_ws) or not public._smm_app_ok(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_lead is not null then select lower(app_email) into e from public.smm_leads where id = p_lead and workspace_id = p_ws; end if;
  e := coalesce(e, lower(nullif(btrim(coalesce(p_email, '')), '')));
  if e is not null then select id into u from auth.users where lower(email) = e limit 1; end if;
  select coalesce(array_agg(token), '{}'), coalesce(array_agg(opened_device) filter (where opened_device is not null), '{}') into tok, dev from public.lc126_invites
    where (p_lead is not null and lead_id = p_lead) or (u is not null and claimed_uid = u);
  select x.plan into pl from public.lc150_plans x where (u is not null and x.uid = u) or x.token = any(tok) order by x.at desc limit 1;
  return jsonb_build_object('ok', true,
    'weeks', (select coalesce(jsonb_agg(jsonb_build_object('week', w.week, 'went', w.went, 'kept', w.kept, 'cost', w.cost, 'goal', w.goal, 'n', w.n) order by w.week desc), '[]'::jsonb)
      from (select * from public.lc188_weeks where (u is not null and uid = u) or device = any(dev) order by week desc limit 5) w),
    'days', (select count(distinct day) from public.lc188_days where ((u is not null and uid = u) or device = any(dev)) and day > current_date - 28),
    'last', (select max(day) from public.lc188_days where (u is not null and uid = u) or device = any(dev)),
    'lessons', (select coalesce(jsonb_agg(jsonb_build_object('kind', r.kind, 'done', r.finished_at is not null) order by r.opened_at desc), '[]'::jsonb)
      from (select distinct on (kind) kind, finished_at, opened_at from public.lc187_runs where token = any(tok) or device = any(dev) order by kind, finished_at desc nulls last) r),
    'plan', case when pl is null then null else jsonb_build_object('points', coalesce(pl -> 'points', '[]'::jsonb), 'analysed', pl -> 'analysed', 'est', pl -> 'est') end);
end $$;

-- ---------------------------------------------------------------- 2. the messages
create table if not exists public.lc188_texts (event text primary key, on_ boolean not null default true, body text not null check (char_length(body) <= 1500), label text not null default '', href text not null default '', subject text not null default '', updated_at timestamptz not null default now());
alter table public.lc188_texts enable row level security;
revoke all on table public.lc188_texts from public, anon, authenticated;
insert into public.lc188_texts (event, body, label, href, subject) values
  ('pro3', 'Day three, {name}. {sessions}' || chr(10) || chr(10) || 'One question: is there anything in the app that is not clear yet? Write it here, I read it myself.', 'Start today''s session', '#community', ''),
  ('pro10', 'Ten days in, {name}. What is the one thing you miss in the app, or the one thing you would throw out?' || chr(10) || chr(10) || 'Write it here. What people ask for most is what I build next.', '', '', ''),
  ('pro21', 'Three weeks, {name}. Look at your own numbers, before and after, on the page of your month.' || chr(10) || chr(10) || 'Did it help? Then write me one sentence about what changed for you. With your okay it goes on the Wall of Love, with your name or without it.', 'My numbers', '#my-month', ''),
  ('peak', '{elo}. Congratulations, {name}!' || chr(10) || chr(10) || '{gain}What changed for you? I would love to hear it, one sentence is enough. With your okay I put it on the Wall of Love.', 'Tell it in the app', '#feedback', ''),
  ('renew30', 'Your year of Pro renews on {date}, {name}, for the price you pay now.' || chr(10) || chr(10) || 'Nothing to do if you want to go on. If not, you stop it in one tap on your account page, and you keep Pro until that day.', 'My membership', '#account', ''),
  ('back30', 'Hey {name}, it has been a month. What Elo are you at now?', '', '', ''),
  ('mail_pro0', 'Your Pro is open: every course, every level, and the coach on every game you play.' || chr(10) || chr(10) || 'Start with one thing. Pick a goal for this month. The app gives you three small steps a week for it, and at the end you see your own numbers, before and after.' || chr(10) || chr(10) || 'Sign in with this e-mail address, then everything opens by itself. Stuck? Write me in the app, I read every message.' || chr(10) || chr(10) || 'Kyenzo', 'Pick my goal', 'https://lanckrietchess.com/app.html#my-month', 'Your Pro is open'),
  ('mail_pro2', 'Most people think they need more time. They need a fixed moment.' || chr(10) || chr(10) || 'One session takes 15 minutes: fix your own mistakes, learn one line, look at one game. The app picks all three for you. Three times a week is enough.' || chr(10) || chr(10) || 'Choose your three days now, and put them in your calendar.' || chr(10) || chr(10) || 'Kyenzo', 'Start today''s session', 'https://lanckrietchess.com/app.html#community', 'Fifteen minutes is enough'),
  ('mail_pro6', 'One week in. Open the page of your month and look at your own numbers: mistakes per game before you started, and since.' || chr(10) || chr(10) || 'Not better yet? That is normal after a week. Write me in the app which game hurt the most, and I will look at it.' || chr(10) || chr(10) || 'Kyenzo', 'See my numbers', 'https://lanckrietchess.com/app.html#my-month', 'Your first week, in numbers'),
  ('mail_book0', 'Your book is ready: The 2000+ Blueprint.' || chr(10) || chr(10) || 'Open the app, sign in with this e-mail address, and it stands in Learn, under My books. You can read it there on every device.' || chr(10) || chr(10) || 'Start with the chapter about MSPC. It is what I ask myself on every move.' || chr(10) || chr(10) || 'Kyenzo', 'Open my book', 'https://lanckrietchess.com/app.html#books', 'Your book is ready'),
  ('mail_book4', 'There is a page that only readers of the book know: your first 30 days, one small task a day, with boxes to tick.' || chr(10) || chr(10) || 'Day one takes ten minutes.' || chr(10) || chr(10) || 'Kyenzo', 'Open my 30 days', 'https://lanckrietchess.com/app.html#blueprint30', 'The page that is only for readers')
on conflict (event) do nothing;

create or replace function public._lc188_fill(p text, p_vars jsonb) returns text language plpgsql immutable set search_path = public as $$
declare k text; v text; o text := p;
begin
  for k, v in select * from jsonb_each_text(coalesce(p_vars, '{}'::jsonb)) loop o := replace(o, '{' || k || '}', coalesce(v, '')); end loop;
  o := replace(replace(replace(o, ', {name}', ''), ' {name}', ''), '{name}', '');
  return btrim(regexp_replace(o, '[ ]{2,}', ' ', 'g'));
end $$;

-- one message in the chat of the app: once per event and ref, at most one automatic message a day, never within six hours of a real message
create or replace function public._lc188_say(p_uid uuid, p_event text, p_ref text, p_vars jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare t public.lc188_texts; e text; nm text; b text;
begin
  select * into t from public.lc188_texts where event = p_event and on_;
  if not found then return false; end if;
  select lower(email) into e from auth.users where id = p_uid;
  if e is null or public._lc139_admin_email(e) then return false; end if;
  if exists (select 1 from public.lc188_said where who = p_uid::text and event = p_event and ref = coalesce(p_ref, '')) then return false; end if;
  if exists (select 1 from public.lc72_msgs m where m.user_id = p_uid and ((m.kind = 'auto' and m.created_at > now() - interval '20 hours') or (m.kind <> 'auto' and m.created_at > now() - interval '6 hours'))) then return false; end if;
  select nullif(split_part(btrim(name), ' ', 1), 'Member') into nm from public.lc72_threads where user_id = p_uid;
  b := public._lc188_fill(t.body, coalesce(p_vars, '{}'::jsonb) || case when coalesce(nm, '') <> '' then jsonb_build_object('name', left(nm, 24)) else '{}'::jsonb end);
  insert into public.lc188_said (who, event, ref) values (p_uid::text, p_event, coalesce(p_ref, '')) on conflict do nothing;
  if not found then return false; end if;
  perform public._lc72_post(p_uid, true, 'auto', left(b, 2000), case when t.href <> '' then jsonb_build_object('label', coalesce(nullif(t.label, ''), 'Open'), 'href', t.href) end, coalesce(nm, ''));
  return true;
end $$;

-- a member in the first month: day 3, 10 and 21 (the first message comes from LC72, the last days from LC155 / LC174)
create or replace function public._lc188_members() returns int language plpgsql security definer set search_path = public as $$
declare r record; s jsonb; d int; n int := 0; k int; x text;
begin
  for r in select distinct u.id, lower(l.email) as email from public.licenses l join auth.users u on lower(u.email) = lower(l.email)
      where l.tier >= 2 and coalesce(l.revoked, false) = false and l.created_at > now() - interval '40 days' and (l.expires_at is null or l.expires_at > now()) loop
    s := public._lc174_span(r.email); if s is null or coalesce((s ->> 'first')::boolean, false) is not true then continue; end if;
    d := floor(extract(epoch from now() - (s ->> 'start')::timestamptz) / 86400)::int;
    x := case when d between 3 and 5 then 'pro3' when d between 10 and 13 then 'pro10' when d between 21 and 25 then 'pro21' end;
    if x is null then continue; end if;
    k := (select count(*) from public.lc188_days where uid = r.id and at >= (s ->> 'start')::timestamptz);
    if public._lc188_say(r.id, x, left(s ->> 'start', 10), jsonb_build_object('sessions', case when k = 0 then 'Did you do your first session yet? It takes 15 minutes, and the app picks everything for you.'
        when k = 1 then 'One session done. That is the hardest one.' else k || ' sessions already. That is how it works: short and often.' end)) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- a new hundred that was never reached before, read by the server from Chess.com or Lichess (LC59)
create or replace function public._lc188_peaks() returns int language plpgsql security definer set search_path = public as $$
declare r record; h int; n int := 0; g int;
begin
  for r in select l.* from public.lc59_links l where l.last_at > now() - interval '3 days' and l.last_rating >= l.peak_rating and l.last_rating >= l.start_rating + 25 and l.linked_at < now() - interval '3 days' loop
    h := (r.last_rating / 100) * 100; if h <= r.start_rating or h < 400 then continue; end if;
    if exists (select 1 from public.lc188_said where who = r.user_id::text and event = 'peak' and ref::int >= h) then continue; end if;
    g := r.last_rating - r.start_rating;
    if public._lc188_say(r.user_id, 'peak', h::text, jsonb_build_object('elo', r.last_rating::text, 'gain', 'That is ' || g || ' Elo more than on the day you linked your account here. ')) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- a year that renews in about 30 days
create or replace function public._lc188_renewals() returns int language plpgsql security definer set search_path = public as $$
declare r record; s jsonb; n int := 0;
begin
  for r in select u.id, lower(l.email) as email, max(l.expires_at) as ends from public.licenses l join auth.users u on lower(u.email) = lower(l.email)
      where l.tier >= 2 and coalesce(l.revoked, false) = false and l.source in ('stripe', 'payment_link') and l.expires_at between now() + interval '26 days' and now() + interval '31 days' group by u.id, lower(l.email) loop
    s := public._lc174_span(r.email); if s is null or s ->> 'kind' <> 'year' then continue; end if;
    if public._lc188_say(r.id, 'renew30', to_char(r.ends, 'YYYY-MM-DD'), jsonb_build_object('date', to_char(r.ends at time zone 'Europe/Brussels', 'FMDD FMMonth YYYY'))) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- a month of silence: one draft for the chat they came from (Instagram, Messenger, TikTok). Only for people who once answered or used their link, never after a no
create or replace function public._lc188_back() returns int language plpgsql security definer set search_path = public as $$
declare r record; t public.lc188_texts; n int := 0;
begin
  select * into t from public.lc188_texts where event = 'back30' and on_;
  if not found then return 0; end if;
  for r in select l.id, l.workspace_id, l.display_name, l.handle from public.smm_leads l
      where l.platform in ('instagram', 'facebook', 'tiktok') and coalesce(l.outcome, 'open') not in ('won', 'lost') and not ('opt_out' = any(coalesce(l.tags, '{}')))
        and (select max(m.at) from public.smm_messages m where m.lead_id = l.id) between now() - interval '45 days' and now() - interval '30 days'
        and exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'in')
        and not exists (select 1 from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending')
        and not exists (select 1 from public.lc188_said s where s.who = l.id::text and s.event = 'back30')
      order by l.id limit 15 loop
    insert into public.lc188_said (who, event) values (r.id::text, 'back30') on conflict do nothing;
    insert into public.smm_drafts (workspace_id, lead_id, kind, body, status, reason) values (r.workspace_id, r.id, 'follow_up',
      public._lc188_fill(t.body, case when coalesce(btrim(r.display_name), '') ~ '^[[:alpha:]]{2,}' then jsonb_build_object('name', split_part(btrim(r.display_name), ' ', 1)) else '{}'::jsonb end), 'pending', 'A month of silence');
    n := n + 1;
  end loop;
  return n;
end $$;

-- the mails of the first week, one time per address and kind
create or replace function public._lc188_mail(p_email text, p_event text, p_after interval) returns boolean language plpgsql security definer set search_path = public as $$
declare t public.lc188_texts; e text := lower(btrim(p_email));
begin
  select * into t from public.lc188_texts where event = p_event and on_;
  if not found or not public._lc171_mail_ok(e) or public._lc139_admin_email(e) then return false; end if;
  insert into public.lc188_said (who, event) values (e, p_event) on conflict do nothing;
  if not found then return false; end if;
  insert into public.lc170_out (to_email, subject, body, href, label, next_at) values (e, t.subject, t.body, t.href, t.label, now() + p_after);
  return true;
end $$;
create or replace function public._lc188_mails() returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  -- his mailbox was not set for days: a welcome that comes too late stays away
  update public.lc170_out set tries = 9, error = 'too late' where sent_at is null and tries < 5 and next_at < now() - interval '4 days' and subject in (select subject from public.lc188_texts where event like 'mail\_%');
  for r in select email, kind, max(at) as at from public._lc137_sales() where at > now() - interval '30 hours' and coalesce(email, '') <> '' group by email, kind loop
    if r.kind = 'pro' then
      if public._lc188_mail(r.email, 'mail_pro0', interval '0') then n := n + 1; end if;
      perform public._lc188_mail(r.email, 'mail_pro2', interval '2 days'); perform public._lc188_mail(r.email, 'mail_pro6', interval '6 days');
    else
      if public._lc188_mail(r.email, 'mail_book0', interval '0') then n := n + 1; end if;
      perform public._lc188_mail(r.email, 'mail_book4', interval '4 days');
    end if;
  end loop;
  return n;
end $$;

create or replace function public.lc188_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; f text; n int; h int := extract(hour from now() at time zone 'Europe/Brussels');
begin
  foreach f in array array['_lc188_mails', '_lc188_members', '_lc188_peaks', '_lc188_renewals', '_lc188_back'] loop
    if f <> '_lc188_mails' and h not between 9 and 20 then continue; end if;   -- by day only
    begin execute format('select public.%I()', f) into n; o := o || jsonb_build_object(substr(f, 8), n);
    exception when others then o := o || jsonb_build_object(substr(f, 8), sqlerrm); raise warning 'LC188 %: %', f, sqlerrm; end;
  end loop;
  return o;
end $$;

-- his own words and the switches (#lesson-links)
create or replace function public.lc188_texts_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(jsonb_build_object('event', event, 'on', on_, 'body', body, 'label', label, 'href', href, 'subject', subject) order by event) from public.lc188_texts),
    'sent', (select coalesce(jsonb_object_agg(event, n), '{}'::jsonb) from (select event, count(*) n from public.lc188_said group by event) x));
end $$;
create or replace function public.lc188_texts_save(p_event text, p_on boolean, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 8 and 1500 or p_body ~* '(lifetime|for life)' then return jsonb_build_object('ok', false, 'error', 'text'); end if;
  update public.lc188_texts set on_ = coalesce(p_on, on_), body = btrim(p_body), updated_at = now() where event = p_event;
  return jsonb_build_object('ok', found);
end $$;

do $$ declare f text; begin
  foreach f in array array['_lc188_who(text)', '_lc188_fill(text, jsonb)', '_lc188_say(uuid, text, text, jsonb)', '_lc188_members()', '_lc188_peaks()', '_lc188_renewals()', '_lc188_back()', '_lc188_mail(text, text, interval)', '_lc188_mails()', 'lc188_tick()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  foreach f in array array['lc188_person(uuid, uuid, text)', 'lc188_texts_get()', 'lc188_texts_save(text, boolean, text)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop;
  execute 'grant execute on function public.lc188_day_put(text, int), public.lc188_week_put(text, text, text, text, text, text, int) to anon, authenticated';
end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'lc188-tick') then perform cron.schedule('lc188-tick', '23 * * * *', 'select public.lc188_tick()'); end if;
  end if;
end $$;
