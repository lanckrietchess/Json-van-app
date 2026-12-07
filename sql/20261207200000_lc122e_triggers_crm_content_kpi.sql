-- LC122e (9.93.0): the Social Media Manager as a CRM.
--  1. Openers per trigger: comment (with or without a keyword), like, follow, story reply, DM. Each opener has a Champion (A) and an
--     optional Challenger (B) and follow-up drafts per kind of answer (rating, yes, a question, no, anything else).
--  2. New leads: every comment, like, follow or story reply makes a lead tagged new_lead with the trigger's opener as a draft.
--     The tag goes away with the first message we send.
--  3. Inbox as a CRM (owner workspace, admin only): VIP, Pro, e-book buyer, trial / payment, DM flow, direct / referral customers,
--     new leads, and a profile card with the person's app data (level, chess accounts and rating, subscription, source, trainings).
--  4. Content concepts: videos / posts ready per channel (TikTok draft, Instagram publish now or at a time), done by the social function.
--  5. A monthly KPI model worked back from the Pro target (default 16 a month), with actuals and pace.
-- Every table: RLS on, no grants. Every RPC checks the workspace role (_smm_can); app data only for the owner workspace and is_admin().

-- ---------------- columns and constraints ----------------
alter table public.smm_leads add column if not exists app_email text;
alter table public.smm_leads add column if not exists opener_id uuid;
alter table public.smm_leads add column if not exists opener_variant text;
alter table public.smm_leads add column if not exists opener_reply_at timestamptz;
alter table public.smm_leads add column if not exists trigger text;
alter table public.smm_leads add column if not exists ref_comment text;
alter table public.smm_leads add column if not exists ref_comment_at timestamptz;
alter table public.smm_leads add column if not exists private_reply_at timestamptz;
alter table public.smm_leads drop constraint if exists smm_leads_source_check;
alter table public.smm_leads add constraint smm_leads_source_check check (source = any (array['inbound_dm', 'comment_keyword', 'comment', 'story_reply', 'follow_draft', 'like_draft', 'manual', 'import', 'capture', 'dm_sync', 'dm_import']));
alter table public.smm_drafts drop constraint if exists smm_drafts_kind_check;
alter table public.smm_drafts add constraint smm_drafts_kind_check check (kind = any (array['opener', 'follow_up', 'reply', 'lead_card', 'opener_reply']));
create index if not exists smm_leads_app_email on public.smm_leads (lower(app_email)) where app_email is not null;
create index if not exists smm_leads_opener on public.smm_leads (opener_id) where opener_id is not null;

create table if not exists public.smm_openers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces(id) on delete cascade,
  trigger text not null check (trigger in ('comment', 'like', 'follow', 'story', 'dm')),
  name text not null default '',
  keywords text[] not null default '{}',
  a_text text not null default '',
  b_text text not null default '',
  b_on boolean not null default false,
  followups jsonb not null default '[]'::jsonb,
  enabled boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists smm_openers_ws on public.smm_openers (workspace_id, trigger, sort);
alter table public.smm_openers enable row level security;
revoke all on public.smm_openers from public, anon, authenticated;

