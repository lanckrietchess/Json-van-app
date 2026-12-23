-- LC155 (9.122.0, asked by Kyenzo on 23 Dec 2026): the Pro entry price with the New Year price, the giveaway and the links hub.
-- Additive: three new tables, new functions; no existing table or function is changed. Everything starts OFF (cfg.on / gw_on false):
-- the owner switches it on in the app (Social Media Manager > Settings > Automations > All Links & Checkout Hub) once the stripe function is live.
--  * lc155_cfg: 'offer' (public through lc155_state), 'links' (owner only), 'counts' (cache of the real example-game counts, a day).
--  * lc155_claims: one row per account (e-mail) for the entry offer: open (checkout open, 35 minutes) or paid (used, for good).
--  * lc155_giveaway: one row per e-mail: read the e-mail (chance on 3 free months) and / or a promo entry (the best one: another 3 months).
create table if not exists public.lc155_cfg (k text primary key check (k in ('offer', 'links', 'counts')), v jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
insert into public.lc155_cfg (k, v) values
  ('offer', jsonb_build_object('on', false, 'gw_on', false, 'std_cents', 1999, 'ny_cents', 999, 'ny_ends', '2027-01-11T00:00:00+01:00', 'gw_ends', '2027-02-01T00:00:00+01:00', 'extra', '[]'::jsonb)),
  ('links', '{"items": []}'::jsonb) on conflict (k) do nothing;
create table if not exists public.lc155_claims (
  email text primary key, status text not null check (status in ('open', 'paid')), kind text not null check (kind in ('newyear', 'entry')),
  trial_days int not null default 0, session_id text, url text, expires_at timestamptz not null, created_at timestamptz not null default now(), paid_at timestamptz);
create index if not exists lc155_claims_session on public.lc155_claims (session_id);
create table if not exists public.lc155_giveaway (
  email text primary key, user_id uuid, device text not null default '', mail_at timestamptz, mail_via text check (mail_via in ('link', 'self')),
  promo text not null default '' check (char_length(promo) <= 600), promo_url text not null default '' check (char_length(promo_url) <= 300),
  promo_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.lc155_gw_hits (device text not null, at timestamptz not null default now());
create index if not exists lc155_gw_hits_at on public.lc155_gw_hits (at);
alter table public.lc155_cfg enable row level security; alter table public.lc155_claims enable row level security;
alter table public.lc155_giveaway enable row level security; alter table public.lc155_gw_hits enable row level security;
revoke all on public.lc155_cfg, public.lc155_claims, public.lc155_giveaway, public.lc155_gw_hits from public, anon, authenticated;

create or replace function public._lc155_get(p_k text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select v from public.lc155_cfg where k = p_k), '{}'::jsonb) $$;

-- the free days a new account still has: the owner's trial length (LC90's paywall setting, default 7), never more than 20 here
create or replace function public._lc155_trial_days() returns int language plpgsql stable security definer set search_path = public as $$
declare d jsonb;
begin
  if to_regclass('public.lc89_cfg') is not null then execute $q$select v->'trial_days' from public.lc89_cfg where k = 'paywall'$q$ into d; end if;
  if d is not null and jsonb_typeof(d) = 'number' and d::text ~ '^[0-9]{1,2}$' and d::text::int <= 30 then return least(20, d::text::int); end if;
  return 7;
end $$;

-- the one place that decides who gets what (the stripe function and the page both read it)
create or replace function public._lc155_offer(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); c jsonb := public._lc155_get('offer'); ny boolean; why text := 'ok'; t boolean := false; std int; ny_c int;
begin
  std := (c->>'std_cents')::int; ny_c := (c->>'ny_cents')::int; ny := now() < (c->>'ny_ends')::timestamptz;
  if coalesce((c->>'on')::boolean, false) is not true then why := 'off';
  elsif e = '' then why := 'sign_in';
  elsif exists (select 1 from public.lc155_claims where email = e and status = 'paid') then why := 'used';
  elsif exists (select 1 from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now())) then why := 'already_member';
  end if;
  if e <> '' then t := not exists (select 1 from public.lc73_trials where lower(email) = e) and public._lc155_trial_days() > 0; end if;
  return jsonb_build_object('why', why, 'newyear', ny, 'std_cents', std, 'first_cents', case when ny then ny_c else std end, 'ends_at', c->>'ny_ends', 'trial_ok', t, 'trial_days', public._lc155_trial_days());
