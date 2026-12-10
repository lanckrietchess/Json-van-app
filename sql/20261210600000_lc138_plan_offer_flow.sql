-- LC138 (9.102.0): the calm road from the DM to Pro, in one order.
--  DM (Social Media Manager, owner workspace):
--   1. the opener asks how their chess is going, its follow-up asks what holds them back from +200 Elo (seeded defaults; a text
--      Kyenzo changed stays as he wrote it);
--   2. their answer to that gets a draft "what have you already tried to fix that?" (smm_leads.tried_at);
--   3. their answer to THAT gets the experience-based answer for the method they name (puzzles, videos, openings, playing a lot,
--      courses or books, a coach, the engine, nothing, anything else: _lc138_method) followed by the offer of a free Game Review and
--      a personal training schedule with their personal app link (the 9.96.0 bridge, one step later). Every text is a draft, never
--      sent by itself; texts in smm_workspaces.settings -> 'dm_script' (smm_script_get / smm_script_save).
--  In the app (the personal or general link, lc126_invites = one row per link, the guest thread or the coach chat via _lc129_deliver):
--   4. review_done: after the complete game review ONE message: the schedule and the last 10 to 100 games take a moment, take the Pro
--      Tour meanwhile (two buttons: automatic / manual);
--   5. tour_done: ONE message with the card that opens the personal training schedule (#my-plan, 3 tabs + download);
--   6. plan_open: ONE Pro offer (founding price, under EUR 4 a week, tied to the weakness the plan found) with "Upgrade to Pro" and
--      "Maybe another offer fits me better"; offer_seen = the moment the message is first on screen starts the bonus clock
--      (bonus_minutes, 60): a Pro payment by the e-mail they signed in with inside that hour gets bonus_tokens (10) on the account
--      (lc138_bonus_tick, pg_cron every 5 minutes, lc36_token_credits, once);
--   7. other_offer: ONE message with the choice: the book (EUR 9.99) or the free trial / free version; choice_book / choice_trial end
--      the road (no check-in, no second book offer).
--  The 9.99.0 check-in now waits for the offer: checkin_delay_min after offer_seen, only when they did not click anything.
--  Everything is security definer; anon only by the invite token (a capability) and rate-limited with the LC135 counter.

-- ---------------- columns ----------------
alter table public.smm_leads add column if not exists tried_at timestamptz;
alter table public.smm_leads add column if not exists tried_method text;
alter table public.lc126_invites add column if not exists review_done_at timestamptz;
alter table public.lc126_invites add column if not exists plan_at timestamptz;
alter table public.lc126_invites add column if not exists plan_open_at timestamptz;
alter table public.lc126_invites add column if not exists offer_at timestamptz;
alter table public.lc126_invites add column if not exists offer_seen_at timestamptz;
alter table public.lc126_invites add column if not exists other_at timestamptz;
alter table public.lc126_invites add column if not exists choice text;
alter table public.lc126_invites add column if not exists choice_at timestamptz;
alter table public.lc126_invites add column if not exists bonus_at timestamptz;
alter table public.lc126_invites add column if not exists weak text;
create index if not exists lc126_invites_offer on public.lc126_invites(offer_seen_at) where offer_seen_at is not null and bonus_at is null;

alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell', 'import', 'schedule', 'offer', 'choice'));

-- ================= 1. the DM script (Social Media Manager) =================
create or replace function public._lc138_script(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true,
    'tried', 'And what have you already tried to fix that?',
    'puzzles', 'I hear that a lot, but I tried it myself and it didn''t work at all. It''s nice to know how to sacrifice your queen, but then you have no clue how to get into the positions that allow you to sacrifice your queen. So it never made sense to me.',
    'videos', 'I hear that a lot. Videos show you what a strong player thinks, but in your own games you still play on instinct. Knowing an idea is not the same as finding it at the board.',
    'openings', 'I hear that a lot. Lines help, but after move 10 your opponent leaves the book and you are on your own. Openings only pay off when you know what to do in the middlegame they lead to.',
    'play', 'I hear that a lot. Playing more only helps when you look at why you lose. Otherwise you make the same mistakes, just faster.',
    'courses', 'I hear that a lot. Courses and books are full of good ideas, but without one fixed way of thinking during the game you don''t use them when it counts.',
    'coach', 'Good, a coach helps. Lessons stick best when you have one fixed way of thinking that you use on every move, also between the lessons.',
    'engine', 'I hear that a lot. The engine shows the best move, but not why you didn''t see it. Without the why, the same mistake comes back next week.',
    'nothing', 'That''s honest, and it''s a good place to start: no bad habits from random methods yet.',
    'other', 'I get that. What changed everything for me was one fixed way of thinking on every move, and looking at why I lost my own games.')
  || coalesce((select settings -> 'dm_script' from public.smm_workspaces where id = p_ws), '{}'::jsonb) $$;

-- which method they tried, from their own words (English and Dutch); the first that matches wins
create or replace function public._lc138_method(p_text text) returns text language sql immutable as $$
  select case
    when p is null or p = '' then 'other'
    when p ~ '(puzzle|puzzel|tactic|tactiek|puzzle rush|puzzle storm)' then 'puzzles'
    when p ~ '(youtube|video|gotham|streamer|stream|twitch|watch)' then 'videos'
    when p ~ '(opening|repertoire|theory|theorie|lines|openingen)' then 'openings'
    when p ~ '(course|chessable|cursus|book|boek|reading|lezen)' then 'courses'
    when p ~ '(coach|lesson|trainer|les |lessen|teacher|leraar|club)' then 'coach'
    when p ~ '(engine|stockfish|analy[sz]|review|game review)' then 'engine'
    when p ~ '(play more|playing more|play a lot|lots of games|many games|blitz|bullet|rapid|spelen|veel partijen|just play)' then 'play'
    when p ~ '(nothing|not really|nothing yet|niks|niets|nog niet|no idea)' then 'nothing'
    else 'other' end
  from (select lower(coalesce(p_text, '')) p) x $$;

-- the answer for their method + the offer (the bridge text, {app_link} = their personal link)
create or replace function public._lc138_rebuttal(p_ws uuid, p_text text) returns text language plpgsql stable security definer set search_path = public as $$
declare s jsonb := public._lc138_script(p_ws); m text := public._lc138_method(p_text); st jsonb := public._smm_style(p_ws);
begin
  return public._smm_styled(st, coalesce(nullif(btrim(s ->> m), ''), s ->> 'other')) || chr(10) || public._smm_styled(st, public._smm_bridge_text(p_ws));
end $$;

-- the offer that follows the answer: a free Game Review + a personal training schedule (only the default changes; a custom bridge text stays)
create or replace function public._smm_bridge_text(p_ws uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(settings ->> 'bridge_text'), ''),
    'Let me show you what I mean: I''ll do a free Game Review of your last lost game and make you a personalised training schedule. Here is your personal link: {app_link}')
  from public.smm_workspaces where id = p_ws $$;

