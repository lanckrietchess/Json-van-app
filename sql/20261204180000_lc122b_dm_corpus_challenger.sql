-- LC122b (build 9.89.0): on top of the Social Media Manager (sql/20261204100000_lc122_social_media_manager.sql, unchanged):
--  1. Full DM history: _smm_ingest_thread stores a whole conversation with its REAL timestamps (Instagram API sync, Instagram /
--     TikTok "Download your data" exports, CSV, paste), dedups by message id, by a content hash and by "same text, same side,
--     within 2 minutes" (so an API sync over an import never doubles a message), creates the lead at its first message (so the
--     KPIs of today are not inflated by old threads), and _smm_rebuild replays the thread: opener, first reply, last in / out,
--     replies, the step reached by the step words (with stage_hist rows at the real moment), intents, and a thread silent for
--     longer than `import_cold_days` (default 14) is closed as stalled at its last message, so the step timer never pins
--     hundreds of old threads. smm_sync keeps one row per sync / import run.
--  2. smm_snapshots: one row per Full DM Corpus Analysis (aggregated metrics, rule insights, optional AI text), written by the
--     `social` function (/smm/corpus), read by the app to compare runs over time.
--  3. Champion vs Challenger: smm_abtests gets kind ('manual' | 'challenger'), hypothesis, min_n, snapshot_id, proposed_by,
--     approved_by / approved_at and the statuses 'proposed' and 'rejected'. A proposed challenger is never live: it needs
--     smm_challenger_launch (an editor's click), which locks A to the CURRENT champion text. smm_abtest_winner now refuses a
--     winner before both versions reached the minimum sample (`ab_min_n`, default 30, or the test's own min_n); smm_abtest_stop
--     ends a test and keeps the champion. Step-script tests now work end to end: when a lead at that step answers, the step's
--     A or B is drafted for it (_smm_stage_ab), and stage / follow-up tests count SENT drafts.
-- Every new table: RLS on, no grants; every app RPC checks the caller's role in the workspace (_smm_can).

-- ---------- columns and constraints ----------
alter table public.smm_messages add column if not exists origin text not null default 'live';
alter table public.smm_leads drop constraint if exists smm_leads_source_check;
alter table public.smm_leads add constraint smm_leads_source_check check (source in ('inbound_dm', 'comment_keyword', 'follow_draft', 'like_draft', 'manual', 'import', 'capture', 'dm_sync', 'dm_import'));
alter table public.smm_log drop constraint if exists smm_log_kind_check;
alter table public.smm_log add constraint smm_log_kind_check check (kind in ('trigger', 'stage', 'pin', 'draft', 'sent', 'would_send', 'skipped_dup', 'skipped_cap', 'skipped_window', 'skipped_guard', 'tag', 'sync', 'ai', 'error', 'setting', 'analysis', 'ab'));
alter table public.smm_abtests drop constraint if exists smm_abtests_status_check;
alter table public.smm_abtests add constraint smm_abtests_status_check check (status in ('proposed', 'running', 'paused', 'done', 'rejected'));
alter table public.smm_abtests add column if not exists kind text not null default 'manual';
alter table public.smm_abtests drop constraint if exists smm_abtests_kind_check;
alter table public.smm_abtests add constraint smm_abtests_kind_check check (kind in ('manual', 'challenger'));
alter table public.smm_abtests add column if not exists hypothesis jsonb not null default '{}'::jsonb;
alter table public.smm_abtests add column if not exists min_n int check (min_n is null or min_n between 5 and 5000);
alter table public.smm_abtests add column if not exists snapshot_id uuid;
alter table public.smm_abtests add column if not exists proposed_by text not null default 'human';
alter table public.smm_abtests add column if not exists approved_by uuid;
alter table public.smm_abtests add column if not exists approved_at timestamptz;

create table if not exists public.smm_sync (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  platform     text not null default 'instagram',
  kind         text not null check (kind in ('api', 'import')),
  label        text not null default '',
  status       text not null default 'running' check (status in ('running', 'done', 'error')),
  cursor       text,
  threads      int not null default 0,
  messages     int not null default 0,
  added        int not null default 0,
  duplicates   int not null default 0,
  new_leads    int not null default 0,
  last_error   text,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index if not exists smm_sync_ws on public.smm_sync (workspace_id, started_at desc);
create table if not exists public.smm_snapshots (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.smm_workspaces (id) on delete cascade,
  created_at   timestamptz not null default now(),
  created_by   uuid,
  days         int not null default 365,
  metrics      jsonb not null default '{}'::jsonb,
  insights     jsonb not null default '[]'::jsonb,
  ai_text      text,
  ai_model     text,
  challenger_id uuid
);
create index if not exists smm_snapshots_ws on public.smm_snapshots (workspace_id, created_at desc);
alter table public.smm_sync enable row level security;
alter table public.smm_snapshots enable row level security;
revoke all on public.smm_sync, public.smm_snapshots from anon, authenticated;

-- ---------- helpers (service only) ----------
create or replace function public._smm_champion(p_ws uuid, p_target text, p_stage int) returns text language sql stable security definer set search_path = public as $$
  select case p_target
    when 'opener' then (select config->>'template' from public.smm_automations where workspace_id = p_ws and kind = 'dm_opener')
    when 'stage' then (select script from public.smm_stages where workspace_id = p_ws and n = p_stage)
    when 'followup' then (select followup from public.smm_stages where workspace_id = p_ws and n = p_stage) end
$$;

create or replace function public._smm_rebuild(p_lead uuid) returns void language plpgsql security definer set search_path = public as $$
declare l record; s jsonb; rules jsonb; m record; st int := 0; nxt int; k text; w text; t text;
  f_out timestamptz; f_in_after timestamptz; l_in timestamptz; l_out timestamptz; n_in int := 0; last_dir text; last_at timestamptz;
  cold int; moved_at timestamptz; txt_in text := ''; v_tags text[]; timer int;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found then return; end if;
  select settings into s from public.smm_workspaces where id = l.workspace_id;
  rules := coalesce(s->'stage_rules', '{"2":["rating","elo"],"3":["goal","holding you back","want to reach"],"4":["roadmap","#roadmap"],"5":["/buy/","founding","checkout","the plan"]}'::jsonb);
  for m in select id, dir, body, at, origin from public.smm_messages where lead_id = p_lead order by at, id loop
    if m.origin <> 'live' then update public.smm_messages set stage = st where id = m.id and stage is distinct from st; end if;
    last_dir := m.dir; last_at := m.at;
    if m.dir = 'in' then
      n_in := n_in + 1; l_in := m.at; txt_in := left(txt_in || ' ' || m.body, 20000);
      if f_out is not null and f_in_after is null then f_in_after := m.at; end if;
    else
      l_out := m.at;
      if f_out is null then f_out := m.at; end if;
      if st = 0 then
        st := 1; moved_at := m.at;
        if l.max_stage < 1 then insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, at) values (l.workspace_id, p_lead, 0, 1, m.at); end if;
      end if;
      t := lower(coalesce(m.body, '')); nxt := null;
      for k in select jsonb_object_keys(rules) loop
        for w in select jsonb_array_elements_text(rules->k) loop
          if length(w) > 0 and position(lower(w) in t) > 0 and k::int > coalesce(nxt, 0) then nxt := k::int; end if;
        end loop;
      end loop;
      if nxt is not null and nxt > st and nxt < 6 then
        if nxt > l.max_stage then insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, at) values (l.workspace_id, p_lead, st, nxt, m.at); end if;
        st := nxt; moved_at := m.at;
      end if;
    end if;
  end loop;
  v_tags := public._smm_intents(l.workspace_id, txt_in);
  update public.smm_leads set
    opener_at = case when f_out is null then opener_at else least(coalesce(opener_at, f_out), f_out) end,
    first_reply_at = case when f_in_after is null then first_reply_at else least(coalesce(first_reply_at, f_in_after), f_in_after) end,
    last_in_at = greatest(last_in_at, l_in), last_out_at = greatest(last_out_at, l_out),
    replies = greatest(replies, n_in),
    stage = case when outcome is null and st > stage then st else stage end,
    stage_at = case when outcome is null and st > stage then moved_at else stage_at end,
    max_stage = greatest(max_stage, st),
    intents = (select array(select distinct unnest(intents || v_tags))),
    updated_at = now()
  where id = p_lead;
  -- an old silent thread is closed as stalled at its last message (the step timer then leaves it alone)
  cold := coalesce((s->>'import_cold_days')::int, 14);
  select * into l from public.smm_leads where id = p_lead;
  if l.outcome is null and l.stage between 1 and 5 and last_at is not null and last_at < now() - make_interval(days => cold) then
    select timer_minutes into timer from public.smm_stages where workspace_id = l.workspace_id and n = l.stage;
    update public.smm_leads set outcome = 'stalled', stage = 6, stage_at = last_at + make_interval(mins => greatest(coalesce(timer, 1440), 60)), timer_for = last_out_at,
      tags = (select array(select distinct unnest(tags || array[case when last_dir = 'in' then 'unanswered' else 'no_reply' end]))) where id = p_lead;
    insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, outcome, at) values (l.workspace_id, p_lead, l.stage, 6, 'stalled', last_at + make_interval(mins => greatest(coalesce(timer, 1440), 60)));
  elsif l.outcome is null then
    update public.smm_leads set timer_for = case when last_dir = 'in' then null else timer_for end where id = p_lead;
  end if;
