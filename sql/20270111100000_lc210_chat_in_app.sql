-- LC210 (build 9.144.0), asked by Kyenzo on 2 January 2027: the whole conversation of his one link (/start) is a part of the app, in the messages with him.
--   1. Every answer also stands in the DM (lc129_guest, kind 'start'): the question the app asked and what they said, once each, in the order of the talk. So after the
--      chat they find the whole talk in their messages, and Kyenzo reads it in #dm-funnel. These lines never ring his phone and are never "unread": only a message they
--      wrote themselves does that (kind 'chat', as before).
--   2. _lc203_recap ("Good to see you here. You gave your chess a 4 ...") said the same again in one message. With the talk above it, it only says what comes next.
--   3. The message of a training day for who trains five minutes a day for free (LC203 "Keep training for free", sessions with href '#today'): a button that starts
--      today's session, not always the same sentence, and it stops by itself when the last three were not read.
--   4. The drafts in his inbox follow the way he works: "Want to see how I can help you?", and a yes gets the link with their own code.
-- Additive, safe to run twice, removes nothing. After 20270110100000_lc208. Test: python3 tests/lc210_sql.test.py.

alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell', 'import', 'schedule', 'offer', 'choice', 'nudge', 'thanks', 'start'));

/* one question with its answer. The same answer is never written twice; another answer to the same question (they came back) is a new pair */
create or replace function public._lc210_line(p_token text, p_key text, p_q text, p_a text) returns boolean language plpgsql security definer set search_path = public as $$
declare had text; a text := left(btrim(coalesce(p_a, '')), 600);
begin
  if coalesce(p_token, '') = '' or coalesce(p_q, '') = '' or a = '' then return false; end if;
  select body into had from public.lc129_guest where token = p_token and kind = 'start' and not from_owner and cta ->> 'k' = p_key order by id desc limit 1;
  if had is not distinct from a then return false; end if;
  if (select count(*) from public.lc129_guest where token = p_token and kind = 'start') >= 60 then return false; end if;
  insert into public.lc129_guest (token, from_owner, kind, status, body, cta, created_at) values (p_token, true, 'start', 'sent', p_q, jsonb_build_object('k', p_key), clock_timestamp());
  insert into public.lc129_guest (token, from_owner, kind, status, body, cta, created_at) values (p_token, false, 'start', 'sent', a, jsonb_build_object('k', p_key), clock_timestamp());
  return true;
end $$;

/* the words on the buttons of the chat (data/learn/start.json) */
create or replace function public._lc210_why(p_kind text) returns text language sql immutable set search_path = public as $$
  select case p_kind when 'think' then 'I blunder and miss things' when 'time' then 'I don’t have much time' when 'plans' then 'After the opening I have no plan'
    when 'openings' then 'I forget my openings' when 'endgames' then 'I throw away winning games' when 'review' then 'I don’t know why I lose' else '' end $$;

/* the talk so far. Called after every answer; what stands there already is left alone */
create or replace function public._lc210_talk(p_id uuid) returns int language plpgsql security definer set search_path = public as $$
declare r public.lc203_starts; u text; n int := 0;
begin
  select * into r from public.lc203_starts where id = p_id;
  if r.id is null or r.token = '' then return 0; end if;
  select username into u from public.lc126_invites where token = r.token and claimed_uid is null;
  if not found then return 0; end if;                                       /* signed in: the talk moved to the coach chat already */
  /* they are talking: no "So happy that you made it" after this (lc129_arrive) */
  update public.lc126_invites set arrived_at = coalesce(arrived_at, now()), welcome_at = coalesce(welcome_at, now()) where token = r.token and (arrived_at is null or welcome_at is null);
  if r.score is not null and public._lc210_line(r.token, 'score', 'How is your chess improvement going, on a scale of 1 to 10?', r.score::text) then n := n + 1; end if;
  if public._lc210_line(r.token, 'struggle', 'What holds you back the most?', public._lc210_why(r.struggle)) then n := n + 1; end if;
  if r.took = 'yes' and public._lc210_line(r.token, 'took', 'What will you do differently in your next game?', r.took_text) then n := n + 1; end if;
  if r.goal is not null and public._lc210_line(r.token, 'goal', 'Where do you want your chess to be in three months?', r.goal::text) then n := n + 1; end if;
  if r.answer in ('yes', 'no') and public._lc210_line(r.token, 'answer', 'It takes about an hour a week, and you have to invest in yourself. How do you want to do this?',
      case when r.answer = 'no' then 'Not right now' when r.way = 'life' then 'All in: once, and it’s mine' when r.way = 'month' then 'One month first' else 'Yes, I’m serious about this' end) then n := n + 1; end if;
  if r.review_at is not null and public._lc210_line(r.token, 'name', 'Then let’s look at your own last lost game. What is your username?', coalesce(nullif(u, ''), 'I have no account there')) then n := n + 1; end if;
  return n;
end $$;

