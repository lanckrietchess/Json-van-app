-- LC151 (build 9.116.0, asked by Kyenzo on 19 Dec 2026): business partners with a profit split.
-- A partner (a coach or creator, his own account = his e-mail) gets: the split rules (his share in %, which products, how long per
-- student, an optional fee taken off first), his unique links (lc73 short links: /l/<slug>, every partner code he makes), his own
-- community, and his students. A person who arrives through his link for the FIRST time (first touch wins, never moved by a later
-- link) is his student: the device at once, the account and e-mail as soon as they sign in. Every payment of that student (Pro,
-- VIP, renewals, trial conversions, the book, tokens, the Review Vault, Kids, the €25 month), also the future ones, goes into the
-- ledger with his share at that moment (a later rule change never changes a past row); a refund turns the row back. Kyenzo pays out
-- by hand and books it (lc151_payouts): balance = his share - payouts. The partner sees his links, his numbers, his students (no
-- e-mail addresses) and his ledger, messages his students in the app, and makes content about them in the Content Studio (LC150,
-- the same permission rules). Nothing here is public: RLS on, no grants on the tables, every function checks who calls.

-- ================= tables =================
create table if not exists public.lc151_partners (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,24}$'),
  email text not null unique check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  name text not null check (char_length(name) between 1 and 60),
  share_pct numeric(5,2) not null default 50 check (share_pct between 0 and 100),
  products text[] not null default '{pro,vip,book,tokens,vault,kids}',
  months int check (months between 1 and 120),
  fee_pct numeric(5,2) not null default 0 check (fee_pct between 0 and 20),
  fee_cents int not null default 0 check (fee_cents between 0 and 500),
  active boolean not null default true,
  note text not null default '' check (char_length(note) <= 500),
  starts_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.lc151_students (
  id bigserial primary key,
  partner text not null references public.lc151_partners(slug) on update cascade,
  uid uuid,
  email text,
  device text,
  code text not null default '',
  via text not null default 'link' check (via in ('link', 'attrib', 'manual')),
  joined_at timestamptz not null default now(),
  moved_at timestamptz,
  moved_by text
);
create unique index if not exists lc151_students_uid on public.lc151_students(uid) where uid is not null;
create unique index if not exists lc151_students_email on public.lc151_students(email) where email is not null;
create unique index if not exists lc151_students_device on public.lc151_students(device) where device is not null;
create index if not exists lc151_students_partner on public.lc151_students(partner);
create table if not exists public.lc151_ledger (
  ref text primary key,
  partner text not null references public.lc151_partners(slug) on update cascade,
  student_id bigint,
  email text,
  product text not null,
  cents int not null,
  fee_cents int not null default 0,
  base_cents int not null,
  share_pct numeric(5,2) not null,
  share_cents int not null,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  at timestamptz not null,
  refunded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists lc151_ledger_partner on public.lc151_ledger(partner, at desc);
create table if not exists public.lc151_payouts (
  id bigserial primary key,
  partner text not null references public.lc151_partners(slug) on update cascade,
  cents int not null check (cents <> 0 and abs(cents) <= 10000000),
  paid_at date not null default current_date,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create table if not exists public.lc151_msgs (
  id bigserial primary key,
  partner text not null,
  n int not null,
  bulk boolean not null default false,
  at timestamptz not null default now()
);
alter table public.lc151_partners enable row level security;
alter table public.lc151_students enable row level security;
alter table public.lc151_ledger enable row level security;
alter table public.lc151_payouts enable row level security;
alter table public.lc151_msgs enable row level security;
revoke all on public.lc151_partners, public.lc151_students, public.lc151_ledger, public.lc151_payouts, public.lc151_msgs from public, anon, authenticated;

-- ================= who calls =================
create or replace function public._lc151_admin() returns boolean language plpgsql stable security definer set search_path = public as $$
begin perform public._lc_require_admin(); return true; exception when others then return false; end $$;
create or replace function public._lc151_me() returns public.lc151_partners language sql stable security definer set search_path = public as $$
  select p.* from public.lc151_partners p where p.active and p.email = public._lc72_email() and public._lc72_email() <> '' limit 1 $$;
-- '' = the owner (everything), a slug = that partner (his students only); anyone else is refused
create or replace function public._lc151_scope() returns text language plpgsql stable security definer set search_path = public as $$
declare p public.lc151_partners;
begin
  if public._lc151_admin() then return ''; end if;
  p := public._lc151_me();
  if p.slug is null then raise exception 'forbidden' using errcode = '42501'; end if;
  return p.slug;
end $$;
-- the partner a link code belongs to: his slug, or any code in his lc73 partner row / any lc73 link of his
create or replace function public._lc151_code(p_code text) returns text language sql stable security definer set search_path = public as $$
  select p.slug from public.lc151_partners p
  where p.active and (p.slug = lower(coalesce(p_code, ''))
    or exists (select 1 from public.lc73_partners x where x.email = p.email and lower(coalesce(p_code, '')) = any(x.codes))
    or exists (select 1 from public.lc73_links l where l.partner_email = p.email and l.code = lower(coalesce(p_code, ''))))
  order by (p.slug = lower(coalesce(p_code, ''))) desc limit 1 $$;
-- is this person (account, device, or the DM invite they came with) a student of this partner?
create or replace function public._lc151_mine(p_slug text, p_uid uuid, p_token text, p_device text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.lc151_students s where s.partner = p_slug and (
    (p_uid is not null and s.uid = p_uid) or (p_device is not null and s.device = p_device)
    or (p_token is not null and exists (select 1 from public.lc126_invites i where i.token = p_token and ((i.claimed_uid is not null and i.claimed_uid = s.uid) or (i.opened_device is not null and i.opened_device = s.device)))))) $$;

-- ================= the owner: partners =================
create or replace function public.lc151_partner_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_slug text := lower(btrim(coalesce(p ->> 'slug', ''))); v_email text := lower(btrim(coalesce(p ->> 'email', '')));
  v_name text := left(btrim(regexp_replace(coalesce(p ->> 'name', ''), '[<>]', '', 'g')), 60); v_old public.lc151_partners;
  v_prod text[]; v_ok text[] := array['pro', 'vip', 'book', 'tokens', 'vault', 'kids', 'other'];
begin
  perform public._lc_require_admin();
  if v_slug !~ '^[a-z0-9-]{2,24}$' then return jsonb_build_object('ok', false, 'error', 'slug'); end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  if v_name = '' then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  select * into v_old from public.lc151_partners where slug = v_slug;
  if v_old.slug is null and exists (select 1 from public.lc73_links where code = v_slug and partner_email <> v_email) then return jsonb_build_object('ok', false, 'error', 'code_taken'); end if;
  if exists (select 1 from public.lc151_partners where email = v_email and slug <> v_slug) then return jsonb_build_object('ok', false, 'error', 'email_taken'); end if;
  if jsonb_typeof(p -> 'products') = 'array' then
    select coalesce(array_agg(distinct x), '{}') into v_prod from jsonb_array_elements_text(p -> 'products') x where x = any(v_ok);
  else v_prod := coalesce(v_old.products, '{pro,vip,book,tokens,vault,kids}'); end if;
  insert into public.lc151_partners as t (slug, email, name, share_pct, products, months, fee_pct, fee_cents, active, note)
  values (v_slug, v_email, v_name, coalesce((p ->> 'share_pct')::numeric, 50), v_prod, nullif((p ->> 'months')::int, 0),
    coalesce((p ->> 'fee_pct')::numeric, 0), coalesce((p ->> 'fee_cents')::int, 0), coalesce((p ->> 'active')::boolean, true), left(coalesce(p ->> 'note', ''), 500))
  on conflict (slug) do update set email = excluded.email, name = excluded.name, share_pct = excluded.share_pct, products = excluded.products, months = excluded.months,
    fee_pct = excluded.fee_pct, fee_cents = excluded.fee_cents, active = excluded.active, note = excluded.note, updated_at = now();
  -- his short link, his analytics row, his community
  insert into public.lc73_partners (email, name, codes) values (v_email, v_name, array[v_slug])
  on conflict (email) do update set name = excluded.name, codes = (select array_agg(distinct x) from unnest(public.lc73_partners.codes || array[v_slug]) x);
  if v_old.email is not null and v_old.email <> v_email then
    update public.lc73_links set partner_email = v_email where partner_email = v_old.email;
    update public.lc73_partners set codes = array_remove(codes, v_slug) where email = v_old.email;
  end if;
  insert into public.lc73_links (code, platform, label, dest, partner_email, active) values (v_slug, 'partner', left(v_name, 80), '/', v_email, true)
  on conflict (code) do update set partner_email = v_email, label = left(v_name, 80);
  insert into public.lc65_communities (code, name, partner) values (v_slug, v_name, v_email)
  on conflict (code) do update set name = excluded.name, partner = excluded.partner;
  return jsonb_build_object('ok', true, 'slug', v_slug, 'created', v_old.slug is null);
exception
  when check_violation or invalid_text_representation or numeric_value_out_of_range then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- ================= arriving through a partner link =================
-- p_first: the partner code is the FIRST source this device ever saw (the app knows); a later link never moves anyone
create or replace function public.lc151_join(p_device text, p_code text, p_first boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_slug text := public._lc151_code(p_code); v_uid uuid := auth.uid(); v_dev text; v_email text := nullif(public._lc72_email(), '');
  st public.lc151_students; v_created timestamptz; pr public.lc151_partners;
begin
  if v_slug is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  v_dev := case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then p_device end;
  if v_dev is null and v_uid is null then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select * into pr from public.lc151_partners where slug = v_slug;
  if v_email is not null and v_email = pr.email then return jsonb_build_object('ok', false, 'error', 'self'); end if;
  select * into st from public.lc151_students s
  where (v_uid is not null and s.uid = v_uid) or (v_dev is not null and s.device = v_dev) or (v_email is not null and s.email = v_email)
  order by s.joined_at limit 1;
  if st.id is not null then
    if st.partner <> v_slug then return jsonb_build_object('ok', true, 'joined', false, 'other', true); end if;
    begin
      update public.lc151_students set uid = coalesce(uid, v_uid), email = coalesce(email, v_email), device = coalesce(device, v_dev) where id = st.id;
    exception when unique_violation then null; end;
    return jsonb_build_object('ok', true, 'joined', true, 'partner', pr.name);
  end if;
  if not coalesce(p_first, false) then return jsonb_build_object('ok', false, 'error', 'not_first'); end if;
  if v_uid is not null then
    select created_at into v_created from auth.users where id = v_uid;
    if v_created is not null and v_created < now() - interval '2 days' then return jsonb_build_object('ok', false, 'error', 'existing_member'); end if;
  end if;
  begin
    insert into public.lc151_students (partner, uid, email, device, code, via) values (v_slug, v_uid, v_email, v_dev, lower(left(coalesce(p_code, ''), 24)), 'link');
  exception when unique_violation then return jsonb_build_object('ok', true, 'joined', false, 'other', true); end;
  return jsonb_build_object('ok', true, 'joined', true, 'partner', pr.name);
end $$;

-- a sign-up that LC73 attributes to a partner code (lc73_attach, first touch) becomes his student too, when the account is new
create or replace function public._lc151_tg_attrib() returns trigger language plpgsql security definer set search_path = public as $$
declare v_slug text; v_created timestamptz;
begin
  begin
    v_slug := public._lc151_code(new.code);
    if v_slug is null or new.user_id is null then return new; end if;
    select created_at into v_created from auth.users where id = new.user_id;
    if v_created is null or v_created < now() - interval '2 days' then return new; end if;
    if exists (select 1 from public.lc151_students where uid = new.user_id or (coalesce(new.email, '') <> '' and email = lower(new.email))) then return new; end if;
    if exists (select 1 from public.lc151_partners where slug = v_slug and email = lower(coalesce(new.email, ''))) then return new; end if;
    insert into public.lc151_students (partner, uid, email, device, code, via)
    values (v_slug, new.user_id, nullif(lower(new.email), ''), case when coalesce(new.device, '') ~ '^[A-Za-z0-9_-]{8,64}$' and not exists (select 1 from public.lc151_students where device = new.device) then new.device end, new.code, 'attrib');
  exception when others then null; end;
  return new;
end $$;
drop trigger if exists lc151_attrib on public.lc73_attrib;
create trigger lc151_attrib after insert or update of code on public.lc73_attrib for each row execute function public._lc151_tg_attrib();

-- ================= every payment, one row per real payment =================
create or replace function public._lc151_payments() returns table(ref text, email text, device text, product text, cents int, at timestamptz, status text)
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('arena.lc34_pro_sales') is not null then
    return query execute $q$select 'app:' || s.session_id, lower(coalesce(s.email, '')), coalesce(s.device, ''), case when s.tier = 3 then 'vip' else 'pro' end,
      coalesce(s.amount_cents, 0), to_timestamp(coalesce(s.paid_at, s.created) / 1000.0), case when s.status = 'refunded' then 'refunded' else 'paid' end
      from arena.lc34_pro_sales s where s.status in ('paid', 'refunded') and coalesce(s.amount_cents, 0) > 0
        and (to_regclass('public.lc73_trials') is null or not exists (select 1 from public.lc73_trials tr where tr.session_id = s.session_id))$q$;
  end if;
  if to_regclass('public.lc73_sub_events') is not null then
    return query execute $q$select 'sub:' || e.kind || ':' || coalesce(nullif(e.ref, ''), e.id::text), lower(coalesce(e.email, '')), '',
      case when exists (select 1 from arena.lc34_pro_sales s where lower(s.email) = lower(e.email) and s.tier = 3 and s.status = 'paid') then 'vip' else 'pro' end,
      coalesce(e.amount_cents, 0), e.created_at, 'paid'
      from public.lc73_sub_events e where e.kind in ('renewal', 'trial_convert', 'rescue') and coalesce(e.amount_cents, 0) > 0$q$;
  end if;
  if to_regclass('public.lc45_payment_events') is not null then
    return query execute $q$select 'link:' || p.session_id, lower(coalesce(p.email, '')), coalesce(p.device, ''),
      case when p.tier = 'vip' then 'vip' when p.tier = 'pro' then 'pro' when p.tier = 'ebook' or coalesce(p.product, '') like 'item:%' then 'book' when p.kind = 'pack' then 'tokens' else 'other' end,
      coalesce(p.amount_cents, 0), p.created_at, case when p.status = 'refunded' then 'refunded' else 'paid' end
      from public.lc45_payment_events p where p.status in ('done', 'refunded') and coalesce(p.amount_cents, 0) > 0$q$;
  end if;
  if to_regclass('public.lc70_orders') is not null then
    return query execute $q$select 'order:' || o.id, lower(coalesce(o.email, '')), '', 'book', coalesce(o.amount_cents, 0), o.created_at, case when o.status = 'refunded' then 'refunded' else 'paid' end
      from public.lc70_orders o where o.status in ('paid', 'shipped', 'done', 'refunded') and coalesce(o.amount_cents, 0) > 0
        and (to_regclass('public.lc45_payment_events') is null or not exists (select 1 from public.lc45_payment_events p where p.session_id = o.session_id))$q$;
  end if;
  if to_regclass('public.kids_subs') is not null then
    return query execute $q$select 'kids:' || k.session_id, lower(coalesce(k.email, '')), '', 'kids', coalesce(k.amount_cents, 0), coalesce(k.paid_at, k.created_at), case when k.status = 'refunded' then 'refunded' else 'paid' end
      from public.kids_subs k where k.status in ('paid', 'ended', 'refunded') and k.paid_at is not null and coalesce(k.amount_cents, 0) > 0$q$;
  end if;
  if to_regclass('public.lc97_downsell') is not null then
    return query execute $q$select 'month:' || d.session_id, lower(coalesce(d.email, '')), '', 'pro', coalesce(d.amount_cents, 0), d.paid_at, 'paid'
      from public.lc97_downsell d where d.status = 'paid' and d.paid_at is not null and coalesce(d.amount_cents, 0) > 0$q$;
  end if;
  if to_regclass('public.rv_orders') is not null then
    return query execute $q$select 'vault:' || v.session_id, lower(coalesce(v.email, '')), '', 'vault', coalesce(v.amount_cents, 0), coalesce(v.paid_at, v.created_at), case when v.status = 'refunded' then 'refunded' else 'paid' end
      from public.rv_orders v where v.status in ('paid', 'refunded') and coalesce(v.amount_cents, 0) > 0$q$;
  end if;
  if to_regclass('public.lc36_token_credits') is not null then
    return query execute $q$select 'tokens:' || t.id, lower(coalesce(t.email, '')), '', 'tokens', coalesce(t.amount_cents, 0), t.created_at, 'paid'
      from public.lc36_token_credits t where coalesce(t.amount_cents, 0) > 0 and coalesce(t.session_id, '') <> ''
        and (to_regclass('public.lc45_payment_events') is null or not exists (select 1 from public.lc45_payment_events p where p.session_id = t.session_id))$q$;
  end if;
end $$;

-- the ledger: every new payment of a student (after they joined, inside the deal's months, a product of the deal) at the share of
-- that moment; a refund turns its row to refunded (the share goes back off the balance). Never deletes, never re-prices a row.
create or replace function public._lc151_refresh() returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; m int := 0;
begin
  create temp table if not exists lc151_pay_tmp (ref text, email text, device text, product text, cents int, at timestamptz, status text) on commit drop;
  truncate lc151_pay_tmp;
  insert into lc151_pay_tmp select * from public._lc151_payments();
  insert into public.lc151_ledger (ref, partner, student_id, email, product, cents, fee_cents, base_cents, share_pct, share_cents, status, at)
  select x.ref, x.partner, x.sid, x.email, x.product, x.cents, x.fee, greatest(0, x.cents - x.fee), x.share_pct, round(greatest(0, x.cents - x.fee) * x.share_pct / 100.0)::int, 'paid', x.at
  from (
    select p.ref, s.partner, s.id sid, nullif(p.email, '') email, p.product, p.cents, d.share_pct, p.at,
      (round(p.cents * d.fee_pct / 100.0) + d.fee_cents)::int fee
    from lc151_pay_tmp p
    cross join lateral (select s.* from public.lc151_students s where (p.email <> '' and s.email = p.email) or (p.device <> '' and s.device = p.device) order by s.joined_at limit 1) s
    join public.lc151_partners d on d.slug = s.partner and d.active
    where p.status = 'paid' and p.at >= s.joined_at - interval '10 minutes' and (d.months is null or p.at <= s.joined_at + make_interval(months => d.months))
      and p.product = any(d.products)
  ) x
  on conflict (ref) do nothing;
  get diagnostics n = row_count;
  update public.lc151_ledger l set status = 'refunded', refunded_at = now() from lc151_pay_tmp p where p.ref = l.ref and p.status = 'refunded' and l.status = 'paid';
  get diagnostics m = row_count;
  return n + m;
end $$;
create or replace function public.lc151_tick() returns int language plpgsql security definer set search_path = public as $$
begin return public._lc151_refresh(); exception when others then raise warning 'lc151_tick: %', sqlerrm; return -1; end $$;

-- ================= the dashboards =================
create or replace function public._lc151_totals(p_slug text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'students', (select count(*) from public.lc151_students where partner = p_slug),
    'signed_in', (select count(*) from public.lc151_students where partner = p_slug and uid is not null),
    'paying', (select count(distinct student_id) from public.lc151_ledger where partner = p_slug and status = 'paid'),
    'revenue_cents', (select coalesce(sum(cents), 0) from public.lc151_ledger where partner = p_slug and status = 'paid'),
    'refunded_cents', (select coalesce(sum(cents), 0) from public.lc151_ledger where partner = p_slug and status = 'refunded'),
    'share_cents', (select coalesce(sum(share_cents), 0) from public.lc151_ledger where partner = p_slug and status = 'paid'),
    'paid_out_cents', (select coalesce(sum(cents), 0) from public.lc151_payouts where partner = p_slug),
    'month_share_cents', (select coalesce(sum(share_cents), 0) from public.lc151_ledger where partner = p_slug and status = 'paid' and at >= date_trunc('month', now())),
    'clicks', (select count(*) from public.lc73_hits h where h.code in (select l.code from public.lc73_links l join public.lc151_partners p on p.email = l.partner_email where p.slug = p_slug)),
    'balance_cents', (select coalesce(sum(share_cents), 0) from public.lc151_ledger where partner = p_slug and status = 'paid') - (select coalesce(sum(cents), 0) from public.lc151_payouts where partner = p_slug)) $$;

create or replace function public.lc151_partners_list() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  perform public._lc151_refresh();
  return jsonb_build_object('ok', true, 'partners', coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object('totals', public._lc151_totals(p.slug)) order by p.created_at) from public.lc151_partners p), '[]'::jsonb));
end $$;

-- p_slug: the owner picks any partner; a partner always gets his own (whatever he passes)
create or replace function public.lc151_dashboard(p_slug text) returns jsonb language plpgsql security definer set search_path = public as $$
declare sc text := public._lc151_scope(); v_slug text; p public.lc151_partners; adm boolean := (sc = '');
begin
  v_slug := case when adm then lower(coalesce(p_slug, '')) else sc end;
  select * into p from public.lc151_partners where slug = v_slug;
  if p.slug is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform public._lc151_refresh();
  return jsonb_build_object('ok', true, 'admin', adm,
    'partner', jsonb_build_object('slug', p.slug, 'name', p.name, 'share_pct', p.share_pct, 'products', p.products, 'months', p.months, 'fee_pct', p.fee_pct, 'fee_cents', p.fee_cents,
      'active', p.active, 'since', p.created_at, 'email', case when adm then p.email end, 'note', case when adm then p.note end),
    'totals', public._lc151_totals(p.slug),
    'links', coalesce((select jsonb_agg(jsonb_build_object('code', l.code, 'label', l.label, 'active', l.active,
        'clicks', (select count(*) from public.lc73_hits h where h.code = l.code and h.kind = 'click'),
        'opens', (select count(*) from public.lc73_hits h where h.code = l.code and h.kind in ('landing', 'app_open')),
        'students', (select count(*) from public.lc151_students s where s.partner = p.slug and s.code = l.code)) order by (l.code = p.slug) desc, l.created_at)
      from public.lc73_links l where l.partner_email = p.email), '[]'::jsonb),
    'months', coalesce((select jsonb_agg(jsonb_build_object('month', to_char(mm, 'YYYY-MM'), 'revenue_cents', rv, 'share_cents', sh) order by mm desc)
      from (select date_trunc('month', at) mm, sum(cents) rv, sum(share_cents) sh from public.lc151_ledger where partner = p.slug and status = 'paid' group by 1 order by 1 desc limit 12) z), '[]'::jsonb),
    'students', coalesce((select jsonb_agg(x order by x.joined_at desc) from (
        select s.id, s.joined_at, s.via, s.code, s.uid is not null as signed_in,
          coalesce((select m.name from public.lc65_members m where m.user_id = s.uid), 'Guest') as name,
          (select jsonb_build_object('site', k.site, 'user', k.uname, 'rating', k.last_rating, 'start', k.start_rating) from public.lc59_links k where k.user_id = s.uid order by k.last_at desc nulls last limit 1) as chess,
          case public._lc72_tier(coalesce(s.email, '')) when 3 then 'VIP' when 2 then 'Pro' when 1 then 'Member' else 'Free' end as plan,
          (select coalesce(sum(cents), 0) from public.lc151_ledger g where g.student_id = s.id and g.status = 'paid') as paid_cents,
          (select u.last_sign_in_at from auth.users u where u.id = s.uid) as last_seen,
          case when adm then s.email end as email
        from public.lc151_students s where s.partner = p.slug order by s.joined_at desc limit 500) x), '[]'::jsonb),
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('ref', case when adm then g.ref else left(md5(g.ref), 10) end, 'at', g.at, 'product', g.product, 'cents', g.cents, 'fee_cents', g.fee_cents,
        'share_pct', g.share_pct, 'share_cents', g.share_cents, 'status', g.status, 'student', coalesce((select m.name from public.lc65_members m join public.lc151_students s on s.uid = m.user_id where s.id = g.student_id), 'Student')) order by g.at desc)
      from (select * from public.lc151_ledger where partner = p.slug order by at desc limit 300) g), '[]'::jsonb),
    'payouts', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'cents', o.cents, 'paid_at', o.paid_at, 'note', o.note) order by o.paid_at desc, o.id desc) from public.lc151_payouts o where o.partner = p.slug), '[]'::jsonb));
