-- 9.126.0 (asked by Kyenzo on 24 Dec 2026): the launch discount is on the YEAR only. A month of Pro costs EUR 39; every account can take ONE test
-- month first: EUR 9.99 in the New Year sale, EUR 19.99 after it (std_cents in lc155_cfg 'offer'), then EUR 39 a month (renew_cents) until cancelled,
-- or the founding year. Before, the test month renewed at EUR 19.99. Run after sql/20261224200000_lc157_giveaway_elo_race.sql; safe to run twice.
-- The page, the stripe function and the consent text all read the same three numbers from public._lc155_offer:
--   first_cents = what the first month costs now, month_cents = what it costs outside the sale, std_cents = what every month after it costs.
update public.lc155_cfg set v = v || jsonb_build_object('renew_cents', 3900), updated_at = now() where k = 'offer' and not (v ? 'renew_cents');

create or replace function public._lc155_offer(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); c jsonb := public._lc155_get('offer'); ny boolean; why text := 'ok'; t boolean := false; mo int; ny_c int; std int;
begin
  mo := (c->>'std_cents')::int; ny_c := (c->>'ny_cents')::int; std := greatest(mo, coalesce((c->>'renew_cents')::int, mo)); ny := now() < (c->>'ny_ends')::timestamptz;
  if coalesce((c->>'on')::boolean, false) is not true then why := 'off';
  elsif e = '' then why := 'sign_in';
  elsif exists (select 1 from public.lc155_claims where email = e and status = 'paid') then why := 'used';
  elsif exists (select 1 from public.licenses where lower(email) = e and tier >= 2 and coalesce(revoked, false) = false and (expires_at is null or expires_at > now())) then why := 'already_member';
  end if;
  if e <> '' then t := not exists (select 1 from public.lc73_trials where lower(email) = e) and public._lc155_trial_days() > 0; end if;
  return jsonb_build_object('why', why, 'newyear', ny, 'std_cents', std, 'month_cents', mo, 'first_cents', case when ny then ny_c else mo end, 'ends_at', c->>'ny_ends', 'trial_ok', t, 'trial_days', public._lc155_trial_days());
end $$;
revoke all on function public._lc155_offer(text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public._lc155_offer(text) to service_role; end if; end $$;
