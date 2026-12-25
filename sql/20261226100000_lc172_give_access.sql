-- LC172 (9.129.0, asked by Kyenzo on 24 Dec 2026): "zorg dat ik altijd nog elk soort subscription kan toewijzen aan een e-mailadres."
--   * One place for the owner: any plan (Pro, VIP, Kids, an e-book, the Review Vault, tokens) for any e-mail address, for any time. No payment, nothing
--     renews. Somebody without an account finds it at the first sign-in with that address; somebody with Pro keeps every day already paid for.
--   * What an address has now, a log of everything given, and a stop.
--   * Two faults found on the way: a refunded licence (revoked) kept working on the device that already had it (_lc_payload only looked at status),
--     and a paid Kids plan could never start, because the live table only takes tier 2 and 3: the Kids access now lives on kids_subs itself.
-- No grants on the table. Every function for the app asks _lc_require_admin() first. Safe to run more than once.
-- Run after 20261225200000_lc171_gifts.sql. Test: python3 tests/lc172_sql.test.py

alter table public.kids_subs add column if not exists until timestamptz;   -- the end of the paid Kids access (stripe.js: kidsPaid, kidsEvent)

create table if not exists public.lc172_given (
  id bigserial primary key, email text not null, uid uuid,
  what text not null check (what in ('pro', 'vip', 'kids', 'book', 'vault', 'tokens', 'pause')),   -- pause = the next payment of a paying member moved back (stripe.js: ownerTime)
  item text not null default '', amount int, until timestamptz, message text not null default '', note text not null default '',
  license_key text, given_at timestamptz not null default now(), told_at timestamptz, stopped_at timestamptz);
create index if not exists lc172_given_email on public.lc172_given (email);
alter table public.lc172_given enable row level security;
revoke all on public.lc172_given from public, anon, authenticated;

-- a stopped or refunded licence stops, also on a device that already has it
create or replace function public._lc_payload(l public.licenses, p_key_out text default null) returns jsonb language sql stable as $$
  with s as (
    select case
      when l.status = 'revoked' or coalesce(l.revoked, false) then 'revoked'
      when (l.source = 'skool' or not l.lifetime) and (l.expires_at is null or l.expires_at <= now()) then 'expired'
      else 'active'
    end as state
  )
  select jsonb_strip_nulls(jsonb_build_object(
    'ok',           s.state = 'active',
    'error',        case s.state when 'expired' then 'subscription_expired' when 'revoked' then 'revoked' else null end,
    'tier',         l.tier,
    'lifetime',     case when l.source = 'skool' then false else l.lifetime end,
    'expires_at',   l.expires_at,
    'daily_tokens', l.daily_tokens,
    'flags',        l.flags,
    'kind',         l.kind,
    'key',          p_key_out
  )) from s
$$;

-- Kids: the paid plan (kids_subs), what the owner gave, or an old licence
create or replace function public._kids_licensed(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); r jsonb;
begin
  if e = '' then return null; end if;
  select jsonb_build_object('plan', q.plan, 'until', q.until) into r from (
    select plan, until from public.kids_subs where lower(email) = e and status in ('paid', 'canceled') and until > now()
    union all select 'gift', until from public.lc172_given where email = e and what = 'kids' and stopped_at is null and until > now()) q order by q.until desc limit 1;
  if r is not null then return r; end if;
  begin execute 'select jsonb_build_object(''plan'', flags->>''plan'', ''until'', expires_at) from public.licenses where lower(email) = $1 and coalesce(revoked, false) = false
      and coalesce((flags->>''kids'')::boolean, false) and (expires_at is null or expires_at > now()) order by expires_at desc nulls first limit 1' into r using e;
  exception when undefined_table or undefined_column then r := null; end;
  return r;
end $$;

