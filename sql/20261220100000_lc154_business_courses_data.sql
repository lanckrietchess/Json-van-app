-- LC154 (9.121.0): Business Courses for partners and the data selector (Overall / My data / per partner).
-- Needs LC151. Admin writes courses; active partners read them and tick their own "done".
create table if not exists public.lc154_courses (
  id bigserial primary key,
  title text not null check (length(title) between 1 and 140),
  descr text not null default '' check (length(descr) <= 600),
  url text not null default '' check (url = '' or url ~ '^https://' or url ~ '^#[a-z0-9-]+$'),
  body text not null default '' check (length(body) <= 8000),
  sort int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.lc154_done (
  course_id bigint not null references public.lc154_courses(id) on delete cascade,
  email text not null,
  at timestamptz not null default now(),
  primary key (course_id, email)
);
alter table public.lc154_courses enable row level security;
alter table public.lc154_done enable row level security;
revoke all on public.lc154_courses, public.lc154_done from public, anon, authenticated;

create or replace function public.lc154_courses() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_scope text; v_em text := lower(coalesce(public._lc72_email(), ''));
begin
  v_scope := public._lc151_scope();   -- '' = admin, a slug = an active partner, anyone else: forbidden
  return jsonb_build_object('ok', true, 'admin', v_scope = '', 'courses', coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'descr', c.descr, 'url', c.url, 'body', c.body, 'sort', c.sort,
      'done', exists(select 1 from public.lc154_done d where d.course_id = c.id and d.email = v_em),
      'done_n', case when v_scope = '' then (select count(*) from public.lc154_done d where d.course_id = c.id) end)
      order by c.sort, c.id) from public.lc154_courses c), '[]'::jsonb));
exception when insufficient_privilege then return jsonb_build_object('ok', false, 'error', 'forbidden');
end $$;

create or replace function public.lc154_course_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id bigint := nullif(p->>'id', '')::bigint;
begin
  if not public._lc151_admin() then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  if v_id is null then
    insert into public.lc154_courses(title, descr, url, body, sort)
    values (trim(p->>'title'), coalesce(p->>'descr', ''), coalesce(trim(p->>'url'), ''), coalesce(p->>'body', ''), coalesce(nullif(p->>'sort', '')::int, 100))
    returning id into v_id;
  else
    update public.lc154_courses set title = trim(p->>'title'), descr = coalesce(p->>'descr', ''), url = coalesce(trim(p->>'url'), ''),
      body = coalesce(p->>'body', ''), sort = coalesce(nullif(p->>'sort', '')::int, sort), updated_at = now() where id = v_id;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
exception when check_violation or not_null_violation then return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.lc154_course_delete(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._lc151_admin() then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  delete from public.lc154_courses where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc154_done_set(p_id bigint, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_em text := lower(coalesce(public._lc72_email(), ''));
begin
  perform public._lc151_scope();
  if v_em = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if p_on then insert into public.lc154_done(course_id, email) values (p_id, v_em) on conflict do nothing;
  else delete from public.lc154_done where course_id = p_id and email = v_em; end if;
  return jsonb_build_object('ok', true);
exception when insufficient_privilege then return jsonb_build_object('ok', false, 'error', 'forbidden');
          when foreign_key_violation then return jsonb_build_object('ok', false, 'error', 'not_found');
end $$;

-- admin only: Overall = every payment; My data = payments that no partner's student made; partners = the ledger per partner
create or replace function public.lc154_data(p_days int default 30) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_from timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 3650)));
begin
  if not public._lc151_admin() then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  return (with pay as (select * from public._lc151_payments() x where x.at >= v_from and coalesce(x.status, 'paid') <> 'refunded'),
    led as (select * from public.lc151_ledger l where l.ref in (select ref from pay))
  select jsonb_build_object('ok', true, 'days', p_days,
    'overall', jsonb_build_object('payments', (select count(*) from pay), 'cents', (select coalesce(sum(cents), 0) from pay)),
    'mine', jsonb_build_object('payments', (select count(*) from pay where ref not in (select ref from led)),
                               'cents', (select coalesce(sum(cents), 0) from pay where ref not in (select ref from led))),
    'partners', coalesce((select jsonb_agg(jsonb_build_object('slug', p.slug, 'name', p.name,
        'students', (select count(*) from public.lc151_students s where s.partner = p.slug),
        'payments', (select count(*) from led where led.partner = p.slug),
        'cents', (select coalesce(sum(led.cents), 0) from led where led.partner = p.slug),
        'share_cents', (select coalesce(sum(led.share_cents), 0) from led where led.partner = p.slug)) order by p.name)
      from public.lc151_partners p), '[]'::jsonb)));
end $$;

revoke all on function public.lc154_courses(), public.lc154_course_save(jsonb), public.lc154_course_delete(bigint),
  public.lc154_done_set(bigint, boolean), public.lc154_data(int) from public, anon;
grant execute on function public.lc154_courses(), public.lc154_course_save(jsonb), public.lc154_course_delete(bigint),
  public.lc154_done_set(bigint, boolean), public.lc154_data(int) to authenticated;
