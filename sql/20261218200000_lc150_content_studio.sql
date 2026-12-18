-- LC150 (build 9.115.0, asked by Kyenzo on 18 Dec 2026): the Content Studio for 1 to 5 reels a day.
-- 1. Every training-schedule snapshot is kept as history (lc150_plans): the DM road's snapshots (lc126_invites.plan, by a
--    trigger) and signed-in members (lc150_plan_put). The Studio shows "before vs now" from it: which Working Points are gone.
-- 2. lc150_queue (owner): the material for the three formats: schedules, proof (verified ratings from lc59_links, the proof
--    candidates of lc148_proof, the plan history), feedback (lc141_feedback). ONLY people whose content permission (lc141_consent)
--    is on are listed; a name comes back only when that person allows it (chess username or DM name); everything else is anonymous.
-- 3. lc150_mark (owner): "Mark as recorded" per item and format, so nothing is recorded twice.
-- 4. lc150_feedback_add (anon): the short feedback asked at the right moment in the app (problem / favourite feature, the
--    result they notice), with its own UNTICKED "you may read this in a video" box (quote_ok).
-- Nothing here is public: every table has RLS on and no grants; the owner's functions check _lc_require_admin().

-- ================= 1. feedback: the structured answer =================
alter table public.lc141_feedback add column if not exists problem text, add column if not exists result text,
  add column if not exists trigger text, add column if not exists quote_ok boolean not null default false;
do $c$ begin
  alter table public.lc141_feedback add constraint lc150_fb_len check (char_length(coalesce(problem, '')) <= 400 and char_length(coalesce(result, '')) <= 400);
exception when duplicate_object then null; end $c$;