end $$;

create or replace function public._smm_ingest_thread(p_ws uuid, p_platform text, p_ext text, p_handle text, p_name text, p_source text, p_msgs jsonb, p_origin text, p_outcome text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare lid uuid; h text := lower(regexp_replace(coalesce(p_handle, ''), '^@', '')); m jsonb; added int := 0; dup int := 0; isnew boolean := false;
  t0 timestamptz; t1 timestamptz; v_at timestamptz; v_dir text; v_body text; v_ext text; plat text := coalesce(nullif(p_platform, ''), 'instagram'); oc text;
begin
  if coalesce(p_ext, '') = '' and h = '' then return jsonb_build_object('ok', false, 'error', 'handle'); end if;
  if jsonb_typeof(coalesce(p_msgs, '[]'::jsonb)) <> 'array' then return jsonb_build_object('ok', false, 'error', 'messages'); end if;
  select min((x->>'at')::timestamptz), max((x->>'at')::timestamptz) into t0, t1 from jsonb_array_elements(p_msgs) x where (x->>'at') is not null;
  select id into lid from public.smm_leads where workspace_id = p_ws and platform = plat
    and ((coalesce(p_ext, '') <> '' and ext_user_id = p_ext) or (h <> '' and lower(handle) = h)) order by (ext_user_id = coalesce(p_ext, '')) desc limit 1;
  if lid is null then
    insert into public.smm_leads (workspace_id, platform, ext_user_id, handle, display_name, source, created_at, updated_at)
      values (p_ws, plat, coalesce(p_ext, ''), h, left(coalesce(p_name, ''), 80), p_source, coalesce(t0, now()), now()) returning id into lid;
    isnew := true;
  else
    update public.smm_leads set ext_user_id = case when ext_user_id = '' then coalesce(p_ext, '') else ext_user_id end,
      handle = case when handle = '' then h else handle end, display_name = case when display_name = '' then left(coalesce(p_name, ''), 80) else display_name end,
      created_at = least(created_at, coalesce(t0, created_at)) where id = lid;
  end if;
  for m in select value from jsonb_array_elements(p_msgs) order by (value->>'at') loop
    begin v_at := (m->>'at')::timestamptz; exception when others then v_at := null; end;
    v_dir := m->>'dir'; v_body := left(coalesce(m->>'body', ''), 4000);
    if v_dir not in ('in', 'out') or v_at is null or v_at > now() + interval '1 day' then dup := dup + 1; continue; end if;
    v_ext := coalesce(nullif(left(m->>'id', 200), ''), 'h:' || md5(lid::text || v_dir || to_char(v_at at time zone 'UTC', 'YYYYMMDDHH24MI') || v_body));
    if exists (select 1 from public.smm_messages x where x.lead_id = lid and x.dir = v_dir and x.body = v_body and x.at between v_at - interval '2 minutes' and v_at + interval '2 minutes') then
      dup := dup + 1; continue;
    end if;
    insert into public.smm_messages (workspace_id, lead_id, dir, body, ext_id, automated, at, origin) values (p_ws, lid, v_dir, v_body, v_ext, false, v_at, coalesce(p_origin, 'import'))
      on conflict do nothing;
    if found then added := added + 1; else dup := dup + 1; end if;
  end loop;
  if added > 0 then perform public._smm_rebuild(lid); end if;
  oc := lower(coalesce(p_outcome, ''));
  if oc in ('won', 'lost', 'stalled') then
    if exists (select 1 from public.smm_leads where id = lid and coalesce(outcome, '') <> oc) then
      insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, outcome, at)
        select workspace_id, id, stage, 6, oc, coalesce(t1, now()) from public.smm_leads where id = lid;
      update public.smm_leads set outcome = oc, stage = 6, stage_at = coalesce(t1, now()), won_at = case when oc = 'won' then coalesce(won_at, t1, now()) else won_at end, pinned = false where id = lid;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'lead', lid, 'new', isnew, 'added', added, 'duplicates', dup);