/* what comes next, under the talk (was: the whole talk again in one message) */
create or replace function public._lc203_recap(p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare r public.lc203_starts; b text := '';
begin
  select * into r from public.lc203_starts where id = p_id;
  if r.id is null or r.token = '' or r.score is null or exists (select 1 from public.lc129_guest where token = r.token and cta ? 'start') then return false; end if;
  if r.done_at is not null and public._lc187_title(r.kind) <> '' then b := 'You finished my lesson “' || public._lc187_title(r.kind) || '”' || case when r.result <> '' then ': ' || r.result else '' end || '.'; end if;
  if r.review_at is not null then b := b || case when b <> '' then ' ' else '' end || 'Now the same with your own games. I look up your last lost game and go through it with you, here in the app.'; end if;
  if b = '' then return false; end if;
  update public.lc126_invites set arrived_at = coalesce(arrived_at, now()), welcome_at = coalesce(welcome_at, now()) where token = r.token and claimed_uid is null;
  if not found then return false; end if;
  insert into public.lc129_guest (token, from_owner, kind, status, body, cta, created_at) values (r.token, true, 'trigger', 'sent', b, jsonb_build_object('start', r.id::text) || case when r.done_at is not null then jsonb_build_object('lesson', r.kind) else '{}'::jsonb end, clock_timestamp());
  return true;
end $$;

create or replace function public.lc203_put(p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); r public.lc203_starts; i public.lc126_invites; j jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end;
  src text := left(regexp_replace(lower(coalesce(j ->> 'src', '')), '[^a-z0-9_-]', '', 'g'), 24); tok text := coalesce(j ->> 'tok', ''); nm text; ig text; w text; n int; s jsonb; k text := ''; miss text; ws uuid; ld uuid;
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if exists (select 1 from public.lc94_excluded where aid = dv) then return jsonb_build_object('ok', true, 'test', true, 'kind', public._lc187_kind(j ->> 'words'), 'hello', public._lc205_hello()); end if;
  nm := btrim(split_part(regexp_replace(public._lc203_txt(j ->> 'n', 40), '[^[:alpha:] ''.-]', '', 'g'), ' ', 1)); if char_length(nm) > 20 then nm := ''; end if;
  ig := lower(btrim(coalesce(j ->> 'ig', ''), ' @')); if ig !~ '^[a-z0-9._]{2,30}$' then ig := ''; end if;

  select * into r from public.lc203_starts where device = dv and opened_at > now() - interval '30 days' order by opened_at desc limit 1 for update;
  if r.id is null then
    if (select count(*) from public.lc203_starts where opened_at > now() - interval '1 hour') >= 3000 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
    insert into public.lc203_starts (device, source, name, handle) values (dv, src, nm, ig) returning * into r;
  end if;
  /* one device: at most 120 calls an hour */
  if r.calls_at < now() - interval '1 hour' then update public.lc203_starts set calls = 0, calls_at = now() where id = r.id;
  elsif r.calls >= 120 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;

  /* the code in a personal link: that person's own conversation (never somebody else's general session) */
  if r.token = '' and tok ~ '^[A-Za-z0-9_-]{8,24}$' then
    select * into i from public.lc126_invites where token = tok and (kind is distinct from 'general' or opened_device = dv);
    if i.token is not null then
      update public.lc126_invites set opened_at = coalesce(opened_at, now()) where token = i.token;
      update public.lc203_starts set token = i.token, lead_id = i.lead_id, name = case when name = '' then split_part(coalesce(i.name, ''), ' ', 1) else name end where id = r.id returning * into r;
    end if;
  end if;

  update public.lc203_starts set last_at = now(), calls = calls + 1,
    source = case when source = '' then src else source end, name = case when nm <> '' then nm else name end, handle = case when ig <> '' then ig else handle end,
    score = case when (done_at is null or score is null) and coalesce(j ->> 'score', '') ~ '^([1-9]|10)$' then (j ->> 'score')::int else score end,
    score_at = case when score_at is null and coalesce(j ->> 'score', '') ~ '^([1-9]|10)$' then now() else score_at end,
    struggle = case when coalesce(j ->> 'struggle', '') in ('think', 'openings', 'plans', 'endgames', 'review', 'time', 'other') then j ->> 'struggle' else struggle end,
    struggle_at = case when struggle_at is null and coalesce(j ->> 'struggle', '') <> '' then now() else struggle_at end,
    reach = case when j ? 'reach' then public._lc203_txt(j ->> 'reach', 80) else reach end,
    kind = case when public._lc187_title(coalesce(j ->> 'kind', '')) <> '' then j ->> 'kind' else kind end,
    done_at = case when done_at is null and j ? 'done' then now() else done_at end,
    result = case when j ? 'done' then public._lc203_txt(j ->> 'done', 60) else result end,
    took = case when j ->> 'took' in ('yes', 'no') then j ->> 'took' else took end, took_at = case when took_at is null and j ->> 'took' in ('yes', 'no') then now() else took_at end,
    took_text = case when j ? 'took_text' then public._lc203_txt(j ->> 'took_text', 300) else took_text end, took_ok = case when j ? 'took' then coalesce(j ->> 'took_ok', '') = 'true' else took_ok end,
    way = case when j ->> 'way' in ('life', 'month') then j ->> 'way' else way end,
    goal = case when coalesce(j ->> 'goal', '') ~ '^([1-9]|10)$' then (j ->> 'goal')::int else goal end,
    ask_at = case when ask_at is null and j ? 'ask' then now() else ask_at end,
    answer = case when j ->> 'answer' in ('yes', 'no') then j ->> 'answer' else answer end,
    answer_at = case when j ->> 'answer' in ('yes', 'no') then now() else answer_at end,
    offer_at = case when offer_at is null and j ? 'offer' then now() else offer_at end,
    pay_at = case when pay_at is null and j ? 'pay' then now() else pay_at end,
    back_at = case when j ? 'back' then now() else back_at end,
    review_at = case when review_at is null and j ? 'review' then now() else review_at end
    where id = r.id returning * into r;

  /* from what holds them back on, they are in Kyenzo's DM: the same session the app uses for this device (lc136_session). A lesson that was sent by
     itself (/learn/think) asks nothing before it: there from the finished lesson on */
  if r.token = '' and (r.struggle <> '' or r.done_at is not null) then
    begin
      s := public.lc136_session(dv, 'start' || case when r.source <> '' then '-' || r.source else '' end, public._lc203_platform(r.source), '', '', null);
      if s ->> 'ok' = 'true' then update public.lc203_starts set token = s ->> 'token' where id = r.id returning * into r; end if;
    exception when others then raise notice 'lc203 session: %', sqlerrm; end;
  end if;
  /* 9.144.0 (LC210): the talk so far, before their own words below */
  if r.token <> '' then begin perform public._lc210_talk(r.id); exception when others then raise notice 'lc210 talk: %', sqlerrm; end; end if;
  if r.token <> '' then
    /* an Instagram name that is already in the inbox: the page and the chat on Instagram belong to the same person */
    if r.lead_id is null and r.handle <> '' then
      select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
      select id into ld from public.smm_leads where workspace_id = ws and platform = 'instagram' and lower(handle) = r.handle limit 1;
      if ld is not null then update public.lc203_starts set lead_id = ld where id = r.id returning * into r; update public.lc126_invites set lead_id = ld where token = r.token and lead_id is null; end if;
    end if;
    update public.lc126_invites set name = case when r.name <> '' then r.name else '@' || r.handle end where token = r.token and coalesce(name, '') = '' and (r.name <> '' or r.handle <> '');
  end if;

  /* their own words: a message in the DM that Kyenzo answers himself (his phone rings, LC166 / LC187) */
  w := public._lc203_txt(j ->> 'words', 600);
  if char_length(w) >= 2 and w is distinct from r.words then
    update public.lc203_starts set words = w, words_at = now() where id = r.id returning * into r;
    if r.token <> '' and exists (select 1 from public.lc126_invites where token = r.token and claimed_uid is null)
      and (select count(*) from public.lc129_guest where token = r.token and not from_owner and created_at > now() - interval '1 hour') < 20 then
      insert into public.lc129_guest (token, from_owner, kind, body) values (r.token, false, 'chat', 'What holds me back: ' || w);
      update public.lc126_invites set owner_unread = least(owner_unread + 1, 1000) where token = r.token;
    end if;
  end if;
  if w <> '' then k := public._lc187_kind(w); end if;
  /* what they missed in the lesson: a message he answers himself, like the one above */
  miss := case when j ->> 'took' = 'no' then public._lc203_txt(j ->> 'took_text', 300) else '' end;
  if char_length(miss) >= 2 and r.token <> '' and exists (select 1 from public.lc126_invites where token = r.token and claimed_uid is null)
    and not exists (select 1 from public.lc129_guest where token = r.token and not from_owner and body = 'What I missed in the lesson: ' || miss)
    and (select count(*) from public.lc129_guest where token = r.token and not from_owner and created_at > now() - interval '1 hour') < 20 then
    insert into public.lc129_guest (token, from_owner, kind, body) values (r.token, false, 'chat', 'What I missed in the lesson: ' || miss);
    update public.lc126_invites set owner_unread = least(owner_unread + 1, 1000) where token = r.token;
  end if;
  /* their username, on the way to the review: known in the conversation, and a person in the inbox (the same rule as every app link, LC136) */
  if j ? 'u' and r.token <> '' and coalesce(j ->> 'u', '') ~ '^[A-Za-z0-9_-]{2,30}$' then
    begin
      if exists (select 1 from public.lc126_invites where token = r.token and kind = 'general') then
        perform public.lc136_session(dv, 'start', public._lc203_platform(r.source), j ->> 'u', case when j ->> 'site' = 'lichess' then 'lichess' else 'chesscom' end, r.token);
        update public.lc203_starts x set lead_id = coalesce(x.lead_id, i2.lead_id) from public.lc126_invites i2 where x.id = r.id and i2.token = r.token;
      else update public.lc126_invites set username = j ->> 'u', site = case when j ->> 'site' = 'lichess' then 'lichess' else 'chesscom' end where token = r.token and claimed_uid is null and coalesce(username, '') = ''; end if;
    exception when others then raise notice 'lc203 name: %', sqlerrm; end;
  end if;
  /* 9.144.0 (LC210): the talk stands in their messages, answer by answer; never a reason for this call to fail */
  if r.token <> '' then begin perform public._lc210_talk(r.id); exception when others then raise notice 'lc210 talk: %', sqlerrm; end; end if;
  if j ? 'review' or j ? 'pay' then perform public._lc203_recap(r.id); end if;
  /* the payment page was opened: LC139's one reminder reads this */
  if j ? 'pay' and r.token <> '' then update public.lc126_invites set pro_click_at = coalesce(pro_click_at, now()) where token = r.token; end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'token', nullif(r.token, ''), 'name', r.name, 'kind', k, 'hello', public._lc205_hello());