end $$;

-- one open checkout per account: ok, or the address of the checkout that is still open
create or replace function public._lc155_open(p_email text, p_kind text, p_days int, p_secs numeric) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); r public.lc155_claims;
begin
  if e = '' or public._lc155_offer(e)->>'why' <> 'ok' then return jsonb_build_object('ok', false, 'reason', coalesce(public._lc155_offer(e)->>'why', 'not_ready')); end if;
  perform pg_advisory_xact_lock(hashtext('lc155:' || e));
  select * into r from public.lc155_claims where email = e;
  if r.status = 'paid' then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  if r.status = 'open' and r.expires_at > now() then
    if r.url is not null then return jsonb_build_object('ok', false, 'reason', 'in_progress', 'url', r.url); end if;
    if r.created_at > now() - interval '1 minute' then return jsonb_build_object('ok', false, 'reason', 'in_progress'); end if;
  end if;
  insert into public.lc155_claims (email, status, kind, trial_days, expires_at) values (e, 'open', p_kind, coalesce(p_days, 0), now() + make_interval(secs => least(86400, greatest(60, p_secs))::double precision))
    on conflict (email) do update set status = 'open', kind = excluded.kind, trial_days = excluded.trial_days, session_id = null, url = null, expires_at = excluded.expires_at, created_at = now();
  return jsonb_build_object('ok', true);
end $$;
create or replace function public._lc155_session(p_email text, p_session text, p_url text) returns void language sql security definer set search_path = public as $$
  update public.lc155_claims set session_id = left(p_session, 220), url = nullif(left(p_url, 2000), '') where email = lower(p_email) and status = 'open' $$;
create or replace function public._lc155_release(p_email text) returns void language sql security definer set search_path = public as $$
  delete from public.lc155_claims where email = lower(p_email) and status = 'open' and session_id is null $$;
create or replace function public._lc155_expired(p_session text) returns void language sql security definer set search_path = public as $$
  delete from public.lc155_claims where session_id = p_session and status = 'open' $$;
-- paid: by the session (the e-mail typed on Stripe's page can differ from the account), else by the e-mail
create or replace function public._lc155_paid(p_email text, p_session text) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.lc155_claims set status = 'paid', paid_at = coalesce(paid_at, now()), url = null where session_id = p_session;
  if not found and coalesce(p_email, '') <> '' then
    insert into public.lc155_claims (email, status, kind, session_id, expires_at, paid_at) values (lower(p_email), 'paid', 'entry', p_session, now(), now())
      on conflict (email) do update set status = 'paid', paid_at = coalesce(public.lc155_claims.paid_at, now()), session_id = excluded.session_id, url = null;
  end if;
end $$;

-- the real example-game counts (Kyenzo's own analysed games), cached for a day
create or replace function public._lc155_counts() returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.lc155_cfg; v jsonb := '{}'::jsonb;
begin
  select * into r from public.lc155_cfg where k = 'counts';
  if r.k is not null and r.updated_at > now() - interval '1 day' then return r.v; end if;
  if to_regclass('public.my_master_games') is not null and to_regclass('public.master_puzzles') is not null then
    execute $q$select jsonb_build_object('games', (select count(*) from public.my_master_games), 'positions', (select count(*) from public.master_puzzles),
      'mg_games', (select count(distinct game_id) from public.master_puzzles where phase = 'middlegame'), 'eg_games', (select count(distinct game_id) from public.master_puzzles where phase = 'endgame'),
      'op_games', (select count(distinct game_id) from public.master_puzzles where phase = 'opening'))$q$ into v;
  end if;
  insert into public.lc155_cfg (k, v, updated_at) values ('counts', v, now()) on conflict (k) do update set v = excluded.v, updated_at = now();
  return v;
end $$;

-- the page: the offer for this account (or a guest), the giveaway and this account's entry
create or replace function public.lc155_state() returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); c jsonb := public._lc155_get('offer'); g public.lc155_giveaway;
begin
  if e <> '' then select * into g from public.lc155_giveaway where email = e; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc155_offer(e), 'counts', public._lc155_counts(), 'extra', coalesce(c->'extra', '[]'::jsonb),
    'gw', jsonb_build_object('on', coalesce((c->>'gw_on')::boolean, false) and now() < (c->>'gw_ends')::timestamptz, 'ends_at', c->>'gw_ends', 'mail', g.mail_at is not null, 'promo', coalesce(g.promo, ''), 'promo_url', coalesce(g.promo_url, '')));
