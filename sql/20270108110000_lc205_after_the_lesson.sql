-- LC205 (9.140.0, asked by Kyenzo on 1 Jan 2027). What comes after the lesson on /start, and two ways to come back to it:
--   1. did it help ("gewoon even verifieren of ze hier effectief waarde uit hebben beleefd"): yes / no with one sentence, and which way to pay they picked
--   2. the day after the lesson one message in the DM (and a draft for somebody he knows from Instagram): what they said they would do, did they do it?
--   3. a reminder people set themselves ("mensen kunnen een herinnering instellen in de DM's"): next week, the 1st of the month or a day they pick
--   4. "Buy it for me": a link somebody sends to a parent, a partner or a friend; the gift goes straight to who asked
--   5. lifetime access (LC204) as a gift; 6. his own hello video instead of an automatic text
-- Additive, runs twice without harm. Run after 20270108100000_lc204_lifetime.sql. Test: python3 tests/lc205_sql.test.py

alter table public.lc203_starts add column if not exists took text not null default '', add column if not exists took_at timestamptz, add column if not exists took_text text not null default '', add column if not exists took_ok boolean not null default false,
  add column if not exists way text not null default '', add column if not exists day_at timestamptz;

create table if not exists public.lc205_reminders (
  id bigserial primary key, device text not null, token text not null default '', uid uuid, email text not null default '', what text not null default 'pro' check (what in ('pro', 'train')),
  at date not null, made_at timestamptz not null default now(), sent_at timestamptz, off_at timestamptz);
create unique index if not exists lc205_rem_one on public.lc205_reminders (device, what) where sent_at is null and off_at is null;
create index if not exists lc205_rem_due on public.lc205_reminders (at) where sent_at is null and off_at is null;
create table if not exists public.lc205_wishes (
  id bigserial primary key, code text not null unique check (code ~ '^[2-9A-HJKMNP-Z]{10}$'), device text not null, token text not null default '', uid uuid, name text not null, plan text not null default 'life' check (plan in ('life', 'year', 'month')),
  note text not null default '', made_at timestamptz not null default now(), seen_at timestamptz, seen int not null default 0, given_at timestamptz, told_at timestamptz, gift_id bigint);
create index if not exists lc205_wish_dev on public.lc205_wishes (device, made_at desc);
alter table public.lc205_reminders enable row level security; alter table public.lc205_wishes enable row level security;
revoke all on public.lc205_reminders, public.lc205_wishes from public, anon, authenticated;
-- "Delete my account" (LC164) takes both along
do $$ begin
  if to_regclass('public.lc164_list') is not null then
    insert into public.lc164_list (tbl, col, k, acct) values ('lc205_reminders', 'uid', 'u', ''), ('lc205_reminders', 'email', 'e', ''), ('lc205_reminders', 'token', 't', ''), ('lc205_reminders', 'device', 'd', 'uid'),
      ('lc205_wishes', 'uid', 'u', ''), ('lc205_wishes', 'token', 't', ''), ('lc205_wishes', 'device', 'd', 'uid') on conflict do nothing;
  end if;
end $$;

-- ================= the settings =================
create or replace function public._lc205_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select '{"day_on": true, "hello_on": true, "hello_video": "", "hello_poster": ""}'::jsonb || coalesce((select settings -> 'lc205' from public.lc129_cfg limit 1), '{}'::jsonb) $$;
create or replace function public._lc205_hello() returns jsonb language sql stable security definer set search_path = public as $$
  select case when coalesce((c ->> 'hello_on')::boolean, true) and coalesce(c ->> 'hello_video', '') <> '' then jsonb_build_object('v', c ->> 'hello_video', 'p', coalesce(c ->> 'hello_poster', '')) end from (select public._lc205_cfg() as c) x $$;
create or replace function public.lc205_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb; k text; v text; ok constant text := '^https://[a-z0-9]{10,40}\.supabase\.co/storage/v1/object/public/lc147-videos/[A-Za-z0-9._/-]{3,200}$';
begin
  perform public._lc_require_admin();
  select coalesce(settings -> 'lc205', '{}'::jsonb) into c from public.lc129_cfg limit 1; c := coalesce(c, '{}'::jsonb);
  foreach k in array array['day_on', 'hello_on'] loop if jsonb_typeof(p -> k) = 'boolean' then c := c || jsonb_build_object(k, p -> k); end if; end loop;
  foreach k in array array['hello_video', 'hello_poster'] loop if p ? k then v := btrim(coalesce(p ->> k, '')); if v <> '' and v !~ ok then return jsonb_build_object('ok', false, 'error', 'bad_address'); end if; c := c || jsonb_build_object(k, v); end if; end loop;
  update public.lc129_cfg set settings = coalesce(settings, '{}'::jsonb) || jsonb_build_object('lc205', c);
  return jsonb_build_object('ok', true, 'cfg', public._lc205_cfg());
