-- LC203 (build 9.139.0, 30 December 2026): one link for everybody, lanckrietchess.com/start (ManyChat on Instagram, the bio on TikTok, the text under a YouTube
-- video, or in a chat). Asked by Kyenzo on 30 December 2026: "ze voeren een getal in ... wat houd je tegen, ze krijgen keuze tussen alles waar we een free sample
-- voor hebben of een tekst vak waar ik op antwoord ... dan consumeren ze de free sample ... dan verkopen we de eerste maand en downsellen we de game review".
-- The page is learn.html (start mode). Additive and safe to run more than once; run after LC187, LC138 and LC164. Test: python3 tests/lc203_sql.test.py
--
--   1. lc203_starts     one row per device (30 days): the number, what holds them back, the lesson and its result, where they want to be, yes or no to the
--                       investment, how far they came with the payment. Their own words also stand in Kyenzo's DM in the app, as a message he can answer.
--   2. lc203_put        what the page sends (anon, device-bound, every value checked here)
--   3. _lc203_recap     the first message of the DM in the app says what they told him, so the talk goes on where the page stopped
--   4. lc203_admin      the owner's numbers per source, their own words, the latest people
--   5. lc203_tick       a yes without a payment after 10 minutes, and every sale: one message on his phone
--   6. lc203_mine       "On day 1 you gave your chess a 4. And now?": the first number of a signed-in member, and lc203_mark for the new one

create table if not exists public.lc203_starts (
  id uuid primary key default gen_random_uuid(),
  device text not null,
  token text not null default '',
  lead_id uuid,
  source text not null default '', name text not null default '', handle text not null default '',
  opened_at timestamptz not null default now(), last_at timestamptz not null default now(), calls int not null default 0, calls_at timestamptz not null default now(),
  score int check (score between 1 and 10), score_at timestamptz,
  struggle text not null default '' check (struggle in ('', 'think', 'openings', 'plans', 'endgames', 'review', 'time', 'other')), struggle_at timestamptz,
  words text not null default '', words_at timestamptz, reach text not null default '',
  kind text not null default '', done_at timestamptz, result text not null default '',
  goal int check (goal between 1 and 10),
  ask_at timestamptz, answer text not null default '' check (answer in ('', 'yes', 'no')), answer_at timestamptz,
  offer_at timestamptz, pay_at timestamptz, back_at timestamptz, review_at timestamptz);
create index if not exists lc203_starts_dev on public.lc203_starts (device, opened_at desc);
create index if not exists lc203_starts_token on public.lc203_starts (token) where token <> '';
create index if not exists lc203_starts_at on public.lc203_starts (opened_at desc);
alter table public.lc203_starts enable row level security;
revoke all on public.lc203_starts from public, anon, authenticated;

-- the same question later on (a member, on the page of his month): one mark a day
create table if not exists public.lc203_marks (
  uid uuid not null, day date not null default current_date, score int not null check (score between 1 and 10), at timestamptz not null default now(), primary key (uid, day));
alter table public.lc203_marks enable row level security;
revoke all on public.lc203_marks from public, anon, authenticated;

-- "Delete my account" and "Delete my data" take both along (lc164_list, read by _lc164_wipe)
insert into public.lc164_list (tbl, col, k, acct) values ('lc203_starts', 'token', 't', ''), ('lc203_starts', 'device', 'd', ''), ('lc203_marks', 'uid', 'u', '') on conflict do nothing;

create or replace function public._lc203_txt(p text, p_max int) returns text language sql immutable set search_path = public as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[<>\u0000-\u0008\u000b-\u001f]', ' ', 'g'), '[ \t]{2,}', ' ', 'g')), p_max) $$;
-- which place the link stood in, as the name of the platform the DM uses
create or replace function public._lc203_platform(p_src text) returns text language sql immutable set search_path = public as $$
  select case when p_src ~ '^(ig|insta|instagram|dm_ig)' then 'instagram' when p_src ~ '^(tt|tk|tiktok|dm_tt)' then 'tiktok' when p_src ~ '^(fb|facebook|messenger|dm_fb)' then 'messenger' else '' end $$;

-- what somebody told him, in one message: the first line of the DM in the app, so the talk goes on where the page stopped (once; it takes the place of the welcome)
create or replace function public._lc203_said(p_kind text) returns text language sql immutable set search_path = public as $$
  select case p_kind when 'think' then 'you blunder and miss things' when 'time' then 'you don''t have much time' when 'plans' then 'you have no plan after the opening'
    when 'openings' then 'you forget your openings' when 'endgames' then 'you throw away winning games' when 'review' then 'you don''t know why you lose' else '' end $$;
