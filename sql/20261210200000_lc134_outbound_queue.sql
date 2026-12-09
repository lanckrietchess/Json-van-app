-- 9.98.0 (LC134): the Outbound Lead Queue of the Social Media Manager: every new follow, comment and like of Instagram, TikTok
-- and Facebook in ONE ordered list (channel -> follow / comment / like), each with its own opener in the owner's style, worked off
-- on a computer with Copy @username, Copy opener, Open profile / DM, Sent and Trash.
--
--  * Sources, all through _smm_interaction (deduplicated per workspace + platform + kind + key, so a re-sync or a second import never
--    doubles anything): Instagram comments (webhook + the API sync of the recent posts in smm.js), Facebook Page comments (webhook
--    "feed" + the API sync), the capture endpoint, the Data Import (follower / like / comment lists from the Instagram, TikTok and
--    Facebook exports or a CSV, parsed in the browser) and leads already known from those sources (backfilled once below).
--  * Already in a DM conversation (any message, an opener sent) = never in the queue; a lead that gets a message later leaves it.
--  * Not reachable: when the data says the account is private (is_private) or cannot get a DM (can_message = false) and there is no
--    recent comment to answer with a private reply, the lead is taken out of the open queue at once (queue_state 'unreachable').
--  * Sent = our opener as an outgoing message ("I sent it", sent_by 'manual'): the lead moves to the pipeline (step 1, Fase 1).
--    Trash = out of the queue for good (queue_state 'trashed'), also after every later sync or import; "Restore" undoes it.
-- No secret and no token in this file. New table: RLS on, no grants. Helpers revoked from anon and authenticated; RPCs check the role.

create table if not exists public.smm_interactions (
  id           bigserial primary key,
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  lead_id      uuid not null references public.smm_leads (id) on delete cascade,
  platform     text not null check (platform in ('instagram', 'tiktok', 'facebook')),
  kind         text not null check (kind in ('follow', 'comment', 'like')),
  ext_key      text not null,
  body         text not null default '',
  post_id      text not null default '',
  post_caption text not null default '',
  permalink    text not null default '',
  at           timestamptz not null default now(),
  source       text not null default 'import' check (source in ('api', 'webhook', 'import', 'capture', 'manual', 'backfill')),
  created_at   timestamptz not null default now(),
  unique (workspace_id, platform, kind, ext_key));
create index if not exists smm_interactions_lead on public.smm_interactions (lead_id, at desc);
alter table public.smm_interactions enable row level security;
revoke all on table public.smm_interactions from public, anon, authenticated;

alter table public.smm_leads add column if not exists is_private boolean;
alter table public.smm_leads add column if not exists can_message boolean;
alter table public.smm_leads add column if not exists queue_state text;
alter table public.smm_leads add column if not exists queue_kind text;
alter table public.smm_leads add column if not exists queue_at timestamptz;
alter table public.smm_leads add column if not exists queue_opener text;
alter table public.smm_leads add column if not exists queue_done_at timestamptz;
alter table public.smm_leads drop constraint if exists smm_leads_queue_state_check;
alter table public.smm_leads add constraint smm_leads_queue_state_check check (queue_state is null or queue_state in ('open', 'sent', 'trashed', 'unreachable'));
create index if not exists smm_leads_queue on public.smm_leads (workspace_id, queue_state, platform, queue_kind);

