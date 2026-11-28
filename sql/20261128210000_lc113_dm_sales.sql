-- LC113 (build 9.85.0) part 2: DM sales. Idempotent. Ran live through the Supabase connector on 28 Nov 2026.
-- Kyenzo sells in Instagram DMs with direct Stripe Payment Links (no landing page first). The buyer pays with an e-mail address; the
-- licence (Pro / VIP) or the book grant is stored on that address at once, so it is there the moment that person signs in, even when
-- they never opened the app before (lc36_claim_my_licence and lc70 read by e-mail). Pro and VIP include the e-book (lc70 item
-- blueprint-2000 with pro_ebook / vip_included).
--  * lc45_grant_membership: rewritten. The old one mapped arguments by name onto _lc_create_license and failed on p_lifetime, so no
--    Payment Link licence could ever be made. Now: one licence per subscription (a renewal moves its end), 365 / 30 days + 2 days.
--  * lc113_end_membership(sub, reason): customer.subscription.deleted / updated to canceled, unpaid, incomplete_expired.
--  * lc113_refund_payment(payment_intent, reason): charge.refunded of a one-time payment (the e-book): the book grant goes.
--  * lc113_dm_links / lc113_dm_clicks: the three DM links (owner can change the address) and one click per device, link and day,
--    from /buy/<tier> (buy.html: logs the click, then sends the buyer to Stripe).
--  * lc113_dm_report(days), lc113_dm_link_set, lc113_move_purchase: owner only.

alter table public.lc45_payment_events add column if not exists source text;
alter table public.lc45_payment_events add column if not exists tier text;
alter table public.lc45_payment_events add column if not exists payment_intent text;
alter table public.lc45_payment_events add column if not exists link_id text;
create index if not exists lc45_payment_events_pi on public.lc45_payment_events (payment_intent);
create index if not exists lc45_payment_events_sub on public.lc45_payment_events (subscription_id);

create or replace function public.lc45_grant_membership(p_email text, p_tier integer, p_plan text, p_session text, p_sub text, p_customer text, p_amount integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email,''))); v_until timestamptz; l public.licenses; v_plan text := case when p_plan = 'yearly' then 'yearly' else 'monthly' end;
begin
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  if p_tier not in (2, 3) then return jsonb_build_object('ok', false, 'error', 'bad_tier'); end if;
  v_until := now() + case when v_plan = 'yearly' then interval '365 days' else interval '30 days' end + interval '2 days';
  if coalesce(p_sub, '') <> '' then
    select * into l from public.licenses where source = 'payment_link' and flags ->> 'sub' = p_sub order by expires_at desc nulls last limit 1 for update;
    if found then
      update public.licenses set expires_at = greatest(coalesce(expires_at, now()), v_until), status = 'active', revoked = false, tier = greatest(tier, p_tier),
             flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('last_session', p_session, 'renewed_at', now())
       where id = l.id returning * into l;
      return jsonb_build_object('ok', true, 'renewed', true, 'license', l.license_key);
    end if;
  end if;
  select * into l from public.licenses where source = 'payment_link' and flags ->> 'session' = p_session limit 1;
  if found then return jsonb_build_object('ok', true, 'duplicate', true, 'license', l.license_key); end if;
  l := public._lc_create_license(v_email, 'payment_link', case when p_tier = 3 then 'VIP ' else 'Pro ' end || v_plan, p_tier, false, v_until, 10,
         jsonb_build_object('source', 'payment_link', 'plan', v_plan, 'vip', p_tier = 3, 'session', p_session, 'sub', coalesce(p_sub, ''), 'customer', coalesce(p_customer, ''), 'locked_cents', p_amount), 3);
  return jsonb_build_object('ok', true, 'license', l.license_key);
end $$;
revoke all on function public.lc45_grant_membership(text, integer, text, text, text, text, integer) from public, anon, authenticated;