-- what one address has right now
create or replace function public._lc172_now(e text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a jsonb := '[]'::jsonb; x jsonb; k jsonb; n int;
begin
  select coalesce(jsonb_agg(jsonb_build_object('what', case when tier >= 3 then 'vip' else 'pro' end, 'until', expires_at, 'open', lifetime, 'paid', source in ('stripe', 'payment_link'), 'from', source, 'kind', kind) order by tier desc, expires_at desc nulls first), '[]'::jsonb)
    into a from public.licenses where lower(email) = e and tier >= 2 and status = 'active' and coalesce(revoked, false) = false and (coalesce(lifetime, false) or expires_at > now());
  k := public._kids_licensed(e); if k is not null then a := a || jsonb_build_array(jsonb_build_object('what', 'kids', 'until', k -> 'until', 'paid', k ->> 'plan' in ('month', 'year'))); end if;
  begin select coalesce(jsonb_agg(jsonb_build_object('what', 'book', 'item', g.item_id, 'title', i.title, 'paid', g.source <> 'owner')), '[]'::jsonb) into x from public.lc70_grants g join public.lc70_items i on i.id = g.item_id where g.email = e; a := a || x; exception when others then null; end;
  begin if exists (select 1 from public.rv_access where email = e and revoked_at is null) then a := a || jsonb_build_array(jsonb_build_object('what', 'vault', 'paid', exists (select 1 from public.rv_access where email = e and source = 'stripe'))); end if; exception when others then null; end;
  begin select coalesce(sum(tokens), 0) into n from public.lc36_token_credits where email = e and claimed_at is null; if n > 0 then a := a || jsonb_build_array(jsonb_build_object('what', 'tokens', 'amount', n)); end if; exception when others then null; end;
  return a;
end $$;

create or replace function public.lc172_who(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); u record; acc jsonb; l jsonb; p boolean := false;
begin
  perform public._lc_require_admin();
  if not public._lc171_mail_ok(e) then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  select id, created_at into u from auth.users where lower(email) = e limit 1;
  if u.id is not null then
    begin select jsonb_build_object('site', site, 'name', uname, 'rating', last_rating) into l from public.lc59_links where user_id = u.id limit 1; exception when others then l := null; end;
    acc := jsonb_build_object('since', u.created_at, 'chess', l);
  end if;
  begin p := exists (select 1 from public.lc151_partners where lower(email) = e and active); exception when others then p := false; end;
  return jsonb_build_object('ok', true, 'email', e, 'account', acc, 'now', public._lc172_now(e), 'partner', p,
    'card', exists (select 1 from public.licenses where lower(email) = e and tier >= 2 and status = 'active' and coalesce(revoked, false) = false and source in ('stripe', 'payment_link') and expires_at > now()));
end $$;

-- the message: in the coach chat when there is an account (now, or at the first sign-in), by e-mail too when the mail server is set up
create or replace function public._lc172_tell(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
declare g public.lc172_given; u uuid;
begin
  select * into g from public.lc172_given where id = p_id and told_at is null and stopped_at is null and message <> '' for update; if not found then return; end if;
  select id into u from auth.users where lower(email) = g.email limit 1; if u is null then return; end if;
  update public.lc172_given set told_at = now(), uid = u where id = g.id;
  perform public._lc171_tell(u, g.email, '', 'Something for you from Kyenzo', g.message, case g.what when 'book' then 'Open my books' when 'vault' then 'Open the Review Vault' when 'kids' then 'Open Kids mode' when 'tokens' then 'Review a game' else 'Make my training schedule' end,
    case g.what when 'book' then '#books' when 'vault' then '#review-vault' when 'kids' then '#kids' when 'tokens' then '#trim' else '#system' end);
exception when others then raise warning 'LC172 tell: %', sqlerrm;
end $$;

create or replace function public.lc172_give(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p ->> 'email', ''))); w text := coalesce(p ->> 'what', ''); g public.lc172_given; l public.licenses; base timestamptz; u timestamptz; m int := 0; d int := 0; n int; it text := '';
begin
  perform public._lc_require_admin();
  if not public._lc171_mail_ok(e) then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  if w not in ('pro', 'vip', 'kids', 'book', 'vault', 'tokens') then return jsonb_build_object('ok', false, 'error', 'bad_what'); end if;
  if w in ('pro', 'vip', 'kids') then
    if coalesce(p ->> 'until', '') <> '' then
      if (p ->> 'until') !~ '^\d{4}-\d{2}-\d{2}$' then return jsonb_build_object('ok', false, 'error', 'bad_date'); end if;
      begin u := ((p ->> 'until')::date + 1)::timestamp at time zone 'Europe/Brussels' - interval '1 minute'; exception when others then return jsonb_build_object('ok', false, 'error', 'bad_date'); end;   -- that day included
    else
      m := greatest(0, least(120, coalesce(nullif(p ->> 'months', '')::int, 0))); d := greatest(0, least(366, coalesce(nullif(p ->> 'days', '')::int, 0)));
      if m + d = 0 then return jsonb_build_object('ok', false, 'error', 'bad_time'); end if;
      if w = 'kids' then base := greatest(now(), coalesce((public._kids_licensed(e) ->> 'until')::timestamptz, now()));
      else base := greatest(now(), coalesce((select max(expires_at) from public.licenses where lower(email) = e and tier >= case when w = 'vip' then 3 else 2 end and status = 'active' and coalesce(revoked, false) = false and expires_at > now()), now())); end if;
      u := base + make_interval(months => m, days => d);
    end if;
    if u <= now() or u > now() + interval '21 years' then return jsonb_build_object('ok', false, 'error', 'bad_date'); end if;
  elsif w = 'book' then
    it := coalesce(p ->> 'item', ''); if not exists (select 1 from public.lc70_items where id = it) then return jsonb_build_object('ok', false, 'error', 'bad_item'); end if;
  elsif w = 'tokens' then
    n := coalesce(nullif(p ->> 'amount', '')::int, 0); if n < 1 or n > 20000 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  end if;
  insert into public.lc172_given (email, uid, what, item, amount, until, message, note)
  values (e, (select id from auth.users where lower(email) = e limit 1), w, it, n, u, left(btrim(coalesce(p ->> 'message', '')), 1500), left(btrim(coalesce(p ->> 'note', '')), 300)) returning * into g;
  if w in ('pro', 'vip') then
    l := public._lc_create_license(e, 'gift', case when w = 'vip' then 'VIP (from Kyenzo)' else 'Pro (from Kyenzo)' end, case when w = 'vip' then 3 else 2 end, false, u, 10,
      jsonb_build_object('source', 'gift', 'owner', true, 'vip', w = 'vip', 'from_name', 'Kyenzo', 'note', '', 'given', g.id), 3);
    update public.lc172_given set license_key = l.license_key where id = g.id;
    if w = 'vip' and m > 0 and coalesce(p ->> 'tokens', '1') <> '0' then   -- VIP has its tokens upfront: 500 a month, 7,000 a year (as when it is paid)
      n := least(7000, (m / 12) * 7000 + (m % 12) * 500);
      insert into public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) values (e, n, 'owner_vip', 0, 'owner-' || g.id) on conflict (session_id) do nothing;
      update public.lc172_given set amount = n where id = g.id;
    end if;
  elsif w = 'book' then perform public.lc70_admin_grant(e, it, true);
  elsif w = 'vault' then perform public.rv_admin_grant(e, true);
  elsif w = 'tokens' then insert into public.lc36_token_credits (email, tokens, pack, amount_cents, session_id) values (e, n, 'owner', 0, 'owner-' || g.id) on conflict (session_id) do nothing;
  end if;
  if g.message <> '' then perform public._lc172_tell(g.id); end if;
  return public.lc172_who(e) || jsonb_build_object('given', jsonb_build_object('id', g.id, 'what', w, 'until', u, 'amount', (select amount from public.lc172_given where id = g.id), 'told', (select told_at is not null from public.lc172_given where id = g.id)));
