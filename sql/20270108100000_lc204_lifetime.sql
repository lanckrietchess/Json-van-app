-- LC204 (9.140.0, asked by Kyenzo on 1 Jan 2027): lifetime access. "ik denk dat ik mijn eerste 100 klanten €200 voor lifetime access, mijn volgende 100 klanten
-- €400 ... kies maar hoe je dit doet": 100 places at EUR 200, then 50 at 300, then 50 at 400, one payment, no subscription; after that it closes and the
-- year comes back. What somebody paid for a month of Pro comes off the price.
--   1. a third plan in the sales table ('lifetime') and in the stored consents
--   2. lc204_seats        one row per payment: the number of the place, the payment at Stripe, the hello, the video for the first ten
--   3. _lc204_offer(e)    the one place that decides the price (the page, the chat of /start and the payment ask it); lc204_state() for the app
--   4. _lc204_paid / _lc204_refund   only for the payment function
--   5. lc204_admin / lc204_save / lc204_video   the owner; lc204_hello() the first message in the chat, every five minutes
-- Runs twice without harm. Test: python3 tests/lc204_sql.test.py

-- ================= 1. the plan =================
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'arena.lc34_pro_sales'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'yearly' and pg_get_constraintdef(oid) !~ 'lifetime' loop execute format('alter table arena.lc34_pro_sales drop constraint %I', c); end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'arena.lc34_pro_sales'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'lifetime') then
    alter table arena.lc34_pro_sales add constraint lc34_pro_sales_plan_ck check (plan in ('yearly', 'monthly', 'lifetime')); end if;
  if to_regclass('public.lc99_consents') is not null then
    for c in select conname from pg_constraint where conrelid = 'public.lc99_consents'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'yearly' and pg_get_constraintdef(oid) !~ 'lifetime' loop execute format('alter table public.lc99_consents drop constraint %I', c); end loop;
    if not exists (select 1 from pg_constraint where conrelid = 'public.lc99_consents'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'lifetime') then
      alter table public.lc99_consents add constraint lc99_consents_flow_ck check (flow in ('trial', 'downsell', 'annual25', 'yearly', 'monthly', 'vip', 'vip_monthly', 'tokens', 'kids', 'vault', 'sprint', 'lifetime')); end if;
  end if;
  for c in select conname from pg_constraint where conrelid = 'public.lc155_cfg'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'offer' and pg_get_constraintdef(oid) !~ 'life' loop execute format('alter table public.lc155_cfg drop constraint %I', c); end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.lc155_cfg'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'life') then
    alter table public.lc155_cfg add constraint lc155_cfg_k_ck check (k in ('offer', 'links', 'counts', 'life')); end if;
end $$;

-- ================= 2. the places =================
create table if not exists public.lc204_seats (
  session_id text primary key, seat int not null check (seat between 1 and 1000), email text not null default '', cents int not null default 0, pi text not null default '',
  bonus boolean not null default false, gift boolean not null default false, paid_at timestamptz not null default now(), hello_at timestamptz, video_at timestamptz, refunded_at timestamptz);
create unique index if not exists lc204_seat_uq on public.lc204_seats (seat) where refunded_at is null;
create index if not exists lc204_mail_ix on public.lc204_seats (lower(email));
alter table public.lc204_seats enable row level security;
revoke all on public.lc204_seats from public, anon, authenticated;
-- a payment belongs to the books: "Delete my account" leaves this row, like the sales table itself

create or replace function public._lc204_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select '{"on": true, "steps": [{"n": 100, "c": 20000}, {"n": 50, "c": 30000}, {"n": 50, "c": 40000}], "bonus": 10, "min_cents": 5000}'::jsonb || public._lc155_get('life') $$;

-- ================= 3. the price =================
-- everything this address really paid for Pro or VIP, minus what went back; a lifetime payment itself never counts
create or replace function public._lc204_credit(p_email text) returns int language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); n int := 0;
begin
  if e = '' or exists (select 1 from public.lc191_refunds where email = e) then return 0; end if;
  select coalesce(sum(x.cents), 0) into n from public._lc151_payments() x where x.email = e and x.status = 'paid' and x.product in ('pro', 'vip')
    and not exists (select 1 from public.lc204_seats s where 'app:' || s.session_id = x.ref);
  return greatest(0, n);
