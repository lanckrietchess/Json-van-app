-- LC197 (9.138.0, asked by Kyenzo on 26 Dec 2026): his overview, and friends who started in the same week.
--   lc197_people    one row per device: first and last day, how many days, the country Cloudflare names, which pages it opened last on which day. No page history, no location
--                   finer than the country. Not for him, his testers or a preview. Goes away when somebody closes the account
--   lc197_overview  who trained this week (three times is the norm), groups per week of arrival, where people are, what nobody opens, does training work,
--                   who needs a nudge, a logbook per sale, what people asked for, how full the database is
--   lc197_fix       a remark becomes "working on it" or "fixed", and then the person hears it in the chat
--   lc197_day       every morning: on the 1st the month on one page by mail, and a warning when the database passes 350 MB (500 MB is free)
--   lc197_mates     members who started in the same week as you, to make a friend
-- Run after LC188 and LC191. May run twice. Tests: python3 tests/lc197_sql.test.py

-- ---------------------------------------------------------------- 1. a day, a country, a page
create table if not exists public.lc197_people (
  aid text primary key check (aid ~ '^[A-Za-z0-9_-]{8,64}$'), uid uuid, country text not null default '' check (country ~ '^([A-Z]{2})?$'),
  first_day date not null, last_day date not null, days int not null default 1, opened jsonb not null default '{}'::jsonb);
create index if not exists lc197_people_last on public.lc197_people (last_day);
create index if not exists lc197_people_uid on public.lc197_people (uid) where uid is not null;
create table if not exists public.lc197_costs (id bigserial primary key, name text not null check (char_length(name) between 1 and 60), cents int not null check (cents between 0 and 10000000),
  every text not null default 'month' check (every in ('month', 'year', 'once')), from_day date not null default current_date, to_day date);
create table if not exists public.lc197_sent (k text primary key, at timestamptz not null default now(), body text not null default '');
alter table public.lc197_people enable row level security;
alter table public.lc197_costs enable row level security;
alter table public.lc197_sent enable row level security;
revoke all on table public.lc197_people, public.lc197_costs, public.lc197_sent from public, anon, authenticated;
insert into public.lc164_list (tbl, col, k, acct) values ('lc197_people', 'uid', 'u', ''), ('lc197_people', 'aid', 'd', 'uid') on conflict do nothing;
alter table public.lc141_feedback add column if not exists state text not null default '';
alter table public.lc141_feedback add column if not exists state_at timestamptz;

