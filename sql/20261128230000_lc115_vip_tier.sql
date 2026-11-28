-- LC115 (build 9.85.1): VIP bought in the app = a tier-3 licence. Idempotent.
-- Before 9.85.1 the `stripe` webhook (proPaid) created every in-app Pro / VIP subscription licence with tier 2 and only flags.vip = true,
-- so the app (License: tier 3 = "mentor") and lc36_my_perks treated a VIP buyer as Pro. The function now passes tier 3 for a VIP sale.
-- This repairs any licence written the old way. It touches ONLY licences that
--   * came from the `stripe` function (source 'stripe'), still have tier 2, carry flags.vip = true, and
--   * belong to an arena.lc34_pro_sales row with tier 3 (the server's own record of a VIP checkout),
-- so Pro, trials, the one-time month, gifts, Skool / admin licences and the DM Payment Links (source 'payment_link', already tier 3) are untouched.
-- Expiry, revoked state, tokens and devices stay as they are. On 28 Nov 2026 it matched 0 rows (no in-app VIP sale yet).
with fixed as (
  update public.licenses l
     set tier = 3
   where l.tier = 2
     and l.source = 'stripe'
     and coalesce(l.flags ->> 'vip', '') = 'true'
     and exists (select 1 from arena.lc34_pro_sales s where s.tier = 3 and s.license_key is not null and upper(s.license_key) = upper(l.license_key))
  returning l.license_key
)
select count(*) as vip_licences_lifted_to_tier_3 from fixed;