create or replace function public.lc113_end_membership(p_sub text, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if coalesce(p_sub, '') = '' then return jsonb_build_object('ok', false, 'error', 'no_subscription'); end if;
  update public.licenses set expires_at = least(coalesce(expires_at, now()), now() + interval '1 hour'),
         flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('ended_at', now(), 'ended_reason', left(coalesce(p_reason, ''), 60))
   where source = 'payment_link' and flags ->> 'sub' = p_sub and (expires_at is null or expires_at > now() + interval '1 hour');
  get diagnostics n = row_count;
  update public.lc45_payment_events set status = 'ended', error = left(coalesce(p_reason, ''), 60), updated_at = now() where subscription_id = p_sub and kind = 'plan';
  return jsonb_build_object('ok', true, 'licences', n);
end $$;
revoke all on function public.lc113_end_membership(text, text) from public, anon, authenticated;

create or replace function public.lc113_refund_payment(p_pi text, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e record; n integer := 0;
begin
  select * into e from public.lc45_payment_events where payment_intent = p_pi order by created_at limit 1;
  if not found then return jsonb_build_object('ok', true, 'ignored', 'unknown_payment'); end if;
  if coalesce(e.product, '') like 'item:%' then
    delete from public.lc70_grants where email = e.email and item_id = split_part(e.product, ':', 2) and ref = left(e.session_id, 120);
    get diagnostics n = row_count;
  end if;
  update public.lc45_payment_events set status = 'refunded', error = left(coalesce(p_reason, ''), 60), updated_at = now() where session_id = e.session_id;
  return jsonb_build_object('ok', true, 'grants_removed', n);
end $$;
revoke all on function public.lc113_refund_payment(text, text) from public, anon, authenticated;

-- the DM links and their clicks
create table if not exists public.lc113_dm_links (
  tier        text primary key check (tier in ('pro', 'vip', 'ebook')),
  label       text not null,
  url         text not null check (url ~ '^https://buy\.stripe\.com/[A-Za-z0-9]+$'),
  plink_id    text not null default '',
  price_cents integer not null,
  active      boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.lc113_dm_links enable row level security;
revoke all on public.lc113_dm_links from anon, authenticated;
insert into public.lc113_dm_links (tier, label, url, plink_id, price_cents) values
  ('pro', 'Pro yearly', 'https://buy.stripe.com/eVqcN54TD6DW2kMaTB28809', 'plink_1UgqchGja4Qf3d6waEIlhRel', 19950),
  ('vip', 'VIP yearly', 'https://buy.stripe.com/14AeVd85Pfas2kMaTB2880a', 'plink_1UgqcwGja4Qf3d6wKfn22Lf0', 29950),
  ('ebook', 'E-book: The 2000+ Blueprint', 'https://buy.stripe.com/9B66oH2LvfasaRid1J2880b', 'plink_1UgqcxGja4Qf3d6wEUVz5mYq', 999)
on conflict (tier) do nothing;

create table if not exists public.lc113_dm_clicks (
  tier       text not null,
  device     text not null,
  day        date not null default (now() at time zone 'Europe/Brussels')::date,
  src        text not null default '',
  clicks     integer not null default 1,
  first_at   timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  primary key (tier, device, day)
);
alter table public.lc113_dm_clicks enable row level security;
revoke all on public.lc113_dm_clicks from anon, authenticated;

-- public: /buy/<tier> asks for the address and logs the click (never fails the buyer: buy.html has the addresses as a fallback)
create or replace function public.lc113_dm_open(p_tier text, p_device text, p_src text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.lc113_dm_links; v_dev text := left(regexp_replace(coalesce(p_device, ''), '[^A-Za-z0-9_-]', '', 'g'), 64);
begin
  select * into l from public.lc113_dm_links where tier = lower(coalesce(p_tier, '')) and active;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if v_dev <> '' then
    insert into public.lc113_dm_clicks (tier, device, src) values (l.tier, v_dev, left(regexp_replace(coalesce(p_src, ''), '[^a-z0-9_-]', '', 'g'), 24))
    on conflict (tier, device, day) do update set clicks = public.lc113_dm_clicks.clicks + 1, last_at = now();
  end if;
  return jsonb_build_object('ok', true, 'url', l.url);
end $$;
grant execute on function public.lc113_dm_open(text, text, text) to anon, authenticated;

create or replace function public.lc113_dm_link_set(p_tier text, p_url text, p_active boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  if coalesce(p_url, '') !~ '^https://buy\.stripe\.com/[A-Za-z0-9]+$' then return jsonb_build_object('ok', false, 'error', 'bad_url'); end if;
  update public.lc113_dm_links set url = p_url, active = coalesce(p_active, true), updated_at = now() where tier = p_tier;
  return jsonb_build_object('ok', found);
end $$;
grant execute on function public.lc113_dm_link_set(text, text, boolean) to authenticated;

create or replace function public.lc113_dm_report(p_days integer default 90) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_from timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 90), 730))); res jsonb;
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  with ev as (
    select e.*, coalesce(nullif(e.tier, ''), case when e.product like 'pro_%' then 'pro' when e.product like 'vip_%' then 'vip' when e.product like 'item:%' then 'ebook' else '' end) as t
      from public.lc45_payment_events e where e.created_at >= v_from and e.kind in ('plan', 'pack', 'plan_renewal')
  ), buyers as (
    select ev.session_id, ev.email, ev.t as tier, ev.amount_cents, ev.status, ev.created_at, coalesce(ev.source, '') as source,
           u.last_sign_in_at
      from ev left join auth.users u on lower(u.email) = ev.email
  )
  select jsonb_build_object('ok', true, 'days', p_days,
    'links', (select coalesce(jsonb_agg(jsonb_build_object('tier', l.tier, 'label', l.label, 'url', l.url, 'price_cents', l.price_cents, 'active', l.active,
                 'clicks', (select coalesce(sum(c.clicks), 0) from public.lc113_dm_clicks c where c.tier = l.tier and c.first_at >= v_from),
                 'people', (select count(*) from public.lc113_dm_clicks c where c.tier = l.tier and c.first_at >= v_from)) order by l.price_cents desc), '[]'::jsonb)
              from public.lc113_dm_links l),
    'tiers', (select coalesce(jsonb_object_agg(t, jsonb_build_object('sales', n, 'dm', dm, 'revenue_cents', rev)), '{}'::jsonb)
              from (select tier as t, count(*) n, count(*) filter (where source = 'dm') dm, sum(amount_cents) filter (where status not in ('refunded')) rev
                      from buyers where tier <> '' group by tier) x),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('session', session_id, 'email', email, 'tier', tier, 'amount_cents', amount_cents, 'status', status,
                 'source', source, 'at', created_at, 'signed_in', last_sign_in_at is not null, 'last_sign_in', last_sign_in_at) order by created_at desc), '[]'::jsonb)
               from (select * from buyers order by created_at desc limit 50) b)) into res;
  return res;
