-- 9.91.0 (LC122d): the Playbook (own steps; per step what we do, the champion and the challenger, both editable),
-- the Inbox (every person, the chat with who sent what, the draft to edit and send) and TikTok for a workspace.
-- Built on 20261204100000_lc122 / 20261204180000_lc122b / 20261206100000_lc122c; nothing there is dropped.
-- (1) Own steps: 1 .. 12 steps; step 1 is the opener, the LAST step is always the closing step (won / stalled), the ones in
--     between are the workspace's own working steps (smm_stage_add / smm_stage_remove renumber leads, history, messages,
--     drafts, tests, step words and A/B step versions). Every function that assumed "6 = closing, 1 .. 5 = working" now asks
--     public._smm_final(ws); "qualified" = settings.qualified_step (default 3, public._smm_qual).
-- (2) Champion / challenger per step: smm_champion_save edits the champion (the opener template, a step's message or its
--     follow-up); a running test on that message restarts with the new texts (the old numbers stay in the history).
--     smm_challenger_new writes a challenger by hand (proposed, live only after Approve & Launch); smm_challenger_edit edits
--     it (a running one restarts).
-- (3) Inbox: smm_inbox (people, newest first, unread / needs a reply / has a draft / pinned), smm_lead_seen, smm_reply_draft
--     (a typed reply is a pending draft first); smm_messages.sent_by (auto / app / instagram / manual / log) and sent_uid say
--     who sent a message; smm_lead_get returns them.
-- (4) settings.human_agent (default off): the HUMAN_AGENT tag (Instagram's 24 h - 7 days window) is only used after Meta
--     approved the Human Agent permission for the app; until then a reply after 24 h goes through Copy & open (server side).
-- (5) smm_tokens.refresh_token / refresh_expires_at for TikTok (Login Kit tokens last 24 h, the refresh token a year).

-- ---------------- schema ----------------
alter table public.smm_stages drop constraint if exists smm_stages_n_check;
alter table public.smm_stages add constraint smm_stages_n_check check (n between 1 and 12);
alter table public.smm_stages add column if not exists goal text not null default '';
alter table public.smm_leads drop constraint if exists smm_leads_stage_check;
alter table public.smm_leads add constraint smm_leads_stage_check check (stage between 0 and 12);
alter table public.smm_leads add column if not exists seen_at timestamptz;
alter table public.smm_messages add column if not exists sent_by text;
alter table public.smm_messages drop constraint if exists smm_messages_sent_by_check;
alter table public.smm_messages add constraint smm_messages_sent_by_check check (sent_by is null or sent_by in ('auto', 'app', 'instagram', 'tiktok', 'manual', 'log', 'import'));
alter table public.smm_messages add column if not exists sent_uid uuid;
alter table public.smm_tokens add column if not exists refresh_token text;
alter table public.smm_tokens add column if not exists refresh_expires_at timestamptz;
create index if not exists smm_leads_inbox on public.smm_leads (workspace_id, greatest(last_in_at, last_out_at, created_at) desc);
-- old automated messages: say who sent them
update public.smm_messages set sent_by = 'auto' where automated and dir = 'out' and sent_by is null;

-- ---------------- helpers ----------------
-- the closing step (won / stalled) is always the workspace's last step; the working steps are 1 .. final - 1
create or replace function public._smm_final(p_ws uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select max(n) from public.smm_stages where workspace_id = p_ws), 6)
$$;
-- "qualified" = reached this step (setting qualified_step, default 3, always a working step)
create or replace function public._smm_qual(p_ws uuid) returns int language sql stable security definer set search_path = public as $$
  select greatest(1, least(public._smm_final(p_ws) - 1, coalesce((select (settings->>'qualified_step')::int from public.smm_workspaces where id = p_ws), 3)))
$$;
-- move every stage number >= p_from by p_by (+1 when a step is added, -1 when one is removed); stage_rules and stage_variants keys too
create or replace function public._smm_shift(p_ws uuid, p_from int, p_by int) returns void language plpgsql security definer set search_path = public as $$
declare rules jsonb; r record;
begin
  -- one row at a time, in the order that never collides with the (workspace_id, n) key or the 1 .. 12 check
  if p_by > 0 then
    for r in select n from public.smm_stages where workspace_id = p_ws and n >= p_from order by n desc loop update public.smm_stages set n = n + p_by where workspace_id = p_ws and n = r.n; end loop;
  else
    for r in select n from public.smm_stages where workspace_id = p_ws and n >= p_from order by n asc loop update public.smm_stages set n = n + p_by where workspace_id = p_ws and n = r.n; end loop;
  end if;
  update public.smm_leads set stage = case when stage >= p_from then stage + p_by else stage end,
    max_stage = case when max_stage >= p_from then max_stage + p_by else max_stage end,
    stage_variants = coalesce((select jsonb_object_agg(case when k ~ '^\d+$' and k::int >= p_from then (k::int + p_by)::text else k end, v) from jsonb_each(stage_variants) e(k, v)), '{}'::jsonb)
    where workspace_id = p_ws and (stage >= p_from or max_stage >= p_from or stage_variants <> '{}'::jsonb);
  update public.smm_stage_hist set from_stage = case when from_stage >= p_from then from_stage + p_by else from_stage end,
    to_stage = case when to_stage >= p_from then to_stage + p_by else to_stage end where workspace_id = p_ws and (from_stage >= p_from or to_stage >= p_from);
  update public.smm_messages set stage = stage + p_by where workspace_id = p_ws and stage >= p_from;
  update public.smm_drafts set stage = stage + p_by where workspace_id = p_ws and stage >= p_from;
  update public.smm_abtests set stage = stage + p_by where workspace_id = p_ws and stage >= p_from;
  select settings->'stage_rules' into rules from public.smm_workspaces where id = p_ws;
  if rules is null then rules := '{"2":["rating","elo"],"3":["goal","holding you back","want to reach"],"4":["roadmap","#roadmap"],"5":["/buy/","founding","checkout","the plan"]}'::jsonb; end if;
  update public.smm_workspaces set settings = settings || jsonb_build_object('stage_rules',
    coalesce((select jsonb_object_agg(case when k ~ '^\d+$' and k::int >= p_from then (k::int + p_by)::text else k end, v) from jsonb_each(rules) e(k, v)), '{}'::jsonb)) where id = p_ws;
