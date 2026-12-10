-- LC136 (9.100.0): "Onboarding & DM Links" in the Social Media Manager's Automations tab, and what the app does when such a link opens.
--   General link   https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&source=tiktok   (TikTok, a bio, any outreach)
--   Personal link  https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=<code>&platform=instagram|messenger[&u=&site=]
-- The personal link's "lead" is the code of the lead's personal invite (lc126_invites.token, 12 random characters), never the database id
-- of the lead: whoever has the link sees that lead's chat, so it must not be guessable, it can expire and it is used once per device.
--   1. smm_onboard_link(ws, lead) (editor, the owner workspace): makes or reuses the lead's invite (_smm_invite_auto), returns the link and
--      the message to paste (the workspace's own template, settings.onboard_msg). smm_onboard_msg_save keeps the two templates.
--   2. lc136_open(code, device) (anon): checks the personal link (unknown, expired after 60 days unopened, used on another device after
--      sign-in), imports the lead's Instagram / Messenger chat into the guest thread (lc129_guest kind 'import', deduplicated, newer DMs on
--      later opens) and answers the name and chess account. A refused link falls back to the general flow in the app.
--   3. lc136_session(device, source, platform, username, site, code) (anon): the general link. One DM session per device (an lc126_invites
--      row of kind 'general' with its guest thread, so Kyenzo's welcome, the Trimbot review, the tour and the check-in work as for a personal
--      link); once the person gives a Chess.com / Lichess name it becomes a lead in the owner workspace (source 'app_link', platform from
--      the source: TikTok, Instagram, Messenger). At most 5 sessions a day per device and 300 an hour in all.
--   4. The guest thread is shown in time order (imported chat first) and the coach-chat copy at sign-in skips the imported lines, because
--      lc126_invite_claim imports the chat itself: nothing doubles.
--   5. smm_onboard_stats(ws): opens per source, personal links made / opened / signed in (the Automations card).

-- ---------- columns ----------
alter table public.lc126_invites add column if not exists kind text not null default 'personal';
alter table public.lc126_invites add column if not exists source text not null default '';
alter table public.lc126_invites add column if not exists history_at timestamptz;
alter table public.lc126_invites drop constraint if exists lc126_invites_kind_check;
alter table public.lc126_invites add constraint lc126_invites_kind_check check (kind in ('personal', 'general'));
create index if not exists lc126_invites_general on public.lc126_invites(opened_device, created_at) where kind = 'general';

alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell', 'import'));

alter table public.smm_leads drop constraint if exists smm_leads_source_check;
alter table public.smm_leads add constraint smm_leads_source_check check (source = any (array['inbound_dm', 'comment_keyword', 'comment', 'story_reply', 'follow_draft', 'like_draft', 'manual', 'import', 'capture', 'dm_sync', 'dm_import', 'app_link']));

-- ---------- the links ----------
create or replace function public._lc136_pf(p text) returns text language sql immutable as $$
  select case p when 'tiktok' then 'TikTok' when 'instagram' then 'Instagram' when 'facebook' then 'Messenger' when 'messenger' then 'Messenger' else 'Earlier chat' end $$;
create or replace function public._lc136_url(p_token text, p_platform text, p_u text, p_s text) returns text language sql immutable as $$
  select 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=' || p_token
    || '&platform=' || case when p_platform in ('facebook', 'messenger') then 'messenger' else 'instagram' end
    || case when coalesce(p_u, '') ~ '^[A-Za-z0-9_-]{2,30}$' then '&u=' || p_u || '&site=' || case when p_s = 'lichess' then 'lichess' else 'chesscom' end else '' end $$;