end $$;
create or replace function public._lc204_offer(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); c jsonb := public._lc204_cfg(); why text := 'ok'; sold int; x record; cum int := 0; st int := 0; full_c int; cap int; nxt int; cr int := 0;
begin
  select count(*) into sold from public.lc204_seats where refunded_at is null;
  for x in select (v ->> 'n')::int as n, (v ->> 'c')::int as cc, o from jsonb_array_elements(c -> 'steps') with ordinality as t(v, o) order by o loop
    if full_c is not null then nxt := x.cc; exit; end if;
    if sold < cum + x.n then st := x.o; full_c := x.cc; cap := cum + x.n; end if;
    cum := cum + x.n;
  end loop;
  if coalesce((c ->> 'on')::boolean, false) is not true then why := 'off'; elsif full_c is null then why := 'sold_out'; elsif e = '' then why := 'sign_in';
  elsif exists (select 1 from public.lc204_seats s join public.licenses l on lower(l.email) = e and l.tier >= 2 and coalesce(l.revoked, false) = false and l.expires_at > now() + interval '20 years' where lower(s.email) = e and s.refunded_at is null)
    then why := 'already'; end if;
  if full_c is not null and e <> '' then cr := least(public._lc204_credit(e), greatest(0, full_c - greatest(100, coalesce((c ->> 'min_cents')::int, 5000)))); end if;
  return jsonb_build_object('why', why, 'step', st, 'full_cents', full_c, 'credit_cents', cr, 'cents', full_c - cr, 'cap', cap, 'next_cents', nxt, 'steps', c -> 'steps',
    'taken', case when sold >= 10 then sold end, 'left', case when sold >= 10 then cap - sold end, 'bonus', sold < coalesce((c ->> 'bonus')::int, 0));   /* how many are gone is shown from ten on */
end $$;
create or replace function public.lc204_state() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); s public.lc204_seats;
begin
  if e <> '' then select * into s from public.lc204_seats where lower(email) = e and refunded_at is null order by paid_at desc limit 1; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc204_offer(e),
    'mine', case when s.session_id is null then null else jsonb_build_object('n', s.seat, 'at', s.paid_at, 'cents', s.cents, 'bonus', s.bonus,
      'gift', s.gift, 'refund_until', case when not s.gift and now() < s.paid_at + interval '14 days 12 hours' and not exists (select 1 from public.lc191_refunds where email = e) then s.paid_at + interval '14 days 12 hours' end) end);
end $$;