create or replace function public._lc203_recap(p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare r public.lc203_starts; b text;
begin
  select * into r from public.lc203_starts where id = p_id;
  if r.id is null or r.token = '' or r.score is null or exists (select 1 from public.lc129_guest where token = r.token and cta ? 'start') then return false; end if;
  b := 'Good to see you here' || case when r.name <> '' then ', ' || r.name else '' end || '. You gave your chess a ' || r.score || case when coalesce(r.goal, 0) > r.score then ' and you want a ' || r.goal else '' end
    || case when public._lc203_said(r.struggle) <> '' then ', and you told me ' || public._lc203_said(r.struggle) else '' end || '.'
    || case when r.done_at is not null and public._lc187_title(r.kind) <> '' then ' You finished my lesson “' || public._lc187_title(r.kind) || '”' || case when r.result <> '' then ': ' || r.result else '' end || '.' else '' end
    || case when r.review_at is not null then ' Now the same with your own games.' else '' end;
  b := replace(b, ' a 8', ' an 8');   /* a 4, but an 8 */
  update public.lc126_invites set arrived_at = coalesce(arrived_at, now()), welcome_at = coalesce(welcome_at, now()) where token = r.token and claimed_uid is null;
  if not found then return false; end if;
  insert into public.lc129_guest (token, from_owner, kind, status, body, cta) values (r.token, true, 'trigger', 'sent', b, jsonb_build_object('start', r.id::text) || case when r.done_at is not null then jsonb_build_object('lesson', r.kind) else '{}'::jsonb end);
  return true;
end $$;

create or replace function public.lc203_put(p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); r public.lc203_starts; i public.lc126_invites; j jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end;
  src text := left(regexp_replace(lower(coalesce(j ->> 'src', '')), '[^a-z0-9_-]', '', 'g'), 24); tok text := coalesce(j ->> 'tok', ''); nm text; ig text; w text; n int; s jsonb; k text := ''; ws uuid; ld uuid;
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if exists (select 1 from public.lc94_excluded where aid = dv) then return jsonb_build_object('ok', true, 'test', true, 'kind', public._lc187_kind(j ->> 'words')); end if;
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
  /* their username, on the way to the review: known in the conversation, and a person in the inbox (the same rule as every app link, LC136) */
  if j ? 'u' and r.token <> '' and coalesce(j ->> 'u', '') ~ '^[A-Za-z0-9_-]{2,30}$' then
    begin
      if exists (select 1 from public.lc126_invites where token = r.token and kind = 'general') then
        perform public.lc136_session(dv, 'start', public._lc203_platform(r.source), j ->> 'u', case when j ->> 'site' = 'lichess' then 'lichess' else 'chesscom' end, r.token);
        update public.lc203_starts x set lead_id = coalesce(x.lead_id, i2.lead_id) from public.lc126_invites i2 where x.id = r.id and i2.token = r.token;
      else update public.lc126_invites set username = j ->> 'u', site = case when j ->> 'site' = 'lichess' then 'lichess' else 'chesscom' end where token = r.token and claimed_uid is null and coalesce(username, '') = ''; end if;
    exception when others then raise notice 'lc203 name: %', sqlerrm; end;
  end if;
  if j ? 'review' or j ? 'pay' then perform public._lc203_recap(r.id); end if;
  /* the payment page was opened: LC139's one reminder reads this */
  if j ? 'pay' and r.token <> '' then update public.lc126_invites set pro_click_at = coalesce(pro_click_at, now()) where token = r.token; end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'token', nullif(r.token, ''), 'name', r.name, 'kind', k);
end $$;

-- ================= 4. the owner =================
-- did somebody of this row pay (the paid step of the funnel for the device, or a purchase on the person behind the link)
create or replace function public._lc203_paid(p public.lc203_starts) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.lc94_funnel f where f.aid = p.device and f.step = 'paid')
    or coalesce((select public._lc187_bought(i) from public.lc126_invites i where i.token = nullif(p.token, '')), false) $$;