end $$;

-- ---------------- own steps ----------------
-- one step's card in the Playbook: name, what we do there, timer, step words (stage_rules[n]); the message texts go through smm_champion_save
create or replace function public.smm_step_save(p_ws uuid, p_n int, p_step jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare w jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if not exists (select 1 from public.smm_stages where workspace_id = p_ws and n = p_n) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.smm_stages set name = left(coalesce(nullif(trim(p_step->>'name'), ''), name), 60), goal = left(coalesce(p_step->>'goal', goal), 600),
    timer_minutes = greatest(0, least(43200, coalesce((p_step->>'timer_minutes')::int, timer_minutes))) where workspace_id = p_ws and n = p_n;
  if p_step ? 'words' and p_n > 1 and p_n < public._smm_final(p_ws) then
    w := coalesce((select jsonb_agg(left(trim(x), 60)) from jsonb_array_elements_text(case when jsonb_typeof(p_step->'words') = 'array' then p_step->'words' else '[]'::jsonb end) x where length(trim(x)) > 0), '[]'::jsonb);
    update public.smm_workspaces set settings = jsonb_set(settings, '{stage_rules}', coalesce(settings->'stage_rules', '{"2":["rating","elo"],"3":["goal","holding you back","want to reach"],"4":["roadmap","#roadmap"],"5":["/buy/","founding","checkout","the plan"]}'::jsonb) || jsonb_build_object(p_n::text, w)) where id = p_ws;
  end if;
  perform public._smm_log(p_ws, 'setting', null, 'Step ' || p_n || ' saved', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;
-- add a working step right after step p_after (at least after the opener; the closing step stays last), at most 12 steps
create or replace function public.smm_stage_add(p_ws uuid, p_after int, p_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare fin int; pos int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  fin := public._smm_final(p_ws);
  if fin >= 12 then return jsonb_build_object('ok', false, 'error', 'max_steps'); end if;
  pos := greatest(2, least(fin, coalesce(p_after, fin - 1) + 1));
  perform public._smm_shift(p_ws, pos, 1);
  insert into public.smm_stages (workspace_id, n, name, timer_minutes, script, followup, goal) values (p_ws, pos, left(coalesce(nullif(trim(p_name), ''), 'New step'), 60), 1440, '', '', '');
  perform public._smm_log(p_ws, 'setting', null, 'Step added: ' || pos || '. ' || coalesce(nullif(trim(p_name), ''), 'New step'), jsonb_build_object('n', pos));
  return jsonb_build_object('ok', true, 'n', pos);
end $$;
-- remove a working step (never the opener, never the closing step): its leads go back one step, its running tests stop
create or replace function public.smm_stage_remove(p_ws uuid, p_n int) returns jsonb language plpgsql security definer set search_path = public as $$
declare fin int; moved int; nm text;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  fin := public._smm_final(p_ws);
  if p_n <= 1 or p_n >= fin then return jsonb_build_object('ok', false, 'error', 'fixed_step'); end if;
  select name into nm from public.smm_stages where workspace_id = p_ws and n = p_n;
  if nm is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.smm_leads set stage = p_n - 1, stage_at = now() where workspace_id = p_ws and stage = p_n;
  get diagnostics moved = row_count;
  update public.smm_leads set max_stage = p_n - 1 where workspace_id = p_ws and max_stage = p_n;
  update public.smm_leads set stage_variants = stage_variants - p_n::text where workspace_id = p_ws and stage_variants ? p_n::text;
  update public.smm_stage_hist set to_stage = p_n - 1 where workspace_id = p_ws and to_stage = p_n;
  update public.smm_stage_hist set from_stage = p_n - 1 where workspace_id = p_ws and from_stage = p_n;
  update public.smm_messages set stage = p_n - 1 where workspace_id = p_ws and stage = p_n;
  update public.smm_drafts set stage = p_n - 1 where workspace_id = p_ws and stage = p_n;
  update public.smm_abtests set status = case when status in ('running', 'paused', 'proposed') then 'done' else status end, ended_at = coalesce(ended_at, now()), stage = p_n - 1 where workspace_id = p_ws and stage = p_n;
  update public.smm_workspaces set settings = jsonb_set(settings, '{stage_rules}', coalesce(settings->'stage_rules', '{}'::jsonb) - p_n::text) where id = p_ws;
  delete from public.smm_stages where workspace_id = p_ws and n = p_n;
  perform public._smm_shift(p_ws, p_n + 1, -1);
  perform public._smm_log(p_ws, 'setting', null, 'Step removed: ' || nm || ' (' || moved || ' leads moved back one step)', jsonb_build_object('n', p_n, 'moved', moved));
  return jsonb_build_object('ok', true, 'moved', moved);
end $$;

-- ---------------- the champion and the challenger, per step ----------------
-- a running test on the same message is ended and restarted with the new texts (its numbers stay in the history)
create or replace function public._smm_restart(p_ws uuid, p_test uuid, p_a text, p_b text) returns uuid language plpgsql security definer set search_path = public as $$
declare t record; nid uuid;
begin
  select * into t from public.smm_abtests where id = p_test and workspace_id = p_ws for update;
  if not found then return null; end if;
  update public.smm_abtests set status = 'done', winner = null, ended_at = now() where id = p_test;
  insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, split, status, kind, hypothesis, min_n, snapshot_id, proposed_by, approved_by, approved_at)
    values (p_ws, t.name, t.target, t.stage, p_a, p_b, t.split, 'running', t.kind, t.hypothesis, t.min_n, t.snapshot_id, 'human', auth.uid(), now()) returning id into nid;
  perform public._smm_log(p_ws, 'ab', null, 'Test restarted with edited texts (the old numbers stay in the history)', jsonb_build_object('old', p_test, 'new', nid));
  return nid;
end $$;
create or replace function public.smm_champion_save(p_ws uuid, p_target text, p_stage int, p_text text, p_restart boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare txt text := left(trim(coalesce(p_text, '')), 2000); t record; nid uuid; has_t boolean;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_target not in ('opener', 'stage', 'followup') then return jsonb_build_object('ok', false, 'error', 'target'); end if;
  if p_target <> 'opener' and not exists (select 1 from public.smm_stages where workspace_id = p_ws and n = p_stage) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  select * into t from public.smm_abtests where workspace_id = p_ws and target = p_target and coalesce(stage, 0) = case when p_target = 'opener' then 0 else p_stage end and status in ('running', 'paused') order by created_at desc limit 1;
  has_t := found;
  if length(txt) = 0 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if has_t and not coalesce(p_restart, false) and txt <> t.a_text then return jsonb_build_object('ok', false, 'error', 'test_running', 'test', t.id); end if;
  if p_target = 'opener' then
    insert into public.smm_automations (workspace_id, kind, config) values (p_ws, 'dm_opener', jsonb_build_object('template', txt))
      on conflict (workspace_id, kind) do update set config = public.smm_automations.config || jsonb_build_object('template', txt), updated_at = now();
  elsif p_target = 'stage' then update public.smm_stages set script = txt where workspace_id = p_ws and n = p_stage;
  else update public.smm_stages set followup = txt where workspace_id = p_ws and n = p_stage; end if;
  if has_t and txt <> t.a_text then nid := public._smm_restart(p_ws, t.id, txt, t.b_text); end if;
  perform public._smm_log(p_ws, 'setting', null, 'Champion edited: ' || case p_target when 'opener' then 'opener' when 'stage' then 'step ' || p_stage else 'follow-up of step ' || p_stage end, jsonb_build_object('restarted', nid));
  return jsonb_build_object('ok', true, 'restarted', nid);
end $$;
-- a challenger written by hand: proposed first (A = the champion), live only after "Approve & Launch" (smm_challenger_launch)
create or replace function public.smm_challenger_new(p_ws uuid, p_target text, p_stage int, p_b_text text, p_why text) returns jsonb language plpgsql security definer set search_path = public as $$
declare champ text; b text := left(trim(coalesce(p_b_text, '')), 2000); tid uuid; busy uuid; st int := case when p_target = 'opener' then null else p_stage end;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_target not in ('opener', 'stage', 'followup') then return jsonb_build_object('ok', false, 'error', 'target'); end if;
  select id into busy from public.smm_abtests where workspace_id = p_ws and target = p_target and coalesce(stage, 0) = coalesce(st, 0) and status in ('running', 'paused', 'proposed') limit 1;
  if busy is not null then return jsonb_build_object('ok', false, 'error', 'busy', 'test', busy); end if;
  champ := coalesce(public._smm_champion(p_ws, p_target, st), '');
  if length(trim(champ)) = 0 then return jsonb_build_object('ok', false, 'error', 'no_champion'); end if;
  if length(b) < 2 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if lower(b) = lower(trim(champ)) then return jsonb_build_object('ok', false, 'error', 'same_text'); end if;
  insert into public.smm_abtests (workspace_id, name, target, stage, a_text, b_text, status, kind, hypothesis, proposed_by)
    values (p_ws, case p_target when 'opener' then 'Opener' when 'stage' then 'Step ' || st else 'Follow-up of step ' || st end || ': your challenger', p_target, st, champ, b, 'proposed', 'challenger',
      jsonb_build_object('why', left(coalesce(p_why, ''), 400), 'metric', case when p_target = 'stage' then 'progress' else 'reply' end), 'human') returning id into tid;
  perform public._smm_log(p_ws, 'ab', null, 'Challenger written by hand: ' || case p_target when 'opener' then 'opener' when 'stage' then 'step ' || st else 'follow-up of step ' || st end, jsonb_build_object('test', tid));
  return jsonb_build_object('ok', true, 'test', tid);
end $$;
-- edit the challenger: a proposed one just changes; a running one restarts (A = the champion now, B = the new text)
create or replace function public.smm_challenger_edit(p_ws uuid, p_test uuid, p_b_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; b text := left(trim(coalesce(p_b_text, '')), 2000); champ text; nid uuid;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into t from public.smm_abtests where id = p_test and workspace_id = p_ws;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if length(b) < 2 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if t.status = 'proposed' then update public.smm_abtests set b_text = b where id = p_test; return jsonb_build_object('ok', true, 'test', p_test); end if;
  if t.status not in ('running', 'paused') then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  if b = t.b_text then return jsonb_build_object('ok', true, 'test', p_test); end if;
  champ := coalesce(nullif(trim(public._smm_champion(p_ws, t.target, t.stage)), ''), t.a_text);
  if lower(b) = lower(champ) then return jsonb_build_object('ok', false, 'error', 'same_text'); end if;
  nid := public._smm_restart(p_ws, p_test, champ, b);
  return jsonb_build_object('ok', true, 'test', nid, 'restarted', true);
end $$;

-- ---------------- the inbox ----------------
create or replace function public.smm_inbox(p_ws uuid, p_filter jsonb, p_limit int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q text := lower(coalesce(p_filter->>'q', '')); v text := coalesce(p_filter->>'view', 'all'); pl text := nullif(p_filter->>'platform', ''); res jsonb; cnt jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select jsonb_build_object('all', count(*), 'unread', count(*) filter (where l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)),
      'reply', count(*) filter (where l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null),
      'drafts', count(*) filter (where exists (select 1 from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending')),
      'pinned', count(*) filter (where l.pinned))
    into cnt from public.smm_leads l where l.workspace_id = p_ws;
  select coalesce(jsonb_agg(x order by x.last_at desc nulls last), '[]'::jsonb) into res from (
    select l.id, l.handle, l.display_name, l.platform, l.stage, l.outcome, l.pinned, l.pinned_reason, l.tags, l.intents, l.source, l.ext_user_id <> '' as can_api,
      l.last_in_at, l.last_out_at, l.seen_at, l.variant,
      greatest(l.last_in_at, l.last_out_at, l.created_at) as last_at,
      (l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)) as unread,
      (l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null) as needs_reply,
      m.body as last_text, m.dir as last_dir, m.automated as last_auto, m.sent_by as last_by, m.origin as last_origin,
      d.n as drafts, d.body as draft_text, d.kind as draft_kind
    from public.smm_leads l
    left join lateral (select body, dir, automated, sent_by, origin from public.smm_messages where lead_id = l.id order by at desc, id desc limit 1) m on true
    left join lateral (select count(*) n, (array_agg(body order by created_at desc))[1] body, (array_agg(kind order by created_at desc))[1] kind from public.smm_drafts where lead_id = l.id and status = 'pending') d on true
    where l.workspace_id = p_ws and (pl is null or l.platform = pl)
      and (q = '' or lower(l.handle) like '%' || q || '%' or lower(l.display_name) like '%' || q || '%' or lower(l.notes) like '%' || q || '%')
      and case v when 'unread' then l.last_in_at is not null and l.last_in_at > coalesce(l.seen_at, '-infinity') and (l.last_out_at is null or l.last_in_at > l.last_out_at)
        when 'reply' then l.last_in_at is not null and (l.last_out_at is null or l.last_in_at > l.last_out_at) and l.outcome is null
        when 'drafts' then coalesce(d.n, 0) > 0 when 'pinned' then l.pinned else true end
    order by greatest(l.last_in_at, l.last_out_at, l.created_at) desc nulls last
    limit greatest(1, least(coalesce(p_limit, 200), 500))) x;
  return jsonb_build_object('ok', true, 'leads', res, 'counts', cnt);
end $$;
create or replace function public.smm_lead_seen(p_ws uuid, p_lead uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_leads set seen_at = now() where id = p_lead and workspace_id = p_ws;
  return jsonb_build_object('ok', true);
end $$;
-- a reply typed in the inbox becomes a pending draft first (the same Send / Copy & open path as every draft)
create or replace function public.smm_reply_draft(p_ws uuid, p_lead uuid, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare did uuid;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if length(trim(coalesce(p_body, ''))) = 0 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if not exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  did := public._smm_draft(p_ws, p_lead, 'reply', left(p_body, 1000), 'Written in the inbox', null, null);
  return jsonb_build_object('ok', true, 'draft', did);
end $$;

do $g$
declare f text;
begin
  foreach f in array array['public._smm_final(uuid)', 'public._smm_qual(uuid)', 'public._smm_shift(uuid, int, int)', 'public._smm_restart(uuid, uuid, text, text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.smm_step_save(uuid, int, jsonb)', 'public.smm_stage_add(uuid, int, text)', 'public.smm_stage_remove(uuid, int)', 'public.smm_champion_save(uuid, text, int, text, boolean)',
      'public.smm_challenger_new(uuid, text, int, text, text)', 'public.smm_challenger_edit(uuid, uuid, text)', 'public.smm_inbox(uuid, jsonb, int)', 'public.smm_lead_seen(uuid, uuid)', 'public.smm_reply_draft(uuid, uuid, text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;

-- ---------------- existing functions, now for any number of steps (identical otherwise) ----------------
CREATE OR REPLACE FUNCTION public._smm_set_stage(p_lead uuid, p_stage integer, p_outcome text, p_why text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l record;
begin
  select * into l from public.smm_leads where id = p_lead for update;
  if not found then return; end if;
  if l.stage = p_stage and coalesce(l.outcome, '') = coalesce(p_outcome, '') then return; end if;
  update public.smm_leads set stage = p_stage, max_stage = greatest(max_stage, p_stage), stage_at = now(), outcome = p_outcome,
    won_at = case when p_outcome = 'won' then coalesce(won_at, now()) else won_at end,
    pinned = case when p_stage >= public._smm_final(l.workspace_id) then false else pinned end, updated_at = now(), followups = case when p_stage <> l.stage then 0 else followups end
  where id = p_lead;
  insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, outcome) values (l.workspace_id, p_lead, l.stage, p_stage, p_outcome);
  perform public._smm_log(l.workspace_id, 'stage', p_lead, 'Step ' || l.stage || ' -> ' || p_stage || coalesce(' (' || p_outcome || ')', '') || coalesce(': ' || p_why, ''), jsonb_build_object('from', l.stage, 'to', p_stage, 'outcome', p_outcome));
end $function$;

CREATE OR REPLACE FUNCTION public.smm_tick()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; v jsonb; mx int; n int := 0; mins int;
begin
  for r in
    select l.*, s.timer_minutes, s.followup, s.name as stage_name
    from public.smm_leads l join public.smm_stages s on s.workspace_id = l.workspace_id and s.n = l.stage
    join public.smm_automations a on a.workspace_id = l.workspace_id and a.kind = 'stall_followup' and a.enabled
    where l.outcome is null and l.stage between 1 and public._smm_final(l.workspace_id) - 1 and s.timer_minutes > 0
      and l.last_out_at is not null and (l.last_in_at is null or l.last_in_at < l.last_out_at)
      and l.last_out_at < now() - make_interval(mins => s.timer_minutes)
      and l.timer_for is distinct from l.last_out_at
    limit 500
  loop
    mins := r.timer_minutes;
    select coalesce((config->>'max_followups')::int, 2) into mx from public.smm_automations where workspace_id = r.workspace_id and kind = 'stall_followup';
    if r.followups >= mx then
      update public.smm_leads set timer_for = r.last_out_at, tags = (select array(select distinct unnest(tags || array['no_reply']))) where id = r.id;
      perform public._smm_set_stage(r.id, public._smm_final(r.workspace_id), 'stalled', 'no reply after ' || r.followups || ' follow-ups');
    else
      update public.smm_leads set timer_for = r.last_out_at, followups = followups + 1, pinned = true,
        pinned_reason = 'No reply ' || case when mins >= 1440 then (mins / 1440) || ' day' || case when mins >= 2880 then 's' else '' end else (mins / 60) || ' h' end || ' after step ' || r.stage || ' (' || r.stage_name || ')',
        tags = (select array(select distinct unnest(tags || array['no_reply']))), updated_at = now() where id = r.id;
      perform public._smm_log(r.workspace_id, 'pin', r.id, 'Pinned: no reply at step ' || r.stage, jsonb_build_object('stage', r.stage, 'minutes', mins));
      v := public._smm_variant(r.workspace_id, 'followup', r.stage, r.id);
      perform public._smm_draft(r.workspace_id, r.id, 'follow_up', coalesce(v->>'text', nullif(r.followup, ''), 'Hey {first_name}, just checking in!'), 'No reply at step ' || r.stage || ' (' || r.stage_name || ')', (v->>'test')::uuid, v->>'variant');
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'handled', n);
end $function$;

CREATE OR REPLACE FUNCTION public._smm_rebuild(p_lead uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      if nxt is not null and nxt > st and nxt < public._smm_final(l.workspace_id) then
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
  if l.outcome is null and l.stage between 1 and public._smm_final(l.workspace_id) - 1 and last_at is not null and last_at < now() - make_interval(days => cold) then
    select timer_minutes into timer from public.smm_stages where workspace_id = l.workspace_id and n = l.stage;
    update public.smm_leads set outcome = 'stalled', stage = public._smm_final(l.workspace_id), stage_at = last_at + make_interval(mins => greatest(coalesce(timer, 1440), 60)), timer_for = last_out_at,
      tags = (select array(select distinct unnest(tags || array[case when last_dir = 'in' then 'unanswered' else 'no_reply' end]))) where id = p_lead;
    insert into public.smm_stage_hist (workspace_id, lead_id, from_stage, to_stage, outcome, at) values (l.workspace_id, p_lead, l.stage, public._smm_final(l.workspace_id), 'stalled', last_at + make_interval(mins => greatest(coalesce(timer, 1440), 60)));
  elsif l.outcome is null then
    update public.smm_leads set timer_for = case when last_dir = 'in' then null else timer_for end where id = p_lead;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public._smm_ingest_thread(p_ws uuid, p_platform text, p_ext text, p_handle text, p_name text, p_source text, p_msgs jsonb, p_origin text, p_outcome text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
        select workspace_id, id, stage, public._smm_final(p_ws), oc, coalesce(t1, now()) from public.smm_leads where id = lid;
      update public.smm_leads set outcome = oc, stage = public._smm_final(p_ws), stage_at = coalesce(t1, now()), won_at = case when oc = 'won' then coalesce(won_at, t1, now()) else won_at end, pinned = false where id = lid;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'lead', lid, 'new', isnew, 'added', added, 'duplicates', dup);
end $function$;

CREATE OR REPLACE FUNCTION public._smm_msg(p_ws uuid, p_lead uuid, p_dir text, p_body text, p_ext text, p_automated boolean, p_variant text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l record; st jsonb; nxt int; k text; w text; t text := lower(coalesce(p_body, '')); v_tags text[]; cur int;
begin
  insert into public.smm_messages (workspace_id, lead_id, dir, body, ext_id, automated, variant, stage, sent_by, sent_uid)
    select p_ws, p_lead, p_dir, left(coalesce(p_body, ''), 4000), nullif(p_ext, ''), coalesce(p_automated, false), p_variant, (select stage from public.smm_leads where id = p_lead),
      case when p_dir = 'out' then case when coalesce(p_automated, false) then 'auto' else nullif(current_setting('smm.sent_by', true), '') end end,
      case when p_dir = 'out' and nullif(current_setting('smm.sent_by', true), '') in ('manual', 'log') then auth.uid() end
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
    if l.outcome = 'stalled' then perform public._smm_set_stage(p_lead, greatest(1, (select coalesce(max(from_stage), 1) from public.smm_stage_hist where lead_id = p_lead and to_stage = public._smm_final(p_ws))), null, 'they replied again'); end if;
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
    if nxt is not null and nxt > cur and nxt < public._smm_final(p_ws) then perform public._smm_set_stage(p_lead, nxt, null, 'step words in a sent message'); end if;
  end if;
  return true;
end $function$;

CREATE OR REPLACE FUNCTION public.smm_kpis(p_ws uuid, p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare f timestamptz := coalesce(p_from, now() - interval '30 days'); t timestamptz := coalesce(p_to, now()); res jsonb; rw text[]; is_own boolean; buys bigint;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select coalesce(nullif(array(select jsonb_array_elements_text(coalesce(settings->'roadmap_words', '[]'::jsonb))), '{}'::text[]), array['roadmap', '#roadmap']), kind = 'owner' into rw, is_own from public.smm_workspaces where id = p_ws;
  with lp as (select * from public.smm_leads where workspace_id = p_ws and created_at between f and t),
       op as (select * from public.smm_leads where workspace_id = p_ws and opener_at between f and t),
       rt as (select extract(epoch from (o.at - i.at)) / 60 as mins from public.smm_messages i
              join lateral (select at from public.smm_messages o where o.lead_id = i.lead_id and o.dir = 'out' and o.at > i.at order by o.at limit 1) o on true
              where i.workspace_id = p_ws and i.dir = 'in' and i.at between f and t)
  select jsonb_build_object(
    'leads', (select count(*) from lp),
    'leads_by_source', coalesce((select jsonb_object_agg(source, n) from (select source, count(*) n from lp group by source) x), '{}'::jsonb),
    'openers', (select count(*) from op),
    'first_replies', (select count(*) from op where first_reply_at is not null),
    'reply_rate', (select case when count(*) > 0 then round(100.0 * count(*) filter (where first_reply_at is not null) / count(*), 1) else null end from op),
    'active_by_stage', coalesce((select jsonb_object_agg(stage, n) from (select stage, count(*) n from public.smm_leads where workspace_id = p_ws and outcome is null and stage between 1 and public._smm_final(p_ws) - 1 group by stage) x), '{}'::jsonb),
    'followups_pending', (select count(*) from public.smm_drafts where workspace_id = p_ws and kind = 'follow_up' and status = 'pending'),
    'followups_sent', (select count(*) from public.smm_drafts where workspace_id = p_ws and kind = 'follow_up' and status = 'sent' and done_at between f and t),
    'pinned', (select count(*) from public.smm_leads where workspace_id = p_ws and pinned),
    'roadmaps', (select count(distinct m.lead_id) from public.smm_messages m where m.workspace_id = p_ws and m.dir = 'out' and m.at between f and t and exists (select 1 from unnest(rw) w where position(lower(w) in lower(m.body)) > 0))
                + (select count(*) from public.smm_stage_hist h where h.workspace_id = p_ws and h.to_stage = 4 and h.at between f and t and not exists (select 1 from public.smm_messages m where m.lead_id = h.lead_id and m.dir = 'out' and exists (select 1 from unnest(rw) w where position(lower(w) in lower(m.body)) > 0))),
    'qualified', (select count(distinct lead_id) from public.smm_stage_hist where workspace_id = p_ws and to_stage >= public._smm_qual(p_ws) and at between f and t),
    'won', (select count(*) from public.smm_leads where workspace_id = p_ws and won_at between f and t),
    'stalled', (select count(*) from public.smm_stage_hist where workspace_id = p_ws and outcome = 'stalled' and at between f and t),
    'response_minutes', (select round(percentile_cont(0.5) within group (order by mins)::numeric, 0) from rt),
    'velocity_days', (select round(avg(extract(epoch from (won_at - opener_at)) / 86400)::numeric, 1) from public.smm_leads where workspace_id = p_ws and won_at between f and t and opener_at is not null),
    'top_topics', coalesce((select jsonb_agg(x) from (select coalesce(nullif(source_topic, ''), nullif(source_ref, ''), source) as topic, count(*) as leads, count(*) filter (where first_reply_at is not null) as replied, count(*) filter (where outcome = 'won') as won
        from lp group by 1 order by count(*) desc limit 8) x), '[]'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('period', period, 'metric', metric, 'target', target)) from public.smm_goals where workspace_id = p_ws), '[]'::jsonb)
  ) into res;
  if is_own then
    begin execute 'select count(*) from public.lc45_payment_events where source = ''dm'' and status = ''done'' and created_at between $1 and $2' into buys using f, t;
    exception when undefined_table or undefined_column then buys := null; end;
    res := res || jsonb_build_object('purchases', buys);
  end if;
  return jsonb_build_object('ok', true, 'from', f, 'to', t, 'kpi', res);
end $function$;

CREATE OR REPLACE FUNCTION public.smm_analysis(p_ws uuid, p_days integer DEFAULT 60)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare f timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 60), 365))); obj jsonb;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select coalesce(settings->'objections', '{"price":["expensive","price","cost","how much","money"],"time":["no time","busy","later","not now"],"doubt":["does it work","scam","not sure","think about it"],"coach":["already have a coach","my coach"],"level":["too low","beginner","too good"]}'::jsonb) into obj from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true, 'days', p_days,
    'funnel', coalesce((select jsonb_agg(jsonb_build_object('stage', s.n, 'name', s.name,
        'reached', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n and l.opener_at > f),
        'next', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n + 1 and l.opener_at > f),
        'mature', (select count(*) from public.smm_leads l where l.workspace_id = p_ws and l.max_stage >= s.n and l.opener_at > f and (l.max_stage > s.n or l.outcome is not null or l.stage_at < now() - make_interval(mins => greatest(s.timer_minutes, 1440)))),
        'stalled_here', (select count(*) from public.smm_stage_hist h where h.workspace_id = p_ws and h.from_stage = s.n and h.outcome = 'stalled' and h.at > f),
        'reply_minutes', (select round(percentile_cont(0.5) within group (order by extract(epoch from (m.at - (select max(o.at) from public.smm_messages o where o.lead_id = m.lead_id and o.dir = 'out' and o.at < m.at))) / 60)::numeric, 0)
           from public.smm_messages m where m.workspace_id = p_ws and m.dir = 'in' and m.stage = s.n and m.at > f)) order by s.n)
      from public.smm_stages s where s.workspace_id = p_ws and s.n < public._smm_final(p_ws)), '[]'::jsonb),
    'objections', coalesce((select jsonb_object_agg(k, n) from (select k, count(distinct m.lead_id) n from public.smm_messages m, jsonb_each(obj) e(k, words)
        where m.workspace_id = p_ws and m.dir = 'in' and m.at > f and exists (select 1 from jsonb_array_elements_text(e.words) w where position(lower(w) in lower(m.body)) > 0) group by k) x), '{}'::jsonb),
    'objection_stage', coalesce((select jsonb_object_agg(k, st) from (select k, mode() within group (order by m.stage) st from public.smm_messages m, jsonb_each(obj) e(k, words)
        where m.workspace_id = p_ws and m.dir = 'in' and m.at > f and exists (select 1 from jsonb_array_elements_text(e.words) w where position(lower(w) in lower(m.body)) > 0) group by k) x), '{}'::jsonb),
    'by_source', coalesce((select jsonb_agg(x) from (select source, count(*) leads, count(*) filter (where first_reply_at is not null) replied, count(*) filter (where max_stage >= public._smm_qual(p_ws)) qualified, count(*) filter (where outcome = 'won') won
        from public.smm_leads where workspace_id = p_ws and created_at > f group by source order by count(*) desc) x), '[]'::jsonb),
    'reply_hours', coalesce((select jsonb_object_agg(h, n) from (select extract(hour from at)::int h, count(*) n from public.smm_messages where workspace_id = p_ws and dir = 'in' and at > f group by 1) x), '{}'::jsonb),
    'samples', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'dir', dir, 'body', left(body, 300))) from (select stage, dir, body from public.smm_messages where workspace_id = p_ws and at > f and body <> '' order by at desc limit 120) x), '[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public.smm_stages_save(p_ws uuid, p_stages jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  for s in select * from jsonb_array_elements(coalesce(p_stages, '[]'::jsonb)) loop
    update public.smm_stages set name = left(coalesce(nullif(trim(s->>'name'), ''), name), 60),
      timer_minutes = greatest(0, least(43200, coalesce((s->>'timer_minutes')::int, timer_minutes))),
      script = left(coalesce(s->>'script', script), 2000), followup = left(coalesce(s->>'followup', followup), 2000), goal = left(coalesce(s->>'goal', goal), 600)
    where workspace_id = p_ws and n = (s->>'n')::int;
  end loop;
  perform public._smm_log(p_ws, 'setting', null, 'DM steps and timers saved', '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.smm_state(p_ws uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare w record;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into w from public.smm_workspaces where id = p_ws;
  return jsonb_build_object('ok', true, 'role', public._smm_role(p_ws),
    'workspace', jsonb_build_object('id', w.id, 'name', w.name, 'kind', w.kind, 'settings', w.settings,
       'capture_url', 'https://wllljllajadiwjdsageu.supabase.co/functions/v1/social/smm/capture', 'capture_key', case when public._smm_can(p_ws, 'owner') then w.capture_key else null end),
    'accounts', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'platform', a.platform, 'username', a.username, 'status', a.status, 'stats', a.stats, 'last_sync_at', a.last_sync_at, 'last_error', a.last_error, 'scopes', a.scopes, 'has_token', exists (select 1 from public.smm_tokens t where t.account_id = a.id)) order by a.platform) from public.smm_accounts a where a.workspace_id = p_ws), '[]'::jsonb),
    'ai', (select jsonb_build_object('provider', provider, 'model', model, 'key_hint', key_hint, 'validated_at', validated_at, 'last_error', last_error, 'has_key', secret_id is not null) from public.smm_ai where workspace_id = p_ws),
    'automations', coalesce((select jsonb_object_agg(kind, jsonb_build_object('enabled', enabled, 'live', live, 'config', config, 'updated_at', updated_at)) from public.smm_automations where workspace_id = p_ws), '{}'::jsonb),
    'stages', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'name', name, 'goal', goal, 'timer_minutes', timer_minutes, 'script', script, 'followup', followup, 'final', n = public._smm_final(p_ws)) order by n) from public.smm_stages where workspace_id = p_ws), '[]'::jsonb),
    'abtests', coalesce((select jsonb_agg(to_jsonb(t) - 'workspace_id' order by t.created_at desc) from public.smm_abtests t where t.workspace_id = p_ws), '[]'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('period', period, 'metric', metric, 'target', target)) from public.smm_goals where workspace_id = p_ws), '[]'::jsonb),
    'counts', jsonb_build_object(
       'drafts', (select count(*) from public.smm_drafts where workspace_id = p_ws and status = 'pending'),
       'pinned', (select count(*) from public.smm_leads where workspace_id = p_ws and pinned),
       'leads', (select count(*) from public.smm_leads where workspace_id = p_ws)));