-- their live answers: 1. to the follow-up -> "what have you tried?", 2. to that -> the answer for their method + the offer
create or replace function public._smm_tg_bridge() returns trigger language plpgsql security definer set search_path = public as $$
declare l record; w record; sc jsonb; txt text;
begin
  if new.dir <> 'in' or coalesce(new.origin, 'live') <> 'live' then return new; end if;
  select * into l from public.smm_leads where id = new.lead_id;
  if not found or l.bridge_at is not null or l.outcome is not null or l.opener_reply_at is null then return new; end if;
  select kind, settings into w from public.smm_workspaces where id = l.workspace_id;
  if w.kind is distinct from 'owner' or coalesce((w.settings ->> 'bridge_on')::boolean, true) = false then return new; end if;
  -- we answered their first answer (the "what is holding you back?") and this is what they said to it
  if not exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'out' and m.at > l.opener_reply_at and m.at <= new.at) then return new; end if;
  if public._smm_reply_class(new.body) = 'no' then return new; end if;
  begin
    sc := public._lc138_script(l.workspace_id);
    if coalesce((sc ->> 'on')::boolean, true) and l.tried_at is null then
      update public.smm_leads set tried_at = new.at where id = l.id;
      perform public._smm_draft(l.workspace_id, l.id, 'opener_reply', public._smm_styled(public._smm_style(l.workspace_id), sc ->> 'tried'), 'Ask what they already tried', null, null);
    elsif not coalesce((sc ->> 'on')::boolean, true)
       or exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'out' and m.at > l.tried_at and m.at <= new.at) then
      update public.smm_leads set bridge_at = now(), tried_method = case when l.tried_at is not null then public._lc138_method(new.body) else tried_method end where id = l.id;
      txt := case when coalesce((sc ->> 'on')::boolean, true) then public._lc138_rebuttal(l.workspace_id, new.body)
        else public._smm_styled(public._smm_style(l.workspace_id), public._smm_bridge_text(l.workspace_id)) end;
      perform public._smm_draft(l.workspace_id, l.id, 'opener_reply', txt,
        case when coalesce((sc ->> 'on')::boolean, true) then 'Your answer to what they tried (' || public._lc138_method(new.body) || ') + the free Game Review link' else 'Bridge to the app (personal link)' end, null, null);
    end if;
  exception when others then null; end;          /* a draft may never block an incoming message */
  return new;
