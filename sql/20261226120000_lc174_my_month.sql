-- LC174 (9.129.0, asked by Kyenzo on 24 Dec 2026: "hoe zorgen we dat iemand na deze maand een jaar zal kopen"): your month of Pro (#my-month).
--   One goal, four weeks of small steps, and the player's own numbers from before the start next to the numbers of now. The page is made on the device
--   (lc174.js, from the games of LC119); here is what must follow the account: when the month began and ends, the goal, the ticks and the two sets of numbers.
--   lc174_get() / lc174_put(p): the member's own row, signed in only. lc174_admin(): Kyenzo sees who is in a month of Pro, what they want and how it goes,
--   so he can write to somebody before the month is over. lc174_tick(): three messages at most in the first month (no goal yet, halfway, the numbers are ready).
-- Additive: one new table without grants. May run more than once.

create table if not exists public.lc174_months (
  uid uuid primary key, started_at timestamptz not null default now(),
  goal text not null default '' check (goal in ('', 'blunder', 'opening', 'plan', 'endgame')),
  done jsonb not null default '{}'::jsonb,        -- {"1a": "2026-12-26"}: week and step -> the day it was ticked
  base jsonb, cur jsonb,                          -- {"n": games, "err": mistakes per game, "acc": accuracy, "elo": rating}: before the start, and now
  told jsonb not null default '{}'::jsonb,        -- which of the three messages went out
  opened_at timestamptz, updated_at timestamptz not null default now());
alter table public.lc174_months enable row level security;
revoke all on public.lc174_months from public, anon, authenticated;

-- since when this address has Pro without a gap, until when, and what kind of month it is. null = no Pro now
create or replace function public._lc174_span(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); l record; x record; s timestamptz; a jsonb; k text := 'month'; en timestamptz; f boolean := true; ren boolean := false; pl text; y boolean;
begin
  if e = '' then return null; end if;
  select * into l from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and coalesce(status, 'active') = 'active' and (expires_at is null or expires_at > now())
    order by expires_at desc nulls first limit 1;
  if not found then return null; end if;
  s := l.created_at; en := l.expires_at;
  for x in select created_at, expires_at from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and created_at < s order by created_at desc loop
    exit when x.expires_at is not null and x.expires_at < s - interval '3 days';
    s := x.created_at;
  end loop;
  begin a := public._lc155_after(e); exception when others then a := null; end;
  -- a yearly plan or a monthly one: from the sale; without a sale (Payment Link, gift, given) from how long the licence runs
  begin execute 'select plan from arena.lc34_pro_sales where license_key is not null and upper(license_key) = upper($1) order by created desc nulls last limit 1' into pl using l.license_key; exception when others then pl := null; end;
  y := case when pl is not null then pl = 'yearly' else en is null or en > now() + interval '62 days' or (l.source <> 'stripe' and en > l.created_at + interval '100 days') end;
  if a is not null and (a ->> 'in_trial')::boolean is true then k := 'trial'; en := coalesce((a ->> 'month_ends')::timestamptz, en); ren := true;
  elsif y then k := 'year'; f := false;
  else
    ren := l.source in ('stripe', 'payment_link');
    if a is not null and (a ->> 'month_ends')::timestamptz > now() then en := (a ->> 'month_ends')::timestamptz; end if;
    if l.source = 'gift' then k := 'gift'; elsif exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'lc172_given') and exists (select 1 from public.lc172_given g where g.license_key = l.license_key) then k := 'given'; end if;
  end if;
  if k <> 'year' and now() > s + interval '38 days' then f := false; end if;      -- a second month (seven free days and a month = 38)
  return jsonb_build_object('kind', k, 'start', s, 'end', en, 'first', f, 'renews', ren, 'vip', l.tier = 3);
end $$;