-- ================= 4. the payment function =================
create or replace function public._lc204_paid(p_session text, p_pi text, p_email text, p_cents int, p_gift boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.lc204_seats; n int;
begin
  perform pg_advisory_xact_lock(204204);
  select * into s from public.lc204_seats where session_id = p_session;
  if s.session_id is null then
    select min(g) into n from generate_series(1, 1000) g where not exists (select 1 from public.lc204_seats z where z.seat = g and z.refunded_at is null);
    insert into public.lc204_seats (session_id, seat, email, cents, pi, gift, bonus) values (p_session, n, lower(btrim(coalesce(p_email, ''))), greatest(0, coalesce(p_cents, 0)), coalesce(p_pi, ''), coalesce(p_gift, false), n <= coalesce((public._lc204_cfg() ->> 'bonus')::int, 0)) returning * into s;
  end if;
  return jsonb_build_object('ok', true, 'seat', s.seat, 'bonus', s.bonus);
end $$;
-- the money went back (Stripe says so, or the member asked it in the app): the place is free again, Pro closes
create or replace function public._lc204_refund(p_pi text, p_self boolean, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.lc204_seats; u uuid; why text := left(btrim(regexp_replace(coalesce(p_reason, ''), '[<>]', '', 'g')), 300);
begin
  if coalesce(p_pi, '') = '' then return jsonb_build_object('ok', false); end if;
  select * into s from public.lc204_seats where pi = p_pi for update; if s.session_id is null then return jsonb_build_object('ok', false); end if;
  if s.refunded_at is not null then return jsonb_build_object('ok', true, 'again', true); end if;
  update public.lc204_seats set refunded_at = now() where session_id = s.session_id;
  if s.gift then perform public._lc171_refund(p_pi); return jsonb_build_object('ok', true, 'cents', s.cents); end if;   -- a gift (LC205): the card stops, nobody else's money is involved
  update public.licenses set revoked = true, status = 'revoked' where upper(license_key) in (select upper(license_key) from arena.lc34_pro_sales where session_id = s.session_id and license_key is not null);
  update arena.lc34_pro_sales set status = 'refunded' where session_id = s.session_id;
  insert into public.lc191_refunds (email, sub_id, cents, reason) values (lower(s.email), 'life:' || s.session_id, s.cents, why) on conflict (email) do update set reason = excluded.reason;
  if p_self then
    select id into u from auth.users where lower(email) = lower(s.email) limit 1;
    if u is not null then
      perform public._lc72_post(u, false, 'chat', 'I asked my money back for lifetime access.' || case when why <> '' then ' Why: ' || why else '' end, null, null);
      perform public._lc72_post(u, true, 'auto', 'Your money is on its way back: the full amount, to the card you paid with. Most banks show it within 5 to 10 days. Pro is closed now; every game review stays free. Thank you for trying it, and for telling me why.', null, null);
      update public.lc72_threads set priority = true, priority_at = now(), owner_unread = owner_unread + 1 where user_id = u;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'cents', s.cents);
end $$;

-- ================= 5. hello, and the owner =================
-- the first message, as soon as the buyer has an account: who they are, and for the first ten the question that starts the video about their own game
create or replace function public.lc204_hello() returns int language plpgsql security definer set search_path = public as $$
declare s record; n int := 0;
begin
  for s in select x.session_id, x.seat, x.bonus, u.id as uid, nullif(split_part(btrim(coalesce(m.name, '')), ' ', 1), 'Member') as nm from public.lc204_seats x join auth.users u on lower(u.email) = lower(x.email) left join public.lc65_members m on m.user_id = u.id
      where x.hello_at is null and x.refunded_at is null and not x.gift and x.paid_at > now() - interval '60 days' order by x.paid_at limit 20 loop
    update public.lc204_seats set hello_at = now() where session_id = s.session_id;
    perform public._lc72_post(s.uid, true, 'auto', 'Welcome' || coalesce(', ' || nullif(s.nm, ''), '') || '. You are number ' || s.seat || ' with lifetime access. Thank you, this helps me build it. '
      || case when s.bonus then 'You are one of the first, so I make a video about one of your own games. Which game should I take? Send me the link here, or just write “pick one”.' else 'What is the first thing you want to fix in your chess? Tell me here, I read everything myself.' end, null, null);
    n := n + 1;
  end loop;
  return n;
end $$;
create or replace function public.lc204_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc204_cfg(), 'offer', public._lc204_offer(''), 'sold', (select count(*) from public.lc204_seats where refunded_at is null),
    'cents', (select coalesce(sum(cents), 0) from public.lc204_seats where refunded_at is null), 'back', (select count(*) from public.lc204_seats where refunded_at is not null),
    'list', coalesce((select jsonb_agg(j order by (j ->> 'n')::int desc) from (select jsonb_build_object('id', s.session_id, 'n', s.seat, 'email', s.email, 'name', coalesce(nullif(m.name, 'Member'), ''), 'uid', u.id, 'at', s.paid_at, 'cents', s.cents, 'bonus', s.bonus, 'video', s.video_at is not null) as j
      from public.lc204_seats s left join auth.users u on lower(u.email) = lower(s.email) left join public.lc65_members m on m.user_id = u.id where s.refunded_at is null order by s.paid_at desc limit 300) z), '[]'::jsonb));
