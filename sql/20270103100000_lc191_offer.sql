-- LC191 (9.137.0, asked by Kyenzo on 26 Dec 2026): around the first month of Pro.
--   1. A fair price per country   the price follows what things cost in the country of the visitor (_lc191_fair). The country comes from Cloudflare's own
--                                 header on the request, never from the page; the page gets it signed and sends that back to the payment, so both use the
--                                 same number. One price in the whole European Union (Regulation 2018/302). Without a known country: the normal price.
--   2. Pause                      Pro closes, the days that were paid stay, and the next payment moves (lc191_pauses). lc191_tick opens Pro again on the day.
--   3. All the money back         the first 14 days, one tap in the app, once per person (lc191_refunds). The payment itself is the stripe function.
--   4. Give a month, get a month  a friend starts his first paid month through somebody's link: both get 30 days on top (lc191_gives).
-- Run after LC188. Nothing here removes anything. Tests: python3 tests/lc191_sql.test.py, node tests/lc191_stripe.test.mjs

create table if not exists public.lc191_pauses (id bigint generated always as identity primary key, email text not null, sub_id text not null, license_key text not null default '', left_secs bigint not null check (left_secs >= 0),
  started_at timestamptz not null default now(), until_at timestamptz not null, ended_at timestamptz, how text not null default '');
create unique index if not exists lc191_pause_one on public.lc191_pauses (sub_id) where ended_at is null;
create index if not exists lc191_pause_mail on public.lc191_pauses (email);
create table if not exists public.lc191_refunds (email text primary key, sub_id text not null default '', cents int not null default 0, reason text not null default '', at timestamptz not null default now());
create table if not exists public.lc191_gives (friend text primary key, giver text not null, sub_id text not null default '', friend_days int not null default 0, giver_days int not null default 0, at timestamptz not null default now());
create index if not exists lc191_gives_giver on public.lc191_gives (giver);
create table if not exists public.lc191_key (one boolean primary key default true check (one), k text not null);
insert into public.lc191_key (k) select md5(gen_random_uuid()::text || clock_timestamp()::text) || md5(gen_random_uuid()::text) on conflict do nothing;
do $x$ declare t text; begin foreach t in array array['lc191_pauses', 'lc191_refunds', 'lc191_gives', 'lc191_key'] loop execute format('alter table public.%I enable row level security', t); execute format('revoke all on table public.%I from public, anon, authenticated', t); end loop; end $x$;
insert into public.lc164_list (tbl, col, k, acct) values ('lc191_pauses', 'email', 'e', ''), ('lc191_gives', 'friend', 'e', ''), ('lc191_gives', 'giver', 'e', '') on conflict do nothing;   -- lc191_refunds stays: what was paid back belongs to the books

-- ---------- 1. a fair price ----------
-- World Bank income groups: low and lower-middle income (about a third of the price), upper-middle income (60 %), everybody else and the whole EU the normal price
create or replace function public._lc191_fair(p_country text) returns numeric language sql immutable set search_path = public as $$
  select case when p_country = any (string_to_array('AF AO BD BF BI BJ BO BT CD CF CG CI CM CV DJ DZ EG ER ET GH GM GN GW HN HT ID IN JO KE KG KH KM LA LB LK LR LS MA MG ML MM MN MR MW MZ NE NG NI NP PG PH PK PS RW SB SD SL SN SO SS ST SY SZ TD TG TJ TL TN TZ UA UG UZ VN VU YE ZM ZW', ' ')) then 0.35
    when p_country = any (string_to_array('AL AM AR AZ BA BR BW BY BZ CN CO DM DO EC FJ GA GD GE GQ GT IQ JM KZ LC LY MD ME MH MK MU MV MX MY NA PE PY RS SR SV TH TM TO TR TV VC WS XK ZA', ' ')) then 0.6
    else 1 end $$;