end $$;
drop trigger if exists smm_msg_z_bridge on public.smm_messages;
create trigger smm_msg_z_bridge after insert on public.smm_messages for each row execute function public._smm_tg_bridge();

-- the hourly "draft for open leads" follows the same three steps
create or replace function public._smm_open_drafts(p_ws uuid, p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); r record; o jsonb; f jsonb; cls text; v_last text; n_op int := 0; n_re int := 0; op record; txt text; sc jsonb := public._lc138_script(p_ws);
  own boolean := (select kind from public.smm_workspaces where id = p_ws) = 'owner'; why text;
begin
  for r in select l.* from public.smm_leads l where l.workspace_id = p_ws and l.outcome is null
      and not exists (select 1 from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending')
      and ((l.last_out_at is null and l.opener_at is null)
        or (l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.last_in_at > now() - interval '30 days'))
      order by greatest(l.last_in_at, l.created_at) desc limit greatest(1, least(coalesce(p_limit, 50), 300)) loop
    if r.last_in_at is not null then
      select body into v_last from public.smm_messages where lead_id = r.id and dir = 'in' order by at desc limit 1;
      if public._smm_reply_class(v_last) = 'no' then continue; end if;
    end if;
    if r.last_out_at is null and r.opener_at is null then
      o := public._smm_opener_pick(p_ws, coalesce(r.trigger, 'dm'), coalesce(r.source_ref, ''), r.id);
      if o is null then continue; end if;
      update public.smm_leads set opener_id = coalesce(opener_id, (o ->> 'id')::uuid), opener_variant = coalesce(opener_variant, o ->> 'variant') where id = r.id;
      perform public._smm_draft(p_ws, r.id, 'opener', public._smm_styled(st, o ->> 'text'), 'Opener for a new lead (' || coalesce(r.trigger, 'dm') || ', ' || (o ->> 'variant') || ')', null, null);
      n_op := n_op + 1;
    else
      f := null; select body into v_last from public.smm_messages where lead_id = r.id and dir = 'in' order by at desc limit 1;
      cls := public._smm_reply_class(v_last);
      if cls = 'no' then continue; end if;
      txt := null; why := 'Suggested reply (' || cls || '): they wrote last';
      if r.opener_reply_at is not null and r.bridge_at is null and own
         and exists (select 1 from public.smm_messages m where m.lead_id = r.id and m.dir = 'out' and m.at > r.opener_reply_at) then
        if coalesce((sc ->> 'on')::boolean, true) and r.tried_at is null then
          txt := sc ->> 'tried'; why := 'Ask what they already tried'; update public.smm_leads set tried_at = coalesce(r.last_in_at, now()) where id = r.id;
        elsif not coalesce((sc ->> 'on')::boolean, true) or exists (select 1 from public.smm_messages m where m.lead_id = r.id and m.dir = 'out' and m.at > r.tried_at) then
          update public.smm_leads set bridge_at = now(), tried_method = case when r.tried_at is not null then public._lc138_method(v_last) else tried_method end where id = r.id;
          if coalesce((sc ->> 'on')::boolean, true) then
            perform public._smm_draft(p_ws, r.id, 'reply', public._lc138_rebuttal(p_ws, v_last), 'Your answer to what they tried (' || public._lc138_method(v_last) || ') + the free Game Review link', null, null);
            n_re := n_re + 1; continue;
          end if;
          txt := public._smm_bridge_text(p_ws); why := 'Bridge to the app (personal link)';
        else continue;                          /* the "what have you tried?" is still waiting to be sent */
        end if;
      else
        select * into op from public.smm_openers where id = r.opener_id;
        if not found then select * into op from public.smm_openers where workspace_id = p_ws and trigger = coalesce(r.trigger, 'dm') and enabled order by sort limit 1; end if;
        if not found then select * into op from public.smm_openers where workspace_id = p_ws and enabled order by sort limit 1; end if;
        if found then
          select x into f from jsonb_array_elements(op.followups) x where x ->> 'when' = cls and length(btrim(coalesce(x ->> 'text', ''))) > 0 limit 1;
          if f is null then select x into f from jsonb_array_elements(op.followups) x where x ->> 'when' = 'any' and length(btrim(coalesce(x ->> 'text', ''))) > 0 limit 1; end if;
          txt := f ->> 'text';
        end if;
      end if;
      if txt is null then continue; end if;
      perform public._smm_draft(p_ws, r.id, 'reply', public._smm_styled(st, txt), why, null, null);
      n_re := n_re + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'openers', n_op, 'replies', n_re, 'style', st);
end $$;

