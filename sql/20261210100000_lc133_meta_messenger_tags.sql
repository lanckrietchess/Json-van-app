-- 9.97.0 (LC133): Meta Page token checks, Facebook Messenger in the Social Media Manager, the automatic multi-tag engine and
-- AI drafts for a bulk update. Server side only; the `social` Edge Function (smm.js) calls the service-role helpers here.
--
--  1. Messenger: leads with platform 'facebook' (Messenger conversations of the Page that holds the Instagram account, through
--     the same Meta connection). They count as API leads inside Meta's 24 h window (_smm_channel), get the tag dm_fb instead of
--     dm_ig (_smm_retag, and the tag trigger below), and go through the same inbox, drafts, personal links and bulk update.
--  2. Tags per lead, kept by rules (no AI needed, no cost), on every live message (trigger smm_msg_zz_tags), every 10 minutes for
--     leads whose conversation changed (pg_cron lc133-smm-tags) and for all leads at once (smm_tag_all, the button
--     "Analyze & tag all leads"):
--       DM script phase, ONE per lead:  Fase 1: Opener · Fase 2: Vraag/Pijn · Fase 3: Review Link Gestuurd · Fase 4: In App / Review
--                                        · Fase 5: Pro Aanbod · Fase 6: Klant/Pro
--       budget:                          Geen budget / Kan niet betalen
--       rating:                          the exact number in smm_leads.elo + ELO < 800 · ELO 800-1200 · ELO 1200-1600 · ELO 1600+
--       struggles:                       Struggle: Blunders · Struggle: Opening · Struggle: Tijdnood · Struggle: Eindspel · Struggle: Geen Plan
--                                        + a one-line smm_leads.struggle_summary for the lead card
--     The AI (the workspace's own key, smm.js /smm/tag_all) only adds what the rules missed (rating, budget, struggles, the summary),
--     stored in smm_leads.ai_tags and merged here; the phase always comes from the data (messages, links, app account, payments).
--  3. AI drafts for a bulk update: _smm_bulk_ai_new / _smm_bulk_ai_todo / _smm_bulk_ai_add (service role) make a normal smm_bulk
--     job whose drafts the AI wrote per person; sending stays the 9.96.0 bulk update (API only inside the window, else Copy & open).
-- No secret and no token in this file. Every helper is revoked from anon and authenticated; RPCs check the workspace role.

-- ---------------- columns ----------------
alter table public.smm_leads add column if not exists elo int;
alter table public.smm_leads add column if not exists elo_band text;
alter table public.smm_leads add column if not exists phase int;
alter table public.smm_leads add column if not exists struggles text[] not null default '{}';
alter table public.smm_leads add column if not exists struggle_summary text;
alter table public.smm_leads add column if not exists budget_no boolean not null default false;
alter table public.smm_leads add column if not exists ai_tags jsonb;
alter table public.smm_leads add column if not exists ai_tagged_at timestamptz;
alter table public.smm_leads add column if not exists tagged_at timestamptz;
create index if not exists smm_leads_tagged on public.smm_leads (workspace_id, tagged_at);
-- people an AI bulk job left out (an AI answer that failed the checks): never asked twice in the same job
create table if not exists public.smm_bulk_skip (bulk_id uuid not null, lead_id uuid not null, why text not null default '', primary key (bulk_id, lead_id));
alter table public.smm_bulk_skip enable row level security;
revoke all on table public.smm_bulk_skip from public, anon, authenticated;

-- ---------------- 1. Messenger as an API channel ----------------
create or replace function public._smm_channel(p_settings jsonb, l public.smm_leads) returns text language sql stable as $$
  select case when l.platform in ('instagram', 'facebook') and coalesce(l.ext_user_id, '') <> '' and l.last_in_at is not null
    and l.last_in_at > now() - case when coalesce((p_settings ->> 'human_agent')::boolean, false) then interval '7 days' else interval '24 hours' end
    then 'api' else 'manual' end $$;

-- the general app link per platform (src = the DM channel, for the funnel report)
create or replace function public._smm_general_link(p_platform text) returns text language sql immutable as $$
  select 'https://lanckrietchesstrainerhub.vercel.app/app.html?src=' || case p_platform when 'tiktok' then 'dm_tt' when 'facebook' then 'dm_fb' else 'dm_ig' end $$;

create or replace function public._smm_dm_tag(p_platform text) returns text language sql immutable as $$
  select case p_platform when 'tiktok' then 'dm_tt' when 'facebook' then 'dm_fb' else 'dm_ig' end $$;

create or replace function public._smm_retag(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare managed text[] := array['new_lead', 'dm_ig', 'dm_tt', 'dm_fb', 'in_app', 'pro', 'vip', 'ebook', 'trial']; own boolean; r record; want text[]; a jsonb; n int := 0; linked int := 0;
begin
  own := (select kind from public.smm_workspaces where id = p_ws) = 'owner';
  update public.smm_leads l set app_email = v.claimed_email, updated_at = now()
    from public.lc126_invites v where v.lead_id = l.id and l.workspace_id = p_ws and l.app_email is null and v.claimed_email is not null;
  get diagnostics linked = row_count;
  for r in select l.*, exists (select 1 from public.lc126_invites v where v.lead_id = l.id and v.claimed_uid is not null) as claimed from public.smm_leads l where l.workspace_id = p_ws loop
    want := array[]::text[];
    if r.last_out_at is null and r.opener_at is null and r.outcome is null then want := want || 'new_lead'::text; end if;
    if r.last_out_at is not null or r.opener_at is not null then want := want || public._smm_dm_tag(r.platform); end if;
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

-- ---------------- 2. the tag engine ----------------
-- the rating in one message: "1350", "I'm around 1200", "rated 900 on chess.com", "mijn elo is 1450", "elo: 800+" (100 - 3200)
create or replace function public._smm_elo_of(p_text text) returns int language plpgsql immutable as $$
declare t text := lower(coalesce(p_text, '')); m text[]; v int;
begin
  -- a goal or a gain is not their rating: "my goal is 2000", "gain 200 elo", "want to reach 1500", "+300", "doel 1800"
  t := regexp_replace(t, '(goals?|reach(ing)?|gain(ing|ed)?|aim(ing)?( for| at)?|want(ed)? to (get|be|hit|reach|break)|get to|hit|break|cross|naar|halen|doel|target|dream)[^.!?\n0-9]{0,25}\d{3,4}', ' ', 'g');
  t := regexp_replace(t, '[+]\s*\d{3,4}|\d{3,4}\s*[+]?\s*(elo |rating )?(points|punten|gain)', ' ', 'g');
  m := regexp_match(t, '(?:elo|rating|rated|ranking|around|about|ongeveer|rond|ik ben|ik zit|i''m|i’m|\mim|i am|currently|sitting at|stuck at|vast op)\s*(?:is|of|:|~|=|at|around|about|rond|op|on)?\s*(?:is|at|around|about|rond|op)?\s*~?\s*(\d{3,4})\s*\+?');
  if m is null then m := regexp_match(t, '\m(\d{3,4})\s*\+?\s*(?:elo|rating|rated|on chess\.?com|on lichess|chess\.?com|lichess|blitz|rapid|bullet|ish)'); end if;
  if m is null then m := regexp_match(t, '^\s*~?\s*(\d{3,4})\s*\+?\s*(?:ish|elo)?\s*[.!]?\s*$'); end if;
  if m is null then return null; end if;
  v := m[1]::int;
  return case when v between 100 and 3200 then v end;
end $$;

create or replace function public._smm_elo_band(p_elo int) returns text language sql immutable as $$
  select case when p_elo is null then null when p_elo < 800 then 'ELO < 800' when p_elo < 1200 then 'ELO 800-1200' when p_elo < 1600 then 'ELO 1200-1600' else 'ELO 1600+' end $$;

create or replace function public._smm_phase_name(p int) returns text language sql immutable as $$
  select (array['Fase 1: Opener', 'Fase 2: Vraag/Pijn', 'Fase 3: Review Link Gestuurd', 'Fase 4: In App / Review', 'Fase 5: Pro Aanbod', 'Fase 6: Klant/Pro'])[greatest(1, least(6, coalesce(p, 1)))] $$;

-- the struggle words (English and Dutch), one pattern per tag
create or replace function public._smm_struggle_rx() returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'Struggle: Blunders', '(blunder|\mhang(ing|s)?\M|hang (my|a|the)|losing (my )?pieces|lose (my )?(pieces|queen)|give away|giving away|stukken? weg|stuk kwijt|careless|stupid mistake|domme fout|silly mistake|missed (a )?tactic|tactics?\M|tactiek)',
    'Struggle: Opening', '(\mopenings?\M|openingen|repertoire|opening theory|\mtheory\M|theorie|out of book|first (few )?moves|eerste zetten)',
    'Struggle: Tijdnood', '(time trouble|time pressure|time scramble|\mflag(ged|ging)?\M|run(ning)? out of time|out of time|low on time|on the clock|tijdnood|tijd op|too slow|te traag|think too long|take too long|lose on time)',
    'Struggle: Eindspel', '(endgames?|end games?|eindspel|eindspelen|\mendings?\M|convert(ing)? (a |my |the )?(win|winning|advantage|position)|winning positions?|gewonnen stelling)',
    'Struggle: Geen Plan', '(no plan|without a plan|geen plan|\mplanning\M|strategy|strategie|middlegame|middle game|middenspel|positional|don''?t know what to do|do not know what to do|what to do next|weet niet wat)') $$;

create or replace function public._smm_budget_rx() returns text language sql immutable as $$
  select '(no money|geen geld|can''?t afford|cannot afford|cant afford|too expensive|te duur|no budget|geen budget|kan (het )?niet betalen|can''?t pay|cannot pay|cant pay|\mbroke\M|not in my budget|don''?t have (the )?money|dont have (the )?money|heb (het )?geld niet|no cash|student.{0,20}(money|budget|afford)|my parents (won''?t|wont|don''?t) pay)' $$;

-- one lead: the rule tags, merged with what the AI added (ai_tags), written into smm_leads.tags and the tag columns
create or replace function public._smm_auto_tags(p_lead uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.smm_leads; s jsonb; ins text; outs text; v_elo int; ph int := 1; st text[] := '{}'; bud boolean := false; summ text; snip text; ai jsonb;
  rx jsonb := public._smm_struggle_rx(); k text; m record; tg text[]; band text; paid boolean := false; nin int; nout int;
begin
  select * into l from public.smm_leads where id = p_lead;
  if not found then return null; end if;
  select settings into s from public.smm_workspaces where id = l.workspace_id;
  if coalesce((s ->> 'auto_tags')::boolean, true) is false then return jsonb_build_object('ok', false, 'error', 'off'); end if;
  select string_agg(body, E'\n'), count(*) into ins, nin from (select body from public.smm_messages where lead_id = p_lead and dir = 'in' order by at desc limit 200) x;
  select string_agg(body, E'\n'), count(*) into outs, nout from (select body from public.smm_messages where lead_id = p_lead and dir = 'out' order by at desc limit 200) x;
  ai := coalesce(l.ai_tags, '{}'::jsonb);
  -- rating: the newest message that names one, else what the AI read
  for m in select body from public.smm_messages where lead_id = p_lead and dir = 'in' order by at desc limit 200 loop
    v_elo := public._smm_elo_of(m.body); exit when v_elo is not null;
  end loop;
  if v_elo is null and (ai ->> 'elo') ~ '^\d{3,4}$' and (ai ->> 'elo')::int between 100 and 3200 then v_elo := (ai ->> 'elo')::int; end if;
  -- struggles and budget: their own words only
  if ins is not null then
    for k in select jsonb_object_keys(rx) loop
      if ins ~* (rx ->> k) then st := st || k; end if;
    end loop;
    bud := ins ~* public._smm_budget_rx();
    if array_length(st, 1) > 0 then
      select left(btrim(regexp_replace(body, '\s+', ' ', 'g')), 90) into snip from public.smm_messages m2 where m2.lead_id = p_lead and m2.dir = 'in'
        and exists (select 1 from jsonb_each_text(rx) r where m2.body ~* r.value) order by at desc limit 1;
    end if;
  end if;
  st := array(select distinct x from unnest(st || array(select 'Struggle: ' || y from jsonb_array_elements_text(coalesce(ai -> 'struggles', '[]'::jsonb)) y
    where y in ('Blunders', 'Opening', 'Tijdnood', 'Eindspel', 'Geen Plan'))) x order by 1);
  bud := bud or coalesce((ai ->> 'budget_no')::boolean, false);
  summ := nullif(btrim(coalesce(ai ->> 'summary', '')), '');
  if summ is null and array_length(st, 1) > 0 then
    summ := array_to_string(array(select replace(x, 'Struggle: ', '') from unnest(st) x), ', ') || coalesce(': “' || snip || '”', '');
  end if;
  -- the DM script phase: the furthest step the data shows
  if l.app_email is not null and (select kind from public.smm_workspaces where id = l.workspace_id) = 'owner' then
    begin paid := public._smm_app_of(l.app_email) ->> 'tier' in ('pro', 'vip'); exception when others then paid := false; end;
  end if;
  if nin > 0 and nout > 0 then ph := 2; end if;
  if outs ~* '(lanckrietchesstrainerhub|app\.html|[?&]inv=|/l/[a-z0-9-]+)' then ph := 3; end if;
  if l.app_email is not null or 'in_app' = any(coalesce(l.tags, '{}'))
     or exists (select 1 from public.lc126_invites v where v.lead_id = l.id and (v.opened_at is not null or v.claimed_at is not null)) then ph := 4; end if;
  if outs ~* '(/buy/(pro|vip)|try pro|\mpro (trial|plan|membership|member)|free trial|€ ?\d|\d ?€|per (month|year|week)|\msend pro\M|\mtype pro\M|\mreply pro\M|upgrade to pro)' then ph := greatest(ph, 5); end if;
  if l.outcome = 'won' or paid or coalesce(l.tags, '{}') && array['pro', 'vip'] then ph := 6; end if;
  band := public._smm_elo_band(v_elo);
  tg := array(select t from unnest(coalesce(l.tags, '{}')) t
    where t !~ '^Fase [1-6]: ' and t !~ '^ELO ' and t !~ '^Struggle: ' and t <> 'Geen budget / Kan niet betalen' and not (l.platform = 'facebook' and t = 'dm_ig'));
  tg := tg || public._smm_phase_name(ph) || st;
  if band is not null then tg := tg || band; end if;
  if bud then tg := tg || 'Geen budget / Kan niet betalen'::text; end if;
  if l.platform = 'facebook' and nout > 0 then tg := tg || 'dm_fb'::text; end if;
  tg := array(select distinct x from unnest(tg) x order by 1);
  update public.smm_leads set tags = tg, elo = v_elo, elo_band = band, phase = ph, struggles = st, struggle_summary = left(summ, 200), budget_no = bud, tagged_at = clock_timestamp()
    where id = p_lead;
  return jsonb_build_object('phase', ph, 'elo', v_elo, 'struggles', to_jsonb(st), 'budget_no', bud, 'summary', summ);
end $$;

-- live messages tag their lead at once (imports and syncs are tagged in bulk by the 10-minute job or the button)
create or replace function public._smm_tg_tags() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.origin, 'live') = 'live' then
    begin perform public._smm_auto_tags(new.lead_id); exception when others then raise warning 'smm tags: %', sqlerrm; end;
  end if;
  return new;
end $$;
drop trigger if exists smm_msg_zz_tags on public.smm_messages;
create trigger smm_msg_zz_tags after insert on public.smm_messages for each row execute function public._smm_tg_tags();

-- a workspace: every lead (p_all) or only those whose conversation changed since they were tagged
create or replace function public._smm_tag_ws(p_ws uuid, p_all boolean, p_limit int) returns jsonb language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from public.smm_leads where workspace_id = p_ws
      and (p_all or tagged_at is null or tagged_at < greatest(coalesce(last_in_at, '-infinity'), coalesce(last_out_at, '-infinity'), coalesce(updated_at, '-infinity'), coalesce(ai_tagged_at, '-infinity')))
      order by greatest(last_in_at, last_out_at, created_at) desc nulls last limit greatest(1, least(20000, coalesce(p_limit, 2000))) loop
    perform public._smm_auto_tags(r.id); n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'tagged', n, 'counts', public._smm_tag_counts(p_ws));