end $$;

create or replace function public.lc151_payout_add(p_slug text, p_cents int, p_note text, p_paid_at date) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  if not exists (select 1 from public.lc151_partners where slug = p_slug) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if coalesce(p_cents, 0) = 0 or abs(p_cents) > 10000000 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  insert into public.lc151_payouts (partner, cents, note, paid_at) values (p_slug, p_cents, left(coalesce(p_note, ''), 200), coalesce(p_paid_at, current_date));
  return jsonb_build_object('ok', true, 'totals', public._lc151_totals(p_slug));
end $$;

-- the owner moves a student to another partner (p_slug) or back to Kyenzo (p_slug null: the row goes); booked rows stay where they are
create or replace function public.lc151_student_move(p_id bigint, p_slug text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  if p_slug is null or p_slug = '' then delete from public.lc151_students where id = p_id; return jsonb_build_object('ok', found); end if;
  if not exists (select 1 from public.lc151_partners where slug = p_slug) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.lc151_students set partner = p_slug, moved_at = now(), moved_by = public._lc72_email() where id = p_id;
  return jsonb_build_object('ok', found);
end $$;
-- the owner adds a person by e-mail (someone who signed up before the link existed, a buyer the link missed)
create or replace function public.lc151_student_add(p_slug text, p_email text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email, ''))); v_uid uuid;
begin
  perform public._lc_require_admin();
  if not exists (select 1 from public.lc151_partners where slug = p_slug) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  if exists (select 1 from public.lc151_students where email = v_email) then return jsonb_build_object('ok', false, 'error', 'already'); end if;
  select id into v_uid from auth.users where lower(email) = v_email limit 1;
  if v_uid is not null and exists (select 1 from public.lc151_students where uid = v_uid) then return jsonb_build_object('ok', false, 'error', 'already'); end if;
  insert into public.lc151_students (partner, uid, email, via, joined_at) values (p_slug, v_uid, v_email, 'manual', now());
  return jsonb_build_object('ok', true);
