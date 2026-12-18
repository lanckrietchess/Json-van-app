-- LC149 (9.114.0, asked by Kyenzo on 18 Dec 2026): student games without leaks, the Move of the day, friend requests.
-- 1. Student games: only a short list of PGN headers is kept (Termination, Tournament, ECOUrl and the like named the players or
--    led to them); the player is "Student" in every PGN. A name is shown ONLY at read time, ONLY when the student allows it NOW
--    (lc141_consent master + username) and ONLY next to a confirmed great or brilliant move. A mistake is always anonymous.
-- 2. Student game (long review) / student moment (Short) for the Creator Studio: lc149_student_game, lc149_moment_set,
--    lc149_review_send (Student reviews / Student moments in the Review Vault).
-- 3. Move of the day: one student move a day for every player (lc149_motd_get, anon), Kyenzo can pick it (lc149_motd_set).
-- 4. Friend requests between members, with brakes: 20 a day per sender, 10 new a day per receiver, 30 waiting at most,
--    a "no" holds 30 days, and everyone can switch requests off (lc149_friend_prefs).
-- Idempotent. Needs: lc141 (consent), lc147 (student games), lc126 (invites), lc65 (community members), rv_items, _lc_require_admin.

-- ================= 1. student games without leaks =================
create or replace function public._lc147_clean_pgn(p_pgn text, p_color text, p_name text) returns text language plpgsql immutable as $$
declare s text := left(coalesce(p_pgn, ''), 20000); mv text; hd text := ''; k text; v text;
begin
  -- the moves: everything after the header block, without comments (clocks, names in a comment)
  mv := regexp_replace(s, '^\s*(\[[^\]\n]*\]\s*)+', '');
  mv := regexp_replace(mv, '\{[^}]*\}', '', 'g');
  mv := btrim(regexp_replace(mv, '[ \t]+', ' ', 'g'));
  foreach k in array array['Date', 'Result', 'WhiteElo', 'BlackElo', 'TimeControl', 'ECO'] loop
    v := substring(s from '\[' || k || '\s+"([^"]*)"\]');
    if v is not null then hd := hd || '[' || k || ' "' || regexp_replace(v, '[^0-9A-Za-z.:+/*? -]', '', 'g') || '"]' || E'\n'; end if;
  end loop;
  -- p_name is ignored on purpose (9.114.0): a name is never written into the PGN, it is decided when it is shown
  return left('[White "' || case when p_color = 'w' then 'Student' else 'Opponent' end || '"]' || E'\n'
    || '[Black "' || case when p_color = 'b' then 'Student' else 'Opponent' end || '"]' || E'\n' || hd || E'\n' || mv, 20000);
end $$;

update public.lc147_games set pgn = public._lc147_clean_pgn(pgn, color, null)
  where pgn <> public._lc147_clean_pgn(pgn, color, null);
-- a stored username only stays while its owner allows it
update public.lc147_games g set username = null
  where g.username is not null and not exists (select 1 from public.lc141_consent c where c.device = g.device and c.master and c.username);

alter table public.lc147_moments add column if not exists cls text not null default '';
alter table public.lc147_moments add column if not exists confirmed_at timestamptz;
do $c$ begin
  if not exists (select 1 from pg_constraint where conname = 'lc147_moments_cls') then
    alter table public.lc147_moments add constraint lc147_moments_cls check (cls in ('', 'good', 'great', 'brilliant', 'bad'));
  end if;
end $c$;
alter table public.lc147_games add column if not exists reviewed_at timestamptz;

-- the name that may be shown for a game: only while the student allows it now
create or replace function public._lc149_name(p_game bigint) returns text language sql stable security definer set search_path = public as $$
  select case when c.master and c.username then
      (select n from (values (nullif(g.username, '')), (nullif(i.username, ''))) x(n) where n ~ '^[A-Za-z0-9_-]{2,30}$' limit 1) end
  from public.lc147_games g
  left join public.lc141_consent c on c.device = g.device
  left join public.lc126_invites i on i.token = g.token
  where g.id = p_game $$;