end $$;

-- join the giveaway: signed in = the account's e-mail; a guest types one. Only the same device or the account itself can change an entry.
create or replace function public.lc155_gw_join(p_email text, p_mail boolean, p_via text, p_promo text, p_url text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare acc text := lower(coalesce(public._lc26_email(), '')); e text; d text := left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64); c jsonb := public._lc155_get('offer');
  pr text := btrim(left(regexp_replace(coalesce(p_promo, ''), '[<>]', '', 'g'), 600)); u text := btrim(left(coalesce(p_url, ''), 300)); g public.lc155_giveaway;
begin
  if coalesce((c->>'gw_on')::boolean, false) is not true or now() >= (c->>'gw_ends')::timestamptz then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  e := case when acc <> '' then acc else lower(btrim(coalesce(p_email, ''))) end;
  if e !~ '^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$' then return jsonb_build_object('ok', false, 'reason', 'bad_email'); end if;
  if u <> '' and u !~ '^https://[^\s"<>]{4,}$' then return jsonb_build_object('ok', false, 'reason', 'bad_url'); end if;
  if coalesce(p_mail, false) is not true and pr = '' and u = '' then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if length(d) < 8 then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  delete from public.lc155_gw_hits where at < now() - interval '2 days';
  if (select count(*) from public.lc155_gw_hits where device = d and at > now() - interval '1 day') >= 8 or (select count(*) from public.lc155_gw_hits where at > now() - interval '1 hour') >= 400 then return jsonb_build_object('ok', false, 'reason', 'slow_down'); end if;
  insert into public.lc155_gw_hits (device) values (d);
  select * into g from public.lc155_giveaway where email = e;
  if g.email is not null and acc = '' and g.device <> d then return jsonb_build_object('ok', false, 'reason', 'sign_in'); end if;
  insert into public.lc155_giveaway (email, user_id, device, mail_at, mail_via, promo, promo_url, promo_at)
    values (e, auth.uid(), d, case when p_mail then now() end, case when p_mail then case when p_via = 'link' then 'link' else 'self' end end, pr, u, case when pr <> '' or u <> '' then now() end)
  on conflict (email) do update set user_id = coalesce(excluded.user_id, public.lc155_giveaway.user_id), device = excluded.device, updated_at = now(),
    mail_at = coalesce(public.lc155_giveaway.mail_at, excluded.mail_at), mail_via = case when excluded.mail_via = 'link' then 'link' else coalesce(public.lc155_giveaway.mail_via, excluded.mail_via) end,
    promo = case when excluded.promo_at is not null then excluded.promo else public.lc155_giveaway.promo end, promo_url = case when excluded.promo_at is not null then excluded.promo_url else public.lc155_giveaway.promo_url end,
    promo_at = coalesce(excluded.promo_at, public.lc155_giveaway.promo_at);
  return jsonb_build_object('ok', true);
end $$;

