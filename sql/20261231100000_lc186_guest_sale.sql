-- LC186 (build 9.132.0, 25 December 2026): the first month of Pro with only an e-mail address, and the numbers of the automatic road.
-- Asked by Kyenzo on 25 December 2026 ("dat ik ze gewoon een link stuur en de app doet alles zelf ... altijd de eerste maand Pro").
-- Additive and safe to run more than once; run after LC97, LC109, LC155 and LC156. Tests: python3 tests/lc186_sql.test.py
--
--   1. lc186_claim_sale(session): somebody paid without an account (the `newyear` route of the stripe function, guest_email). Pro is on that phone at once
--      (route `claim`). When he signs in there for the first time, the purchase moves to THAT account, also when its address is another one than the address
--      he typed (his Google account, or a slip in the typed address). Only with the id of the paid Stripe session, which only his own phone has; only when
--      the typed address has no account of its own; within 60 days; the licence, the sale, the free days and the "once per account" mark go along, and
--      the typed address keeps its "used" mark without a way to the subscription.
--   2. lc186_road(code, days): how far people came on the automatic road: opened, gave their name, saw their mistake, the schedule, the first month, paid.
--      The owner sees everybody who came through a DM link, a business partner only his own code. Test devices are left out, as everywhere.

create or replace function public.lc186_claim_sale(p_session text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := public._lc26_email(); s record; c public.lc155_claims;
begin
  if auth.uid() is null or e = '' then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if coalesce(p_session, '') !~ '^cs_[A-Za-z0-9_]{8,200}$' then return jsonb_build_object('ok', false, 'error', 'bad_session'); end if;
  if public._lc_throttle('claim186', 20) then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  select x.session_id, lower(btrim(coalesce(x.email, ''))) as email, x.status, x.license_key, x.paid_at into s from arena.lc34_pro_sales x where x.session_id = p_session for update;
  if not found or s.status <> 'paid' then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if s.email = e then return jsonb_build_object('ok', true, 'moved', false); end if;
  if coalesce(s.license_key, '') = '' then return jsonb_build_object('ok', false, 'error', 'pending'); end if;                 -- the webhook is still writing it
  if s.paid_at is null or to_timestamp(s.paid_at / 1000.0) < now() - interval '60 days' then return jsonb_build_object('ok', false, 'error', 'too_old'); end if;
  if s.email <> '' and exists (select 1 from auth.users u where lower(u.email) = s.email) then return jsonb_build_object('ok', false, 'error', 'has_account'); end if;
  update public.licenses set email = e, flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('moved_from', s.email, 'moved_at', now(), 'moved_by', 'session')
    where upper(license_key) = upper(s.license_key);
  update arena.lc34_pro_sales set email = e where session_id = p_session;
  update public.lc73_trials set email = e where session_id = p_session;
  update public.lc36_token_credits set email = e where session_id = p_session and claimed_at is null;
  select * into c from public.lc155_claims where session_id = p_session limit 1;
  if found then
    insert into public.lc155_claims (email, status, kind, trial_days, session_id, expires_at, created_at, paid_at, follow_shown_at, follow_at, follow_choice)
      values (e, c.status, c.kind, c.trial_days, c.session_id, c.expires_at, c.created_at, c.paid_at, c.follow_shown_at, c.follow_at, c.follow_choice)
      on conflict (email) do update set status = excluded.status, kind = excluded.kind, trial_days = excluded.trial_days, session_id = excluded.session_id, url = null, paid_at = excluded.paid_at
        where public.lc155_claims.status <> 'paid';
    update public.lc155_claims set session_id = null, url = null where email = c.email and email <> e;                          -- "once per address" stays, the subscription is not his any more
  end if;
  begin perform public._lc97_refresh(e); exception when others then raise notice 'lc97: %', sqlerrm; end;
  return jsonb_build_object('ok', true, 'moved', true);
end $$;
revoke all on function public.lc186_claim_sale(text) from public, anon;
grant execute on function public.lc186_claim_sale(text) to authenticated;

create or replace function public.lc186_road(p_code text default '', p_days int default 14) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c text := lower(btrim(coalesce(p_code, ''))); d int := greatest(1, least(180, coalesce(p_days, 14))); r jsonb; adm boolean;
begin
  begin perform public._lc_require_admin(); adm := true; exception when others then adm := false; end;
  if not adm and (c = '' or not public._lc109_mine(c)) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  with x as (select f.aid, bool_or(f.step = 'dm_open') as dm, bool_or(lower(coalesce(f.src, '')) = c) as mine, bool_or(f.step in ('dm_claim', 'name_entered', 'link_name')) as named,
      bool_or(f.step in ('review_seen', 'first_review_done')) as seen, bool_or(f.step = 'plan_seen') as plan, bool_or(f.step = 'paywall_seen') as offer, bool_or(f.step = 'checkout_started') as pay, bool_or(f.step = 'paid') as paid
    from public.lc94_funnel f where f.t > now() - make_interval(days => d) and not exists (select 1 from public.lc94_excluded e where e.aid = f.aid) group by f.aid)
  select jsonb_build_object('ok', true, 'days', d, 'all', adm, 'opened', count(*), 'named', count(*) filter (where named), 'seen', count(*) filter (where seen), 'plan', count(*) filter (where plan),
    'offer', count(*) filter (where offer), 'pay', count(*) filter (where pay), 'paid', count(*) filter (where paid)) into r from x where dm and (adm or mine);
  return r;
end $$;
revoke all on function public.lc186_road(text, int) from public, anon;
grant execute on function public.lc186_road(text, int) to authenticated;
