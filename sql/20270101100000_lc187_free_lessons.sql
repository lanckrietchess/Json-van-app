-- LC187 (build 9.134.0, 26 December 2026): a free lesson per struggle, four messages after the review, and a message on Kyenzo's phone when it is his turn.
-- Asked by Kyenzo on 26 December 2026: "ze moeten al een resultaat hebben van je gratis dingen ... van elke struggle wil ik een soort sample ... zorg dan dat ik
-- alle linken kan terugvinden en gebruiken ... dat ik meldingen krijg wanneer mensen klaar zijn met hun flow en ik weer iets moet sturen, en dat zij meldingen krijgen".
-- Additive and safe to run more than once; run after LC186. Tests: python3 tests/lc187_sql.test.py
--
--   1. lc187_runs           one row per lesson that somebody opened (/learn/<kind>[/<code>]): how far they came, the result, their chess name. No answers, no mail.
--   2. The link             smm_learn_link(ws, lead, kind): the lesson with that person's own code (the code of the personal app link, LC126), and the message to send.
--      The script           their answer to "what holds you back?" picks the lesson (_lc187_kind); "I don't know" keeps the link to the free review.
--   3. In the app           lc187_attach: the result of the lesson becomes the first line of their chat in the app.
--   4. The messages after   lc187_follow_tick: on day 1, 3, 7 and 14 after their review, inside the app (automatic, marked as such), and as a draft for a person
--                           from Instagram, Messenger or TikTok. Never for a member, never after a no, never in the middle of a conversation.
--   5. Kyenzo's phone       lc187_notes + _lc187_msgs: a lesson finished, the end of the road, the drafts of today (functions/push reads this list).
--   6. His own mistakes     from the day he passed 2100 they stay hidden; the ones on the road to 2100 stay.
--   7. Private messages     only between friends; Kyenzo and a partner can always be answered.
--   8. One number           the result of his best friend in the texts: 630 Elo in 2 months.
--   9. The first message    asks for their Elo (70 % answered) instead of "How is your chess going?" (11 %), with a second one next to it as a test.
--  10. Sent is sent         a message he sent in Instagram himself closes its draft at the next sync.

create table if not exists public.lc187_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('think', 'openings', 'plans', 'endgames', 'review', 'time')),
  device text not null,
  token text not null default '',
  lead_id uuid,
  source text not null default '',
  opened_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  step int not null default 0, steps int not null default 0,
  finished_at timestamptz, result jsonb not null default '{}'::jsonb,
  named_at timestamptz, told_at timestamptz, draft_at timestamptz, nudge_at timestamptz);
create index if not exists lc187_runs_dev on public.lc187_runs (device, kind, opened_at desc);
create index if not exists lc187_runs_token on public.lc187_runs (token) where token <> '';
create index if not exists lc187_runs_at on public.lc187_runs (opened_at desc);
alter table public.lc187_runs enable row level security;
revoke all on public.lc187_runs from public, anon, authenticated;

-- what rang on his phone: only which one and when. The names are looked up when the message goes out
create table if not exists public.lc187_notes (
  id bigserial primary key, k text not null check (k in ('lesson', 'road', 'drafts')), ref text not null, token text not null default '', lead_id uuid, n int not null default 0, body text not null default '',
  at timestamptz not null default now(), unique (k, ref));
alter table public.lc187_notes enable row level security;
revoke all on public.lc187_notes from public, anon, authenticated;

create table if not exists public.lc187_follow (
  token text not null, n int not null check (n between 1 and 4), at timestamptz not null default now(), app boolean not null default false, draft boolean not null default false,
  primary key (token, n));
alter table public.lc187_follow enable row level security;
revoke all on public.lc187_follow from public, anon, authenticated;

-- ================= 1. a lesson: opened, how far, the result, their name (anon) =================
create or replace function public._lc187_dev(p_device text) returns text language sql immutable set search_path = public as $$
  select left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64) $$;
create or replace function public._lc187_title(p_kind text) returns text language sql immutable set search_path = public as $$
  select case p_kind when 'think' then 'Think before you move' when 'openings' then 'One picture, three openings' when 'plans' then 'What to do when nothing happens'
    when 'endgames' then 'Endgames without counting' when 'review' then 'Review a lost game in 3 questions'
    when 'time' then 'A whole training in 5 minutes' else '' end $$;

create or replace function public.lc187_open(p_kind text, p_token text, p_device text, p_src text) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); i public.lc126_invites; r public.lc187_runs; n int; src text := left(regexp_replace(lower(coalesce(p_src, '')), '[^a-z0-9_-]', '', 'g'), 24);
begin
  if public._lc187_title(p_kind) = '' then return jsonb_build_object('ok', false, 'error', 'bad_kind'); end if;
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' then
    select * into i from public.lc126_invites where token = p_token and (kind is distinct from 'general' or opened_device = dv);
  end if;
  if i.token is not null then update public.lc126_invites set opened_at = coalesce(opened_at, now()), opens = least(opens + 1, 100000) where token = i.token; end if;
  if not exists (select 1 from public.lc94_excluded where aid = dv) then
    select * into r from public.lc187_runs where device = dv and kind = p_kind and opened_at > now() - interval '14 days' order by opened_at desc limit 1;
    if r.id is null then
      select count(*) into n from public.lc187_runs where opened_at > now() - interval '1 hour' and device = dv;
      if n < 20 and (select count(*) from public.lc187_runs where opened_at > now() - interval '1 hour') < 3000 then
        insert into public.lc187_runs (kind, device, token, lead_id, source) values (p_kind, dv, coalesce(i.token, ''), i.lead_id, src) returning * into r;
      end if;
    elsif i.token is not null and r.token = '' then
      update public.lc187_runs set token = i.token, lead_id = i.lead_id where id = r.id;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'run', r.id, 'token', i.token, 'name', case when i.kind is distinct from 'general' then split_part(coalesce(i.name, ''), ' ', 1) else '' end,
    'u', coalesce(i.username, ''), 'site', coalesce(i.site, ''), 'platform', case when i.platform = 'facebook' then 'messenger' else coalesce(i.platform, '') end);
end $$;

create or replace function public.lc187_step(p_run uuid, p_device text, p_step int, p_of int) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update public.lc187_runs set step = greatest(step, least(greatest(coalesce(p_step, 0), 0), 60)), steps = least(greatest(coalesce(p_of, 0), 0), 60), last_at = now()
    where id = p_run and device = public._lc187_dev(p_device);
  return jsonb_build_object('ok', found);