-- the follow-ups ask what holds them back from +200 Elo (new defaults; seeded texts nobody changed are brought along)
create or replace function public._lc138_fu() returns jsonb language sql immutable as $$
  select jsonb_build_array(
    jsonb_build_object('when', 'rating', 'text', 'Nice, that is a good level to build on. What is holding you back from gaining +200 Elo?'),
    jsonb_build_object('when', 'yes', 'text', 'Good to hear. What is holding you back from gaining +200 Elo?'),
    jsonb_build_object('when', 'question', 'text', 'Happy to help with that. Tell me first: what is holding you back from gaining +200 Elo?'),
    jsonb_build_object('when', 'no', 'text', 'No problem. If you ever want to know why you lose your games, just send me a message.'),
    jsonb_build_object('when', 'any', 'text', 'I hear you. What is holding you back from gaining +200 Elo?')) $$;

create or replace function public._smm_seed_openers(p_ws uuid) returns int language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); n int := 0; r record; fu jsonb := public._lc138_fu();
begin
  if (select kind from public.smm_workspaces where id = p_ws) is distinct from 'owner' then return 0; end if;
  for r in select * from (values ('follow', 'New follower', 'hey, thanks for the follow. How is your chess going?', 10),
      ('like', 'Post like', 'hey, thanks for the like. How is your chess going?', 20),
      ('comment', 'Any comment', 'hey, thanks for the comment. How is your chess going?', 30),
      ('story', 'Story reply', 'hey, thanks for the reply. How is your chess going?', 40),
      ('dm', 'First DM', 'hey, thanks for the message. How is your chess going?', 50)) v(tr, nm, tx, so) loop
    if not exists (select 1 from public.smm_openers where workspace_id = p_ws and trigger = r.tr) then
      insert into public.smm_openers(workspace_id, trigger, name, keywords, a_text, followups, enabled, sort)
        values (p_ws, r.tr, r.nm, '{}', public._smm_styled(st, r.tx),
          (select jsonb_agg(jsonb_build_object('when', x ->> 'when', 'text', public._smm_styled(st, x ->> 'text'))) from jsonb_array_elements(fu) x), true, r.so);
      n := n + 1;
    end if;
  end loop;
  if n > 0 then perform public._smm_log(p_ws, 'setting', null, n || ' default opener' || case when n = 1 then '' else 's' end || ' added (your own writing style)', jsonb_build_object('style', st)); end if;
  return n;
end $$;

-- the 9.96.0 follow-ups nobody changed get the +200 Elo question (compared without case, punctuation or spaces)
do $m$
declare o record; nf jsonb; x jsonb; old_t text; k text; changed boolean;
  old jsonb := '{"rating":"nice, that is a good level to build on. what is holding you back right now","yes":"good to hear. what is holding you back from the next step","question":"happy to help with that. tell me first: what is holding you back in your games right now","any":"i hear you. what is holding you back right now"}'::jsonb;
begin
  for o in select * from public.smm_openers where jsonb_typeof(followups) = 'array' loop
    nf := '[]'::jsonb; changed := false;
    for x in select * from jsonb_array_elements(o.followups) loop
      k := x ->> 'when'; old_t := regexp_replace(lower(btrim(coalesce(x ->> 'text', ''))), '[.!?\s]+$', '');
      if old ? k and old_t = old ->> k then
        nf := nf || jsonb_build_array(jsonb_build_object('when', k, 'text', public._smm_styled(public._smm_style(o.workspace_id),
          (select y ->> 'text' from jsonb_array_elements(public._lc138_fu()) y where y ->> 'when' = k))));
        changed := true;
      else nf := nf || jsonb_build_array(x); end if;
    end loop;
    if changed then update public.smm_openers set followups = nf, updated_at = now() where id = o.id; end if;
  end loop;
end $m$;

create or replace function public.smm_script_get(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'script', public._lc138_script(p_ws), 'custom', coalesce((select settings -> 'dm_script' from public.smm_workspaces where id = p_ws), '{}'::jsonb),
    'offer', public._smm_bridge_text(p_ws),
    'methods', jsonb_build_array('puzzles', 'videos', 'openings', 'play', 'courses', 'coach', 'engine', 'nothing', 'other'));
end $$;

