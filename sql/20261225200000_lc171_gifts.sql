-- LC171 (9.128.0, asked by Kyenzo on 24 Dec 2026): "dat ze het als cadeau kunnen kopen voor een ander e-mailadres, als cadeau en verrassing: de
-- afrekening en de meldingen gaan via het ene, het account op het andere, en het begint pas als dat adres actief wordt."
--   * Before (LC36 / LC76): a gift was a licence of 365 days from the moment of PAYING, and it only worked with the exact e-mail address.
--   * Now: the giver pays once and gets a card with a secret link (/g/<code>). Nothing is ever sent to the receiver by us: it stays a surprise.
--     The receiver unwraps it, signs in with any address and only THEN the licence is made (now + 1 month / 1 year, after the time they already paid for).
--     Who signs in with the address the giver typed finds the gift waiting without the link.
--   * Until it is opened every message goes to the giver (coach chat, e-mail when the mail server is set up); after that the receiver has his own.
--   * Money: one payment, no renewal. A full refund takes an unopened gift back and ends an opened one (_lc171_refund).
-- No grants on the table: the browser only reaches it through the functions below, with the giver's key (gkey) or the code on the card.
-- Safe to run more than once. Run after 20261113140000_lc76_gifts.sql and 20261225100000_lc170_weekly_mail.sql. Test: python3 tests/lc171_sql.test.py

create table if not exists public.lc171_gifts (
  id bigserial primary key,
  code text not null unique check (code ~ '^[2-9A-HJKMNP-Z]{12}$'),      -- on the card
  gkey text not null unique check (gkey ~ '^[0-9a-f]{40}$'),             -- the giver's own page
  plan text not null check (plan in ('month', 'year')), cents int not null check (cents between 100 and 100000),
  status text not null default 'new' check (status in ('new', 'paid', 'opened', 'refunded')),
  from_name text not null default '', to_name text not null default '', note text not null default '',
  from_email text not null default '', from_uid uuid, to_email text not null default '',
  session_id text unique, payment_intent text,
  created_at timestamptz not null default now(), paid_at timestamptz, seen_at timestamptz, opened_at timestamptz, refunded_at timestamptz,
  opened_uid uuid, opened_email text, license_key text, until timestamptz,
  nudged_at timestamptz, ending_at timestamptz);   -- the one reminder to the giver (still wrapped) and the one to the receiver (it ends)
create index if not exists lc171_gifts_to on public.lc171_gifts (to_email) where status = 'paid' and to_email <> '';
create index if not exists lc171_gifts_from on public.lc171_gifts (from_email);
create index if not exists lc171_gifts_pi on public.lc171_gifts (payment_intent);
alter table public.lc171_gifts enable row level security;
revoke all on public.lc171_gifts from public, anon, authenticated;

-- mails of other features (functions/mail sends them in its next round, within 10 minutes); only filled while a mail server is set up
create table if not exists public.lc170_out (
  id bigserial primary key, to_email text not null, subject text not null, body text not null, href text not null default '', label text not null default '',
  created_at timestamptz not null default now(), next_at timestamptz not null default now(), sent_at timestamptz, tries int not null default 0, error text);
create index if not exists lc170_out_due on public.lc170_out (next_at) where sent_at is null;
alter table public.lc170_out enable row level security;
revoke all on public.lc170_out from public, anon, authenticated;

create or replace function public._lc171_txt(p text, n int) returns text language sql immutable set search_path = public as $$
  select btrim(left(regexp_replace(regexp_replace(coalesce(p, ''), '[<>]', '', 'g'), '[[:cntrl:]]+', ' ', 'g'), n)) $$;