create or replace function public._lc149_uid(p_game bigint) returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(g.uid, i.claimed_uid) from public.lc147_games g left join public.lc126_invites i on i.token = g.token where g.id = p_game $$;
-- a name next to a moment: only a good move confirmed as great or brilliant
create or replace function public._lc149_moment_name(p_moment bigint) returns text language sql stable security definer set search_path = public as $$
  select case when m.kind = 'good' and m.cls in ('great', 'brilliant') then public._lc149_name(m.game_id) end
  from public.lc147_moments m where m.id = p_moment $$;

create or replace function public.lc147_pick(p_kind text, p_buyers_first boolean, p_exclude_used boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; nm text;
begin
  perform public._lc_require_admin();
  select * into r from (
    select m.*, g.pgn, g.color, g.rating, g.opening, g.site, g.result, g.played_at,
      public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer
    from public.lc147_moments m join public.lc147_games g on g.id = m.game_id
    where m.kind = case when p_kind = 'good' then 'good' else 'bad' end and not m.hidden
      and (not coalesce(p_exclude_used, true) or m.used_at is null)
    order by m.created_at desc limit 400) x
  order by case when coalesce(p_buyers_first, true) and x.buyer is not null then 0 else 1 end,
    case when x.kind = 'bad' then -x.loss else 0 end, random()
  limit 1;
  if r.id is null then return jsonb_build_object('ok', true, 'empty', true,
    'counts', (select jsonb_build_object('good', count(*) filter (where kind = 'good' and used_at is null and not hidden), 'bad', count(*) filter (where kind = 'bad' and used_at is null and not hidden)) from public.lc147_moments)); end if;
  -- a mistake never carries a name; a good move only when it is a confirmed great / brilliant AND the student allows it
  nm := case when r.kind = 'good' then public._lc149_name(r.game_id) end;
  return jsonb_build_object('ok', true, 'id', r.id, 'kind', r.kind, 'cls', r.cls, 'ply', r.ply, 'fen', r.fen, 'san', r.san, 'best', r.best, 'loss', r.loss, 'k', r.letter, 'phase', r.phase,
    'pgn', r.pgn, 'color', r.color, 'rating', r.rating, 'opening', r.opening,
    'name', case when r.cls in ('great', 'brilliant') then nm end,
    'name_ok', r.kind = 'good' and nm is not null, 'name_allowed', nm is not null,
    'site', r.site, 'result', r.result, 'played_at', r.played_at, 'buyer', r.buyer,
    'counts', (select jsonb_build_object('good', count(*) filter (where kind = 'good' and used_at is null and not hidden), 'bad', count(*) filter (where kind = 'bad' and used_at is null and not hidden)) from public.lc147_moments));
end $$;

-- the Studio's scan says what the move is (great / brilliant / an instructive good move / a mistake)
create or replace function public.lc149_moment_set(p_id bigint, p_cls text) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text;
begin
  perform public._lc_require_admin();
  if p_cls not in ('good', 'great', 'brilliant', 'bad') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select kind into k from public.lc147_moments where id = p_id;
  if k is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if (k = 'bad') <> (p_cls = 'bad') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  update public.lc147_moments set cls = p_cls, confirmed_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'name', public._lc149_moment_name(p_id));
end $$;

-- ================= 2. a whole student game for a long review =================
create or replace function public.lc149_student_game(p_buyers_first boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record;
begin
  perform public._lc_require_admin();
  select * into r from (
    select g.*, public._lc147_buyer(public._lc147_email(g.uid, g.token)) as buyer,
      (select count(*) from public.lc147_moments m where m.game_id = g.id and not m.hidden) as nm,
      (select coalesce(max(loss), 0) from public.lc147_moments m where m.game_id = g.id and m.kind = 'bad') as worst
    from public.lc147_games g where g.reviewed_at is null
    order by g.created_at desc limit 400) x
  where x.nm > 0
  order by case when coalesce(p_buyers_first, true) and x.buyer is not null then 0 else 1 end, x.worst desc, x.played_at desc nulls last
  limit 1;
  if r.id is null then return jsonb_build_object('ok', true, 'empty', true, 'waiting', 0); end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'pgn', r.pgn, 'color', r.color, 'rating', r.rating, 'opening', r.opening, 'result', r.result,
    'site', r.site, 'played_at', r.played_at, 'buyer', r.buyer, 'name', public._lc149_name(r.id),
    'key_plies', coalesce((select jsonb_agg(m.ply order by m.ply) from public.lc147_moments m where m.game_id = r.id and not m.hidden), '[]'::jsonb),
    'waiting', (select count(*) from public.lc147_games where reviewed_at is null));