create or replace function public.smm_script_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p ? 'on' then c := c || jsonb_build_object('on', coalesce((p ->> 'on')::boolean, true)); end if;
  foreach k in array array['tried', 'puzzles', 'videos', 'openings', 'play', 'courses', 'coach', 'engine', 'nothing', 'other'] loop
    if p ? k then
      if char_length(coalesce(p ->> k, '')) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long', 'field', k); end if;
      if btrim(coalesce(p ->> k, '')) = '' then c := c || jsonb_build_object(k, null);      /* empty = the default again */
      else c := c || jsonb_build_object(k, btrim(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'))); end if;
    end if;
  end loop;
  update public.smm_workspaces set settings = jsonb_set(settings, '{dm_script}', jsonb_strip_nulls(coalesce(settings -> 'dm_script', '{}'::jsonb) || c)) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'DM script saved (+200 Elo, what they tried, your answers)', c);
  return jsonb_build_object('ok', true, 'script', public._lc138_script(p_ws));
end $$;

-- ================= 2. the road in the app =================
create or replace function public._lc138_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'bonus_tokens', 10, 'bonus_minutes', 60,
    'wait_body', 'Great, that was your complete game review. I''m now building your personal training schedule and analysing your last 10 to 100 games. That takes a few minutes.' || chr(10) || 'Meanwhile, take the Pro Tour: I show you around the app, with my voice or you click through yourself, and the screen stays on the tour. Your schedule is ready when you''re back.',
    'plan_body', 'Your personal training schedule is ready, {name}: where you stand now, your mistakes with their Working Points, and what to do next.',
    'offer_body', 'You''ve seen your training schedule. What holds you back most right now: {weak}.' || chr(10) || 'Pro is built for exactly that: every course and level, 10 deep reviews a day, and a training schedule that updates after every game.' || chr(10) || 'Founding price: {price}, less than EUR 4 a week (a private coach costs EUR 80 for one hour).',
    'price_line', 'EUR 199.50 a year',
    'choice_body', 'No problem. Two other ways to start:' || chr(10) || '- My book (EUR 9.99): the whole story, every system (Triple-T, MSPC, Working Points) and how to use them in your own training, so you can trust the method first.' || chr(10) || '- The free trial of Pro, or keep the free version: train with the app first and decide later.',
    'book_label', 'Get the book · EUR 9.99', 'book_href', '/buy/ebook?src=dm_offer', 'pro_href', '/buy/pro?src=dm_offer',
    'bonus_body', 'Thank you for joining Pro, {name}. Your {tokens} bonus tokens are on your account.')
  || coalesce((select settings -> 'lc138' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

create or replace function public.lc138_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; k text; h text;
begin
  perform public._lc_require_admin();
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  if p ? 'on' then o := o || jsonb_build_object('on', coalesce((p ->> 'on')::boolean, true)); end if;
  if p ? 'bonus_tokens' then o := o || jsonb_build_object('bonus_tokens', greatest(0, least(100, coalesce((p ->> 'bonus_tokens')::int, 10)))); end if;
  if p ? 'bonus_minutes' then o := o || jsonb_build_object('bonus_minutes', greatest(5, least(1440, coalesce((p ->> 'bonus_minutes')::int, 60)))); end if;
  foreach k in array array['wait_body', 'plan_body', 'offer_body', 'choice_body', 'bonus_body', 'price_line', 'book_label'] loop
    if p ? k then
      if btrim(coalesce(p ->> k, '')) = '' then return jsonb_build_object('ok', false, 'error', 'empty', 'field', k); end if;
      if k ~ '_body$' and (p ->> k) ~* '(lifetime|for life|forever)' then return jsonb_build_object('ok', false, 'error', 'lifetime', 'field', k); end if;
      o := o || jsonb_build_object(k, left(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), case when k ~ '_body$' then 1500 else 60 end));
    end if;
  end loop;
  foreach k in array array['book_href', 'pro_href'] loop
    if p ? k then
      h := btrim(coalesce(p ->> k, ''));
      if h !~ '^(#[a-z0-9-]{1,40}|/[A-Za-z0-9/_?=&.-]{1,120}|https://[^\s<>"]{4,250})$' then return jsonb_build_object('ok', false, 'error', 'href', 'field', k); end if;
      o := o || jsonb_build_object(k, h);
    end if;
  end loop;
  insert into public.lc129_cfg(id, settings) values (1, '{}'::jsonb) on conflict (id) do nothing;
  update public.lc129_cfg set settings = jsonb_set(settings, '{lc138}', coalesce(settings -> 'lc138', '{}'::jsonb) || o), updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'cfg', public._lc138_cfg());
end $$;

create or replace function public._lc138_fill(p_body text, i public.lc126_invites, cfg jsonb) returns text language sql stable security definer set search_path = public as $$
  select public._lc126_fill(replace(replace(replace(replace(coalesce(p_body, ''),
    '{weak}', coalesce(nullif(i.weak, ''), 'the same kind of mistake coming back in your games')),
    '{price}', coalesce(cfg ->> 'price_line', 'EUR 199.50 a year')),
    '{tokens}', coalesce(cfg ->> 'bonus_tokens', '10')),
    '{minutes}', coalesce(cfg ->> 'bonus_minutes', '60')), split_part(coalesce(i.name, ''), ' ', 1), '{}'::jsonb) $$;