create or replace function public._lc197_today() returns date language sql stable set search_path = public as $$ select (now() at time zone 'Europe/Brussels')::date $$;
-- a page is on the screen (the app calls this once per page and day)
create or replace function public.lc197_seen(p_device text, p_pages text[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := public._lc197_today(); c text := public._lc191_country(); o jsonb; k text; f date;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'device'); end if;
  if exists (select 1 from public.lc94_excluded where aid = p_device) then return jsonb_build_object('ok', true, 'skip', true); end if;
  if auth.uid() is not null and exists (select 1 from auth.users u where u.id = auth.uid() and public._lc139_admin_email(u.email)) then return jsonb_build_object('ok', true, 'skip', true); end if;
  if not public.lc7_rate_ok('lc197_seen', p_device, 60, interval '1 day') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  if c in ('XX', 'T1') then c := ''; end if;
  select coalesce(opened, '{}'::jsonb) into o from public.lc197_people where aid = p_device; o := coalesce(o, '{}'::jsonb);
  foreach k in array coalesce(p_pages[1:12], '{}') loop
    if k ~ '^[a-z][a-z0-9-]{1,23}$' and (o ? k or (select count(*) from jsonb_object_keys(o)) < 60) then o := o || jsonb_build_object(k, to_char(d, 'YYYY-MM-DD')); end if;
  end loop;
  select least(d, min(t)::date) into f from public.lc94_funnel where aid = p_device;
  insert into public.lc197_people (aid, uid, country, first_day, last_day, opened) values (p_device, auth.uid(), c, coalesce(f, d), d, o)
    on conflict (aid) do update set uid = coalesce(excluded.uid, lc197_people.uid), country = case when excluded.country <> '' then excluded.country else lc197_people.country end,
      days = lc197_people.days + (lc197_people.last_day < d)::int, last_day = d, opened = o;
  return jsonb_build_object('ok', true);
end $$;
-- who came before this existed: the first and the last step of the funnel
insert into public.lc197_people (aid, first_day, last_day, days)
  select f.aid, min(f.t)::date, max(f.t)::date, count(distinct f.t::date) from public.lc94_funnel f
  where f.aid ~ '^[A-Za-z0-9_-]{8,64}$' and not exists (select 1 from public.lc94_excluded x where x.aid = f.aid) group by f.aid on conflict do nothing;

-- ---------------------------------------------------------------- 2. his page
create or replace function public._lc197_out(p_who text) returns boolean language sql stable security definer set search_path = public as $$   -- his own days never count
  select case when p_who like 'd:%' then exists (select 1 from public.lc94_excluded where aid = substr(p_who, 3)) when p_who like 'u:%' then exists (select 1 from auth.users u where 'u:' || u.id = p_who and public._lc139_admin_email(u.email)) else false end $$;
create or replace function public._lc197_db() returns bigint language sql stable security definer set search_path = public as $$ select pg_database_size(current_database()) $$;
create or replace function public._lc197_weeks(p_n int) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('w', to_char(w, 'YYYY-MM-DD'), 'trained', coalesce(t, 0), 'three', coalesce(h, 0)) order by w), '[]'::jsonb) from (
    select g::date w, (select count(*) from (select who, count(distinct day) n from public.lc188_days where date_trunc('week', day)::date = g::date and not public._lc197_out(who) group by who) x) t,
      (select count(*) from (select who, count(distinct day) n from public.lc188_days where date_trunc('week', day)::date = g::date and not public._lc197_out(who) group by who) x where n >= 3) h
    from generate_series(date_trunc('week', public._lc197_today()) - make_interval(weeks => p_n - 1), date_trunc('week', public._lc197_today()), interval '1 week') g) q $$;