create table if not exists public.smm_content (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces(id) on delete cascade,
  title text not null default '',
  caption text not null default '',
  video_url text not null default '',
  cover_url text not null default '',
  library_id text,
  ig jsonb not null default '{}'::jsonb,   -- {status: idle|scheduled|container|published|error|manual, at, container_id, media_id, permalink, error, tries}
  tt jsonb not null default '{}'::jsonb,   -- {status: idle|sending|draft|error|manual, publish_id, error}
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists smm_content_ws on public.smm_content (workspace_id, created_at desc);
alter table public.smm_content enable row level security;
revoke all on public.smm_content from public, anon, authenticated;

-- ---------------- pure helpers ----------------
-- what kind of answer did they give to the opener? (rating, no, question, yes, any)
create or replace function public._smm_reply_class(p_text text) returns text language sql immutable as $$
  select case
    when coalesce(p_text, '') ~* '(^|[^0-9])([1-9][0-9]{2}|[12][0-9]{3}|3000)([^0-9]|$)' or coalesce(p_text, '') ~* '\m(elo|rating|rated)\M' then 'rating'
    when coalesce(p_text, '') ~* '^\s*(no|nope|nah|nee|neen|not now|later)\M' or coalesce(p_text, '') ~* '\m(not interested|no thanks|geen interesse|stop)\M' then 'no'
    when position('?' in coalesce(p_text, '')) > 0 then 'question'
    when coalesce(p_text, '') ~* '\m(yes|yeah|yep|sure|ok|okay|please|pls|ja|graag|interested|send|go|let''s go|absolutely|of course)\M' then 'yes'
    else 'any' end
$$;

-- whole-word keyword match (same rule as the comment automation); null = no keyword matched
create or replace function public._smm_kw_hit(p_text text, p_kw text[]) returns text language plpgsql immutable as $$
declare k text;
begin
  foreach k in array coalesce(p_kw, '{}'::text[]) loop
    if length(trim(k)) > 0 and lower(coalesce(p_text, '')) ~ ('(^|[^[:alnum:]_])' || regexp_replace(lower(trim(k)), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '([^[:alnum:]_]|$)') then return lower(trim(k)); end if;
  end loop;
  return null;
end $$;

-- the opener for a trigger: an opener with a matching keyword first, then one without keywords; A or B by a hash of the lead
create or replace function public._smm_opener_pick(p_ws uuid, p_trigger text, p_text text, p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o record; hit text; h double precision;
begin
  for o in select * from public.smm_openers where workspace_id = p_ws and trigger = p_trigger and enabled and length(trim(a_text)) > 0
      order by (cardinality(keywords) > 0) desc, sort, created_at loop
    if cardinality(o.keywords) > 0 then
      hit := public._smm_kw_hit(p_text, o.keywords);
      if hit is null then continue; end if;
    else hit := null; end if;
    h := ('x' || substr(md5(coalesce(p_lead::text, '') || o.id::text), 1, 8))::bit(32)::bigint / 4294967296.0;
    if o.b_on and length(trim(o.b_text)) > 0 and h >= 0.5 then
      return jsonb_build_object('id', o.id, 'name', o.name, 'variant', 'B', 'text', o.b_text, 'keyword', hit);
    end if;
    return jsonb_build_object('id', o.id, 'name', o.name, 'variant', 'A', 'text', o.a_text, 'keyword', hit);
  end loop;
  return null;
end $$;

-- a new lead from a trigger: the lead, the tag new_lead, and the trigger's opener as a draft (never sent by itself)
create or replace function public._smm_trigger_lead(p_ws uuid, p_trigger text, p_platform text, p_ext text, p_handle text, p_text text, p_ref text, p_topic text) returns jsonb language plpgsql security definer set search_path = public as $$
declare lid uuid; o jsonb; src text; did uuid; fresh boolean;
begin
  src := case p_trigger when 'comment' then 'comment' when 'like' then 'like_draft' when 'follow' then 'follow_draft' when 'story' then 'story_reply' else 'inbound_dm' end;
  fresh := not exists (select 1 from public.smm_leads where workspace_id = p_ws and platform = p_platform
    and ((coalesce(p_ext, '') <> '' and ext_user_id = p_ext) or (coalesce(p_handle, '') <> '' and lower(handle) = lower(regexp_replace(p_handle, '^@', '')))));
  lid := public._smm_touch_lead(p_ws, p_platform, p_ext, p_handle, src, p_ref, p_topic);
  update public.smm_leads set trigger = coalesce(trigger, p_trigger),
    ref_comment = case when p_trigger = 'comment' and coalesce(p_ref, '') <> '' then p_ref else ref_comment end,
    ref_comment_at = case when p_trigger = 'comment' and coalesce(p_ref, '') <> '' then now() else ref_comment_at end,
    tags = case when opener_at is null then (select array(select distinct unnest(tags || array['new_lead']))) else tags end,
    updated_at = now()
  where id = lid;
  if exists (select 1 from public.smm_leads where id = lid and opener_at is not null) then
    return jsonb_build_object('lead', lid, 'fresh', fresh, 'opener', null, 'draft', null);
  end if;
  o := public._smm_opener_pick(p_ws, p_trigger, p_text, lid);
  if o is not null then
    update public.smm_leads set opener_id = (o->>'id')::uuid, opener_variant = o->>'variant' where id = lid and opener_at is null;
    did := public._smm_draft(p_ws, lid, 'opener', o->>'text', 'New ' || p_trigger || ': “' || coalesce(nullif(o->>'name', ''), 'opener') || '” (' || (o->>'variant') || ')', null, null);
  end if;
  return jsonb_build_object('lead', lid, 'fresh', fresh, 'opener', o, 'draft', did);
end $$;

-- ---------------- triggers ----------------
create or replace function public._smm_tg_lead_tag() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.source in ('comment_keyword', 'comment', 'story_reply', 'follow_draft', 'like_draft', 'capture') and new.opener_at is null then
    new.tags := (select array(select distinct unnest(coalesce(new.tags, '{}') || array['new_lead'])));
  end if;
  if new.trigger is null then
    new.trigger := case new.source when 'comment_keyword' then 'comment' when 'comment' then 'comment' when 'story_reply' then 'story' when 'follow_draft' then 'follow' when 'like_draft' then 'like' when 'inbound_dm' then 'dm' else null end;
  end if;
  return new;
end $$;
drop trigger if exists smm_lead_tag on public.smm_leads;
create trigger smm_lead_tag before insert on public.smm_leads for each row execute function public._smm_tg_lead_tag();

-- an answer to a trigger opener gets that opener's follow-up for its kind of answer as a draft; our first message ends "new lead"
create or replace function public._smm_tg_msg() returns trigger language plpgsql security definer set search_path = public as $$
declare l record; o record; cls text; txt text; f jsonb;
begin
  if new.dir = 'out' then
    update public.smm_leads set tags = array_remove(tags, 'new_lead') where id = new.lead_id and 'new_lead' = any(tags);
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
drop trigger if exists smm_msg_e on public.smm_messages;
create trigger smm_msg_e after insert on public.smm_messages for each row execute function public._smm_tg_msg();

-- the step script waits when the opener's own follow-up is already drafted (as 9.91.0 otherwise)
create or replace function public._smm_stage_ab(p_ws uuid, p_lead uuid) returns void language plpgsql security definer set search_path = public as $$
declare l record; v jsonb;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found or l.outcome is not null or l.stage not between 1 and public._smm_final(p_ws) - 1 then return; end if;
  if exists (select 1 from public.smm_drafts where lead_id = p_lead and kind = 'opener_reply' and status = 'pending') then return; end if;
  if l.stage_variants ? (l.stage::text) then return; end if;
  v := public._smm_variant(p_ws, 'stage', l.stage, p_lead);
  -- 9.91.0: no test on this step: the step's champion message is the draft (once per step; '-' = no variant)
  if v is null then
    select jsonb_build_object('text', script) into v from public.smm_stages where workspace_id = p_ws and n = l.stage and length(trim(script)) > 0;
    if v is null then return; end if;
    update public.smm_leads set stage_variants = stage_variants || jsonb_build_object(l.stage::text, '-') where id = p_lead;
    perform public._smm_draft(p_ws, p_lead, 'reply', v->>'text', 'Step ' || l.stage || ' message (champion)', null, null);
    return;
  end if;
  update public.smm_leads set stage_variants = stage_variants || jsonb_build_object(l.stage::text, v->>'variant') where id = p_lead;
  perform public._smm_draft(p_ws, p_lead, 'reply', v->>'text', 'Step ' || l.stage || ' script (A/B: ' || (v->>'variant') || ')', (v->>'test')::uuid, v->>'variant');
end $$;

-- ---------------- openers: list, save, delete ----------------
create or replace function public.smm_openers_list(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'openers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'trigger', o.trigger, 'name', o.name, 'keywords', o.keywords, 'a_text', o.a_text, 'b_text', o.b_text,
      'b_on', o.b_on, 'followups', o.followups, 'enabled', o.enabled, 'sort', o.sort, 'updated_at', o.updated_at,
      'numbers', (select jsonb_build_object(
          'A', jsonb_build_object('sent', count(*) filter (where l.opener_variant = 'A' and l.opener_at is not null), 'replied', count(*) filter (where l.opener_variant = 'A' and l.first_reply_at is not null), 'won', count(*) filter (where l.opener_variant = 'A' and l.outcome = 'won')),
          'B', jsonb_build_object('sent', count(*) filter (where l.opener_variant = 'B' and l.opener_at is not null), 'replied', count(*) filter (where l.opener_variant = 'B' and l.first_reply_at is not null), 'won', count(*) filter (where l.opener_variant = 'B' and l.outcome = 'won')),
          'drafted', count(*) filter (where l.opener_at is null))
        from public.smm_leads l where l.opener_id = o.id))
    order by o.trigger, o.sort, o.created_at) from public.smm_openers o where o.workspace_id = p_ws), '[]'::jsonb));