-- ---------------- the opener per source, in the owner's style ----------------
-- a comment opener quotes their comment (shortened) and answers its kind: a question, praise, a rating, or anything else
create or replace function public._smm_queue_opener(p_ws uuid, p_lead uuid, p_kind text, p_text text) returns text language plpgsql security definer set search_path = public as $$
declare o record; t text; c text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')); q text; st jsonb;
begin
  -- the workspace's own trigger opener (Playbook > step 1) wins, with {comment} filled in
  select * into o from public.smm_openers where workspace_id = p_ws and trigger = p_kind and coalesce(enabled, true) order by updated_at desc limit 1;
  if found and length(btrim(coalesce(o.a_text, ''))) > 0 and (p_kind <> 'comment' or position('{comment}' in o.a_text) > 0) then t := o.a_text;
  elsif p_kind = 'follow' then t := 'hey, thanks for the follow. How is your chess going?';
  elsif p_kind = 'like' then t := 'hey, thanks for the like on my video. Are you working on your chess at the moment?';
  else
    q := case when char_length(c) > 90 then left(c, 87) || '…' else c end;
    t := case
      when c = '' then 'hey, thanks for your comment on my video. How is your chess going?'
      when c ~ '\?' then 'hey, saw your comment “{comment}”. Good question, let me help you with that. What is your rating right now?'
      when c ~* '\m(\d{3,4})\M' and c ~* '(elo|rating|rated|chess\.com|lichess|\m\d{3,4}\M)' then 'hey, saw your comment “{comment}”. Nice, what is holding you back from the next step?'
      when c ~* '(thank|thanks|great|love|amazing|helpful|nice|good|awesome|best|fire|goat|top|super|wow|merci|bedankt|geweldig)' then 'hey, thanks for your comment “{comment}”. Glad it helped! How is your chess going?'
      else 'hey, saw your comment “{comment}” on my video. What made you comment on that one? How is your chess going?' end;
    t := replace(t, '{comment}', q);
  end if;
  t := replace(t, '{comment}', case when char_length(c) > 90 then left(c, 87) || '…' else c end);
  begin st := public._smm_style(p_ws); t := public._smm_styled(st, t); exception when others then null; end;
  return left(public._smm_fill(p_ws, p_lead, t), 1000);
end $$;

-- one lead: in the queue or not, which kind, which opener
create or replace function public._smm_queue_lead(p_lead uuid) returns text language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; i public.smm_interactions; st text; dm boolean; reach boolean;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found or l.queue_state in ('trashed', 'sent') then return l.queue_state; end if;
  dm := l.opener_at is not null or l.last_out_at is not null or l.last_in_at is not null or exists (select 1 from public.smm_messages m where m.lead_id = l.id);
  if dm then
    if l.queue_state is not null then update public.smm_leads set queue_state = null where id = l.id; end if;
    return null;
  end if;
  -- comment before follow before like (a comment can be answered with a private reply), the newest of that kind
  select * into i from public.smm_interactions where lead_id = l.id order by case kind when 'comment' then 1 when 'follow' then 2 else 3 end, at desc limit 1;
  if not found then return l.queue_state; end if;
  reach := not (coalesce(l.is_private, false) or l.can_message is false)
    or (i.kind = 'comment' and l.platform in ('instagram', 'facebook') and i.at > now() - interval '7 days' and l.private_reply_at is null);
  st := case when reach then 'open' else 'unreachable' end;
  update public.smm_leads set queue_state = st, queue_kind = i.kind, queue_at = i.at,
      queue_opener = case when l.queue_kind is distinct from i.kind or l.queue_opener is null or l.queue_at is distinct from i.at then public._smm_queue_opener(l.workspace_id, l.id, i.kind, i.body) else l.queue_opener end
    where id = l.id;
  return st;
end $$;