end $$;

-- what the page sends is only shown back: two short texts and the time it took
create or replace function public.lc187_done(p_run uuid, p_device text, p_kind text, p_token text, p_result jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); r public.lc187_runs; j jsonb := coalesce(p_result, '{}'::jsonb); res jsonb; nm text;
begin
  res := jsonb_build_object('before', left(regexp_replace(coalesce(j ->> 'before', ''), '[<>]', '', 'g'), 60), 'after', left(regexp_replace(coalesce(j ->> 'after', ''), '[<>]', '', 'g'), 60),
    'secs', case when coalesce(j ->> 'secs', '') ~ '^\d{1,6}$' then (j ->> 'secs')::int else 0 end);
  select * into r from public.lc187_runs where id = p_run and device = dv for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', true, 'again', true); end if;
  update public.lc187_runs set finished_at = now(), last_at = now(), result = res, step = greatest(step, steps - 1) where id = r.id;
  if r.lead_id is not null then
    begin
      update public.smm_leads set tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['lesson_done']) x)), updated_at = now() where id = r.lead_id;
      perform public._smm_log((select workspace_id from public.smm_leads where id = r.lead_id), 'invite', r.lead_id, 'Finished the free lesson “' || public._lc187_title(r.kind) || '”: ' || (res ->> 'after'), res);
    exception when others then raise notice 'lc187 log: %', sqlerrm; end;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc187_name(p_run uuid, p_device text, p_kind text, p_token text, p_u text, p_site text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc187_runs; u text := btrim(coalesce(p_u, '')); s text := case when p_site = 'lichess' then 'lichess' else 'chesscom' end;
begin
  if u !~ '^[A-Za-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'error', 'bad_username'); end if;
  update public.lc187_runs set named_at = coalesce(named_at, now()), last_at = now() where id = p_run and device = public._lc187_dev(p_device) returning * into r;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if r.token <> '' then update public.lc126_invites set username = u, site = s where token = r.token and claimed_uid is null and coalesce(username, '') = ''; end if;
  if r.lead_id is not null then update public.smm_leads set chess_name = u, chess_site = s where id = r.lead_id and coalesce(chess_name, '') = ''; end if;
  return jsonb_build_object('ok', true);
end $$;

-- ================= 3. the app takes the lesson along =================
create or replace function public.lc187_attach(p_device text, p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); i public.lc126_invites; r record; n int := 0; b text;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token and coalesce(opened_device, dv) = dv;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  for r in select * from public.lc187_runs where device = dv and opened_at > now() - interval '30 days' and (token = '' or token = i.token) order by opened_at for update loop
    update public.lc187_runs set token = i.token, lead_id = coalesce(lead_id, i.lead_id) where id = r.id;
    if r.finished_at is not null and not exists (select 1 from public.lc129_guest g where g.token = i.token and g.cta ->> 'lesson' = r.kind) and i.claimed_uid is null then
      b := 'You finished my lesson “' || public._lc187_title(r.kind) || '”' || case when coalesce(r.result ->> 'after', '') <> '' then ': ' || (r.result ->> 'after') else '' end || '. Now the same with your own games.';
      insert into public.lc129_guest (token, from_owner, kind, status, body, cta) values (i.token, true, 'trigger', 'sent', b, jsonb_build_object('lesson', r.kind));
      n := n + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'lines', n);
end $$;