create or replace function public.lc203_admin(p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(365, coalesce(p_days, 30))); f jsonb;
begin
  perform public._lc_require_admin();
  with x as (select y.*, public._lc203_paid(y) as paid, (select i.card_at from public.lc126_invites i where i.token = nullif(y.token, '')) as card_at from public.lc203_starts y
      where y.opened_at > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = y.device)),
    /* 'lesson' = the end of a lesson that was sent by itself: a line of its own, because those people never saw the first two questions */
    g as (select case when source = '' then 'other' else source end as src, x.* from x union all select 'all', x.* from x where source <> 'lesson')
  select jsonb_agg(j order by (j ->> 'opened')::int desc, j ->> 'src') into f from (
    select jsonb_build_object('src', src, 'opened', count(*), 'score', count(*) filter (where score is not null), 'struggle', count(*) filter (where struggle <> ''), 'done', count(*) filter (where done_at is not null),
      'ask', count(*) filter (where ask_at is not null), 'yes', count(*) filter (where answer = 'yes'), 'offer', count(*) filter (where offer_at is not null), 'pay', count(*) filter (where pay_at is not null),
      'review', count(*) filter (where review_at is not null), 'seen', count(*) filter (where card_at >= opened_at), 'paid', count(*) filter (where paid), 'avg', round(avg(score), 1)) as j
    from g group by src) z;
  return jsonb_build_object('ok', true, 'days', d, 'rows', coalesce(f, '[]'::jsonb),
    'why', coalesce((select jsonb_object_agg(struggle, n) from (select struggle, count(*) as n from public.lc203_starts y where struggle <> '' and opened_at > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) group by 1) q), '{}'::jsonb),
    'words', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'token', nullif(w.token, ''), 'who', coalesce(nullif(w.name, ''), nullif('@' || w.handle, '@'), 'Somebody'), 'handle', w.handle, 'reach', w.reach, 'src', w.source, 'words', w.words, 'at', w.words_at, 'score', w.score,
        'answered', exists (select 1 from public.lc129_guest g where g.token = nullif(w.token, '') and g.from_owner and g.kind = 'owner' and g.status = 'sent' and g.created_at > w.words_at)) order by w.words_at desc)
      from (select * from public.lc203_starts y where words <> '' and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by words_at desc limit 40) w), '[]'::jsonb),
    'last', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'token', nullif(w.token, ''), 'who', coalesce(nullif(w.name, ''), nullif('@' || w.handle, '@'), 'Somebody'), 'handle', w.handle, 'src', w.source, 'at', w.opened_at, 'score', w.score, 'goal', w.goal, 'struggle', w.struggle, 'kind', w.kind,
        'done', w.done_at is not null, 'result', w.result, 'answer', w.answer, 'offer', w.offer_at is not null, 'pay', w.pay_at is not null, 'back', w.back_at is not null, 'review', w.review_at is not null, 'paid', public._lc203_paid(w)) order by w.opened_at desc)
      from (select * from public.lc203_starts y where score is not null and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by opened_at desc limit 40) w), '[]'::jsonb));
end $$;

-- ================= 5. his phone, at the moment it matters =================
-- somebody said yes to the investment, saw the first month and did not pay within 10 minutes: one message on Kyenzo's phone, once. (On Instagram 82 % writes
-- back when the answer comes within 5 minutes.) A note of the kind 'road' with the reference 'start-<id>'; the list the push function reads (LC187) gives it its
-- own words, every other line is the same as in LC187
create or replace function public.lc203_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc203_starts; n int := 0;
begin
  for r in select y.* from public.lc203_starts y where y.answer = 'yes' and y.answer_at between now() - interval '12 hours' and now() - interval '10 minutes'
      and not exists (select 1 from public.lc187_notes z where z.k = 'road' and z.ref = 'start-' || y.id) and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by y.answer_at limit 40 loop
    if not public._lc187_awake() then exit; end if;
    if public._lc203_paid(r) then insert into public.lc187_notes (k, ref, at) values ('road', 'start-' || r.id, now() - interval '1 day') on conflict do nothing; continue; end if;
    if public._lc187_note('road', 'start-' || r.id, r.token, r.lead_id, 0, 'Not paid yet. ' || case when r.handle <> '' then 'Write to @' || r.handle || ' on Instagram now, that helps the most.' else 'Write in the chat now, that helps the most.' end) then n := n + 1; end if;
  end loop;
  return jsonb_build_object('ok', true, 'told', n, 'sales', public._lc203_sales_note());