create or replace function public._lc136_source(p text) returns text language sql immutable as $$
  select coalesce(nullif(left(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9_-]', '', 'g'), 24), ''), 'direct') $$;
create or replace function public._lc136_general_url(p_source text) returns text language sql immutable as $$
  select 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&source=' || public._lc136_source(p_source) $$;
-- the platform a general link stands for (the lead's platform)
create or replace function public._lc136_platform(p_platform text, p_source text) returns text language sql immutable as $$
  select case
    when lower(coalesce(p_platform, '')) in ('messenger', 'facebook', 'fb') or lower(coalesce(p_source, '')) ~ '^(messenger|facebook|fb)' then 'facebook'
    when lower(coalesce(p_platform, '')) in ('instagram', 'ig') or lower(coalesce(p_source, '')) ~ '^(instagram|insta|ig)' then 'instagram'
    when lower(coalesce(p_platform, '')) = 'tiktok' or lower(coalesce(p_source, '')) ~ '^(tiktok|tt|tk)' then 'tiktok'
    else 'tiktok' end $$;

create or replace function public._lc136_settings(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'onboard_msg', 'Here is your personal link, {first_name}: {link} It opens your last lost game with my review straight away, and our chat comes along into the app.',
    'onboard_general_msg', 'Here you go: {link} It finds your last lost game and shows you the moment it went wrong, with my review.')
  || coalesce((select jsonb_strip_nulls(jsonb_build_object('onboard_msg', nullif(settings ->> 'onboard_msg', ''), 'onboard_general_msg', nullif(settings ->> 'onboard_general_msg', '')))
       from public.smm_workspaces where id = p_ws), '{}'::jsonb) $$;

-- ---------- 1. the owner: one click per lead ----------
create or replace function public.smm_onboard_link(p_ws uuid, p_lead uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; i public.lc126_invites; st jsonb; first text; url text; msg text; gen boolean := false;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into i from public.lc126_invites where false;           /* an empty record: a general link has no invite */
  select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_lead'); end if;
  st := public._lc136_settings(p_ws);
  first := coalesce(nullif(split_part(coalesce(nullif(l.display_name, ''), ''), ' ', 1), ''), 'there');
  if not public._smm_app_ok(p_ws) then
    url := coalesce(nullif((select settings ->> 'app_link' from public.smm_workspaces where id = p_ws), ''), public._lc136_general_url(l.platform)); gen := true;
  elsif l.platform = 'tiktok' then
    url := public._lc136_general_url('tiktok'); gen := true;        /* TikTok has no chat to bring along: the general link */
  else
    perform public._smm_invite_auto(p_ws, p_lead);                    /* makes it, or reuses the open one of the last 30 days */
    select * into i from public.lc126_invites where lead_id = p_lead and claimed_uid is null order by created_at desc limit 1;
    if not found then select * into i from public.lc126_invites where lead_id = p_lead order by created_at desc limit 1; end if;
    if not found then return jsonb_build_object('ok', false, 'error', 'no_invite'); end if;
    url := public._lc136_url(i.token, l.platform, i.username, i.site);
  end if;
  msg := replace(replace(st ->> case when gen then 'onboard_general_msg' else 'onboard_msg' end, '{first_name}', first), '{link}', url);
  if position(url in msg) = 0 then msg := msg || ' ' || url; end if;
  return jsonb_build_object('ok', true, 'kind', case when gen then 'general' else 'personal' end, 'url', url, 'message', msg,
    'platform', case when l.platform = 'facebook' then 'messenger' else l.platform end, 'handle', l.handle,
    'token', i.token, 'username', coalesce(i.username, ''), 'site', coalesce(i.site, ''),
    'messages', coalesce(jsonb_array_length(i.context), 0) + coalesce((select count(*)::int from public.smm_messages m where m.lead_id = p_lead and m.at > coalesce((select max(nullif(x ->> 'at', '')::timestamptz) from jsonb_array_elements(i.context) x), '-infinity')), 0),
    'expires_at', case when i.token is not null and i.arrived_at is null then i.created_at + interval '60 days' end,
    'opened', i.arrived_at is not null, 'claimed', i.claimed_uid is not null);
end $$;

create or replace function public.smm_onboard_msg_save(p_ws uuid, p_personal text, p_general text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a text := btrim(coalesce(p_personal, '')); b text := btrim(coalesce(p_general, ''));
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if (a <> '' and position('{link}' in a) = 0) or (b <> '' and position('{link}' in b) = 0) then return jsonb_build_object('ok', false, 'error', 'no_link'); end if;
  if char_length(a) > 600 or char_length(b) > 600 then return jsonb_build_object('ok', false, 'error', 'too_long'); end if;
  update public.smm_workspaces set settings = coalesce(settings, '{}'::jsonb) || jsonb_build_object('onboard_msg', a, 'onboard_general_msg', b) where id = p_ws;
  return jsonb_build_object('ok', true, 'settings', public._lc136_settings(p_ws));
end $$;

create or replace function public.smm_onboard_stats(p_ws uuid, p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d int := greatest(1, least(365, coalesce(p_days, 30)));
begin
  if not public._smm_can(p_ws, 'viewer') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if not public._smm_app_ok(p_ws) then return jsonb_build_object('ok', true, 'general', '[]'::jsonb, 'personal', '{}'::jsonb); end if;
  return jsonb_build_object('ok', true, 'days', d,
    'general', coalesce((select jsonb_agg(x order by x ->> 'source') from (select jsonb_build_object('source', source, 'sessions', count(*), 'named', count(*) filter (where username <> ''),
        'leads', count(*) filter (where lead_id is not null), 'tour', count(*) filter (where tour_done_at is not null), 'signed_in', count(*) filter (where claimed_uid is not null)) x
      from public.lc126_invites where kind = 'general' and created_at > now() - make_interval(days => d) group by source) s), '[]'::jsonb),
    'personal', (select jsonb_build_object('made', count(*), 'opened', count(*) filter (where arrived_at is not null), 'signed_in', count(*) filter (where claimed_uid is not null),
        'tour', count(*) filter (where tour_done_at is not null))
      from public.lc126_invites v where v.kind = 'personal' and v.workspace_id = p_ws and v.created_at > now() - make_interval(days => d)));
end $$;

-- ---------- 2. the chat into the guest thread ----------
create or replace function public._lc136_history(p_token text) returns int language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; ctx jsonb := '[]'::jsonb; last_at timestamptz; v_max timestamptz; m jsonb; n int := 0; t0 timestamptz; k int := 0; ts timestamptz; b text; pf text;
begin
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return 0; end if;
  select max(created_at) into last_at from public.lc129_guest where token = p_token and kind = 'import';
  if last_at is null then
    ctx := coalesce(i.context, '[]'::jsonb);
    select max(nullif(x ->> 'at', '')::timestamptz) into v_max from jsonb_array_elements(ctx) x;
    if i.lead_id is not null then
      ctx := ctx || coalesce((select jsonb_agg(jsonb_build_object('dir', s.dir, 'body', left(s.body, 1500), 'at', s.at) order by s.at)
        from (select * from public.smm_messages where lead_id = i.lead_id and coalesce(body, '') <> '' and at > coalesce(v_max, '-infinity') order by at desc limit 500) s), '[]'::jsonb);
    end if;
  elsif i.lead_id is not null then
    /* a later open: only what was said since */
    ctx := coalesce((select jsonb_agg(jsonb_build_object('dir', s.dir, 'body', left(s.body, 1500), 'at', s.at) order by s.at)
      from (select * from public.smm_messages where lead_id = i.lead_id and coalesce(body, '') <> '' and at > last_at order by at limit 500) s), '[]'::jsonb);
  end if;
  if jsonb_array_length(ctx) = 0 then update public.lc126_invites set history_at = coalesce(history_at, now()) where token = p_token; return 0; end if;
  pf := public._lc136_pf(i.platform);
  t0 := now() - interval '1 minute' * (jsonb_array_length(ctx) + 2);
  for m in select value from jsonb_array_elements(ctx) loop
    k := k + 1;
    if coalesce(btrim(m ->> 'body'), '') = '' then continue; end if;
    ts := least(coalesce(nullif(m ->> 'at', '')::timestamptz, t0 + interval '1 minute' * k), now() - interval '2 seconds');
    b := left(pf || ' · ' || (m ->> 'body'), 2000);
    if exists (select 1 from public.lc129_guest g where g.token = p_token and g.kind = 'import' and g.created_at = ts and g.body = b) then continue; end if;
    insert into public.lc129_guest(token, from_owner, kind, status, body, created_at) values (p_token, (m ->> 'dir') = 'out', 'import', 'sent', b, ts);
    n := n + 1;
  end loop;
  update public.lc126_invites set history_at = now() where token = p_token;
  return n;
end $$;

create or replace function public.lc136_open(p_token text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.lc126_invites; dv text := left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64); n int := 0;
begin
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.kind = 'general' and coalesce(i.opened_device, '') <> dv then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.arrived_at is null and i.claimed_uid is null and i.created_at < now() - interval '60 days' then return jsonb_build_object('ok', false, 'error', 'expired'); end if;
  if i.claimed_uid is not null and coalesce(i.opened_device, '') <> dv then return jsonb_build_object('ok', false, 'error', 'used'); end if;
  update public.lc126_invites set opened_at = coalesce(opened_at, now()), opens = least(opens + 1, 100000),
    opened_device = coalesce(opened_device, nullif(dv, '')) where token = p_token;
  if i.claimed_uid is null then n := public._lc136_history(p_token); end if;
  return jsonb_build_object('ok', true, 'kind', i.kind, 'name', split_part(i.name, ' ', 1), 'username', i.username, 'site', i.site,
    'platform', case when i.platform = 'facebook' then 'messenger' else i.platform end, 'lead', i.lead_id is not null,
    'imported', n, 'history', (select count(*) from public.lc129_guest where token = p_token and kind = 'import'), 'claimed', i.claimed_uid is not null);
end $$;

-- ---------- 3. the general link: a DM session per device, a lead once a name is known ----------
create or replace function public.lc136_session(p_device text, p_source text, p_platform text, p_username text, p_site text, p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dv text := coalesce(p_device, ''); src text := public._lc136_source(p_source); pf text := public._lc136_platform(p_platform, p_source);
  u text := btrim(coalesce(p_username, '')); s text := coalesce(p_site, ''); i public.lc126_invites; ws uuid; lid uuid; made boolean := false; n int;
begin
  if dv !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if u ~* '^https?://' then u := regexp_replace(u, '^.*/(member|@)/([A-Za-z0-9_-]+).*$', '\2'); end if;
  if u <> '' and u !~ '^[A-Za-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'error', 'bad_username'); end if;
  s := case when s = 'lichess' then 'lichess' when u <> '' then 'chesscom' else '' end;
  select id into ws from public.smm_workspaces where kind = 'owner' order by created_at limit 1;
  select * into i from public.lc126_invites where false;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' then
    select * into i from public.lc126_invites where token = p_token and kind = 'general' and opened_device = dv for update;
  end if;
  if i.token is null then
    select * into i from public.lc126_invites where kind = 'general' and opened_device = dv and claimed_uid is null and created_at > now() - interval '30 days'
      order by created_at desc limit 1 for update;
  end if;
  if i.token is null then
    /* loop and spam guard: 5 new sessions a day per device, 300 an hour in all */
    select count(*) into n from public.lc126_invites where kind = 'general' and opened_device = dv and created_at > now() - interval '1 day';
    if n >= 5 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
    select count(*) into n from public.lc126_invites where kind = 'general' and created_at > now() - interval '1 hour';
    if n >= 300 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
    insert into public.lc126_invites(token, workspace_id, kind, source, platform, name, site, username, context, opened_device, opened_at)
      values (replace(replace(replace(encode(gen_random_bytes(9), 'base64'), '+', '-'), '/', '_'), '=', ''), ws, 'general', src, pf, u, s, u, '[]'::jsonb, dv, now())
      returning * into i;
    made := true;
  elsif u <> '' and (i.username = '' or i.username <> u) then
    update public.lc126_invites set username = u, site = s, name = case when name = '' then u else name end where token = i.token returning * into i;
  end if;
  /* a name = a real person: a lead in the owner workspace (one per chess name and platform) */
  if u <> '' and i.lead_id is null and ws is not null then
    begin
      select id into lid from public.smm_leads where workspace_id = ws and source = 'app_link' and platform = pf and lower(display_name) = lower(u) limit 1;
      if lid is null then
        insert into public.smm_leads(workspace_id, platform, handle, ext_user_id, display_name, source, source_ref, source_topic, tags)
          values (ws, pf, '', 'app:' || lower(u), u, 'app_link', src, 'app link', array['app_link', 'in_app', 'dm_funnel'])
          on conflict do nothing returning id into lid;
        if lid is null then select id into lid from public.smm_leads where workspace_id = ws and platform = pf and ext_user_id = 'app:' || lower(u) limit 1; end if;
        if lid is not null then perform public._smm_log(ws, 'invite', lid, 'New lead from the general app link (' || src || ')', jsonb_build_object('username', u, 'site', s)); end if;
      end if;
      if lid is not null then update public.lc126_invites set lead_id = lid where token = i.token returning * into i; end if;
    exception when others then raise notice 'lc136 lead: %', sqlerrm; end;
  end if;
  return jsonb_build_object('ok', true, 'token', i.token, 'made', made, 'source', i.source, 'platform', case when i.platform = 'facebook' then 'messenger' else i.platform end,
    'username', i.username, 'site', i.site, 'lead', i.lead_id is not null, 'claimed', i.claimed_uid is not null);
end $$;

-- ---------- 4. time order, and no double chat at sign-in ----------
create or replace function public._lc129_thread(p_token text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'owner', from_owner, 'kind', kind, 'body', body, 'cta', cta, 'at', created_at) order by created_at, id), '[]'::jsonb)
  from public.lc129_guest where token = p_token and status = 'sent' $$;

create or replace function public._lc129_tg_claim() returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if old.claimed_uid is null and new.claimed_uid is not null then
    /* the imported chat is not copied: lc126_invite_claim imports it (with the DMs that came after) */
    for m in select * from public.lc129_guest where token = new.token and status = 'sent' and kind <> 'import' order by created_at, id loop
      insert into public.lc72_msgs(user_id, from_owner, kind, body, cta, created_at)
        values (new.claimed_uid, m.from_owner, case when m.from_owner then 'auto' else 'import' end, m.body, m.cta, least(m.created_at, now() - interval '1 second'));
    end loop;
  end if;
  return new;
end $$;

-- the 9.96.0 claim with the Messenger label (the rest unchanged)
create or replace function public.lc126_invite_claim(p_token text, p_card jsonb, p_ctx jsonb, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_email text := public._lc72_email(); i public.lc126_invites; m jsonb; n int := 0; t0 timestamptz;
  pf text; nm text := public._lc72_clean(p_name, 40); sent boolean := false; last_at timestamptz; ctx jsonb;
begin
  if uid is null or v_email = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' then return jsonb_build_object('ok', false, 'error', 'bad_token'); end if;
  select * into i from public.lc126_invites where token = p_token for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if i.claimed_uid is not null and i.claimed_uid <> uid then return jsonb_build_object('ok', false, 'error', 'claimed'); end if;
  if public._lc72_admin() or v_email = public._lc72_owner_email() then return jsonb_build_object('ok', false, 'error', 'owner'); end if;
  if nm = '' then nm := split_part(i.name, ' ', 1); end if;
  if i.claimed_uid is null then
    ctx := coalesce(i.context, '[]'::jsonb);
    if i.lead_id is not null and i.kind = 'personal' then
      select max(nullif(x ->> 'at', '')::timestamptz) into last_at from jsonb_array_elements(ctx) x;
      ctx := ctx || coalesce((select jsonb_agg(jsonb_build_object('dir', s.dir, 'body', left(s.body, 1500), 'at', s.at) order by s.at)
        from (select * from public.smm_messages where lead_id = i.lead_id and coalesce(body, '') <> '' and at > coalesce(last_at, '-infinity') order by at limit 500) s), '[]'::jsonb);
    end if;
    pf := public._lc136_pf(i.platform);
    insert into public.lc72_threads(user_id, email, name) values (uid, v_email, coalesce(nullif(nm, ''), 'Member')) on conflict (user_id) do nothing;
    t0 := now() - interval '1 minute' * (jsonb_array_length(ctx) + 1);
    for m in select value from jsonb_array_elements(ctx) loop
      n := n + 1;
      insert into public.lc72_msgs(user_id, from_owner, kind, body, cta, created_at)
        values (uid, (m ->> 'dir') = 'out', 'import', pf || ' · ' || left(coalesce(m ->> 'body', ''), 1990), null,
          least(coalesce(nullif(m ->> 'at', '')::timestamptz, t0 + interval '1 minute' * n), now() - interval '1 second'));
    end loop;
    update public.lc126_invites set claimed_at = now(), claimed_uid = uid, claimed_email = v_email, context = ctx where token = p_token;
    if i.lead_id is not null then
      update public.smm_leads set app_email = coalesce(app_email, v_email), tags = (select array(select distinct x from unnest(coalesce(tags, '{}') || array['in_app']) x)), updated_at = now() where id = i.lead_id;
      perform public._smm_log(i.workspace_id, 'invite', i.lead_id, 'Opened the app and signed in', jsonb_build_object('email', v_email, 'messages', n));
    end if;
  end if;
  if public._lc126_card(p_card) is not null and i.feedback_at is null and i.arrived_at is null then sent := public._lc126_post(uid, 'inv_hello', nm, p_ctx, p_card, '#fix-moment'); end if;
  return jsonb_build_object('ok', true, 'imported', n, 'sent', sent);
end $$;

-- ---------- grants ----------
revoke all on function public._lc136_settings(uuid), public._lc136_history(text) from public, anon, authenticated;
revoke all on function public.smm_onboard_link(uuid, uuid), public.smm_onboard_msg_save(uuid, text, text), public.smm_onboard_stats(uuid, int),
  public.lc136_open(text, text), public.lc136_session(text, text, text, text, text, text) from public;
grant execute on function public.lc136_open(text, text), public.lc136_session(text, text, text, text, text, text) to anon, authenticated;
revoke execute on function public.smm_onboard_link(uuid, uuid), public.smm_onboard_msg_save(uuid, text, text), public.smm_onboard_stats(uuid, int) from anon;
grant execute on function public.smm_onboard_link(uuid, uuid), public.smm_onboard_msg_save(uuid, text, text), public.smm_onboard_stats(uuid, int) to authenticated;
revoke execute on function public.lc126_invite_claim(text, jsonb, jsonb, text) from public, anon;
grant execute on function public.lc126_invite_claim(text, jsonb, jsonb, text) to authenticated;