create or replace function public.lc150_feedback_add(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tok text := null; n int; a text; b text; t text; rt int; id bigint;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if jsonb_typeof(coalesce(p, 'null'::jsonb)) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  a := left(btrim(regexp_replace(coalesce(p ->> 'problem', ''), '[\u0000-\u001f<>]', ' ', 'g')), 400);
  b := left(btrim(regexp_replace(coalesce(p ->> 'result', ''), '[\u0000-\u001f<>]', ' ', 'g')), 400);
  if char_length(a) < 3 and char_length(b) < 3 then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  t := coalesce(nullif(p ->> 'trigger', ''), 'ask');
  if t !~ '^[a-z_]{2,20}$' then t := 'ask'; end if;
  rt := case when (p ->> 'rating') ~ '^[1-5]$' then (p ->> 'rating')::int end;
  select count(*) into n from public.lc141_feedback where device = p_device and created_at > now() - interval '1 day';
  if n >= 5 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  insert into public.lc141_feedback (device, uid, token, problem, result, trigger, quote_ok, rating, feature)
  values (p_device, auth.uid(), tok, nullif(a, ''), nullif(b, ''), t, coalesce((p ->> 'quote_ok')::boolean, false), rt,
    nullif(left(regexp_replace(coalesce(p ->> 'feature', ''), '[^a-z0-9_-]', '', 'g'), 30), ''))
  returning lc141_feedback.id into id;
  return jsonb_build_object('ok', true, 'id', id);
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- ================= 2. the schedule history =================
create table if not exists public.lc150_plans (
  id bigserial primary key,
  who text not null,
  token text,
  uid uuid,
  device text,
  plan jsonb not null,
  wps text not null default '',
  at timestamptz not null default now()
);
create index if not exists lc150_plans_who on public.lc150_plans(who, at desc);
alter table public.lc150_plans enable row level security;
revoke all on public.lc150_plans from public, anon, authenticated;

-- the Working Points' letters of a snapshot, as a short key ("M,S")
create or replace function public._lc150_wps(p jsonb) returns text language sql immutable set search_path = public as $$
  select coalesce(string_agg(x ->> 'k', ',' order by o), '') from jsonb_array_elements(case when jsonb_typeof(p -> 'wps') = 'array' then p -> 'wps' else '[]'::jsonb end) with ordinality t(x, o) $$;

-- keep one snapshot a day per person, a new row as soon as the Working Points change; at most 40 per person
create or replace function public._lc150_keep(p_who text, p_token text, p_uid uuid, p_device text, p_plan jsonb) returns void language plpgsql security definer set search_path = public as $$
declare l public.lc150_plans; k text := public._lc150_wps(p_plan);
begin
  if p_plan is null or jsonb_typeof(p_plan) <> 'object' then return; end if;
  select * into l from public.lc150_plans where who = p_who order by at desc limit 1;
  if l.id is not null and l.at > now() - interval '20 hours' and l.wps = k then
    update public.lc150_plans set plan = p_plan, at = now(), uid = coalesce(p_uid, uid), device = coalesce(p_device, device) where id = l.id;
  else
    insert into public.lc150_plans (who, token, uid, device, plan, wps) values (p_who, p_token, p_uid, p_device, p_plan, k);
  end if;
  delete from public.lc150_plans where who = p_who and id not in (select id from public.lc150_plans where who = p_who order by at desc limit 40);
end $$;

create or replace function public._lc150_tg_plan() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.plan is not null and new.plan is distinct from old.plan then
    perform public._lc150_keep('t:' || new.token, new.token, new.claimed_uid, new.opened_device, new.plan);
  end if;
  return new;
end $$;
drop trigger if exists lc150_plan_hist on public.lc126_invites;
create trigger lc150_plan_hist after update of plan on public.lc126_invites for each row execute function public._lc150_tg_plan();

-- the snapshots that were already stored (once)
insert into public.lc150_plans (who, token, uid, device, plan, wps, at)
select 't:' || i.token, i.token, i.claimed_uid, i.opened_device, i.plan, public._lc150_wps(i.plan), coalesce(i.plan_snap_at, now())
from public.lc126_invites i
where i.plan is not null and not exists (select 1 from public.lc150_plans p where p.who = 't:' || i.token);

-- a signed-in member's schedule (the DM road already sends its own through lc147_plan_put)
create or replace function public.lc150_plan_put(p_device text, p_plan jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); tok text; w text; l timestamptz;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if jsonb_typeof(coalesce(p_plan, 'null'::jsonb)) <> 'object' or octet_length(p_plan::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select token into tok from public.lc126_invites where claimed_uid = u order by claimed_at desc nulls last limit 1;
  w := case when tok is not null then 't:' || tok else 'u:' || u::text end;
  select max(at) into l from public.lc150_plans where who = w;
  if l is not null and l > now() - interval '2 minutes' then return jsonb_build_object('ok', true, 'saved', false); end if;
  perform public._lc150_keep(w, tok, u, case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then p_device end, p_plan);
  return jsonb_build_object('ok', true, 'saved', true);
end $$;

-- ================= 3. permission and names =================
create or replace function public._lc150_consent(p_uid uuid, p_token text, p_device text) returns public.lc141_consent language sql stable security definer set search_path = public as $$
  select c.* from public.lc141_consent c
  where (p_device is not null and c.device = p_device) or (p_uid is not null and c.uid = p_uid) or (p_token is not null and c.token = p_token)
  order by c.updated_at desc nulls last limit 1 $$;

-- the names a person ALLOWS right now: {chess, dm}; empty when they did not switch it on
create or replace function public._lc150_names(c public.lc141_consent, p_chess text, p_dm text) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'chess', case when coalesce(c.master, false) and coalesce(c.username, false) and coalesce(p_chess, '') ~ '^[A-Za-z0-9_-]{2,30}$' then p_chess end,
    'dm', case when coalesce(c.master, false) and coalesce(c.dm_name, false) and btrim(coalesce(p_dm, '')) <> '' then left(btrim(regexp_replace(p_dm, '[<>]', '', 'g')), 30) end)) $$;

create or replace function public._lc150_tier(p_uid uuid, p_token text) returns text language sql stable security definer set search_path = public as $$
  select coalesce(public._lc147_buyer(public._lc147_email(p_uid, p_token)), 'Free') $$;

-- ================= 4. recorded =================
create table if not exists public.lc150_recorded (
  ref text primary key check (char_length(ref) <= 80),
  formats text[] not null default '{}',
  at timestamptz not null default now()
);
alter table public.lc150_recorded enable row level security;
revoke all on public.lc150_recorded from public, anon, authenticated;

