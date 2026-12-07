-- LC126 / LC128 (9.94.0, 8 Dec 2026): the in-app DM funnel and the money side. Runs twice safely.
-- Needs: lc72 (coach chat), lc101 (welcome), lc122 + lc122e (Social Media Manager, _smm_app_ok), lc70 (_lc70_tier), lc99 (_lc99_consent).
--
-- 1. Personal invite link per lead (lc126_invites): the Social Media Manager makes a link for one Instagram / TikTok / ManyChat
--    conversation. It carries the conversation (the stored DMs of the lead, or a pasted chat) and, when known, the chess username.
--    The person opens it (lc126_invite_open, anon: only the first name and the username come back), gets the review of their last game,
--    and when they sign in (lc126_invite_claim) the conversation is copied into their coach chat with Kyenzo ("Instagram" messages),
--    followed by Kyenzo's message with the board card of their biggest blunder. The lead is linked to the app account.
-- 2. In-app messages from Kyenzo (lc72_auto, owner-editable in Coach inbox > Automated messages): inv_hello, inv_fixed, schedule,
--    day2, day3, day7, elo50, challenge. lc126_dm sends one when its rule says so (once per account, at most one timed message a day,
--    never to the owner). A message can carry a board card (cta.card): the app draws it as a picture.
-- 3. The Review Vault (rv_items, rv_access, rv_orders): Kyenzo's categorised VIP game reviews. One payment of EUR 60 (stripe route
--    "vault") opens them; VIP members (tier 3) have them included. Titles and summaries are public; the video and the game only for
--    access (rv_list).
-- 4. Churn feedback (lc128_churn): the reason a member gives before they open Manage subscription, and the alternative they took.
-- No secret and no token in this file. Every table: RLS on, no grants; only the functions below read or write them.

-- ---------- 0. the chat can hold imported messages and cards ----------
alter table public.lc72_msgs drop constraint if exists lc72_msgs_kind_check;
alter table public.lc72_msgs add constraint lc72_msgs_kind_check check (kind in ('chat', 'auto', 'priority', 'import'));
alter table public.lc72_auto drop constraint if exists lc72_auto_event_check;
alter table public.lc72_auto add constraint lc72_auto_event_check check (event in ('welcome', 'trial', 'pro', 'vip', 'buyer',
  'inv_hello', 'inv_fixed', 'schedule', 'day2', 'day3', 'day7', 'elo50', 'challenge'));
insert into public.lc72_auto(event, body, cta_label, cta_href) values
 ('inv_hello', 'Hi {name}, good to see you here! As promised: the biggest mistake from your last game, move {move}. {mistake}' || chr(10) || 'Try to find the better move yourself first. Tap the card.', 'Find the better move', '#fix-moment'),
 ('inv_fixed', 'That''s the one. This was not bad luck: it is a pattern I see in your games ({tendency}). That is exactly what the MSPC check fixes, one move at a time.' || chr(10) || 'Next step: I make you a schedule of 3 short sessions a week around this leak.', 'Make my training schedule', '#schedule'),
 ('schedule', 'Your schedule is set: {schedule}. I will check in on how it goes. Too long or too easy? Tell me here and I change it.', 'Open my schedule', '#schedule'),
 ('day2', 'Hi {name}, I looked at your latest game. Move {move}: {mistake} Take one minute and see the full analysis.', 'See the analysis', '#trim'),
 ('day3', 'Quick check-in, {name}: is the schedule helping? {schedule} Reply with one word: easy, fine or too much. I will adjust it.', 'Open my schedule', '#schedule'),
 ('day7', 'One week in, {name}. {progress}' || chr(10) || 'Pro opens every course level, the full MSPC trainer and Kyenzo''s games. Try it 7 days for free: EUR 0 today, cancel any time.', 'Start my free trial', '#upgrades'),
 ('elo50', '+{gain} Elo, {name}! {start} to {now}. That is the MSPC check paying off. {upsell}', 'See my progress', '#progress'),
 ('challenge', 'You finished {challenge}. Well done, {name}! {upsell}', 'See my progress', '#progress')
on conflict (event) do nothing;