-- ================= 2. the links and the words (Social Media Manager) =================
create or replace function public._lc187_url(p_kind text, p_token text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/learn/' || p_kind || case when coalesce(p_token, '') <> '' then '/' || p_token else '' end $$;
create or replace function public._lc187_msgs_cfg(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'think', 'Most games are lost on a move you didn''t look at. I made a short lesson about how I think on every move, with three positions at the end. 5 minutes, free: {link}',
    'openings', 'I never learned openings by heart. I learned one picture, and I use it with both colours. Here I show it to you and you build it yourself. 5 minutes, free: {link}',
    'plans', 'When nothing happens on the board I ask myself two questions. Here I show you which ones, and then you find three plans yourself. 5 minutes, free: {link}',
    'endgames', 'I don''t count in endgames, I use three pictures. Here you learn them, and then you win three endgames from my own games. 6 minutes, free: {link}',
    'review', 'Here I show you how I review a lost game with three questions, on games I lost myself. After that you can do it with your own. 5 minutes, free: {link}',
    'time', 'Then you need short sessions that hit the right thing. I made one for you: one mistake, one opening and one endgame. It takes 5 minutes, free: {link}')
  || coalesce((select jsonb_object_agg(key, value) from public.smm_workspaces w, jsonb_each_text(coalesce(w.settings -> 'learn_msgs', '{}'::jsonb))
      where w.id = p_ws and btrim(value) <> '' and key in ('think', 'openings', 'plans', 'endgames', 'review', 'time')), '{}'::jsonb) $$;
create or replace function public.smm_learn_msgs_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text; o jsonb := '{}'::jsonb; v text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  foreach k in array array['think', 'openings', 'plans', 'endgames', 'review', 'time'] loop
    v := btrim(coalesce(p ->> k, ''));
    if v <> '' and position('{link}' in v) = 0 then return jsonb_build_object('ok', false, 'error', 'no_link', 'kind', k); end if;
    if char_length(v) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long', 'kind', k); end if;
    if v <> '' then o := o || jsonb_build_object(k, v); end if;
  end loop;
  update public.smm_workspaces set settings = coalesce(settings, '{}'::jsonb) || jsonb_build_object('learn_msgs', o) where id = p_ws;
  return jsonb_build_object('ok', true, 'msgs', public._lc187_msgs_cfg(p_ws));
end $$;

-- the personal code of a lead: the one of the personal app link, so everything they do comes together (owner workspace only)
create or replace function public._lc187_token(p_ws uuid, p_lead uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if (select kind from public.smm_workspaces where id = p_ws) is distinct from 'owner' then return ''; end if;
  perform public._smm_invite_auto(p_ws, p_lead);
  select token into t from public.lc126_invites where lead_id = p_lead order by (claimed_uid is null) desc, created_at desc limit 1;
  return coalesce(t, '');
end $$;
create or replace function public.smm_learn_link(p_ws uuid, p_lead uuid, p_kind text) returns jsonb language plpgsql security definer set search_path = public as $$
declare u text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if public._lc187_title(p_kind) = '' then return jsonb_build_object('ok', false, 'error', 'bad_kind'); end if;
  if not exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'no_lead'); end if;
  u := public._lc187_url(p_kind, public._lc187_token(p_ws, p_lead));
  return jsonb_build_object('ok', true, 'url', u, 'kind', p_kind, 'message', replace(public._lc187_msgs_cfg(p_ws) ->> p_kind, '{link}', u));
end $$;

-- which lesson fits what somebody said (EN / NL): the struggle that comes first in their words; '' = nothing we know, or "I don't know"
create or replace function public._lc187_kind(p_text text) returns text language plpgsql immutable set search_path = public as $$
declare t text := lower(coalesce(p_text, '')); best int := 0; k text := ''; p int; r record;
begin
  for r in select * from (values
      ('openings', '(\mopenings?\M|openingen|repertoire|\mtheory\M|theorie|out of book|first (few )?moves|eerste zetten)'),
      ('endgames', '(\mend ?games?\M|eindspel|\mendings?\M|convert(ing)?\M|winning positions?|gewonnen stelling|finish(ing)? (the |my )?games?)'),
      ('plans', '(no plan|without a plan|geen plan|\mplans?\M|\mplanning\M|strateg|middle ?game|middenspel|positional|what to do|weet niet wat (ik )?(moet|te))'),
      ('think', '(blunder|\mhang(ing|s)?\M|losing (my )?pieces|lose (my )?(pieces|queen)|give away|giving away|stukken? weg|careless|(stupid|silly|dumb|dumme) mistakes?|domme fout|tactic|tactiek|calculat|rekenen|\mthink(ing)?\M|denken|focus|concentrat|time trouble|time pressure|out of time|\mflag|low on time|tijdnood|too (fast|quick)|te snel|rush|impuls|visuali|\mvision\M|miss(ing|ed)? (threats|moves|stuff|things))'),
      ('review', '(why (do )?i (keep )?los|why i.?m losing|keep losing|(same|repeat).{0,12}mistakes?|dezelfde fout|waarom ik verlies|analy[sz]|review)'),
      ('time', '((no|not (much|enough|a lot of)|limited|little|lack of|less|more) (free )?time\M(?! (trouble|pressure))|^\W*time\M(?! (trouble|pressure|control))|\mtime and\M|\mbusy\M|\mwork(ing)?\M|\mjob\M|universit|\mschool\M|\mexams?\M|\mstud(y|ies|ying)\M|\mlazy\M|motivat|disciplin|inconsisten|consisten|don.?t play (that |so |very )?(much|often)|geen tijd|weinig tijd|te druk|\mwerk\M|\mlui\M)')) v(kind, rx) loop
    p := coalesce(length(substring(t from '^(.*?)' || r.rx)), -1);
    p := case when t ~ r.rx then position(substring(t from r.rx) in t) else 0 end;
    if p > 0 and (best = 0 or p < best) then best := p; k := r.kind; end if;
  end loop;
  return k;
end $$;

-- the script (LC138 / LC185 / LC186) gets one switch and the five lessons. Every text stays as it was; a choice he saved himself wins
create or replace function public._lc138_script(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'ask_on', false, 'lesson_on', true,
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
  foreach k in array array['tried', 'puzzles', 'videos', 'openings', 'play', 'courses', 'coach', 'engine', 'nothing', 'other', 'ask', 'named', 'noname', 'quiet', 'lesson_after', 'lesson_nudge'] loop
    if p ? k then
      if char_length(coalesce(p ->> k, '')) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long', 'field', k); end if;
      if btrim(coalesce(p ->> k, '')) = '' then c := c || jsonb_build_object(k, null);      /* empty = the default again */
      elsif (k in ('named', 'noname', 'quiet', 'lesson_after') and position('{app_link}' in p ->> k) = 0) or (k = 'lesson_nudge' and position('{link}' in p ->> k) = 0) then return jsonb_build_object('ok', false, 'error', 'needs_link', 'field', k);
      else c := c || jsonb_build_object(k, btrim(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'))); end if;
    end if;
  end loop;
  update public.smm_workspaces set settings = jsonb_set(settings, '{dm_script}', jsonb_strip_nulls(coalesce(settings -> 'dm_script', '{}'::jsonb) || c)) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'DM script saved (+200 Elo, what they tried, your answers, their chess name)', c);
  return jsonb_build_object('ok', true, 'script', public._lc138_script(p_ws));
end $$;

-- everything they said in this conversation, before the question what they already tried
create or replace function public._lc187_struggle(p_lead uuid) returns text language sql stable security definer set search_path = public as $$
  select public._lc187_kind(string_agg(left(coalesce(m.body, ''), 600), ' . ' order by m.at, m.id)) from public.smm_messages m where m.lead_id = p_lead and m.dir = 'in' and m.at >= public._lc185_since(p_lead) $$;

create or replace function public._lc185_draft(p_ws uuid, p_lead uuid, p_kind text) returns text language plpgsql security definer set search_path = public as $$
declare n jsonb := public._lc185_next(p_lead); sc jsonb := public._lc138_script(p_ws); st jsonb; a text := coalesce(n ->> 'ans', ''); k jsonb; m text; txt text; why text; t timestamptz; l text := '';
  scr boolean := coalesce((sc ->> 'on')::boolean, true); ask boolean := coalesce((sc ->> 'ask_on')::boolean, false); les boolean := coalesce((sc ->> 'lesson_on')::boolean, true); s text := n ->> 'step';
begin
  if s not in ('tried', 'answer', 'name') then return s; end if;
  -- a real no. "No idea" is an answer to "what holds you back?", and a plain "no" is one to "what have you already tried?"
  if a ~* '\m(not interested|no thanks|no thank you|leave me|geen interesse|nee bedankt)\M'
    or (s = 'tried' and public._smm_reply_class(a) = 'no' and a !~* '^\s*(no|nee|geen)[ ,]+(idea|clue|idee)') then return 'none'; end if;
  st := public._smm_style(p_ws); select coalesce(last_in_at, now()) into t from public.smm_leads where id = p_lead;
  if s = 'tried' and scr then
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

-- ================= 5. a message on Kyenzo's phone =================
create or replace function public._lc187_note(p_k text, p_ref text, p_token text, p_lead uuid, p_n int, p_body text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.lc187_notes (k, ref, token, lead_id, n, body) values (p_k, p_ref, coalesce(p_token, ''), p_lead, coalesce(p_n, 0), left(coalesce(p_body, ''), 200)) on conflict (k, ref) do nothing;
  return found;
end $$;
create or replace function public._lc187_who(p_token text, p_lead uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif((select coalesce(nullif(split_part(l.display_name, ' ', 1), ''), nullif(l.handle, '')) from public.smm_leads l where l.id = p_lead), ''),
    nullif((select coalesce(nullif(i.name, ''), nullif(i.username, '')) from public.lc126_invites i where i.token = p_token), ''), 'Somebody') $$;
-- his working hours (Brussels): nothing that can wait rings at night
create or replace function public._lc187_awake() returns boolean language sql stable set search_path = public as $$
  select extract(hour from now() at time zone 'Europe/Brussels') between 8 and 22 $$;

-- the list the push function reads: the same people as _lc166_msgs, plus the notes, and one line when several people wrote at once
create or replace function public._lc187_msgs(p_limit int)
returns table(id bigint, endpoint text, p256dh text, auth text, tz text, owner boolean, at timestamptz, body text, who text, member boolean, title text, url text)
language sql stable security definer set search_path = public as $$
  select s.id, s.endpoint, s.p256dh, s.auth, s.tz, s.owner, m.at, m.body, m.who, m.member, m.title, m.url
  from public.lc166_subs s cross join lateral (
    select x.* from (
      select g.created_at as at, g.body, ''::text as who, false as member, ''::text as title, ''::text as url from public.lc129_guest g
        where not s.owner and s.uid is null and g.token = s.token and g.from_owner and g.status = 'sent' and g.kind <> 'import' and g.created_at > s.last_msg_at
          and not exists (select 1 from public.lc129_guest y where y.token = s.token and not y.from_owner and y.created_at > now() - interval '3 minutes')
      union all
      select c.created_at, c.body, '', true, '', '' from public.lc72_msgs c join public.lc72_threads t on t.user_id = c.user_id and t.member_unread > 0
        where not s.owner and s.uid is not null and c.user_id = s.uid and c.from_owner and c.kind <> 'import' and c.created_at > s.last_msg_at
          and not exists (select 1 from public.lc72_msgs y where y.user_id = s.uid and not y.from_owner and y.created_at > now() - interval '3 minutes')
      union all
      select * from (
        select max(o.at), case when count(distinct o.who) > 1 then string_agg(distinct o.who, ', ') else (array_agg(o.body order by o.at desc))[1] end, (array_agg(o.who order by o.at desc))[1],
          bool_and(o.member), case when count(distinct o.who) > 1 then count(distinct o.who) || ' people wrote to you' else '' end, '' from (
          select g.created_at as at, g.body, coalesce(nullif(i.name, ''), nullif(i.username, ''), 'A player') as who, false as member from public.lc129_guest g left join public.lc126_invites i on i.token = g.token
            where g.from_owner is false and g.kind = 'chat' and g.status = 'sent' and g.created_at > s.last_msg_at
          union all
          select c.created_at, c.body, coalesce(nullif(t.name, ''), 'A member'), true from public.lc72_msgs c left join public.lc72_threads t on t.user_id = c.user_id
            where c.from_owner is false and c.kind = 'chat' and c.created_at > s.last_msg_at) o having count(*) > 0) z where s.owner
      union all
      select n.at, case n.k when 'drafts' then 'Written for you today. Read them, change what you want, and send.' when 'road' then 'Nothing bought yet. A message from you helps the most now.' else n.body end, '', false,
          case n.k when 'drafts' then n.n || case when n.n = 1 then ' message is' else ' messages are' end || ' ready to send' when 'road' then public._lc187_who(n.token, n.lead_id) || ' saw the schedule and the first month'
            else public._lc187_who(n.token, n.lead_id) || ' finished your lesson' end, case n.k when 'road' then '/app.html?src=push#dm-funnel' else '/app.html?src=push#smm' end
        from public.lc187_notes n where s.owner and n.at > s.last_msg_at and n.at > now() - interval '12 hours'
    ) x(at, body, who, member, title, url) where x.at < now() - interval '20 seconds' order by x.at desc limit 1) m
  where s.messages order by m.at limit greatest(1, least(coalesce(p_limit, 50), 200)) $$;

-- every 5 minutes: who finished, whose turn it is, and the message that fits (a draft: he sends it)
create or replace function public.lc187_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; v public.lc126_invites; ws uuid; sc jsonb; st jsonb; a int := 0; b int := 0; c int := 0; txt text; hr int := extract(hour from now() at time zone 'Europe/Brussels'); n int; dt text := to_char(now() at time zone 'Europe/Brussels', 'YYYY-MM-DD');
begin
  select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
  sc := public._lc138_script(ws);
  /* finished, and no name after 10 minutes: his next message is ready */
  for r in select x.* from public.lc187_runs x where x.finished_at is not null and x.told_at is null and x.finished_at < now() - interval '10 minutes' and x.finished_at > now() - interval '3 days' order by x.finished_at limit 40 loop
    if not public._lc187_awake() then exit; end if;
    update public.lc187_runs set told_at = now() where id = r.id;
    if r.lead_id is null then continue; end if;                                     /* nobody he can write to: only a number */
    if r.named_at is null and r.draft_at is null and exists (select 1 from public.smm_leads l where l.id = r.lead_id and l.workspace_id = ws and l.outcome is null)
      and not exists (select 1 from public.smm_messages m where m.lead_id = r.lead_id and m.at > r.finished_at) then
      st := public._smm_style(ws);
      txt := public._smm_styled(st, replace(sc ->> 'lesson_after', '{result}', coalesce(nullif(r.result ->> 'after', ''), 'all of it')));
      perform public._smm_draft(ws, r.lead_id, 'reply', txt, 'They finished the free lesson “' || public._lc187_title(r.kind) || '”', null, null);
      update public.lc187_runs set draft_at = now() where id = r.id; a := a + 1;
    end if;
    perform public._lc187_note('lesson', r.id::text, r.token, r.lead_id, 0, public._lc187_title(r.kind) || coalesce(': ' || nullif(r.result ->> 'after', ''), '') || case when r.named_at is not null then '. The app is looking at a lost game now.' else '. Your next message is ready.' end);
  end loop;
  /* started, not finished after a day: one line, once */
  for r in select x.* from public.lc187_runs x where x.finished_at is null and x.nudge_at is null and x.lead_id is not null and x.step >= 1 and x.last_at < now() - interval '22 hours' and x.last_at > now() - interval '5 days' order by x.last_at limit 40 loop
    update public.lc187_runs set nudge_at = now() where id = r.id;
    if exists (select 1 from public.smm_leads l where l.id = r.lead_id and l.workspace_id = ws and l.outcome is null) and not exists (select 1 from public.smm_messages m where m.lead_id = r.lead_id and m.at > r.opened_at)
      and not exists (select 1 from public.lc187_runs y where y.device = r.device and y.finished_at is not null) then
      perform public._smm_draft(ws, r.lead_id, 'reply', public._smm_styled(public._smm_style(ws), replace(sc ->> 'lesson_nudge', '{link}', public._lc187_url(r.kind, r.token))), 'They stopped halfway in the free lesson', null, null); b := b + 1;
    end if;
  end loop;
  /* the end of the road: schedule seen, half an hour ago, nothing bought, and nobody wrote since */
  for v in select i.* from public.lc126_invites i where greatest(i.plan_open_at, i.offer_seen_at) between now() - interval '12 hours' and now() - interval '30 minutes'
      and not exists (select 1 from public.lc187_notes z where z.k = 'road' and z.ref = i.token) order by i.plan_open_at limit 40 loop
    if not public._lc187_awake() then exit; end if;
    if public._lc187_bought(v) or exists (select 1 from public.lc94_excluded e where e.aid = v.opened_device) then
      insert into public.lc187_notes (k, ref, at) values ('road', v.token, now() - interval '1 day') on conflict do nothing; continue; end if;
    if public._lc187_note('road', v.token, v.token, v.lead_id, 0, '') then c := c + 1; end if;
  end loop;
  /* once a day, at five: the messages that wait for him */
  if hr = 17 and not exists (select 1 from public.lc187_notes where k = 'drafts' and ref = dt) then
    select count(*) into n from public.smm_drafts d where d.workspace_id = ws and d.status = 'pending' and d.created_at > now() - interval '24 hours' and d.kind <> 'bulk';
    if n > 0 then perform public._lc187_note('drafts', dt, '', null, n, ''); end if;
  end if;
  return jsonb_build_object('lessons', a, 'nudges', b, 'road', c);
end $$;

-- did this person buy? Signed in: the account. Without an account: a sale from the same device
create or replace function public._lc187_bought(i public.lc126_invites) returns boolean language plpgsql stable security definer set search_path = public as $$
declare e text := lower(coalesce(i.claimed_email, ''));
begin
  if e <> '' and (public._lc100_paying(e) or exists (select 1 from public._lc137_sales() s where lower(s.email) = e)) then return true; end if;
  if coalesce(i.opened_device, '') <> '' and exists (select 1 from public.lc94_funnel f where f.aid = i.opened_device and f.step = 'paid') then return true; end if;
  if i.lead_id is not null and exists (select 1 from public.smm_leads l where l.id = i.lead_id and l.outcome = 'won') then return true; end if;
  return false;
end $$;

-- ================= 4. day 1, 3, 7 and 14 =================
create or replace function public._lc187_follow_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'app_on', true, 'draft_on', true, 'd1', 1, 'd2', 3, 'd3', 7, 'd4', 14,
    'a1', 'Hey {name}, this is the position from your own game. Do you see the better move today, without looking it up?', 'l1', 'Find the better move',
    'a2', 'My best friend learned it from me like this: look at the lost games, fix one step at a time. In two months he gained more than 630 Elo on Chess.com. Your schedule works the same way, with your own games.', 'l2', 'Open my schedule',
    'a3', 'Five minutes for your weakest point: a short lesson with three positions at the end. Free.', 'l3', 'Start the lesson',
    'a4', 'This is the last message that comes by itself, I don''t want to fill your inbox. Your reviews and your schedule stay free. Is something holding you back, or is something missing? Just tell me here, I read everything myself.', 'l4', 'Open my schedule',
    'm1', 'Hey {name}! I looked at your game again. There was one moment where everything changed. Do you see the better move today? {app_link}',
    'm2', 'My best friend learned it from me like this: look at the lost games, fix one step at a time. In two months he gained more than 630 Elo on Chess.com. How is your schedule going? {app_link}',
    'm3', 'I have a short lesson for exactly what goes wrong in your games. 5 minutes, free: {learn_link}',
    'm4', 'I won''t keep bothering you, this is my last message about it. Your reviews and your schedule stay free. Is there something that holds you back? I''m curious, and I read everything myself.')
  || coalesce((select settings -> 'lc187' from public.lc129_cfg order by id limit 1), '{}'::jsonb) $$;
-- the lesson for what costs them the most (LC138 keeps it in words), another one when they did that one
create or replace function public._lc187_next_lesson(i public.lc126_invites) returns text language plpgsql stable security definer set search_path = public as $$
declare w text := lower(coalesce(i.weak, '')); k text; c text[];
begin
  c := case when w ~ 'plan' then array['plans', 'review', 'think', 'endgames', 'openings'] when w ~ '(first 15|opening)' then array['openings', 'think', 'plans', 'review', 'endgames']
    when w ~ 'endgame' then array['endgames', 'think', 'plans', 'review', 'openings'] else array['think', 'review', 'plans', 'endgames', 'openings'] end;          -- the words of LC145's leaks, kept by the review
  foreach k in array c loop
    if not exists (select 1 from public.lc187_runs r where r.kind = k and r.finished_at is not null and (r.token = i.token or (coalesce(i.opened_device, '') <> '' and r.device = i.opened_device))) then return k; end if;
  end loop;
  return 'think';
end $$;

create or replace function public.lc187_follow_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc187_follow_cfg(); i public.lc126_invites; ws uuid; base timestamptz; nx int; d int; nm text; body text; cta jsonb; k text; app int := 0; dr int := 0; did boolean; ld record; lk text;
begin
  if not coalesce((c ->> 'on')::boolean, true) then return jsonb_build_object('off', true); end if;
  select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
  for i in select v.* from public.lc126_invites v where v.card_at is not null and v.card_at > now() - interval '30 days' and v.card_at < now() - interval '20 hours'
      and (select count(*) from public.lc187_follow f where f.token = v.token) < 4 order by v.card_at limit 400 loop
    base := greatest(i.card_at, i.plan_open_at, i.offer_seen_at);
    select coalesce(max(n), 0) + 1 into nx from public.lc187_follow where token = i.token; if nx > 4 then continue; end if;
    d := greatest(1, coalesce((c ->> ('d' || nx))::int, 1));
    if now() < base + make_interval(days => d) then continue; end if;
    /* somebody who comes in late does not get four messages in a row */
    if exists (select 1 from public.lc187_follow f where f.token = i.token and f.at > now() - interval '40 hours') then continue; end if;
    if public._lc187_bought(i) or exists (select 1 from public.lc94_excluded e where e.aid = i.opened_device) then insert into public.lc187_follow (token, n) select i.token, x from generate_series(nx, 4) x on conflict do nothing; continue; end if;
    /* a no is a no */
    if exists (select 1 from public.lc129_guest g where g.token = i.token and not g.from_owner and g.kind = 'chat' and g.body ~* public._lc135_no_rx()) or i.downsell_at is not null and nx < 4 then
      insert into public.lc187_follow (token, n) select i.token, x from generate_series(nx, 4) x on conflict do nothing; continue; end if;
    /* never in the middle of a conversation */
    if exists (select 1 from public.lc129_guest g where g.token = i.token and g.status = 'sent' and g.kind in ('chat', 'owner') and g.created_at > now() - interval '12 hours')
      or (i.claimed_uid is not null and exists (select 1 from public.lc72_msgs m where m.user_id = i.claimed_uid and m.kind = 'chat' and m.created_at > now() - interval '12 hours')) then continue; end if;
    insert into public.lc187_follow (token, n) values (i.token, nx) on conflict do nothing; if not found then continue; end if;
    nm := coalesce(nullif(split_part(coalesce(i.name, ''), ' ', 1), ''), 'there'); k := public._lc187_next_lesson(i);
    if coalesce((c ->> 'app_on')::boolean, true) then
      body := btrim(replace(c ->> ('a' || nx), '{name}', nm)); did := false;
      if body <> '' then
        cta := case nx when 1 then case when i.card is not null then jsonb_build_object('label', c ->> 'l1', 'href', '#fix-moment', 'card', i.card) end
          when 3 then jsonb_build_object('label', c ->> 'l3', 'href', public._lc187_url(k, i.token)) else jsonb_build_object('label', c ->> ('l' || nx), 'href', '#system') end;
        if nx = 1 and cta is null then cta := jsonb_build_object('label', c ->> 'l2', 'href', '#system'); body := btrim(replace(c ->> 'a2', '{name}', nm)); end if;
        perform public._lc129_deliver(i.token, 'schedule', body, cta, 'sent'); did := true; app := app + 1;
      end if;
      update public.lc187_follow set app = did where token = i.token and n = nx;
    end if;
    /* the same day, his own words, ready to send: only somebody he can really write to, who did not write or get a message in the last two days */
    if coalesce((c ->> 'draft_on')::boolean, true) and i.lead_id is not null then
      select l.id, l.platform, l.source, l.outcome, l.last_in_at, l.last_out_at, l.tags into ld from public.smm_leads l where l.id = i.lead_id and l.workspace_id = ws;
      if ld.id is not null and ld.source is distinct from 'app_link' and ld.outcome is null and not ('opt_out' = any(coalesce(ld.tags, '{}')))
        and coalesce(greatest(ld.last_in_at, ld.last_out_at), '-infinity') < now() - interval '40 hours'
        and not exists (select 1 from public.smm_drafts x where x.lead_id = i.lead_id and x.status = 'pending' and x.created_at > now() - interval '3 days') then
        body := btrim(replace(replace(c ->> ('m' || nx), '{name}', nm), '{learn_link}', public._lc187_url(k, i.token)));
        if body <> '' then
          lk := public._smm_styled(public._smm_style(ws), body);
          perform public._smm_draft(ws, i.lead_id, 'follow_up', lk, 'Day ' || d || ' after their review', null, null); dr := dr + 1;
          update public.lc187_follow set draft = true where token = i.token and n = nx;
        end if;
      end if;
    end if;
  end loop;
  return jsonb_build_object('app', app, 'drafts', dr);
end $$;

-- ================= numbers and texts for the owner =================
create or replace function public.lc187_stats(p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(365, coalesce(p_days, 30))); k jsonb; f jsonb;
begin
  perform public._lc_require_admin();
  with r as (select x.*, i.card_at, i.plan_open_at, case when i.token is null then false else public._lc187_bought(i) end as paid from public.lc187_runs x left join public.lc126_invites i on i.token = nullif(x.token, '')
    where x.opened_at > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = x.device))
  select jsonb_object_agg(kind, j) into k from (select kind, jsonb_build_object('opened', count(*), 'started', count(*) filter (where step >= 1 or finished_at is not null), 'finished', count(*) filter (where finished_at is not null),
    'named', count(*) filter (where named_at is not null), 'review', count(*) filter (where card_at >= opened_at), 'plan', count(*) filter (where plan_open_at >= opened_at), 'paid', count(*) filter (where paid),
    'mins', round((percentile_cont(0.5) within group (order by (result ->> 'secs')::numeric) filter (where finished_at is not null and coalesce(result ->> 'secs', '') ~ '^\d+$'))::numeric / 60, 1)) as j from r group by kind) z;
  select jsonb_agg(jsonb_build_object('n', n, 'sent', c, 'app', a, 'drafts', dr, 'back', b) order by n) into f from (select w.n, count(*) as c, count(*) filter (where w.app) as a, count(*) filter (where w.draft) as dr,
      count(*) filter (where exists (select 1 from public.lc129_guest g where g.token = w.token and not g.from_owner and g.created_at between w.at and w.at + interval '3 days')) as b
    from public.lc187_follow w where w.at > now() - make_interval(days => d) and (w.app or w.draft) group by w.n) q;
  return jsonb_build_object('ok', true, 'days', d, 'ws', (select w.id from public.smm_workspaces w where w.kind = 'owner' order by w.created_at limit 1),
    'msgs', coalesce((select w.settings -> 'learn_msgs' from public.smm_workspaces w where w.kind = 'owner' order by w.created_at limit 1), '{}'::jsonb), 'kinds', coalesce(k, '{}'::jsonb), 'follow', coalesce(f, '[]'::jsonb), 'cfg', public._lc187_follow_cfg(), 'site', public._lc_site(),
    'push', (select count(*) from public.lc166_subs where owner and messages), 'push_players', (select count(*) from public.lc166_subs where not owner and messages),
    'last', coalesce((select jsonb_agg(jsonb_build_object('who', public._lc187_who(x.token, x.lead_id), 'lead', x.lead_id, 'kind', x.kind, 'at', x.opened_at, 'step', x.step, 'steps', x.steps, 'done', x.finished_at is not null, 'after', x.result ->> 'after', 'named', x.named_at is not null) order by x.opened_at desc)
      from (select * from public.lc187_runs y where not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by y.opened_at desc limit 25) x), '[]'::jsonb));
end $$;
create or replace function public.lc187_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; k text; v text; def jsonb;
begin
  perform public._lc_require_admin(); def := public._lc187_follow_cfg();
  foreach k in array array['on', 'app_on', 'draft_on'] loop if p ? k then o := o || jsonb_build_object(k, coalesce((p ->> k)::boolean, true)); end if; end loop;
  foreach k in array array['a1', 'a2', 'a3', 'a4', 'l1', 'l2', 'l3', 'l4', 'm1', 'm2', 'm3', 'm4'] loop
    if p ? k then v := btrim(coalesce(p ->> k, ''));
      if char_length(v) > 700 then return jsonb_build_object('ok', false, 'error', 'too_long', 'field', k); end if;
      if v ~* '\m(lifetime|forever|for life)\M' then return jsonb_build_object('ok', false, 'error', 'no_lifetime', 'field', k); end if;
      if v <> '' then o := o || jsonb_build_object(k, v); end if; end if;
  end loop;
  update public.lc129_cfg set settings = coalesce(settings, '{}'::jsonb) || jsonb_build_object('lc187', o);
  return jsonb_build_object('ok', true, 'cfg', public._lc187_follow_cfg());
end $$;

-- ================= 6. his own mistakes from the day he passed 2100 =================
create or replace function public._lc187_hide_recent() returns trigger language plpgsql set search_path = public as $$
begin
  if new.kind in ('blunder', 'mistake', 'missed') and new.end_time >= to_timestamp(1789834487) then new.hidden := true; end if;   /* 19 September 2026, his first rapid game above 2100 */
  return new;
end $$;
do $$ begin
  if to_regclass('public.master_puzzles') is not null then
    if not exists (select 1 from pg_trigger where tgname = 'lc187_hide_recent') then
      create trigger lc187_hide_recent before insert on public.master_puzzles for each row execute function public._lc187_hide_recent(); end if;
    update public.master_puzzles set hidden = true where not hidden and kind in ('blunder', 'mistake', 'missed') and end_time >= to_timestamp(1789834487);
  end if;
end $$;

-- ================= 7. a private message is for friends =================
-- Asked by Kyenzo on 26 December 2026. Friends write to each other at once, without the older "message request". Kyenzo and a partner can always be answered, and so can
-- somebody who wrote first
create or replace function public.lc65_c46_dm_send(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare lu timestamptz; peer uuid; me uuid := auth.uid();
begin
  if me is not null and not public._lc153_staff(me) then
    lu := public._lc153_locked_until(me);
    if lu is not null then return jsonb_build_object('ok', false, 'status', 200, 'reason', 'restricted', 'until', (extract(epoch from lu) * 1000)::bigint); end if;
    begin peer := (p_a ->> 'to')::uuid; exception when others then peer := null; end;
    if peer is not null and peer <> me and not public._lc153_staff(peer) then
      if coalesce(public._lc153_friend(me, peer), '') = 'friends' then
        insert into public.lc73_dm_ok (a, b, status, requested_by) values (least(me, peer), greatest(me, peer), 'ok', me) on conflict (a, b) do update set status = 'ok' where public.lc73_dm_ok.status = 'pending';
      elsif not exists (select 1 from public.lc65_dms d where d.from_id = peer and d.to_id = me) then
        return jsonb_build_object('ok', false, 'status', 200, 'reason', 'friends_first');
      end if;
    end if;
  end if;
  return public._lc153_o_c46_dm_send(p_a);
end $$;
comment on function public.lc65_c46_dm_send(jsonb) is 'lc153';
revoke all on function public.lc65_c46_dm_send(jsonb) from public, anon;
grant execute on function public.lc65_c46_dm_send(jsonb) to authenticated;

-- ================= 8. the result of his best friend, as Chess.com has it =================
-- 525 on 13 September 2024, 1175 on 10 November 2024 (rapid): more than 630 points in two months, not in six weeks. The words he saved himself stay, only the period changes
do $$ begin
  update public.lc129_cfg set settings = replace(settings::text, '630 Elo in 6 weeks', '630 Elo in 2 months')::jsonb where settings::text like '%630 Elo in 6 weeks%';
end $$;

-- ================= 9. the first message =================
-- Counted on 26 December 2026 in his own Instagram chats: "How is your chess (improvement) going?" 36 times sent, 4 answers. "What ELO are you currently sitting at?" 20 sent,
-- 14 answers. "Just enjoying the content or looking to improve?" 10 sent, 6 answers. So the openers ask the easy question, and the second one runs next to it as the test.
create or replace function public._smm_seed_openers(p_ws uuid) returns int language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); n int := 0; r record; fu jsonb := public._lc138_fu();
begin
  if (select kind from public.smm_workspaces where id = p_ws) is distinct from 'owner' then return 0; end if;
  for r in select * from (values ('follow', 'New follower', 'hey, thanks for the follow.', 10), ('like', 'Post like', 'hey, thanks for the like.', 20), ('comment', 'Any comment', 'hey, thanks for the comment.', 30),
      ('story', 'Story reply', 'hey, thanks for the reply.', 40), ('dm', 'First DM', 'hey, thanks for the message.', 50)) v(tr, nm, tx, so) loop
    if not exists (select 1 from public.smm_openers where workspace_id = p_ws and trigger = r.tr) then
      insert into public.smm_openers(workspace_id, trigger, name, keywords, a_text, b_text, b_on, followups, enabled, sort)
        values (p_ws, r.tr, r.nm, '{}', public._smm_styled(st, r.tx || ' What Elo are you right now?'), public._smm_styled(st, r.tx || ' Just enjoying the content, or do you want to get better?'), true,
          (select jsonb_agg(jsonb_build_object('when', x ->> 'when', 'text', public._smm_styled(st, x ->> 'text'))) from jsonb_array_elements(fu) x), true, r.so);
      n := n + 1;
    end if;
  end loop;
  if n > 0 then perform public._smm_log(p_ws, 'setting', null, n || ' default opener' || case when n = 1 then '' else 's' end || ' added (your own writing style)', jsonb_build_object('style', st)); end if;
  return n;
end $$;
create or replace function public._smm_queue_opener(p_ws uuid, p_lead uuid, p_kind text, p_text text) returns text language plpgsql security definer set search_path = public as $$
declare o record; t text; c text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')); q text; st jsonb;
begin
  -- the workspace's own trigger opener (Playbook > step 1) wins, with {comment} filled in
  select * into o from public.smm_openers where workspace_id = p_ws and trigger = p_kind and coalesce(enabled, true) order by updated_at desc limit 1;
  if found and length(btrim(coalesce(o.a_text, ''))) > 0 and (p_kind <> 'comment' or position('{comment}' in o.a_text) > 0) then t := o.a_text;
  elsif p_kind = 'follow' then t := 'hey, thanks for the follow. What Elo are you right now?';
  elsif p_kind = 'like' then t := 'hey, thanks for the like on my video. What Elo are you right now?';
  else
    q := case when char_length(c) > 90 then left(c, 87) || '…' else c end;
    t := case
      when c = '' then 'hey, thanks for your comment on my video. What Elo are you right now?'
      when c ~ '\?' then 'hey, saw your comment “{comment}”. Good question, let me help you with that. What is your rating right now?'
      when c ~* '\m(\d{3,4})\M' and c ~* '(elo|rating|rated|chess\.com|lichess|\m\d{3,4}\M)' then 'hey, saw your comment “{comment}”. Nice, what is holding you back from the next step?'
      when c ~* '(thank|thanks|great|love|amazing|helpful|nice|good|awesome|best|fire|goat|top|super|wow|merci|bedankt|geweldig)' then 'hey, thanks for your comment “{comment}”. Glad it helped! What Elo are you right now?'
      else 'hey, saw your comment “{comment}” on my video. What Elo are you right now?' end;
    t := replace(t, '{comment}', q);
  end if;
  t := replace(t, '{comment}', case when char_length(c) > 90 then left(c, 87) || '…' else c end);
  begin st := public._smm_style(p_ws); t := public._smm_styled(st, t); exception when others then null; end;
  return left(public._smm_fill(p_ws, p_lead, t), 1000);
end $$;
do $$ begin
  update public.smm_openers set b_text = case when btrim(coalesce(b_text, '')) = '' then replace(a_text, 'How is your chess going?', 'Just enjoying the content, or do you want to get better?') else b_text end,
      b_on = case when btrim(coalesce(b_text, '')) = '' then true else b_on end, a_text = replace(a_text, 'How is your chess going?', 'What Elo are you right now?')
    where a_text like '%How is your chess going?%';
  update public.smm_leads set queue_opener = replace(queue_opener, 'How is your chess going?', 'What Elo are you right now?') where queue_state = 'open' and queue_opener like '%How is your chess going?%';
  update public.smm_drafts set body = replace(body, 'How is your chess going?', 'What Elo are you right now?') where status = 'pending' and kind = 'opener' and body like '%How is your chess going?%';
end $$;

-- ================= 10. a message he sent in Instagram himself closes its draft =================
-- Copy & open, paste, send, back to the app, "I sent it": the last step is not needed any more. The next sync sees the message in the chat and ticks the draft off
create or replace function public._lc187_same(p_draft text, p_msg text) returns boolean language sql immutable set search_path = public as $$
  with k as (select regexp_replace(lower(regexp_replace(coalesce(p_draft, ''), 'https?://\S+', ' ', 'g')), '[^[:alnum:]]+', '', 'g') as d, regexp_replace(lower(regexp_replace(coalesce(p_msg, ''), 'https?://\S+', ' ', 'g')), '[^[:alnum:]]+', '', 'g') as m)
  select case when length(d) < 14 then d <> '' and d = m when length(d) < 50 then position(right(d, 18) in m) > 0 else position(substr(d, 16, 40) in m) > 0 or position(right(d, 40) in m) > 0 end from k $$;
create or replace function public._lc187_sent() returns trigger language plpgsql security definer set search_path = public as $$
declare d record;
begin
  if new.dir <> 'out' or new.lead_id is null then return null; end if;
  for d in select id, kind from public.smm_drafts where lead_id = new.lead_id and status = 'pending' and created_at <= new.at + interval '10 minutes' and public._lc187_same(body, new.body) loop
    update public.smm_drafts set status = 'sent', done_at = new.at where id = d.id and status = 'pending';
    if d.kind = 'follow_up' then update public.smm_leads set pinned = false, pinned_reason = '' where id = new.lead_id and pinned; end if;
  end loop;
  return null;
exception when others then return null;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'smm_msg_zz_sent') then create trigger smm_msg_zz_sent after insert on public.smm_messages for each row execute function public._lc187_sent(); end if;
  update public.smm_drafts d set status = 'sent', done_at = m.at from public.smm_messages m where d.status = 'pending' and m.lead_id = d.lead_id and m.dir = 'out' and d.created_at <= m.at + interval '10 minutes' and public._lc187_same(d.body, m.body);
end $$;

-- ================= who may call what =================
revoke all on function public._lc187_same(text, text), public._lc187_sent(), public._smm_seed_openers(uuid), public._smm_queue_opener(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public._lc187_dev(text), public._lc187_title(text), public._lc187_url(text, text), public._lc187_msgs_cfg(uuid), public._lc187_token(uuid, uuid), public._lc187_kind(text), public._lc187_struggle(uuid),
  public._lc187_note(text, text, text, uuid, int, text), public._lc187_who(text, uuid), public._lc187_awake(), public._lc187_msgs(int), public.lc187_tick(), public._lc187_bought(public.lc126_invites), public._lc187_follow_cfg(),
  public._lc187_next_lesson(public.lc126_invites), public.lc187_follow_tick(), public._lc187_hide_recent(), public._lc138_script(uuid), public._lc185_draft(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.smm_learn_link(uuid, uuid, text), public.smm_learn_msgs_save(uuid, jsonb), public.smm_script_save(uuid, jsonb), public.lc187_stats(int), public.lc187_cfg_save(jsonb) from public, anon;
grant execute on function public.smm_learn_link(uuid, uuid, text), public.smm_learn_msgs_save(uuid, jsonb), public.smm_script_save(uuid, jsonb), public.lc187_stats(int), public.lc187_cfg_save(jsonb) to authenticated;
revoke all on function public.lc187_open(text, text, text, text), public.lc187_step(uuid, text, int, int), public.lc187_done(uuid, text, text, text, jsonb), public.lc187_name(uuid, text, text, text, text, text), public.lc187_attach(text, text) from public;
grant execute on function public.lc187_open(text, text, text, text), public.lc187_step(uuid, text, int, int), public.lc187_done(uuid, text, text, text, jsonb), public.lc187_name(uuid, text, text, text, text, text), public.lc187_attach(text, text) to anon, authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('lc187-tick', '3-59/5 * * * *', 'select public.lc187_tick()');
    perform cron.schedule('lc187-follow', '27 * * * *', 'select public.lc187_follow_tick()');
  end if;
end $$;