end $$;

-- ================= the partner (and the owner) messages his students in the app =================
create or replace function public.lc151_message(p_slug text, p_ids bigint[], p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
declare sc text := public._lc151_scope(); v_slug text; v_body text := btrim(regexp_replace(coalesce(p_body, ''), '[\u0000-\u0008\u000b-\u001f]', '', 'g'));
  v_me uuid := auth.uid(); v_n int; v_bulk boolean; v_name text;
begin
  v_slug := case when sc = '' then lower(coalesce(p_slug, '')) else sc end;
  if not exists (select 1 from public.lc151_partners where slug = v_slug) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if char_length(v_body) < 2 or char_length(v_body) > 1000 then return jsonb_build_object('ok', false, 'error', 'length'); end if;
  v_bulk := p_ids is null or cardinality(p_ids) > 1;
  if sc <> '' then
    if v_bulk and (select count(*) from public.lc151_msgs where partner = v_slug and bulk and at > now() - interval '1 day') >= 2 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
    if not v_bulk and (select coalesce(sum(n), 0) from public.lc151_msgs where partner = v_slug and not bulk and at > now() - interval '1 day') >= 60 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  end if;
  select name into v_name from public.lc151_partners where slug = v_slug;
  insert into public.lc65_members (user_id, name) values (v_me, left(case when sc = '' then 'Kyenzo' else v_name end, 24)) on conflict (user_id) do nothing;
  insert into public.lc65_dms (from_id, to_id, body)
  select v_me, s.uid, v_body from public.lc151_students s
  where s.partner = v_slug and s.uid is not null and s.uid <> v_me and (p_ids is null or s.id = any(p_ids))
  limit 1000;
  get diagnostics v_n = row_count;
  insert into public.lc151_msgs (partner, n, bulk) values (v_slug, v_n, v_bulk);
  return jsonb_build_object('ok', true, 'sent', v_n, 'guests', (select count(*) from public.lc151_students s where s.partner = v_slug and s.uid is null and (p_ids is null or s.id = any(p_ids))));
end $$;

-- ================= me: am I a partner, whose student am I =================
create or replace function public.lc151_me() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p public.lc151_partners := public._lc151_me(); st public.lc151_students; v_name text;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into st from public.lc151_students where uid = auth.uid() or (public._lc72_email() <> '' and email = public._lc72_email()) order by joined_at limit 1;
  if st.id is not null then select name into v_name from public.lc151_partners where slug = st.partner; end if;
  return jsonb_build_object('ok', true,
    'partner', case when p.slug is not null then jsonb_build_object('slug', p.slug, 'name', p.name, 'share_pct', p.share_pct) end,
    'student_of', case when st.id is not null then jsonb_build_object('slug', st.partner, 'name', v_name, 'since', st.joined_at) end);
end $$;

-- ================= communities: a partner community is for him, his students and the owner =================
create or replace function public._lc151_comm_ok(p_code text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_code, 'main') = 'main' or public._lc151_admin()
    or exists (select 1 from public.lc65_communities c where c.code = p_code and (c.partner is null or c.partner = public._lc72_email()
      or exists (select 1 from public.lc151_students s where s.partner = c.code and s.uid = auth.uid()))) $$;
create or replace function public.lc65_c39_list(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'status', 200, 'reason', 'auth'); end if;
  return jsonb_build_object('ok', true, 'status', 200, 'communities', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'partner', partner) order by (code = 'main') desc, name), '[]'::jsonb)
    from public.lc65_communities c where public._lc151_comm_ok(c.code)));