-- ---------- 1. invites ----------
create table if not exists public.lc126_invites (
  token text primary key,
  workspace_id uuid,
  lead_id uuid,
  created_by uuid,
  name text not null default '',
  site text not null default '' check (site in ('', 'chesscom', 'lichess')),
  username text not null default '',
  platform text not null default '',
  context jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  opened_at timestamptz, opened_device text, opens int not null default 0,
  claimed_at timestamptz, claimed_uid uuid, claimed_email text);
create index if not exists lc126_invites_lead on public.lc126_invites(lead_id);
alter table public.lc126_invites enable row level security;
revoke all on public.lc126_invites from public, anon, authenticated;

-- a pasted chat: one message per line, "me: …" / "them: …" (or "Kyenzo: …" / "<name>: …"); other lines join the previous message
create or replace function public._lc126_parse_paste(p_text text, p_name text) returns jsonb language plpgsql immutable as $$
declare ln text; out jsonb := '[]'::jsonb; who text; body text; m text[];
begin
  foreach ln in array regexp_split_to_array(coalesce(left(p_text, 20000), ''), E'\n') loop
    ln := btrim(ln); if ln = '' then continue; end if;
    m := regexp_match(ln, '^([^:]{1,30}):\s*(.*)$');
    if m is not null then
      who := lower(btrim(m[1])); body := m[2];
      out := out || jsonb_build_array(jsonb_build_object('dir', case when who in ('me', 'you', 'kyenzo', 'coach', 'lanckrietchess', 'ik') then 'out' else 'in' end, 'body', left(body, 1000)));
    elsif jsonb_array_length(out) > 0 then
      out := jsonb_set(out, array[(jsonb_array_length(out) - 1)::text, 'body'], to_jsonb(left((out -> (jsonb_array_length(out) - 1) ->> 'body') || ' ' || ln, 1000)));
    else
      out := out || jsonb_build_array(jsonb_build_object('dir', 'in', 'body', left(ln, 1000)));
    end if;
    exit when jsonb_array_length(out) >= 40;
  end loop;
  return out;
end $$;

create or replace function public.smm_invite_create(p_ws uuid, p_lead uuid, p_paste text, p_username text, p_site text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; ctx jsonb := '[]'::jsonb; tok text; u text := btrim(coalesce(p_username, '')); s text := coalesce(p_site, '');
  nm text := public._lc72_clean(p_name, 40); n int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if not public._smm_app_ok(p_ws) then return jsonb_build_object('ok', false, 'error', 'owner_workspace_only'); end if;
  if u ~* '^https?://' then u := regexp_replace(u, '^.*/(member|@)/([A-Za-z0-9_-]+).*$', '\2'); end if;
  if u <> '' and u !~ '^[A-Za-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'error', 'bad_username'); end if;
  if s not in ('', 'chesscom', 'lichess') then s := ''; end if;
  if u <> '' and s = '' then s := 'chesscom'; end if;
  if p_lead is not null then
    select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
    if not found then return jsonb_build_object('ok', false, 'error', 'no_lead'); end if;
    select coalesce(jsonb_agg(jsonb_build_object('dir', m.dir, 'body', left(m.body, 1000), 'at', m.at) order by m.at), '[]'::jsonb) into ctx
      from (select * from public.smm_messages where lead_id = l.id and coalesce(body, '') <> '' order by at desc limit 30) m;
    if nm = '' then nm := public._lc72_clean(coalesce(nullif(l.display_name, ''), l.handle), 40); end if;
  end if;
  if coalesce(p_paste, '') <> '' then ctx := ctx || public._lc126_parse_paste(p_paste, nm); end if;
  select count(*) into n from public.lc126_invites where created_by = auth.uid() and created_at > now() - interval '1 day';
  if n >= 300 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  tok := replace(replace(replace(encode(gen_random_bytes(9), 'base64'), '+', '-'), '/', '_'), '=', '');
  insert into public.lc126_invites(token, workspace_id, lead_id, created_by, name, site, username, platform, context)
    values (tok, p_ws, p_lead, auth.uid(), nm, s, u, coalesce(l.platform, ''), ctx);
  if p_lead is not null then
    update public.smm_leads set tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['invited']) x)), updated_at = now() where id = p_lead;
    perform public._smm_log(p_ws, 'invite', p_lead, 'Personal app link made', jsonb_build_object('messages', jsonb_array_length(ctx), 'username', u));
  end if;
  return jsonb_build_object('ok', true, 'token', tok, 'messages', jsonb_array_length(ctx), 'username', u, 'site', s,
    'url', 'https://lanckrietchesstrainerhub.vercel.app/app.html?' || case when u <> '' then 'u=' || u || '&site=' || s || '&' else '' end || 'src=inv&inv=' || tok);
