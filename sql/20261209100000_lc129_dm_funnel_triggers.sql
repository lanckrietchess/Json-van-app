-- 9.95.0 (LC129): the DM funnel end to end, after the personal invite link of 9.94.0 (lc126_invites).
--  1. Arrival: the person opens the app through the link (lc129_arrive, anon, by the invite token). Kyenzo's welcome goes out at once
--     ("Great, you made it. I'll have a look at your game with my AI and send you over the feedback."), into a guest thread that lives
--     with the invite (lc129_guest), so nobody has to sign in before the first review (value first). The chip "Kyenzo" in the app opens it.
--  2. The app reviews the LAST LOST game (LC42 does that first) and sends the board card of its biggest mistake plus the Trimbot's
--     review draft (lc129_card: the card is cleaned by _lc126_card, the draft by _lc72_clean).
--  3. Exactly feedback_delay_min (3) minutes after the arrival lc129_tick (pg_cron, every minute) prepares the feedback: in mode 'draft'
--     (default) it waits for Kyenzo in #dm-funnel (Send / Edit / Delete), in mode 'auto' it is sent with the card. pro_delay_min later
--     the follow-up (free feedback in the app, Pro as the next step, "send PRO") follows the same way.
--  4. Trigger words (lc129_triggers, owner-editable): a member's or a guest's message that IS the word ("pro", "Pro!") or has it in
--     capitals ("PRO please") gets the product's details, its video / link and the list of every product with its word. Never on our
--     own messages, a word at most once per 6 hours per person, at most 4 trigger answers an hour per person, each flow and word on / off.
--  5. Signing in (lc126_invite_claim): the guest thread moves into the coach chat with the earlier Instagram / TikTok chat; Kyenzo's
--     inv_hello card is not posted a second time when the feedback already went out.
-- Everything here is security definer with no table grants; the anon functions need the invite token (a capability).