end $$;

create or replace function public._smm_tag_counts(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(t, c), '{}'::jsonb) from (select unnest(tags) t, count(*) c from public.smm_leads where workspace_id = p_ws group by 1) z
  where t ~ '^(Fase [1-6]: |ELO |Struggle: )' or t in ('Geen budget / Kan niet betalen', 'dm_fb') $$;

-- the button "Analyze & tag all leads" (the rules part; smm.js adds the AI part on the workspace's key)
create or replace function public.smm_tag_all(p_ws uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  perform public._smm_retag(p_ws);
  r := public._smm_tag_ws(p_ws, true, 20000);
  perform public._smm_log(p_ws, 'tag', null, 'Tagged ' || (r ->> 'tagged') || ' leads (phase, rating, budget, struggles)', jsonb_build_object('counts', r -> 'counts'));
  return r;
end $$;

create or replace function public.smm_tag_counts(p_ws uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true, 'counts', public._smm_tag_counts(p_ws),
    'ai_waiting', (select count(*) from public.smm_leads where workspace_id = p_ws and last_in_at is not null and (ai_tagged_at is null or ai_tagged_at < last_in_at)),
    'settings', (select jsonb_build_object('auto_tags', coalesce((settings ->> 'auto_tags')::boolean, true), 'ai_tags_auto', coalesce((settings ->> 'ai_tags_auto')::boolean, true),
        'ai_tags_daily', coalesce((settings ->> 'ai_tags_daily')::int, 40)) from public.smm_workspaces where id = p_ws));
end $$;

create or replace function public.smm_tag_settings_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb := '{}'::jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p ? 'auto_tags' then v := v || jsonb_build_object('auto_tags', coalesce((p ->> 'auto_tags')::boolean, true)); end if;
  if p ? 'ai_tags_auto' then v := v || jsonb_build_object('ai_tags_auto', coalesce((p ->> 'ai_tags_auto')::boolean, true)); end if;
  if p ? 'ai_tags_daily' then v := v || jsonb_build_object('ai_tags_daily', greatest(0, least(200, coalesce((p ->> 'ai_tags_daily')::int, 40)))); end if;
  update public.smm_workspaces set settings = settings || v where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'Tag settings saved', v);
  return jsonb_build_object('ok', true, 'settings', v);
end $$;

-- the AI's reading of one lead (service role, smm.js): only the allowed values are kept
create or replace function public._smm_ai_tags_set(p_lead uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare e int; st jsonb;
begin
  e := case when (p ->> 'elo') ~ '^\d{3,4}$' and (p ->> 'elo')::int between 100 and 3200 then (p ->> 'elo')::int end;
  st := coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(case when jsonb_typeof(p -> 'struggles') = 'array' then p -> 'struggles' else '[]'::jsonb end) x
    where x in ('Blunders', 'Opening', 'Tijdnood', 'Eindspel', 'Geen Plan')), '[]'::jsonb);
  update public.smm_leads set ai_tags = jsonb_build_object('elo', e, 'budget_no', coalesce((p ->> 'budget_no')::boolean, false), 'struggles', st,
      'summary', left(btrim(regexp_replace(coalesce(p ->> 'summary', ''), '\s+', ' ', 'g')), 160), 'at', now()), ai_tagged_at = clock_timestamp()
    where id = p_lead;
  return public._smm_auto_tags(p_lead);