-- every sale with where it came from, the last thing that was said before it and how long it took
create or replace function public._lc197_sales(p_days int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  return coalesce((select jsonb_agg(jsonb_build_object('at', s.at, 'what', s.product, 'cents', s.cents, 'status', s.status, 'who', coalesce(nullif(split_part(mb.name, ' ', 1), 'Member'), left(s.email, 2) || '…'),
      'src', nullif(coalesce(nullif(a.code, ''), nullif(a.utm_source, ''), nullif(a.ref, ''), fs.src, ''), ''), 'days', greatest(0, s.at::date - coalesce(fs.t, a.first_at, u.created_at)::date),
      'said', left(regexp_replace(coalesce(lm.body, ''), '\s+', ' ', 'g'), 140), 'said_at', lm.created_at, 'auto', lm.kind = 'auto') order by s.at desc)
    from (select * from public._lc151_payments() x where x.at > now() - make_interval(days => p_days) and not public._lc139_admin_email(x.email) order by x.at desc limit 80) s
    left join auth.users u on lower(u.email) = s.email and s.email <> ''
    left join public.lc65_members mb on mb.user_id = u.id
    left join lateral (select * from public.lc73_attrib t where t.user_id = u.id limit 1) a on true
    left join lateral (select f.src, f.t from public.lc94_funnel f where f.aid = coalesce(nullif(s.device, ''), nullif(a.device, ''), (select aid from public.lc197_people p where p.uid = u.id order by first_day limit 1)) order by f.t limit 1) fs on true
    left join lateral (select m.body, m.created_at, m.kind from public.lc72_msgs m where m.user_id = u.id and m.from_owner and m.created_at < s.at order by m.id desc limit 1) lm on true), '[]'::jsonb);
end $$;
-- does training work? the change on Chess.com or Lichess of members who trained six days or more, next to those who did not
create or replace function public._lc197_works() returns jsonb language sql stable security definer set search_path = public as $$
  with l as (select l.last_rating - l.start_rating g, (select count(distinct day) from public.lc188_days d where d.uid = l.user_id) n from public.lc59_links l where l.linked_at < now() - interval '14 days' and not public._lc139_admin_email(l.email))
  select jsonb_build_object('yes', (select jsonb_build_object('n', count(*), 'gain', round(avg(g))) from l where n >= 6), 'no', (select jsonb_build_object('n', count(*), 'gain', round(avg(g))) from l where n < 6)) $$;
create or replace function public.lc197_overview() returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := public._lc197_today(); act int;
begin
  perform public._lc_require_admin();
  select count(*) into act from public.lc197_people where last_day > d - 60;
  return jsonb_build_object('ok', true, 'today', d, 'weeks', public._lc197_weeks(8),
    'now', (select jsonb_build_object('today', count(*) filter (where last_day = d), 'week', count(*) filter (where last_day > d - 7), 'month', count(*) filter (where last_day > d - 30), 'new', count(*) filter (where first_day > d - 7), 'all', count(*)) from public.lc197_people),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('c', country, 'n', n, 'a', a) order by n desc), '[]'::jsonb) from (select country, count(*) n, count(*) filter (where last_day > d - 7) a from public.lc197_people where country <> '' and last_day > d - 90 group by country) x),
    'groups', (select coalesce(jsonb_agg(jsonb_build_object('w', w, 'n', n, 'signed', s, 'd1', d1, 'd7', d7, 'd30', d30, 'three', t) order by w desc), '[]'::jsonb) from (
      select date_trunc('week', p.first_day)::date w, count(*) n, count(*) filter (where p.uid is not null) s, count(*) filter (where p.last_day > p.first_day) d1, count(*) filter (where p.last_day >= p.first_day + 7) d7, count(*) filter (where p.last_day >= p.first_day + 30) d30,
        count(*) filter (where exists (select 1 from public.lc188_days x where (x.uid = p.uid or x.device = p.aid) group by date_trunc('week', x.day) having count(distinct x.day) >= 3)) t
      from public.lc197_people p where p.first_day > d - 63 group by 1) g),
    'pages', jsonb_build_object('people', act, 'since', (select min(v) from public.lc197_people, jsonb_each_text(opened) e(k, v)), 'list', (select coalesce(jsonb_agg(jsonb_build_object('p', k, 'n', n) order by n), '[]'::jsonb) from (
      select e.k, count(*) n from public.lc197_people p, jsonb_each_text(p.opened) e(k, v) where e.v::date > d - 60 group by e.k) x)),
    'works', public._lc197_works(), 'sales', public._lc197_sales(120),
    'nudge', (select coalesce(jsonb_agg(row_to_json(x)::jsonb), '[]'::jsonb) from (
      select u.id uid, coalesce(nullif(split_part(btrim(m.name), ' ', 1), 'Member'), '') "name", public._lc153_tier(u.id) tier, y.last "last", (select count(distinct day) from public.lc188_days t where t.uid = u.id and t.day > d - 28) n,
        (select w.cost from public.lc188_weeks w where w.uid = u.id order by w.week desc limit 1) cost, (select w.goal from public.lc188_weeks w where w.uid = u.id order by w.week desc limit 1) goal
      from (select uid, max(last_day) "last" from public.lc197_people where uid is not null group by uid) y join auth.users u on u.id = y.uid left join public.lc65_members m on m.user_id = u.id
      where y.last between d - 45 and d - 5 and not public._lc139_admin_email(u.email)
        and not exists (select 1 from public.lc72_msgs t where t.user_id = u.id and t.from_owner and t.kind <> 'auto' and t.created_at > now() - interval '7 days')
      order by (public._lc153_tier(u.id) in ('vip', 'pro')) desc, y.last desc limit 25) x),
    'asked', (select coalesce(jsonb_agg(row_to_json(x)::jsonb), '[]'::jsonb) from (
      select f.id, f.created_at "at", f.rating, f.state, f.feature, btrim(concat_ws(E'\n', nullif(f.improve, ''), nullif(f.help, ''), nullif(f.content, ''), nullif(f.praise, ''))) "text", (f.uid is not null or f.token is not null) can_tell,
        coalesce(nullif(split_part(btrim(m.name), ' ', 1), 'Member'), nullif(i.name, ''), nullif(i.username, ''), 'Somebody') who
      from public.lc141_feedback f left join public.lc65_members m on m.user_id = f.uid left join public.lc126_invites i on i.token = f.token
      where f.state <> 'fixed' and f.created_at > now() - interval '120 days' and btrim(concat_ws('', f.improve, f.help, f.content, f.praise)) <> '' order by (f.state = 'todo') desc, f.created_at desc limit 40) x),
    'costs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'cents', cents, 'every', every, 'from', from_day) order by every, name), '[]'::jsonb) from public.lc197_costs where to_day is null),
    'db', jsonb_build_object('mb', round(public._lc197_db() / 1048576.0), 'free', 500, 'warn', 350, 'big', (select jsonb_agg(jsonb_build_object('t', t, 'mb', mb)) from (
      select c.relname t, round(pg_total_relation_size(c.oid) / 1048576.0, 1) mb from pg_class c join pg_namespace s on s.oid = c.relnamespace where c.relkind = 'r' and s.nspname in ('public', 'arena', 'auth', 'cron', 'net', 'storage') order by pg_total_relation_size(c.oid) desc limit 5) b)),
    'mail', (select jsonb_build_object('ready', coalesce((select ready from public.lc170_cfg where id = 1), false), 'last', (select max(at) from public.lc197_sent where k like 'month:%'))));