end $$;
-- his hello video stands on the welcome in the DM too
create or replace function public._lc205_tg_hello() returns trigger language plpgsql security definer set search_path = public as $$
declare h jsonb;
begin
  if new.kind = 'welcome' and new.from_owner then h := public._lc205_hello(); if h is not null then new.cta := coalesce(new.cta, '{}'::jsonb) || jsonb_build_object('video', h ->> 'v'); end if; end if;
  return new;
exception when others then return new; end $$;
drop trigger if exists lc205_guest_hello on public.lc129_guest;
create trigger lc205_guest_hello before insert on public.lc129_guest for each row execute function public._lc205_tg_hello();

-- ================= 1. the answers (lc203_put of 9.139.0 with these lines more) =================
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
  if j ? 'review' or j ? 'pay' then perform public._lc203_recap(r.id); end if;
  /* the payment page was opened: LC139's one reminder reads this */
  if j ? 'pay' and r.token <> '' then update public.lc126_invites set pro_click_at = coalesce(pro_click_at, now()) where token = r.token; end if;
  return jsonb_build_object('ok', true, 'id', r.id, 'token', nullif(r.token, ''), 'name', r.name, 'kind', k, 'hello', public._lc205_hello());
end $$;

-- ================= 2. the day after =================
create or replace function public.lc205_day_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc203_starts; i public.lc126_invites; ld record; ws uuid; nm text; said text; body text; n int := 0; dr int := 0; h int := extract(hour from now() at time zone 'Europe/Brussels');
begin
  if h < 10 or h > 21 or coalesce((public._lc205_cfg() ->> 'day_on')::boolean, true) is not true then return jsonb_build_object('off', true); end if;
  select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
  for r in select y.* from public.lc203_starts y where y.done_at between now() - interval '72 hours' and now() - interval '20 hours' and y.day_at is null and y.token <> ''
      and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by y.done_at limit 200 loop
    select * into i from public.lc126_invites where token = r.token; if not found then continue; end if;
    /* somebody who had a review gets the messages about that game (LC187), who paid gets Kyenzo himself, and a no is a no */
    if i.card_at is not null or public._lc203_paid(r) or exists (select 1 from public.lc129_guest g where g.token = r.token and not g.from_owner and g.kind = 'chat' and g.body ~* public._lc135_no_rx()) then
      update public.lc203_starts set day_at = now() where id = r.id; continue; end if;
    /* never in the middle of a conversation */
    if exists (select 1 from public.lc129_guest g where g.token = r.token and g.status = 'sent' and g.kind in ('chat', 'owner') and g.created_at > now() - interval '12 hours') then continue; end if;
    update public.lc203_starts set day_at = now() where id = r.id;
    nm := coalesce(nullif(r.name, ''), nullif(split_part(coalesce(i.name, ''), ' ', 1), ''), ''); if nm like '@%' then nm := ''; end if;
    said := btrim(r.took_text, ' ."“”');
    body := 'Hey' || case when nm <> '' then ' ' || nm else '' end || ', ' || case
      when r.took = 'yes' and char_length(said) >= 8 then 'yesterday you wrote what you would do in your next game: “' || said || '”. Did you do it? Tell me here how it went.'
      when r.took = 'no' then 'yesterday’s lesson was not what you needed. Your own game always is: type your Chess.com or Lichess username here, and I show you the one move that lost your last game. Free.'
      else 'yesterday you did my lesson' || case when public._lc187_title(r.kind) <> '' then ' “' || public._lc187_title(r.kind) || '”' else '' end || '. Did you use it in a game? Tell me here how it went.' end;
    perform public._lc129_deliver(r.token, 'schedule', body, null, 'sent'); n := n + 1;
    if i.lead_id is not null then
      select l.id, l.source, l.outcome, l.last_in_at, l.last_out_at into ld from public.smm_leads l where l.id = i.lead_id and l.workspace_id = ws;
      if ld.id is not null and ld.source is distinct from 'app_link' and ld.outcome is null and ld.last_in_at is not null and coalesce(greatest(ld.last_in_at, ld.last_out_at), '-infinity') < now() - interval '18 hours' then
        perform public._smm_draft(ws, i.lead_id, 'follow_up', public._smm_styled(public._smm_style(ws), 'Hey' || case when nm <> '' then ' ' || nm else '' end || ', ' || case when r.took = 'yes' and char_length(said) >= 8 then 'you said you would do this in your next game: “' || said || '”. How did it go?' else 'did you use the lesson in a game already? How did it go?' end), 'The day after the lesson', null, null); dr := dr + 1;
      end if;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'sent', n, 'drafts', dr);
