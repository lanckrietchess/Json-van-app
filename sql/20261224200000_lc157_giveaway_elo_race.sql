-- LC157 (9.124.0, asked by Kyenzo on 23 Dec 2026): the giveaway is an Elo race: the most Elo gained until 1 February wins 3 extra months of Pro.
-- A person joins with their Chess.com or Lichess name; race_at is the server's clock, so the gain can always be recomputed from the public
-- games (LC155.raceGain, in the browser). The e-mail and promo prizes stay in the system behind their own switch (gw_mail, off).
-- Additive on LC155's own tables; run after 20261224100000.
alter table public.lc155_giveaway add column if not exists site text check (site in ('chesscom', 'lichess'));
alter table public.lc155_giveaway add column if not exists uname text check (uname ~ '^[A-Za-z0-9_-]{2,30}$');
alter table public.lc155_giveaway add column if not exists race_at timestamptz;
create unique index if not exists lc155_giveaway_race on public.lc155_giveaway (site, lower(uname)) where race_at is not null;

-- join the race: signed in = the account's e-mail; a guest types one. Another chess account = a new start.
create or replace function public.lc155_race_join(p_email text, p_site text, p_name text, p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare acc text := lower(coalesce(public._lc26_email(), '')); e text; d text := left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64); c jsonb := public._lc155_get('offer');
  n text := btrim(coalesce(p_name, '')); g public.lc155_giveaway;
begin
  if coalesce((c->>'gw_on')::boolean, false) is not true or now() >= (c->>'gw_ends')::timestamptz then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  e := case when acc <> '' then acc else lower(btrim(coalesce(p_email, ''))) end;
  if e !~ '^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$' then return jsonb_build_object('ok', false, 'reason', 'bad_email'); end if;
  if coalesce(p_site, '') not in ('chesscom', 'lichess') or n !~ '^[A-Za-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'reason', 'bad_name'); end if;
  if length(d) < 8 then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  delete from public.lc155_gw_hits where at < now() - interval '2 days';
  if (select count(*) from public.lc155_gw_hits where device = d and at > now() - interval '1 day') >= 8 or (select count(*) from public.lc155_gw_hits where at > now() - interval '1 hour') >= 400 then return jsonb_build_object('ok', false, 'reason', 'slow_down'); end if;
  insert into public.lc155_gw_hits (device) values (d);
  select * into g from public.lc155_giveaway where email = e;
  if g.email is not null and acc = '' and g.device <> d then return jsonb_build_object('ok', false, 'reason', 'sign_in'); end if;
  if exists (select 1 from public.lc155_giveaway x where x.site = p_site and lower(x.uname) = lower(n) and x.race_at is not null and x.email <> e) then return jsonb_build_object('ok', false, 'reason', 'taken'); end if;
  insert into public.lc155_giveaway (email, user_id, device, site, uname, race_at) values (e, auth.uid(), d, p_site, n, now())
  on conflict (email) do update set user_id = coalesce(excluded.user_id, public.lc155_giveaway.user_id), device = excluded.device, updated_at = now(),
    race_at = case when public.lc155_giveaway.race_at is not null and public.lc155_giveaway.site = excluded.site and lower(public.lc155_giveaway.uname) = lower(excluded.uname) then public.lc155_giveaway.race_at else now() end,
    site = excluded.site, uname = excluded.uname;
  return jsonb_build_object('ok', true, 'at', (select race_at from public.lc155_giveaway where email = e));
exception when unique_violation then return jsonb_build_object('ok', false, 'reason', 'taken');
end $$;

create or replace function public.lc155_state() returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); c jsonb := public._lc155_get('offer'); g public.lc155_giveaway; a jsonb := public._lc155_after(e);
begin
  if e <> '' then select * into g from public.lc155_giveaway where email = e; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc155_offer(e), 'counts', public._lc155_counts(), 'extra', coalesce(c->'extra', '[]'::jsonb),
    'after', case when a is null then null else a - 'sub' end, 'founding_left', public._lc155_founding_left(),
    'gw', jsonb_build_object('on', coalesce((c->>'gw_on')::boolean, false) and now() < (c->>'gw_ends')::timestamptz, 'ends_at', c->>'gw_ends', 'mail', g.mail_at is not null, 'promo', coalesce(g.promo, ''), 'promo_url', coalesce(g.promo_url, ''),
      'mail_on', coalesce((c->>'gw_mail')::boolean, false), 'race', case when g.race_at is null then null else jsonb_build_object('site', g.site, 'name', g.uname, 'at', g.race_at) end));
end $$;
create or replace function public.lc155_admin() returns jsonb language plpgsql security definer set search_path = public as $$
declare dm jsonb := '[]'::jsonb; pa jsonb := '[]'::jsonb;
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if to_regclass('public.lc113_dm_links') is not null then execute $q$select coalesce(jsonb_agg(jsonb_build_object('tier', tier, 'label', label, 'url', url, 'cents', price_cents, 'active', active)), '[]') from public.lc113_dm_links$q$ into dm; end if;
  if to_regclass('public.lc151_partners') is not null then execute $q$select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'name', name, 'active', active) order by name), '[]') from public.lc151_partners$q$ into pa; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'offer', public._lc155_get('offer'), 'links', coalesce(public._lc155_get('links')->'items', '[]'::jsonb), 'dm', dm, 'partners', pa,
    'claims', jsonb_build_object('paid', (select count(*) from public.lc155_claims where status = 'paid'), 'newyear', (select count(*) from public.lc155_claims where status = 'paid' and kind = 'newyear'), 'open', (select count(*) from public.lc155_claims where status = 'open' and expires_at > now())),
    'entries', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (select jsonb_build_object('email', email, 'mail', mail_at is not null, 'via', mail_via, 'promo', promo, 'url', promo_url, 'site', site, 'name', uname, 'race_at', race_at, 'at', created_at, 'team', public._lc139_admin_email(email)) x from public.lc155_giveaway order by created_at desc limit 500) y));
end $$;
create or replace function public.lc155_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare x jsonb; items jsonb := '[]'::jsonb; ex jsonb := '[]'::jsonb; u text; l text;
begin
  if not public._lc151_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(p->'on') = 'boolean' then update public.lc155_cfg set v = v || jsonb_build_object('on', p->'on'), updated_at = now() where k = 'offer'; end if;
  if jsonb_typeof(p->'gw_on') = 'boolean' then update public.lc155_cfg set v = v || jsonb_build_object('gw_on', p->'gw_on'), updated_at = now() where k = 'offer'; end if;
  if jsonb_typeof(p->'gw_mail') = 'boolean' then update public.lc155_cfg set v = v || jsonb_build_object('gw_mail', p->'gw_mail'), updated_at = now() where k = 'offer'; end if;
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

revoke all on function public.lc155_race_join(text, text, text, text), public.lc155_state(), public.lc155_admin(), public.lc155_save(jsonb) from public, anon, authenticated;
grant execute on function public.lc155_state(), public.lc155_race_join(text, text, text, text) to anon, authenticated;
grant execute on function public.lc155_admin(), public.lc155_save(jsonb) to authenticated;
