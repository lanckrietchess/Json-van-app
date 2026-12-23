-- LC156 (9.123.0, asked by Kyenzo on 23 Dec 2026): after the first month of the LC155 offer: one feedback question, then the yearly launch
-- price, once per account; and what the `stripe` route newyear-year may do. Additive on LC155's own tables; run after 20261223100000.
alter table public.lc155_claims add column if not exists follow_shown_at timestamptz;
alter table public.lc155_claims add column if not exists follow_at timestamptz;
alter table public.lc155_claims add column if not exists follow_choice text;

-- where this account stands (service role and lc155_state): null = never bought the offer
create or replace function public._lc155_after(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); c public.lc155_claims; s record; conv timestamptz; tr boolean := false; first_end timestamptz; yr boolean; can boolean;
begin
  if e = '' then return null; end if;
  select * into c from public.lc155_claims where email = e and status = 'paid';
  if c.email is null then return null; end if;
  select x.status, x.subscription_id, x.license_key into s from arena.lc34_pro_sales x where x.session_id = c.session_id;
  select true, t.converted_at into tr, conv from public.lc73_trials t where t.session_id = c.session_id;
  tr := coalesce(tr, false);
  first_end := coalesce(conv, c.paid_at + make_interval(days => case when tr then c.trial_days else 0 end)) + interval '1 month';
  yr := exists (select 1 from public.licenses l where lower(l.email) = e and l.tier >= 2 and coalesce(l.revoked, false) = false and (l.tier = 3 or l.expires_at > now() + interval '60 days')
    and upper(l.license_key) <> upper(coalesce(s.license_key, '')) and l.expires_at > now());
  can := s.status = 'paid' and not yr and (not tr or conv is not null);
  return jsonb_build_object('can_year', coalesce(can, false), 'in_trial', tr and conv is null, 'month_ends', first_end, 'sub', s.subscription_id,
    'due', coalesce(can, false) and c.follow_shown_at is null and now() between first_end - interval '3 days' and first_end + interval '14 days', 'choice', c.follow_choice);
end $$;
create or replace function public._lc155_year(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a jsonb := public._lc155_after(p_email);
begin
  if a is null then return jsonb_build_object('ok', false, 'reason', 'no_offer'); end if;
  if (a->>'can_year')::boolean is not true then return jsonb_build_object('ok', false, 'reason', case when (a->>'in_trial')::boolean then 'trial_running' else 'already_member' end); end if;
  return jsonb_build_object('ok', true, 'sub', a->>'sub');
end $$;
-- how many of the first 100 yearly Pro places are left, the paid Payment Link buyers counted too
create or replace function public._lc155_founding_left() returns int language plpgsql stable security definer set search_path = public as $$
declare n int := 0; k int := 0;
begin
  select count(*) into n from arena.lc34_pro_sales where plan = 'yearly' and tier = 2 and tranche = 1 and status = 'paid';
  if to_regclass('public.lc45_payment_events') is not null then execute $q$select count(*) from public.lc45_payment_events where tier = 'pro' and status = 'done'$q$ into k; end if;
  return greatest(0, 100 - n - coalesce(k, 0));
exception when others then return null;
end $$;

create or replace function public.lc155_state() returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); c jsonb := public._lc155_get('offer'); g public.lc155_giveaway; a jsonb := public._lc155_after(e);
begin
  if e <> '' then select * into g from public.lc155_giveaway where email = e; end if;
  return jsonb_build_object('ok', true, 'now', now(), 'signed_in', e <> '', 'offer', public._lc155_offer(e), 'counts', public._lc155_counts(), 'extra', coalesce(c->'extra', '[]'::jsonb),
    'after', case when a is null then null else a - 'sub' end, 'founding_left', public._lc155_founding_left(),
    'gw', jsonb_build_object('on', coalesce((c->>'gw_on')::boolean, false) and now() < (c->>'gw_ends')::timestamptz, 'ends_at', c->>'gw_ends', 'mail', g.mail_at is not null, 'promo', coalesce(g.promo, ''), 'promo_url', coalesce(g.promo_url, '')));
end $$;
-- the pop-up's steps: shown (before it opens, so it can never loop), then what they picked
create or replace function public.lc155_follow(p_event text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(public._lc26_email(), '')); ev text := lower(coalesce(p_event, '')); n int := 0;
begin
  if e = '' then return jsonb_build_object('ok', false, 'reason', 'sign_in'); end if;
  if ev = 'shown' then
    if (public._lc155_after(e)->>'due')::boolean is not true then return jsonb_build_object('ok', false, 'reason', 'not_due'); end if;
    update public.lc155_claims set follow_shown_at = now() where email = e and follow_shown_at is null; get diagnostics n = row_count;
    return jsonb_build_object('ok', n = 1);
  elsif ev in ('year', 'month', 'closed') then
    update public.lc155_claims set follow_choice = ev, follow_at = now() where email = e and status = 'paid'; return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'bad_event');
end $$;
revoke all on function public._lc155_after(text), public._lc155_year(text), public._lc155_founding_left(), public.lc155_state(), public.lc155_follow(text) from public, anon, authenticated;
grant execute on function public.lc155_state() to anon, authenticated;
grant execute on function public.lc155_follow(text) to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public._lc155_after(text), public._lc155_year(text) to service_role; end if; end $$;