end $$;
grant execute on function public.lc113_dm_report(integer) to authenticated;

-- owner: a buyer paid with another address than the one they sign in with -> move the purchase (licence + book grant + event)
create or replace function public.lc113_move_purchase(p_session text, p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_new text := lower(btrim(coalesce(p_email, ''))); e record; n1 integer := 0; n2 integer := 0;
begin
  if not public._lc72_admin() then return jsonb_build_object('ok', false, 'error', 'owner_only'); end if;
  if v_new !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  select * into e from public.lc45_payment_events where session_id = p_session;
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown_session'); end if;
  update public.licenses set email = v_new, flags = coalesce(flags, '{}'::jsonb) || jsonb_build_object('moved_from', e.email, 'moved_at', now())
   where source = 'payment_link' and (flags ->> 'session' = p_session or (coalesce(e.subscription_id, '') <> '' and flags ->> 'sub' = e.subscription_id));
  get diagnostics n1 = row_count;
  update public.lc70_grants set email = v_new where email = e.email and ref = left(p_session, 120)
     and not exists (select 1 from public.lc70_grants g2 where g2.email = v_new and g2.item_id = public.lc70_grants.item_id);
  get diagnostics n2 = row_count;
  update public.lc36_token_credits set email = v_new where session_id in (p_session, p_session || ':vip');
  update public.lc45_payment_events set email = v_new, updated_at = now() where session_id = p_session or (coalesce(e.subscription_id, '') <> '' and subscription_id = e.subscription_id);
  return jsonb_build_object('ok', true, 'licences', n1, 'grants', n2);
end $$;
grant execute on function public.lc113_move_purchase(text, text) to authenticated;

-- the book: Pro and VIP include it; the owner uploads the PDF and sets it live in Owner > Library
insert into public.lc70_items (id, shelf, kind, status, title, subtitle, author, blurb, pinned, price_cents, buy_link, pro_ebook, pro_included, vip_included)
values ('blueprint-2000', 'kyenzo', 'book', 'draft', 'The 2000+ Blueprint', 'From your first game to 2000+ Elo', 'Kyenzo Lanckriet',
        'How I went from 304 to 2105 on Chess.com, the MSPC System I built on the way, and the 30-day plan to start yours. Included in Pro and VIP.',
        true, 999, 'https://buy.stripe.com/9B66oH2LvfasaRid1J2880b', true, false, true)
on conflict (id) do nothing;
