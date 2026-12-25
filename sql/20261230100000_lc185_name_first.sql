-- LC185 (build 9.131.0, 25 December 2026): their chess name first, then the link to the app. Asked and approved by Kyenzo on 25 December 2026.
-- Additive and safe to run more than once; run after LC138, LC176, LC180 and LC184. Tests: python3 tests/lc185_sql.test.py
--
-- Why. From 16 to 24 December 44 people opened Kyenzo's DM in the app and 12 gave their Chess.com or Lichess name: the biggest loss of the whole road.
-- With the name already in the link the app does not have to ask, and the review of their last lost game starts by itself (LC94 / LC140).
--
--   1. A short link takes a name, always: /l/<code>/<name>. Before, the name was lost unless the link had been set to fill one in. A link where the
--      owner switched filling in off keeps ignoring it. /r/<name> is short for /l/dm1/<name> (l.html).
--   2. The conversation script of LC138 now ends with their name: how is your chess going, what holds you back from +200 Elo, what did you already try,
--      your answer to that + "What's your Chess.com or Lichess username?", and then the link with that name in it. A name they already gave (a profile
--      link in their messages) skips the question. No name in their answer = the link, and the app asks it.
--   3. The script follows the CONVERSATION (_lc185_next: what did we ask last, what did they answer), not only the time stamps that a live webhook sets.
--      Messages that come in with the sync of every 15 minutes had none of those, so their answers always got the first question again. A conversation
--      starts anew after ten silent days. Once a link to the app was sent, the script is silent.
--   4. A draft that was made before their newest message is set aside when a new one is made (status discarded, nothing is removed); what somebody typed
--      himself in the inbox stays. pg_cron lc185-drafts makes the drafts a few minutes after each sync instead of once an hour.
--   5. Everything stays a draft: nothing here sends a message.
--   6. link_name in the funnel (LC94): the app was opened with a name in the link. lc185_report (owner): how many of those see their first mistake,
--      next to the people who still have to type it.

alter table public.smm_leads add column if not exists chess_name text not null default '';
alter table public.smm_leads add column if not exists chess_site text not null default '';
alter table public.smm_leads add column if not exists name_asked_at timestamptz;