end $$;

-- the finished review / Short: to the student (DM or coach chat) and into the Review Vault
create or replace function public.lc149_review_send(p_game bigint, p_moment bigint, p_url text, p_title text, p_note text, p_form text) returns jsonb language plpgsql security definer set search_path = public as $$
declare g record; m public.lc147_moments; b text; to_ text := 'none'; item bigint; ttl text; mom boolean := p_form = 'moment'; gid bigint := p_game;
begin
  perform public._lc_require_admin();
  if coalesce(p_url, '') !~ '^https://[A-Za-z0-9.-]+\.supabase\.co/storage/v1/object/public/lc147-videos/[A-Za-z0-9/_.-]{8,200}$'
     and coalesce(p_url, '') !~ '^https://(www\.)?(youtube\.com/(watch\?v=|live/|shorts/)|youtu\.be/)[A-Za-z0-9_-]{6,20}([?&][A-Za-z0-9_=&-]*)?$' then
    return jsonb_build_object('ok', false, 'error', 'bad_url'); end if;
  if p_moment is not null then
    select * into m from public.lc147_moments where id = p_moment;
    if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
    gid := m.game_id;
  end if;
  select * into g from public.lc147_games where id = gid;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  b := left(regexp_replace(coalesce(p_note, ''), '[\u0001-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500);
  if btrim(b) = '' then
    b := case when mom then 'I made a short video about one move from your game: what happened and how to think there. Watch it here.'
      else 'I reviewed one of your games on stream: your mistakes, what to think instead, and how to fix them. Watch it here.' end
      || E'\n\nMay I show your name with it in my content? Switch on "Use my chess username" in the bar at the top of this chat. If you leave it off, you stay anonymous.';
  end if;
  if g.token is not null then
    if public._lc129_deliver(g.token, 'owner', b, jsonb_build_object('video', p_url, 'label', case when mom then 'Watch the video' else 'Watch my review' end), 'sent') is not null then to_ := 'dm'; end if;
  elsif public._lc149_uid(gid) is not null then
    insert into public.lc72_msgs(user_id, from_owner, kind, body, cta)
      values (public._lc149_uid(gid), true, 'chat', b, jsonb_build_object('video', p_url, 'label', case when mom then 'Watch the video' else 'Watch my review' end));
    to_ := 'chat';
  end if;
  ttl := left(coalesce(nullif(btrim(p_title), ''), case when mom then 'Student moment' else 'Student review' end || coalesce(': ' || nullif(g.opening, ''), '') || coalesce(' (' || g.rating || ')', '')), 120);
  if to_regclass('public.rv_items') is not null then
    insert into public.rv_items(title, category, level, summary, video_url, pgn, visible, sort)
    values (ttl, case when mom then 'Student moments' else 'Student reviews' end,
      case when g.rating is null then '' when g.rating < 1000 then '0-1000' when g.rating < 1400 then '1000-1400' when g.rating < 1800 then '1400-1800' else '1800+' end,
      left(case when mom then coalesce(m.san, '') || case when m.kind = 'bad' and nullif(m.best, '') is not null then ' (better: ' || m.best || ')' else '' end
        else (select string_agg(x.san, ', ' order by x.ply) from public.lc147_moments x where x.game_id = gid and not x.hidden) end, 300),
      p_url, g.pgn, true, 0)
    returning id into item;
  end if;
  if mom then update public.lc147_moments set used_at = coalesce(used_at, now()) where id = p_moment;
  else update public.lc147_games set reviewed_at = coalesce(reviewed_at, now()) where id = gid;
       update public.lc147_moments set used_at = coalesce(used_at, now()) where game_id = gid; end if;
  return jsonb_build_object('ok', true, 'to', to_, 'item', item);
end $$;

-- ================= 3. the Move of the day =================
create table if not exists public.lc149_motd (
  day date primary key,
  moment_id bigint references public.lc147_moments(id) on delete set null,
  set_by text not null default 'auto' check (set_by in ('auto', 'owner')),
  created_at timestamptz not null default now());
alter table public.lc149_motd enable row level security;
revoke all on public.lc149_motd from public, anon, authenticated;

create or replace function public._lc149_motd_row(p_day date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record; nm text; u uuid;
begin
  select d.day, m.id, m.fen, m.san, m.ply, m.cls, m.phase, g.rating, g.opening, g.color, m.game_id into r
    from public.lc149_motd d join public.lc147_moments m on m.id = d.moment_id join public.lc147_games g on g.id = m.game_id
    where d.day = p_day and not m.hidden;
  if r.id is null then return null; end if;
  nm := public._lc149_moment_name(r.id);
  u := public._lc149_uid(r.game_id);
  return jsonb_build_object('ok', true, 'day', r.day, 'fen', r.fen, 'san', r.san, 'cls', r.cls, 'phase', r.phase, 'rating', r.rating, 'opening', r.opening,
    'name', nm, 'can_friend', nm is not null and u is not null and coalesce((select allow from public.lc149_friend_prefs where uid = u), true),
    'mine', u is not null and u = auth.uid());
end $$;

create or replace function public.lc149_motd_get() returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'UTC')::date; o jsonb; pick bigint;
begin
  o := public._lc149_motd_row(d);
  if o is not null then return o; end if;
  -- no pick for today: a student move the Studio's Stockfish check confirmed as brilliant (first) or great, not shown before.
  -- An unchecked "good" move is never picked by itself: in a lost position almost every move is "the engine's move".
  select m.id into pick from public.lc147_moments m
    where m.kind = 'good' and not m.hidden and m.cls in ('brilliant', 'great') and m.fen ~ '^[1-8pnbrqkPNBRQK/]+ [wb] ' and nullif(m.san, '') is not null
      and not exists (select 1 from public.lc149_motd x where x.moment_id = m.id)
    order by case m.cls when 'brilliant' then 0 else 1 end, random() limit 1;
  if pick is null then return jsonb_build_object('ok', true, 'empty', true); end if;
  insert into public.lc149_motd(day, moment_id, set_by) values (d, pick, 'auto') on conflict (day) do nothing;
  return coalesce(public._lc149_motd_row(d), jsonb_build_object('ok', true, 'empty', true));
end $$;

-- Kyenzo picks a move: the first day from today without a pick of his own (an automatic pick of a later day gives way)
create or replace function public.lc149_motd_set(p_moment bigint, p_cls text) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text; d date := (now() at time zone 'UTC')::date;
begin
  perform public._lc_require_admin();
  select kind into k from public.lc147_moments where id = p_moment and not hidden;
  if k is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if k <> 'good' then return jsonb_build_object('ok', false, 'error', 'only_good_moves'); end if;
  if p_cls in ('good', 'great', 'brilliant') then update public.lc147_moments set cls = p_cls, confirmed_at = coalesce(confirmed_at, now()) where id = p_moment; end if;
  if exists (select 1 from public.lc149_motd where moment_id = p_moment and set_by = 'owner' and day >= d) then
    return jsonb_build_object('ok', true, 'day', (select min(day) from public.lc149_motd where moment_id = p_moment and day >= d), 'name', public._lc149_moment_name(p_moment), 'already', true); end if;
  -- today is free only when nobody saw an automatic pick yet: keep today's automatic move, start tomorrow
  if exists (select 1 from public.lc149_motd where day = d) then d := d + 1; end if;
  while exists (select 1 from public.lc149_motd where day = d and set_by = 'owner') loop d := d + 1; end loop;
  insert into public.lc149_motd(day, moment_id, set_by) values (d, p_moment, 'owner')
    on conflict (day) do update set moment_id = excluded.moment_id, set_by = 'owner', created_at = now();
  return jsonb_build_object('ok', true, 'day', d, 'name', public._lc149_moment_name(p_moment));
end $$;

-- the student moves the Studio has not checked yet (Kyenzo's "Check student moves": Stockfish on his device classifies them)
create or replace function public.lc149_unchecked(p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true,
    'waiting', (select count(*) from public.lc147_moments where kind = 'good' and not hidden and cls = ''),
    'checked', (select count(*) from public.lc147_moments where kind = 'good' and not hidden and cls in ('great', 'brilliant')),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'ply', x.ply, 'san', x.san, 'pgn', x.pgn, 'color', x.color) order by x.created_at desc)
      from (select m.id, m.ply, m.san, m.created_at, g.pgn, g.color from public.lc147_moments m join public.lc147_games g on g.id = m.game_id
            where m.kind = 'good' and not m.hidden and m.cls = '' order by m.created_at desc limit greatest(1, least(coalesce(p_limit, 8), 30))) x), '[]'::jsonb));