end $$;

create or replace function public.smm_invite_list(p_ws uuid, p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'viewer') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'rows', (select coalesce(jsonb_agg(jsonb_build_object('token', token, 'created_at', created_at, 'opened_at', opened_at,
    'opens', opens, 'claimed_at', claimed_at, 'username', username, 'site', site, 'messages', jsonb_array_length(context)) order by created_at desc), '[]'::jsonb)
    from public.lc126_invites where workspace_id = p_ws and (p_lead is null or lead_id = p_lead)));
end $$;

-- the person opens the link (before any sign-in): only what the app needs for the review
create or replace function public.lc126_invite_open(p_token text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  update public.lc126_invites set opened_at = coalesce(opened_at, now()), opens = least(opens + 1, 100000),
    opened_device = coalesce(opened_device, left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64)) where token = p_token;
  return jsonb_build_object('ok', true, 'name', split_part(i.name, ' ', 1), 'username', i.username, 'site', i.site, 'claimed', i.claimed_at is not null,
    'messages', jsonb_array_length(i.context));
end $$;

-- a board card from the app: only chess-shaped values survive
create or replace function public._lc126_card(p jsonb) returns jsonb language plpgsql immutable as $$
declare sq text := '^[a-h][1-8]$'; san text := '^[A-Za-z0-9+#=x-]{1,10}$'; o jsonb := '{}'::jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return null; end if;
  if coalesce(p ->> 'fen', '') !~ '^[pnbrqkPNBRQK1-8/]{15,90} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} [0-9]{1,3} [0-9]{1,4}$' then return null; end if;
  o := jsonb_build_object('fen', p ->> 'fen');
  if coalesce(p ->> 'from', '') ~ sq and coalesce(p ->> 'to', '') ~ sq then o := o || jsonb_build_object('from', p ->> 'from', 'to', p ->> 'to'); end if;
  if coalesce(p ->> 'bfrom', '') ~ sq and coalesce(p ->> 'bto', '') ~ sq then o := o || jsonb_build_object('bfrom', p ->> 'bfrom', 'bto', p ->> 'bto'); end if;
  if coalesce(p ->> 'san', '') ~ san then o := o || jsonb_build_object('san', p ->> 'san'); end if;
  if coalesce(p ->> 'best', '') ~ san then o := o || jsonb_build_object('best', p ->> 'best'); end if;
  if coalesce(p ->> 'no', '') ~ '^[0-9]{1,3}$' then o := o || jsonb_build_object('no', (p ->> 'no')::int); end if;
  if coalesce(p ->> 'side', '') in ('w', 'b') then o := o || jsonb_build_object('side', p ->> 'side'); end if;
  o := o || jsonb_build_object('title', public._lc72_clean(p ->> 'title', 80), 'text', public._lc72_clean(p ->> 'text', 300));
  return o;
end $$;

-- fills {name} {move} {mistake} … from the app's context; every value is cleaned and cut
create or replace function public._lc126_fill(p_body text, p_name text, p_ctx jsonb) returns text language plpgsql immutable as $$
declare b text := coalesce(p_body, ''); k text;
begin
  b := replace(b, '{name}', coalesce(nullif(public._lc72_clean(p_name, 40), ''), 'there'));
  foreach k in array array['move', 'mistake', 'tendency', 'schedule', 'progress', 'gain', 'start', 'now', 'challenge', 'upsell'] loop
    b := replace(b, '{' || k || '}', public._lc72_clean(coalesce(p_ctx ->> k, ''), case when k in ('mistake', 'progress', 'upsell', 'schedule') then 300 else 60 end));
  end loop;
  return btrim(regexp_replace(regexp_replace(b, ' {2,}', ' ', 'g'), ' ([.,!?])', '\1', 'g'));
end $$;

