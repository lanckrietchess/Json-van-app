-- LC177 (9.129.0): what breaks on the players' phones (lc177.js, a small script in the head of the app).
--
-- Until now an error on somebody's phone was seen by nobody. The page sends the text of the error, the file and line, the page of the app, the version and the
-- kind of phone. No name, no mail address, no address with its parameters: the page takes those out and this function does it again.
--   lc177_err(p)        everybody: at most 5 errors a call, 20 a day per device, 1,500 a day in all
--   lc177_list(days)    the owner: one line per error, with how many devices saw it, his own devices counted apart
-- Nothing in this file removes data. Rows older than 60 days go with the nightly tidy (sql/20261228100000_lc178_tidy.sql).

create table if not exists public.lc177_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  aid text not null default '',
  build text not null default '',
  kind text not null default 'js',
  msg text not null,
  src text not null default '',
  stack text not null default '',
  route text not null default '',
  ua text not null default '',
  lang text not null default '',
  app boolean not null default false
);
create index if not exists lc177_errors_at on public.lc177_errors (at desc);
create index if not exists lc177_errors_aid on public.lc177_errors (aid, at desc);
alter table public.lc177_errors enable row level security;
revoke all on public.lc177_errors from public, anon, authenticated;

create or replace function public._lc177_clean(t text, n int) returns text language sql immutable set search_path = public as $$
  select left(regexp_replace(regexp_replace(regexp_replace(coalesce(t, ''),
    '[^[:space:]@<>"'']+@[^[:space:]@<>"'']+\.[A-Za-z]{2,}', '[mail]', 'g'),
    '(https?://[^[:space:]?#]+)[?#][^[:space:])]*', '\1', 'g'),
    'eyJ[A-Za-z0-9_.-]{20,}', '[key]', 'g'), n)
$$;
revoke all on function public._lc177_clean(text, int) from public, anon, authenticated;

create or replace function public.lc177_err(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare e jsonb; n int := 0; m text; a text := left(regexp_replace(coalesce(p->>'a', ''), '[^A-Za-z0-9_-]', '', 'g'), 64);
begin
  if p is null or jsonb_typeof(p->'e') is distinct from 'array' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if (select count(*) from public.lc177_errors where at > now() - interval '1 day') >= 1500 then return jsonb_build_object('ok', true, 'n', 0); end if;
  if a <> '' and (select count(*) from public.lc177_errors where aid = a and at > now() - interval '1 day') >= 20 then return jsonb_build_object('ok', true, 'n', 0); end if;
  for e in select x from jsonb_array_elements(p->'e') x limit 5 loop
    m := public._lc177_clean(e->>'m', 300);
    continue when length(m) < 3;
    insert into public.lc177_errors (aid, build, kind, msg, src, stack, route, ua, lang, app)
    values (a, left(regexp_replace(coalesce(p->>'b', ''), '[^0-9.]', '', 'g'), 16), case when e->>'k' in ('js', 'promise', 'boot') then e->>'k' else 'js' end, m,
      public._lc177_clean(e->>'s', 80), public._lc177_clean(e->>'w', 700), left(regexp_replace(coalesce(e->>'r', ''), '[^A-Za-z0-9_-]', '', 'g'), 40),
      left(coalesce(p->>'u', ''), 240), left(coalesce(p->>'l', ''), 12), coalesce((p->>'i') in ('true', '1'), false));
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'n', n);
end $$;
revoke all on function public.lc177_err(jsonb) from public;
grant execute on function public.lc177_err(jsonb) to anon, authenticated;

create or replace function public.lc177_list(p_days int default 7) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 60))); r jsonb;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_owner'); end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.people desc, x.n desc, x.last desc), '[]'::jsonb) into r from (
    select e.kind, e.msg, max(e.src) src, count(*) n, count(distinct e.aid) filter (where o.aid is null) people, bool_or(o.aid is not null) mine, max(e.at) last,
      (array_agg(distinct e.build))[1:4] builds, (array_agg(distinct nullif(e.route, '')) filter (where e.route <> ''))[1:5] routes,
      (array_agg(e.ua order by e.at desc))[1] ua, (array_agg(e.stack order by e.at desc))[1] stack
    from public.lc177_errors e left join public.lc94_excluded o on o.aid = e.aid
    where e.at > d group by e.kind, e.msg order by 5 desc, 4 desc limit 40) x;
  return jsonb_build_object('ok', true, 'rows', r, 'total', (select count(*) from public.lc177_errors where at > d),
    'devices', (select count(distinct aid) from public.lc177_errors where at > d));
end $$;
revoke all on function public.lc177_list(int) from public, anon;
grant execute on function public.lc177_list(int) to authenticated;