end $$;

-- a step-script test: when a lead at that step answers, its version of the step's script is drafted (once per lead and step)
create or replace function public._smm_stage_ab(p_ws uuid, p_lead uuid) returns void language plpgsql security definer set search_path = public as $$
declare l record; v jsonb;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found or l.outcome is not null or l.stage not between 1 and 5 then return; end if;
  if l.stage_variants ? (l.stage::text) then return; end if;
  v := public._smm_variant(p_ws, 'stage', l.stage, p_lead);
  if v is null then return; end if;
  update public.smm_leads set stage_variants = stage_variants || jsonb_build_object(l.stage::text, v->>'variant') where id = p_lead;
  perform public._smm_draft(p_ws, p_lead, 'reply', v->>'text', 'Step ' || l.stage || ' script (A/B: ' || (v->>'variant') || ')', (v->>'test')::uuid, v->>'variant');
end $$;

do $$ declare f text; begin
  foreach f in array array['_smm_champion(uuid, text, int)', '_smm_rebuild(uuid)', '_smm_ingest_thread(uuid, text, text, text, text, text, jsonb, text, text)', '_smm_stage_ab(uuid, uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;

-- _smm_msg as in 9.88.0, plus the step-script test after an inbound message
create or replace function public._smm_msg(p_ws uuid, p_lead uuid, p_dir text, p_body text, p_ext text, p_automated boolean, p_variant text) returns boolean language plpgsql security definer set search_path = public as $$
declare l record; st jsonb; nxt int; k text; w text; t text := lower(coalesce(p_body, '')); v_tags text[]; cur int;
begin
  insert into public.smm_messages (workspace_id, lead_id, dir, body, ext_id, automated, variant, stage)
    select p_ws, p_lead, p_dir, left(coalesce(p_body, ''), 4000), nullif(p_ext, ''), coalesce(p_automated, false), p_variant, (select stage from public.smm_leads where id = p_lead)
    on conflict do nothing;
  if not found then return false; end if;
  select * into l from public.smm_leads where id = p_lead;
  if p_dir = 'in' then
    v_tags := public._smm_intents(p_ws, p_body);
    update public.smm_leads set last_in_at = now(), replies = replies + 1,
      first_reply_at = case when opener_at is not null and first_reply_at is null then now() else first_reply_at end,
      intents = (select array(select distinct unnest(intents || v_tags))),
      pinned = case when pinned_reason like 'No reply%' then false else pinned end,
      pinned_reason = case when pinned_reason like 'No reply%' then '' else pinned_reason end,
      tags = array_remove(tags, 'no_reply'), updated_at = now(),
      outcome = case when outcome = 'stalled' then null else outcome end
    where id = p_lead;
    if array_length(v_tags, 1) > 0 then perform public._smm_log(p_ws, 'tag', p_lead, 'Intent: ' || array_to_string(v_tags, ', '), '{}'::jsonb); end if;
    if l.outcome = 'stalled' then perform public._smm_set_stage(p_lead, greatest(1, (select coalesce(max(from_stage), 1) from public.smm_stage_hist where lead_id = p_lead and to_stage = 6)), null, 'they replied again'); end if;
    perform public._smm_stage_ab(p_ws, p_lead);
  else
    update public.smm_leads set last_out_at = now(), opener_at = coalesce(opener_at, now()), updated_at = now() where id = p_lead;
    if l.stage = 0 then perform public._smm_set_stage(p_lead, 1, null, 'opener sent'); end if;
    select settings->'stage_rules' into st from public.smm_workspaces where id = p_ws;
    if st is null then st := '{"2":["rating","elo"],"3":["goal","holding you back","want to reach"],"4":["roadmap","#roadmap"],"5":["/buy/","founding","checkout","the plan"]}'::jsonb; end if;
    nxt := null;
    for k in select jsonb_object_keys(st) loop
      for w in select jsonb_array_elements_text(st->k) loop
        if length(w) > 0 and position(lower(w) in t) > 0 and k::int > coalesce(nxt, 0) then nxt := k::int; end if;
      end loop;
    end loop;
    select stage into cur from public.smm_leads where id = p_lead;
    if nxt is not null and nxt > cur and nxt < 6 then perform public._smm_set_stage(p_lead, nxt, null, 'step words in a sent message'); end if;
  end if;
  return true;
end $$;
revoke all on function public._smm_msg(uuid, uuid, text, text, text, boolean, text) from public, anon, authenticated;

-- A/B numbers: openers count leads; step-script and follow-up tests count SENT drafts of the test
create or replace function public._smm_ab_numbers(p_test uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t record; res jsonb := '{}'::jsonb; v text;
begin
  select * into t from public.smm_abtests where id = p_test; if not found then return null; end if;
  foreach v in array array['A', 'B'] loop
    if t.target = 'opener' then
      res := res || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where first_reply_at is not null),
        'progressed', count(*) filter (where max_stage >= 3), 'stalled', count(*) filter (where outcome = 'stalled'), 'won', count(*) filter (where outcome = 'won'))
        from public.smm_leads where abtest_id = p_test and variant = v));
    else
      res := res || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where l.last_in_at > d.done_at),
        'progressed', count(*) filter (where l.max_stage > coalesce(t.stage, d.stage, 0)), 'stalled', count(*) filter (where l.outcome = 'stalled'), 'won', count(*) filter (where l.outcome = 'won'))
        from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.abtest_id = p_test and d.variant = v and d.status = 'sent'));
    end if;
  end loop;
  return res;