-- only numbers, inside sane bounds
create or replace function public._lc174_num(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare r jsonb := '{}'::jsonb; k text; v numeric;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return null; end if;
  foreach k in array array['n', 'err', 'acc', 'elo'] loop
    if jsonb_typeof(p -> k) = 'number' then v := (p ->> k)::numeric;
      if (k = 'n' and v between 0 and 5000) or (k = 'err' and v between 0 and 60) or (k = 'acc' and v between 0 and 100) or (k = 'elo' and v between 100 and 4000) then r := r || jsonb_build_object(k, round(v, 1)); end if; end if;
  end loop;
  return case when r = '{}'::jsonb then null else r end;
end $$;

create or replace function public.lc174_get() returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); s jsonb; m public.lc174_months;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signed_out'); end if;
  s := public._lc174_span(public._lc26_email());
  select * into m from public.lc174_months where uid = u;
  if s is null then return jsonb_build_object('ok', true, 'span', null, 'goal', coalesce(m.goal, ''), 'done', coalesce(m.done, '{}'::jsonb), 'base', m.base, 'cur', m.cur); end if;
  if m.uid is null then insert into public.lc174_months (uid, started_at) values (u, (s ->> 'start')::timestamptz) on conflict (uid) do nothing; select * into m from public.lc174_months where uid = u;
  elsif m.started_at < (s ->> 'start')::timestamptz - interval '1 day' then   -- they stopped, and came back: a new month starts clean
    update public.lc174_months set started_at = (s ->> 'start')::timestamptz, goal = '', done = '{}'::jsonb, base = null, cur = null, told = '{}'::jsonb, updated_at = now() where uid = u returning * into m; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'span', s, 'goal', m.goal, 'done', m.done, 'base', m.base, 'cur', m.cur);
end $$;

create or replace function public.lc174_put(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); m public.lc174_months; d jsonb := '{}'::jsonb; k text; v text; g text;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into m from public.lc174_months where uid = u for update;
  if m.uid is null then return jsonb_build_object('ok', false, 'error', 'no_month'); end if;
  g := coalesce(p ->> 'goal', m.goal); if g not in ('', 'blunder', 'opening', 'plan', 'endgame') then return jsonb_build_object('ok', false, 'error', 'goal'); end if;
  if jsonb_typeof(p -> 'done') = 'object' then
    for k, v in select key, value from jsonb_each_text(p -> 'done') limit 80 loop if k ~ '^[a-z0-9]{1,12}$' and v ~ '^\d{4}-\d{2}-\d{2}$' then d := d || jsonb_build_object(k, v); end if; end loop;
  else d := m.done; end if;
  update public.lc174_months set goal = g, done = d, base = coalesce(m.base, public._lc174_num(p -> 'base')), cur = coalesce(public._lc174_num(p -> 'cur'), m.cur),
    opened_at = coalesce(m.opened_at, now()), updated_at = now() where uid = u returning * into m;
  return jsonb_build_object('ok', true, 'goal', m.goal, 'done', m.done, 'base', m.base, 'cur', m.cur);
end $$;

-- Kyenzo: who has Pro now, how far the month is, the goal, the numbers. The month that ends first stands on top
create or replace function public.lc174_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  perform public._lc_require_admin();
  select coalesce(jsonb_agg(x order by x ->> 'end' nulls last), '[]'::jsonb) into r from (
    select jsonb_build_object('uid', u.id, 'email', q.e, 'name', coalesce(nullif(k.uname, ''), split_part(q.e, '@', 1)), 'site', k.site) || q.s
      || jsonb_build_object('goal', coalesce(m.goal, ''), 'ticks', (select count(*) from jsonb_object_keys(coalesce(m.done, '{}'::jsonb))), 'base', m.base, 'cur', m.cur, 'seen', u.last_sign_in_at, 'opened', m.opened_at) as x
    from (select e, public._lc174_span(e) as s from (select distinct lower(email) as e from public.licenses where tier >= 2 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now()) and email is not null) y) q
    left join auth.users u on lower(u.email) = q.e
    left join public.lc174_months m on m.uid = u.id
    left join lateral (select l.uname, l.site from public.lc59_links l where l.user_id = u.id limit 1) k on true
    where q.s is not null and q.e <> 'lanckrietchess@gmail.com' limit 300) z;
  return jsonb_build_object('ok', true, 'now', now(), 'rows', r);