-- ================= 1. a short link takes a name =================
create or replace function public.lc73_link_open(p_code text, p_device text, p_name text default '', p_site text default '', p_elo int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.lc73_links; nm text := public._lc109_name(p_name); st text := case when p_site in ('chesscom', 'lichess') then p_site else '' end;
  el int := case when p_elo between 100 and 3500 then p_elo else null end; dv text := left(coalesce(p_device, ''), 40);
begin
  select * into l from public.lc73_links where code = lower(btrim(coalesce(p_code, ''))) and active;
  if not found then return jsonb_build_object('ok', false, 'dest', '/'); end if;
  if l.fill <> '' and not l.fill_on then nm := ''; st := ''; el := null; end if;      /* switched off by the owner */
  if not l.fill_elo then el := null; end if;
  if nm = '' then st := ''; end if;
  if l.fill in ('chesscom', 'lichess') and nm <> '' and st = '' then st := l.fill; end if;
  insert into public.lc73_hits(kind, code, device, name, site, elo) values ('click', l.code, dv, nm, st, el)
  on conflict (device, kind, day, code) where device <> '' do update
    set name = case when excluded.name <> '' then excluded.name else public.lc73_hits.name end,
        site = case when excluded.name <> '' then excluded.site else public.lc73_hits.site end,
        elo = coalesce(excluded.elo, public.lc73_hits.elo);
  return jsonb_build_object('ok', true, 'dest', l.dest, 'code', l.code, 'platform', l.platform,
    'fill', case when l.fill_on and l.fill <> '' then l.fill when l.fill = '' and nm <> '' then 'any' else '' end,
    'fill_elo', l.fill_on and l.fill_elo, 'fill_dest', l.fill_dest);
end $$;
revoke all on function public.lc73_link_open(text, text, text, text, int) from public;
grant execute on function public.lc73_link_open(text, text, text, text, int) to anon, authenticated;

-- ================= 2. a chess name in somebody's own words =================
-- a word that can be a username, and is not an everyday word ("suree" and "okayyy" count as "sure" and "okay"), a rating, a time control or a chess move.
-- The list comes from what people really answered in 1,049 messages (25 December 2026).
create or replace function public._lc185_ok(p_word text) returns boolean language sql immutable set search_path = public as $$
  select coalesce(p_word, '') ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,29}$'
    and p_word ~ '[A-Za-z].*[A-Za-z]'
    and p_word !~ '^LC-[A-Z]'
    and lower(p_word) !~ '^[0-9]+(st|nd|rd|th|e|de|ste|m|min|mins|minutes?|s|sec|k|x|h|hr|hrs|hours?|d|days?|am|pm|elo|ish|rapid|blitz|bullet|games?|fa|v[0-9]+|-?on-?[0-9]+)$'
    and p_word !~ '^(O-O|O-O-O|0-0|0-0-0|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)$'
    and not exists (select 1 from unnest(string_to_array(
      'yes yeah yea yep yeap yup yess yessir yh yas yay yaa no nope nah nee neen not okay ok ohk oke okey sure thanks thank thnx thx tnx tysm ty welcome hey hii hi hello helo hlo heya yo yoo sup what whats why who how when where which whose idk dunno idea ideas clue reason none nothing nobody maybe later please pleas pls plz send sent the this that these those here there '
      || 'and but for from with without have has had having haven dont don didnt doesnt isnt cant wont not just only also even still yet play plays playing played player chess lichess com org account accounts acount acaunt accaunt acc username user users name names nickname nick handle elo rating rated rapid blitz bullet '
      || 'good gud god great nice cool bro bruh man dude sir coach mate buddy friend king legend lol haha hah lmao xd really one two three get got gotcha gotchu give gave see saw want wanna need can could would will should wait sorry sry free game games match matches review reviews app website site online same well mine your yours you his her they them our its '
      || 'was were are been being did does doing done like love hate think thought know knew guess about around ish like more most much many less lot lots some any all every never always often sometimes now today tomorrow yesterday week month year new old beginner beginer begginer intermediate advanced noob currently right left '
      || 'yours truly both either neither other another first last next long short time times fun very too then than because cause since after before again anymore anyway actually honestly basically probably definitely sort kind kinda of course ofc interested interesting working work job school help helps helpful '
      || 'alright aight aighty bet deal congrats congratulations congratz gratz exactly agreed agree absolutely totally thing things question forgot forget remember facts true false correct possibly hopefully understandable understood lovely amazing awesome perfect excellent fantastic wonderful beautiful brilliant insane crazy wild wow woah damn dang omg oh ohh ah aha hm hmm uh uhm um umm huh oof ouch cheers respect appreciated appreciate blessed smart weak strong fine chill confused disturbed impressed terrible horrible bad worse worst better best tired bored busy sad happy lost stuck frustrated curious ready excited improving improvin improve learning coding codinng sub subbed subscribed joined followed checked watched activated replicated unlogged score community communities petition tho though ngl tbh imo idc wdym wym hbu wbu etc brb gtg afk fr ong '
      || 'phone computer laptop link links click download install instagram insta tiktok youtube facebook discord skool google email mail private public secret password attachment photo video voice message story '
      || 'ja nee neen oke goed dank bedankt hoi hallo dag wat waarom wie hoe waar welke geen niks niets misschien later mijn jouw zijn ben heb hebt heeft niet gewoon alleen speel spelen speelt gespeeld naam gebruikersnaam ook wel zelfde hier dit dat maar voor van naar met een het nog dan als toch even graag stuur zie weet denk vind idee leuk mooi prima top klopt precies '
      || 'si oui non nein danke merci gracias hola salut bonjour ciao claro vale bueno gut gerne ', ' ')) w
      where w <> '' and regexp_replace(w, '(.)\1+', '\1', 'g') = regexp_replace(lower(p_word), '(.)\1+', '\1', 'g')) $$;

-- a word that looks like a username by itself: a digit, an underscore or a capital in the middle
create or replace function public._lc185_looks(p_word text) returns boolean language sql immutable set search_path = public as $$
  select public._lc185_ok(p_word) and char_length(p_word) >= 4 and (p_word ~ '[0-9_]' or p_word ~ '[a-z][A-Z]') $$;