-- to a price that looks like a price: .49 or .99, the nearest one
create or replace function public._lc191_price(p_cents int, p_f numeric) returns int language sql immutable set search_path = public as $$
  select case when p_f is null or p_f >= 1 or p_cents is null then p_cents else (select greatest(149, x) from (select unnest(array[-1, 49, 99]) + floor(p_cents * p_f / 100)::int * 100 as x) t order by abs(x - p_cents * p_f), x limit 1) end $$;
create or replace function public._lc191_country() returns text language plpgsql stable set search_path = public as $$
declare v text := nullif(current_setting('lc191.country', true), '');
begin
  if v is null then begin v := upper((nullif(current_setting('request.headers', true), '')::json)->>'cf-ipcountry'); exception when others then v := null; end; end if;
  return case when v ~ '^[A-Z]{2}$' then v else '' end;
end $$;
create or replace function public._lc191_sig(p_country text, p_day date) returns text language sql stable security definer set search_path = public as $$ select left(md5(k || '|' || upper(p_country) || '|' || p_day::text), 24) from public.lc191_key limit 1 $$;
-- the factor for a country the page was given (today or yesterday); 1 for anything else
create or replace function public._lc191_check(p_country text, p_sig text) returns numeric language sql stable security definer set search_path = public as $$
  select case when p_country ~ '^[A-Z]{2}$' and p_sig in (public._lc191_sig(p_country, (now() at time zone 'utc')::date), public._lc191_sig(p_country, (now() at time zone 'utc')::date - 1)) then public._lc191_fair(p_country) else 1 end $$;
create or replace function public._lc191_fair_now() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c text := public._lc191_country(); f numeric := public._lc191_fair(c);
begin
  if f >= 1 then return null; end if;
  return jsonb_build_object('c', c, 'f', f, 'sig', public._lc191_sig(c, (now() at time zone 'utc')::date));
end $$;
-- the offer of LC155 with the fair price in it (the only change: the two prices, and `fair` when they are lower)
create or replace function public._lc155_offer(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); c jsonb := public._lc155_get('offer'); ny boolean; why text := 'ok'; t boolean := false; mo int; ny_c int; std int; fr jsonb := public._lc191_fair_now(); f numeric := coalesce((fr->>'f')::numeric, 1); fst int;
begin
  mo := (c->>'std_cents')::int; ny_c := (c->>'ny_cents')::int; std := greatest(mo, coalesce((c->>'renew_cents')::int, mo)); ny := now() < (c->>'ny_ends')::timestamptz;
  if coalesce((c->>'on')::boolean, false) is not true then why := 'off';
  elsif e = '' then why := 'sign_in';
  elsif exists (select 1 from public.lc155_claims where email = e and status = 'paid') then why := 'used';
  elsif exists (select 1 from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now())) then why := 'already_member';
  end if;
  if e <> '' then t := not exists (select 1 from public.lc73_trials where lower(email) = e) and public._lc155_trial_days() > 0; end if;
  fst := case when ny then ny_c else mo end;
  return jsonb_build_object('why', why, 'newyear', ny, 'std_cents', public._lc191_price(std, f), 'month_cents', public._lc191_price(mo, f), 'first_cents', public._lc191_price(fst, f), 'ends_at', c->>'ny_ends', 'trial_ok', t, 'trial_days', public._lc155_trial_days())
    || case when f < 1 then jsonb_build_object('fair', fr || jsonb_build_object('std_full', std, 'first_full', fst)) else '{}'::jsonb end;