create or replace function public.lc150_mark(p_ref text, p_format text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare f text := lower(coalesce(p_format, ''));
begin
  perform public._lc_require_admin();
  if coalesce(p_ref, '') !~ '^[a-z]:[A-Za-z0-9:_-]{1,78}$' or f not in ('schedule', 'proof', 'future', 'feedback', 'board') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if coalesce(p_on, true) then
    insert into public.lc150_recorded (ref, formats) values (p_ref, array[f])
    on conflict (ref) do update set formats = (select array_agg(distinct x) from unnest(lc150_recorded.formats || array[f]) x), at = now();
  else
    update public.lc150_recorded set formats = array_remove(formats, f) where ref = p_ref;
    delete from public.lc150_recorded where ref = p_ref and cardinality(formats) = 0;
  end if;
  return jsonb_build_object('ok', true, 'formats', coalesce((select to_jsonb(formats) from public.lc150_recorded where ref = p_ref), '[]'::jsonb));
end $$;

-- ================= 5. the queue =================
create or replace function public.lc150_queue() returns jsonb language plpgsql security definer set search_path = public as $$
declare sch jsonb := '[]'::jsonb; prf jsonb := '[]'::jsonb; fbk jsonb := '[]'::jsonb; r record; c public.lc141_consent;
  hs int := 0; hp int := 0; hf int := 0; inv public.lc126_invites; lk record; first jsonb; last jsonb; n int; rec jsonb; fat timestamptz;
begin
  perform public._lc_require_admin();
  -- schedules: the newest snapshot per person
  for r in select distinct on (who) * from public.lc150_plans order by who, at desc loop
    exit when jsonb_array_length(sch) >= 200;
    inv := null; if r.token is not null then select * into inv from public.lc126_invites where token = r.token; end if;
    c := public._lc150_consent(coalesce(r.uid, inv.claimed_uid), r.token, coalesce(r.device, inv.opened_device));
    if c.device is null or not c.master or not c.game then hs := hs + 1; continue; end if;
    select plan, at, count(*) over () into first, fat, n from public.lc150_plans where who = r.who order by at asc limit 1;
    lk := null; select * into lk from public.lc59_links where user_id = coalesce(r.uid, inv.claimed_uid) order by last_at desc nulls last limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = 'p:' || r.who;
    sch := sch || jsonb_build_array(jsonb_build_object(
      'ref', 'p:' || r.who, 'at', r.at, 'plan', r.plan, 'first', case when n > 1 then first end, 'first_at', case when n > 1 then fat end, 'snaps', n,
      'names', public._lc150_names(c, coalesce(lk.uname, inv.username), inv.name),
      'rating', coalesce(lk.last_rating, (r.plan #>> '{est,est}')::int), 'site', coalesce(lk.site, inv.site),
      'tier', public._lc150_tier(coalesce(r.uid, inv.claimed_uid), r.token), 'recorded', coalesce(rec, '[]'::jsonb)));
  end loop;
  -- proof: verified ratings (start -> now), proof candidates, the plan history
  for r in
    select u.uid, max(u.token) as token from (
      select user_id as uid, null::text as token from public.lc59_links where start_rating > 0 and last_rating > 0
      union all select uid, token from public.lc148_proof where status is distinct from 'rejected' and uid is not null
    ) u group by u.uid
  loop
    exit when jsonb_array_length(prf) >= 200;
    c := public._lc150_consent(r.uid, r.token, null);
    if c.device is null or not c.master then hp := hp + 1; continue; end if;
    lk := null; select * into lk from public.lc59_links where user_id = r.uid and start_rating > 0 and last_rating > 0
      order by (last_rating - start_rating) desc limit 1;
    inv := null; select * into inv from public.lc126_invites where claimed_uid = r.uid order by claimed_at desc nulls last limit 1;
    first := null; last := null;
    select plan into first from public.lc150_plans where uid = r.uid or (inv.token is not null and who = 't:' || inv.token) order by at asc limit 1;
    select plan into last from public.lc150_plans where uid = r.uid or (inv.token is not null and who = 't:' || inv.token) order by at desc limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = 'u:' || r.uid::text;
    prf := prf || jsonb_build_array(jsonb_build_object(
      'ref', 'u:' || r.uid::text, 'start', lk.start_rating, 'now', lk.last_rating, 'peak', lk.peak_rating, 'site', lk.site,
      'days', case when lk.linked_at is not null then greatest(1, extract(day from now() - lk.linked_at)::int + 1) end,
      'since', lk.linked_at, 'tier', public._lc150_tier(r.uid, inv.token),
      'proofs', coalesce((select jsonb_agg(jsonb_build_object('kind', p.kind, 'start', p.start_r, 'peak', p.peak_r, 'days', p.days, 'body', p.body, 'status', p.status, 'at', p.created_at) order by p.created_at desc)
        from public.lc148_proof p where p.uid = r.uid and p.status is distinct from 'rejected'), '[]'::jsonb),
      'first', first, 'last', case when first is distinct from last then last end,
      'names', public._lc150_names(c, lk.uname, inv.name), 'recorded', coalesce(rec, '[]'::jsonb)));
  end loop;
  -- feedback: only what they let Kyenzo read out (the box in the app) or, for the older form, the feedback permission
  for r in select f.* from public.lc141_feedback f order by f.created_at desc limit 400 loop
    exit when jsonb_array_length(fbk) >= 200;
    if coalesce(btrim(coalesce(r.result, '') || coalesce(r.problem, '') || coalesce(r.praise, '')), '') = '' then continue; end if;
    c := public._lc150_consent(r.uid, r.token, r.device);
    if c.device is null or not c.master or not (r.quote_ok or (c.feedback and r.trigger is null)) then hf := hf + 1; continue; end if;
    inv := null; if r.token is not null then select * into inv from public.lc126_invites where token = r.token; end if;
    lk := null; select * into lk from public.lc59_links where user_id = coalesce(r.uid, inv.claimed_uid) order by last_at desc nulls last limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = 'f:' || r.id::text;
    fbk := fbk || jsonb_build_array(jsonb_build_object(
      'ref', 'f:' || r.id::text, 'at', r.created_at, 'problem', r.problem, 'result', r.result, 'praise', r.praise, 'improve', r.improve,
      'rating', r.rating, 'feature', r.feature, 'trigger', r.trigger, 'quote_ok', r.quote_ok,
      'elo', lk.last_rating, 'start', lk.start_rating, 'tier', public._lc150_tier(coalesce(r.uid, inv.claimed_uid), r.token),
      'names', public._lc150_names(c, coalesce(lk.uname, inv.username), inv.name), 'recorded', coalesce(rec, '[]'::jsonb)));
  end loop;
  return jsonb_build_object('ok', true, 'schedules', sch, 'proof', prf, 'feedback', fbk,
    'hidden', jsonb_build_object('schedules', hs, 'proof', hp, 'feedback', hf), 'at', now());
end $$;

-- one person's schedule history (up to 12 snapshots, oldest first)
create or replace function public.lc150_history(p_ref text) returns jsonb language plpgsql security definer set search_path = public as $$
declare w text; c public.lc141_consent; r public.lc150_plans;
begin
  perform public._lc_require_admin();
  if coalesce(p_ref, '') !~ '^[pu]:' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p_ref like 'p:%' then w := substr(p_ref, 3);
    select * into r from public.lc150_plans where who = w order by at desc limit 1;
  else
    select * into r from public.lc150_plans where uid = substr(p_ref, 3)::uuid order by at desc limit 1; w := r.who;
  end if;
  if r.id is null then return jsonb_build_object('ok', true, 'items', '[]'::jsonb); end if;
  c := public._lc150_consent(r.uid, r.token, r.device);
  if c.device is null or not c.master then return jsonb_build_object('ok', false, 'error', 'no_permission'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(jsonb_build_object('at', x.at, 'plan', x.plan) order by x.at)
    from (select * from public.lc150_plans where who = w order by at desc limit 12) x), '[]'::jsonb));
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- ================= grants =================
revoke all on function public._lc150_wps(jsonb), public._lc150_keep(text, text, uuid, text, jsonb), public._lc150_tg_plan(),
  public._lc150_consent(uuid, text, text), public._lc150_names(public.lc141_consent, text, text), public._lc150_tier(uuid, text) from public, anon, authenticated;
revoke all on function public.lc150_feedback_add(text, text, jsonb), public.lc150_plan_put(text, jsonb), public.lc150_mark(text, text, boolean),
  public.lc150_queue(), public.lc150_history(text) from public;
grant execute on function public.lc150_feedback_add(text, text, jsonb) to anon, authenticated;
revoke execute on function public.lc150_plan_put(text, jsonb), public.lc150_mark(text, text, boolean), public.lc150_queue(), public.lc150_history(text) from anon;
grant execute on function public.lc150_plan_put(text, jsonb), public.lc150_mark(text, text, boolean), public.lc150_queue(), public.lc150_history(text) to authenticated;