end $$;
revoke all on function public._smm_ab_numbers(uuid) from public, anon, authenticated;

-- ---------- app RPCs ----------
create or replace function public.smm_import_dms(p_ws uuid, p_threads jsonb, p_job uuid default null, p_meta jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare th jsonb; r jsonb; job uuid := p_job; a int := 0; d int := 0; nl int := 0; nt int := 0; nm int := 0;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if jsonb_typeof(coalesce(p_threads, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_threads, '[]'::jsonb)) > 200 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  if (select coalesce(sum(jsonb_array_length(coalesce(x->'messages', '[]'::jsonb))), 0) from jsonb_array_elements(coalesce(p_threads, '[]'::jsonb)) x) > 6000 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  if job is null then
    insert into public.smm_sync (workspace_id, platform, kind, label) values (p_ws, coalesce(nullif(p_meta->>'platform', ''), 'instagram'), 'import', left(coalesce(p_meta->>'label', 'DM export'), 120)) returning id into job;
  elsif not exists (select 1 from public.smm_sync where id = job and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  for th in select * from jsonb_array_elements(coalesce(p_threads, '[]'::jsonb)) loop
    nt := nt + 1; nm := nm + jsonb_array_length(coalesce(th->'messages', '[]'::jsonb));
    r := public._smm_ingest_thread(p_ws, coalesce(nullif(th->>'platform', ''), coalesce(nullif(p_meta->>'platform', ''), 'instagram')), th->>'ext_id', th->>'handle', th->>'name', 'dm_import', coalesce(th->'messages', '[]'::jsonb), 'import', th->>'outcome');
    if coalesce((r->>'ok')::boolean, false) then a := a + (r->>'added')::int; d := d + (r->>'duplicates')::int; if (r->>'new')::boolean then nl := nl + 1; end if; end if;
  end loop;
  update public.smm_sync set threads = threads + nt, messages = messages + nm, added = added + a, duplicates = duplicates + d, new_leads = new_leads + nl,
    status = case when coalesce((p_meta->>'done')::boolean, false) then 'done' else status end, finished_at = case when coalesce((p_meta->>'done')::boolean, false) then now() else finished_at end
  where id = job;
  if coalesce((p_meta->>'done')::boolean, false) then
    perform public._smm_log(p_ws, 'sync', null, 'DM import done: ' || (select added from public.smm_sync where id = job) || ' messages added, ' || (select duplicates from public.smm_sync where id = job) || ' already known, ' || (select new_leads from public.smm_sync where id = job) || ' new leads', jsonb_build_object('job', job));
  end if;
  return jsonb_build_object('ok', true, 'job', job, 'threads', nt, 'added', a, 'duplicates', d, 'new_leads', nl);
end $$;

create or replace function public.smm_sync_list(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'jobs', coalesce((select jsonb_agg(to_jsonb(j) - 'workspace_id' - 'cursor' order by j.started_at desc) from (select * from public.smm_sync where workspace_id = p_ws order by started_at desc limit 20) j), '[]'::jsonb),
    'stored', jsonb_build_object('threads', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and exists (select 1 from public.smm_messages m where m.lead_id = l.id)),
      'messages', (select count(*) from public.smm_messages where workspace_id = p_ws), 'first', (select min(at) from public.smm_messages where workspace_id = p_ws), 'last', (select max(at) from public.smm_messages where workspace_id = p_ws)));
end $$;

create or replace function public.smm_snapshot_list(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'snapshots', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'created_at', created_at, 'days', days, 'totals', metrics->'totals', 'funnel', metrics->'funnel',
      'insights', jsonb_array_length(insights), 'ai', ai_text is not null, 'ai_model', ai_model, 'challenger_id', challenger_id) order by created_at desc)
    from (select * from public.smm_snapshots where workspace_id = p_ws order by created_at desc limit 60) s), '[]'::jsonb));