end $$;
create or replace function public.lc204_video(p_session text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._lc_require_admin(); update public.lc204_seats set video_at = case when p_on then now() end where session_id = p_session; return jsonb_build_object('ok', found); end $$;
create or replace function public.lc204_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc155_get('life'); x jsonb;
begin
  perform public._lc_require_admin();
  if jsonb_typeof(p -> 'on') = 'boolean' then c := c || jsonb_build_object('on', p -> 'on'); end if;
  if p ? 'bonus' then if coalesce(p ->> 'bonus', '') !~ '^[0-9]{1,2}$' then return jsonb_build_object('ok', false, 'error', 'bad_bonus'); end if; c := c || jsonb_build_object('bonus', (p ->> 'bonus')::int); end if;
  if p ? 'steps' then
    if jsonb_typeof(p -> 'steps') <> 'array' or jsonb_array_length(p -> 'steps') not between 1 and 5 then return jsonb_build_object('ok', false, 'error', 'bad_steps'); end if;
    for x in select * from jsonb_array_elements(p -> 'steps') loop
      if coalesce(x ->> 'n', '') !~ '^[1-9][0-9]{0,2}$' or coalesce(x ->> 'c', '') !~ '^[1-9][0-9]{3,5}$' or (x ->> 'c')::int not between 5000 and 200000 then return jsonb_build_object('ok', false, 'error', 'bad_steps'); end if; end loop;
    c := c || jsonb_build_object('steps', (select jsonb_agg(jsonb_build_object('n', (v ->> 'n')::int, 'c', (v ->> 'c')::int) order by o) from jsonb_array_elements(p -> 'steps') with ordinality t(v, o)));
  end if;
  insert into public.lc155_cfg (k, v) values ('life', c) on conflict (k) do update set v = excluded.v;
  return public.lc204_admin();
end $$;

-- ================= 6. what already exists knows the plan =================
-- the month page (LC174): a lifetime member gets the same first month as everybody (goal, three steps a week, the numbers), and no end date after it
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
  if pl = 'lifetime' or en > now() + interval '20 years' then   -- bought, or unwrapped as a gift
    return jsonb_build_object('kind', case when now() <= s + interval '38 days' then 'month' else 'year' end, 'start', s, 'end', case when now() <= s + interval '38 days' then s + interval '1 month' end, 'first', now() <= s + interval '38 days', 'renews', false, 'vip', l.tier = 3, 'life', true); end if;
  y := case when pl is not null then pl = 'yearly' else en is null or en > now() + interval '62 days' or (l.source <> 'stripe' and en > l.created_at + interval '100 days') end;
  if a is not null and (a ->> 'in_trial')::boolean is true then k := 'trial'; en := coalesce((a ->> 'month_ends')::timestamptz, en); ren := true;
  elsif y then k := 'year'; f := false;
  else
    ren := l.source in ('stripe', 'payment_link');
    if a is not null and (a ->> 'month_ends')::timestamptz > now() then en := (a ->> 'month_ends')::timestamptz; end if;
    if l.source = 'gift' then k := 'gift'; elsif exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'lc172_given') and exists (select 1 from public.lc172_given g where g.license_key = l.license_key) then k := 'given'; end if;
  end if;
  if k <> 'year' and now() > s + interval '45 days' then f := false; end if;      -- a second month (fourteen free days and a month = 45)
  return jsonb_build_object('kind', k, 'start', s, 'end', en, 'first', f, 'renews', ren, 'vip', l.tier = 3) || case when k = 'trial' then jsonb_build_object('free', coalesce((select z.trial_days from public.lc155_claims z where z.email = e and z.trial_days > 0), 14)) else '{}'::jsonb end;