end $$;

-- ================= 3. a reminder they set themselves =================
-- p = {what: pro | train, when: week | first | YYYY-MM-DD, email (only when they type it), off}. Without 'when' it only says what is set. The address is wiped once the mail is on its way.
create or replace function public.lc205_remind(p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); j jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end; w text := case when j ->> 'what' = 'train' then 'train' else 'pro' end; d date; t date := (now() at time zone 'Europe/Brussels')::date; u uuid := auth.uid(); tk text := ''; m text := lower(btrim(coalesce(j ->> 'email', ''))); r public.lc205_reminders; rdy boolean := coalesce((select ready from public.lc170_cfg where id = 1), false);
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if coalesce(j ->> 'when', '') <> '' then
    if not public.lc7_rate_ok('lc205_remind', dv, 20, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
    if m <> '' and not public._lc171_mail_ok(m) then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
    d := case when j ->> 'when' = 'week' then t + 7 when j ->> 'when' = 'first' then (date_trunc('month', t) + interval '1 month')::date end;
    if d is null and j ->> 'when' ~ '^20[0-9]{2}-[01][0-9]-[0-3][0-9]$' then begin d := (j ->> 'when')::date; exception when others then d := null; end; end if;
    if d is null or d <= t or d > t + 200 then return jsonb_build_object('ok', false, 'error', 'bad_day'); end if;
    /* their own conversation: of this device, or of this account */
    select token into tk from public.lc126_invites where (token = coalesce(j ->> 'tok', '') and (opened_device = dv or (u is not null and claimed_uid = u))) limit 1;
    if coalesce(tk, '') = '' then select token into tk from public.lc203_starts where device = dv and token <> '' order by opened_at desc limit 1; end if;
    if u is null and m = '' and coalesce(tk, '') = '' then return jsonb_build_object('ok', false, 'error', 'where'); end if;   /* nowhere to say it: the page asks for an address */
    if exists (select 1 from public.lc94_excluded where aid = dv) then return jsonb_build_object('ok', true, 'test', true, 'at', d, 'mail', rdy); end if;
    update public.lc205_reminders set at = d, token = coalesce(nullif(tk, ''), token), uid = coalesce(u, uid), email = case when m <> '' then m else email end where device = dv and what = w and sent_at is null and off_at is null returning * into r;
    if r.id is null then insert into public.lc205_reminders (device, token, uid, email, what, at) values (dv, coalesce(tk, ''), u, m, w, d) returning * into r; end if;
  else
    if coalesce(j ->> 'off', '') = 'true' then update public.lc205_reminders set off_at = now(), email = '' where (device = dv or (u is not null and uid = u)) and what = w and sent_at is null and off_at is null; return jsonb_build_object('ok', true, 'at', null); end if;
    select * into r from public.lc205_reminders where (device = dv or (u is not null and uid = u)) and what = w and sent_at is null and off_at is null order by made_at desc limit 1;
  end if;
  return jsonb_build_object('ok', true, 'at', r.at, 'email', r.email <> '', 'mail', rdy);
end $$;
create or replace function public.lc205_remind_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare x public.lc205_reminders; i public.lc126_invites; ld record; ws uuid; n int := 0; has boolean; lf jsonb; mo jsonb; pr text := ''; body text; nm text; cta jsonb; h int := extract(hour from now() at time zone 'Europe/Brussels'); eur text;
begin
  if h < 9 or h > 21 then return jsonb_build_object('ok', true, 'sent', 0); end if;
  select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
  lf := public._lc204_offer(''); begin mo := public._lc155_offer(''); exception when others then mo := null; end;
  if lf ->> 'why' in ('ok', 'sign_in') then pr := ' Lifetime access is €' || to_char((lf ->> 'full_cents')::int / 100.0, 'FM999990') || ' once'; end if;
  if mo ->> 'why' <> 'off' and coalesce((mo ->> 'first_cents')::int, 0) > 0 then eur := to_char((mo ->> 'first_cents')::int / 100.0, 'FM999990.00'); pr := case when pr <> '' then pr || ', or you start with one month for €' || eur else ' The first month is €' || eur end; end if;
  if pr <> '' then pr := pr || '. In the first 14 days you can get every euro back.'; end if;
  for x in select * from public.lc205_reminders where sent_at is null and off_at is null and at <= (now() at time zone 'Europe/Brussels')::date order by at, id limit 200 for update skip locked loop
    i := null; select * into i from public.lc126_invites where token = nullif(x.token, '');
    has := exists (select 1 from public.licenses l where l.tier >= 2 and coalesce(l.revoked, false) = false and (l.expires_at is null or l.expires_at > now()) and lower(l.email) in (select lower(email) from auth.users where id = coalesce(x.uid, i.claimed_uid) union select nullif(x.email, '')));
    update public.lc205_reminders set sent_at = now(), email = '' where id = x.id;
    if (x.what = 'pro' and has) or exists (select 1 from public.lc94_excluded e where e.aid = x.device) then continue; end if;
    nm := coalesce(nullif(split_part(coalesce(i.name, ''), ' ', 1), ''), ''); if nm like '@%' then nm := ''; end if;
    body := 'Hey' || case when nm <> '' then ' ' || nm else '' end || ', you asked me to come back to you today. ' || case when x.what = 'train' then 'Time for your training: one lost game, one step. Ready?' else 'Do you still want to get better at chess this year?' || pr || ' And if now is not the moment either, just tell me.' end;
    cta := case when x.what = 'train' then jsonb_build_object('label', 'Open my training', 'href', '#system') when lf ->> 'why' in ('ok', 'sign_in') then jsonb_build_object('label', 'See both', 'href', '#lifetime') else jsonb_build_object('label', 'See my first month', 'href', '#new-year') end;
    begin
      if coalesce(x.uid, i.claimed_uid) is not null then perform public._lc72_post(coalesce(x.uid, i.claimed_uid), true, 'auto', body, cta, coalesce(nullif(nm, ''), 'Member'));
      elsif i.token is not null then perform public._lc129_deliver(i.token, 'schedule', body, cta, 'sent'); end if;
      if public._lc171_mail_ok(x.email) and coalesce((select ready from public.lc170_cfg where id = 1), false) then
        insert into public.lc170_out (to_email, subject, body, href, label) values (x.email, 'You asked me to remind you today', body || ' (You asked for this one mail on ' || to_char(x.made_at at time zone 'Europe/Brussels', 'FMDD FMMonth') || '. I send no others.)', '/app.html' || (cta ->> 'href'), cta ->> 'label'); end if;
      if i.lead_id is not null then
        select l.id, l.source, l.outcome into ld from public.smm_leads l where l.id = i.lead_id and l.workspace_id = ws;
        if ld.id is not null and ld.source is distinct from 'app_link' and ld.outcome is null then perform public._smm_draft(ws, i.lead_id, 'follow_up', public._smm_styled(public._smm_style(ws), 'Hey' || case when nm <> '' then ' ' || nm else '' end || ', you asked me to remind you today. ' || case when x.what = 'train' then 'Did you train this week?' else 'Do you still want to start with your chess?' end), 'They asked for this reminder', null, null); end if;
      end if;
    exception when others then raise warning 'LC205 reminder %: %', x.id, sqlerrm; end;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'sent', n);