create or replace function public._lc138_state(i public.lc126_invites) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('now', now(), 'review_done', i.review_done_at is not null, 'tour_started', i.tour_started_at is not null, 'tour_done', i.tour_done_at is not null,
    'plan', i.plan_at is not null, 'plan_open', i.plan_open_at is not null, 'offer', i.offer_at is not null, 'offer_seen_at', i.offer_seen_at,
    'bonus_until', case when i.offer_seen_at is not null then i.offer_seen_at + make_interval(mins => coalesce((c ->> 'bonus_minutes')::int, 60)) end,
    'bonus_tokens', coalesce((c ->> 'bonus_tokens')::int, 10), 'bonus', i.bonus_at is not null, 'pro_click', i.pro_click_at is not null,
    'other', i.other_at is not null, 'choice', i.choice, 'claimed', i.claimed_uid is not null, 'paying', public._lc135_paying(i),
    'book_href', c ->> 'book_href', 'book_label', c ->> 'book_label', 'pro_href', c ->> 'pro_href', 'price_line', c ->> 'price_line', 'on', coalesce((c ->> 'on')::boolean, true))
  from (select public._lc138_cfg() c) x $$;

create or replace function public.lc138_state(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.lc126_invites;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  return jsonb_build_object('ok', true, 'state', public._lc138_state(i));
end $$;

create or replace function public.lc138_step(p_token text, p_event text, p_data jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; cfg jsonb := public._lc138_cfg(); d jsonb := coalesce(p_data, '{}'::jsonb); w text; posted text := null; v_on boolean;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  if coalesce(p_event, '') not in ('review_done', 'tour_done', 'plan_open', 'offer_seen', 'pro_click', 'other_offer', 'choice_book', 'choice_trial') then
    return jsonb_build_object('ok', false, 'error', 'event'); end if;
  if jsonb_typeof(d) <> 'object' then d := '{}'::jsonb; end if;
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  /* the same loop guard as LC135: at most 60 events an hour per link */
  if i.ev_at is not null and i.ev_at > now() - interval '1 hour' and i.ev_n >= 60 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  update public.lc126_invites set ev_n = case when ev_at is null or ev_at <= now() - interval '1 hour' then 1 else ev_n + 1 end,
    ev_at = case when ev_at is null or ev_at <= now() - interval '1 hour' then now() else ev_at end where token = p_token;
  v_on := coalesce((cfg ->> 'on')::boolean, true);

  if p_event = 'review_done' then
    update public.lc126_invites set review_done_at = coalesce(review_done_at, now()) where token = p_token;
    if v_on and i.review_done_at is null then
      if i.tour_done_at is null then
        perform public._lc129_deliver(p_token, 'schedule', public._lc138_fill(cfg ->> 'wait_body', i, cfg), jsonb_build_object('lc138', 'tour'), 'sent'); posted := 'tour';
      elsif i.plan_at is null then
        update public.lc126_invites set plan_at = now() where token = p_token;
        perform public._lc129_deliver(p_token, 'schedule', public._lc138_fill(cfg ->> 'plan_body', i, cfg), jsonb_build_object('lc138', 'plan'), 'sent'); posted := 'plan';
      end if;
    end if;
  elsif p_event = 'tour_done' then
    update public.lc126_invites set tour_started_at = coalesce(tour_started_at, now()), tour_done_at = coalesce(tour_done_at, now()) where token = p_token;
    if v_on and i.plan_at is null then
      update public.lc126_invites set plan_at = now() where token = p_token;
      perform public._lc129_deliver(p_token, 'schedule', public._lc138_fill(cfg ->> 'plan_body', i, cfg), jsonb_build_object('lc138', 'plan'), 'sent'); posted := 'plan';
    end if;
  elsif p_event = 'plan_open' then
    w := nullif(btrim(regexp_replace(left(coalesce(d ->> 'weak', ''), 90), '[\u0000-\u001f<>{}]', ' ', 'g')), '');
    update public.lc126_invites set plan_open_at = coalesce(plan_open_at, now()), weak = coalesce(weak, w) where token = p_token;
    select * into i from public.lc126_invites where token = p_token;
    if v_on and i.offer_at is null and not public._lc135_paying(i) then
      update public.lc126_invites set offer_at = now() where token = p_token;
      perform public._lc129_deliver(p_token, 'offer', public._lc138_fill(cfg ->> 'offer_body', i, cfg), jsonb_build_object('lc138', 'offer'), 'sent'); posted := 'offer';
      if i.lead_id is not null then
        begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'Opened the training schedule: the Pro offer is in the app', '{}'::jsonb); exception when others then null; end;
      end if;
    end if;
  elsif p_event = 'offer_seen' then
    /* the bonus clock starts the first time the offer is on screen, never before the offer exists */
    if i.offer_at is not null then update public.lc126_invites set offer_seen_at = coalesce(offer_seen_at, now()) where token = p_token; end if;
  elsif p_event = 'pro_click' then
    update public.lc126_invites set pro_click_at = coalesce(pro_click_at, now()) where token = p_token;
  elsif p_event = 'other_offer' then
    update public.lc126_invites set other_at = coalesce(other_at, now()), downsell_at = coalesce(downsell_at, now()) where token = p_token;
    if i.other_at is null then
      perform public._lc129_deliver(p_token, 'choice', public._lc138_fill(cfg ->> 'choice_body', i, cfg),
        jsonb_build_object('lc138', 'choice', 'book_href', cfg ->> 'book_href', 'book_label', cfg ->> 'book_label'), 'sent'); posted := 'choice';
    end if;
  elsif p_event in ('choice_book', 'choice_trial') then
    update public.lc126_invites set choice = coalesce(choice, replace(p_event, 'choice_', '')), choice_at = coalesce(choice_at, now()) where token = p_token;
  end if;
  select * into i from public.lc126_invites where token = p_token;
  return jsonb_build_object('ok', true, 'event', p_event, 'posted', posted, 'state', public._lc138_state(i),
    'messages', case when i.claimed_uid is null then public._lc129_thread(p_token) else '[]'::jsonb end);
end $$;

-- the bonus: a Pro payment by the e-mail they signed in with, inside the hour after the offer was first on screen
create or replace function public.lc138_bonus_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc138_cfg(); i public.lc126_invites; n int := 0; mins int; tok int; paid timestamptz;
begin
  mins := greatest(5, least(1440, coalesce((cfg ->> 'bonus_minutes')::int, 60))); tok := greatest(0, least(100, coalesce((cfg ->> 'bonus_tokens')::int, 10)));
  if tok = 0 or to_regclass('public.lc36_token_credits') is null then return jsonb_build_object('bonus', 0); end if;
  for i in select * from public.lc126_invites where offer_seen_at is not null and bonus_at is null and offer_seen_at > now() - interval '3 days'
      and coalesce(claimed_email, '') <> '' order by offer_seen_at limit 100 loop
    select min(s.at) into paid from public._lc137_sales() s
      where s.kind = 'pro' and s.email = lower(i.claimed_email) and s.at >= i.offer_seen_at and s.at <= i.offer_seen_at + make_interval(mins => mins);
    if paid is null then continue; end if;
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

-- the 9.99.0 check-in waits for the offer: checkin_delay_min after it was first seen, when they did not click anything
create or replace function public.lc135_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc135_cfg(); i public.lc126_invites; n int := 0; st text; dl int; on138 boolean := coalesce((public._lc138_cfg() ->> 'on')::boolean, true);
begin
  if not coalesce((cfg ->> 'checkin_on')::boolean, true) then return jsonb_build_object('checkin', 0); end if;
  dl := greatest(1, least(1440, coalesce((cfg ->> 'checkin_delay_min')::int, 15)));
  st := case when cfg ->> 'checkin_mode' = 'draft' then 'draft' else 'sent' end;
  for i in select v.* from public.lc126_invites v
      where v.checkin_at is null and v.downsell_at is null and v.choice_at is null and v.other_at is null and v.pro_click_at is null
        and (case when on138 then v.offer_seen_at else v.tour_done_at end) is not null
        and (case when on138 then v.offer_seen_at else v.tour_done_at end) <= now() - make_interval(mins => dl)
        and (case when on138 then v.offer_seen_at else v.tour_done_at end) > now() - interval '7 days'
        and not exists (select 1 from public.lc129_guest g where g.token = v.token and g.status = 'sent' and g.kind in ('chat', 'owner') and g.created_at > now() - interval '5 minutes')
        and not (v.claimed_uid is not null and exists (select 1 from public.lc72_msgs c where c.user_id = v.claimed_uid and c.kind = 'chat' and c.created_at > now() - interval '5 minutes'))
      order by coalesce(v.offer_seen_at, v.tour_done_at) limit 50 loop
    update public.lc126_invites set checkin_at = now() where token = i.token;
    if public._lc135_paying(i) then continue; end if;
    perform public._lc129_deliver(i.token, 'checkin', public._lc126_fill(cfg ->> 'checkin_body', split_part(i.name, ' ', 1), '{}'::jsonb), null, st);
    if i.lead_id is not null then
      begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, case when st = 'sent' then 'Check-in after the offer sent in the app' else 'Check-in after the offer ready to send (#dm-funnel)' end, '{}'::jsonb); exception when others then null; end;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('checkin', n);