create or replace function public._lc126_post(p_uid uuid, p_event text, p_name text, p_ctx jsonb, p_card jsonb, p_cta_href text) returns boolean
language plpgsql security definer set search_path = public as $$
declare a public.lc72_auto; c jsonb := null; card jsonb := public._lc126_card(p_card); href text;
begin
  select * into a from public.lc72_auto where event = p_event and enabled and body <> '';
  if not found then return false; end if;
  insert into public.lc72_auto_log(user_id, event) values (p_uid, p_event) on conflict do nothing;
  if not found then return false; end if;
  href := coalesce(nullif(p_cta_href, ''), a.cta_href);
  if href ~ '^(#[a-z0-9-]{2,40}|https://)' or card is not null then
    c := jsonb_build_object('label', coalesce(nullif(a.cta_label, ''), 'Open'), 'href', coalesce(href, ''));
    if card is not null then c := c || jsonb_build_object('card', card); end if;
  end if;
  perform public._lc72_post(p_uid, true, 'auto', public._lc126_fill(a.body, p_name, p_ctx), c, public._lc72_clean(p_name, 40));
  return true;
end $$;

-- the person signs in: the conversation comes along, then Kyenzo's message with the card of their biggest blunder
create or replace function public.lc126_invite_claim(p_token text, p_card jsonb, p_ctx jsonb, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_email text := public._lc72_email(); i public.lc126_invites; m jsonb; n int := 0; t0 timestamptz;
  pf text; nm text := public._lc72_clean(p_name, 40); sent boolean := false;
begin
  if uid is null or v_email = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.claimed_uid is not null and i.claimed_uid <> uid then return jsonb_build_object('ok', false, 'error', 'claimed'); end if;
  if public._lc72_admin() or v_email = public._lc72_owner_email() then return jsonb_build_object('ok', false, 'error', 'owner'); end if;
  if nm = '' then nm := split_part(i.name, ' ', 1); end if;
  if i.claimed_uid is null then
    pf := case i.platform when 'tiktok' then 'TikTok' when 'instagram' then 'Instagram' else 'Earlier chat' end;
    insert into public.lc72_threads(user_id, email, name) values (uid, v_email, coalesce(nullif(nm, ''), 'Member')) on conflict (user_id) do nothing;
    t0 := now() - interval '1 minute' * (jsonb_array_length(i.context) + 1);
    for m in select value from jsonb_array_elements(i.context) loop
      n := n + 1;
      insert into public.lc72_msgs(user_id, from_owner, kind, body, cta, created_at)
        values (uid, (m ->> 'dir') = 'out', 'import', pf || ' · ' || left(coalesce(m ->> 'body', ''), 1990), null,
          least(coalesce(nullif(m ->> 'at', '')::timestamptz, t0 + interval '1 minute' * n), now() - interval '1 second'));
    end loop;
    update public.lc126_invites set claimed_at = now(), claimed_uid = uid, claimed_email = v_email where token = p_token;
    if i.lead_id is not null then
      update public.smm_leads set app_email = coalesce(app_email, v_email), tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['in_app']) x)), updated_at = now() where id = i.lead_id;
      perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'Opened the app and signed in', jsonb_build_object('email', v_email, 'messages', n));
    end if;
  end if;
  if public._lc126_card(p_card) is not null then sent := public._lc126_post(uid, 'inv_hello', nm, p_ctx, p_card, '#fix-moment'); end if;
  return jsonb_build_object('ok', true, 'imported', n, 'sent', sent);
end $$;