create or replace function public._lc185_name_in(p_text text, p_handle text default '') returns jsonb language plpgsql immutable set search_path = public as $$
declare t text := btrim(coalesce(p_text, '')); m text[]; site text := ''; c text[]; k text[]; q constant text := '["''“”‘’@(]*'; nm constant text := '([A-Za-z0-9][A-Za-z0-9_-]{2,29})';
begin
  if t = '' then return null; end if;
  -- a profile link says it all
  m := regexp_match(t, '(chess\.com/(?:[a-z-]+/)?(?:member|players?)/|lichess\.org/@/)([A-Za-z0-9_-]{2,30})', 'i');
  if m is not null then return jsonb_build_object('u', m[2], 'site', case when lower(m[1]) like 'lichess%' then 'lichess' else 'chesscom' end); end if;
  t := btrim(regexp_replace(regexp_replace(left(t, 600), 'https?://\S+', ' ', 'gi'), '\[[^\]]*\]', ' ', 'g'));      /* "[attachment]" is no name */
  site := case when t ~* 'lichess' and t !~* 'chess\.? ?com\M' then 'lichess' when t ~* 'chess\.? ?com\M' and t !~* 'lichess' then 'chesscom' else '' end;
  t := regexp_replace(t, '(chess\.? ?com\M|lichess(\.org)?\M)', ' § ', 'gi');
  -- "my username is X", "user name on chess.com: X", "gebruikersnaam X"; "account" and "handle" only with "is" or ":"
  for m in select regexp_matches(t, '(?:user ?name|gebruikers ?naam|nick(?:name)?|\mname|\mnaam|(?:account|handle)(?=\s*(?:(?:on|op)?\s*§\s*)?(?:is|=|:)))\s*(?:(?:on|op|for|voor|there)?\s*§\s*)?(?:(?:is|=|:|-|–|→|>)\s*)*' || q || nm, 'gi') loop
    if public._lc185_ok(m[1]) then return jsonb_build_object('u', m[1], 'site', site); end if;
  end loop;
  -- "X on chess.com", "X (Lichess)": at the start, after "it's", or a word that looks like a username
  for m in select regexp_matches(t, '(^|\mit''?s |\mit’s |\mis |\mi''?m |\mi’m |\mi am |\mmine |\mcalled |[:,!.] ?)?' || q || nm || '["''“”‘’)]*\s*(?:on|op|at|in|\(|,|-|–|/|:)?\s*§', 'gi') loop
    if public._lc185_ok(m[2]) and (m[1] is not null or public._lc185_looks(m[2])) then return jsonb_build_object('u', m[2], 'site', site); end if;
  end loop;
  -- "chess.com: X", "lichess X"
  for m in select regexp_matches(t, '§\s*((?:(?:is|=|:|-|–|→|>|its|it''s)\s*)*)' || q || nm, 'gi') loop
    if public._lc185_ok(m[2]) and (m[1] <> '' or public._lc185_looks(m[2]) or char_length(t) <= 30) then return jsonb_build_object('u', m[2], 'site', site); end if;
  end loop;
  select array_agg(x order by o) into c from (select btrim(x, '-') as x, o from regexp_split_to_table(regexp_replace(t, '§', ' ', 'g'), '[^A-Za-z0-9_-]+') with ordinality s(x, o) where btrim(x, '-') <> '') z;
  if c is null then return null; end if;
  -- the whole answer is one word
  if cardinality(c) = 1 then return case when public._lc185_ok(c[1]) then jsonb_build_object('u', c[1], 'site', site) else null end; end if;
  -- exactly one word that looks like a username
  select array_agg(distinct x) into k from unnest(c) x where public._lc185_looks(x);
  if cardinality(k) = 1 then return jsonb_build_object('u', k[1], 'site', site); end if;
  if cardinality(k) > 1 then return null; end if;
  -- "sure, annab": one word next to nothing but a yes, a thanks or a hello ("I forgot" and "good question" are no names)
  if cardinality(c) <= 5 then
    select array_agg(distinct x) into k from unnest(c) x where not (lower(x) = any (string_to_array('sure yes yeah yea yep yup ok okay thanks thank thx you please pls hey hi hello its it s is mine bro man sir cool great nice perfect ofc of course here ja graag oke dank je bedankt', ' ')));
    if cardinality(k) = 1 and public._lc185_ok(k[1]) then return jsonb_build_object('u', k[1], 'site', site); end if;
  end if;
  -- "it's annab", "mine is annab" as the end of a short answer
  if char_length(t) <= 60 then
    m := regexp_match(t, '(?:\mit''?s|\mit’s|\mit is|\mmine is|\mmine’?''?s|\mcalled|\mhet is)\s+' || q || nm || '["''“”‘’)]*\s*[.!]*\s*$', 'i');
    if m is not null and public._lc185_ok(m[1]) then return jsonb_build_object('u', m[1], 'site', site); end if;
  end if;
  -- "the same as here": their own handle
  if t ~* '(same (as|name)|the same|zelfde|hetzelfde)' and public._lc185_ok(p_handle) then return jsonb_build_object('u', p_handle, 'site', site); end if;
  return null;