end $$;
-- for the stripe function: the same offer, with the country the page was given; without a right signature the normal price
create or replace function public._lc191_offer(p_email text, p_country text, p_sig text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform set_config('lc191.country', case when public._lc191_check(p_country, p_sig) < 1 then p_country else 'BE' end, true);
  return public._lc155_offer(p_email);
end $$;

-- ---------- 2. pause ----------
create or replace function public._lc191_paused(p_email text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('until', until_at, 'since', started_at, 'left_days', ceil(left_secs / 86400.0)::int) from public.lc191_pauses where email = lower(btrim(coalesce(p_email, ''))) and ended_at is null order by id desc limit 1 $$;
-- may this person pause? running pause = no; at most 120 days in twelve months
create or replace function public._lc191_can_pause(p_email text) returns int language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from public.lc191_pauses where email = lower(p_email) and ended_at is null) then 0
    else greatest(0, 120 - coalesce((select sum(extract(epoch from (coalesce(ended_at, until_at) - started_at)) / 86400)::int from public.lc191_pauses where email = lower(p_email) and started_at > now() - interval '1 year'), 0)) end::int $$;
create or replace function public._lc191_pause(p_email text, p_sub text, p_until timestamptz, p_left bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); k text; u uuid; v_id bigint;
begin
  if p_until < now() + interval '1 day' or p_until > now() + interval '100 days' or p_left < 0 then return jsonb_build_object('ok', false, 'reason', 'bad_date'); end if;
  if public._lc191_can_pause(e) <= 0 then return jsonb_build_object('ok', false, 'reason', 'paused_enough'); end if;
  select license_key into k from arena.lc34_pro_sales where subscription_id = p_sub and license_key is not null order by paid_at desc limit 1;
  if k is null then select license_key into k from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and expires_at > now() order by expires_at desc limit 1; end if;
  insert into public.lc191_pauses (email, sub_id, license_key, left_secs, until_at) values (e, p_sub, coalesce(k, ''), p_left, p_until) returning id into v_id;
  if k is not null then update public.licenses set expires_at = least(expires_at, now()) where upper(license_key) = upper(k); end if;
  select id into u from auth.users where lower(email) = e limit 1;
  if u is not null then perform public._lc72_post(u, true, 'auto', 'Your Pro is paused until ' || to_char(p_until at time zone 'Europe/Brussels', 'FMDD FMMonth') || '. You keep the ' || ceil(p_left / 86400.0)::int || ' days you paid for, and nothing is charged before they are used. The free part stays open. Good luck with what you have to do, and come back earlier when you feel like it.', jsonb_build_object('label', 'Continue earlier', 'href', '#account'), null); end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'license', coalesce(k, ''));
end $$;
create or replace function public._lc191_go_on(p_id bigint, p_how text) returns boolean language plpgsql security definer set search_path = public as $$
declare p public.lc191_pauses; u uuid;
begin
  update public.lc191_pauses set ended_at = now(), how = p_how where id = p_id and ended_at is null returning * into p;
  if not found then return false; end if;
  if p.license_key <> '' then
    update public.licenses set expires_at = now() + make_interval(secs => p.left_secs) + interval '1 day' where upper(license_key) = upper(p.license_key) and coalesce(revoked, false) = false;
    update arena.lc34_pro_sales set license_expires = (extract(epoch from now() + make_interval(secs => p.left_secs) + interval '1 day') * 1000)::bigint where upper(license_key) = upper(p.license_key);
  end if;
  select id into u from auth.users where lower(email) = p.email limit 1;
  if u is not null and p_how = 'day' then perform public._lc72_post(u, true, 'auto', 'Welcome back. Your Pro is open again, with the ' || ceil(p.left_secs / 86400.0)::int || ' days you still had. Start small: one session today, fifteen minutes.', jsonb_build_object('label', 'Start today’s session', 'href', '#community'), null); end if;
  return true;