-- the owner: settings, links, payment links, partners, claims and entries
create or replace function public.lc155_admin() returns jsonb language plpgsql security definer set search_path = public as $$
declare dm jsonb := '[]'::jsonb; pa jsonb := '[]'::jsonb;
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if to_regclass('public.lc113_dm_links') is not null then execute $q$select coalesce(jsonb_agg(jsonb_build_object('tier', tier, 'label', label, 'url', url, 'cents', price_cents, 'active', active)), '[]') from public.lc113_dm_links$q$ into dm; end if;
  if to_regclass('public.lc151_partners') is not null then execute $q$select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'name', name, 'active', active) order by name), '[]') from public.lc151_partners$q$ into pa; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'offer', public._lc155_get('offer'), 'links', coalesce(public._lc155_get('links')->'items', '[]'::jsonb), 'dm', dm, 'partners', pa,
    'claims', jsonb_build_object('paid', (select count(*) from public.lc155_claims where status = 'paid'), 'newyear', (select count(*) from public.lc155_claims where status = 'paid' and kind = 'newyear'), 'open', (select count(*) from public.lc155_claims where status = 'open' and expires_at > now())),
    'entries', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (select jsonb_build_object('email', email, 'mail', mail_at is not null, 'via', mail_via, 'promo', promo, 'url', promo_url, 'at', created_at, 'team', public._lc139_admin_email(email)) x from public.lc155_giveaway order by created_at desc limit 500) y));
end $$;
create or replace function public.lc155_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare x jsonb; items jsonb := '[]'::jsonb; ex jsonb := '[]'::jsonb; u text; l text;
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(p->'on') = 'boolean' then update public.lc155_cfg set v = v || jsonb_build_object('on', p->'on'), updated_at = now() where k = 'offer'; end if;
  if jsonb_typeof(p->'gw_on') = 'boolean' then update public.lc155_cfg set v = v || jsonb_build_object('gw_on', p->'gw_on'), updated_at = now() where k = 'offer'; end if;
  if jsonb_typeof(p->'extra') = 'array' then
    for x in select * from jsonb_array_elements(p->'extra') limit 6 loop
      l := btrim(left(regexp_replace(coalesce(x->>'label', ''), '[<>]', '', 'g'), 60)); u := btrim(left(regexp_replace(coalesce(x->>'value', ''), '[<>]', '', 'g'), 20));
      if l <> '' then ex := ex || jsonb_build_object('label', l, 'value', u); end if;
    end loop;
    update public.lc155_cfg set v = v || jsonb_build_object('extra', ex), updated_at = now() where k = 'offer';
  end if;
  if jsonb_typeof(p->'links') = 'array' then
    for x in select * from jsonb_array_elements(p->'links') limit 40 loop
      l := btrim(left(regexp_replace(coalesce(x->>'label', ''), '[<>]', '', 'g'), 80)); u := btrim(left(coalesce(x->>'url', ''), 500));
      if u <> '' and u !~ '^https://[^\s"<>]{4,}$' then return jsonb_build_object('ok', false, 'reason', 'bad_url', 'label', l); end if;
      if l <> '' then items := items || jsonb_build_object('label', l, 'url', u, 'group', case when x->>'group' = 'ref' then 'ref' else 'campaign' end); end if;
    end loop;
    insert into public.lc155_cfg (k, v) values ('links', jsonb_build_object('items', items)) on conflict (k) do update set v = excluded.v, updated_at = now();
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public._lc155_get(text), public._lc155_trial_days(), public._lc155_offer(text), public._lc155_open(text, text, int, numeric), public._lc155_session(text, text, text),
  public._lc155_release(text), public._lc155_expired(text), public._lc155_paid(text, text), public._lc155_counts(), public.lc155_state(), public.lc155_gw_join(text, boolean, text, text, text, text),
  public.lc155_admin(), public.lc155_save(jsonb) from public, anon, authenticated;
grant execute on function public.lc155_state(), public.lc155_gw_join(text, boolean, text, text, text, text) to anon, authenticated;
grant execute on function public.lc155_admin(), public.lc155_save(jsonb) to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public._lc155_offer(text), public._lc155_open(text, text, int, numeric), public._lc155_session(text, text, text), public._lc155_release(text), public._lc155_expired(text), public._lc155_paid(text, text) to service_role; end if; end $$;
