-- LC132 (9.96.0): the DM funnel live on Instagram: tags, openers in Kyenzo's style, the bridge with a personal link,
-- the whole chat into the app, the PRO choice menu (explanation / video / tour) and a bulk update to every open DM.
--  1. Tags: _smm_retag(ws) keeps the managed tags right on every lead (new_lead, dm_ig, dm_tt, in_app and, in the owner
--     workspace, pro / vip / ebook / trial from the linked app account); a lead is linked to its app account when its personal link
--     was claimed. Runs every hour (pg_cron lc132-smm-hourly) and from the Inbox ("Fix tags now"). New messages tag at once.
--  2. Openers: default openers per trigger for the owner workspace (only where none exist): "hey, thanks for the follow. How is your
--     chess going?" with follow-ups per kind of answer ("what is holding you back?"), written in the style of Kyenzo's own sent DMs
--     (_smm_style: his greeting word, capital or not, a full stop at the end or not). _smm_open_drafts(ws) gives every open lead without a
--     pending draft one draft: the opener (we never wrote) or a suggested reply (they wrote last). Drafts are never sent by themselves.
--  3. The bridge: when they answer our "what is holding you back?" the owner workspace drafts the bridge to the app with {app_link}:
--     a personal invite link per lead (lc126_invites, made once and reused), with the chess username when they wrote a Chess.com or
--     Lichess profile link. Without the owner workspace {app_link} is the general link.
--  4. The whole chat: a personal link carries up to 500 DMs, and signing in also brings the DMs that came after the link was made.
--  5. PRO menu (lc129_triggers kind 'menu', options): PRO answers with 1 Explanation, 2 Video, 3 Interactive tour (#pro-tour);
--     a reply "1" / "2" / "3" within 30 minutes (or a tap on the buttons, cta.opts) gets that option. Kyenzo can send any word or
--     option himself (lc129_owner_send) from #dm-funnel.
--  6. Bulk update (smm_bulk): a preview, then one draft per open DM with a personal link ({app_link}) and light variation
--     ({hey|hi}), sent in batches with pauses by the social function (/smm/bulk/run) only inside Instagram's 24 h window;
--     everything else waits as a Copy & open draft. One bulk message per person per 7 days.
-- No secret and no token in this file. Every new table: RLS on, no grants. Owner RPCs are revoked from anon.

-- ---------------- columns and constraints ----------------
-- fix: since 9.94.0 every 'invite' line in the Activity log broke the check, so "Personal app link" (smm_invite_create) and claiming a
-- link with a lead failed with an error. The log now accepts 'invite' (and 'bulk' for the bulk update).
alter table public.smm_log drop constraint if exists smm_log_kind_check;
alter table public.smm_log add constraint smm_log_kind_check check (kind in ('trigger', 'stage', 'pin', 'draft', 'sent', 'would_send', 'skipped_dup', 'skipped_cap',
  'skipped_window', 'skipped_guard', 'tag', 'sync', 'ai', 'error', 'setting', 'analysis', 'ab', 'invite', 'bulk'));
alter table public.smm_leads add column if not exists bridge_at timestamptz;
alter table public.smm_drafts add column if not exists bulk_id uuid;
alter table public.smm_drafts drop constraint if exists smm_drafts_kind_check;
alter table public.smm_drafts add constraint smm_drafts_kind_check check (kind = any (array['opener', 'follow_up', 'reply', 'lead_card', 'opener_reply', 'bulk']));
create unique index if not exists smm_drafts_bulk_lead on public.smm_drafts (bulk_id, lead_id) where bulk_id is not null;
create index if not exists smm_drafts_bulk on public.smm_drafts (bulk_id, status) where bulk_id is not null;

alter table public.lc129_triggers drop constraint if exists lc129_triggers_kind_check;
alter table public.lc129_triggers add constraint lc129_triggers_kind_check check (kind in ('product', 'list', 'menu'));
alter table public.lc129_triggers add column if not exists options jsonb not null default '[]'::jsonb;

create table if not exists public.lc129_menu (who text primary key, word text not null, at timestamptz not null default now());
alter table public.lc129_menu enable row level security;
revoke all on table public.lc129_menu from public, anon, authenticated;

create table if not exists public.smm_bulk (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces(id) on delete cascade,
  created_by uuid,
  name text not null default '',
  template text not null default '',
  fallback_url text not null default '',
  filter jsonb not null default '{}'::jsonb,
  status text not null default 'ready' check (status in ('ready', 'running', 'done', 'cancelled')),
  pause_ms int not null default 8000 check (pause_ms between 2000 and 60000),
  batch int not null default 10 check (batch between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index if not exists smm_bulk_ws on public.smm_bulk (workspace_id, created_at desc);
alter table public.smm_bulk enable row level security;
revoke all on table public.smm_bulk from public, anon, authenticated;

-- ---------------- style: how Kyenzo writes (his own sent DMs, never the automated ones) ----------------
create or replace function public._smm_style(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  with m as (select btrim(body) b from public.smm_messages where workspace_id = p_ws and dir = 'out' and not coalesce(automated, false)
               and coalesce(sent_by, '') <> 'auto' and char_length(btrim(coalesce(body, ''))) between 2 and 600 order by at desc limit 2000),
  g as (select substring(lower(b) from '^(hey|hi|hello|yo|heyy|hiya)\M') w, count(*) c from m where b ~* '^(hey|hi|hello|yo|heyy|hiya)\M' group by 1 order by 2 desc limit 1)
  select jsonb_build_object('n', (select count(*) from m),
    'greet', (select w from g),
    'cap', coalesce((select avg((b ~ '^[A-Z]')::int) from m where b ~ '^[A-Za-z]'), 1),
    'dot', coalesce((select avg((b ~ '[^.]\.$')::int) from m), 0),
    'emoji', coalesce((select avg((b ~ '[\U0001F300-\U0001FAFF]')::int) from m), 0),
    'len', coalesce((select round(avg(char_length(b))) from m), 0)) $$;

-- a text in that style: the greeting word, a capital or not, the full stop at the end or not. Too few DMs (< 20) = unchanged.
create or replace function public._smm_styled(p_style jsonb, p_text text) returns text language plpgsql immutable as $$
declare t text := coalesce(p_text, ''); g text := p_style ->> 'greet';
begin
  if coalesce((p_style ->> 'n')::int, 0) < 20 or t = '' then return t; end if;
  if g is not null and t ~* '^(hey|hi|hello|yo|heyy|hiya)\M' then t := regexp_replace(t, '^(hey|hi|hello|yo|heyy|hiya)\M', g, 'i'); end if;
  if coalesce((p_style ->> 'cap')::numeric, 1) >= 0.5 then t := upper(left(t, 1)) || substr(t, 2); else t := lower(left(t, 1)) || substr(t, 2); end if;
  if coalesce((p_style ->> 'dot')::numeric, 0) < 0.2 and t ~ '[^.]\.$' then t := left(t, char_length(t) - 1); end if;
  return t;
end $$;

-- {hey|hi|yo} picks one, the same for the same lead (seed)
create or replace function public._smm_spin(p_text text, p_seed text) returns text language plpgsql immutable as $$
declare t text := coalesce(p_text, ''); m text[]; opts text[]; i int := 0; h bigint;
begin
  loop
    m := regexp_match(t, '\{([^{}|]*\|[^{}]*)\}');
    exit when m is null or i > 20;
    opts := string_to_array(m[1], '|');
    h := ('x' || substr(md5(coalesce(p_seed, '') || ':' || i), 1, 8))::bit(32)::bigint;
    t := overlay(t placing opts[1 + (h % cardinality(opts))::int] from position('{' || m[1] || '}' in t) for char_length(m[1]) + 2);
    i := i + 1;
  end loop;
  return t;
end $$;

-- ---------------- the personal link for {app_link} ----------------
create or replace function public._lc126_url(p_tok text, p_u text, p_s text) returns text language sql immutable as $$
  select 'https://lanckrietchesstrainerhub.vercel.app/app.html?' || case when coalesce(p_u, '') <> '' then 'u=' || p_u || '&site=' || coalesce(nullif(p_s, ''), 'chesscom') || '&' else '' end || 'src=inv&inv=' || p_tok $$;

create or replace function public._smm_general_link(p_platform text) returns text language sql immutable as $$
  select 'https://lanckrietchesstrainerhub.vercel.app/app.html?src=' || case when p_platform = 'tiktok' then 'dm_tt' else 'dm_ig' end $$;

-- one personal link per lead (reused for 30 days while nobody claimed it); the owner workspace only
create or replace function public._smm_invite_auto(p_ws uuid, p_lead uuid) returns text language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; i public.lc126_invites; k text; u text := ''; s text := ''; hit text[]; ctx jsonb; tok text; nm text;
begin
  select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
  if not found then return public._smm_general_link(null); end if;
  select kind into k from public.smm_workspaces where id = p_ws;
  if k is distinct from 'owner' then return coalesce(nullif((select settings ->> 'app_link' from public.smm_workspaces where id = p_ws), ''), public._smm_general_link(l.platform)); end if;
  select * into i from public.lc126_invites where lead_id = p_lead and claimed_uid is null and created_at > now() - interval '30 days' order by created_at desc limit 1;
  if found then return public._lc126_url(i.token, i.username, i.site); end if;
  -- a Chess.com / Lichess profile in their messages: the review starts on that account at once
  select regexp_match(m.body, '(chess\.com/member/|lichess\.org/@/)([A-Za-z0-9_-]{2,30})', 'i') into hit from public.smm_messages m
    where m.lead_id = p_lead and m.dir = 'in' and m.body ~* '(chess\.com/member/|lichess\.org/@/)[A-Za-z0-9_-]{2,30}' order by m.at desc limit 1;
  if hit is not null then u := hit[2]; s := case when lower(hit[1]) like 'lichess%' then 'lichess' else 'chesscom' end; end if;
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

-- placeholders; {app_link} (a personal link, made only when the text asks for it) and {general_link} are new in 9.96.0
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
  return t;
end $$;

-- the invite made by hand carries the whole stored chat (500 messages, was 30)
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
    select coalesce(jsonb_agg(jsonb_build_object('dir', m.dir, 'body', left(m.body, 1500), 'at', m.at) order by m.at), '[]'::jsonb) into ctx
      from (select * from public.smm_messages where lead_id = l.id and coalesce(body, '') <> '' order by at desc limit 500) m;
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
  return jsonb_build_object('ok', true, 'token', tok, 'messages', jsonb_array_length(ctx), 'username', u, 'site', s, 'url', public._lc126_url(tok, u, s));
end $$;

-- signing in: the chat as it is NOW (the DMs that came after the link was made come along too), then as in 9.95.0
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
    if i.lead_id is not null then
      select max(nullif(x ->> 'at', '')::timestamptz) into last_at from jsonb_array_elements(ctx) x;
      ctx := ctx || coalesce((select jsonb_agg(jsonb_build_object('dir', s.dir, 'body', left(s.body, 1500), 'at', s.at) order by s.at)
        from (select * from public.smm_messages where lead_id = i.lead_id and coalesce(body, '') <> '' and at > coalesce(last_at, '-infinity') order by at limit 500) s), '[]'::jsonb);
    end if;
    pf := case i.platform when 'tiktok' then 'TikTok' when 'instagram' then 'Instagram' else 'Earlier chat' end;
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

-- ---------------- tags ----------------
create or replace function public._smm_retag(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare managed text[] := array['new_lead', 'dm_ig', 'dm_tt', 'in_app', 'pro', 'vip', 'ebook', 'trial']; own boolean; r record; want text[]; a jsonb; n int := 0; linked int := 0;
begin
  own := (select kind from public.smm_workspaces where id = p_ws) = 'owner';
  -- a claimed personal link links the lead to its app account
  update public.smm_leads l set app_email = v.claimed_email, updated_at = now()
    from public.lc126_invites v where v.lead_id = l.id and l.workspace_id = p_ws and l.app_email is null and v.claimed_email is not null;
  get diagnostics linked = row_count;
  for r in select l.*, exists (select 1 from public.lc126_invites v where v.lead_id = l.id and v.claimed_uid is not null) as claimed from public.smm_leads l where l.workspace_id = p_ws loop
    want := array[]::text[];
    if r.last_out_at is null and r.opener_at is null and r.outcome is null then want := want || 'new_lead'::text; end if;
    if r.last_out_at is not null or r.opener_at is not null then want := want || (case when r.platform = 'tiktok' then 'dm_tt' else 'dm_ig' end)::text; end if;
    if r.claimed or r.app_email is not null then want := want || 'in_app'::text; end if;
    if own and r.app_email is not null then
      a := public._smm_app_of(r.app_email);
      if a ->> 'tier' in ('pro', 'vip') then want := want || (a ->> 'tier')::text; end if;
      if coalesce((a ->> 'ebook')::boolean, false) then want := want || 'ebook'::text; end if;
      if coalesce((a ->> 'trialing')::boolean, false) or a -> 'trial' ->> 'trial_used' = 'true' then want := want || 'trial'::text; end if;
    end if;
    want := array(select distinct x from unnest(array(select t from unnest(coalesce(r.tags, '{}')) t where not (t = any(managed))) || want) x order by 1);
    if want is distinct from array(select x from unnest(coalesce(r.tags, '{}')) x order by 1) then
      update public.smm_leads set tags = want where id = r.id; n := n + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'changed', n, 'linked', linked,
    'tags', coalesce((select jsonb_object_agg(t, c) from (select unnest(tags) t, count(*) c from public.smm_leads where workspace_id = p_ws group by 1) z where t = any(managed)), '{}'::jsonb));
end $$;

create or replace function public.smm_retag(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return public._smm_retag(p_ws);
end $$;

-- the app account changes: its tags follow at once
create or replace function public._smm_tg_lead_app() returns trigger language plpgsql security definer set search_path = public as $$
declare a jsonb; t text[];
begin
  if new.app_email is not distinct from old.app_email then return new; end if;
  t := array(select x from unnest(coalesce(new.tags, '{}')) x where x not in ('pro', 'vip', 'ebook', 'trial', 'in_app'));
  if new.app_email is not null then
    t := t || 'in_app'::text;
    if (select kind from public.smm_workspaces where id = new.workspace_id) = 'owner' then
      begin
        a := public._smm_app_of(new.app_email);
        if a ->> 'tier' in ('pro', 'vip') then t := t || (a ->> 'tier')::text; end if;
        if coalesce((a ->> 'ebook')::boolean, false) then t := t || 'ebook'::text; end if;
        if coalesce((a ->> 'trialing')::boolean, false) or a -> 'trial' ->> 'trial_used' = 'true' then t := t || 'trial'::text; end if;
      exception when others then null; end;
    end if;
  end if;
  new.tags := array(select distinct x from unnest(t) x);
  return new;
end $$;
drop trigger if exists smm_lead_app on public.smm_leads;
create trigger smm_lead_app before update of app_email on public.smm_leads for each row execute function public._smm_tg_lead_app();

-- 9.93.0's message trigger, plus: our message tags the lead as DM flow IG / TT at once
create or replace function public._smm_tg_msg() returns trigger language plpgsql security definer set search_path = public as $$
declare l record; o record; cls text; txt text; f jsonb;
begin
  if new.dir = 'out' then
    update public.smm_leads set tags = (select array(select distinct x from unnest(array_remove(coalesce(tags, '{}'), 'new_lead') || (case when platform = 'tiktok' then 'dm_tt' else 'dm_ig' end)::text) x))
      where id = new.lead_id and ('new_lead' = any(tags) or not (case when platform = 'tiktok' then 'dm_tt' else 'dm_ig' end = any(coalesce(tags, '{}'))));
    return new;
  end if;
  if coalesce(new.origin, 'live') <> 'live' then return new; end if;
  select * into l from public.smm_leads where id = new.lead_id;
  if not found or l.opener_id is null or l.opener_reply_at is not null or l.opener_at is null or new.at < l.opener_at then return new; end if;
  select * into o from public.smm_openers where id = l.opener_id;
  if not found then return new; end if;
  cls := public._smm_reply_class(new.body);
  select x into f from jsonb_array_elements(o.followups) x where x->>'when' = cls and length(trim(coalesce(x->>'text', ''))) > 0 limit 1;
  if f is null then select x into f from jsonb_array_elements(o.followups) x where x->>'when' = 'any' and length(trim(coalesce(x->>'text', ''))) > 0 limit 1; end if;
  update public.smm_leads set opener_reply_at = now() where id = l.id;
  if f is null then return new; end if;
  txt := f->>'text';
  perform public._smm_draft(l.workspace_id, l.id, 'opener_reply', txt, 'Answer to “' || coalesce(nullif(o.name, ''), 'opener') || '” (' || cls || ')', null, null);
  return new;
end $$;

-- ---------------- the bridge: their answer to "what is holding you back?" -> the app with a personal link ----------------
create or replace function public._smm_bridge_text(p_ws uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(settings ->> 'bridge_text'), ''),
    'That is exactly what I built my app for. Want me to review your last lost game? You see what went wrong and the move that would have saved it, for free. Here is your personal link: {app_link}' || chr(10) || 'After the review we keep talking here.')
  from public.smm_workspaces where id = p_ws $$;

create or replace function public._smm_tg_bridge() returns trigger language plpgsql security definer set search_path = public as $$
declare l record; w record;
begin
  if new.dir <> 'in' or coalesce(new.origin, 'live') <> 'live' then return new; end if;
  select * into l from public.smm_leads where id = new.lead_id;
  if not found or l.bridge_at is not null or l.outcome is not null or l.opener_reply_at is null then return new; end if;
  select kind, settings into w from public.smm_workspaces where id = l.workspace_id;
  if w.kind is distinct from 'owner' or coalesce((w.settings ->> 'bridge_on')::boolean, true) = false then return new; end if;
  -- we answered their first answer (the "what is holding you back?") and this is what they said to it
  if not exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'out' and m.at > l.opener_reply_at and m.at <= new.at) then return new; end if;
  begin
    update public.smm_leads set bridge_at = now() where id = l.id;
    perform public._smm_draft(l.workspace_id, l.id, 'opener_reply', public._smm_styled(public._smm_style(l.workspace_id), public._smm_bridge_text(l.workspace_id)), 'Bridge to the app (personal link)', null, null);
  exception when others then null; end;          /* a draft may never block an incoming message */
  return new;
end $$;
drop trigger if exists smm_msg_z_bridge on public.smm_messages;
create trigger smm_msg_z_bridge after insert on public.smm_messages for each row execute function public._smm_tg_bridge();

-- ---------------- default openers (owner workspace, only where a trigger has none) ----------------
create or replace function public._smm_seed_openers(p_ws uuid) returns int language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); n int := 0; r record;
  fu jsonb := jsonb_build_array(
    jsonb_build_object('when', 'rating', 'text', 'Nice, that is a good level to build on. What is holding you back right now?'),
    jsonb_build_object('when', 'yes', 'text', 'Good to hear. What is holding you back from the next step?'),
    jsonb_build_object('when', 'question', 'text', 'Happy to help with that. Tell me first: what is holding you back in your games right now?'),
    jsonb_build_object('when', 'no', 'text', 'No problem. If you ever want to know why you lose your games, just send me a message.'),
    jsonb_build_object('when', 'any', 'text', 'I hear you. What is holding you back right now?'));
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

-- ---------------- a draft for every open lead without one ----------------
create or replace function public._smm_open_drafts(p_ws uuid, p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
declare st jsonb := public._smm_style(p_ws); r record; o jsonb; f jsonb; cls text; v_last text; n_op int := 0; n_re int := 0; op record; txt text;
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
      txt := null;
      if r.opener_reply_at is not null and r.bridge_at is null and (select kind from public.smm_workspaces where id = p_ws) = 'owner' then
        txt := public._smm_bridge_text(p_ws); update public.smm_leads set bridge_at = now() where id = r.id;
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
      perform public._smm_draft(p_ws, r.id, 'reply', public._smm_styled(st, txt), 'Suggested reply (' || cls || '): they wrote last', null, null);
      n_re := n_re + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'openers', n_op, 'replies', n_re, 'style', st);
end $$;

create or replace function public.smm_open_drafts(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare seeded int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  seeded := public._smm_seed_openers(p_ws);
  return public._smm_open_drafts(p_ws, 300) || jsonb_build_object('seeded', seeded);
end $$;

create or replace function public.smm_style(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare st jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  st := public._smm_style(p_ws);
  return jsonb_build_object('ok', true, 'style', st, 'sample', public._smm_styled(st, 'hey, thanks for the follow. How is your chess going?'),
    'bridge', public._smm_bridge_text(p_ws), 'bridge_custom', coalesce(nullif(btrim((select settings ->> 'bridge_text' from public.smm_workspaces where id = p_ws)), ''), '') <> '',
    'auto_open_drafts', coalesce(((select settings from public.smm_workspaces where id = p_ws) ->> 'auto_open_drafts')::boolean, true), 'bridge_on', coalesce(((select settings from public.smm_workspaces where id = p_ws) ->> 'bridge_on')::boolean, true));
end $$;

-- the funnel's own settings: the bridge text (empty = the default), the bridge on / off, the hourly drafts for open leads on / off
create or replace function public.smm_funnel_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := '{}'::jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p ? 'bridge_text' then
    if char_length(coalesce(p ->> 'bridge_text', '')) > 700 then return jsonb_build_object('ok', false, 'error', 'too_long'); end if;
    c := c || jsonb_build_object('bridge_text', btrim(regexp_replace(coalesce(p ->> 'bridge_text', ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g')));
  end if;
  if p ? 'bridge_on' then c := c || jsonb_build_object('bridge_on', coalesce((p ->> 'bridge_on')::boolean, true)); end if;
  if p ? 'auto_open_drafts' then c := c || jsonb_build_object('auto_open_drafts', coalesce((p ->> 'auto_open_drafts')::boolean, true)); end if;
  update public.smm_workspaces set settings = settings || c where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'DM funnel settings saved', c);
  return jsonb_build_object('ok', true, 'saved', c);
end $$;

-- the hourly job: tags right, default openers present, drafts for the open leads (never sent by themselves)
create or replace function public.lc132_smm_hourly() returns jsonb language plpgsql security definer set search_path = public as $$
declare w record; res jsonb := '[]'::jsonb; t jsonb; d jsonb;
begin
  for w in select id, kind, settings from public.smm_workspaces loop
    begin
      t := public._smm_retag(w.id);
      perform public._smm_seed_openers(w.id);
      d := case when coalesce((w.settings ->> 'auto_open_drafts')::boolean, true) then public._smm_open_drafts(w.id, 100) else null end;
      res := res || jsonb_build_object('ws', w.id, 'retag', t -> 'changed', 'drafts', d);
    exception when others then res := res || jsonb_build_object('ws', w.id, 'error', sqlerrm);
    end;
  end loop;
  return jsonb_build_object('ok', true, 'workspaces', res);
end $$;

-- ---------------- PRO menu: 1 Explanation, 2 Video, 3 Interactive tour ----------------
update public.lc129_triggers set kind = 'menu',
  body = 'Pro in one line: the app finds your leaks and sends you to the exact course that fixes them. How do you want to see it?',
  options = jsonb_build_array(
    jsonb_build_object('n', 1, 'label', 'Explanation', 'body',
      'A free engine tells you a move was bad. Pro tells you WHY you played it (your MSPC leak), what to look at next time (your alarm signal) and sends you to the course that fixes it.' || chr(10)
      || 'You get: every course level (Colle, Vienna, Caro-Kann, Semi-Slav), the full MSPC trainer, the Trimbot on every game you play and a training schedule built on your own leaks.' || chr(10)
      || 'How it works: you play, the app reviews the game, you train the leak it found. EUR 199.50 a year (about EUR 3.84 a week) or EUR 39 a month, and you can try it 7 days for EUR 0.',
      'href', '#upgrades', 'link_label', 'See Pro'),
    jsonb_build_object('n', 2, 'label', 'Video', 'body', 'Here is the short video about Pro:', 'video_url', '', 'href', '#pro-tour', 'link_label', 'Or take the tour'),
    jsonb_build_object('n', 3, 'label', 'Interactive tour', 'body', 'Take the 1-minute tour: I show you the opening courses Pro opens, the Trimbot and how Pro picks your next course.', 'href', '#pro-tour', 'link_label', 'Start the tour')),
  updated_at = now()
where word = 'PRO' and kind = 'product' and options = '[]'::jsonb;

-- the text and buttons for a word (p_n null) or one of its options (p_n 1..9); no logging, no cooldown
create or replace function public._lc129_render(t public.lc129_triggers, p_n int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o jsonb; b text; c jsonb := null;
begin
  if t.id is null then return null; end if;
  if t.kind = 'menu' and p_n is not null then
    select x into o from jsonb_array_elements(t.options) x where (x ->> 'n')::int = p_n limit 1;
    if o is null then return null; end if;
    b := coalesce(o ->> 'body', '');
    if coalesce(o ->> 'video_url', '') <> '' then b := b || chr(10) || (o ->> 'video_url');
    elsif lower(coalesce(o ->> 'label', '')) like '%video%' then b := 'My ' || initcap(lower(t.word)) || ' video is on its way. The tour shows you the same in one minute.';
    end if;
    b := b || chr(10) || chr(10) || 'Send LIST to see everything I offer.';
    if coalesce(o ->> 'href', '') <> '' then c := jsonb_build_object('label', coalesce(nullif(o ->> 'link_label', ''), 'Open'), 'href', o ->> 'href'); end if;
    return jsonb_build_object('word', t.word, 'option', p_n, 'body', left(b, 2000), 'cta', c);
  end if;
  if t.kind = 'menu' then
    b := t.body || chr(10) || coalesce((select string_agg((x ->> 'n') || '. ' || (x ->> 'label'), chr(10) order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x), '')
      || chr(10) || 'Reply 1, 2 or 3.';
    c := jsonb_build_object('opts', coalesce((select jsonb_agg(jsonb_build_object('label', (x ->> 'n') || ' · ' || (x ->> 'label'), 'say', x ->> 'n') order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x), '[]'::jsonb));
    return jsonb_build_object('word', t.word, 'body', left(b, 2000), 'cta', c, 'menu', true);
  end if;
  if t.kind = 'list' then b := public._lc129_list();
  else b := t.body || case when t.video_url <> '' then chr(10) || 'Video: ' || t.video_url else '' end || chr(10) || chr(10) || public._lc129_list(); end if;
  if t.link_href <> '' then c := jsonb_build_object('label', coalesce(nullif(t.link_label, ''), 'Open'), 'href', t.link_href); end if;
  return jsonb_build_object('word', t.word, 'body', left(b, 2000), 'cta', c);
end $$;

-- the list shows the menu words too
create or replace function public._lc129_list() returns text language sql stable security definer set search_path = public as $$
  select coalesce((public._lc129_cfg() ->> 'list_intro'), 'Send one word:') || chr(10) ||
    coalesce(string_agg('• ' || word || ': ' || title, chr(10) order by sort, word), '')
  from public.lc129_triggers where enabled and kind in ('product', 'menu') $$;

-- a word, or a number right after a menu (30 minutes)
create or replace function public._lc129_answer(p_who text, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.lc129_triggers; mn public.lc129_menu; k int; a jsonb;
begin
  if not coalesce((public._lc129_cfg() ->> 'triggers_on')::boolean, true) then return null; end if;
  if coalesce(p_text, '') ~ '^\s*[1-9]\s*[.!)]?\s*$' then
    select * into mn from public.lc129_menu where who = p_who and at > now() - interval '30 minutes';
    if found then
      select * into t from public.lc129_triggers where word = mn.word and enabled and kind = 'menu';
      k := substring(p_text from '[1-9]')::int;
      if t.id is not null and (select count(*) from public.lc129_trig_log where who = p_who and at > now() - interval '1 hour') < 10 then
        a := public._lc129_render(t, k);
        if a is not null then
          insert into public.lc129_trig_log(who, word) values (p_who, t.word || ':' || k);
          update public.lc129_triggers set hits = hits + 1 where id = t.id;
          return a;
        end if;
      end if;
    end if;
  end if;
  t := public._lc129_match(p_text);
  if t.id is null then return null; end if;
  if exists (select 1 from public.lc129_trig_log where who = p_who and word = t.word and at > now() - interval '6 hours') then return null; end if;
  if (select count(*) from public.lc129_trig_log where who = p_who and at > now() - interval '1 hour') >= 4 then return null; end if;
  insert into public.lc129_trig_log(who, word) values (p_who, t.word);
  update public.lc129_triggers set hits = hits + 1 where id = t.id;
  if t.kind = 'menu' then insert into public.lc129_menu(who, word, at) values (p_who, t.word, now()) on conflict (who) do update set word = excluded.word, at = now(); end if;
  return public._lc129_render(t, null);
end $$;

-- the owner's test box shows the menu and the options
create or replace function public.lc129_trigger_test(p_text text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t public.lc129_triggers; a jsonb;
begin
  perform public._lc_require_admin();
  t := public._lc129_match(p_text);
  if t.id is null then return jsonb_build_object('ok', true, 'word', null); end if;
  a := public._lc129_render(t, null);
  return jsonb_build_object('ok', true, 'word', t.word, 'body', a ->> 'body', 'cta', a -> 'cta',
    'options', case when t.kind = 'menu' then (select jsonb_agg(public._lc129_render(t, (x ->> 'n')::int) order by (x ->> 'n')::int) from jsonb_array_elements(t.options) x) end);
end $$;

-- a word now also has the kind 'menu' and its options (at most 6, each with its own text, video and button)
create or replace function public.lc129_trigger_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare w text := upper(regexp_replace(coalesce(p ->> 'word', ''), '[^A-Za-z0-9]', '', 'g')); r public.lc129_triggers; opts jsonb := '[]'::jsonb; x jsonb; i int := 0;
begin
  perform public._lc_require_admin();
  if w !~ '^[A-Z0-9]{2,20}$' then return jsonb_build_object('ok', false, 'error', 'word'); end if;
  if coalesce(p ->> 'video_url', '') <> '' and p ->> 'video_url' !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'video_url'); end if;
  if coalesce(p ->> 'link_href', '') <> '' and p ->> 'link_href' !~ '^(#[a-z0-9-]{2,40}|https://)' then return jsonb_build_object('ok', false, 'error', 'link_href'); end if;
  if jsonb_typeof(p -> 'options') = 'array' then
    for x in select value from jsonb_array_elements(p -> 'options') loop
      exit when i >= 6;
      if coalesce(btrim(x ->> 'label'), '') = '' then continue; end if;
      if coalesce(x ->> 'video_url', '') <> '' and x ->> 'video_url' !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'video_url'); end if;
      if coalesce(x ->> 'href', '') <> '' and x ->> 'href' !~ '^(#[a-z0-9-]{2,40}|https://)' then return jsonb_build_object('ok', false, 'error', 'link_href'); end if;
      i := i + 1;
      opts := opts || jsonb_build_object('n', i, 'label', public._lc72_clean(x ->> 'label', 30),
        'body', left(regexp_replace(coalesce(x ->> 'body', ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1200),
        'video_url', coalesce(x ->> 'video_url', ''), 'href', coalesce(x ->> 'href', ''), 'link_label', public._lc72_clean(x ->> 'link_label', 40));
    end loop;
  end if;
  insert into public.lc129_triggers(id, word, kind, title, body, video_url, link_href, link_label, enabled, sort, options, updated_at)
  values (coalesce(nullif(p ->> 'id', '')::uuid, gen_random_uuid()), w, case when p ->> 'kind' in ('list', 'menu') then p ->> 'kind' else 'product' end,
    public._lc72_clean(p ->> 'title', 60), left(regexp_replace(coalesce(p ->> 'body', ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1200),
    coalesce(p ->> 'video_url', ''), coalesce(p ->> 'link_href', ''), public._lc72_clean(p ->> 'link_label', 40), coalesce((p ->> 'enabled')::boolean, true),
    greatest(0, least(999, coalesce((p ->> 'sort')::int, 100))), opts, now())
  on conflict (id) do update set word = excluded.word, kind = excluded.kind, title = excluded.title, body = excluded.body, video_url = excluded.video_url,
    link_href = excluded.link_href, link_label = excluded.link_label, enabled = excluded.enabled, sort = excluded.sort,
    options = case when p ? 'options' then excluded.options else public.lc129_triggers.options end, updated_at = now()
  returning * into r;
  return jsonb_build_object('ok', true, 'trigger', to_jsonb(r));
exception when unique_violation then return jsonb_build_object('ok', false, 'error', 'duplicate');
end $$;

-- Kyenzo steps in: send a word, a menu or one option to a person behind a personal link (guest thread or coach chat) or to a member
create or replace function public.lc129_owner_send(p_token text, p_uid uuid, p_word text, p_n int) returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.lc129_triggers; a jsonb; i public.lc126_invites; who text;
begin
  perform public._lc_require_admin();
  select * into t from public.lc129_triggers where word = upper(coalesce(p_word, ''));
  if t.id is null then return jsonb_build_object('ok', false, 'error', 'word'); end if;
  a := public._lc129_render(t, p_n);
  if a is null then return jsonb_build_object('ok', false, 'error', 'option'); end if;
  if coalesce(p_token, '') <> '' then
    select * into i from public.lc126_invites where token = p_token;
    if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
    perform public._lc129_deliver(p_token, 'trigger', a ->> 'body', a -> 'cta', 'sent');
    who := case when i.claimed_uid is not null then 'u:' || i.claimed_uid::text else 'g:' || p_token end;
  elsif p_uid is not null then
    perform public._lc72_post(p_uid, true, 'auto', a ->> 'body', a -> 'cta', '');
    who := 'u:' || p_uid::text;
  else return jsonb_build_object('ok', false, 'error', 'to'); end if;
  if t.kind = 'menu' and p_n is null then insert into public.lc129_menu(who, word, at) values (who, t.word, now()) on conflict (who) do update set word = excluded.word, at = now(); end if;
  return jsonb_build_object('ok', true, 'to', case when coalesce(p_token, '') <> '' and i.claimed_uid is null then 'guest' else 'coach_chat' end, 'body', a ->> 'body');
end $$;

-- ---------------- bulk update to every open DM ----------------
create or replace function public._smm_bulk_default() returns text language sql immutable as $$
  select '{hey|hi} {first_name}, huge update just dropped. My app is stronger than ever. Want a free review of your last game? You get a complete analysis of why you lost it: {app_link}' $$;

-- can the API send to this lead now? api = inside Instagram's 24 h window (7 days with Meta's Human Agent approval), else manual
create or replace function public._smm_channel(p_settings jsonb, l public.smm_leads) returns text language sql stable as $$
  select case when l.platform = 'instagram' and coalesce(l.ext_user_id, '') <> '' and l.last_in_at is not null
    and l.last_in_at > now() - case when coalesce((p_settings ->> 'human_agent')::boolean, false) then interval '7 days' else interval '24 hours' end
    then 'api' else 'manual' end $$;

create or replace function public._smm_bulk_leads(p_ws uuid, f jsonb) returns setof public.smm_leads language plpgsql stable security definer set search_path = public as $$
declare v text := coalesce(f ->> 'view', 'active'); d int := greatest(1, least(365, coalesce((f ->> 'days')::int, 60))); pl text := nullif(f ->> 'platform', '');
begin
  return query select l.* from public.smm_leads l
    where l.workspace_id = p_ws and coalesce(l.outcome, '') <> 'won' and (pl is null or l.platform = pl)
      and (l.last_in_at is not null or l.last_out_at is not null)
      and not ('opt_out' = any(coalesce(l.tags, '{}')))
      and not exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'in' and m.body ~* '\m(stop|unsubscribe|not interested|leave me alone|geen interesse)\M')
      and not exists (select 1 from public.smm_drafts d2 where d2.lead_id = l.id and d2.kind = 'bulk' and d2.created_at > now() - interval '7 days')
      and case v when 'replied' then l.first_reply_at is not null and greatest(l.last_in_at, l.last_out_at) > now() - make_interval(days => d)
        when 'all' then true
        else greatest(l.last_in_at, l.last_out_at) > now() - make_interval(days => d) end
    order by greatest(l.last_in_at, l.last_out_at) desc nulls last
    limit greatest(1, least(500, coalesce((f ->> 'limit')::int, 500)));
end $$;

create or replace function public.smm_bulk_preview(p_ws uuid, p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s jsonb; tpl text := coalesce(nullif(btrim(p ->> 'template'), ''), public._smm_bulk_default()); rows jsonb; tot int; api int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  select count(*), count(*) filter (where public._smm_channel(s, l) = 'api') into tot, api from public._smm_bulk_leads(p_ws, coalesce(p, '{}'::jsonb)) l;
  select coalesce(jsonb_agg(jsonb_build_object('lead', l.id, 'handle', l.handle, 'name', l.display_name, 'platform', l.platform, 'channel', public._smm_channel(s, l),
      'last_at', greatest(l.last_in_at, l.last_out_at),
      'text', replace(replace(replace(replace(public._smm_spin(tpl, l.id::text), '{first_name}', coalesce(nullif(split_part(coalesce(l.display_name, ''), ' ', 1), ''), 'there')),
        '{handle}', coalesce('@' || nullif(l.handle, ''), 'there')), '{app_link}', '[personal link]'), '{general_link}', public._smm_general_link(l.platform)))), '[]'::jsonb)
    into rows from (select * from public._smm_bulk_leads(p_ws, coalesce(p, '{}'::jsonb)) limit 60) l;
  return jsonb_build_object('ok', true, 'total', tot, 'api', api, 'manual', tot - api, 'template', tpl, 'rows', rows,
    'personal', (select kind from public.smm_workspaces where id = p_ws) = 'owner');
end $$;

create or replace function public.smm_bulk_create(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb; tpl text := coalesce(nullif(btrim(p ->> 'template'), ''), public._smm_bulk_default()); bid uuid; l public.smm_leads; n int := 0; api int := 0; body text;
  fb text := coalesce(nullif(btrim(p ->> 'fallback_url'), ''), public._smm_general_link('instagram')); repl boolean := coalesce((p ->> 'replace_followups')::boolean, true); d uuid; nm text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if coalesce((p ->> 'confirm')::boolean, false) is not true then return jsonb_build_object('ok', false, 'error', 'confirm'); end if;
  if fb !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'fallback_url'); end if;
  if char_length(tpl) > 900 then return jsonb_build_object('ok', false, 'error', 'too_long'); end if;
  if (select count(*) from public.smm_bulk where workspace_id = p_ws and created_at > now() - interval '1 day') >= 5 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  nm := coalesce(nullif(public._lc72_clean(p ->> 'name', 60), ''), 'Update ' || to_char(now(), 'DD Mon'));
  insert into public.smm_bulk(workspace_id, created_by, name, template, fallback_url, filter, pause_ms, batch)
    values (p_ws, auth.uid(), nm, tpl, fb, coalesce(p -> 'filter', '{}'::jsonb), greatest(2000, least(60000, coalesce((p ->> 'pause_ms')::int, 8000))), greatest(1, least(20, coalesce((p ->> 'batch')::int, 10))))
    returning id into bid;
  for l in select * from public._smm_bulk_leads(p_ws, coalesce(p -> 'filter', '{}'::jsonb)) loop
    body := public._smm_spin(tpl, l.id::text);
    -- the personal link only in the owner workspace (the app's own funnel); a partner workspace gets its fallback link
    if (select kind from public.smm_workspaces where id = p_ws) is distinct from 'owner' then body := replace(body, '{app_link}', fb); end if;
    body := public._smm_fill(p_ws, l.id, body);
    begin
      insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason, stage, bulk_id)
        values (p_ws, l.id, 'bulk', left(body, 1000), left('Bulk: ' || nm, 200), l.stage, bid) returning id into d;
    exception when unique_violation then continue; end;
    if repl then update public.smm_drafts set status = 'discarded', done_at = now(), reason = left(reason || ' (replaced by the bulk update)', 200)
      where lead_id = l.id and kind = 'follow_up' and status = 'pending'; end if;
    n := n + 1; if public._smm_channel(s, l) = 'api' then api := api + 1; end if;
  end loop;
  perform public._smm_log(p_ws, 'bulk', null, 'Bulk update ready: ' || nm || ' (' || n || ' messages, ' || api || ' by API)', jsonb_build_object('bulk', bid));
  return jsonb_build_object('ok', true, 'id', bid, 'drafts', n, 'api', api, 'manual', n - api);
end $$;

create or replace function public.smm_bulk_list(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'jobs', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'status', b.status, 'template', b.template, 'fallback_url', b.fallback_url,
      'pause_ms', b.pause_ms, 'batch', b.batch, 'created_at', b.created_at, 'updated_at', b.updated_at,
      'counts', (select jsonb_build_object('total', count(*), 'pending', count(*) filter (where d.status = 'pending'), 'sent', count(*) filter (where d.status = 'sent'),
          'discarded', count(*) filter (where d.status = 'discarded'),
          'api_now', count(*) filter (where d.status = 'pending' and public._smm_channel((select settings from public.smm_workspaces where id = p_ws), l) = 'api'))
        from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.bulk_id = b.id),
      'clicked', (select count(*) from public.lc126_invites v where v.created_at >= b.created_at and v.opened_at is not null and v.lead_id in (select lead_id from public.smm_drafts where bulk_id = b.id)),
      'claimed', (select count(*) from public.lc126_invites v where v.created_at >= b.created_at and v.claimed_at is not null and v.lead_id in (select lead_id from public.smm_drafts where bulk_id = b.id)))
    order by b.created_at desc) from (select * from public.smm_bulk where workspace_id = p_ws order by created_at desc limit 30) b), '[]'::jsonb));
end $$;

create or replace function public.smm_bulk_get(p_ws uuid, p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(jsonb_build_object('draft', d.id, 'lead', l.id, 'handle', l.handle, 'name', l.display_name, 'platform', l.platform,
      'body', d.body, 'status', d.status, 'channel', public._smm_channel(s, l), 'done_at', d.done_at, 'last_in_at', l.last_in_at)
      order by (d.status = 'pending') desc, public._smm_channel(s, l), l.handle)
    from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.bulk_id = p_id and d.workspace_id = p_ws), '[]'::jsonb));
end $$;

create or replace function public.smm_bulk_cancel(p_ws uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_bulk set status = 'cancelled', updated_at = now() where id = p_id and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.smm_drafts set status = 'discarded', done_at = now() where bulk_id = p_id and workspace_id = p_ws and status = 'pending';
  get diagnostics n = row_count;
  perform public._smm_log(p_ws, 'bulk', null, 'Bulk update stopped: ' || n || ' drafts not sent', jsonb_build_object('bulk', p_id));
  return jsonb_build_object('ok', true, 'discarded', n);
end $$;

-- for the social function (service role): the next drafts of a job that may go by API now, and the job's state
create or replace function public._smm_bulk_next(p_id uuid, p_n int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare b public.smm_bulk; s jsonb;
begin
  select * into b from public.smm_bulk where id = p_id;
  if not found then return null; end if;
  select settings into s from public.smm_workspaces where id = b.workspace_id;
  return jsonb_build_object('job', to_jsonb(b), 'settings', s,
    'sent_today', (select count(*) from public.smm_log where workspace_id = b.workspace_id and kind = 'sent' and at > date_trunc('day', now())),
    'next', coalesce((select jsonb_agg(d.id) from (select d.id from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id
        where d.bulk_id = p_id and d.status = 'pending' and public._smm_channel(s, l) = 'api' order by l.last_in_at desc limit greatest(1, least(20, coalesce(p_n, 10)))) d), '[]'::jsonb),
    'pending', (select count(*) from public.smm_drafts where bulk_id = p_id and status = 'pending'));
end $$;

-- ---------------- grants ----------------
do $$ declare f text; begin
  foreach f in array array['_smm_style(uuid)', '_smm_invite_auto(uuid, uuid)', '_smm_fill(uuid, uuid, text)', '_smm_retag(uuid)', '_smm_tg_lead_app()', '_smm_tg_msg()',
      '_smm_bridge_text(uuid)', '_smm_tg_bridge()', '_smm_seed_openers(uuid)', '_smm_open_drafts(uuid, int)', 'lc132_smm_hourly()', '_lc129_render(public.lc129_triggers, int)',
      '_lc129_list()', '_lc129_answer(text, text)', '_smm_bulk_leads(uuid, jsonb)', '_smm_bulk_next(uuid, int)', '_smm_channel(jsonb, public.smm_leads)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['smm_retag(uuid)', 'smm_open_drafts(uuid)', 'smm_style(uuid)', 'smm_funnel_save(uuid, jsonb)', 'smm_bulk_preview(uuid, jsonb)', 'smm_bulk_create(uuid, jsonb)', 'smm_bulk_list(uuid)',
      'smm_bulk_get(uuid, uuid)', 'smm_bulk_cancel(uuid, uuid)', 'smm_invite_create(uuid, uuid, text, text, text, text)', 'lc129_trigger_save(jsonb)', 'lc129_trigger_test(text)',
      'lc129_owner_send(text, uuid, text, int)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
grant execute on function public.lc126_invite_claim(text, jsonb, jsonb, text) to authenticated;
revoke execute on function public.lc126_invite_claim(text, jsonb, jsonb, text) from anon;

-- ---------------- the hourly job, and the first run now ----------------
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc132-smm-hourly';
    perform cron.schedule('lc132-smm-hourly', '23 * * * *', 'select public.lc132_smm_hourly()');
  end if;
end $$;
do $$ declare w record; begin
  for w in select id from public.smm_workspaces loop perform public._smm_seed_openers(w.id); perform public._smm_retag(w.id); end loop;
end $$;