create table if not exists public.lc129_cfg (id int primary key default 1 check (id = 1), settings jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
insert into public.lc129_cfg(id) values (1) on conflict do nothing;
alter table public.lc129_cfg enable row level security;

create table if not exists public.lc129_triggers (
  id uuid primary key default gen_random_uuid(),
  word text not null unique check (word ~ '^[A-Z0-9]{2,20}$'),
  kind text not null default 'product' check (kind in ('product', 'list')),
  title text not null default '' check (char_length(title) <= 60),
  body text not null default '' check (char_length(body) <= 1200),
  video_url text not null default '' check (video_url = '' or video_url ~ '^https://'),
  link_href text not null default '' check (link_href = '' or link_href ~ '^(#[a-z0-9-]{2,40}|https://)'),
  link_label text not null default '' check (char_length(link_label) <= 40),
  enabled boolean not null default true,
  sort int not null default 100,
  hits int not null default 0,
  updated_at timestamptz not null default now());
alter table public.lc129_triggers enable row level security;
insert into public.lc129_triggers(word, kind, title, body, link_href, link_label, sort) values
 ('PRO', 'product', 'Pro membership', 'Pro opens every course level, the full MSPC trainer, my own games as training and coaching on every game you play. You get a schedule built on your own leaks. EUR 199.50 a year (about EUR 3.84 a week) or EUR 39 a month, and you can try it 7 days for EUR 0.', '#upgrades', 'See Pro', 10),
 ('VIP', 'product', 'VIP membership', 'VIP is everything in Pro plus my personal touch: your tokens upfront, the Lanckriet Chess Student title, the Review Vault included and priority in my streams and the community. EUR 299.50 a year.', '#vip', 'See VIP', 20),
 ('VAULT', 'product', 'The Review Vault', 'The Review Vault: every VIP game review I recorded, sorted by theme, so you see how I fix the mistakes you make. One payment of EUR 60, no subscription. Free for VIP.', '#review-vault', 'Open the Vault', 30),
 ('BOOK', 'product', 'The 2000+ Blueprint (e-book)', 'My e-book The 2000+ Blueprint: the exact method I used to climb from 355 to 2105. EUR 9.99, and included in Pro and VIP.', '#books', 'See the book', 40),
 ('KIDS', 'product', 'Kids mode', 'Kids mode: the rules, the basics, puzzles and a friendly bot for children, with reports for the parent. EUR 9.99 a month or EUR 79 a year.', 'https://lanckrietchesstrainerhub.vercel.app/kids', 'See Kids mode', 50),
 ('COACHING', 'product', 'Coaching with me', 'Want me to look at your games personally? VIP members get my priority reviews in the coach chat. Clubs and coaches: see the club offer on the VIP page.', '#vip', 'See VIP and clubs', 60),
 ('LIST', 'list', 'Everything I offer', '', '', '', 90)
on conflict (word) do nothing;

create table if not exists public.lc129_guest (
  id bigserial primary key,
  token text not null,
  from_owner boolean not null,
  kind text not null default 'chat' check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner')),
  status text not null default 'sent' check (status in ('sent', 'draft', 'deleted')),
  body text not null check (char_length(body) between 1 and 2000),
  cta jsonb,
  created_at timestamptz not null default now());
create index if not exists lc129_guest_token on public.lc129_guest(token, id);
create index if not exists lc129_guest_draft on public.lc129_guest(status) where status = 'draft';
alter table public.lc129_guest enable row level security;

create table if not exists public.lc129_trig_log (who text not null, word text not null, at timestamptz not null default now());
create index if not exists lc129_trig_log_who on public.lc129_trig_log(who, at desc);
alter table public.lc129_trig_log enable row level security;

alter table public.lc126_invites add column if not exists arrived_at timestamptz;
alter table public.lc126_invites add column if not exists card jsonb;
alter table public.lc126_invites add column if not exists review text;
alter table public.lc126_invites add column if not exists game jsonb;
alter table public.lc126_invites add column if not exists welcome_at timestamptz;
alter table public.lc126_invites add column if not exists feedback_at timestamptz;
alter table public.lc126_invites add column if not exists pro_at timestamptz;
alter table public.lc126_invites add column if not exists guest_unread int not null default 0;
alter table public.lc126_invites add column if not exists owner_unread int not null default 0;

-- ---------- settings ----------
create or replace function public._lc129_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'welcome_on', true,
    'welcome_body', 'Great, you made it. I''ll have a look at your game with my AI and send you over the feedback.',
    'feedback_on', true, 'feedback_delay_min', 3, 'feedback_mode', 'draft',
    'feedback_body', 'Here is the feedback on your last lost game, {name}.' || chr(10) || '{review}' || chr(10) || 'Tap the card and try to find the better move yourself first.',
    'pro_on', true, 'pro_delay_min', 10, 'pro_mode', 'draft',
    'pro_body', 'This kind of feedback you get for free in the app, on every game you play. To fix these mistakes for good, Pro is the best next step: the courses for your exact leaks, the MSPC trainer and a schedule that follows your games.' || chr(10) || 'Send PRO for the details and a short video, or LIST to see everything I offer.',
    'triggers_on', true, 'list_intro', 'Send one word and I send you the details:')
  || coalesce((select settings from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

-- the product list: every enabled product word with its title
create or replace function public._lc129_list() returns text language sql stable security definer set search_path = public as $$
  select coalesce((public._lc129_cfg() ->> 'list_intro'), 'Send one word:') || chr(10) ||
    coalesce(string_agg('• ' || word || ': ' || title, chr(10) order by sort, word), '')
  from public.lc129_triggers where enabled and kind = 'product' $$;

-- which word does a message ask for? exact ("pro", "Pro!", "pro 🙏") or in capitals inside a sentence ("PRO please")
create or replace function public._lc129_match(p_text text) returns public.lc129_triggers language plpgsql stable security definer set search_path = public as $$
declare t public.lc129_triggers; bare text; caps text[];
begin
  bare := upper(regexp_replace(coalesce(p_text, ''), '[^A-Za-z0-9]+', '', 'g'));
  if char_length(coalesce(p_text, '')) > 300 then return null; end if;
  select * into t from public.lc129_triggers where enabled and word = bare;
  if found then return t; end if;
  caps := array(select m[1] from regexp_matches(coalesce(p_text, ''), '(?:^|[^A-Za-z0-9])([A-Z0-9]{2,20})(?=$|[^A-Za-z0-9])', 'g') as m);
  select * into t from public.lc129_triggers where enabled and word = any(caps) order by sort limit 1;
  if found then return t; end if;
  return null;
end $$;

-- the answer to a word (null = no answer: off, unknown, cooldown, hourly cap)
create or replace function public._lc129_answer(p_who text, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.lc129_triggers; b text; c jsonb := null;
begin
  if not coalesce((public._lc129_cfg() ->> 'triggers_on')::boolean, true) then return null; end if;
  t := public._lc129_match(p_text);
  if t.id is null then return null; end if;
  if exists (select 1 from public.lc129_trig_log where who = p_who and word = t.word and at > now() - interval '6 hours') then return null; end if;
  if (select count(*) from public.lc129_trig_log where who = p_who and at > now() - interval '1 hour') >= 4 then return null; end if;
  insert into public.lc129_trig_log(who, word) values (p_who, t.word);
  update public.lc129_triggers set hits = hits + 1 where id = t.id;
  if t.kind = 'list' then b := public._lc129_list();
  else
    b := t.body || case when t.video_url <> '' then chr(10) || 'Video: ' || t.video_url else '' end
      || chr(10) || chr(10) || public._lc129_list();
  end if;
  if t.link_href <> '' then c := jsonb_build_object('label', coalesce(nullif(t.link_label, ''), 'Open'), 'href', t.link_href); end if;
  return jsonb_build_object('word', t.word, 'body', left(b, 2000), 'cta', c);
end $$;

-- one message to the person behind an invite: the coach chat once they signed in, else the guest thread
create or replace function public._lc129_deliver(p_token text, p_kind text, p_body text, p_cta jsonb, p_status text) returns bigint
language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; nid bigint := null;
begin
  select * into i from public.lc126_invites where token = p_token;
  if not found or coalesce(p_body, '') = '' then return null; end if;
  if i.claimed_uid is not null and p_status = 'sent' then
    perform public._lc72_post(i.claimed_uid, true, 'auto', left(p_body, 2000), p_cta, split_part(i.name, ' ', 1));
    return 0;
  end if;
  insert into public.lc129_guest(token, from_owner, kind, status, body, cta) values (p_token, true, p_kind, p_status, left(p_body, 2000), p_cta) returning id into nid;
  if p_status = 'sent' then update public.lc126_invites set guest_unread = least(guest_unread + 1, 1000) where token = p_token; end if;
  return nid;
end $$;

create or replace function public._lc129_thread(p_token text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'owner', from_owner, 'kind', kind, 'body', body, 'cta', cta, 'at', created_at) order by id), '[]'::jsonb)
  from public.lc129_guest where token = p_token and status = 'sent' $$;

-- ---------- the person (anon, by the token) ----------
create or replace function public.lc129_arrive(p_token text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; cfg jsonb := public._lc129_cfg(); first boolean := false;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.arrived_at is null then
    first := true;
    update public.lc126_invites set arrived_at = now(), opened_at = coalesce(opened_at, now()),
      opened_device = coalesce(opened_device, left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64)) where token = p_token;
    if coalesce((cfg ->> 'welcome_on')::boolean, true) and coalesce(cfg ->> 'welcome_body', '') <> '' then
      perform public._lc129_deliver(p_token, 'welcome', public._lc126_fill(cfg ->> 'welcome_body', split_part(i.name, ' ', 1), '{}'::jsonb), null, 'sent');
      update public.lc126_invites set welcome_at = now() where token = p_token;
    end if;
    if i.lead_id is not null then
      begin
        update public.smm_leads set tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['in_app', 'dm_funnel']) x)), updated_at = now() where id = i.lead_id;
        perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'Opened the app through the personal link', jsonb_build_object('token', left(p_token, 4)));
      exception when others then null; end;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'first', first, 'name', split_part(i.name, ' ', 1), 'username', i.username, 'site', i.site,
    'claimed', i.claimed_uid is not null, 'feedback', i.feedback_at is not null, 'card', i.card is not null, 'messages', public._lc129_thread(p_token));