end $$;

-- ---------------------------------------------------------------- 3. a remark, and the answer when it is done
create or replace function public.lc197_fix(p_id bigint, p_state text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare f public.lc141_feedback; b text := btrim(left(coalesce(p_body, ''), 1500)); told boolean := false;
begin
  perform public._lc_require_admin();
  if coalesce(p_state, '') not in ('', 'todo', 'fixed', 'seen') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select * into f from public.lc141_feedback where id = p_id; if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if p_state = 'fixed' and b <> '' and f.state <> 'fixed' then
    if f.uid is not null then perform public._lc72_post(f.uid, true, 'chat', b, null, ''); told := true;
    elsif f.token is not null and exists (select 1 from public.lc126_invites where token = f.token) then perform public._lc129_deliver(f.token, 'owner', b, null, 'sent'); told := true; end if;
  end if;
  update public.lc141_feedback set state = case when p_state = 'seen' then 'fixed' else p_state end, state_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'told', told);
end $$;

-- ---------------------------------------------------------------- 4. the month on one page
create or replace function public.lc197_cost_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare i bigint; n text := btrim(left(coalesce(p ->> 'name', ''), 60)); c int;
begin
  perform public._lc_require_admin(); i := nullif(p ->> 'id', '')::bigint; c := round(coalesce(nullif(p ->> 'euro', ''), '0')::numeric * 100);
  if coalesce((p ->> 'stop')::boolean, false) then update public.lc197_costs set to_day = public._lc197_today() where id = i; return jsonb_build_object('ok', true); end if;
  if n = '' or c < 0 or coalesce(p ->> 'every', 'month') not in ('month', 'year', 'once') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if i is null then insert into public.lc197_costs (name, cents, every, from_day) values (n, c, coalesce(p ->> 'every', 'month'), public._lc197_today()); else update public.lc197_costs set name = n, cents = c, every = coalesce(p ->> 'every', every) where id = i; end if;
  return jsonb_build_object('ok', true);
