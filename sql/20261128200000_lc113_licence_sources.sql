-- LC113 (build 9.85.0) part 1: licences from Stripe can be stored and claimed. Idempotent.
-- Bug found on 28 Nov 2026: public.licenses only accepted source 'skool' or 'admin' (licenses_source_check), so every licence the
-- `stripe` function (source 'stripe': trial, checkout, downsell), a gift ('gift') or the `stripe-links` function ('payment_link':
-- a Payment Link, e.g. a DM link) tried to create was refused, and lc36_claim_my_licence never looked at 'payment_link' licences.
-- No Stripe checkout had been completed yet, so nobody was hurt.
alter table public.licenses drop constraint if exists licenses_source_check;
alter table public.licenses add constraint licenses_source_check
  check (source = any (array['skool','admin','stripe','gift','payment_link']));

create or replace function public.lc36_claim_my_licence(p_device text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_email text := public._lc26_email(); lic public.licenses;
begin
  if v_email = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if not public._lc_device_ok(p_device) then return jsonb_build_object('ok', false, 'error', 'invalid_request'); end if;
  if public._lc_throttle('claim36', 10) then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
  select * into lic from public.licenses
   where lower(email) = v_email and source in ('stripe', 'gift', 'skool', 'payment_link') and status = 'active' and coalesce(revoked, false) = false
     and (coalesce(lifetime, false) or coalesce(is_lifetime, false) or expires_at > now())
   order by tier desc, expires_at desc nulls first limit 1 for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_purchase'); end if;
  lic := public._lc_sync(lic);
  if lic.status = 'revoked' or coalesce(lic.revoked, false) then return jsonb_build_object('ok', false, 'error', 'revoked'); end if;
  if not public._lc_bind(lic.id, p_device, lic.devices_max) then return jsonb_build_object('ok', false, 'error', 'device_limit'); end if;
  return public._lc_payload(lic, lic.license_key);
end $$;