end $$;
-- somebody paid, or started the free days: Kyenzo's phone, so he can say hello the same hour (a renewal too). Once per payment, never at night (then in the morning)
create or replace function public._lc203_sales_note() returns int language plpgsql security definer set search_path = public as $$
declare p record; n int := 0; what text;
begin
  if to_regprocedure('public._lc151_payments()') is null or not public._lc187_awake() then return 0; end if;
  for p in select x.*, s.token as tok, s.lead_id as ld, coalesce(nullif(nullif(split_part(btrim(coalesce(mb.name, '')), ' ', 1), 'Member'), ''), nullif(s.name, ''), nullif(left(split_part(x.email, '@', 1), 3), '') || '…', 'Somebody') as who
      from (select ref, email, device, product, cents, at from public._lc151_payments() where status = 'paid' and at > now() - interval '24 hours'
        union all select 'trial:' || tr.session_id, lower(coalesce(tr.email, '')), '', 'trial', 0, tr.started_at from public.lc73_trials tr where tr.started_at > now() - interval '24 hours' and not tr.cancelled) x
      left join auth.users u on lower(u.email) = x.email and x.email <> '' left join public.lc65_members mb on mb.user_id = u.id
      left join lateral (select y.name, y.token, y.lead_id from public.lc203_starts y where y.device = x.device and x.device <> '' order by y.opened_at desc limit 1) s on true
      where not public._lc139_admin_email(x.email) and not exists (select 1 from public.lc187_notes z where z.k = 'road' and z.ref = 'sale-' || x.ref) order by x.at limit 20 loop
    what := case p.product when 'trial' then ' started the free days of Pro' when 'pro' then case when p.ref like 'sub:renewal%' then ' stays another ' else ' bought a ' end || case when p.cents >= 15000 then 'year' else 'month' end || ' of Pro'
      when 'vip' then ' bought VIP' when 'book' then ' bought your book' when 'vault' then ' bought the Review Vault' when 'tokens' then ' bought tokens' when 'kids' then ' started Kids' else ' bought something' end;
    if public._lc187_note('road', 'sale-' || p.ref, coalesce(p.tok, ''), p.ld, p.cents, p.who || what || chr(10) || case when p.cents > 0 then '€' || to_char(p.cents / 100.0, 'FM999990.00') || '. ' else '' end
      || case when p.product in ('pro', 'vip', 'trial') then 'Say hello now, and ask what this month should do for them.' else 'Say thank you now, and ask what they want to get better at.' end) then n := n + 1; end if;
  end loop;
  return n;
exception when undefined_table or undefined_column or undefined_function then raise notice 'lc203 sales: %', sqlerrm; return n;
end $$;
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
      select n.at, case n.kk when 'drafts' then 'Written for you today. Read them, change what you want, and send.' when 'road' then 'Nothing bought yet. A message from you helps the most now.' when 'sale' then split_part(n.body, chr(10), 2) else n.body end, '', false,
          case n.kk when 'drafts' then n.n || case when n.n = 1 then ' message is' else ' messages are' end || ' ready to send' when 'road' then public._lc187_who(n.token, n.lead_id) || ' saw the schedule and the first month'
            when 'start' then public._lc187_who(n.token, n.lead_id) || ' said yes to the first month'
            when 'sale' then split_part(n.body, chr(10), 1)
            else public._lc187_who(n.token, n.lead_id) || ' finished your lesson' end, case n.kk when 'road' then '/app.html?src=push#dm-funnel' when 'start' then '/app.html?src=push#lesson-links' when 'sale' then '/app.html?src=push#coach-chat' else '/app.html?src=push#smm' end
        from (select z.*, case when z.k = 'road' and z.ref like 'start-%' then 'start' when z.k = 'road' and z.ref like 'sale-%' then 'sale' else z.k end as kk from public.lc187_notes z) n where s.owner and n.at > s.last_msg_at and n.at > now() - interval '12 hours'
    ) x(at, body, who, member, title, url) where x.at < now() - interval '20 seconds' order by x.at desc limit 1) m
  where s.messages order by m.at limit greatest(1, least(coalesce(p_limit, 50), 200)) $$;

-- ================= 6. the same question after some weeks =================
create or replace function public.lc203_mine() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); s record; m jsonb;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  select y.score, y.goal, y.struggle, y.score_at into s from public.lc203_starts y join public.lc126_invites i on i.token = y.token where i.claimed_uid = u and y.score is not null order by y.score_at limit 1;
  select jsonb_agg(jsonb_build_object('day', day, 'score', score) order by day) into m from public.lc203_marks where uid = u;
  return jsonb_build_object('ok', true, 'first', case when s.score is null then null else jsonb_build_object('score', s.score, 'goal', s.goal, 'struggle', s.struggle, 'at', s.score_at) end, 'marks', coalesce(m, '[]'::jsonb));
end $$;
create or replace function public.lc203_mark(p_score int) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  if p_score is null or p_score not between 1 and 10 then return jsonb_build_object('ok', false, 'error', 'bad_score'); end if;
  insert into public.lc203_marks (uid, score) values (u, p_score) on conflict (uid, day) do update set score = excluded.score, at = now();
  return public.lc203_mine();
end $$;

do $$ declare f text; begin
  foreach f in array array['public._lc203_txt(text, int)', 'public._lc203_platform(text)', 'public._lc203_said(text)', 'public._lc203_recap(uuid)', 'public._lc203_paid(public.lc203_starts)', 'public.lc203_tick()', 'public._lc203_sales_note()', 'public._lc187_msgs(int)'] loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['public.lc203_put(text, jsonb)'] loop execute 'revoke all on function ' || f || ' from public'; execute 'grant execute on function ' || f || ' to anon, authenticated'; end loop;
  foreach f in array array['public.lc203_admin(int)', 'public.lc203_mine()', 'public.lc203_mark(int)'] loop execute 'revoke all on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated'; end loop;
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('lc203-tick', '4-59/5 * * * *', 'select public.lc203_tick()'); end if;
end $$;