end $function$;

CREATE OR REPLACE FUNCTION public.smm_lead_get(p_ws uuid, p_lead uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true,
    'lead', (select to_jsonb(l) - 'workspace_id' from public.smm_leads l where l.id = p_lead and l.workspace_id = p_ws),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'dir', dir, 'body', body, 'at', at, 'automated', automated, 'stage', stage, 'variant', variant, 'sent_by', sent_by, 'origin', origin) order by at) from public.smm_messages where lead_id = p_lead and workspace_id = p_ws), '[]'::jsonb),
    'drafts', coalesce((select jsonb_agg(to_jsonb(d) - 'workspace_id' order by d.created_at desc) from public.smm_drafts d where d.lead_id = p_lead and d.workspace_id = p_ws), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('from', from_stage, 'to', to_stage, 'outcome', outcome, 'at', at) order by at) from public.smm_stage_hist where lead_id = p_lead), '[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public.smm_settings_save(p_ws uuid, p_name text, p_settings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare clean jsonb := '{}'::jsonb; k text;
begin
  if not public._smm_can(p_ws, 'owner') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  foreach k in array array['roadmap_link', 'offer_link', 'timezone', 'stage_rules', 'roadmap_words', 'daily_cap_total', 'burst_per_minute', 'objections', 'ab_min_n', 'ab_min_lift', 'ab_loop', 'import_cold_days', 'own_names', 'human_agent', 'qualified_step'] loop
    if p_settings ? k then clean := clean || jsonb_build_object(k, p_settings -> k); end if;
  end loop;
  if clean ? 'ab_min_n' then clean := clean || jsonb_build_object('ab_min_n', greatest(5, least(5000, coalesce((clean->>'ab_min_n')::int, 30)))); end if;
  if clean ? 'import_cold_days' then clean := clean || jsonb_build_object('import_cold_days', greatest(1, least(365, coalesce((clean->>'import_cold_days')::int, 14)))); end if;
  update public.smm_workspaces set name = coalesce(nullif(trim(left(p_name, 80)), ''), name), settings = settings || clean where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'Workspace settings saved', clean - 'stage_rules' - 'objections');
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.smm_draft_update(p_ws uuid, p_draft uuid, p_body text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d record;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into d from public.smm_drafts where id = p_draft and workspace_id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if d.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  update public.smm_drafts set body = left(coalesce(p_body, body), 2000), status = coalesce(nullif(p_status, ''), status), done_at = case when coalesce(p_status, 'pending') <> 'pending' then now() end where id = p_draft;
  if p_status = 'sent' and d.lead_id is not null then
    perform set_config('smm.sent_by', 'manual', true);
    perform public._smm_msg(p_ws, d.lead_id, 'out', coalesce(p_body, d.body), null, false, d.variant);
    if d.kind = 'opener' and d.abtest_id is not null then update public.smm_leads set abtest_id = d.abtest_id, variant = d.variant where id = d.lead_id and abtest_id is null; end if;
    if d.kind = 'follow_up' then update public.smm_leads set pinned = false, pinned_reason = '' where id = d.lead_id; end if;
    perform public._smm_log(p_ws, 'sent', d.lead_id, 'Sent by hand: ' || d.kind, jsonb_build_object('draft', d.id, 'variant', d.variant, 'manual', true));
  elsif p_status = 'discarded' then
    perform public._smm_log(p_ws, 'draft', d.lead_id, 'Draft discarded', jsonb_build_object('draft', d.id));
  end if;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.smm_message_log(p_ws uuid, p_lead uuid, p_dir text, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_dir not in ('in', 'out') or not exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  perform set_config('smm.sent_by', 'log', true);
  perform public._smm_msg(p_ws, p_lead, p_dir, p_body, null, false, null);
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public._smm_ab_numbers(p_test uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t record; res jsonb := '{}'::jsonb; v text;
begin
  select * into t from public.smm_abtests where id = p_test; if not found then return null; end if;
  foreach v in array array['A', 'B'] loop
    if t.target = 'opener' then
      res := res || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where first_reply_at is not null),
        'progressed', count(*) filter (where max_stage >= public._smm_qual(t.workspace_id)), 'stalled', count(*) filter (where outcome = 'stalled'), 'won', count(*) filter (where outcome = 'won'))
        from public.smm_leads where abtest_id = p_test and variant = v));
    else
      res := res || jsonb_build_object(v, (select jsonb_build_object('sent', count(*), 'replied', count(*) filter (where l.last_in_at > d.done_at),
        'progressed', count(*) filter (where l.max_stage > coalesce(t.stage, d.stage, 0)), 'stalled', count(*) filter (where l.outcome = 'stalled'), 'won', count(*) filter (where l.outcome = 'won'))
        from public.smm_drafts d join public.smm_leads l on l.id = d.lead_id where d.abtest_id = p_test and d.variant = v and d.status = 'sent'));
    end if;
  end loop;
  return res;