end $$;

-- ================= 3. the message of a training day =================
create or replace function public.lc148_sched_tick() returns int language plpgsql security definer set search_path = public as $$
declare s record; loc timestamp; ses jsonb; i int; body text; n int := 0; title text; href text;
  lines text[] := array['Your five minutes of today are ready. One thing, for what costs you the most.', 'Five minutes today? One thing at a time, and first look at their last move.',
    'Did you play since last time? Train five minutes first, then play one.', 'A small session beats no session. Yours takes five minutes.', 'Ready for today? Five minutes, and you’re done.'];
begin
  for s in select * from public.lc148_sched where on_ and array_length(days, 1) > 0 and (uid is not null or token is not null) loop
    loc := (now() at time zone 'UTC') + make_interval(mins => s.tz_min);
    continue when not (extract(dow from loc)::int = any(s.days));
    continue when extract(hour from loc)::int < s.hour;
    continue when s.last_day is not null and s.last_day >= loc::date;
    continue when s.uid is not null and exists (select 1 from auth.users u where u.id = s.uid and public._lc139_admin_email(u.email));
    i := array_position(s.days, extract(dow from loc)::int);
    ses := s.sessions -> (i - 1);
    title := coalesce(ses ->> 'title', case i when 1 then 'Think' when 2 then 'Theory' else 'Play + Trim' end);
    href := case when coalesce(ses ->> 'href', '') ~ '^#[a-z0-9-]{2,24}$' then ses ->> 'href' else '#schedule' end;
    /* five minutes a day, for free: nobody is written to again while the last three stand there unread */
    if href = '#today' and s.token is not null and exists (select 1 from public.lc126_invites v where v.token = s.token and v.claimed_uid is null and v.guest_unread >= 3) then continue; end if;
    body := case when href = '#today' then lines[1 + (extract(doy from loc)::int % array_length(lines, 1))] else 'Training day. Today: ' || title || ', about ' || coalesce(nullif(ses ->> 'min', ''), '20') || ' minutes.'
      || case when s.wp <> '' then E'\nYour Working Point: ' || s.wp || '.' else '' end end;
    begin
      if s.token is not null then
        perform public._lc129_deliver(s.token, 'schedule', body, jsonb_build_object('label', case when href = '#today' then 'Start my five minutes' else 'Open today''s session' end, 'href', href), 'sent');
      else
        insert into public.lc72_msgs(user_id, from_owner, kind, body, cta) values (s.uid, true, 'auto', body, jsonb_build_object('label', case when href = '#today' then 'Start my five minutes' else 'Open today''s session' end, 'href', href));
      end if;
      n := n + 1;
    exception when others then null;
    end;
    update public.lc148_sched set last_day = loc::date where device = s.device;
  end loop;
  return n;