end $$;
create or replace function public._lc191_resume(p_email text, p_sub text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.lc191_pauses;
begin
  select * into p from public.lc191_pauses where email = lower(btrim(p_email)) and sub_id = p_sub and ended_at is null order by id desc limit 1;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_paused'); end if;
  return jsonb_build_object('ok', true, 'id', p.id, 'left', p.left_secs);
end $$;
create or replace function public.lc191_tick() returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from public.lc191_pauses where ended_at is null and until_at <= now() order by until_at limit 200 loop if public._lc191_go_on(r.id, 'day') then n := n + 1; end if; end loop;
  return n;
end $$;

-- ---------- 3. all the money back ----------
create or replace function public._lc191_refunded(p_email text, p_sub text, p_cents int, p_reason text) returns void language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); u uuid; why text := left(btrim(regexp_replace(coalesce(p_reason, ''), '[<>]', '', 'g')), 300);
begin
  insert into public.lc191_refunds (email, sub_id, cents, reason) values (e, coalesce(p_sub, ''), greatest(0, coalesce(p_cents, 0)), why) on conflict (email) do update set reason = excluded.reason;
  update public.licenses set expires_at = least(expires_at, now()) where lower(email) = e and upper(license_key) in (select upper(license_key) from arena.lc34_pro_sales where subscription_id = p_sub and license_key is not null);
  select id into u from auth.users where lower(email) = e limit 1;
  if u is null then return; end if;
  perform public._lc72_post(u, false, 'chat', 'I asked my money back for Pro.' || case when why <> '' then ' Why: ' || why else '' end, null, null);
  perform public._lc72_post(u, true, 'auto', 'Your money is on its way back: the full amount, to the card you paid with. Most banks show it within 5 to 10 days. Pro is closed now; every game review stays free. Thank you for trying it, and for telling me why.', null, null);
  update public.lc72_threads set priority = true, priority_at = now(), owner_unread = owner_unread + 1 where user_id = u;
end $$;

-- ---------- 4. give a month, get a month ----------
-- who invited this buyer, and may both get their month? Once per friend, at most twelve a year for one person, never yourself
create or replace function public._lc191_give(p_email text, p_sub text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); g text; rf text; gs text; gk text;
begin
  if e = '' or exists (select 1 from public.lc191_gives where friend = e) then return jsonb_build_object('ok', false); end if;
  select ref into rf from public.lc73_attrib where lower(email) = e and coalesce(ref, '') <> '' order by first_at limit 1;
  if rf is null then return jsonb_build_object('ok', false); end if;
  g := public._lc73_ref_email(rf);
  if coalesce(g, '') = '' or g = e or public._lc139_admin_email(g) then return jsonb_build_object('ok', false); end if;
  if (select count(*) from public.lc191_gives where giver = g and at > now() - interval '1 year') >= 12 then return jsonb_build_object('ok', false, 'reason', 'enough'); end if;
  insert into public.lc191_gives (friend, giver, sub_id) values (e, g, coalesce(p_sub, '')) on conflict do nothing;
  if not found then return jsonb_build_object('ok', false); end if;
  select subscription_id, license_key into gs, gk from arena.lc34_pro_sales where lower(email) = g and status = 'paid' and subscription_id is not null order by paid_at desc limit 1;
  return jsonb_build_object('ok', true, 'giver', g, 'giver_sub', coalesce(gs, ''), 'giver_license', coalesce(gk, ''), 'days', 30);
end $$;
-- the giver has no running subscription: his licence runs longer, or he gets one of thirty days
create or replace function public._lc191_free_month(p_email text, p_days int) returns boolean language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(p_email)); k text;
begin
  select license_key into k from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and expires_at > now() order by expires_at desc limit 1;
  if k is not null then update public.licenses set expires_at = expires_at + make_interval(days => p_days) where license_key = k; return true; end if;
  perform public._lc_create_license(e, 'admin', 'Pro, a month for a friend', 2, false, now() + make_interval(days => p_days), 10, jsonb_build_object('source', 'give_month'), 3);
  return true;
end $$;
create or replace function public._lc191_gave(p_friend text, p_friend_days int, p_giver_days int) returns void language plpgsql security definer set search_path = public as $$
declare r public.lc191_gives; u uuid; nm text;
begin
  update public.lc191_gives set friend_days = p_friend_days, giver_days = p_giver_days where friend = lower(btrim(p_friend)) returning * into r;
  if not found then return; end if;
  select u1.id, nullif(split_part(btrim(coalesce(t.name, '')), ' ', 1), 'Member') into u, nm from auth.users u1 left join public.lc72_threads t on t.user_id = u1.id where lower(u1.email) = r.friend limit 1;
  if u is not null and p_friend_days > 0 then perform public._lc72_post(u, true, 'auto', 'You came in through a friend, so your second month of Pro is a present. Your next payment moved a month.', jsonb_build_object('label', 'See my plan', 'href', '#account'), null); end if;
  select id into u from auth.users where lower(email) = r.giver limit 1;
  if u is not null and p_giver_days > 0 then perform public._lc72_post(u, true, 'auto', coalesce(nm, 'Your friend') || ' started Pro through your link. You both get a month on top. Thank you for bringing a friend.', jsonb_build_object('label', 'Invite another friend', 'href', '#account'), null); end if;