end $$;

-- ================= 4. "Buy it for me" =================
create or replace function public.lc205_wish_make(p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := public._lc187_dev(p_device); w public.lc205_wishes; j jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end; nm text; nt text; tk text := ''; u uuid := auth.uid(); b bytea; c text := ''; i int; al constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if not public.lc7_rate_ok('lc205_wish', dv, 20, interval '1 day') then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  nm := left(btrim(split_part(btrim(regexp_replace(public._lc203_txt(j ->> 'name', 40), '[^[:alpha:] ''.-]', '', 'g')), ' ', 1)), 20); if char_length(nm) < 2 then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  /* their own words, but never a link or an address in it: this page asks somebody else to pay */
  nt := btrim(regexp_replace(public._lc203_txt(j ->> 'note', 240), '(https?://|www\.)[^[:space:]]*|[^[:space:]]+@[^[:space:]]+|[^[:space:]]+\.(com|be|net|org|io|nl|app|gg|me|link)([/[:space:]].*)?', '', 'gi'));
  select token into tk from public.lc126_invites where token = coalesce(j ->> 'tok', '') and (opened_device = dv or (u is not null and claimed_uid = u)) limit 1;
  if coalesce(tk, '') = '' then select token into tk from public.lc203_starts where device = dv and token <> '' order by opened_at desc limit 1; end if;
  if u is null and coalesce(tk, '') = '' then begin tk := public.lc136_session(dv, 'wish', 'web', '', '', null) ->> 'token'; exception when others then tk := ''; end; end if;
  select * into w from public.lc205_wishes where device = dv and given_at is null and made_at > now() - interval '120 days' order by made_at desc limit 1;
  if w.id is null then
    b := extensions.gen_random_bytes(10); for i in 0..9 loop c := c || substr(al, 1 + get_byte(b, i) % 31, 1); end loop;
    insert into public.lc205_wishes (code, device, token, uid, name, plan, note) values (c, dv, coalesce(tk, ''), u, nm, case when j ->> 'plan' in ('month', 'year') then j ->> 'plan' else 'life' end, nt) returning * into w;
  else update public.lc205_wishes set name = nm, note = nt, plan = case when j ->> 'plan' in ('month', 'year') then j ->> 'plan' else 'life' end, token = coalesce(nullif(tk, ''), token), uid = coalesce(u, uid) where id = w.id returning * into w; end if;
  return jsonb_build_object('ok', true, 'code', w.code, 'name', w.name, 'plan', w.plan, 'note', w.note);
end $$;
create or replace function public.lc205_wish(p_code text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare w public.lc205_wishes; dv text := public._lc187_dev(p_device);
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if not public.lc7_rate_ok('lc205_look', dv, 60, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  select * into w from public.lc205_wishes where code = public._lc171_norm(p_code); if w.id is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if w.device <> dv then update public.lc205_wishes set seen = least(seen + 1, 100000), seen_at = coalesce(seen_at, now()) where id = w.id; end if;
  return jsonb_build_object('ok', true, 'name', w.name, 'plan', w.plan, 'note', w.note, 'given', w.given_at is not null);
end $$;

-- ================= 5. lifetime access as a gift (the functions of LC171 with these lines more) =================
alter table public.lc171_gifts add column if not exists wish_id bigint;
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.lc171_gifts'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'month' and pg_get_constraintdef(oid) !~ 'life' loop execute format('alter table public.lc171_gifts drop constraint %I', c); end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.lc171_gifts'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'life') then alter table public.lc171_gifts add constraint lc171_gifts_plan_ck check (plan in ('month', 'year', 'life')); end if;
end $$;
create or replace function public._lc171_new(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; b bytea; c text; i int; fm text := lower(btrim(coalesce(p ->> 'from_email', ''))); tm text := lower(btrim(coalesce(p ->> 'to_email', '')));
  w public.lc205_wishes; al constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- nothing that looks like something else on a printed card
begin
  if coalesce(p ->> 'plan', '') not in ('month', 'year', 'life') then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  if fm <> '' and not public._lc171_mail_ok(fm) then return jsonb_build_object('ok', false, 'reason', 'bad_email'); end if;
  if tm <> '' and not public._lc171_mail_ok(tm) then return jsonb_build_object('ok', false, 'reason', 'bad_recipient'); end if;
  /* LC205: somebody asked for it (the link "Buy it for me"): the gift belongs to that wish and goes straight to them */
  if coalesce(p ->> 'wish', '') <> '' then select * into w from public.lc205_wishes where code = public._lc171_norm(p ->> 'wish'); if w.id is null then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if; end if;
  b := extensions.gen_random_bytes(12); c := '';
  for i in 0..11 loop c := c || substr(al, 1 + get_byte(b, i) % 31, 1); end loop;
  insert into public.lc171_gifts (from_uid, code, gkey, plan, cents, from_name, to_name, note, from_email, to_email, wish_id)
  values ((select id from auth.users where lower(email) = lower(coalesce(p ->> 'account', '')) and coalesce(p ->> 'account', '') <> '' limit 1), c, encode(extensions.gen_random_bytes(20), 'hex'), p ->> 'plan', (p ->> 'cents')::int, public._lc171_txt(p ->> 'from_name', 40), case when w.id is not null then w.name else public._lc171_txt(p ->> 'to_name', 40) end, public._lc171_txt(p ->> 'note', 300), fm, tm, w.id)
  returning * into g;
  return jsonb_build_object('ok', true, 'id', g.id, 'key', g.gkey);
end $$;
create or replace function public._lc171_view(g public.lc171_gifts) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('key', g.gkey, 'code', case when g.status = 'new' then null else g.code end, 'plan', g.plan, 'cents', g.cents, 'status', g.status, 'from_name', g.from_name, 'to_name', g.to_name,
    'note', g.note, 'wish', g.wish_id is not null, 'to_email', g.to_email, 'paid_at', g.paid_at, 'from_email', g.from_email, 'seen', g.seen_at is not null, 'opened_at', g.opened_at, 'until', g.until,
    'thanks', (select body from public.lc76_thanks where g.license_key is not null and gkey = g.license_key order by id desc limit 1)) $$;
create or replace function public._lc171_paid(p_id bigint, p_session text, p_intent text, p_email text, p_cents int) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; who text; w public.lc205_wishes; hi text;
begin
  update public.lc171_gifts set status = 'paid', paid_at = now(), session_id = p_session, payment_intent = nullif(p_intent, ''), cents = coalesce(nullif(p_cents, 0), cents),
    from_email = case when public._lc171_mail_ok(lower(btrim(coalesce(p_email, '')))) then lower(btrim(p_email)) else from_email end
  where id = p_id and status = 'new' returning * into g;
  if not found then return jsonb_build_object('ok', exists (select 1 from public.lc171_gifts where id = p_id and session_id = p_session and status <> 'new'), 'again', true); end if;
  if g.from_uid is null then update public.lc171_gifts set from_uid = (select id from auth.users where lower(email) = g.from_email limit 1) where id = g.id returning * into g; end if;
  who := coalesce(nullif(g.to_name, ''), 'your friend');
  if g.plan = 'life' then perform public._lc204_paid(p_session, coalesce(p_intent, ''), '', g.cents, true); end if;   -- a place of the lifetime access is theirs from the payment on
  if g.wish_id is not null then
    update public.lc205_wishes set given_at = now(), gift_id = g.id where id = g.wish_id and given_at is null returning * into w;
    if w.id is not null then
      hi := coalesce(nullif(g.from_name, ''), 'Somebody') || ' said yes! Your ' || case g.plan when 'month' then 'month of Pro' when 'year' then 'year of Pro' else 'lifetime access to Pro' end || ' is ready. Open it here, and don’t forget to say thank you.';
      begin
        if w.uid is not null then perform public._lc72_post(w.uid, true, 'auto', hi, jsonb_build_object('label', 'Open my gift', 'href', '/g/' || g.code), w.name);
        elsif w.token <> '' then perform public._lc129_deliver(w.token, 'schedule', hi, jsonb_build_object('label', 'Open my gift', 'href', '/g/' || g.code), 'sent'); end if;
      exception when others then raise warning 'LC205 wish: %', sqlerrm; end;
      perform public._lc171_tell(g.from_uid, g.from_email, g.from_name, 'Your gift is with ' || who,
        'Thank you! ' || who || ' asked for it and has the message in the app now. Their time starts when they open it, and I tell you when they do. On your gift page you find the card with the link too, if you want to give it yourself.', 'Open my gift page', '/gift?k=' || g.gkey);
      return jsonb_build_object('ok', true, 'id', g.id);
    end if;
  end if;
  perform public._lc171_tell(g.from_uid, g.from_email, g.from_name, 'Your gift for ' || who || ' is ready',
    'Thank you! Your gift for ' || who || ' is ready. The card with its secret link is on your gift page. Their time only starts when they open it, and I tell you when they do.', 'Open my gift page',
    '/gift?k=' || g.gkey);
  return jsonb_build_object('ok', true, 'id', g.id);
end $$;
create or replace function public.lc171_open(p_code text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare g public.lc171_gifts; l public.licenses; uid uuid := auth.uid(); e text := public._lc26_email(); base timestamptz; u timestamptz; nm text; what text; life boolean; ren boolean := false;
begin
  if uid is null or e = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if not public.lc7_rate_ok('lc171_open', uid::text, 30, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  select * into g from public.lc171_gifts where code = public._lc171_norm(p_code) for update;
  if not found or g.status = 'new' then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if g.status = 'refunded' then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  if g.status = 'opened' then
    if g.opened_uid = uid then return jsonb_build_object('ok', true, 'again', true, 'plan', g.plan, 'from_name', g.from_name, 'until', g.until, 'gkey', g.license_key, 'can_thank', g.from_email <> ''); end if;
    return jsonb_build_object('ok', false, 'error', 'opened');
  end if;
  -- a gift month has the price of a first month: one per account (the card still works for somebody else)
  if g.plan = 'month' and exists (select 1 from public.lc171_gifts where plan = 'month' and status = 'opened' and opened_email = e) then return jsonb_build_object('ok', false, 'error', 'month_once'); end if;
  life := g.plan = 'life';
  if life and exists (select 1 from public.licenses where lower(email) = e and tier >= 2 and status = 'active' and coalesce(revoked, false) = false and expires_at > now() + interval '20 years') then return jsonb_build_object('ok', false, 'error', 'has_life'); end if;   -- the card still works for somebody else
  if life then begin ren := coalesce((public._lc174_span(e) ->> 'renews')::boolean, false); exception when others then ren := false; end; end if;
  base := greatest(now(), coalesce((select max(expires_at) from public.licenses where lower(email) = e and tier >= 2 and status = 'active' and coalesce(revoked, false) = false and expires_at > now()), now()));
  u := case when life then '2126-01-01'::timestamptz else base + case when g.plan = 'month' then interval '1 month' else interval '1 year' end end;
  l := public._lc_create_license(e, 'gift', case g.plan when 'month' then 'Pro gift (1 month)' when 'year' then 'Pro gift (1 year)' else 'Pro gift (lifetime)' end, 2, false, u, 10,
    jsonb_build_object('source', 'gift', 'plan', case g.plan when 'month' then 'monthly' when 'year' then 'yearly' else 'lifetime' end, 'session', g.session_id, 'from', g.from_email, 'from_name', g.from_name, 'note', g.note, 'gift', g.id), 3);
  update public.lc171_gifts set status = 'opened', opened_at = now(), opened_uid = uid, opened_email = e, license_key = l.license_key, until = u where id = g.id;
  if life then update public.lc204_seats set email = e where session_id = g.session_id; end if;
  insert into public.lc76_gift_seen (email, gkey) values (e, l.license_key) on conflict do nothing;   -- LC76's own pop-up is not needed any more
  nm := coalesce(nullif(g.to_name, ''), 'Your friend'); what := case when g.plan = 'month' then 'month' else 'year' end;
  if g.wish_id is not null then update public.lc205_wishes set told_at = coalesce(told_at, now()) where id = g.wish_id; end if;
  if g.from_uid is distinct from uid then
    perform public._lc171_tell(coalesce(g.from_uid, (select id from auth.users where lower(email) = g.from_email limit 1)), g.from_email, g.from_name, nm || ' opened your gift',
      nm || case when life then ' opened your gift. Lifetime access to Pro started just now. You paid once, nothing renews. Thank you for giving chess!' else ' opened your gift. Their ' || what || ' of Pro started just now and runs until ' || public._lc171_day(u) || '. It stops by itself, nothing renews. Thank you for giving chess!' end, 'See my gift', '/gift?k=' || g.gkey);
  end if;
  perform public._lc171_tell(uid, e, g.to_name, case when life then 'You have lifetime access to Pro' else 'Your ' || what || ' of Pro has started' end,
    'Welcome! ' || coalesce(nullif(g.from_name, ''), 'Somebody') || case when life then ' gave you lifetime access to Pro: every course, for as long as Lanckriet Chess exists. ' || case when ren then 'You still have a monthly plan: stop it under Account, with two taps, or it keeps renewing. ' else '' end else ' gave you a ' || what || ' of Pro. It runs until ' || public._lc171_day(u) || ' and stops by itself: no card, nothing renews. ' end || 'Start with your training schedule, I make it from your own games. Questions? Just write here.', 'Make my training schedule', '#system');
  return jsonb_build_object('ok', true, 'plan', g.plan, 'from_name', g.from_name, 'until', u, 'later', base > now() + interval '1 day', 'gkey', l.license_key, 'can_thank', g.from_email <> '');
end $$;
create or replace function public._lc171_refund(p_intent text) returns boolean language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts;
begin
  update public.lc171_gifts set status = 'refunded', refunded_at = now() where payment_intent = p_intent and coalesce(p_intent, '') <> '' and status in ('paid', 'opened') returning * into g;
  if not found then return exists (select 1 from public.lc171_gifts where payment_intent = p_intent and status = 'refunded'); end if;
  if g.plan = 'life' then update public.lc204_seats set refunded_at = coalesce(refunded_at, now()) where pi = p_intent; end if;
  if g.license_key is not null then update public.licenses set revoked = true where license_key = g.license_key; end if;
  return true;
end $$;

-- ================= 6. the owner =================
create or replace function public.lc203_admin(p_days int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(365, coalesce(p_days, 30))); f jsonb;
begin
  perform public._lc_require_admin();
  with x as (select y.*, public._lc203_paid(y) as paid, (select i.card_at from public.lc126_invites i where i.token = nullif(y.token, '')) as card_at from public.lc203_starts y
      where y.opened_at > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = y.device)),
    /* 'lesson' = the end of a lesson that was sent by itself: a line of its own, because those people never saw the first two questions */
    g as (select case when source = '' then 'other' else source end as src, x.* from x union all select 'all', x.* from x where source <> 'lesson')
  select jsonb_agg(j order by (j ->> 'opened')::int desc, j ->> 'src') into f from (
    select jsonb_build_object('src', src, 'opened', count(*), 'score', count(*) filter (where score is not null), 'struggle', count(*) filter (where struggle <> ''), 'done', count(*) filter (where done_at is not null), 'took', count(*) filter (where took = 'yes'), 'took_no', count(*) filter (where took = 'no'), 'life', count(*) filter (where way = 'life'), 'month', count(*) filter (where way = 'month'),
      'ask', count(*) filter (where ask_at is not null), 'yes', count(*) filter (where answer = 'yes'), 'offer', count(*) filter (where offer_at is not null), 'pay', count(*) filter (where pay_at is not null),
      'review', count(*) filter (where review_at is not null), 'seen', count(*) filter (where card_at >= opened_at), 'paid', count(*) filter (where paid), 'avg', round(avg(score), 1)) as j
    from g group by src) z;
  return jsonb_build_object('ok', true, 'days', d, 'rows', coalesce(f, '[]'::jsonb),
    'why', coalesce((select jsonb_object_agg(struggle, n) from (select struggle, count(*) as n from public.lc203_starts y where struggle <> '' and opened_at > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) group by 1) q), '{}'::jsonb),
    'words', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'token', nullif(w.token, ''), 'who', coalesce(nullif(w.name, ''), nullif('@' || w.handle, '@'), 'Somebody'), 'handle', w.handle, 'reach', w.reach, 'src', w.source, 'words', w.words, 'at', w.words_at, 'score', w.score,
        'answered', exists (select 1 from public.lc129_guest g where g.token = nullif(w.token, '') and g.from_owner and g.kind = 'owner' and g.status = 'sent' and g.created_at > w.words_at)) order by w.words_at desc)
      from (select * from public.lc203_starts y where words <> '' and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by words_at desc limit 40) w), '[]'::jsonb),
    'learned', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'who', coalesce(nullif(w.name, ''), nullif('@' || w.handle, '@'), 'Somebody'), 'kind', w.kind, 'text', w.took_text, 'ok', w.took_ok, 'score', w.score, 'at', w.took_at) order by w.took_at desc)
      from (select * from public.lc203_starts y where took = 'yes' and took_text <> '' and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by took_at desc limit 40) w), '[]'::jsonb),
    'remind', coalesce((select jsonb_agg(jsonb_build_object('at', x.at, 'who', coalesce((select nullif(y.name, '') from public.lc203_starts y where y.device = x.device and x.device <> '' order by y.opened_at desc limit 1), (select nullif(split_part(i.name, ' ', 1), '') from public.lc126_invites i where i.token = nullif(x.token, '')), 'Somebody'), 'mail', x.email <> '') order by x.at)
      from (select * from public.lc205_reminders z where z.sent_at is null and z.off_at is null and not exists (select 1 from public.lc94_excluded e where e.aid = z.device) order by z.at limit 40) x), '[]'::jsonb), 'cfg', public._lc205_cfg(), 'wishes', (select count(*) from public.lc205_wishes), 'wishes_given', (select count(*) from public.lc205_wishes where given_at is not null),
    'last', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'token', nullif(w.token, ''), 'who', coalesce(nullif(w.name, ''), nullif('@' || w.handle, '@'), 'Somebody'), 'handle', w.handle, 'src', w.source, 'at', w.opened_at, 'score', w.score, 'goal', w.goal, 'struggle', w.struggle, 'kind', w.kind,
        'done', w.done_at is not null, 'result', w.result, 'answer', w.answer, 'way', w.way, 'took', w.took, 'offer', w.offer_at is not null, 'pay', w.pay_at is not null, 'back', w.back_at is not null, 'review', w.review_at is not null, 'paid', public._lc203_paid(w)) order by w.opened_at desc)
      from (select * from public.lc203_starts y where score is not null and not exists (select 1 from public.lc94_excluded e where e.aid = y.device) order by opened_at desc limit 40) w), '[]'::jsonb));