end $$;

-- ================= 4. the drafts in his inbox follow the way he works (drafts: he sends every one himself) =================
-- "hey, hoe gaat het met je chess ... wil je zien hoe ik je kan helpen? ... dan zal ik je naar de correcte gratis en betalende lessen leiden ... mensen zeggen ja, ik stuur de link".
-- Their answer to the opener gets "Want to see how I can help you?", a yes gets the link with their own code: the app knows who it is. The older questions (what holds you back,
-- what have you tried) stay for conversations where he asked them.
create or replace function public._lc210_link(p_ws uuid, p_lead uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text := '';
begin
  if p_lead is not null then t := coalesce(public._lc187_token(p_ws, p_lead), ''); end if;
  return public._lc_site() || '/start/dm' || case when t <> '' then '/' || t else '' end;
end $$;
create or replace function public._lc138_fu() returns jsonb language sql immutable as $$
  select jsonb_build_array(
    jsonb_build_object('when', 'rating', 'text', 'Nice, that is a good level to build on. Want to see how I can help you? I will bring you to the right lessons for you, free and paid.'),
    jsonb_build_object('when', 'yes', 'text', 'Good to hear. Want to see how I can help you? I will bring you to the right lessons for you, free and paid.'),
    jsonb_build_object('when', 'question', 'text', 'Happy to help with that. Want to see how I can help you? I will bring you to the right lessons for you, free and paid.'),
    jsonb_build_object('when', 'no', 'text', 'No problem. If you ever want to know why you lose your games, just send me a message.'),
    jsonb_build_object('when', 'any', 'text', 'I hear you. Want to see how I can help you? I will bring you to the right lessons for you, free and paid.')) $$;
create or replace function public._lc138_script(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'ask_on', false, 'lesson_on', true,
    'chat', 'Here you go: {chat_link} Two questions, and you are at the lesson you need.',
    'tried', 'And what have you already tried to fix that?',
    'puzzles', 'I hear that a lot, but I tried it myself and it didn''t work at all. It''s nice to know how to sacrifice your queen, but then you have no clue how to get into the positions that allow you to sacrifice your queen. So it never made sense to me.',
    'videos', 'I hear that a lot. Videos show you what a strong player thinks, but in your own games you still play on instinct. Knowing an idea is not the same as finding it at the board.',
    'openings', 'I hear that a lot. Lines help, but after move 10 your opponent leaves the book and you are on your own. Openings only pay off when you know what to do in the middlegame they lead to.',
    'play', 'I hear that a lot. Playing more only helps when you look at why you lose. Otherwise you make the same mistakes, just faster.',
    'courses', 'I hear that a lot. Courses and books are full of good ideas, but without one fixed way of thinking during the game you don''t use them when it counts.',
    'coach', 'Good, a coach helps. Lessons stick best when you have one fixed way of thinking that you use on every move, also between the lessons.',
    'engine', 'I hear that a lot. The engine shows the best move, but not why you didn''t see it. Without the why, the same mistake comes back next week.',
    'nothing', 'That''s honest, and it''s a good place to start: no bad habits from random methods yet.',
    'other', 'I get that. What changed everything for me was one fixed way of thinking on every move, and looking at why I lost my own games.',
    'ask', 'Let me show you what I mean: I''ll review your last lost game for free and make you a personal training schedule. What''s your Chess.com or Lichess username?',
    'named', 'Got it, thanks! Open this and you see the move that cost you your last lost game. Your training schedule comes right after: {app_link}',
    'noname', 'No problem, I only need it to look up your last games. You can also fill it in yourself here, your review starts right away: {app_link}',
    'quiet', 'No worries if you''re busy. You can also start without me: open this, fill in your username, and you see the move that cost you your last lost game: {app_link}',
    'lesson_after', 'You solved it, nice: {result}. Those were my positions. Shall I look at your last lost game the same way? Send me your Chess.com or Lichess username, or fill it in yourself here: {app_link}',
    'lesson_nudge', 'Did you get to the end of the lesson? It remembers where you were: {link}')
  || coalesce((select settings -> 'dm_script' from public.smm_workspaces where id = p_ws), '{}'::jsonb) $$;
create or replace function public.smm_script_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p ? 'on' then c := c || jsonb_build_object('on', coalesce((p ->> 'on')::boolean, true)); end if;
  if p ? 'ask_on' then c := c || jsonb_build_object('ask_on', coalesce((p ->> 'ask_on')::boolean, true)); end if;
  if p ? 'lesson_on' then c := c || jsonb_build_object('lesson_on', coalesce((p ->> 'lesson_on')::boolean, true)); end if;
  foreach k in array array['chat', 'tried', 'puzzles', 'videos', 'openings', 'play', 'courses', 'coach', 'engine', 'nothing', 'other', 'ask', 'named', 'noname', 'quiet', 'lesson_after', 'lesson_nudge'] loop
    if p ? k then
      if char_length(coalesce(p ->> k, '')) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long', 'field', k); end if;
      if btrim(coalesce(p ->> k, '')) = '' then c := c || jsonb_build_object(k, null);      /* empty = the default again */
      elsif (k in ('named', 'noname', 'quiet', 'lesson_after') and position('{app_link}' in p ->> k) = 0) or (k = 'lesson_nudge' and position('{link}' in p ->> k) = 0) or (k = 'chat' and position('{chat_link}' in p ->> k) = 0) then return jsonb_build_object('ok', false, 'error', 'needs_link', 'field', k);
      else c := c || jsonb_build_object(k, btrim(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'))); end if;
    end if;
  end loop;
  update public.smm_workspaces set settings = jsonb_set(settings, '{dm_script}', jsonb_strip_nulls(coalesce(settings -> 'dm_script', '{}'::jsonb) || c)) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'DM script saved (+200 Elo, what they tried, your answers, their chess name)', c);
  return jsonb_build_object('ok', true, 'script', public._lc138_script(p_ws));
end $$;
create or replace function public._smm_fill(p_ws uuid, p_lead uuid, p_text text) returns text language plpgsql security definer set search_path = public as $$
declare l record; s jsonb; first text; t text;
begin
  select * into l from public.smm_leads where id = p_lead; select settings into s from public.smm_workspaces where id = p_ws;
  first := nullif(split_part(coalesce(nullif(l.display_name, ''), ''), ' ', 1), '');
  t := replace(replace(replace(replace(replace(replace(coalesce(p_text, ''),
    '{first_name}', coalesce(first, 'there')), '{handle}', coalesce('@' || nullif(l.handle, ''), 'there')),
    '{topic}', coalesce(nullif(l.source_topic, ''), 'chess')), '{keyword}', coalesce(nullif(l.source_ref, ''), '')),
    '{roadmap_link}', coalesce(s->>'roadmap_link', '')), '{offer_link}', coalesce(s->>'offer_link', ''));
  if position('{general_link}' in t) > 0 then t := replace(t, '{general_link}', public._smm_general_link(l.platform)); end if;
  if position('{app_link}' in t) > 0 then t := replace(t, '{app_link}', case when p_lead is null then public._smm_general_link(null) else public._smm_invite_auto(p_ws, p_lead) end); end if;
  if position('{chat_link}' in t) > 0 then t := replace(t, '{chat_link}', public._lc210_link(p_ws, p_lead)); end if;
  return t;
end $$;
create or replace function public._lc185_next(p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l record; t0 timestamptz; lo timestamptz; ans text; aft text; hold boolean; trd boolean; nm timestamptz; n jsonb;
  rx_hold constant text := '(hold(ing|s)?\s+(you|u)\s+back|(keep(ing|s)?|stop(ping|s)?)\s+(you|u)\s+from|\+\s?200|200 elo|struggl)';
  rx_help constant text := '(how i can help|how i could help|hoe ik (je |jou |u )?kan helpen)';
  rx_link constant text := '(lanckriet[a-z0-9-]*\.(vercel\.app|com)|/app\.html)';
begin
  select id, handle, opener_reply_at, tried_at, bridge_at into l from public.smm_leads where id = p_lead;
  if not found then return jsonb_build_object('step', 'none'); end if;
  t0 := public._lc185_since(p_lead);
  select max(at) into lo from public.smm_messages where lead_id = p_lead and dir = 'out';
  select btrim(string_agg(left(body, 1000), ' ' order by at, id)) into ans
    from (select id, at, coalesce(body, '') as body from public.smm_messages where lead_id = p_lead and dir = 'in' and (lo is null or at > lo) order by at desc, id desc limit 12) z;
  if coalesce(ans, '') = '' then return jsonb_build_object('step', 'none', 'why', 'waiting'); end if;
  if l.bridge_at >= t0 or exists (select 1 from public.smm_messages where lead_id = p_lead and dir = 'out' and at >= t0 and body ~* rx_link) then return jsonb_build_object('step', 'none', 'why', 'link'); end if;
  /* 9.144.0 (LC210): "want to see how I can help you?" was the last question: a yes gets the link to the conversation in the app */
  if (select body from public.smm_messages where lead_id = p_lead and dir = 'out' and at >= t0 and coalesce(body, '') <> '' order by at desc, id desc limit 1) ~* rx_help then return jsonb_build_object('step', 'chat', 'ans', left(ans, 600)); end if;
  nm := public._lc185_asked(p_lead, t0);
  if nm is not null then
    select btrim(string_agg(left(body, 1000), ' ' order by at, id)) into aft from (select id, at, coalesce(body, '') as body from public.smm_messages where lead_id = p_lead and dir = 'in' and at >= least(nm, lo) order by at desc, id desc limit 12) z;
    n := public._lc185_name_in(aft, l.handle);
    return jsonb_build_object('step', 'name', 'ans', left(ans, 600), 'u', coalesce(n ->> 'u', ''), 'site', coalesce(n ->> 'site', ''));
  end if;
  trd := exists (select 1 from public.smm_messages where lead_id = p_lead and dir = 'out' and at >= t0 and body ~* '\mtried\M' and position('?' in body) > 0)
    or (l.tried_at >= t0 and exists (select 1 from public.smm_messages where lead_id = p_lead and dir = 'out' and at > l.tried_at));
  if trd then return jsonb_build_object('step', 'answer', 'ans', left(ans, 600)); end if;
  hold := exists (select 1 from public.smm_messages where lead_id = p_lead and dir = 'out' and at >= t0 and body ~* rx_hold)
    or (l.opener_reply_at >= t0 and exists (select 1 from public.smm_messages where lead_id = p_lead and dir = 'out' and at > l.opener_reply_at))
    or exists (select 1 from public.smm_drafts where lead_id = p_lead and status = 'sent' and created_at >= t0 and kind in ('reply', 'opener_reply') and reason ~ '^(Suggested reply|Answer to )');
  if hold then return jsonb_build_object('step', 'tried', 'ans', left(ans, 600)); end if;
  -- the first question was suggested in this conversation and thrown away: he goes his own way
  if exists (select 1 from public.smm_drafts where lead_id = p_lead and status = 'discarded' and created_at >= t0 and kind in ('reply', 'opener_reply') and reason ~ '^(Suggested reply|Answer to )' and reason not like '%(they wrote again)') then
    return jsonb_build_object('step', 'none', 'why', 'own way'); end if;
  return jsonb_build_object('step', 'follow', 'ans', left(ans, 600));
end $$;
create or replace function public._lc185_draft(p_ws uuid, p_lead uuid, p_kind text) returns text language plpgsql security definer set search_path = public as $$
declare n jsonb := public._lc185_next(p_lead); sc jsonb := public._lc138_script(p_ws); st jsonb; a text := coalesce(n ->> 'ans', ''); k jsonb; m text; txt text; why text; t timestamptz; l text := '';
  scr boolean := coalesce((sc ->> 'on')::boolean, true); ask boolean := coalesce((sc ->> 'ask_on')::boolean, false); les boolean := coalesce((sc ->> 'lesson_on')::boolean, true); s text := n ->> 'step';
begin
  if s not in ('tried', 'answer', 'name', 'chat') then return s; end if;
  -- a real no. "No idea" is an answer to "what holds you back?", and a plain "no" is one to "what have you already tried?"
  if a ~* '\m(not interested|no thanks|no thank you|leave me|geen interesse|nee bedankt)\M'
    or (s = 'tried' and public._smm_reply_class(a) = 'no' and a !~* '^\s*(no|nee|geen)[ ,]+(idea|clue|idee)') then return 'none'; end if;
  st := public._smm_style(p_ws); select coalesce(last_in_at, now()) into t from public.smm_leads where id = p_lead;
  if s = 'chat' then                                                                         /* 9.144.0: yes, they want to see it */
    if public._smm_reply_class(a) = 'no' then return 'none'; end if;
    update public.smm_leads set bridge_at = now() where id = p_lead;
    txt := public._smm_styled(st, sc ->> 'chat'); why := 'They want to see it: the link to the conversation in your app';
  elsif s = 'tried' and scr then
    update public.smm_leads set tried_at = t where id = p_lead;
    txt := public._smm_styled(st, sc ->> 'tried'); why := 'Ask what they already tried';
  elsif s = 'tried' then
    update public.smm_leads set bridge_at = now() where id = p_lead;                       /* the script is off: straight to the link, as before */
    txt := public._smm_styled(st, public._smm_bridge_text(p_ws)); why := 'Bridge to the app (personal link)';
  elsif s = 'answer' then
    m := public._lc138_method(a); if m = 'other' and a ~* '^\s*(no|nope|nah|nee|neen)\M' then m := 'nothing'; end if;
    k := public._lc185_known(p_lead); txt := public._smm_styled(st, coalesce(nullif(btrim(sc ->> m), ''), sc ->> 'other')) || chr(10);
    if les then l := coalesce(public._lc187_struggle(p_lead), ''); end if;
    if l <> '' then                                                                          /* 9.134.0: first a result, on the thing they named themselves */
      update public.smm_leads set bridge_at = now(), tried_method = m where id = p_lead;
      txt := txt || public._smm_styled(st, replace(public._lc187_msgs_cfg(p_ws) ->> l, '{link}', public._lc187_url(l, public._lc187_token(p_ws, p_lead))));
      why := 'Your answer to what they tried (' || m || ') + the free lesson “' || public._lc187_title(l) || '”';
    elsif ask and k is null then
      update public.smm_leads set name_asked_at = t, tried_method = m where id = p_lead;
      txt := txt || public._smm_styled(st, sc ->> 'ask');
      why := 'Your answer to what they tried (' || m || ') + ask their chess name';
    else
      update public.smm_leads set bridge_at = now(), tried_method = m where id = p_lead;
      txt := txt || public._smm_styled(st, public._smm_bridge_text(p_ws)); why := 'Your answer to what they tried (' || m || ') + the free Game Review link';
    end if;
  elsif coalesce(n ->> 'u', '') <> '' then
    update public.smm_leads set chess_name = n ->> 'u', chess_site = coalesce(n ->> 'site', ''), bridge_at = now() where id = p_lead;
    txt := public._smm_styled(st, sc ->> 'named'); why := 'Their chess name: ' || (n ->> 'u') || case n ->> 'site' when 'lichess' then ' (Lichess)' when 'chesscom' then ' (Chess.com)' else '' end || '. The link opens on their own game';
  else
    update public.smm_leads set bridge_at = now() where id = p_lead;
    txt := public._smm_styled(st, sc ->> 'noname'); why := 'No chess name in their answer: the app asks for it';
  end if;
  perform public._smm_draft(p_ws, p_lead, p_kind, txt, why, null, null);
  return s;
end $$;
create or replace function public._smm_open_drafts(p_ws uuid, p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); r record; o jsonb; f jsonb; cls text; v_last text; n_op int := 0; n_re int := 0; op record; txt text; s text;
  own boolean := (select kind = 'owner' and coalesce((settings ->> 'bridge_on')::boolean, true) from public.smm_workspaces where id = p_ws);
begin
  for r in select l.* from public.smm_leads l where l.workspace_id = p_ws and l.outcome is null
      and not exists (select 1 from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending'
        and (l.last_in_at is null or d.created_at >= l.last_in_at or d.kind = 'bulk' or d.reason like 'Written in the inbox%'))
      and ((l.last_out_at is null and l.opener_at is null)
        or (l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.last_in_at > now() - interval '30 days'))
      order by greatest(l.last_in_at, l.created_at) desc limit greatest(1, least(coalesce(p_limit, 50), 300)) loop
    v_last := '';
    if r.last_in_at is not null then
      select body into v_last from public.smm_messages where lead_id = r.id and dir = 'in' order by at desc limit 1;
      -- they wrote after this draft was made: it no longer answers them
      update public.smm_drafts set status = 'discarded', done_at = now(), reason = left(reason, 170) || ' (they wrote again)'
        where lead_id = r.id and status = 'pending' and created_at < r.last_in_at and kind <> 'bulk' and reason not like 'Written in the inbox%';
    end if;
    if r.last_out_at is null and r.opener_at is null then
      if public._smm_reply_class(v_last) = 'no' and r.last_in_at is not null then continue; end if;
      o := public._smm_opener_pick(p_ws, coalesce(r.trigger, 'dm'), coalesce(r.source_ref, ''), r.id);
      if o is null then continue; end if;
      update public.smm_leads set opener_id = coalesce(opener_id, (o ->> 'id')::uuid), opener_variant = coalesce(opener_variant, o ->> 'variant') where id = r.id;
      perform public._smm_draft(p_ws, r.id, 'opener', public._smm_styled(st, o ->> 'text'), 'Opener for a new lead (' || coalesce(r.trigger, 'dm') || ', ' || (o ->> 'variant') || ')', null, null);
      n_op := n_op + 1; continue;
    end if;
    s := case when own then public._lc185_draft(p_ws, r.id, 'reply') else public._lc185_next(r.id) ->> 'step' end;
    if own and s in ('tried', 'answer', 'name', 'chat') then n_re := n_re + 1; continue; end if;
    if s <> 'follow' then continue; end if;
    cls := public._smm_reply_class(v_last);
    if cls = 'no' then continue; end if;
    f := null; txt := null;
    select * into op from public.smm_openers where id = r.opener_id;
    if not found then select * into op from public.smm_openers where workspace_id = p_ws and trigger = coalesce(r.trigger, 'dm') and enabled order by sort limit 1; end if;
    if not found then select * into op from public.smm_openers where workspace_id = p_ws and enabled order by sort limit 1; end if;
    if found then
      select x into f from jsonb_array_elements(op.followups) x where x ->> 'when' = cls and length(btrim(coalesce(x ->> 'text', ''))) > 0 limit 1;
      if f is null then select x into f from jsonb_array_elements(op.followups) x where x ->> 'when' = 'any' and length(btrim(coalesce(x ->> 'text', ''))) > 0 limit 1; end if;
      txt := f ->> 'text';
    end if;
    if txt is null then continue; end if;
    perform public._smm_draft(p_ws, r.id, 'reply', public._smm_styled(st, txt), 'Suggested reply (' || cls || '): they wrote last', null, null);
    n_re := n_re + 1;
  end loop;
  return jsonb_build_object('ok', true, 'openers', n_op, 'replies', n_re, 'style', st);
end $$;
-- the follow-ups nobody changed get the new question (compared without case, points or spaces)
do $m$
declare o record; nf jsonb; x jsonb; k text; t text; ch boolean;
  was jsonb := '{"rating":"nice, that is a good level to build on. what is holding you back from gaining +200 elo","yes":"good to hear. what is holding you back from gaining +200 elo","question":"happy to help with that. tell me first: what is holding you back from gaining +200 elo","any":"i hear you. what is holding you back from gaining +200 elo"}'::jsonb;
begin
  for o in select p.* from public.smm_openers p join public.smm_workspaces w on w.id = p.workspace_id and w.kind = 'owner' where jsonb_typeof(p.followups) = 'array' loop
    nf := '[]'::jsonb; ch := false;
    for x in select * from jsonb_array_elements(o.followups) loop
      k := x ->> 'when'; t := regexp_replace(lower(btrim(coalesce(x ->> 'text', ''))), '[.!?\s]+$', '');
      if was ? k and t = was ->> k then
        nf := nf || jsonb_build_array(jsonb_build_object('when', k, 'text', public._smm_styled(public._smm_style(o.workspace_id), (select y ->> 'text' from jsonb_array_elements(public._lc138_fu()) y where y ->> 'when' = k)))); ch := true;
      else nf := nf || jsonb_build_array(x); end if;
    end loop;
    if ch then update public.smm_openers set followups = nf, updated_at = now() where id = o.id; end if;
  end loop;
end $m$;

/* a phone that rings for messages (LC166 / LC187) never rings for the questions of the chat itself */
do $$ declare d text; o text := 'g.from_owner and g.status = ''sent'' and g.kind <> ''import'''; begin
  if to_regprocedure('public._lc187_msgs(integer)') is null then return; end if;
  d := pg_get_functiondef('public._lc187_msgs(integer)'::regprocedure);
  if position(o in d) > 0 then execute replace(d, o, 'g.from_owner and g.status = ''sent'' and g.kind not in (''import'', ''start'')'); end if;
end $$;

-- ================= who may call what =================
do $$ declare f text; begin
  foreach f in array array['public._lc210_line(text, text, text, text)', 'public._lc210_why(text)', 'public._lc210_talk(uuid)', 'public._lc203_recap(uuid)', 'public.lc148_sched_tick()', 'public._lc210_link(uuid, uuid)', 'public._lc138_fu()', 'public._lc138_script(uuid)',
    'public._smm_fill(uuid, uuid, text)', 'public._lc185_next(uuid)', 'public._lc185_draft(uuid, uuid, text)', 'public._smm_open_drafts(uuid, int)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
end $$;
revoke all on function public.lc203_put(text, jsonb) from public;
grant execute on function public.lc203_put(text, jsonb) to anon, authenticated;
revoke all on function public.smm_script_save(uuid, jsonb) from public, anon;
grant execute on function public.smm_script_save(uuid, jsonb) to authenticated;