end $$;

-- no second book offer after the choice
create or replace function public._lc135_downsell(p_token text) returns boolean language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; cfg jsonb := public._lc135_cfg();
begin
  select * into i from public.lc126_invites where token = p_token for update;
  if not found or i.downsell_at is not null or i.choice_at is not null or i.other_at is not null or not coalesce((cfg ->> 'downsell_on')::boolean, true) then return false; end if;
  if public._lc135_paying(i) then return false; end if;
  update public.lc126_invites set downsell_at = now() where token = p_token;
  perform public._lc129_deliver(p_token, 'downsell', public._lc126_fill(cfg ->> 'downsell_body', split_part(i.name, ' ', 1), '{}'::jsonb),
    jsonb_build_object('label', coalesce(nullif(cfg ->> 'downsell_label', ''), 'Get the book'), 'href', coalesce(nullif(cfg ->> 'downsell_href', ''), '/buy/ebook?src=dm_app')), 'sent');
  if i.lead_id is not null then
    begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'No budget / no interest: the book (EUR 9.99) was offered in the app', '{}'::jsonb); exception when others then null; end;
  end if;
  return true;
end $$;

-- owner (#dm-funnel): the whole road per link
create or replace function public.lc135_admin(p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dd int := greatest(1, least(365, coalesce(p_days, 30)));
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc135_cfg(), 'cfg138', public._lc138_cfg(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('token', v.token, 'lang', v.lang, 'tour_mode', v.tour_mode, 'tour_started_at', v.tour_started_at,
        'tour_done_at', v.tour_done_at, 'checkin_at', v.checkin_at, 'downsell_at', v.downsell_at, 'pro_click_at', v.pro_click_at, 'gift_at', v.gift_at,
        'review_done_at', v.review_done_at, 'plan_open_at', v.plan_open_at, 'offer_seen_at', v.offer_seen_at, 'other_at', v.other_at, 'choice', v.choice, 'bonus_at', v.bonus_at, 'weak', v.weak))
      from (select * from public.lc126_invites where coalesce(arrived_at, created_at) > now() - make_interval(days => dd) order by coalesce(arrived_at, created_at) desc limit 100) v), '[]'::jsonb),
    'totals', (select jsonb_build_object('arrived', count(*) filter (where arrived_at is not null), 'review_done', count(*) filter (where review_done_at is not null),
        'tour_started', count(*) filter (where tour_started_at is not null), 'tour_done', count(*) filter (where tour_done_at is not null), 'auto', count(*) filter (where tour_mode = 'auto'),
        'plan_open', count(*) filter (where plan_open_at is not null), 'offer_seen', count(*) filter (where offer_seen_at is not null), 'pro_click', count(*) filter (where pro_click_at is not null),
        'other', count(*) filter (where other_at is not null), 'book', count(*) filter (where choice = 'book'), 'trial', count(*) filter (where choice = 'trial'),
        'bonus', count(*) filter (where bonus_at is not null), 'checkin', count(*) filter (where checkin_at is not null), 'downsell', count(*) filter (where downsell_at is not null),
        'gift', count(*) filter (where gift_at is not null))
      from public.lc126_invites where coalesce(arrived_at, created_at) > now() - make_interval(days => dd)));