end $$;

-- the name we already know of a lead: on the lead, or a profile link anywhere in his messages
create or replace function public._lc185_known(p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l record; hit text[];
begin
  select chess_name, chess_site into l from public.smm_leads where id = p_lead;
  if not found then return null; end if;
  if l.chess_name <> '' then return jsonb_build_object('u', l.chess_name, 'site', l.chess_site); end if;
  select regexp_match(m.body, '(chess\.com/(?:[a-z-]+/)?(?:member|players?)/|lichess\.org/@/)([A-Za-z0-9_-]{2,30})', 'i') into hit from public.smm_messages m
    where m.lead_id = p_lead and m.dir = 'in' and m.body ~* '(chess\.com/([a-z-]+/)?(member|players?)/|lichess\.org/@/)[A-Za-z0-9_-]{2,30}' order by m.at desc limit 1;
  if hit is null then return null; end if;
  return jsonb_build_object('u', hit[2], 'site', case when lower(hit[1]) like 'lichess%' then 'lichess' else 'chesscom' end);
end $$;

-- ================= 3. the script: three texts more =================
create or replace function public._lc138_script(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'ask_on', true,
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
    'quiet', 'No worries if you''re busy. You can also start without me: open this, fill in your username, and you see the move that cost you your last lost game: {app_link}')
  || coalesce((select settings -> 'dm_script' from public.smm_workspaces where id = p_ws), '{}'::jsonb) $$;

create or replace function public.smm_script_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p ? 'on' then c := c || jsonb_build_object('on', coalesce((p ->> 'on')::boolean, true)); end if;
  if p ? 'ask_on' then c := c || jsonb_build_object('ask_on', coalesce((p ->> 'ask_on')::boolean, true)); end if;
  foreach k in array array['tried', 'puzzles', 'videos', 'openings', 'play', 'courses', 'coach', 'engine', 'nothing', 'other', 'ask', 'named', 'noname', 'quiet'] loop
    if p ? k then
      if char_length(coalesce(p ->> k, '')) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long', 'field', k); end if;
      if btrim(coalesce(p ->> k, '')) = '' then c := c || jsonb_build_object(k, null);      /* empty = the default again */
      elsif k in ('named', 'noname', 'quiet') and position('{app_link}' in p ->> k) = 0 then return jsonb_build_object('ok', false, 'error', 'needs_link', 'field', k);
      else c := c || jsonb_build_object(k, btrim(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'))); end if;
    end if;
  end loop;
  update public.smm_workspaces set settings = jsonb_set(settings, '{dm_script}', jsonb_strip_nulls(coalesce(settings -> 'dm_script', '{}'::jsonb) || c)) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'DM script saved (+200 Elo, what they tried, your answers, their chess name)', c);
  return jsonb_build_object('ok', true, 'script', public._lc138_script(p_ws));
end $$;
revoke all on function public.smm_script_save(uuid, jsonb) from public, anon;
grant execute on function public.smm_script_save(uuid, jsonb) to authenticated;

-- ================= 4. where are we in the conversation? =================
-- when did we ask for the name in the conversation of now: in our own words with a question mark, or with the draft of this script (null = not yet)
create or replace function public._lc185_asked(p_lead uuid, p_since timestamptz) returns timestamptz language sql stable security definer set search_path = public as $$
  select max(x) from (
    select max(at) as x from public.smm_messages where lead_id = p_lead and dir = 'out' and at >= p_since and position('?' in body) > 0
      and body ~* '(user\s?name|gebruikers\s?naam|(chess\.? ?com|lichess)\s+(name|account|profile|handle|user|id)\M)'
    union all select max(coalesce(done_at, created_at)) from public.smm_drafts where lead_id = p_lead and status = 'sent' and created_at >= p_since and reason like '%ask their chess name%') y $$;
-- the conversation of now starts after the last silence of ten days
create or replace function public._lc185_since(p_lead uuid) returns timestamptz language sql stable security definer set search_path = public as $$
  select max(at) from (select at, at - lag(at) over (order by at, id) as gap from public.smm_messages where lead_id = p_lead) x where gap is null or gap > interval '10 days' $$;

-- step: none (they did not write last, or the link is out) | follow (the first question) | tried | answer | name (they answered the question for their name)
create or replace function public._lc185_next(p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l record; t0 timestamptz; lo timestamptz; ans text; aft text; hold boolean; trd boolean; nm timestamptz; n jsonb;
  rx_hold constant text := '(hold(ing|s)?\s+(you|u)\s+back|(keep(ing|s)?|stop(ping|s)?)\s+(you|u)\s+from|\+\s?200|200 elo|struggl)';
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

-- the draft that fits that step (owner workspace). Returns the step it wrote for; 'follow' and 'none' write nothing here
create or replace function public._lc185_draft(p_ws uuid, p_lead uuid, p_kind text) returns text language plpgsql security definer set search_path = public as $$
declare n jsonb := public._lc185_next(p_lead); sc jsonb := public._lc138_script(p_ws); st jsonb; a text := coalesce(n ->> 'ans', ''); k jsonb; m text; txt text; why text; t timestamptz;
  scr boolean := coalesce((sc ->> 'on')::boolean, true); ask boolean := coalesce((sc ->> 'ask_on')::boolean, true); s text := n ->> 'step';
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
    if ask and k is null then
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

-- a live message (webhook): the next step at once
create or replace function public._smm_tg_bridge() returns trigger language plpgsql security definer set search_path = public as $$
declare l record; w record;
begin
  if new.dir <> 'in' or coalesce(new.origin, 'live') <> 'live' then return new; end if;
  select workspace_id, outcome into l from public.smm_leads where id = new.lead_id;
  if not found or l.outcome is not null then return new; end if;
  select kind, settings into w from public.smm_workspaces where id = l.workspace_id;
  if w.kind is distinct from 'owner' or coalesce((w.settings ->> 'bridge_on')::boolean, true) = false then return new; end if;
  begin perform public._lc185_draft(l.workspace_id, new.lead_id, 'opener_reply');
  exception when others then null; end;          /* a draft may never block an incoming message */
  return new;
end $$;
-- (the trigger smm_msg_z_bridge of LC138 calls this function)

-- "Draft for open leads", every hour and after each sync: the same steps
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
    if own and s in ('tried', 'answer', 'name') then n_re := n_re + 1; continue; end if;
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

-- they do not answer the question for their name: the follow-up that the step's own timer makes carries the link, so nobody misses it for one question
create or replace function public._lc185_quiet(p_ws uuid) returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; t0 timestamptz;
begin
  if not exists (select 1 from public.smm_workspaces where id = p_ws and kind = 'owner' and coalesce((settings ->> 'bridge_on')::boolean, true)) then return 0; end if;
  for r in select d.id, d.lead_id from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.workspace_id = p_ws and d.status = 'pending' and d.kind = 'follow_up'
      and d.reason like 'No reply at step%' and l.outcome is null and l.last_out_at > coalesce(l.last_in_at, '-infinity') limit 200 loop
    t0 := public._lc185_since(r.lead_id);
    if public._lc185_asked(r.lead_id, t0) is null or exists (select 1 from public.smm_leads where id = r.lead_id and bridge_at >= t0) then continue; end if;
    update public.smm_leads set bridge_at = now() where id = r.lead_id;
    update public.smm_drafts set body = public._smm_fill(p_ws, r.lead_id, public._smm_styled(public._smm_style(p_ws), public._lc138_script(p_ws) ->> 'quiet')), reason = 'No answer to the question for their name: the link anyway', abtest_id = null, variant = null where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- a few minutes after each sync of the messages, only where somebody is waiting for an answer
create or replace function public._lc185_drafts() returns jsonb language plpgsql security definer set search_path = public as $$
declare w record; res jsonb := '[]'::jsonb;
begin
  for w in select x.id from public.smm_workspaces x where x.closed_at is null and x.kind = 'owner' loop
    begin perform public._lc185_quiet(w.id); exception when others then res := res || jsonb_build_object('ws', w.id, 'quiet', sqlerrm); end;
  end loop;
  for w in select x.id from public.smm_workspaces x where x.closed_at is null and coalesce((x.settings ->> 'auto_open_drafts')::boolean, true)
      and exists (select 1 from public.smm_leads l where l.workspace_id = x.id and l.outcome is null and l.last_in_at > now() - interval '3 hours' and (l.last_out_at is null or l.last_in_at > l.last_out_at)) loop
    begin res := res || jsonb_build_object('ws', w.id, 'r', public._smm_open_drafts(w.id, 60) - 'style');
    exception when others then res := res || jsonb_build_object('ws', w.id, 'error', sqlerrm); end;
  end loop;
  return jsonb_build_object('ok', true, 'done', res);
end $$;

-- ================= 5. the personal link carries the name =================
-- the site only when we know it: the app looks an unknown one up (Chess.com first, then Lichess)
create or replace function public._lc126_url(p_tok text, p_u text, p_s text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/app.html?' || case when coalesce(p_u, '') <> '' then 'u=' || p_u || case when p_s in ('chesscom', 'lichess') then '&site=' || p_s else '' end || '&' else '' end || 'src=inv&inv=' || p_tok $$;
create or replace function public._lc136_url(p_token text, p_platform text, p_u text, p_s text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/?start=dm-onboarding&lead=' || p_token
    || '&platform=' || case when p_platform in ('facebook', 'messenger') then 'messenger' else 'instagram' end
    || case when coalesce(p_u, '') ~ '^[A-Za-z0-9_-]{2,30}$' then '&u=' || p_u || case when p_s in ('chesscom', 'lichess') then '&site=' || p_s else '' end else '' end $$;

create or replace function public._smm_invite_auto(p_ws uuid, p_lead uuid) returns text language plpgsql security definer set search_path = public, extensions as $$
declare l public.smm_leads; i public.lc126_invites; k text; n jsonb; u text := ''; s text := ''; ctx jsonb; tok text; nm text;
begin
  select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
  if not found then return public._smm_general_link(null); end if;
  select kind into k from public.smm_workspaces where id = p_ws;
  if k is distinct from 'owner' then return coalesce(nullif((select settings ->> 'app_link' from public.smm_workspaces where id = p_ws), ''), public._smm_general_link(l.platform)); end if;
  -- a Chess.com or Lichess name we know: the review starts on that account at once
  n := public._lc185_known(p_lead); u := coalesce(n ->> 'u', ''); s := coalesce(n ->> 'site', '');
  select * into i from public.lc126_invites where lead_id = p_lead and claimed_uid is null and created_at > now() - interval '30 days' order by created_at desc limit 1;
  if found then
    if u <> '' and (coalesce(i.username, '') = '' or (i.opened_at is null and lower(i.username) <> lower(u))) then
      update public.lc126_invites set username = u, site = s where token = i.token returning * into i; end if;
    return public._lc126_url(i.token, i.username, i.site);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('dir', x.dir, 'body', left(x.body, 1500), 'at', x.at) order by x.at), '[]'::jsonb) into ctx
    from (select * from public.smm_messages where lead_id = p_lead and coalesce(body, '') <> '' order by at desc limit 500) x;
  nm := public._lc72_clean(coalesce(nullif(l.display_name, ''), l.handle), 40);
  tok := replace(replace(replace(encode(gen_random_bytes(9), 'base64'), '+', '-'), '/', '_'), '=', '');
  insert into public.lc126_invites(token, workspace_id, lead_id, created_by, name, site, username, platform, context)
    values (tok, p_ws, p_lead, auth.uid(), nm, s, u, coalesce(l.platform, ''), ctx);
  update public.smm_leads set tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['invited']) x)), updated_at = now() where id = p_lead;
  perform public._smm_log(p_ws, 'invite', p_lead, 'Personal app link made for a draft', jsonb_build_object('messages', jsonb_array_length(ctx), 'username', u));
  return public._lc126_url(tok, u, s);