-- ---------- 2. Kyenzo's in-app messages, by rule ----------
create or replace function public.lc126_dm(p_event text, p_ctx jsonb, p_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_email text := public._lc72_email(); age numeric; tier int; ev text := coalesce(p_event, ''); key text; up text := '';
  href text := null; ctx jsonb := coalesce(p_ctx, '{}'::jsonb); today_n int; ok boolean;
begin
  if uid is null or v_email = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if public._lc72_admin() or v_email = public._lc72_owner_email() then return jsonb_build_object('ok', true, 'sent', false, 'why', 'owner'); end if;
  if ev not in ('inv_fixed', 'schedule', 'day2', 'day3', 'day7', 'elo50', 'challenge') then return jsonb_build_object('ok', false, 'error', 'bad_event'); end if;
  select extract(epoch from now() - created_at) / 86400 into age from auth.users where id = uid;
  tier := public._lc72_tier(v_email);
  key := ev;
  if ev in ('day2', 'day3', 'day7') then
    select count(*) into today_n from public.lc72_auto_log where user_id = uid and event in ('day2', 'day3', 'day7') and sent_at > now() - interval '20 hours';
    if today_n > 0 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'today'); end if;
    if ev = 'day2' and not (age >= 1 and age < 6) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day3' and not (age >= 2 and age < 9) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day7' and not (age >= 6 and age < 15) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day7' and tier >= 2 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'member'); end if;
    if ev = 'day2' and coalesce(ctx ->> 'move', '') = '' then return jsonb_build_object('ok', true, 'sent', false, 'why', 'no_mistake'); end if;
  end if;
  if ev = 'elo50' then
    if (case when coalesce(ctx ->> 'gain', '') ~ '^-?[0-9]{1,5}$' then (ctx ->> 'gain')::int else 0 end) < 50 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'gain'); end if;
  end if;
  if ev = 'challenge' then
    if coalesce(ctx ->> 'id', '') !~ '^[a-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'error', 'bad_challenge'); end if;
  end if;
  if ev in ('elo50', 'challenge') then
    if tier >= 2 then up := 'Keep this rhythm: your schedule and the next Working Point are ready.'; href := '#progress';
    else up := 'Pro keeps it going: every course level, the full MSPC trainer and Kyenzo''s games. 7 days free.'; href := '#upgrades'; end if;
    ctx := ctx || jsonb_build_object('upsell', up);
  end if;
  if ev = 'challenge' then
    -- one message per challenge: its own log key
    insert into public.lc72_auto_log(user_id, event) values (uid, 'ch:' || (ctx ->> 'id')) on conflict do nothing;
    if not found then return jsonb_build_object('ok', true, 'sent', false, 'why', 'done'); end if;
    delete from public.lc72_auto_log where user_id = uid and event = 'challenge';
  end if;
  ok := public._lc126_post(uid, ev, p_name, ctx, ctx -> 'card', href);
  return jsonb_build_object('ok', true, 'sent', ok, 'why', case when ok then null else 'done_or_off' end);
end $$;

-- ---------- 3. the Review Vault ----------
create table if not exists public.rv_items (
  id bigserial primary key,
  title text not null,
  category text not null default 'Other',
  level text not null default '',
  summary text not null default '',
  video_url text not null default '',
  pgn text not null default '',
  thumb text not null default '',
  visible boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now());
create table if not exists public.rv_access (email text primary key, source text not null check (source in ('stripe', 'admin')), session text not null default '',
  created_at timestamptz not null default now(), revoked_at timestamptz);
create table if not exists public.rv_orders (session_id text primary key, email text not null default '', amount_cents int not null default 0,
  status text not null default 'open' check (status in ('open', 'paid', 'refunded')), consent_v text not null default '', created_at timestamptz not null default now(), paid_at timestamptz);
alter table public.rv_orders add column if not exists payment_intent text;
alter table public.rv_items enable row level security;
alter table public.rv_access enable row level security;
alter table public.rv_orders enable row level security;
revoke all on public.rv_items, public.rv_access, public.rv_orders from public, anon, authenticated;

create or replace function public._rv_ok(p_email text) returns text language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(p_email, '') = '' then return ''; end if;
  if p_email = public._lc72_owner_email() then return 'owner'; end if;
  if public._lc72_tier(p_email) >= 3 then return 'vip'; end if;
  if exists (select 1 from public.rv_access where email = p_email and revoked_at is null) then return 'bought'; end if;
  return '';
end $$;

create or replace function public.rv_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := ''; why text;
begin
  if auth.uid() is not null then e := public._lc72_email(); end if;
  why := public._rv_ok(e);
  if public.is_admin() then why := 'owner'; end if;
  return jsonb_build_object('ok', true, 'access', why <> '', 'why', why,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'category', category, 'level', level, 'summary', summary, 'thumb', thumb,
      'video_url', case when why <> '' then video_url else '' end, 'pgn', case when why <> '' then pgn else '' end, 'has_video', video_url <> '', 'has_game', pgn <> '',
      'created_at', created_at) order by sort, created_at desc), '[]'::jsonb) from public.rv_items where visible));
end $$;