end $$;

create or replace function public.smm_snapshot_get(p_ws uuid, p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s record;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into s from public.smm_snapshots where id = p_id and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'snapshot', to_jsonb(s) - 'workspace_id');
end $$;

create or replace function public.smm_challenger_launch(p_ws uuid, p_test uuid, p_b_text text default null, p_hypothesis jsonb default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; champ text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into t from public.smm_abtests where id = p_test and workspace_id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if t.status <> 'proposed' then return jsonb_build_object('ok', false, 'error', 'not_proposed'); end if;
  champ := public._smm_champion(p_ws, t.target, t.stage);
  if coalesce(trim(champ), '') = '' then return jsonb_build_object('ok', false, 'error', 'no_champion'); end if;
  if coalesce(trim(coalesce(p_b_text, t.b_text)), '') = '' or trim(coalesce(p_b_text, t.b_text)) = trim(champ) then return jsonb_build_object('ok', false, 'error', 'same_text'); end if;
  update public.smm_abtests set status = 'paused' where workspace_id = p_ws and status = 'running' and target = t.target and stage is not distinct from t.stage and id <> p_test;
  update public.smm_abtests set status = 'running', a_text = champ, b_text = left(coalesce(nullif(trim(p_b_text), ''), b_text), 2000),
    hypothesis = case when p_hypothesis is null then hypothesis else hypothesis || p_hypothesis end, approved_by = auth.uid(), approved_at = now(), created_at = now() where id = p_test;
  perform public._smm_log(p_ws, 'ab', null, 'Challenger launched: ' || t.name, jsonb_build_object('test', p_test));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_challenger_reject(p_ws uuid, p_test uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_abtests set status = 'rejected', ended_at = now() where id = p_test and workspace_id = p_ws and status = 'proposed';
  if not found then return jsonb_build_object('ok', false, 'error', 'not_proposed'); end if;
  perform public._smm_log(p_ws, 'ab', null, 'Challenger rejected', jsonb_build_object('test', p_test));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_abtest_stop(p_ws uuid, p_test uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_abtests set status = 'done', winner = null, ended_at = now() where id = p_test and workspace_id = p_ws and status in ('running', 'paused');
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform public._smm_log(p_ws, 'ab', null, 'A/B test stopped, the champion stays', jsonb_build_object('test', p_test));
  return jsonb_build_object('ok', true);
end $$;

-- winner: only after the minimum sample per version
create or replace function public.smm_abtest_winner(p_ws uuid, p_test uuid, p_winner text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; txt text; nums jsonb; need int; na int; nb int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_winner not in ('A', 'B') then return jsonb_build_object('ok', false, 'error', 'winner'); end if;
  select * into t from public.smm_abtests where id = p_test and workspace_id = p_ws; if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if t.status not in ('running', 'paused') then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  need := coalesce(t.min_n, (select (settings->>'ab_min_n')::int from public.smm_workspaces where id = p_ws), 30);
  nums := public._smm_ab_numbers(p_test); na := coalesce((nums->'A'->>'sent')::int, 0); nb := coalesce((nums->'B'->>'sent')::int, 0);
  if na < need or nb < need then return jsonb_build_object('ok', false, 'error', 'sample', 'need', need, 'a', na, 'b', nb); end if;
  txt := case when p_winner = 'A' then t.a_text else t.b_text end;
  update public.smm_abtests set status = 'done', winner = p_winner, ended_at = now() where id = p_test;
  if t.target = 'opener' then
    update public.smm_automations set config = jsonb_set(config, '{template}', to_jsonb(txt)) where workspace_id = p_ws and kind in ('dm_opener', 'follow_draft');
  elsif t.target = 'stage' then update public.smm_stages set script = txt where workspace_id = p_ws and n = t.stage;
  else update public.smm_stages set followup = txt where workspace_id = p_ws and n = t.stage; end if;
  perform public._smm_log(p_ws, 'ab', null, case when t.kind = 'challenger' and p_winner = 'B' then 'Challenger won and is the new champion: ' when t.kind = 'challenger' then 'Champion held: ' else 'A/B winner ' || p_winner || ' promoted: ' end || t.name, jsonb_build_object('test', p_test, 'winner', p_winner));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.smm_abtests_report(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select settings into s from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true,
    'settings', jsonb_build_object('ab_min_n', coalesce((s->>'ab_min_n')::int, 30), 'ab_min_lift', coalesce((s->>'ab_min_lift')::numeric, 5), 'ab_loop', coalesce((s->>'ab_loop')::boolean, true)),
    'tests', coalesce((select jsonb_agg((to_jsonb(t) - 'workspace_id') || jsonb_build_object('numbers', public._smm_ab_numbers(t.id), 'min_n_eff', coalesce(t.min_n, (s->>'ab_min_n')::int, 30),
        'champion_now', public._smm_champion(p_ws, t.target, t.stage)) order by t.created_at desc)
    from public.smm_abtests t where t.workspace_id = p_ws), '[]'::jsonb));
end $$;

create or replace function public.smm_settings_save(p_ws uuid, p_name text, p_settings jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare clean jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  foreach k in array array['roadmap_link', 'offer_link', 'timezone', 'stage_rules', 'roadmap_words', 'daily_cap_total', 'burst_per_minute', 'objections', 'ab_min_n', 'ab_min_lift', 'ab_loop', 'import_cold_days', 'own_names'] loop
    if p_settings ? k then clean := clean || jsonb_build_object(k, p_settings -> k); end if;
  end loop;
  if clean ? 'ab_min_n' then clean := clean || jsonb_build_object('ab_min_n', greatest(5, least(5000, coalesce((clean->>'ab_min_n')::int, 30)))); end if;
  if clean ? 'import_cold_days' then clean := clean || jsonb_build_object('import_cold_days', greatest(1, least(365, coalesce((clean->>'import_cold_days')::int, 14)))); end if;
  update public.smm_workspaces set name = coalesce(nullif(trim(left(p_name, 80)), ''), name), settings = settings || clean where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'Workspace settings saved', clean - 'stage_rules' - 'objections');
  return jsonb_build_object('ok', true);
end $$;

-- the A/B settings alone, for editors (the workspace settings above stay owner-only)
create or replace function public.smm_ab_settings_save(p_ws uuid, p_min_n int, p_min_lift numeric, p_loop boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_workspaces set settings = settings || jsonb_build_object('ab_min_n', greatest(5, least(5000, coalesce(p_min_n, 30))), 'ab_min_lift', greatest(0, least(50, coalesce(p_min_lift, 5))), 'ab_loop', coalesce(p_loop, true)) where id = p_ws;
  return jsonb_build_object('ok', true);
end $$;

-- smm_abtest_save: a new manual test needs both texts; an existing test only takes Pause / Resume, its name and its sample size
-- (9.88.0 asked both texts for a Pause too, so Pause always failed). Texts never change once a test runs, a proposed
-- challenger only goes live through smm_challenger_launch, and a challenger's A is always the champion.
create or replace function public.smm_abtest_save(p_ws uuid, p_test jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid := nullif(p_test->>'id', '')::uuid; t record; st text := nullif(p_test->>'status', ''); mn int := nullif(p_test->>'min_n', '')::int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if mn is not null and (mn < 5 or mn > 5000) then return jsonb_build_object('ok', false, 'error', 'min_n'); end if;
  if tid is null then
    if coalesce(trim(p_test->>'a_text'), '') = '' or coalesce(trim(p_test->>'b_text'), '') = '' then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
    if coalesce(p_test->>'target', '') not in ('opener', 'stage', 'followup') then return jsonb_build_object('ok', false, 'error', 'target'); end if;
    update public.smm_abtests set status = 'paused' where workspace_id = p_ws and status = 'running' and target = p_test->>'target' and stage is not distinct from nullif(p_test->>'stage', '')::int;
    insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, split, kind, min_n, hypothesis, approved_by, approved_at)
      values (p_ws, left(coalesce(p_test->>'name', ''), 80), p_test->>'target', nullif(p_test->>'stage', '')::int, left(p_test->>'a_text', 2000), left(p_test->>'b_text', 2000),
        greatest(0.1, least(0.9, coalesce(nullif(p_test->>'split', '')::numeric, 0.5))), 'manual', mn, coalesce(p_test->'hypothesis', '{}'::jsonb), auth.uid(), now()) returning id into tid;
  else
    select * into t from public.smm_abtests where id = tid and workspace_id = p_ws for update;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
    if st is not null and (st not in ('running', 'paused') or t.status not in ('running', 'paused')) then return jsonb_build_object('ok', false, 'error', 'status'); end if;
    if st = 'running' and t.status = 'paused' then
      update public.smm_abtests set status = 'paused' where workspace_id = p_ws and status = 'running' and target = t.target and stage is not distinct from t.stage and id <> tid;
    end if;
    update public.smm_abtests set name = left(coalesce(p_test->>'name', name), 80), status = coalesce(st, status), min_n = coalesce(mn, min_n),
      b_text = case when status = 'proposed' and coalesce(trim(p_test->>'b_text'), '') <> '' then left(p_test->>'b_text', 2000) else b_text end,
      hypothesis = case when status = 'proposed' and jsonb_typeof(p_test->'hypothesis') = 'object' then hypothesis || (p_test->'hypothesis') else hypothesis end
    where id = tid;
  end if;
  perform public._smm_log(p_ws, 'ab', null, 'A/B test saved: ' || coalesce(nullif(p_test->>'name', ''), (select name from public.smm_abtests where id = tid)), jsonb_build_object('test', tid, 'status', st));
  return jsonb_build_object('ok', true, 'id', tid);
end $$;

do $$ declare f text; begin
  foreach f in array array['smm_abtest_save(uuid, jsonb)', 'smm_import_dms(uuid, jsonb, uuid, jsonb)', 'smm_sync_list(uuid)', 'smm_snapshot_list(uuid)', 'smm_snapshot_get(uuid, uuid)', 'smm_challenger_launch(uuid, uuid, text, jsonb)',
    'smm_challenger_reject(uuid, uuid)', 'smm_abtest_stop(uuid, uuid)', 'smm_abtest_winner(uuid, uuid, text)', 'smm_abtests_report(uuid)', 'smm_settings_save(uuid, text, jsonb)', 'smm_ab_settings_save(uuid, int, numeric, boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