end $$;
-- his phone (LC203): "bought lifetime access", not "a year"
create or replace function public._lc203_sales_note() returns int language plpgsql security definer set search_path = public as $$
declare p record; n int := 0; what text;
begin
  if to_regprocedure('public._lc151_payments()') is null or not public._lc187_awake() then return 0; end if;
  for p in select x.*, s.token as tok, s.lead_id as ld, coalesce(nullif(nullif(split_part(btrim(coalesce(mb.name, '')), ' ', 1), 'Member'), ''), nullif(s.name, ''), nullif(left(split_part(x.email, '@', 1), 3), '') || '…', 'Somebody') as who
      from (select ref, email, device, product, cents, at from public._lc151_payments() where status = 'paid' and at > now() - interval '24 hours'
        union all select 'trial:' || tr.session_id, lower(coalesce(tr.email, '')), '', 'trial', 0, tr.started_at from public.lc73_trials tr where tr.started_at > now() - interval '24 hours' and not tr.cancelled) x
      left join auth.users u on lower(u.email) = x.email and x.email <> '' left join public.lc65_members mb on mb.user_id = u.id
      left join lateral (select y.name, y.token, y.lead_id from public.lc203_starts y where y.device = x.device and x.device <> '' order by y.opened_at desc limit 1) s on true
      where not public._lc139_admin_email(x.email) and not exists (select 1 from public.lc187_notes z where z.k = 'road' and z.ref = 'sale-' || x.ref) order by x.at limit 20 loop
    what := case when p.product in ('pro', 'vip') and exists (select 1 from public.lc204_seats z where 'app:' || z.session_id = p.ref) then ' bought lifetime access' else
      case p.product when 'trial' then ' started the free days of Pro' when 'pro' then case when p.ref like 'sub:renewal%' then ' stays another ' else ' bought a ' end || case when p.cents >= 15000 then 'year' else 'month' end || ' of Pro'
      when 'vip' then ' bought VIP' when 'book' then ' bought your book' when 'vault' then ' bought the Review Vault' when 'tokens' then ' bought tokens' when 'kids' then ' started Kids' else ' bought something' end end;
    if public._lc187_note('road', 'sale-' || p.ref, coalesce(p.tok, ''), p.ld, p.cents, p.who || what || chr(10) || case when p.cents > 0 then '€' || to_char(p.cents / 100.0, 'FM999990.00') || '. ' else '' end
      || case when p.product in ('pro', 'vip', 'trial') then 'Say hello now, and ask what this month should do for them.' else 'Say thank you now, and ask what they want to get better at.' end) then n := n + 1; end if;
  end loop;
  return n;
exception when undefined_table or undefined_column or undefined_function then raise notice 'lc203 sales: %', sqlerrm; return n;
end $$;
-- fourteen free days instead of seven ("maar misschien kunnen we wel 2 weken geven"): for who says no to paying today; the owner's own number still wins
create or replace function public._lc155_trial_days() returns int language plpgsql stable security definer set search_path = public as $$
declare d jsonb;
begin
  if to_regclass('public.lc89_cfg') is not null then execute $q$select v->'trial_days' from public.lc89_cfg where k = 'paywall'$q$ into d; end if;
  if d is not null and jsonb_typeof(d) = 'number' and d::text ~ '^[0-9]{1,2}$' and d::text::int <= 30 then return least(20, d::text::int); end if;
  return 14;
end $$;

do $$ declare f text; begin
  foreach f in array array['public._lc204_cfg()', 'public._lc204_credit(text)', 'public._lc204_offer(text)', 'public._lc204_paid(text, text, text, int, boolean)', 'public._lc204_refund(text, boolean, text)', 'public.lc204_hello()', 'public._lc174_span(text)', 'public._lc203_sales_note()', 'public._lc155_trial_days()'] loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop;
  execute 'revoke all on function public.lc204_state() from public'; execute 'grant execute on function public.lc204_state() to anon, authenticated';
  foreach f in array array['public.lc204_admin()', 'public.lc204_save(jsonb)', 'public.lc204_video(text, boolean)'] loop execute 'revoke all on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated'; end loop;
end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('lc204-hello', '2-59/5 * * * *', 'select public.lc204_hello()'); end if;
end $$;