end $$;

do $$ declare f text; begin
  foreach f in array array['public._lc205_cfg()', 'public._lc205_hello()', 'public._lc205_tg_hello()', 'public.lc205_day_tick()', 'public.lc205_remind_tick()', 'public._lc171_new(jsonb)', 'public._lc171_view(public.lc171_gifts)', 'public._lc171_paid(bigint, text, text, text, int)', 'public._lc171_refund(text)'] loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['public._lc171_new(jsonb)', 'public._lc171_view(public.lc171_gifts)', 'public._lc171_paid(bigint, text, text, text, int)', 'public._lc171_refund(text)'] loop if exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function ' || f || ' to service_role'; end if; end loop;
  foreach f in array array['public.lc203_put(text, jsonb)', 'public.lc205_remind(text, jsonb)', 'public.lc205_wish_make(text, jsonb)', 'public.lc205_wish(text, text)'] loop execute 'revoke all on function ' || f || ' from public'; execute 'grant execute on function ' || f || ' to anon, authenticated'; end loop;
  foreach f in array array['public.lc203_admin(int)', 'public.lc205_save(jsonb)', 'public.lc171_open(text)'] loop execute 'revoke all on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated'; end loop;
end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('lc205-day', '26 * * * *', 'select public.lc205_day_tick()'); perform cron.schedule('lc205-remind', '11,41 * * * *', 'select public.lc205_remind_tick()'); end if;
end $$;