exception when invalid_text_representation or numeric_value_out_of_range or check_violation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;
create or replace function public._lc197_month(p_month date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a date := date_trunc('month', p_month)::date; z date := (date_trunc('month', p_month) + interval '1 month')::date; inc int; cst int;
begin
  select coalesce(sum(cents) filter (where status = 'paid'), 0) into inc from public._lc151_payments() where (at at time zone 'Europe/Brussels')::date >= a and (at at time zone 'Europe/Brussels')::date < z and not public._lc139_admin_email(email);
  select coalesce(sum(case every when 'month' then cents when 'year' then round(cents / 12.0) else case when from_day >= a then cents else 0 end end), 0) into cst from public.lc197_costs where from_day < z and (to_day is null or to_day >= a);
  return jsonb_build_object('month', to_char(a, 'YYYY-MM'), 'income', inc, 'costs', cst, 'left', inc - cst,
    'sold', (select coalesce(jsonb_agg(jsonb_build_object('what', product, 'n', n, 'cents', c) order by c desc), '[]'::jsonb) from (select product, count(*) n, sum(cents) c from public._lc151_payments() where status = 'paid' and (at at time zone 'Europe/Brussels')::date >= a and (at at time zone 'Europe/Brussels')::date < z and not public._lc139_admin_email(email) group by product) s),
    'refunded', (select coalesce(sum(cents), 0) from public._lc151_payments() where status = 'refunded' and (at at time zone 'Europe/Brussels')::date >= a and (at at time zone 'Europe/Brussels')::date < z),
    'members', (select count(distinct lower(email)) from public.licenses where tier >= 2 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now()) and not public._lc139_admin_email(email)),
    'new', (select count(*) from public.lc197_people where first_day >= a and first_day < z), 'accounts', (select count(*) from auth.users u where u.created_at >= a and u.created_at < z and not public._lc139_admin_email(u.email)),
    'reviews', (select count(*) from public.lc94_funnel where step = 'first_review_done' and t >= a and t < z), 'trained', (select count(distinct who) from public.lc188_days where day >= a and day < z and not public._lc197_out(who)),
    'three', (select count(distinct who) from (select who from public.lc188_days where day >= a and day < z and not public._lc197_out(who) group by who, date_trunc('week', day) having count(distinct day) >= 3) x),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('c', country, 'n', n) order by n desc), '[]'::jsonb) from (select country, count(*) n from public.lc197_people where country <> '' and last_day >= a group by country order by 2 desc limit 5) x),
    'src', (select coalesce(jsonb_agg(jsonb_build_object('s', src, 'n', n) order by n desc), '[]'::jsonb) from (select coalesce(nullif(src, ''), 'direct') src, count(*) n from public.lc94_funnel where step = 'first_open' and t >= a and t < z group by 1 order by 2 desc limit 5) x),
    'asked', (select count(*) from public.lc141_feedback where created_at >= a and created_at < z), 'fixed', (select count(*) from public.lc141_feedback where state = 'fixed' and state_at >= a and state_at < z), 'db', round(public._lc197_db() / 1048576.0));
end $$;
create or replace function public._lc197_eur(p int) returns text language sql immutable set search_path = public as $$ select case when p < 0 then '-' else '' end || '€' || to_char(abs(p) / 100.0, 'FM999990.00') $$;
create or replace function public._lc197_text(m jsonb, b jsonb) returns text language sql stable set search_path = public as $$
  with d as (select m m, b b) select concat_ws(E'\n\n',
    'You earned ' || public._lc197_eur((m ->> 'income')::int) || ', your costs were ' || public._lc197_eur((m ->> 'costs')::int) || ', so ' || public._lc197_eur((m ->> 'left')::int) || ' is left. The month before: ' || public._lc197_eur((b ->> 'income')::int) || ' earned.',
    case when jsonb_array_length(m -> 'sold') > 0 then 'Sold: ' || (select string_agg((x ->> 'n') || ' × ' || (x ->> 'what') || ' (' || public._lc197_eur((x ->> 'cents')::int) || ')', ', ') from jsonb_array_elements(m -> 'sold') x) || '.' else 'Nothing was sold this month.' end || case when (m ->> 'refunded')::int > 0 then ' Paid back: ' || public._lc197_eur((m ->> 'refunded')::int) || '.' else '' end,
    'Members with Pro or VIP now: ' || (m ->> 'members') || '.',
    'New in the app: ' || (m ->> 'new') || ' (the month before ' || (b ->> 'new') || '). New accounts: ' || (m ->> 'accounts') || '. First game reviews finished: ' || (m ->> 'reviews') || '.',
    'Trained with "Start today''s session": ' || (m ->> 'trained') || ' people, ' || (m ->> 'three') || ' of them three times in one week.',
    nullif('Where they came from: ' || coalesce((select string_agg((x ->> 's') || ' ' || (x ->> 'n'), ', ') from jsonb_array_elements(m -> 'src') x), ''), 'Where they came from: '),
    nullif('Most active countries: ' || coalesce((select string_agg((x ->> 'c') || ' ' || (x ->> 'n'), ', ') from jsonb_array_elements(m -> 'top') x), ''), 'Most active countries: '),
    'Remarks you got: ' || (m ->> 'asked') || ', fixed: ' || (m ->> 'fixed') || '. Database: ' || (m ->> 'db') || ' of 500 MB.') from d $$;