end $$;

-- ---------------- grants ----------------
do $g$ declare f text; begin
  foreach f in array array['public._lc138_script(uuid)', 'public._lc138_method(text)', 'public._lc138_rebuttal(uuid, text)', 'public._lc138_fu()', 'public._lc138_cfg()',
      'public._lc138_fill(text, public.lc126_invites, jsonb)', 'public._lc138_state(public.lc126_invites)', 'public.lc138_bonus_tick()', 'public._smm_bridge_text(uuid)',
      'public._smm_tg_bridge()', 'public._smm_open_drafts(uuid, int)', 'public._smm_seed_openers(uuid)', 'public.lc135_tick()', 'public._lc135_downsell(text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.smm_script_get(uuid)', 'public.smm_script_save(uuid, jsonb)', 'public.lc138_cfg_save(jsonb)', 'public.lc135_admin(integer)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
  foreach f in array array['public.lc138_step(text, text, jsonb)', 'public.lc138_state(text)'] loop
    execute 'revoke all on function ' || f || ' from public';
    execute 'grant execute on function ' || f || ' to anon, authenticated';
  end loop;
end $g$;

do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc138-bonus';
    perform cron.schedule('lc138-bonus', '*/5 * * * *', 'select public.lc138_bonus_tick()');
  end if;
end $c$;