end $$;

-- ================= 4. friend requests with brakes =================
create table if not exists public.lc149_friends (
  a uuid not null,
  b uuid not null,
  requester uuid not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  via text not null default '' check (char_length(via) <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b));
create index if not exists lc149_friends_b on public.lc149_friends(b, status);
create index if not exists lc149_friends_req on public.lc149_friends(requester, created_at);
alter table public.lc149_friends enable row level security;
revoke all on public.lc149_friends from public, anon, authenticated;

create table if not exists public.lc149_friend_prefs (
  uid uuid primary key,
  allow boolean not null default true,
  updated_at timestamptz not null default now());
alter table public.lc149_friend_prefs enable row level security;
revoke all on public.lc149_friend_prefs from public, anon, authenticated;

create or replace function public._lc149_request(p_from uuid, p_to uuid, p_via text) returns jsonb language plpgsql security definer set search_path = public as $$
declare lo uuid := least(p_from, p_to); hi uuid := greatest(p_from, p_to); f public.lc149_friends; n int;
begin
  if p_from is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_to is null or p_to = p_from then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if not exists (select 1 from auth.users where id = p_to) then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select * into f from public.lc149_friends where a = lo and b = hi;
  if found then
    if f.status = 'accepted' then return jsonb_build_object('ok', true, 'status', 'friends'); end if;
    if f.status = 'pending' and f.requester = p_from then return jsonb_build_object('ok', true, 'status', 'pending'); end if;
    -- they asked me first: my request is a yes
    if f.status = 'pending' and f.requester = p_to then
      update public.lc149_friends set status = 'accepted', updated_at = now() where a = lo and b = hi;
      return jsonb_build_object('ok', true, 'status', 'friends'); end if;
    if f.status = 'declined' and f.requester = p_from and f.updated_at > now() - interval '30 days' then
      return jsonb_build_object('ok', false, 'error', 'declined'); end if;
  end if;
  if not coalesce((select allow from public.lc149_friend_prefs where uid = p_to), true) then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  select count(*) into n from public.lc149_friends where requester = p_from and created_at > now() - interval '1 day';
  if n >= 20 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  select count(*) into n from public.lc149_friends where (a = p_to or b = p_to) and requester <> p_to and created_at > now() - interval '1 day';
  if n >= 10 then return jsonb_build_object('ok', false, 'error', 'busy'); end if;
  select count(*) into n from public.lc149_friends where (a = p_to or b = p_to) and requester <> p_to and status = 'pending';
  if n >= 30 then return jsonb_build_object('ok', false, 'error', 'busy'); end if;
  insert into public.lc65_members(user_id, name) values (p_from, 'Member') on conflict (user_id) do nothing;
  insert into public.lc149_friends(a, b, requester, status, via) values (lo, hi, p_from, 'pending', left(coalesce(p_via, ''), 20))
    on conflict (a, b) do update set requester = p_from, status = 'pending', via = excluded.via, created_at = now(), updated_at = now();
  return jsonb_build_object('ok', true, 'status', 'pending');