create or replace function public._lc171_norm(p text) returns text language sql immutable set search_path = public as $$
  select left(upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')), 40) $$;
create or replace function public._lc171_mail_ok(p text) returns boolean language sql immutable set search_path = public as $$
  select coalesce(p ~ '^[^@[:space:]]{1,64}@[^@[:space:]]{1,120}\.[^@[:space:]]{2,24}$', false) $$;

-- a new gift, before the checkout (the stripe function; the price is its own, never the browser's)
create or replace function public._lc171_new(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; b bytea; c text; i int; fm text := lower(btrim(coalesce(p ->> 'from_email', ''))); tm text := lower(btrim(coalesce(p ->> 'to_email', '')));
  al constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- nothing that looks like something else on a printed card
begin
  if coalesce(p ->> 'plan', '') not in ('month', 'year') then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  if fm <> '' and not public._lc171_mail_ok(fm) then return jsonb_build_object('ok', false, 'reason', 'bad_email'); end if;
  if tm <> '' and not public._lc171_mail_ok(tm) then return jsonb_build_object('ok', false, 'reason', 'bad_recipient'); end if;
  b := extensions.gen_random_bytes(12); c := '';
  for i in 0..11 loop c := c || substr(al, 1 + get_byte(b, i) % 31, 1); end loop;
  insert into public.lc171_gifts (from_uid, code, gkey, plan, cents, from_name, to_name, note, from_email, to_email)
  values ((select id from auth.users where lower(email) = lower(coalesce(p ->> 'account', '')) and coalesce(p ->> 'account', '') <> '' limit 1), c, encode(extensions.gen_random_bytes(20), 'hex'), p ->> 'plan', (p ->> 'cents')::int, public._lc171_txt(p ->> 'from_name', 40), public._lc171_txt(p ->> 'to_name', 40), public._lc171_txt(p ->> 'note', 300), fm, tm)
  returning * into g;
  return jsonb_build_object('ok', true, 'id', g.id, 'key', g.gkey);
end $$;

-- what the giver sees. The code only exists for them once it is paid.
create or replace function public._lc171_view(g public.lc171_gifts) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('key', g.gkey, 'code', case when g.status = 'new' then null else g.code end, 'plan', g.plan, 'cents', g.cents, 'status', g.status, 'from_name', g.from_name, 'to_name', g.to_name,
    'note', g.note, 'to_email', g.to_email, 'paid_at', g.paid_at, 'from_email', g.from_email, 'seen', g.seen_at is not null, 'opened_at', g.opened_at, 'until', g.until,
    'thanks', (select body from public.lc76_thanks where g.license_key is not null and gkey = g.license_key order by id desc limit 1)) $$;

-- one message: in the coach chat when that person has an account, by e-mail too when the mail server is set up
create or replace function public._lc171_tell(p_uid uuid, p_email text, p_name text, p_subject text, p_body text, p_label text, p_href text) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_uid is not null then
    begin perform public._lc72_post(p_uid, true, 'auto', left(p_body, 2000), jsonb_build_object('label', p_label, 'href', p_href), split_part(coalesce(p_name, ''), ' ', 1));
    exception when others then raise warning 'LC171 chat: %', sqlerrm; end;
  end if;
  if public._lc171_mail_ok(p_email) and coalesce((select ready from public.lc170_cfg where id = 1), false) then
    insert into public.lc170_out (to_email, subject, body, href, label) values (p_email, p_subject, p_body, p_href, p_label);
  end if;
exception when others then raise warning 'LC171 tell: %', sqlerrm;   -- a message never stops a payment or an unwrapping
end $$;
create or replace function public._lc171_day(p timestamptz) returns text language sql stable set search_path = public as $$ select to_char(p at time zone 'Europe/Brussels', 'FMDD FMMonth YYYY') $$;

-- paid (webhook, or the check after the checkout): once. No licence yet: their time starts when they open it.
create or replace function public._lc171_paid(p_id bigint, p_session text, p_intent text, p_email text, p_cents int) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; who text;
begin
  update public.lc171_gifts set status = 'paid', paid_at = now(), session_id = p_session, payment_intent = nullif(p_intent, ''), cents = coalesce(nullif(p_cents, 0), cents),
    from_email = case when public._lc171_mail_ok(lower(btrim(coalesce(p_email, '')))) then lower(btrim(p_email)) else from_email end
  where id = p_id and status = 'new' returning * into g;
  if not found then return jsonb_build_object('ok', exists (select 1 from public.lc171_gifts where id = p_id and session_id = p_session and status <> 'new'), 'again', true); end if;
  if g.from_uid is null then update public.lc171_gifts set from_uid = (select id from auth.users where lower(email) = g.from_email limit 1) where id = g.id returning * into g; end if;
  who := coalesce(nullif(g.to_name, ''), 'your friend');
  perform public._lc171_tell(g.from_uid, g.from_email, g.from_name, 'Your gift for ' || who || ' is ready',
    'Thank you! Your gift for ' || who || ' is ready. The card with its secret link is on your gift page. Their time only starts when they open it, and I tell you when they do.', 'Open my gift page',
    '/gift?k=' || g.gkey);
  return jsonb_build_object('ok', true, 'id', g.id);
end $$;

-- money back in full: an unopened gift stops working, an opened one ends
create or replace function public._lc171_refund(p_intent text) returns boolean language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts;
begin
  update public.lc171_gifts set status = 'refunded', refunded_at = now() where payment_intent = p_intent and coalesce(p_intent, '') <> '' and status in ('paid', 'opened') returning * into g;
  if not found then return exists (select 1 from public.lc171_gifts where payment_intent = p_intent and status = 'refunded'); end if;
  if g.license_key is not null then update public.licenses set revoked = true where license_key = g.license_key; end if;
  return true;
end $$;

-- ===== the giver =====
create or replace function public.lc171_card(p_key text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'gift', public._lc171_view(g)) from public.lc171_gifts g where g.gkey = p_key), jsonb_build_object('ok', false, 'error', 'unknown')) $$;

-- signed in: every gift paid with this address
create or replace function public.lc171_mine() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'gifts', coalesce((select jsonb_agg(public._lc171_view(g) order by g.id desc) from (select * from public.lc171_gifts where status <> 'new' and (from_uid = auth.uid() or (public._lc26_email() <> '' and from_email = public._lc26_email())) order by id desc limit 50) g), '[]'::jsonb))
  where auth.uid() is not null $$;