create or replace function public.rv_admin_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare i bigint := nullif(p ->> 'id', '')::bigint; v text := coalesce(p ->> 'video_url', ''); th text := coalesce(p ->> 'thumb', '');
begin
  perform public._lc_require_admin();
  if public._lc72_clean(p ->> 'title', 140) = '' then return jsonb_build_object('ok', false, 'error', 'title'); end if;
  if v <> '' and (v !~ '^https://[^\s"<>]{4,}$' or length(v) > 500) then return jsonb_build_object('ok', false, 'error', 'video_url'); end if;
  if th <> '' and (th !~ '^https://[^\s"<>]{4,}$' or length(th) > 500) then return jsonb_build_object('ok', false, 'error', 'thumb'); end if;
  if i is null then
    insert into public.rv_items(title, category, level, summary, video_url, pgn, thumb, visible, sort)
      values (public._lc72_clean(p ->> 'title', 140), coalesce(nullif(public._lc72_clean(p ->> 'category', 40), ''), 'Other'), public._lc72_clean(p ->> 'level', 30),
        left(coalesce(p ->> 'summary', ''), 2000), v, left(coalesce(p ->> 'pgn', ''), 60000), th, coalesce((p ->> 'visible')::boolean, true), coalesce((p ->> 'sort')::int, 0))
      returning id into i;
  else
    update public.rv_items set title = public._lc72_clean(p ->> 'title', 140), category = coalesce(nullif(public._lc72_clean(p ->> 'category', 40), ''), 'Other'),
      level = public._lc72_clean(p ->> 'level', 30), summary = left(coalesce(p ->> 'summary', ''), 2000), video_url = v, pgn = left(coalesce(p ->> 'pgn', ''), 60000),
      thumb = th, visible = coalesce((p ->> 'visible')::boolean, visible), sort = coalesce((p ->> 'sort')::int, sort) where id = i;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  end if;
  return jsonb_build_object('ok', true, 'id', i);
end $$;
create or replace function public.rv_admin_delete(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._lc_require_admin(); delete from public.rv_items where id = p_id; return jsonb_build_object('ok', true); end $$;
create or replace function public.rv_admin_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true,
    'items', (select coalesce(jsonb_agg(to_jsonb(r) order by r.sort, r.created_at desc), '[]'::jsonb) from public.rv_items r),
    'buyers', (select count(*) from public.rv_access where revoked_at is null),
    'paid', (select coalesce(sum(amount_cents), 0) from public.rv_orders where status = 'paid'));
end $$;
create or replace function public.rv_admin_grant(p_email text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, '')));
begin
  perform public._lc_require_admin();
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  if p_on then insert into public.rv_access(email, source) values (e, 'admin') on conflict (email) do update set revoked_at = null;
  else update public.rv_access set revoked_at = now() where email = e; end if;
  return jsonb_build_object('ok', true);
end $$;
-- for the stripe function only
create or replace function public._rv_grant(p_email text, p_session text, p_amount int) returns boolean language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, '')));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then return false; end if;
  insert into public.rv_orders(session_id, email, amount_cents, status, paid_at) values (p_session, e, coalesce(p_amount, 0), 'paid', now())
    on conflict (session_id) do update set status = 'paid', email = e, amount_cents = coalesce(p_amount, rv_orders.amount_cents), paid_at = coalesce(rv_orders.paid_at, now());
  insert into public.rv_access(email, source, session) values (e, 'stripe', p_session) on conflict (email) do update set revoked_at = null, session = excluded.session;
  return true;
end $$;
create or replace function public._rv_refund(p_session text) returns boolean language plpgsql security definer set search_path = public as $$
declare e text;
begin
  update public.rv_orders set status = 'refunded' where session_id = p_session returning email into e;
  if e is null then return false; end if;
  update public.rv_access set revoked_at = now() where email = e and session = p_session;
  return true;
end $$;
create or replace function public._rv_order(p_session text, p_email text, p_amount int, p_consent text) returns void language sql security definer set search_path = public as $$
  insert into public.rv_orders(session_id, email, amount_cents, consent_v) values (p_session, lower(coalesce(p_email, '')), coalesce(p_amount, 0), coalesce(p_consent, ''))
  on conflict (session_id) do nothing $$;