end $$;

create or replace function public.lc149_friend_request(p_to uuid, p_via text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return public._lc149_request(auth.uid(), p_to, coalesce(nullif(p_via, ''), 'app'));
end $$;

-- a friend request to today's Move of the day player: only when their name is shown (they allowed it), never by an uid in the page
create or replace function public.lc149_friend_request_motd(p_day date) returns jsonb language plpgsql security definer set search_path = public as $$
declare mid bigint; u uuid;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select moment_id into mid from public.lc149_motd where day = p_day and day >= (now() at time zone 'UTC')::date - 7;
  if mid is null or public._lc149_moment_name(mid) is null then return jsonb_build_object('ok', false, 'error', 'anonymous'); end if;
  select public._lc149_uid(game_id) into u from public.lc147_moments where id = mid;
  if u is null then return jsonb_build_object('ok', false, 'error', 'no_account'); end if;
  return public._lc149_request(auth.uid(), u, 'motd');
end $$;

create or replace function public.lc149_friend_answer(p_other uuid, p_accept boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  update public.lc149_friends set status = case when coalesce(p_accept, false) then 'accepted' else 'declined' end, updated_at = now()
    where a = least(me, p_other) and b = greatest(me, p_other) and status = 'pending' and requester = p_other;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if coalesce(p_accept, false) then insert into public.lc65_members(user_id, name) values (me, 'Member') on conflict (user_id) do nothing; end if;
  return jsonb_build_object('ok', true, 'status', case when coalesce(p_accept, false) then 'friends' else 'declined' end);
end $$;

create or replace function public.lc149_friend_remove(p_other uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  delete from public.lc149_friends where a = least(me, p_other) and b = greatest(me, p_other) and (status = 'accepted' or requester = me);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc149_friend_prefs_set(p_allow boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  insert into public.lc149_friend_prefs(uid, allow) values (auth.uid(), coalesce(p_allow, true))
    on conflict (uid) do update set allow = excluded.allow, updated_at = now();
  return jsonb_build_object('ok', true, 'allow', coalesce(p_allow, true));
end $$;

create or replace function public.lc149_friends_get() returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  return jsonb_build_object('ok', true,
    'allow', coalesce((select allow from public.lc149_friend_prefs where uid = me), true),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('uid', o, 'name', coalesce(mb.name, 'Member'), 'since', f.updated_at) order by f.updated_at desc)
      from (select case when a = me then b else a end o, updated_at from public.lc149_friends where (a = me or b = me) and status = 'accepted') f
      left join public.lc65_members mb on mb.user_id = f.o), '[]'::jsonb),
    'incoming', coalesce((select jsonb_agg(jsonb_build_object('uid', f.requester, 'name', coalesce(mb.name, 'Member'), 'via', f.via, 'at', f.created_at) order by f.created_at desc)
      from public.lc149_friends f left join public.lc65_members mb on mb.user_id = f.requester
      where (f.a = me or f.b = me) and f.status = 'pending' and f.requester <> me), '[]'::jsonb),
    'outgoing', (select count(*) from public.lc149_friends where requester = me and status = 'pending'));
end $$;

-- ================= grants =================
revoke all on function public._lc149_name(bigint), public._lc149_uid(bigint), public._lc149_moment_name(bigint), public._lc149_motd_row(date),
  public._lc149_request(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.lc149_moment_set(bigint, text), public.lc149_student_game(boolean), public.lc149_review_send(bigint, bigint, text, text, text, text),
  public.lc149_motd_set(bigint, text), public.lc149_motd_get(), public.lc149_unchecked(int), public.lc149_friend_request(uuid, text), public.lc149_friend_request_motd(date),
  public.lc149_friend_answer(uuid, boolean), public.lc149_friend_remove(uuid), public.lc149_friend_prefs_set(boolean), public.lc149_friends_get() from public, anon;
grant execute on function public.lc149_motd_get() to anon, authenticated;
grant execute on function public.lc149_moment_set(bigint, text), public.lc149_student_game(boolean), public.lc149_unchecked(int), public.lc149_review_send(bigint, bigint, text, text, text, text),
  public.lc149_motd_set(bigint, text), public.lc149_friend_request(uuid, text), public.lc149_friend_request_motd(date),
  public.lc149_friend_answer(uuid, boolean), public.lc149_friend_remove(uuid), public.lc149_friend_prefs_set(boolean), public.lc149_friends_get() to authenticated;