end $$;

-- every 10 minutes: the leads whose conversation changed (imports, API syncs, app sends)
create or replace function public._smm_tag_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare w record; res jsonb := '[]'::jsonb;
begin
  for w in select id from public.smm_workspaces loop
    begin res := res || jsonb_build_object('ws', w.id, 'tagged', public._smm_tag_ws(w.id, false, 1000) -> 'tagged');
    exception when others then res := res || jsonb_build_object('ws', w.id, 'error', sqlerrm); end;
  end loop;
  return jsonb_build_object('ok', true, 'workspaces', res);
end $$;

-- ---------------- 3. AI drafts for a bulk update (service role, smm.js /smm/ai_drafts) ----------------
create or replace function public._smm_bulk_ai_new(p_ws uuid, p_uid uuid, p_name text, p_note text, p_leads uuid[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare bid uuid; nm text; fb text := public._smm_general_link('instagram'); ids uuid[];
begin
  if (select count(*) from public.smm_bulk where workspace_id = p_ws and created_at > now() - interval '1 day') >= 5 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  ids := array(select l.id from public.smm_leads l where l.workspace_id = p_ws and l.id = any(coalesce(p_leads, '{}')) limit 300);
  if coalesce(array_length(ids, 1), 0) = 0 then return jsonb_build_object('ok', false, 'error', 'no_leads'); end if;
  nm := coalesce(nullif(public._lc72_clean(p_name, 60), ''), 'AI update ' || to_char(now(), 'DD Mon'));
  insert into public.smm_bulk(workspace_id, created_by, name, template, fallback_url, filter)
    values (p_ws, p_uid, nm, left(coalesce(p_note, ''), 900), fb, jsonb_build_object('ai', true, 'leads', to_jsonb(ids))) returning id into bid;
  perform public._smm_log(p_ws, 'bulk', null, 'AI bulk update started: ' || nm || ' (' || array_length(ids, 1) || ' people)', jsonb_build_object('bulk', bid));
  return jsonb_build_object('ok', true, 'id', bid, 'people', array_length(ids, 1));
end $$;

-- the next people of an AI job without a draft yet
create or replace function public._smm_bulk_ai_todo(p_bulk uuid, p_n int) returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array(select x::uuid from public.smm_bulk b, jsonb_array_elements_text(b.filter -> 'leads') x
    where b.id = p_bulk and not exists (select 1 from public.smm_drafts d where d.bulk_id = p_bulk and d.lead_id = x::uuid)
      and not exists (select 1 from public.smm_bulk_skip k where k.bulk_id = p_bulk and k.lead_id = x::uuid)
    limit greatest(1, least(40, coalesce(p_n, 8)))), '{}') $$;


create or replace function public._smm_bulk_ai_skip(p_bulk uuid, p_lead uuid, p_why text) returns void language sql security definer set search_path = public as $$
  insert into public.smm_bulk_skip(bulk_id, lead_id, why) values (p_bulk, p_lead, left(coalesce(p_why, ''), 200)) on conflict do nothing $$;

-- one AI-written message as a bulk draft: {app_link} becomes the personal link (owner workspace) or the general link
create or replace function public._smm_bulk_ai_add(p_bulk uuid, p_lead uuid, p_text text) returns jsonb language plpgsql security definer set search_path = public as $$
declare b public.smm_bulk; l public.smm_leads; body text; d uuid; s jsonb;
begin
  select * into b from public.smm_bulk where id = p_bulk;
  select * into l from public.smm_leads where id = p_lead and workspace_id = b.workspace_id;
  if b.id is null or l.id is null or b.status in ('cancelled', 'done') then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  body := coalesce(p_text, '');
  if position('{app_link}' in body) = 0 then body := btrim(body) || ' {app_link}'; end if;
  if (select kind from public.smm_workspaces where id = b.workspace_id) is distinct from 'owner' then body := replace(body, '{app_link}', b.fallback_url); end if;
  body := public._smm_fill(b.workspace_id, l.id, body);
  begin
    insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason, stage, bulk_id)
      values (b.workspace_id, l.id, 'bulk', left(body, 1000), left('AI bulk: ' || b.name, 200), l.stage, b.id) returning id into d;
  exception when unique_violation then return jsonb_build_object('ok', true, 'duplicate', true); end;
  update public.smm_drafts set status = 'discarded', done_at = now(), reason = left(reason || ' (replaced by the bulk update)', 200)
    where lead_id = l.id and kind = 'follow_up' and status = 'pending';
  select settings into s from public.smm_workspaces where id = b.workspace_id;
  return jsonb_build_object('ok', true, 'draft', d, 'channel', public._smm_channel(s, l));