end $$;

-- the stripe function moved the next payment of a paying member back: the log and the message
create or replace function public._lc172_paused(p_email text, p_next timestamptz, p_message text) returns boolean language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  insert into public.lc172_given (email, uid, what, until, message) values (lower(btrim(p_email)), (select id from auth.users where lower(email) = lower(btrim(p_email)) limit 1), 'pause', p_next, left(btrim(coalesce(p_message, '')), 1500)) returning id into i;
  perform public._lc172_tell(i); return (select told_at is not null from public.lc172_given where id = i);
end $$;

-- stop what was given here (a paid subscription is never stopped here: its card would go on paying)
create or replace function public.lc172_stop(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.lc172_given;
begin
  perform public._lc_require_admin();
  update public.lc172_given set stopped_at = now() where id = p_id and stopped_at is null and what <> 'pause' returning * into g;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if g.license_key is not null then update public.licenses set revoked = true, status = 'revoked' where license_key = g.license_key; end if;
  if g.what = 'book' then perform public.lc70_admin_grant(g.email, g.item, false); end if;
  if g.what = 'vault' then perform public.rv_admin_grant(g.email, false); end if;
  update public.lc36_token_credits set claimed_at = now(), claimed_owner = 'stopped' where session_id = 'owner-' || g.id and claimed_at is null;   -- tokens already in the wallet stay
  return public.lc172_who(g.email);
end $$;

create or replace function public.lc172_log(p_limit int) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title) order by pinned desc, sort) from public.lc70_items where status = 'live'), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'email', g.email, 'what', g.what, 'item', g.item, 'amount', g.amount, 'until', g.until, 'at', g.given_at, 'note', g.note, 'told', g.told_at is not null,
      'state', case when g.what = 'pause' then 'moved' when g.stopped_at is not null then 'stopped' when g.until is not null and g.until <= now() then 'ended' when not exists (select 1 from auth.users u where lower(u.email) = g.email) then 'waiting' else 'active' end) order by g.id desc)
      from (select * from public.lc172_given where email <> '' order by id desc limit greatest(1, least(coalesce(p_limit, 50), 200))) g), '[]'::jsonb));