end $$;
create or replace function public._lc151_tg_post() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.community, 'main') <> 'main' and exists (select 1 from public.lc65_communities c where c.code = new.community and c.partner is not null) and not public._lc151_comm_ok(new.community) then
    raise exception 'not_in_community' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists lc151_post_guard on public.lc65_posts;
create trigger lc151_post_guard before insert on public.lc65_posts for each row execute function public._lc151_tg_post();

-- ================= the Content Studio (LC150) for partners: his students only, the same permission rules =================
do $c$ declare k text; begin
  for k in select conname from pg_constraint where conrelid = 'public.lc150_recorded'::regclass and contype = 'c' loop
    execute 'alter table public.lc150_recorded drop constraint ' || quote_ident(k);
  end loop;
  alter table public.lc150_recorded add constraint lc150_recorded_ref_len check (char_length(ref) <= 120);
exception when undefined_table then null; end $c$;

create or replace function public.lc150_mark(p_ref text, p_format text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare f text := lower(coalesce(p_format, '')); sc text := public._lc151_scope(); k text;
begin
  if coalesce(p_ref, '') !~ '^[a-z]:[A-Za-z0-9:_-]{1,78}$' or f not in ('schedule', 'proof', 'future', 'feedback', 'board') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  k := case when sc = '' then p_ref else sc || '|' || p_ref end;
  if coalesce(p_on, true) then
    insert into public.lc150_recorded (ref, formats) values (k, array[f])
    on conflict (ref) do update set formats = (select array_agg(distinct x) from unnest(lc150_recorded.formats || array[f]) x), at = now();
  else
    update public.lc150_recorded set formats = array_remove(formats, f) where ref = k;
    delete from public.lc150_recorded where ref = k and cardinality(formats) = 0;
  end if;
  return jsonb_build_object('ok', true, 'formats', coalesce((select to_jsonb(formats) from public.lc150_recorded where ref = k), '[]'::jsonb));
end $$;

create or replace function public.lc150_queue() returns jsonb language plpgsql security definer set search_path = public as $$
declare sch jsonb := '[]'::jsonb; prf jsonb := '[]'::jsonb; fbk jsonb := '[]'::jsonb; r record; c public.lc141_consent;
  hs int := 0; hp int := 0; hf int := 0; inv public.lc126_invites; lk record; first jsonb; last jsonb; n int; rec jsonb; fat timestamptz;
  sc text := public._lc151_scope(); pre text;
begin
  pre := case when sc = '' then '' else sc || '|' end;
  -- schedules: the newest snapshot per person
  for r in select distinct on (who) * from public.lc150_plans order by who, at desc loop
    exit when jsonb_array_length(sch) >= 200;
    inv := null; if r.token is not null then select * into inv from public.lc126_invites where token = r.token; end if;
    if sc <> '' and not public._lc151_mine(sc, coalesce(r.uid, inv.claimed_uid), r.token, coalesce(r.device, inv.opened_device)) then continue; end if;
    c := public._lc150_consent(coalesce(r.uid, inv.claimed_uid), r.token, coalesce(r.device, inv.opened_device));
    if c.device is null or not c.master or not c.game then hs := hs + 1; continue; end if;
    select plan, at, count(*) over () into first, fat, n from public.lc150_plans where who = r.who order by at asc limit 1;
    lk := null; select * into lk from public.lc59_links where user_id = coalesce(r.uid, inv.claimed_uid) order by last_at desc nulls last limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = pre || 'p:' || r.who;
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
    if sc <> '' and not public._lc151_mine(sc, r.uid, r.token, null) then continue; end if;
    c := public._lc150_consent(r.uid, r.token, null);
    if c.device is null or not c.master then hp := hp + 1; continue; end if;
    lk := null; select * into lk from public.lc59_links where user_id = r.uid and start_rating > 0 and last_rating > 0
      order by (last_rating - start_rating) desc limit 1;
    inv := null; select * into inv from public.lc126_invites where claimed_uid = r.uid order by claimed_at desc nulls last limit 1;
    first := null; last := null;
    select plan into first from public.lc150_plans where uid = r.uid or (inv.token is not null and who = 't:' || inv.token) order by at asc limit 1;
    select plan into last from public.lc150_plans where uid = r.uid or (inv.token is not null and who = 't:' || inv.token) order by at desc limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = pre || 'u:' || r.uid::text;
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
    if sc <> '' and not public._lc151_mine(sc, r.uid, r.token, r.device) then continue; end if;
    c := public._lc150_consent(r.uid, r.token, r.device);
    if c.device is null or not c.master or not (r.quote_ok or (c.feedback and r.trigger is null)) then hf := hf + 1; continue; end if;
    inv := null; if r.token is not null then select * into inv from public.lc126_invites where token = r.token; end if;
    lk := null; select * into lk from public.lc59_links where user_id = coalesce(r.uid, inv.claimed_uid) order by last_at desc nulls last limit 1;
    select to_jsonb(formats) into rec from public.lc150_recorded where ref = pre || 'f:' || r.id::text;
    fbk := fbk || jsonb_build_array(jsonb_build_object(
      'ref', 'f:' || r.id::text, 'at', r.created_at, 'problem', r.problem, 'result', r.result, 'praise', r.praise, 'improve', r.improve,
      'rating', r.rating, 'feature', r.feature, 'trigger', r.trigger, 'quote_ok', r.quote_ok,
      'elo', lk.last_rating, 'start', lk.start_rating, 'tier', public._lc150_tier(coalesce(r.uid, inv.claimed_uid), r.token),
      'names', public._lc150_names(c, coalesce(lk.uname, inv.username), inv.name), 'recorded', coalesce(rec, '[]'::jsonb)));
  end loop;
  return jsonb_build_object('ok', true, 'schedules', sch, 'proof', prf, 'feedback', fbk, 'scope', case when sc = '' then 'owner' else 'partner' end,
    'hidden', jsonb_build_object('schedules', hs, 'proof', hp, 'feedback', hf), 'at', now());
end $$;

create or replace function public.lc150_history(p_ref text) returns jsonb language plpgsql security definer set search_path = public as $$
declare w text; c public.lc141_consent; r public.lc150_plans; sc text := public._lc151_scope();
begin
  if coalesce(p_ref, '') !~ '^[pu]:' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p_ref like 'p:%' then w := substr(p_ref, 3);
    select * into r from public.lc150_plans where who = w order by at desc limit 1;
  else
    select * into r from public.lc150_plans where uid = substr(p_ref, 3)::uuid order by at desc limit 1; w := r.who;
  end if;
  if r.id is null then return jsonb_build_object('ok', true, 'items', '[]'::jsonb); end if;
  if sc <> '' and not public._lc151_mine(sc, r.uid, r.token, r.device) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  c := public._lc150_consent(r.uid, r.token, r.device);
  if c.device is null or not c.master then return jsonb_build_object('ok', false, 'error', 'no_permission'); end if;
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(jsonb_build_object('at', x.at, 'plan', x.plan) order by x.at)
    from (select * from public.lc150_plans where who = w order by at desc limit 12) x), '[]'::jsonb));
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- ================= the clock =================
do $j$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc151-ledger';
    perform cron.schedule('lc151-ledger', '*/15 * * * *', 'select public.lc151_tick()');
  end if;