-- names, message and address can change until it is opened
create or replace function public.lc171_edit(p_key text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; tm text := lower(btrim(coalesce(p ->> 'to_email', '')));
begin
  if tm <> '' and not public._lc171_mail_ok(tm) then return jsonb_build_object('ok', false, 'error', 'bad_recipient'); end if;
  if not exists (select 1 from public.lc171_gifts where gkey = p_key) then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if not public.lc7_rate_ok('lc171_edit', p_key, 40, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  update public.lc171_gifts set from_name = public._lc171_txt(p ->> 'from_name', 40), to_name = public._lc171_txt(p ->> 'to_name', 40), note = public._lc171_txt(p ->> 'note', 300), to_email = tm
  where gkey = p_key and status = 'paid' returning * into g;
  if not found then return jsonb_build_object('ok', false, 'error', 'opened'); end if;
  return jsonb_build_object('ok', true, 'gift', public._lc171_view(g));
end $$;

-- ===== the receiver =====
-- the card's code: what is inside. No e-mail address ever leaves this function.
create or replace function public.lc171_look(p_code text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; c text := public._lc171_norm(p_code);
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if not public.lc7_rate_ok('lc171_look', p_device, 60, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  select * into g from public.lc171_gifts where code = c;
  if not found or g.status = 'new' then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if g.status = 'refunded' then return jsonb_build_object('ok', true, 'state', 'gone'); end if;
  if g.status = 'opened' then
    if auth.uid() is not null and g.opened_uid = auth.uid() then return jsonb_build_object('ok', true, 'state', 'mine', 'plan', g.plan, 'from_name', g.from_name, 'to_name', g.to_name, 'note', g.note, 'until', g.until); end if;
    return jsonb_build_object('ok', true, 'state', 'opened');
  end if;
  if g.seen_at is null then update public.lc171_gifts set seen_at = now() where id = g.id; end if;
  return jsonb_build_object('ok', true, 'state', 'ready', 'plan', g.plan, 'from_name', g.from_name, 'to_name', g.to_name, 'note', g.note);
end $$;

-- signed in with the address the giver typed: the gift is waiting, also without the link
create or replace function public.lc171_waiting() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', true, 'codes', coalesce((select jsonb_agg(code order by id) from (select id, code from public.lc171_gifts where status = 'paid' and to_email = public._lc26_email() and public._lc26_email() <> '' order by id limit 5) q), '[]'::jsonb))
  where auth.uid() is not null $$;

-- unwrapped: now their time starts. After the Pro they already have, so no paid day is lost.
create or replace function public.lc171_open(p_code text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare g public.lc171_gifts; l public.licenses; uid uuid := auth.uid(); e text := public._lc26_email(); base timestamptz; u timestamptz; nm text; what text;
begin
  if uid is null or e = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if not public.lc7_rate_ok('lc171_open', uid::text, 30, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  select * into g from public.lc171_gifts where code = public._lc171_norm(p_code) for update;
  if not found or g.status = 'new' then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if g.status = 'refunded' then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  if g.status = 'opened' then
    if g.opened_uid = uid then return jsonb_build_object('ok', true, 'again', true, 'plan', g.plan, 'from_name', g.from_name, 'until', g.until, 'gkey', g.license_key, 'can_thank', g.from_email <> ''); end if;
    return jsonb_build_object('ok', false, 'error', 'opened');
  end if;
  -- a gift month has the price of a first month: one per account (the card still works for somebody else)
  if g.plan = 'month' and exists (select 1 from public.lc171_gifts where plan = 'month' and status = 'opened' and opened_email = e) then return jsonb_build_object('ok', false, 'error', 'month_once'); end if;
  base := greatest(now(), coalesce((select max(expires_at) from public.licenses where lower(email) = e and tier >= 2 and status = 'active' and coalesce(revoked, false) = false and expires_at > now()), now()));
  u := base + case when g.plan = 'month' then interval '1 month' else interval '1 year' end;
  l := public._lc_create_license(e, 'gift', case when g.plan = 'month' then 'Pro gift (1 month)' else 'Pro gift (1 year)' end, 2, false, u, 10,
    jsonb_build_object('source', 'gift', 'plan', case when g.plan = 'month' then 'monthly' else 'yearly' end, 'session', g.session_id, 'from', g.from_email, 'from_name', g.from_name, 'note', g.note, 'gift', g.id), 3);
  update public.lc171_gifts set status = 'opened', opened_at = now(), opened_uid = uid, opened_email = e, license_key = l.license_key, until = u where id = g.id;
  insert into public.lc76_gift_seen (email, gkey) values (e, l.license_key) on conflict do nothing;   -- LC76's own pop-up is not needed any more
  nm := coalesce(nullif(g.to_name, ''), 'Your friend'); what := case when g.plan = 'month' then 'month' else 'year' end;
  if g.from_uid is distinct from uid then
    perform public._lc171_tell(coalesce(g.from_uid, (select id from auth.users where lower(email) = g.from_email limit 1)), g.from_email, g.from_name, nm || ' opened your gift',
      nm || ' opened your gift. Their ' || what || ' of Pro started just now and runs until ' || public._lc171_day(u) || '. It stops by itself, nothing renews. Thank you for giving chess!', 'See my gift', '/gift?k=' || g.gkey);
  end if;
  perform public._lc171_tell(uid, e, g.to_name, 'Your ' || what || ' of Pro has started',
    'Welcome! ' || coalesce(nullif(g.from_name, ''), 'Somebody') || ' gave you a ' || what || ' of Pro. It runs until ' || public._lc171_day(u) || ' and stops by itself: no card, nothing renews. Start with your training schedule, I make it from your own games. Questions? Just write here.', 'Make my training schedule', '#system');
  return jsonb_build_object('ok', true, 'plan', g.plan, 'from_name', g.from_name, 'until', u, 'later', base > now() + interval '1 day', 'gkey', l.license_key, 'can_thank', g.from_email <> '');
end $$;

-- once a day: the giver hears after a week that the gift is still wrapped (once), the receiver hears three days before the end (once; not when he goes on)
create or replace function public._lc171_tick() returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc171_gifts; a int := 0; b int := 0;
begin
  for g in select * from public.lc171_gifts where status = 'paid' and nudged_at is null and paid_at < now() - interval '7 days' and paid_at > now() - interval '60 days' order by id limit 200 for update skip locked loop
    update public.lc171_gifts set nudged_at = now() where id = g.id; a := a + 1;
    perform public._lc171_tell(coalesce(g.from_uid, (select id from auth.users where lower(email) = g.from_email limit 1)), g.from_email, g.from_name, 'Your gift is still wrapped',
      'Your gift for ' || coalesce(nullif(g.to_name, ''), 'your friend') || ' is still wrapped. Did you give them the card? It is on your gift page. No hurry: their time only starts when they open it.', 'Open my gift page', '/gift?k=' || g.gkey);
  end loop;
  for g in select * from public.lc171_gifts where status = 'opened' and ending_at is null and until between now() and now() + interval '3 days' order by id limit 200 for update skip locked loop
    update public.lc171_gifts set ending_at = now() where id = g.id;
    if exists (select 1 from public.licenses l where lower(l.email) = g.opened_email and l.tier >= 2 and l.status = 'active' and coalesce(l.revoked, false) = false and (coalesce(l.lifetime, false) or l.expires_at > g.until + interval '12 hours')) then continue; end if;
    b := b + 1;
    perform public._lc171_tell(g.opened_uid, g.opened_email, g.to_name, 'Your gift ends on ' || public._lc171_day(g.until),
      'Your ' || case when g.plan = 'month' then 'month' else 'year' end || ' of Pro' || coalesce(' from ' || nullif(g.from_name, ''), '') || ' ends on ' || public._lc171_day(g.until) || '. You do not have to do anything: nothing renews, and your progress stays. Want to keep every course and your schedule? Then look at what fits you.', 'See what I can keep', '#upgrades');
  end loop;
  return jsonb_build_object('nudged', a, 'ending', b);
end $$;

-- ===== the owner =====
create or replace function public.lc171_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'paid', (select count(*) from public.lc171_gifts where status in ('paid', 'opened')), 'opened', (select count(*) from public.lc171_gifts where status = 'opened'),
    'cents', (select coalesce(sum(cents), 0) from public.lc171_gifts where status in ('paid', 'opened')), 'refunded', (select count(*) from public.lc171_gifts where status = 'refunded'),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plan', plan, 'cents', cents, 'status', status, 'from_name', from_name, 'from_email', from_email, 'to_name', to_name, 'to_email', to_email, 'paid_at', paid_at,
      'seen', seen_at is not null, 'opened_at', opened_at, 'opened_email', opened_email, 'until', until, 'code', code) order by id desc) from (select * from public.lc171_gifts where status <> 'new' order by id desc limit 100) q), '[]'::jsonb));
end $$;

-- the mails of the round (the mail function)
create or replace function public._lc170_out_due(p_max int) returns setof public.lc170_out language sql stable security definer set search_path = public as $$
  select * from public.lc170_out where sent_at is null and next_at <= now() and tries < 5 order by id limit greatest(1, least(coalesce(p_max, 20), 50)) $$;

-- a removed account: the receiver's address and account go, the giver's payment stays (tax), without the link to the account
create or replace function public._lc171_gone() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.lc171_gifts set opened_uid = null, opened_email = null, to_name = '', note = '' where opened_uid = old.id;
  update public.lc171_gifts set to_email = '' where to_email <> '' and to_email = lower(coalesce(old.email, ''));
  update public.lc171_gifts set from_uid = null where from_uid = old.id;
  delete from public.lc170_out where to_email = lower(coalesce(old.email, ''));
  return old;
end $$;
do $t$ begin
  if to_regclass('auth.users') is not null then
    drop trigger if exists lc171_user_gone on auth.users; create trigger lc171_user_gone after delete on auth.users for each row execute function public._lc171_gone();
  end if;
exception when others then raise notice 'lc171 trigger: %', sqlerrm; end $t$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname ~ '^_?lc171_' or p.proname = '_lc170_out_due') loop
    execute 'revoke all on function ' || r.sig || ' from public, anon, authenticated';
    if r.proname in ('lc171_card', 'lc171_edit', 'lc171_look') then execute 'grant execute on function ' || r.sig || ' to anon, authenticated'; end if;
    if r.proname in ('lc171_mine', 'lc171_waiting', 'lc171_open', 'lc171_admin') then execute 'grant execute on function ' || r.sig || ' to authenticated'; end if;
    if r.proname ~ '^_' and exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function ' || r.sig || ' to service_role'; end if;
  end loop;
end $g$;

-- every night: checkouts nobody finished, sent mails of a month ago, and the address of somebody who never opened a gift for two years
do $c$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'lc171-clean';
  perform cron.schedule('lc171-clean', '23 3 * * *', $j$delete from public.lc171_gifts where status = 'new' and created_at < now() - interval '3 days'; delete from public.lc170_out where created_at < now() - interval '30 days'; update public.lc171_gifts set to_email = '' where status = 'paid' and to_email <> '' and paid_at < now() - interval '2 years'$j$);
  perform cron.unschedule(jobid) from cron.job where jobname = 'lc171-tick';
  perform cron.schedule('lc171-tick', '11 16 * * *', 'select public._lc171_tick()');
exception when others then raise notice 'cron: %', sqlerrm; end $c$;