end $$;

-- ---------------- grants ----------------
do $$ declare f text; begin
  foreach f in array array['_smm_channel(jsonb, public.smm_leads)', '_smm_dm_tag(text)', '_smm_retag(uuid)', '_smm_elo_of(text)', '_smm_elo_band(int)', '_smm_phase_name(int)',
      '_smm_struggle_rx()', '_smm_budget_rx()', '_smm_auto_tags(uuid)', '_smm_tg_tags()', '_smm_tag_ws(uuid, boolean, int)', '_smm_tag_counts(uuid)', '_smm_ai_tags_set(uuid, jsonb)',
      '_smm_tag_tick()', '_smm_bulk_ai_new(uuid, uuid, text, text, uuid[])', '_smm_bulk_ai_todo(uuid, int)', '_smm_bulk_ai_skip(uuid, uuid, text)', '_smm_bulk_ai_add(uuid, uuid, text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['smm_tag_all(uuid)', 'smm_tag_counts(uuid)', 'smm_tag_settings_save(uuid, jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- ---------------- the 10-minute job, and the first run now ----------------
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc133-smm-tags';
    perform cron.schedule('lc133-smm-tags', '*/10 * * * *', 'select public._smm_tag_tick()');
  end if;
end $$;
do $$ declare w record; begin
  for w in select id from public.smm_workspaces loop perform public._smm_retag(w.id); perform public._smm_tag_ws(w.id, true, 20000); end loop;
end $$;