end $j$;

-- ================= grants =================
revoke all on function public._lc151_admin(), public._lc151_me(), public._lc151_scope(), public._lc151_code(text), public._lc151_mine(text, uuid, text, text),
  public._lc151_tg_attrib(), public._lc151_payments(), public._lc151_refresh(), public._lc151_totals(text), public._lc151_comm_ok(text), public._lc151_tg_post(),
  public.lc151_tick() from public, anon, authenticated;
revoke all on function public.lc151_partner_save(jsonb), public.lc151_join(text, text, boolean), public.lc151_partners_list(), public.lc151_dashboard(text),
  public.lc151_payout_add(text, int, text, date), public.lc151_student_move(bigint, text), public.lc151_student_add(text, text), public.lc151_message(text, bigint[], text),
  public.lc151_me() from public;
grant execute on function public.lc151_join(text, text, boolean) to anon, authenticated;
revoke execute on function public.lc151_partner_save(jsonb), public.lc151_partners_list(), public.lc151_dashboard(text), public.lc151_payout_add(text, int, text, date),
  public.lc151_student_move(bigint, text), public.lc151_student_add(text, text), public.lc151_message(text, bigint[], text), public.lc151_me() from anon;
grant execute on function public.lc151_partner_save(jsonb), public.lc151_partners_list(), public.lc151_dashboard(text), public.lc151_payout_add(text, int, text, date),
  public.lc151_student_move(bigint, text), public.lc151_student_add(text, text), public.lc151_message(text, bigint[], text), public.lc151_me() to authenticated;
-- the community list and the Content Studio functions keep their earlier grants (authenticated)
grant execute on function public.lc65_c39_list(jsonb), public.lc150_queue(), public.lc150_history(text), public.lc150_mark(text, text, boolean) to authenticated;
revoke execute on function public.lc150_queue(), public.lc150_history(text), public.lc150_mark(text, text, boolean) from anon;