-- every source goes through here: the lead (by id or handle), the interaction once, the privacy facts, the queue
create or replace function public._smm_interaction(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare plat text := coalesce(nullif(p ->> 'platform', ''), 'instagram'); k text := coalesce(nullif(p ->> 'kind', ''), 'follow');
  h text := lower(regexp_replace(btrim(coalesce(p ->> 'handle', '')), '^@', '')); ext text := btrim(coalesce(p ->> 'ext_user', '')); lid uuid; key text; n int; st text; existed boolean;
  src text := case when p ->> 'source' in ('api', 'webhook', 'import', 'capture', 'manual', 'backfill') then p ->> 'source' else 'import' end;
begin
  if plat not in ('instagram', 'tiktok', 'facebook') or k not in ('follow', 'comment', 'like') then return jsonb_build_object('ok', false, 'error', 'kind'); end if;
  if h = '' and ext = '' then return jsonb_build_object('ok', false, 'error', 'who'); end if;
  if h <> '' and h !~ '^[a-z0-9._]{1,60}$' then return jsonb_build_object('ok', false, 'error', 'handle'); end if;
  existed := exists (select 1 from public.smm_leads where workspace_id = p_ws and platform = plat and ((ext <> '' and ext_user_id = ext) or (h <> '' and lower(handle) = h)));
  lid := public._smm_touch_lead(p_ws, plat, ext, h, case k when 'comment' then 'comment' when 'like' then 'like_draft' else 'follow_draft' end, left(coalesce(p ->> 'post_id', ''), 200), left(coalesce(p ->> 'caption', ''), 120));
  update public.smm_leads set trigger = coalesce(trigger, k),
      display_name = case when display_name = '' then left(coalesce(p ->> 'name', ''), 80) else display_name end,
      is_private = case when p ? 'is_private' and jsonb_typeof(p -> 'is_private') = 'boolean' then (p ->> 'is_private')::boolean else is_private end,
      can_message = case when p ? 'can_message' and jsonb_typeof(p -> 'can_message') = 'boolean' then (p ->> 'can_message')::boolean else can_message end,
      ref_comment = case when k = 'comment' and coalesce(p ->> 'comment_id', '') <> '' and plat = 'instagram' then p ->> 'comment_id' else ref_comment end,
      ref_comment_at = case when k = 'comment' and coalesce(p ->> 'comment_id', '') <> '' and plat = 'instagram' then coalesce((p ->> 'at')::timestamptz, now()) else ref_comment_at end
    where id = lid;
  key := coalesce(nullif(p ->> 'comment_id', ''), nullif(p ->> 'ext_key', ''), k || ':' || coalesce(nullif(h, ''), ext) || ':' || coalesce(p ->> 'post_id', ''));
  insert into public.smm_interactions(workspace_id, lead_id, platform, kind, ext_key, body, post_id, post_caption, permalink, at, source)
    values (p_ws, lid, plat, k, left(key, 300), left(coalesce(p ->> 'text', ''), 2200), left(coalesce(p ->> 'post_id', ''), 200), left(coalesce(p ->> 'caption', ''), 300),
      left(coalesce(p ->> 'permalink', ''), 500), coalesce(nullif(p ->> 'at', '')::timestamptz, now()), src)
    on conflict (workspace_id, platform, kind, ext_key) do nothing;
  get diagnostics n = row_count;
  st := public._smm_queue_lead(lid);
  return jsonb_build_object('ok', true, 'lead', lid, 'new', n > 0, 'new_lead', not existed, 'state', st);
end $$;

-- a message in or out: the person is in a DM conversation now, so out of the open queue
create or replace function public._smm_tg_queue() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.smm_leads set queue_state = null where id = new.lead_id and queue_state in ('open', 'unreachable');
  return new;
end $$;
drop trigger if exists smm_msg_zz_queue on public.smm_messages;
create trigger smm_msg_zz_queue after insert on public.smm_messages for each row execute function public._smm_tg_queue();

-- ---------------- RPCs (a workspace role) ----------------
create or replace function public.smm_queue(p_ws uuid, p jsonb) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare pl text := nullif(p ->> 'platform', ''); k text := nullif(p ->> 'kind', ''); v text := coalesce(nullif(p ->> 'view', ''), 'open'); lim int := greatest(1, least(500, coalesce((p ->> 'limit')::int, 200)));
  s jsonb; today int;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if v not in ('open', 'unreachable', 'trashed', 'sent') then v := 'open'; end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  today := (select count(*) from public.smm_leads where workspace_id = p_ws and queue_state = 'sent' and queue_done_at >= date_trunc('day', now()));
  return jsonb_build_object('ok', true, 'view', v,
    'counts', coalesce((select jsonb_object_agg(platform || ':' || queue_kind, n) from (select platform, queue_kind, count(*) n from public.smm_leads where workspace_id = p_ws and queue_state = 'open' group by 1, 2) z), '{}'::jsonb),
    'totals', (select jsonb_build_object('open', count(*) filter (where queue_state = 'open'), 'unreachable', count(*) filter (where queue_state = 'unreachable'),
        'trashed', count(*) filter (where queue_state = 'trashed'), 'sent', count(*) filter (where queue_state = 'sent')) from public.smm_leads where workspace_id = p_ws),
    'today', today, 'limit', coalesce((s ->> 'queue_daily_limit')::int, 40),
    'items', coalesce((select jsonb_agg(x) from (
      select l.id, l.handle, l.display_name, l.platform, l.queue_kind as kind, l.queue_at as at, l.queue_opener as opener, l.queue_state as state, l.is_private, l.can_message, l.ext_user_id,
        i.body as comment, i.post_caption as post, i.permalink, i.source, (select count(*) from public.smm_interactions i2 where i2.lead_id = l.id) as interactions
      from public.smm_leads l
      left join lateral (select body, post_caption, permalink, source from public.smm_interactions where lead_id = l.id and kind = l.queue_kind order by at desc limit 1) i on true
      where l.workspace_id = p_ws and l.queue_state = v and (pl is null or l.platform = pl) and (k is null or l.queue_kind = k)
      order by case l.platform when 'instagram' then 1 when 'tiktok' then 2 else 3 end, case l.queue_kind when 'follow' then 1 when 'comment' then 2 else 3 end, l.queue_at desc nulls last
      limit lim) x), '[]'::jsonb));
end $$;

create or replace function public.smm_queue_sent(p_ws uuid, p_lead uuid, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; t text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if l.queue_state = 'sent' then return jsonb_build_object('ok', true, 'already', true); end if;
  t := left(btrim(coalesce(nullif(p_text, ''), l.queue_opener, '')), 1000);
  if t = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  update public.smm_leads set queue_state = 'sent', queue_done_at = now() where id = l.id;
  perform public._smm_msg(p_ws, l.id, 'out', t, null, false, null);
  update public.smm_messages set sent_by = 'manual', sent_uid = auth.uid()
    where id = (select id from public.smm_messages where lead_id = l.id and dir = 'out' order by id desc limit 1);
  update public.smm_drafts set status = 'discarded', done_at = now(), reason = left(reason || ' (sent from the queue)', 200) where lead_id = l.id and status = 'pending' and kind = 'opener';
  update public.smm_leads set queue_state = 'sent' where id = l.id;   -- the message trigger cleared it; it stays "sent"
  perform public._smm_log(p_ws, 'sent', l.id, 'Opener sent by hand from the queue (' || l.platform || ' · ' || coalesce(l.queue_kind, '') || ')', jsonb_build_object('queue', true));
  return jsonb_build_object('ok', true, 'today', (select count(*) from public.smm_leads where workspace_id = p_ws and queue_state = 'sent' and queue_done_at >= date_trunc('day', now())));
end $$;

create or replace function public.smm_queue_trash(p_ws uuid, p_leads uuid[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_leads set queue_state = 'trashed', queue_done_at = now() where workspace_id = p_ws and id = any(coalesce(p_leads, '{}')) and queue_state in ('open', 'unreachable');
  get diagnostics n = row_count;
  if n > 0 then perform public._smm_log(p_ws, 'setting', null, n || ' lead(s) moved to the trash from the queue', '{}'::jsonb); end if;
  return jsonb_build_object('ok', true, 'trashed', n);
end $$;

-- "Clear this list": everything open (or unreachable) in one channel / kind, after a confirm
create or replace function public.smm_queue_clear(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare n int; v text := case when p ->> 'view' = 'unreachable' then 'unreachable' else 'open' end;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if coalesce((p ->> 'confirm')::boolean, false) is not true then return jsonb_build_object('ok', false, 'error', 'confirm'); end if;
  update public.smm_leads set queue_state = 'trashed', queue_done_at = now() where workspace_id = p_ws and queue_state = v
    and (nullif(p ->> 'platform', '') is null or platform = p ->> 'platform') and (nullif(p ->> 'kind', '') is null or queue_kind = p ->> 'kind');
  get diagnostics n = row_count;
  perform public._smm_log(p_ws, 'setting', null, 'Queue list cleared: ' || n || ' lead(s) to the trash', p - 'confirm');
  return jsonb_build_object('ok', true, 'trashed', n);
end $$;

create or replace function public.smm_queue_restore(p_ws uuid, p_lead uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_leads set queue_state = null, queue_done_at = null where id = p_lead and workspace_id = p_ws and queue_state = 'trashed';
  return jsonb_build_object('ok', true, 'state', public._smm_queue_lead(p_lead));
end $$;

create or replace function public.smm_queue_opener_save(p_ws uuid, p_lead uuid, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_leads set queue_opener = left(btrim(coalesce(p_text, '')), 1000) where id = p_lead and workspace_id = p_ws;
  return jsonb_build_object('ok', true);
end $$;

-- the Data Import: rows {platform, kind, handle, name, text, post_id, caption, permalink, at, is_private, can_message, ext_key}
create or replace function public.smm_queue_import(p_ws uuid, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; x jsonb; added int := 0; dup int := 0; bad int := 0; un int := 0; dm int := 0;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if jsonb_array_length(coalesce(p_rows, '[]'::jsonb)) > 5000 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    x := public._smm_interaction(p_ws, r || jsonb_build_object('source', 'import'));
    if not coalesce((x ->> 'ok')::boolean, false) then bad := bad + 1; continue; end if;
    if (x ->> 'new')::boolean then added := added + 1; else dup := dup + 1; end if;
    if x ->> 'state' = 'unreachable' then un := un + 1; elsif x ->> 'state' is null then dm := dm + 1; end if;
  end loop;
  perform public._smm_log(p_ws, 'sync', null, 'Queue import: ' || added || ' new, ' || dup || ' already known, ' || un || ' not reachable, ' || dm || ' already in a DM', '{}'::jsonb);
  return jsonb_build_object('ok', true, 'added', added, 'duplicates', dup, 'invalid', bad, 'unreachable', un, 'in_dm', dm);
end $$;

-- after a sync: everyone with an interaction again (people who are in a DM now leave the queue, new openers for new interactions)
create or replace function public._smm_queue_refresh(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select distinct lead_id from public.smm_interactions where workspace_id = p_ws loop perform public._smm_queue_lead(r.lead_id); n := n + 1; end loop;
  return jsonb_build_object('ok', true, 'checked', n);
end $$;
create or replace function public.smm_queue_refresh(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return public._smm_queue_refresh(p_ws);
end $$;

create or replace function public.smm_queue_settings_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v int := greatest(1, least(500, coalesce((p ->> 'queue_daily_limit')::int, 40)));
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_workspaces set settings = settings || jsonb_build_object('queue_daily_limit', v) where id = p_ws;
  return jsonb_build_object('ok', true, 'queue_daily_limit', v);
end $$;

-- ---------------- grants ----------------
do $$ declare f text; begin
  foreach f in array array['_smm_queue_opener(uuid, uuid, text, text)', '_smm_queue_lead(uuid)', '_smm_interaction(uuid, jsonb)', '_smm_tg_queue()', '_smm_queue_refresh(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['smm_queue(uuid, jsonb)', 'smm_queue_sent(uuid, uuid, text)', 'smm_queue_trash(uuid, uuid[])', 'smm_queue_clear(uuid, jsonb)', 'smm_queue_restore(uuid, uuid)',
      'smm_queue_opener_save(uuid, uuid, text)', 'smm_queue_import(uuid, jsonb)', 'smm_queue_refresh(uuid)', 'smm_queue_settings_save(uuid, jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- ---------------- backfill: the follows, likes and comments already known (leads without a DM) ----------------
insert into public.smm_interactions(workspace_id, lead_id, platform, kind, ext_key, body, post_id, post_caption, at, source)
  select l.workspace_id, l.id, l.platform, case when l.trigger = 'like' or l.source = 'like_draft' then 'like' when l.trigger = 'comment' or l.source in ('comment', 'comment_keyword') then 'comment' else 'follow' end,
    'backfill:' || l.id, '', coalesce(l.source_ref, ''), coalesce(l.source_topic, ''), l.created_at, 'backfill'
  from public.smm_leads l
  where l.platform in ('instagram', 'tiktok', 'facebook') and (l.trigger in ('follow', 'like', 'comment') or l.source in ('follow_draft', 'like_draft', 'comment', 'comment_keyword'))
  on conflict do nothing;
do $$ declare w record; begin for w in select id from public.smm_workspaces loop perform public._smm_queue_refresh(w.id); end loop; end $$;