end $$;

create or replace function public.lc129_thread(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  update public.lc126_invites set guest_unread = 0 where token = p_token and guest_unread > 0;
  return jsonb_build_object('ok', true, 'claimed', i.claimed_uid is not null, 'name', split_part(i.name, ' ', 1), 'messages', public._lc129_thread(p_token));
end $$;

-- the app's review of the last lost game: the board card + the Trimbot's draft (only until the feedback went out)
create or replace function public.lc129_card(p_token text, p_card jsonb, p_review text, p_game jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc126_card(p_card); g jsonb := '{}'::jsonb;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  if c is null then return jsonb_build_object('ok', false, 'error', 'card'); end if;
  if p_game is not null and jsonb_typeof(p_game) = 'object' then
    g := jsonb_build_object('result', public._lc72_clean(p_game ->> 'result', 12), 'site', public._lc72_clean(p_game ->> 'site', 12),
      'opening', public._lc72_clean(p_game ->> 'opening', 80), 'lost', coalesce((p_game ->> 'lost')::boolean, false), 'when', public._lc72_clean(p_game ->> 'when', 30));
  end if;
  update public.lc126_invites set card = c, review = public._lc72_clean(replace(coalesce(p_review, ''), chr(10), ' ¶ '), 1200), game = g
    where token = p_token and feedback_at is null;
  if not found then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- the person writes (before signing in): rate-limited; a trigger word is answered at once
create or replace function public.lc129_say(p_token text, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; b text := public._lc72_clean(p_text, 1000); a jsonb;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  if b = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.claimed_uid is not null then return jsonb_build_object('ok', false, 'error', 'claimed'); end if;
  if (select count(*) from public.lc129_guest where token = p_token and not from_owner and created_at > now() - interval '1 hour') >= 20 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  insert into public.lc129_guest(token, from_owner, kind, body) values (p_token, false, 'chat', b);
  update public.lc126_invites set owner_unread = least(owner_unread + 1, 1000) where token = p_token;
  a := public._lc129_answer('g:' || p_token, b);
  if a is not null then perform public._lc129_deliver(p_token, 'trigger', a ->> 'body', a -> 'cta', 'sent'); end if;
  return jsonb_build_object('ok', true, 'answered', a is not null, 'messages', public._lc129_thread(p_token));
end $$;

-- ---------- the clock: feedback exactly N minutes after arrival, then the follow-up ----------
create or replace function public.lc129_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc129_cfg(); i public.lc126_invites; n_fb int := 0; n_pro int := 0; c jsonb; body text; st text;
begin
  if coalesce((cfg ->> 'feedback_on')::boolean, true) then
    for i in select * from public.lc126_invites where arrived_at is not null and feedback_at is null and card is not null
        and arrived_at <= now() - make_interval(mins => greatest(0, least(120, coalesce((cfg ->> 'feedback_delay_min')::int, 3)))) order by arrived_at limit 50 loop
      st := case when cfg ->> 'feedback_mode' = 'auto' then 'sent' else 'draft' end;
      body := public._lc126_fill(replace(cfg ->> 'feedback_body', '{review}', replace(coalesce(i.review, ''), ' ¶ ', chr(10))), split_part(i.name, ' ', 1), '{}'::jsonb);
      c := jsonb_build_object('label', 'Find the better move', 'href', '#fix-moment', 'card', i.card);
      perform public._lc129_deliver(i.token, 'feedback', body, c, st);
      update public.lc126_invites set feedback_at = now() where token = i.token;
      if i.lead_id is not null then begin perform public._smm_log(i.workspace_id, 'invite', i.lead_id, case when st = 'sent' then 'Game feedback sent in the app' else 'Game feedback ready to send (#dm-funnel)' end, '{}'::jsonb); exception when others then null; end; end if;
      n_fb := n_fb + 1;
    end loop;
  end if;
  if coalesce((cfg ->> 'pro_on')::boolean, true) then
    for i in select v.* from public.lc126_invites v where v.feedback_at is not null and v.pro_at is null
        and v.feedback_at <= now() - make_interval(mins => greatest(0, least(1440, coalesce((cfg ->> 'pro_delay_min')::int, 10))))
        and not exists (select 1 from public.lc129_guest g where g.token = v.token and g.kind = 'feedback' and g.status = 'draft') order by v.feedback_at limit 50 loop
      st := case when cfg ->> 'pro_mode' = 'auto' then 'sent' else 'draft' end;
      perform public._lc129_deliver(i.token, 'pro', public._lc126_fill(cfg ->> 'pro_body', split_part(i.name, ' ', 1), '{}'::jsonb), jsonb_build_object('label', 'See Pro', 'href', '#upgrades'), st);
      update public.lc126_invites set pro_at = now() where token = i.token;
      n_pro := n_pro + 1;
    end loop;
  end if;
  return jsonb_build_object('feedback', n_fb, 'pro', n_pro);
end $$;

-- ---------- a member's message in the coach chat: trigger words ----------
create or replace function public._lc129_tg_member() returns trigger language plpgsql security definer set search_path = public as $$
declare a jsonb;
begin
  if new.from_owner or new.kind <> 'chat' then return new; end if;     /* our own messages never trigger: no loops */
  begin
    a := public._lc129_answer('u:' || new.user_id::text, new.body);
    if a is not null then perform public._lc72_post(new.user_id, true, 'auto', a ->> 'body', a -> 'cta', ''); end if;
  exception when others then null; end;                                 /* a trigger answer may never block the member's message */
  return new;
end $$;
drop trigger if exists lc129_member_words on public.lc72_msgs;
create trigger lc129_member_words after insert on public.lc72_msgs for each row execute function public._lc129_tg_member();

-- ---------- signing in: the guest thread comes along ----------
create or replace function public._lc129_tg_claim() returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if old.claimed_uid is null and new.claimed_uid is not null then
    for m in select * from public.lc129_guest where token = new.token and status = 'sent' order by id loop
      insert into public.lc72_msgs(user_id, from_owner, kind, body, cta, created_at)
        values (new.claimed_uid, m.from_owner, case when m.from_owner then 'auto' else 'import' end, m.body, m.cta, least(m.created_at, now() - interval '1 second'));
    end loop;
    /* drafts still waiting go to the coach chat when Kyenzo sends them */
  end if;
  return new;
end $$;
drop trigger if exists lc129_claim on public.lc126_invites;
create trigger lc129_claim after update of claimed_uid on public.lc126_invites for each row execute function public._lc129_tg_claim();

-- lc126_invite_claim (9.94.0) posted inv_hello with the card; once the feedback went out through the guest thread it stays silent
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
  if public._lc126_card(p_card) is not null and i.feedback_at is null and i.arrived_at is null then sent := public._lc126_post(uid, 'inv_hello', nm, p_ctx, p_card, '#fix-moment'); end if;
  return jsonb_build_object('ok', true, 'imported', n, 'sent', sent);
end $$;

-- ---------- Kyenzo (admin) ----------
create or replace function public.lc129_admin(p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc129_cfg(),
    'triggers', coalesce((select jsonb_agg(to_jsonb(t) order by t.sort, t.word) from public.lc129_triggers t), '[]'::jsonb),
    'drafts', (select count(*) from public.lc129_guest where status = 'draft'),
    'threads', coalesce((select jsonb_agg(jsonb_build_object('token', v.token, 'name', v.name, 'username', v.username, 'site', v.site, 'platform', v.platform,
        'created_at', v.created_at, 'arrived_at', v.arrived_at, 'feedback_at', v.feedback_at, 'pro_at', v.pro_at, 'claimed', v.claimed_uid is not null, 'email', v.claimed_email,
        'card', v.card, 'review', replace(coalesce(v.review, ''), ' ¶ ', chr(10)), 'game', v.game, 'unread', v.owner_unread,
        'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'owner', g.from_owner, 'kind', g.kind, 'status', g.status, 'body', g.body, 'card', g.cta -> 'card', 'at', g.created_at) order by g.id), '[]'::jsonb)
                     from public.lc129_guest g where g.token = v.token and g.status <> 'deleted'))
        order by coalesce(v.arrived_at, v.created_at) desc)
      from (select * from public.lc126_invites where coalesce(arrived_at, created_at) > now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30)))) order by coalesce(arrived_at, created_at) desc limit 100) v), '[]'::jsonb));