end $$;

create or replace function public.smm_opener_save(p_ws uuid, p_opener jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare oid uuid := nullif(p_opener->>'id', '')::uuid; tr text := p_opener->>'trigger'; kw text[]; fu jsonb := '[]'::jsonb; x jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if tr not in ('comment', 'like', 'follow', 'story', 'dm') then return jsonb_build_object('ok', false, 'error', 'trigger'); end if;
  if length(trim(coalesce(p_opener->>'a_text', ''))) = 0 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  select coalesce(array_agg(distinct lower(left(trim(k), 40))) filter (where length(trim(k)) > 0), '{}') into kw
    from (select jsonb_array_elements_text(coalesce(p_opener->'keywords', '[]'::jsonb)) k limit 20) z;
  for x in select * from jsonb_array_elements(coalesce(p_opener->'followups', '[]'::jsonb)) limit 8 loop
    if x->>'when' in ('rating', 'yes', 'question', 'no', 'any') and length(trim(coalesce(x->>'text', ''))) > 0 then
      fu := fu || jsonb_build_array(jsonb_build_object('when', x->>'when', 'text', left(x->>'text', 1000)));
    end if;
  end loop;
  if oid is null then
    insert into public.smm_openers (workspace_id, trigger, name, keywords, a_text, b_text, b_on, followups, enabled, sort)
      values (p_ws, tr, left(coalesce(p_opener->>'name', ''), 60), kw, left(p_opener->>'a_text', 1000), left(coalesce(p_opener->>'b_text', ''), 1000),
        coalesce((p_opener->>'b_on')::boolean, false), fu, coalesce((p_opener->>'enabled')::boolean, true), coalesce((p_opener->>'sort')::int, 0)) returning id into oid;
    perform public._smm_log(p_ws, 'setting', null, 'New ' || tr || ' opener: ' || coalesce(nullif(p_opener->>'name', ''), 'opener'), jsonb_build_object('opener', oid));
  else
    update public.smm_openers set trigger = tr, name = left(coalesce(p_opener->>'name', ''), 60), keywords = kw, a_text = left(p_opener->>'a_text', 1000),
      b_text = left(coalesce(p_opener->>'b_text', ''), 1000), b_on = coalesce((p_opener->>'b_on')::boolean, false), followups = fu,
      enabled = coalesce((p_opener->>'enabled')::boolean, true), sort = coalesce((p_opener->>'sort')::int, sort), updated_at = now()
    where id = oid and workspace_id = p_ws;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
    perform public._smm_log(p_ws, 'setting', null, 'Opener saved: ' || coalesce(nullif(p_opener->>'name', ''), tr), jsonb_build_object('opener', oid));
  end if;
  return jsonb_build_object('ok', true, 'id', oid);
end $$;

create or replace function public.smm_opener_delete(p_ws uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  delete from public.smm_openers where id = p_id and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- a like / follow / story reply / comment added by hand from the Inbox (Instagram has no webhook for likes and follows)
create or replace function public.smm_trigger_add(p_ws uuid, p_trigger text, p_platform text, p_handle text, p_text text, p_topic text) returns jsonb language plpgsql security definer set search_path = public as $$
declare h text := lower(regexp_replace(coalesce(p_handle, ''), '^@', '')); r jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_trigger not in ('comment', 'like', 'follow', 'story', 'dm') then return jsonb_build_object('ok', false, 'error', 'trigger'); end if;
  if h !~ '^[a-z0-9._]{1,60}$' then return jsonb_build_object('ok', false, 'error', 'handle'); end if;
  r := public._smm_trigger_lead(p_ws, p_trigger, case when p_platform in ('instagram', 'tiktok', 'youtube', 'facebook') then p_platform else 'instagram' end, '', h, left(coalesce(p_text, ''), 1000), '', left(coalesce(p_topic, ''), 120));
  if length(trim(coalesce(p_text, ''))) > 0 and p_trigger in ('comment', 'story', 'dm') then
    perform public._smm_log(p_ws, 'trigger', (r->>'lead')::uuid, initcap(p_trigger) || ' (added by hand): ' || left(p_text, 120), '{}'::jsonb);
  end if;
  return jsonb_build_object('ok', true) || r;
end $$;

-- ---------------- the app side of a person (owner workspace, admin only) ----------------
create or replace function public._smm_app_ok(p_ws uuid) returns boolean language plpgsql stable security definer set search_path = public as $$
declare k text; adm boolean := false;
begin
  select kind into k from public.smm_workspaces where id = p_ws;
  if k is distinct from 'owner' then return false; end if;
  begin execute 'select public.is_admin()' into adm; exception when undefined_function then adm := false; end;
  return coalesce(adm, false);
end $$;

-- tier, e-book, trial and payment for one e-mail (every table is optional: a missing one counts as nothing)
create or replace function public._smm_app_of(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); tier int; lic jsonb; ebook boolean := false; tr jsonb; pay jsonb; mem jsonb;
begin
  if e = '' then return '{}'::jsonb; end if;
  begin execute 'select max(tier)::int, (array_agg(jsonb_build_object(''tier'', tier, ''source'', source, ''kind'', kind, ''expires_at'', expires_at, ''plan'', flags->>''plan'', ''kids'', coalesce((flags->>''kids'')::boolean, false)) order by tier desc, expires_at desc nulls first))[1]
      from public.licenses where lower(email) = $1 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now() or coalesce(lifetime, false))' into tier, lic using e;
  exception when undefined_table or undefined_column then tier := null; end;
  begin execute 'select exists (select 1 from public.lc70_grants where lower(email) = $1 and item_id = ''blueprint-2000'')' into ebook using e;
  exception when undefined_table or undefined_column then ebook := false; end;
  begin execute 'select jsonb_build_object(''sub_status'', sub_status, ''plan'', plan, ''trial_used'', trial_used, ''trial_ends_at'', trial_ends_at, ''trial_converted_at'', trial_converted_at, ''trial_cancelled'', trial_cancelled) from public.lc97_member_state where lower(email) = $1' into tr using e;
  exception when undefined_table or undefined_column then tr := null; end;
  begin execute 'select jsonb_build_object(''source'', (array_agg(source order by created_at desc))[1], ''dm'', bool_or(source = ''dm''), ''n'', count(*), ''cents'', sum(amount_cents), ''last'', max(created_at)) from public.lc45_payment_events where lower(email) = $1 and status = ''done''' into pay using e;
  exception when undefined_table or undefined_column then pay := null; end;
  begin execute 'select jsonb_build_object(''name'', name, ''created_at'', created_at, ''last_active_at'', last_active_at, ''attr_platform'', attr_platform, ''attr_via'', attr_via, ''referred'', referrer_id is not null, ''elo'', elo) from public.lc7_members where lower(email) = $1 order by created_at limit 1' into mem using e;
  exception when undefined_table or undefined_column then mem := null; end;
  return jsonb_build_object('email', e, 'tier', case when coalesce(tier, 0) >= 3 then 'vip' when coalesce(tier, 0) >= 2 then 'pro' when coalesce(tier, 0) = 1 and coalesce((lic->>'kids')::boolean, false) then 'kids' else 'free' end,
    'licence', lic, 'ebook', coalesce(ebook, false), 'trial', tr, 'payments', pay, 'member', mem,
    'trialing', coalesce(tr->>'sub_status', '') in ('trialing') or (tr->>'trial_ends_at' is not null and (tr->>'trial_ends_at')::timestamptz > now() and tr->>'trial_converted_at' is null and not coalesce((tr->>'trial_cancelled')::boolean, false)));
end $$;

-- the Inbox, now with CRM views; app fields only for the owner workspace and an admin
create or replace function public.smm_inbox(p_ws uuid, p_filter jsonb, p_limit int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q text := lower(coalesce(p_filter->>'q', '')); v text := coalesce(p_filter->>'view', 'all'); pl text := nullif(p_filter->>'platform', ''); res jsonb; cnt jsonb; app boolean; mem jsonb := '[]'::jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  app := public._smm_app_ok(p_ws);
  select jsonb_build_object('all', count(*), 'unread', count(*) filter (where l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)),
      'reply', count(*) filter (where l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null),
      'drafts', count(*) filter (where exists (select 1 from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending')),
      'pinned', count(*) filter (where l.pinned),
      'new', count(*) filter (where 'new_lead' = any(l.tags)),
      'dm_ig', count(*) filter (where l.platform = 'instagram' and l.opener_at is not null),
      'dm_tt', count(*) filter (where l.platform = 'tiktok' and l.opener_at is not null),
      'vip', case when app then count(*) filter (where b.a->>'tier' = 'vip') end,
      'pro', case when app then count(*) filter (where b.a->>'tier' = 'pro') end,
      'ebook', case when app then count(*) filter (where (b.a->>'ebook')::boolean) end,
      'trial', case when app then count(*) filter (where (b.a->>'trialing')::boolean or b.a->'trial'->>'trial_used' = 'true') end)
    into cnt from public.smm_leads l left join lateral (select case when app and l.app_email is not null then public._smm_app_of(l.app_email) end as a) b on true where l.workspace_id = p_ws;
  select coalesce(jsonb_agg(x order by x.last_at desc nulls last), '[]'::jsonb) into res from (
    select l.id, l.handle, l.display_name, l.platform, l.stage, l.outcome, l.pinned, l.pinned_reason, l.tags, l.intents, l.source, l.trigger, l.ext_user_id <> '' as can_api,
      l.last_in_at, l.last_out_at, l.seen_at, l.variant, l.ref_comment is not null and l.ref_comment_at > now() - interval '7 days' and l.private_reply_at is null and l.last_in_at is null as can_private,
      greatest(l.last_in_at, l.last_out_at, l.created_at) as last_at,
      (l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)) as unread,
      (l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null) as needs_reply,
      m.body as last_text, m.dir as last_dir, m.automated as last_auto, m.sent_by as last_by, m.origin as last_origin,
      d.n as drafts, d.body as draft_text, d.kind as draft_kind,
      case when app then l.app_email end as app_email, case when app then b.a->>'tier' end as app_tier, case when app then (b.a->>'ebook')::boolean end as app_ebook,
      case when app then (b.a->>'trialing')::boolean end as app_trial
    from public.smm_leads l
    left join lateral (select case when app and l.app_email is not null then public._smm_app_of(l.app_email) end as a) b on true
    left join lateral (select body, dir, automated, sent_by, origin from public.smm_messages where lead_id = l.id order by at desc, id desc limit 1) m on true
    left join lateral (select count(*) n, (array_agg(body order by created_at desc))[1] body, (array_agg(kind order by created_at desc))[1] kind from public.smm_drafts where lead_id = l.id and status = 'pending') d on true
    where l.workspace_id = p_ws and (pl is null or l.platform = pl)
      and (q = '' or lower(l.handle) like '%' || q || '%' or lower(l.display_name) like '%' || q || '%' or lower(l.notes) like '%' || q || '%' or (app and lower(coalesce(l.app_email, '')) like '%' || q || '%'))
      and case v when 'unread' then l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)
        when 'reply' then l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null
        when 'drafts' then coalesce(d.n, 0) > 0 when 'pinned' then l.pinned
        when 'new' then 'new_lead' = any(l.tags)
        when 'dm_ig' then l.platform = 'instagram' and l.opener_at is not null
        when 'dm_tt' then l.platform = 'tiktok' and l.opener_at is not null
        when 'vip' then app and b.a->>'tier' = 'vip'
        when 'pro' then app and b.a->>'tier' = 'pro'
        when 'ebook' then app and coalesce((b.a->>'ebook')::boolean, false)
        when 'trial' then app and (coalesce((b.a->>'trialing')::boolean, false) or b.a->'trial'->>'trial_used' = 'true')
        when 'direct' then false
        else true end
    order by greatest(l.last_in_at, l.last_out_at, l.created_at) desc nulls last
    limit greatest(1, least(coalesce(p_limit, 200), 500))) x;
  -- direct / referral customers: paying people or e-book buyers with no DM lead in this workspace and no DM purchase
  if app and v in ('direct', 'vip', 'pro', 'ebook', 'trial') then
    begin
      execute $q$
        with c as (
          select lower(email) e from public.licenses where tier >= 1 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now() or coalesce(lifetime, false)) and coalesce(email, '') <> ''
          union select lower(email) from public.lc70_grants where item_id = 'blueprint-2000' and coalesce(email, '') <> '')
        select coalesce(jsonb_agg(jsonb_build_object('member', true, 'id', null, 'email', z.e, 'app', z.a) order by (z.a->'member'->>'created_at') desc nulls last), '[]'::jsonb)
        from (select c.e, public._smm_app_of(c.e) a from c
              where not exists (select 1 from public.smm_leads l where l.workspace_id = $1 and lower(l.app_email) = c.e)
                and ($3 = '' or c.e like '%' || $3 || '%')
              limit 300) z
        where coalesce((z.a->'payments'->>'dm')::boolean, false) = false
          and case $2 when 'vip' then z.a->>'tier' = 'vip' when 'pro' then z.a->>'tier' = 'pro' when 'ebook' then (z.a->>'ebook')::boolean
                      when 'trial' then (z.a->>'trialing')::boolean or z.a->'trial'->>'trial_used' = 'true' else true end
      $q$ into mem using p_ws, v, q;
    exception when undefined_table or undefined_column then mem := '[]'::jsonb; end;
  end if;
  return jsonb_build_object('ok', true, 'leads', res, 'counts', cnt || jsonb_build_object('direct', case when app then jsonb_array_length(coalesce(mem, '[]'::jsonb)) end), 'members', coalesce(mem, '[]'::jsonb), 'app', app);