end $$;

-- once a day: three short messages in the first month, never two in three days, never to somebody whose month is over
create or replace function public.lc174_tick() returns int language plpgsql security definer set search_path = public as $$
declare r record; s jsonb; d numeric; left_ numeric; k text; b text; n int := 0; w text; m public.lc174_months;
begin
  for r in select u.id, u.email from auth.users u where exists (select 1 from public.licenses l where lower(l.email) = lower(u.email) and l.tier >= 2 and coalesce(l.revoked, false) = false and l.expires_at > now()) and lower(u.email) <> 'lanckrietchess@gmail.com' limit 2000 loop
    s := public._lc174_span(r.email); continue when s is null or (s ->> 'first')::boolean is not true or s ->> 'end' is null;
    insert into public.lc174_months (uid, started_at) values (r.id, (s ->> 'start')::timestamptz) on conflict (uid) do nothing;
    select * into m from public.lc174_months where uid = r.id;
    d := extract(epoch from now() - (s ->> 'start')::timestamptz) / 86400; left_ := extract(epoch from (s ->> 'end')::timestamptz - now()) / 86400;
    w := case m.goal when 'blunder' then 'give fewer games away' when 'opening' then 'an opening you trust' when 'plan' then 'a plan in the middlegame' when 'endgame' then 'win your won games' else '' end;
    k := case when left_ between 3 and 7 and d >= 14 then 'ready' when d between 13 and 18 and left_ > 9 then 'half' when d between 2 and 6 and m.goal = '' then 'goal' end;
    continue when k is null or m.told ? k or exists (select 1 from jsonb_each_text(m.told) t where t.value::date > current_date - 3);
    b := case k when 'goal' then 'Hey! You have Pro now, so let''s make it count. Pick ONE goal for this month, it takes 10 seconds. I give you a small plan per week, and at the end you see your own numbers: before and after.'
      when 'half' then 'Hey! You are halfway through your month of Pro.' || case when w <> '' then ' Your goal: ' || w || '.' else '' end || ' How is it going? Open your month to see your numbers so far. Stuck somewhere? Just answer here, I read everything.'
      else 'Hey! Your first month of Pro is almost done. Your own numbers are ready: before and after.' || case when w <> '' then ' Your goal was: ' || w || '.' else '' end || ' Have a look, and tell me what changed the most.' end;
    update public.lc174_months set told = told || jsonb_build_object(k, current_date::text) where uid = r.id;
    perform public._lc171_tell(r.id, r.email, '', case k when 'goal' then 'One goal for your month of Pro' when 'half' then 'Halfway through your month of Pro' else 'Your month of Pro: before and after' end, b,
      case k when 'goal' then 'Pick my goal' when 'half' then 'Open my month' else 'See my numbers' end, '#my-month');
    n := n + 1;
  end loop;
  -- the row of an account that is gone keeps nothing of the person
  update public.lc174_months x set goal = '', done = '{}'::jsonb, base = null, cur = null, told = '{}'::jsonb where (x.goal <> '' or x.done <> '{}'::jsonb or x.base is not null or x.cur is not null) and not exists (select 1 from auth.users u where u.id = x.uid);
  return n;
end $$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname ~ '^_?lc174_' loop
    execute 'revoke all on function ' || r.sig || ' from public, anon, authenticated';
    if r.proname in ('lc174_get', 'lc174_put', 'lc174_admin') then execute 'grant execute on function ' || r.sig || ' to authenticated'; end if;
  end loop;
end $g$;
do $c$ begin perform cron.schedule('lc174-month', '11 16 * * *', 'select public.lc174_tick()'); exception when others then raise notice 'cron: %', sqlerrm; end $c$;