end $$;

create or replace function public.lc129_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; k text; b boolean;
begin
  perform public._lc_require_admin();
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  foreach k in array array['welcome_on', 'feedback_on', 'pro_on', 'triggers_on'] loop
    if p ? k then b := (p ->> k)::boolean; o := o || jsonb_build_object(k, b); end if;
  end loop;
  foreach k in array array['welcome_body', 'feedback_body', 'pro_body', 'list_intro'] loop
    if p ? k then o := o || jsonb_build_object(k, left(regexp_replace(coalesce(p ->> k, ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500)); end if;
  end loop;
  if p ? 'feedback_delay_min' then o := o || jsonb_build_object('feedback_delay_min', greatest(0, least(120, coalesce((p ->> 'feedback_delay_min')::int, 3)))); end if;
  if p ? 'pro_delay_min' then o := o || jsonb_build_object('pro_delay_min', greatest(0, least(1440, coalesce((p ->> 'pro_delay_min')::int, 10)))); end if;
  if p ->> 'feedback_mode' in ('auto', 'draft') then o := o || jsonb_build_object('feedback_mode', p ->> 'feedback_mode'); end if;
  if p ->> 'pro_mode' in ('auto', 'draft') then o := o || jsonb_build_object('pro_mode', p ->> 'pro_mode'); end if;
  if coalesce(o ->> 'feedback_body', 'x') = '' or coalesce(o ->> 'welcome_body', 'x') = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  update public.lc129_cfg set settings = settings || o, updated_at = now() where id = 1;
  return jsonb_build_object('ok', true, 'cfg', public._lc129_cfg());
end $$;

create or replace function public.lc129_trigger_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare w text := upper(regexp_replace(coalesce(p ->> 'word', ''), '[^A-Za-z0-9]', '', 'g')); r public.lc129_triggers;
begin
  perform public._lc_require_admin();
  if w !~ '^[A-Z0-9]{2,20}$' then return jsonb_build_object('ok', false, 'error', 'word'); end if;
  if coalesce(p ->> 'video_url', '') <> '' and p ->> 'video_url' !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'video_url'); end if;
  if coalesce(p ->> 'link_href', '') <> '' and p ->> 'link_href' !~ '^(#[a-z0-9-]{2,40}|https://)' then return jsonb_build_object('ok', false, 'error', 'link_href'); end if;
  insert into public.lc129_triggers(id, word, kind, title, body, video_url, link_href, link_label, enabled, sort, updated_at)
  values (coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid()), w, case when p ->> 'kind' = 'list' then 'list' else 'product' end,
    public._lc72_clean(p ->> 'title', 60), left(regexp_replace(coalesce(p ->> 'body', ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1200),
    coalesce(p ->> 'video_url', ''), coalesce(p ->> 'link_href', ''), public._lc72_clean(p ->> 'link_label', 40), coalesce((p ->> 'enabled')::boolean, true),
    greatest(0, least(999, coalesce((p ->> 'sort')::int, 100))), now())
  on conflict (id) do update set word = excluded.word, kind = excluded.kind, title = excluded.title, body = excluded.body, video_url = excluded.video_url,
    link_href = excluded.link_href, link_label = excluded.link_label, enabled = excluded.enabled, sort = excluded.sort, updated_at = now()
  returning * into r;
  return jsonb_build_object('ok', true, 'trigger', to_jsonb(r));
exception when unique_violation then return jsonb_build_object('ok', false, 'error', 'duplicate');
end $$;

create or replace function public.lc129_trigger_delete(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._lc_require_admin(); delete from public.lc129_triggers where id = p_id; return jsonb_build_object('ok', found); end $$;

-- what would a message get? (the owner's test box, nothing is logged or sent)
create or replace function public.lc129_trigger_test(p_text text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t public.lc129_triggers;
begin
  perform public._lc_require_admin();
  t := public._lc129_match(p_text);
  if t.id is null then return jsonb_build_object('ok', true, 'word', null); end if;
  return jsonb_build_object('ok', true, 'word', t.word, 'body', case when t.kind = 'list' then public._lc129_list() else t.body || case when t.video_url <> '' then chr(10) || 'Video: ' || t.video_url else '' end || chr(10) || chr(10) || public._lc129_list() end);
end $$;

-- a draft: send (optionally edited), or delete
create or replace function public.lc129_draft(p_id bigint, p_action text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc129_guest; i public.lc126_invites; b text;
begin
  perform public._lc_require_admin();
  select * into g from public.lc129_guest where id = p_id and status = 'draft' for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  if p_action = 'delete' then update public.lc129_guest set status = 'deleted' where id = p_id; return jsonb_build_object('ok', true); end if;
  b := left(regexp_replace(coalesce(nullif(p_body, ''), g.body), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 2000);
  select * into i from public.lc126_invites where token = g.token;
  if i.claimed_uid is not null then
    perform public._lc72_post(i.claimed_uid, true, 'auto', b, g.cta, split_part(i.name, ' ', 1));
    update public.lc129_guest set status = 'deleted' where id = p_id;
  else
    update public.lc129_guest set status = 'sent', body = b, created_at = now() where id = p_id;
    update public.lc126_invites set guest_unread = least(guest_unread + 1, 1000) where token = g.token;
  end if;
  if g.kind = 'feedback' then update public.lc126_invites set feedback_at = now() where token = g.token; end if;   /* the follow-up counts from the real send */
  return jsonb_build_object('ok', true, 'to', case when i.claimed_uid is not null then 'coach_chat' else 'guest' end);
end $$;

-- Kyenzo writes himself (a human extra after the automation)
create or replace function public.lc129_owner_say(p_token text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare b text := left(regexp_replace(coalesce(p_body, ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 2000);
begin
  perform public._lc_require_admin();
  if btrim(b) = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if public._lc129_deliver(p_token, 'owner', b, null, 'sent') is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  update public.lc126_invites set owner_unread = 0 where token = p_token;
  return jsonb_build_object('ok', true);
end $$;


-- ---------- a new lead says where it came from (IG / TT) ----------
create or replace function public._lc129_tg_src() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.platform in ('instagram', 'tiktok') then
    new.tags := (select array(select distinct x from unnest(coalesce(new.tags, '{}') || array[case new.platform when 'instagram' then 'IG' else 'TT' end]) x));
  end if;
  return new;
end $$;
do $t$ begin
  if to_regclass('public.smm_leads') is not null then
    drop trigger if exists lc129_src on public.smm_leads;
    create trigger lc129_src before insert on public.smm_leads for each row execute function public._lc129_tg_src();
  end if;
end $t$;

-- ---------- grants ----------
revoke all on table public.lc129_cfg, public.lc129_triggers, public.lc129_guest, public.lc129_trig_log from anon, authenticated;
revoke all on function public._lc129_cfg(), public._lc129_list(), public._lc129_match(text), public._lc129_answer(text, text), public._lc129_deliver(text, text, text, jsonb, text),
  public._lc129_thread(text), public.lc129_tick(), public._lc129_tg_member(), public._lc129_tg_claim(), public._lc129_tg_src() from public, anon, authenticated;
revoke all on function public.lc129_arrive(text, text), public.lc129_thread(text), public.lc129_card(text, jsonb, text, jsonb), public.lc129_say(text, text),
  public.lc129_admin(int), public.lc129_cfg_save(jsonb), public.lc129_trigger_save(jsonb), public.lc129_trigger_delete(uuid), public.lc129_trigger_test(text),
  public.lc129_draft(bigint, text, text), public.lc129_owner_say(text, text) from public;
grant execute on function public.lc129_arrive(text, text), public.lc129_thread(text), public.lc129_card(text, jsonb, text, jsonb), public.lc129_say(text, text) to anon, authenticated;
revoke execute on function public.lc129_admin(int), public.lc129_cfg_save(jsonb), public.lc129_trigger_save(jsonb), public.lc129_trigger_delete(uuid), public.lc129_trigger_test(text),
  public.lc129_draft(bigint, text, text), public.lc129_owner_say(text, text) from anon;   /* Supabase grants new functions to anon by default */
grant execute on function public.lc129_admin(int), public.lc129_cfg_save(jsonb), public.lc129_trigger_save(jsonb), public.lc129_trigger_delete(uuid), public.lc129_trigger_test(text),
  public.lc129_draft(bigint, text, text), public.lc129_owner_say(text, text), public.lc126_invite_claim(text, jsonb, jsonb, text) to authenticated;

-- the clock (pg_cron in Supabase; skipped where pg_cron is not installed, as in the local tests)
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc129-tick';
    perform cron.schedule('lc129-tick', '* * * * *', 'select public.lc129_tick()');
  end if;
exception when others then raise notice 'lc129-tick not scheduled: %', sqlerrm;
end $c$;