create or replace function public.lc197_month(p_month text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a date := case when coalesce(p_month, '') ~ '^\d{4}-\d{2}$' then (p_month || '-01')::date else date_trunc('month', public._lc197_today())::date end; m jsonb; b jsonb;
begin
  perform public._lc_require_admin(); m := public._lc197_month(a); b := public._lc197_month((a - interval '1 month')::date);
  return jsonb_build_object('ok', true, 'month', m, 'before', b, 'text', public._lc197_text(m, b));
end $$;
create or replace function public._lc197_mail(p_key text, p_subject text, p_body text, p_href text, p_label text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((select ready from public.lc170_cfg where id = 1), false) then return false; end if;
  insert into public.lc197_sent (k, body) values (p_key, p_body) on conflict do nothing; if not found then return false; end if;
  insert into public.lc170_out (to_email, subject, body, href, label) values (public._lc72_owner_email(), p_subject, p_body, p_href, p_label); return true;
end $$;
create or replace function public.lc197_day() returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := public._lc197_today(); p date := (date_trunc('month', d) - interval '1 month')::date; mb int := round(public._lc197_db() / 1048576.0); r jsonb := '{}'::jsonb; m jsonb;
begin
  if extract(day from d) <= 5 and not exists (select 1 from public.lc197_sent where k = 'month:' || to_char(p, 'YYYY-MM')) then
    m := public._lc197_month(p);
    if public._lc197_mail('month:' || to_char(p, 'YYYY-MM'), 'Your month: ' || btrim(to_char(p, 'Month')) || ' ' || to_char(p, 'YYYY'), public._lc197_text(m, public._lc197_month((p - interval '1 month')::date)), '/app.html#overview', 'Open your overview') then r := r || '{"month": true}'; end if;
  end if;
  if mb >= 350 and public._lc197_mail('db:' || to_char(d, 'IYYY-IW'), 'Your database is filling up', 'Your database is ' || mb || ' MB now. Up to 500 MB is free, after that Supabase asks about $25 a month. Tell Claude "the database is filling up", then I look at what can go.', '/app.html#overview', 'See the biggest tables') then r := r || '{"db": true}'; end if;
  return r || jsonb_build_object('mb', mb);
end $$;

-- ---------------------------------------------------------------- 5. friends who started in the same week
create or replace function public.lc197_mates() returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t timestamptz; r int;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select created_at into t from auth.users where id = me; r := public._lc153_rating(me);
  return jsonb_build_object('ok', true, 'mates', (select coalesce(jsonb_agg(jsonb_build_object('uid', x.id, 'name', x.name, 'badge', public._lc153_badge(x.id), 'rating', x.rt, 'friend', public._lc153_friend(me, x.id), 'days', abs(extract(epoch from x.created_at - t) / 86400)::int) order by x.o), '[]'::jsonb) from (
    select u.id, m.name, u.created_at, public._lc153_rating(u.id) rt, abs(coalesce(public._lc153_rating(u.id), 1000) - coalesce(r, 1000)) o from auth.users u join public.lc65_members m on m.user_id = u.id
    where u.id <> me and u.created_at between t - interval '7 days' and t + interval '7 days' and m.updated_at > now() - interval '45 days' and not public._lc139_admin_email(u.email) and public._lc153_allow(u.id) and coalesce(m.name, '') not in ('', 'Member')
      and coalesce(public._lc153_friend(me, u.id), '') <> 'friends' order by o limit 6) x));
end $$;

-- ---------------------------------------------------------------- who may call what
revoke all on function public._lc197_today(), public._lc197_out(text), public._lc197_db(), public._lc197_weeks(int), public._lc197_sales(int), public._lc197_works(), public._lc197_month(date), public._lc197_eur(int), public._lc197_text(jsonb, jsonb),
  public._lc197_mail(text, text, text, text, text), public.lc197_day() from public, anon, authenticated;
revoke all on function public.lc197_overview(), public.lc197_fix(bigint, text, text), public.lc197_cost_save(jsonb), public.lc197_month(text), public.lc197_mates() from public, anon;
grant execute on function public.lc197_overview(), public.lc197_fix(bigint, text, text), public.lc197_cost_save(jsonb), public.lc197_month(text), public.lc197_mates() to authenticated;
revoke all on function public.lc197_seen(text, text[]) from public; grant execute on function public.lc197_seen(text, text[]) to anon, authenticated;
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'lc197-day') then perform cron.schedule('lc197-day', '11 5 * * *', 'select public.lc197_day()'); end if;
  end if;
end $c$;