end $$;
-- the ten percent for a friend (LC73, never used) became a month for both
create or replace function public.lc73_discount_for(p_email text) returns text language sql stable security definer set search_path = public as $$ select null::text $$;
create or replace function public.lc75_my_refcode() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c text; i int := 0;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  select code into c from public.lc75_refcodes where user_id = uid;
  while c is null and i < 5 loop
    begin insert into public.lc75_refcodes (user_id, email, code) values (uid, public._lc72_email(), 'k' || substr(md5(uid::text || clock_timestamp()::text || i), 1, 7)) returning code into c;
    exception when unique_violation then i := i + 1; end;
  end loop;
  return jsonb_build_object('ok', c is not null, 'code', c, 'invited', (select count(*) from public.lc73_attrib where ref = c), 'months', (select count(*) from public.lc191_gives where giver = lower(public._lc72_email()) and giver_days > 0));
end $$;
-- LC155's state for the page, with the pause and whether a friend brought this person
create or replace function public.lc155_state() returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); c jsonb := public._lc155_get('offer'); g public.lc155_giveaway; a jsonb := public._lc155_after(e);
begin
  if e <> '' then select * into g from public.lc155_giveaway where email = e; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc155_offer(e), 'counts', public._lc155_counts(), 'extra', coalesce(c->'extra', '[]'::jsonb),
    'paused', case when e = '' then null else public._lc191_paused(e) end, 'friend', e <> '' and exists (select 1 from public.lc73_attrib where lower(email) = e and coalesce(ref, '') <> '') and not exists (select 1 from public.lc191_gives where friend = e),
    'after', case when a is null then null else a - 'sub' end, 'founding_left', public._lc155_founding_left(),
    'gw', jsonb_build_object('on', coalesce((c->>'gw_on')::boolean, false) and now() < (c->>'gw_ends')::timestamptz, 'ends_at', c->>'gw_ends', 'mail', g.mail_at is not null, 'promo', coalesce(g.promo, ''), 'promo_url', coalesce(g.promo_url, ''),
      'mail_on', coalesce((c->>'gw_mail')::boolean, false), 'race', case when g.race_at is null then null else jsonb_build_object('site', g.site, 'name', g.uname, 'at', g.race_at) end));
end $$;

-- Stripe as the seller (it adds and pays the VAT in 80+ countries): the owner's switch. The payment function reads it; when Stripe refuses, the normal checkout is used
create or replace function public.lc191_managed(p_on boolean default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_on is not null then update public.lc155_cfg set v = v || jsonb_build_object('managed', p_on), updated_at = now() where k = 'offer'; end if;
  return jsonb_build_object('ok', true, 'on', coalesce((select (v->>'managed')::boolean from public.lc155_cfg where k = 'offer'), false));
end $$;

do $x$ declare r record; begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like '\_lc191\_%' or p.proname in ('lc191_tick', '_lc155_offer', 'lc73_discount_for')) loop execute 'revoke all on function ' || r.sig || ' from public, anon, authenticated'; end loop;
end $x$;
revoke all on function public.lc75_my_refcode() from public, anon; grant execute on function public.lc75_my_refcode() to authenticated;
revoke all on function public.lc191_managed(boolean) from public, anon; grant execute on function public.lc191_managed(boolean) to authenticated;
revoke all on function public.lc155_state() from public; grant execute on function public.lc155_state() to anon, authenticated;
do $x$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('lc191-tick', '4-59/10 * * * *', 'select public.lc191_tick()'); end if;
end $x$;