end $$;

-- the profile card: the lead, the linked app account and its numbers, and possible matches by handle
create or replace function public.smm_profile(p_ws uuid, p_lead uuid, p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l record; e text; app boolean; a jsonb := null; acc jsonb := '{}'::jsonb; sug jsonb := '[]'::jsonb; uid uuid; h text; x jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  app := public._smm_app_ok(p_ws);
  if p_lead is not null then
    select * into l from public.smm_leads where id = p_lead and workspace_id = p_ws;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
    e := lower(l.app_email); h := lower(l.handle);
  else e := lower(nullif(trim(coalesce(p_email, '')), '')); end if;
  if not app then
    return jsonb_build_object('ok', true, 'app', false, 'lead', case when p_lead is null then null else jsonb_build_object('id', l.id, 'handle', l.handle, 'platform', l.platform, 'source', l.source, 'trigger', l.trigger, 'tags', l.tags, 'stage', l.stage, 'created_at', l.created_at, 'opener_at', l.opener_at, 'first_reply_at', l.first_reply_at) end);
  end if;
  if e is not null then
    a := public._smm_app_of(e);
    begin execute 'select id from auth.users where lower(email) = $1 limit 1' into uid using e; exception when others then uid := null; end;
    begin execute 'select coalesce(jsonb_agg(jsonb_build_object(''site'', site, ''uname'', uname, ''rating'', last_rating, ''peak'', peak_rating, ''start'', start_rating, ''at'', last_at) order by site), ''[]''::jsonb) from public.lc59_links where lower(email) = $1 or user_id = $2' into x using e, uid;
      acc := acc || jsonb_build_object('chess', x); exception when undefined_table or undefined_column then null; end;
    begin execute 'select jsonb_build_object(''chesscom'', chess_username, ''lichess'', lichess_username) from public.profiles where id = $1' into x using uid;
      acc := acc || jsonb_build_object('profile_names', x); exception when undefined_table or undefined_column then null; end;
    begin execute 'select jsonb_build_object(''xp'', coalesce((state->>''xp'')::numeric, 0), ''quest'', state->''quest'', ''trims'', coalesce((state->>''trimCount'')::int, 0), ''chapters'', (select count(*) from jsonb_object_keys(coalesce(state->''chapters'', ''{}''::jsonb))), ''updated_at'', updated_at) from public.lc26_profiles where lower(email) = $1' into x using e;
      acc := acc || jsonb_build_object('progress', x); exception when undefined_table or undefined_column then null; end;
    begin execute 'select jsonb_build_object(''status'', status, ''start'', start_rating, ''target'', target_rating, ''xp_now'', xp_now, ''ends_at'', ends_at) from public.lc106_sprint where lower(email) = $1 order by created_at desc limit 1' into x using e;
      acc := acc || jsonb_build_object('sprint', x); exception when undefined_table or undefined_column then null; end;
    begin execute 'select count(*) from public.sync_games where owner = $1::text' into x using coalesce(uid::text, e);
      acc := acc || jsonb_build_object('games', x); exception when others then null; end;
    begin execute 'select jsonb_build_object(''done'', coalesce(jsonb_array_length(data->''done''), 0), ''bot'', data->''bot'') from public.kids_progress where user_id = $1' into x using uid;
      acc := acc || jsonb_build_object('kids', x); exception when others then null; end;
  end if;
  if p_lead is not null and e is null and coalesce(h, '') <> '' then
    begin
      execute $q$ select coalesce(jsonb_agg(distinct jsonb_build_object('email', lower(m.email), 'why', m.why)), '[]'::jsonb) from (
          select email, 'chess.com / Lichess name' why from public.lc59_links where lower(uname) = $1 and coalesce(email, '') <> ''
          union all select u.email, 'app profile name' from public.profiles p join auth.users u on u.id = p.id where lower(p.chess_username) = $1 or lower(p.lichess_username) = $1
          union all select email, 'app name' from public.lc7_members where lower(name) = $1 and coalesce(email, '') <> '') m $q$ into sug using h;
    exception when others then sug := '[]'::jsonb; end;
  end if;
  return jsonb_build_object('ok', true, 'app', true,
    'lead', case when p_lead is null then null else jsonb_build_object('id', l.id, 'handle', l.handle, 'platform', l.platform, 'source', l.source, 'trigger', l.trigger, 'tags', l.tags, 'stage', l.stage, 'created_at', l.created_at, 'opener_at', l.opener_at, 'first_reply_at', l.first_reply_at, 'app_email', l.app_email) end,
    'email', e, 'account', a, 'data', acc, 'suggest', sug);
end $$;

create or replace function public.smm_lead_link(p_ws uuid, p_lead uuid, p_email text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(nullif(trim(coalesce(p_email, '')), ''));
begin
  if not public._smm_can(p_ws, 'editor') or not public._smm_app_ok(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if e is not null and e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  update public.smm_leads set app_email = e, updated_at = now() where id = p_lead and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform public._smm_log(p_ws, 'setting', p_lead, case when e is null then 'App account unlinked' else 'Linked to an app account' end, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- a customer without a lead gets one (so the chat, the steps and the tags work for them too)
create or replace function public.smm_member_lead(p_ws uuid, p_email text, p_handle text, p_platform text) returns jsonb language plpgsql security definer set search_path = public as $$
declare lid uuid; h text := lower(regexp_replace(coalesce(p_handle, ''), '^@', '')); e text := lower(trim(coalesce(p_email, '')));
begin
  if not public._smm_can(p_ws, 'editor') or not public._smm_app_ok(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if h !~ '^[a-z0-9._]{1,60}$' then return jsonb_build_object('ok', false, 'error', 'handle'); end if;
  lid := public._smm_touch_lead(p_ws, case when p_platform = 'tiktok' then 'tiktok' else 'instagram' end, '', h, 'manual', '', 'Customer');
  update public.smm_leads set app_email = nullif(e, '') where id = lid;
  return jsonb_build_object('ok', true, 'lead', lid);
end $$;

-- ---------------- content concepts ----------------
create or replace function public.smm_content_list(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(to_jsonb(c) - 'workspace_id' order by c.created_at desc) from (select * from public.smm_content where workspace_id = p_ws order by created_at desc limit 200) c), '[]'::jsonb),
    'library', (select case when kind = 'owner' then true else false end from public.smm_workspaces where id = p_ws));
end $$;

create or replace function public.smm_content_save(p_ws uuid, p_item jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare cid uuid := nullif(p_item->>'id', '')::uuid; u text := trim(coalesce(p_item->>'video_url', ''));
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if u <> '' and u !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'url'); end if;
  if length(trim(coalesce(p_item->>'title', ''))) = 0 and length(trim(coalesce(p_item->>'caption', ''))) = 0 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if cid is null then
    insert into public.smm_content (workspace_id, title, caption, video_url, cover_url, library_id, created_by)
      values (p_ws, left(coalesce(p_item->>'title', ''), 120), left(coalesce(p_item->>'caption', ''), 2200), left(u, 1000), left(coalesce(p_item->>'cover_url', ''), 1000), nullif(left(coalesce(p_item->>'library_id', ''), 80), ''), auth.uid()) returning id into cid;
  else
    update public.smm_content set title = left(coalesce(p_item->>'title', ''), 120), caption = left(coalesce(p_item->>'caption', ''), 2200), video_url = left(u, 1000),
      cover_url = left(coalesce(p_item->>'cover_url', ''), 1000), library_id = nullif(left(coalesce(p_item->>'library_id', ''), 80), ''), updated_at = now()
    where id = cid and workspace_id = p_ws;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  end if;
  return jsonb_build_object('ok', true, 'id', cid);
end $$;

create or replace function public.smm_content_delete(p_ws uuid, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if exists (select 1 from public.smm_content where id = p_id and workspace_id = p_ws and ig->>'status' in ('container')) then return jsonb_build_object('ok', false, 'error', 'busy'); end if;
  delete from public.smm_content where id = p_id and workspace_id = p_ws;
  return jsonb_build_object('ok', found);
end $$;

-- mark a channel by hand (posted in the app yourself, or cancel a schedule)
create or replace function public.smm_content_mark(p_ws uuid, p_id uuid, p_channel text, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_channel not in ('ig', 'tt') or p_status not in ('manual', 'idle') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p_channel = 'ig' then
    update public.smm_content set ig = case when p_status = 'idle' and ig->>'status' = 'scheduled' then '{}'::jsonb when p_status = 'manual' then jsonb_build_object('status', 'manual', 'at', now()) else ig end, updated_at = now() where id = p_id and workspace_id = p_ws;
  else
    update public.smm_content set tt = case when p_status = 'manual' then jsonb_build_object('status', 'manual', 'at', now()) else '{}'::jsonb end, updated_at = now() where id = p_id and workspace_id = p_ws;
  end if;
  return jsonb_build_object('ok', found);
end $$;

-- ---------------- the KPI model: worked back from the Pro target ----------------
create or replace function public._smm_kpi_defaults() returns jsonb language sql immutable as $$
  select jsonb_build_object('target_pro', 16, 'close_rate', 35, 'offer_rate', 50, 'qual_rate', 50, 'reply_rate', 35, 'lead_per_1000_views', 2.5)
$$;

create or replace function public.smm_kpi_model_save(p_ws uuid, p_model jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare m jsonb := public._smm_kpi_defaults(); k text; v numeric;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  for k in select jsonb_object_keys(m) loop
    begin v := (p_model->>k)::numeric; exception when others then v := null; end;
    if v is not null then
      if k = 'target_pro' then v := greatest(1, least(10000, round(v))); elsif k = 'lead_per_1000_views' then v := greatest(0.01, least(1000, v)); else v := greatest(0.5, least(100, v)); end if;
      m := m || jsonb_build_object(k, v);
    end if;
  end loop;
  update public.smm_workspaces set settings = settings || jsonb_build_object('kpi_model', m) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'KPI model: ' || (m->>'target_pro') || ' Pro a month', m);
  return jsonb_build_object('ok', true, 'model', m);
end $$;

-- the targets for the month (and the pace by today) next to what really happened this month
create or replace function public.smm_kpi_model(p_ws uuid, p_month date default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare m jsonb; f timestamptz; t timestamptz; days numeric; gone numeric; tgt jsonb; act jsonb := '{}'::jsonb; own boolean; offer_n int; n bigint; qn int;
  v_tp numeric; v_offers numeric; v_qual numeric; v_convs numeric; v_leads numeric; v_views numeric;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select public._smm_kpi_defaults() || coalesce(settings->'kpi_model', '{}'::jsonb), kind = 'owner', coalesce((settings->>'offer_step')::int, public._smm_final(p_ws) - 1)
    into m, own, offer_n from public.smm_workspaces where id = p_ws;
  f := date_trunc('month', coalesce(p_month::timestamptz, now())); t := f + interval '1 month';
  days := extract(epoch from (t - f)) / 86400; gone := greatest(0, least(days, extract(epoch from (least(now(), t) - f)) / 86400));
  v_tp := (m->>'target_pro')::numeric;
  v_offers := ceil(v_tp / ((m->>'close_rate')::numeric / 100));
  v_qual := ceil(v_offers / ((m->>'offer_rate')::numeric / 100));
  v_convs := ceil(v_qual / ((m->>'qual_rate')::numeric / 100));
  v_leads := ceil(v_convs / ((m->>'reply_rate')::numeric / 100));
  v_views := ceil(v_leads / ((m->>'lead_per_1000_views')::numeric / 1000));
  tgt := jsonb_build_object('views', v_views, 'leads', v_leads, 'conversations', v_convs, 'qualified', v_qual, 'offers', v_offers, 'pro', v_tp);
  qn := public._smm_qual(p_ws);
  select coalesce(sum(views), 0) into n from public.smm_posts where workspace_id = p_ws and posted_at >= f and posted_at < t; act := act || jsonb_build_object('views', n);
  select count(*) into n from public.smm_leads where workspace_id = p_ws and created_at >= f and created_at < t and source not in ('dm_sync', 'dm_import', 'import'); act := act || jsonb_build_object('leads', n);
  select count(*) into n from public.smm_leads where workspace_id = p_ws and first_reply_at >= f and first_reply_at < t; act := act || jsonb_build_object('conversations', n);
  select count(distinct lead_id) into n from public.smm_stage_hist where workspace_id = p_ws and to_stage >= qn and at >= f and at < t; act := act || jsonb_build_object('qualified', n);
  select count(distinct lead_id) into n from public.smm_stage_hist where workspace_id = p_ws and to_stage >= offer_n and at >= f and at < t; act := act || jsonb_build_object('offers', n);
  select count(*) into n from public.smm_leads where workspace_id = p_ws and opener_at >= f and opener_at < t; act := act || jsonb_build_object('openers', n);
  select count(*) into n from public.smm_leads where workspace_id = p_ws and won_at >= f and won_at < t; act := act || jsonb_build_object('won_dm', n);
  if own then
    -- Pro / VIP customers this month: app checkouts paid (not a trial start), trials that converted, DM Payment Links for Pro / VIP
    n := 0;
    begin execute 'select count(*) from arena.lc34_pro_sales s where s.status = ''paid'' and to_timestamp(s.paid_at / 1000.0) >= $1 and to_timestamp(s.paid_at / 1000.0) < $2 and coalesce(s.amount_cents, 0) > 0
        and not exists (select 1 from public.lc73_trials tr where tr.session_id = s.session_id)' into n using f, t;
    exception when others then n := 0; end;
    act := act || jsonb_build_object('pro_app', n);
    begin execute 'select count(*) from public.lc73_trials where converted_at >= $1 and converted_at < $2' into n using f, t; exception when others then n := 0; end;
    act := act || jsonb_build_object('pro_trial', n);
    begin execute 'select count(*) from public.lc45_payment_events where status = ''done'' and tier in (''pro'', ''vip'') and created_at >= $1 and created_at < $2' into n using f, t; exception when others then n := 0; end;
    act := act || jsonb_build_object('pro_links', n);
    act := act || jsonb_build_object('pro', (act->>'pro_app')::int + (act->>'pro_trial')::int + (act->>'pro_links')::int);
    begin execute 'select count(*) from public.lc73_trials where started_at >= $1 and started_at < $2' into n using f, t; exception when others then n := 0; end;
    act := act || jsonb_build_object('trials', n);
    begin execute 'select coalesce(sum(clicks), 0) from public.lc113_dm_clicks where tier in (''pro'', ''vip'') and day >= $1::date and day < $2::date' into n using f, t; exception when others then n := 0; end;
    act := act || jsonb_build_object('checkout_clicks', n);
  else
    act := act || jsonb_build_object('pro', act->'won_dm');
  end if;
  return jsonb_build_object('ok', true, 'month', to_char(f, 'YYYY-MM'), 'from', f, 'to', t, 'days', days, 'days_gone', round(gone, 2), 'model', m, 'target', tgt, 'actual', act, 'owner', own);
end $$;

-- ---------------- grants ----------------
do $g$
declare f text;
begin
  foreach f in array array['public._smm_reply_class(text)', 'public._smm_kw_hit(text, text[])', 'public._smm_opener_pick(uuid, text, text, uuid)', 'public._smm_trigger_lead(uuid, text, text, text, text, text, text, text)',
      'public._smm_tg_lead_tag()', 'public._smm_tg_msg()', 'public._smm_app_ok(uuid)', 'public._smm_app_of(text)', 'public._smm_kpi_defaults()', 'public._smm_stage_ab(uuid, uuid)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.smm_openers_list(uuid)', 'public.smm_opener_save(uuid, jsonb)', 'public.smm_opener_delete(uuid, uuid)', 'public.smm_trigger_add(uuid, text, text, text, text, text)',
      'public.smm_inbox(uuid, jsonb, int)', 'public.smm_profile(uuid, uuid, text)', 'public.smm_lead_link(uuid, uuid, text)', 'public.smm_member_lead(uuid, text, text, text)',
      'public.smm_content_list(uuid)', 'public.smm_content_save(uuid, jsonb)', 'public.smm_content_delete(uuid, uuid)', 'public.smm_content_mark(uuid, uuid, text, text)',
      'public.smm_kpi_model_save(uuid, jsonb)', 'public.smm_kpi_model(uuid, date)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;