end $$;

-- somebody signs in for the first time: what was waiting says hello. A trigger that never stops a sign-up.
create or replace function public._lc172_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.lc172_given where email = lower(coalesce(new.email, '')) and email <> '' and told_at is null and stopped_at is null and (until is null or until > now()) order by id limit 5 loop perform public._lc172_tell(r.id); end loop;
  update public.lc172_given set uid = new.id where email = lower(coalesce(new.email, '')) and email <> '' and uid is null;
  return new;
exception when others then return new;
end $$;
do $t$ begin
  if to_regclass('auth.users') is not null then create or replace trigger lc172_new_user after insert on auth.users for each row execute function public._lc172_new_user(); end if;
exception when others then raise notice 'lc172 trigger: %', sqlerrm; end $t$;

-- every night: an account that is gone takes its address along, and an address that never signed in goes two years after the gift
create or replace function public._lc172_tidy() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.lc172_given g set email = '', message = '', note = '' where g.email <> '' and ((g.uid is not null and not exists (select 1 from auth.users u where u.id = g.uid)) or (g.uid is null and g.given_at < now() - interval '2 years'));
  get diagnostics n = row_count; return n;
end $$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname ~ '^_?lc172_' or p.proname = '_kids_licensed') loop
    execute 'revoke all on function ' || r.sig || ' from public, anon, authenticated';
    if r.proname ~ '^lc172_' then execute 'grant execute on function ' || r.sig || ' to authenticated'; end if;
    if r.proname ~ '^_' and exists (select 1 from pg_roles where rolname = 'service_role') then execute 'grant execute on function ' || r.sig || ' to service_role'; end if;
  end loop;
end $g$;

do $c$ begin perform cron.schedule('lc172-tidy', '41 3 * * *', 'select public._lc172_tidy()'); exception when others then raise notice 'cron: %', sqlerrm; end $c$;