end $$;

-- ================= 6. does it help? =================
-- the app sends the step link_name (LC94) once per device; it has its own small table, so the list of the other steps stays as it is
create table if not exists public.lc185_links (aid text primary key, t timestamptz not null default now());
alter table public.lc185_links enable row level security;
revoke all on public.lc185_links from anon, authenticated;
create or replace function public.lc94_step(p_aid text, p_step text, p_src text default null::text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_src text := nullif(left(regexp_replace(lower(coalesce(p_src, '')), '[^a-z0-9_.-]', '', 'g'), 40), '');
begin
  if p_aid is null or p_aid !~ '^[A-Za-z0-9_-]{8,64}$' then return; end if;
  if p_step is null or p_step = 'paid' then return; end if;   -- 'paid' only comes from the Stripe function (service role)
  if exists (select 1 from public.lc94_excluded where aid = p_aid) then return; end if;   -- 9.74.0: the owner's devices
  if p_step = 'link_name' then insert into public.lc185_links (aid) values (p_aid) on conflict do nothing; return; end if;   -- 9.131.0: opened with a name in the link
  insert into public.lc94_funnel (aid, step, src) values (p_aid, p_step, v_src) on conflict do nothing;
exception when check_violation then return;   -- an unknown step name: ignored
end $$;
revoke all on function public.lc94_step(text, text, text) from public;
grant execute on function public.lc94_step(text, text, text) to anon, authenticated;

create or replace function public.lc185_report(p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(180, coalesce(p_days, 30))); r jsonb;
begin
  perform public._lc_require_admin();
  with x as (select f.aid, exists (select 1 from public.lc185_links k where k.aid = f.aid) as link, bool_or(f.step = 'dm_open') as dm, bool_or(f.step = 'dm_claim') as named, bool_or(f.step = 'review_seen') as seen, bool_or(f.step = 'plan_seen') as plan
    from public.lc94_funnel f where f.t > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = f.aid) group by f.aid)
  select jsonb_build_object('ok', true, 'days', d,
    'link', jsonb_build_object('n', count(*) filter (where link), 'seen', count(*) filter (where link and seen), 'plan', count(*) filter (where link and plan)),
    'ask', jsonb_build_object('n', count(*) filter (where dm and not link), 'named', count(*) filter (where dm and not link and named), 'seen', count(*) filter (where dm and not link and seen), 'plan', count(*) filter (where dm and not link and plan)))
  into r from x;
  return r;
end $$;
revoke all on function public.lc185_report(int) from public, anon;
grant execute on function public.lc185_report(int) to authenticated;

revoke all on function public._lc185_ok(text), public._lc185_looks(text), public._lc185_name_in(text, text), public._lc185_known(uuid), public._lc185_next(uuid), public._lc185_draft(uuid, uuid, text), public._lc185_drafts(), public._lc185_asked(uuid, timestamptz), public._lc185_since(uuid), public._lc185_quiet(uuid),
  public._lc138_script(uuid), public._smm_tg_bridge(), public._smm_open_drafts(uuid, int), public._smm_invite_auto(uuid, uuid), public._lc126_url(text, text, text), public._lc136_url(text, text, text, text)
  from public, anon, authenticated;

do $c$ begin perform cron.schedule('lc185-drafts', '4,19,34,49 * * * *', 'select public._lc185_drafts()'); exception when others then raise notice 'cron: %', sqlerrm; end $c$;