-- ---------- 4. churn feedback ----------
create table if not exists public.lc128_churn (id bigserial primary key, user_id uuid, email text not null default '', reason text not null,
  detail text not null default '', offer text not null default '', took boolean not null default false, created_at timestamptz not null default now());
alter table public.lc128_churn enable row level security;
revoke all on public.lc128_churn from public, anon, authenticated;
create or replace function public.lc128_churn_note(p_reason text, p_detail text, p_offer text, p_took boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if coalesce(p_reason, '') not in ('price', 'time', 'progress', 'other_app', 'technical', 'break', 'other') then return jsonb_build_object('ok', false, 'error', 'reason'); end if;
  select count(*) into n from public.lc128_churn where user_id = uid and created_at > now() - interval '1 day';
  if n >= 10 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  insert into public.lc128_churn(user_id, email, reason, detail, offer, took) values (uid, public._lc72_email(), p_reason, public._lc72_clean(p_detail, 500),
    public._lc72_clean(p_offer, 40), coalesce(p_took, false));
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.lc128_churn_report(p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true,
    'by_reason', (select coalesce(jsonb_object_agg(reason, n), '{}'::jsonb) from (select reason, count(*) n from public.lc128_churn where created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 90), 3650))) group by reason) x),
    'took', (select count(*) from public.lc128_churn where took and created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 90), 3650)))),
    'rows', (select coalesce(jsonb_agg(jsonb_build_object('email', email, 'reason', reason, 'detail', detail, 'offer', offer, 'took', took, 'at', created_at) order by created_at desc), '[]'::jsonb)
      from (select * from public.lc128_churn order by created_at desc limit 200) r));
end $$;

-- ---------- 5. quick replies for the DM composer (Social Media Manager) ----------
create or replace function public.smm_quick_replies_save(p_ws uuid, p_list jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare clean jsonb := '[]'::jsonb; x jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if jsonb_typeof(p_list) <> 'array' then return jsonb_build_object('ok', false, 'error', 'bad_list'); end if;
  for x in select value from jsonb_array_elements(p_list) limit 40 loop
    if public._lc72_clean(x ->> 'title', 60) <> '' and coalesce(x ->> 'text', '') <> '' then
      clean := clean || jsonb_build_array(jsonb_build_object('title', public._lc72_clean(x ->> 'title', 60), 'text', left(x ->> 'text', 1000)));
    end if;
  end loop;
  update public.smm_workspaces set settings = settings || jsonb_build_object('quick_replies', clean) where id = p_ws;
  return jsonb_build_object('ok', true, 'n', jsonb_array_length(clean));
end $$;

-- ---------- grants ----------
revoke all on function public._lc126_parse_paste(text, text), public._lc126_card(jsonb), public._lc126_fill(text, text, jsonb),
  public._lc126_post(uuid, text, text, jsonb, jsonb, text), public._rv_ok(text), public._rv_grant(text, text, int), public._rv_refund(text),
  public._rv_order(text, text, int, text) from public, anon, authenticated;
revoke all on function public.smm_invite_create(uuid, uuid, text, text, text, text), public.smm_invite_list(uuid, uuid), public.lc126_invite_claim(text, jsonb, jsonb, text),
  public.lc126_dm(text, jsonb, text), public.rv_admin_save(jsonb), public.rv_admin_delete(bigint), public.rv_admin_list(), public.rv_admin_grant(text, boolean),
  public.lc128_churn_note(text, text, text, boolean), public.lc128_churn_report(int), public.smm_quick_replies_save(uuid, jsonb) from public, anon;
grant execute on function public.smm_invite_create(uuid, uuid, text, text, text, text), public.smm_invite_list(uuid, uuid), public.lc126_invite_claim(text, jsonb, jsonb, text),
  public.lc126_dm(text, jsonb, text), public.rv_admin_save(jsonb), public.rv_admin_delete(bigint), public.rv_admin_list(), public.rv_admin_grant(text, boolean),
  public.lc128_churn_note(text, text, text, boolean), public.lc128_churn_report(int), public.smm_quick_replies_save(uuid, jsonb) to authenticated;
revoke all on function public.lc126_invite_open(text, text), public.rv_list() from public;
grant execute on function public.lc126_invite_open(text, text), public.rv_list() to anon, authenticated;