end $function$;

CREATE OR REPLACE FUNCTION public.smm_lead_list(p_ws uuid, p_filter jsonb DEFAULT '{}'::jsonb, p_limit integer DEFAULT 100, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare f jsonb := coalesce(p_filter, '{}'::jsonb); q text := lower(coalesce(f->>'q', ''));
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'leads', coalesce((select jsonb_agg(x order by x.pinned desc, x.updated_at desc) from (
    select l.id, l.platform, l.handle, l.display_name, l.source, l.source_ref, l.source_topic, l.intents, l.tags, l.stage, l.outcome, l.pinned, l.pinned_reason,
      l.followups, l.variant, l.stage_variants, l.opener_at, l.first_reply_at, l.last_in_at, l.last_out_at, l.replies, l.notes, l.created_at, l.updated_at,
      (select left(m.body, 140) from public.smm_messages m where m.lead_id = l.id order by m.at desc limit 1) as last_text,
      (select m.dir from public.smm_messages m where m.lead_id = l.id order by m.at desc limit 1) as last_dir,
      (select count(*) from public.smm_drafts d where d.lead_id = l.id and d.status = 'pending') as drafts
    from public.smm_leads l where l.workspace_id = p_ws
      and (f->>'stage' is null or l.stage = (f->>'stage')::int)
      and (f->>'source' is null or l.source = f->>'source')
      and (f->>'intent' is null or (f->>'intent') = any (l.intents))
      and (f->>'tag' is null or (f->>'tag') = any (l.tags))
      and (coalesce((f->>'pinned')::boolean, false) = false or l.pinned)
      and (coalesce((f->>'active')::boolean, false) = false or (l.outcome is null and l.stage between 1 and public._smm_final(p_ws) - 1))
      and (q = '' or lower(l.handle) like '%' || q || '%' or lower(l.display_name) like '%' || q || '%' or lower(l.notes) like '%' || q || '%')
    order by l.pinned desc, l.updated_at desc limit greatest(1, least(coalesce(p_limit, 100), 500)) offset greatest(0, coalesce(p_offset, 0))) x), '[]'::jsonb));
end $function$;

CREATE OR REPLACE FUNCTION public._smm_stage_ab(p_ws uuid, p_lead uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare l record; v jsonb;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found or l.outcome is not null or l.stage not between 1 and public._smm_final(p_ws) - 1 then return; end if;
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
end $function$;
