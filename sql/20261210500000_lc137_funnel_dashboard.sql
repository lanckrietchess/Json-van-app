-- 9.101.0 (LC137): one funnel record per lead / session, the import & sync log, A/B per variant and the Growth dashboard.
--
--  1. smm_funnel: one row per lead ('lead:<id>') and per general app-link session without a lead yet ('inv:<token>'), with
--     source (instagram / facebook / tiktok / youtube / direct), interaction_type (follow / comment / like / story / dm / dm_import / app_link),
--     ab_test + ab_variant, and for each step its first time and HOW it was measured (<step>_via):
--       app = measured by the app itself, api = the platform's own API or webhook, import = an export file, manual = set by hand,
--       stripe = a payment Stripe confirmed.
--     Steps: outreach_sent, dm_replied, link_clicked, account_linked (Chess.com / Lichess linked + the first review loaded = the invite's
--     card), tour_completed, converted_pro, converted_book (+ pro_cents / book_cents).
--     _lc137_refresh(ws) derives every step from the data that already exists (messages, invites, the in-app DM, payments). It never
--     clears a step and never moves one later: a step keeps its earliest time; a hand-set step is replaced only by a real measurement.
--  2. The import / sync log: smm_sync (one row per run, since 9.89.0) gets source, rows_read, private_filtered, unreachable,
--     updated_leads, detail; the queue import (smm_queue_import) logs every batch; "Update & Sync All Channels" logs one summary row
--     (smm_import_log_add). A run still 'running' after 30 minutes is shown as stopped.
--  3. A/B: a lead's variant comes from its opener (smm_openers A/B), its step test (smm_abtests) or its app link (?v=a|b on the general
--     link, lc137_variant); a person can set one by hand (smm_funnel_variant). smm_growth gives per test and variant the counts, the
--     rates, the minimum sample (ab_min_n, default 30) and a two-proportion z on the reply rate.
--  4. The Growth dashboard (smm_growth): reels (1 a day: Instagram /reel/ posts, TikTok videos, or logged by hand in smm_rhythm),
--     outreach from the queue, the funnel with the biggest drop, Pro pacing (4 a week, 16 a month) and €9.99 book downsells, A/B,
--     the import log and how much of the funnel still leans on imports or hand marks. Goals: smm_growth_goals_save.

-- ---------------- 1. the invite's review time (account linked + first review) and the link variant ----------------
alter table public.lc126_invites add column if not exists card_at timestamptz;
alter table public.lc126_invites add column if not exists ab_test text;
alter table public.lc126_invites add column if not exists ab_variant text;
update public.lc126_invites set card_at = coalesce(feedback_at, welcome_at, arrived_at, opened_at, created_at) where card is not null and card_at is null;

create or replace function public._lc137_tg_card() returns trigger language plpgsql set search_path = public as $$
begin
  if new.card is not null and new.card <> 'null'::jsonb and new.card_at is null then new.card_at := now(); end if;
  return new;
end $$;
drop trigger if exists lc137_card on public.lc126_invites;
create trigger lc137_card before insert or update of card on public.lc126_invites for each row execute function public._lc137_tg_card();

-- ---------------- 2. the funnel record ----------------
create table if not exists public.smm_funnel (
  workspace_id uuid not null references public.smm_workspaces(id) on delete cascade,
  key text not null,
  lead_id uuid,
  token text,
  platform text,
  source text not null default 'direct',
  source_detail text,
  interaction_type text not null default 'dm',
  ab_test text,
  ab_variant text,
  ab_manual boolean not null default false,
  entered_at timestamptz not null default now(),
  outreach_sent_at timestamptz, outreach_sent_via text check (outreach_sent_via is null or outreach_sent_via in ('app', 'api', 'import', 'manual', 'stripe')),
  dm_replied_at timestamptz, dm_replied_via text check (dm_replied_via is null or dm_replied_via in ('app', 'api', 'import', 'manual', 'stripe')),
  link_clicked_at timestamptz, link_clicked_via text check (link_clicked_via is null or link_clicked_via in ('app', 'api', 'import', 'manual', 'stripe')),
  account_linked_at timestamptz, account_linked_via text check (account_linked_via is null or account_linked_via in ('app', 'api', 'import', 'manual', 'stripe')),
  tour_completed_at timestamptz, tour_completed_via text check (tour_completed_via is null or tour_completed_via in ('app', 'api', 'import', 'manual', 'stripe')),
  converted_pro_at timestamptz, converted_pro_via text check (converted_pro_via is null or converted_pro_via in ('app', 'api', 'import', 'manual', 'stripe')),
  converted_book_at timestamptz, converted_book_via text check (converted_book_via is null or converted_book_via in ('app', 'api', 'import', 'manual', 'stripe')),
  pro_cents int not null default 0,
  book_cents int not null default 0,
  email text,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, key)
);
create index if not exists smm_funnel_lead on public.smm_funnel (lead_id);
create index if not exists smm_funnel_entered on public.smm_funnel (workspace_id, entered_at desc);
create table if not exists public.smm_funnel_runs (workspace_id uuid primary key references public.smm_workspaces(id) on delete cascade, refreshed_at timestamptz not null default now(), n int not null default 0);
create table if not exists public.smm_rhythm (workspace_id uuid not null references public.smm_workspaces(id) on delete cascade, day date not null, reels int not null default 0 check (reels between 0 and 20),
  updated_at timestamptz not null default now(), primary key (workspace_id, day));
alter table public.smm_funnel enable row level security;
alter table public.smm_funnel_runs enable row level security;
alter table public.smm_rhythm enable row level security;
revoke all on public.smm_funnel, public.smm_funnel_runs, public.smm_rhythm from public, anon, authenticated;

-- the import / sync log (smm_sync since 9.89.0)
alter table public.smm_sync add column if not exists source text;
alter table public.smm_sync add column if not exists rows_read int not null default 0;
alter table public.smm_sync add column if not exists private_filtered int not null default 0;
alter table public.smm_sync add column if not exists unreachable int not null default 0;
alter table public.smm_sync add column if not exists updated_leads int not null default 0;
alter table public.smm_sync add column if not exists detail jsonb not null default '{}'::jsonb;
alter table public.smm_sync add column if not exists by_uid uuid;
update public.smm_sync set source = case when kind = 'import' then 'dm_import' else 'sync_dms' end where source is null;
alter table public.smm_sync alter column source set default 'sync_dms';

-- ---------------- helpers ----------------
create or replace function public._lc137_src(p_platform text, p_source text, p_ref text) returns text language sql immutable as $$
  select case
    when lower(coalesce(p_ref, '')) ~ 'tiktok|^tt$|dm_tt' then 'tiktok'
    when lower(coalesce(p_ref, '')) ~ 'messenger|facebook|^fb$|dm_fb' then 'facebook'
    when lower(coalesce(p_ref, '')) ~ 'youtube|^yt$' then 'youtube'
    when lower(coalesce(p_ref, '')) ~ 'instagram|^ig$|dm_ig|bio' and coalesce(p_source, '') = 'app_link' then 'instagram'
    when coalesce(p_source, '') = 'app_link' and coalesce(p_ref, '') not in ('', 'direct') then 'direct'
    when p_platform = 'instagram' then 'instagram' when p_platform = 'facebook' then 'facebook' when p_platform = 'tiktok' then 'tiktok'
    else 'direct' end
$$;
create or replace function public._lc137_itype(p_queue_kind text, p_trigger text, p_source text) returns text language sql immutable as $$
  select case
    when p_queue_kind in ('follow', 'comment', 'like') then p_queue_kind
    when p_trigger in ('follow', 'comment', 'like', 'story') then p_trigger
    when p_source in ('dm_sync', 'dm_import', 'import') then 'dm_import'
    when p_source = 'app_link' then 'app_link'
    else 'dm' end
$$;
create or replace function public._lc137_variant(p text) returns text language sql immutable as $$
  select case when upper(btrim(coalesce(p, ''))) in ('A', 'B', 'C', 'D') then upper(btrim(p)) else null end
$$;

-- every paid Pro / VIP and every paid book, with the e-mail it was paid with (owner workspace only)
create or replace function public._lc137_sales() returns table(email text, kind text, at timestamptz, cents int, ref text) language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('arena.lc34_pro_sales') is not null then
    return query execute $q$select lower(s.email), 'pro'::text, to_timestamp(s.paid_at / 1000.0), coalesce(s.amount_cents, 0), 'app:' || s.session_id
      from arena.lc34_pro_sales s where s.status = 'paid' and coalesce(s.amount_cents, 0) > 0 and coalesce(s.email, '') <> ''
        and (to_regclass('public.lc73_trials') is null or not exists (select 1 from public.lc73_trials tr where tr.session_id = s.session_id))$q$;
  end if;
  if to_regclass('public.lc73_trials') is not null then
    return query execute $q$select lower(t.email), 'pro'::text, t.converted_at, 0, 'trial:' || t.session_id from public.lc73_trials t where t.converted_at is not null and coalesce(t.email, '') <> ''$q$;
  end if;
  if to_regclass('public.lc45_payment_events') is not null then
    return query execute $q$select lower(p.email), case when p.tier in ('pro', 'vip') then 'pro' else 'book' end, p.created_at, coalesce(p.amount_cents, 0), 'link:' || p.session_id
      from public.lc45_payment_events p where p.status = 'done' and coalesce(p.email, '') <> ''
        and (p.tier in ('pro', 'vip') or p.tier = 'ebook' or coalesce(p.product, '') like 'item:blueprint%')$q$;
  end if;
  if to_regclass('public.lc70_orders') is not null then
    return query execute $q$select lower(o.email), 'book'::text, o.created_at, coalesce(o.amount_cents, 0), 'order:' || o.id
      from public.lc70_orders o where o.status in ('paid', 'shipped', 'done') and coalesce(o.email, '') <> '' and o.item_id like 'blueprint%'
        and (to_regclass('public.lc45_payment_events') is null or not exists (select 1 from public.lc45_payment_events p where p.session_id = o.session_id))$q$;
  end if;
end $$;

-- ---------------- the refresh: derive every step, never clear one ----------------
create or replace function public._lc137_refresh(p_ws uuid) returns int language plpgsql security definer set search_path = public as $$
declare v_own boolean; v_n int := 0; v_m int := 0;
begin
  select kind = 'owner' into v_own from public.smm_workspaces where id = p_ws;
  if v_own is null then return 0; end if;
  create temp table if not exists lc137_sales_tmp (email text, kind text, at timestamptz, cents int, ref text) on commit drop;
  truncate lc137_sales_tmp;
  if v_own then insert into lc137_sales_tmp select * from public._lc137_sales(); end if;

  insert into public.smm_funnel as smm_funnel (workspace_id, key, lead_id, token, platform, source, source_detail, interaction_type, ab_test, ab_variant, entered_at, outreach_sent_at, outreach_sent_via, dm_replied_at, dm_replied_via, link_clicked_at, link_clicked_via, account_linked_at, account_linked_via, tour_completed_at, tour_completed_via, converted_pro_at, converted_pro_via, converted_book_at, converted_book_via, pro_cents, book_cents, email, updated_at)
  with L as (select * from public.smm_leads where workspace_id = p_ws),
  fo as (select distinct on (m.lead_id) m.lead_id, m.at,
           case when m.sent_by in ('app', 'auto') then 'app' when m.sent_by in ('manual', 'log') then 'manual' when m.sent_by = 'import' or m.origin = 'import' then 'import' else 'api' end via
         from public.smm_messages m where m.workspace_id = p_ws and m.dir = 'out' order by m.lead_id, m.at),
  fr as (select distinct on (m.lead_id) m.lead_id, m.at, case when m.origin = 'import' then 'import' else 'api' end via
         from public.smm_messages m join fo on fo.lead_id = m.lead_id where m.workspace_id = p_ws and m.dir = 'in' and m.at > fo.at order by m.lead_id, m.at),
  inv as (select i.lead_id, min(coalesce(i.opened_at, i.arrived_at)) clicked, min(i.card_at) linked, min(coalesce(i.tour_done_at, i.gift_at)) tour,
            array_agg(distinct lower(i.claimed_email)) filter (where coalesce(i.claimed_email, '') <> '') emails,
            (array_agg(i.ab_test order by i.created_at) filter (where i.ab_test is not null))[1] abt,
            (array_agg(i.ab_variant order by i.created_at) filter (where i.ab_variant is not null))[1] abv
          from public.lc126_invites i where i.workspace_id = p_ws and i.lead_id is not null group by i.lead_id),
  gin as (select i.lead_id, min(g.created_at) at from public.lc129_guest g join public.lc126_invites i on i.token = g.token
          where i.workspace_id = p_ws and i.lead_id is not null and not g.from_owner and g.kind = 'chat' group by i.lead_id),
  em as (select L.id, L.created_at, coalesce(inv.emails, '{}'::text[]) || case when coalesce(L.app_email, '') <> '' then array[lower(L.app_email)] else '{}'::text[] end emails
         from L left join inv on inv.lead_id = L.id),
  cv as (select em.id, min(s.at) filter (where s.kind = 'pro') pro_at, sum(s.cents) filter (where s.kind = 'pro') pro_c,
           min(s.at) filter (where s.kind = 'book') book_at, sum(s.cents) filter (where s.kind = 'book') book_c
         from em join lc137_sales_tmp s on s.email = any(em.emails) where s.at >= em.created_at - interval '1 day' group by em.id)
  select p_ws, 'lead:' || L.id, L.id, null, L.platform, public._lc137_src(L.platform, L.source, L.source_ref), L.source,
    public._lc137_itype(L.queue_kind, L.trigger, L.source),
    case when L.opener_id is not null and public._lc137_variant(L.opener_variant) is not null then 'Opener: ' || coalesce(nullif(o.name, ''), o.trigger, 'opener')
         when L.abtest_id is not null and public._lc137_variant(L.variant) is not null then 'Test: ' || coalesce(nullif(t.name, ''), t.target, 'test')
         when inv.abv is not null then inv.abt end,
    case when L.opener_id is not null and public._lc137_variant(L.opener_variant) is not null then public._lc137_variant(L.opener_variant)
         when L.abtest_id is not null and public._lc137_variant(L.variant) is not null then public._lc137_variant(L.variant)
         else inv.abv end,
    least(L.created_at, fo.at, fr.at, gin.at),
    fo.at, fo.via,
    case when fr.at is not null and (gin.at is null or fr.at <= gin.at) then fr.at when gin.at is not null and fo.at is not null and gin.at > fo.at then gin.at end,
    case when fr.at is not null and (gin.at is null or fr.at <= gin.at) then fr.via when gin.at is not null and fo.at is not null and gin.at > fo.at then 'app' end,
    inv.clicked, case when inv.clicked is not null then 'app' end,
    inv.linked, case when inv.linked is not null then 'app' end,
    inv.tour, case when inv.tour is not null then 'app' end,
    coalesce(cv.pro_at, L.won_at), case when cv.pro_at is not null then 'stripe' when L.won_at is not null then 'manual' end,
    cv.book_at, case when cv.book_at is not null then 'stripe' end,
    coalesce(cv.pro_c, 0), coalesce(cv.book_c, 0), (select e.emails[1] from em e where e.id = L.id), now()
  from L left join fo on fo.lead_id = L.id left join fr on fr.lead_id = L.id left join inv on inv.lead_id = L.id left join gin on gin.lead_id = L.id
    left join cv on cv.id = L.id left join public.smm_openers o on o.id = L.opener_id left join public.smm_abtests t on t.id = L.abtest_id
  on conflict (workspace_id, key) do update set
      lead_id = coalesce(excluded.lead_id, smm_funnel.lead_id), platform = coalesce(excluded.platform, smm_funnel.platform),
      source = coalesce(nullif(excluded.source, ''), smm_funnel.source), source_detail = coalesce(excluded.source_detail, smm_funnel.source_detail),
      interaction_type = coalesce(excluded.interaction_type, smm_funnel.interaction_type),
      ab_test = case when smm_funnel.ab_manual then smm_funnel.ab_test else coalesce(excluded.ab_test, smm_funnel.ab_test) end,
      ab_variant = case when smm_funnel.ab_manual then smm_funnel.ab_variant else coalesce(excluded.ab_variant, smm_funnel.ab_variant) end,
      entered_at = least(smm_funnel.entered_at, excluded.entered_at),
      outreach_sent_at = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_at else smm_funnel.outreach_sent_at end,
      outreach_sent_via = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_via else smm_funnel.outreach_sent_via end,
      dm_replied_at = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_at else smm_funnel.dm_replied_at end,
      dm_replied_via = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_via else smm_funnel.dm_replied_via end,
      link_clicked_at = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_at else smm_funnel.link_clicked_at end,
      link_clicked_via = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_via else smm_funnel.link_clicked_via end,
      account_linked_at = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_at else smm_funnel.account_linked_at end,
      account_linked_via = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_via else smm_funnel.account_linked_via end,
      tour_completed_at = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_at else smm_funnel.tour_completed_at end,
      tour_completed_via = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_via else smm_funnel.tour_completed_via end,
      converted_pro_at = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_at else smm_funnel.converted_pro_at end,
      converted_pro_via = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_via else smm_funnel.converted_pro_via end,
      converted_book_at = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_at else smm_funnel.converted_book_at end,
      converted_book_via = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_via else smm_funnel.converted_book_via end,
      pro_cents = greatest(smm_funnel.pro_cents, excluded.pro_cents), book_cents = greatest(smm_funnel.book_cents, excluded.book_cents),
      email = coalesce(excluded.email, smm_funnel.email), updated_at = now();
  get diagnostics v_n = row_count;

  -- general app-link sessions without a lead (TikTok, link in bio …)
  insert into public.smm_funnel as smm_funnel (workspace_id, key, lead_id, token, platform, source, source_detail, interaction_type, ab_test, ab_variant, entered_at, outreach_sent_at, outreach_sent_via, dm_replied_at, dm_replied_via, link_clicked_at, link_clicked_via, account_linked_at, account_linked_via, tour_completed_at, tour_completed_via, converted_pro_at, converted_pro_via, converted_book_at, converted_book_via, pro_cents, book_cents, email, updated_at)
  with G as (select * from public.lc126_invites i where i.workspace_id = p_ws and i.lead_id is null and i.kind = 'general'),
  cv as (select G.token, min(s.at) filter (where s.kind = 'pro') pro_at, sum(s.cents) filter (where s.kind = 'pro') pro_c,
           min(s.at) filter (where s.kind = 'book') book_at, sum(s.cents) filter (where s.kind = 'book') book_c
         from G join lc137_sales_tmp s on s.email = lower(G.claimed_email) where coalesce(G.claimed_email, '') <> '' and s.at >= G.created_at - interval '1 day' group by G.token)
  select p_ws, 'inv:' || G.token, null, G.token, G.platform, public._lc137_src(G.platform, 'app_link', G.source), G.source, 'app_link', G.ab_test, G.ab_variant, G.created_at,
    null, null, null, null,
    coalesce(G.opened_at, G.arrived_at, G.created_at), 'app',
    G.card_at, case when G.card_at is not null then 'app' end,
    coalesce(G.tour_done_at, G.gift_at), case when coalesce(G.tour_done_at, G.gift_at) is not null then 'app' end,
    cv.pro_at, case when cv.pro_at is not null then 'stripe' end, cv.book_at, case when cv.book_at is not null then 'stripe' end,
    coalesce(cv.pro_c, 0), coalesce(cv.book_c, 0), nullif(lower(G.claimed_email), ''), now()
  from G left join cv on cv.token = G.token
  on conflict (workspace_id, key) do update set
      platform = coalesce(excluded.platform, smm_funnel.platform), source = coalesce(nullif(excluded.source, ''), smm_funnel.source),
      ab_test = case when smm_funnel.ab_manual then smm_funnel.ab_test else coalesce(excluded.ab_test, smm_funnel.ab_test) end,
      ab_variant = case when smm_funnel.ab_manual then smm_funnel.ab_variant else coalesce(excluded.ab_variant, smm_funnel.ab_variant) end,
      entered_at = least(smm_funnel.entered_at, excluded.entered_at),
      outreach_sent_at = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_at else smm_funnel.outreach_sent_at end,
      outreach_sent_via = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_via else smm_funnel.outreach_sent_via end,
      dm_replied_at = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_at else smm_funnel.dm_replied_at end,
      dm_replied_via = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_via else smm_funnel.dm_replied_via end,
      link_clicked_at = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_at else smm_funnel.link_clicked_at end,
      link_clicked_via = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_via else smm_funnel.link_clicked_via end,
      account_linked_at = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_at else smm_funnel.account_linked_at end,
      account_linked_via = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_via else smm_funnel.account_linked_via end,
      tour_completed_at = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_at else smm_funnel.tour_completed_at end,
      tour_completed_via = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_via else smm_funnel.tour_completed_via end,
      converted_pro_at = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_at else smm_funnel.converted_pro_at end,
      converted_pro_via = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_via else smm_funnel.converted_pro_via end,
      converted_book_at = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_at else smm_funnel.converted_book_at end,
      converted_book_via = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_via else smm_funnel.converted_book_via end,
      pro_cents = greatest(smm_funnel.pro_cents, excluded.pro_cents), book_cents = greatest(smm_funnel.book_cents, excluded.book_cents),
      email = coalesce(excluded.email, smm_funnel.email), updated_at = now();
  get diagnostics v_m = row_count;

  -- a session that got a lead: its record (hand marks included) goes into the lead's record, then it is removed
  insert into public.smm_funnel as smm_funnel (workspace_id, key, lead_id, token, platform, source, source_detail, interaction_type, ab_test, ab_variant, entered_at, outreach_sent_at, outreach_sent_via, dm_replied_at, dm_replied_via, link_clicked_at, link_clicked_via, account_linked_at, account_linked_via, tour_completed_at, tour_completed_via, converted_pro_at, converted_pro_via, converted_book_at, converted_book_via, pro_cents, book_cents, email, updated_at)
  select r.workspace_id, 'lead:' || i.lead_id, i.lead_id, r.token, r.platform, r.source, r.source_detail, r.interaction_type, r.ab_test, r.ab_variant, r.entered_at, outreach_sent_at, outreach_sent_via, dm_replied_at, dm_replied_via, link_clicked_at, link_clicked_via, account_linked_at, account_linked_via, tour_completed_at, tour_completed_via, converted_pro_at, converted_pro_via, converted_book_at, converted_book_via, r.pro_cents, r.book_cents, r.email, now()
  from public.smm_funnel r join public.lc126_invites i on i.token = r.token
  where r.workspace_id = p_ws and r.key like 'inv:%' and i.lead_id is not null
  on conflict (workspace_id, key) do update set
      token = coalesce(smm_funnel.token, excluded.token), source = case when smm_funnel.source = 'direct' then excluded.source else smm_funnel.source end,
      ab_test = coalesce(smm_funnel.ab_test, excluded.ab_test), ab_variant = coalesce(smm_funnel.ab_variant, excluded.ab_variant),
      entered_at = least(smm_funnel.entered_at, excluded.entered_at),
      outreach_sent_at = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_at else smm_funnel.outreach_sent_at end,
      outreach_sent_via = case when excluded.outreach_sent_at is not null and (smm_funnel.outreach_sent_at is null or smm_funnel.outreach_sent_via = 'manual' or excluded.outreach_sent_at < smm_funnel.outreach_sent_at) then excluded.outreach_sent_via else smm_funnel.outreach_sent_via end,
      dm_replied_at = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_at else smm_funnel.dm_replied_at end,
      dm_replied_via = case when excluded.dm_replied_at is not null and (smm_funnel.dm_replied_at is null or smm_funnel.dm_replied_via = 'manual' or excluded.dm_replied_at < smm_funnel.dm_replied_at) then excluded.dm_replied_via else smm_funnel.dm_replied_via end,
      link_clicked_at = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_at else smm_funnel.link_clicked_at end,
      link_clicked_via = case when excluded.link_clicked_at is not null and (smm_funnel.link_clicked_at is null or smm_funnel.link_clicked_via = 'manual' or excluded.link_clicked_at < smm_funnel.link_clicked_at) then excluded.link_clicked_via else smm_funnel.link_clicked_via end,
      account_linked_at = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_at else smm_funnel.account_linked_at end,
      account_linked_via = case when excluded.account_linked_at is not null and (smm_funnel.account_linked_at is null or smm_funnel.account_linked_via = 'manual' or excluded.account_linked_at < smm_funnel.account_linked_at) then excluded.account_linked_via else smm_funnel.account_linked_via end,
      tour_completed_at = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_at else smm_funnel.tour_completed_at end,
      tour_completed_via = case when excluded.tour_completed_at is not null and (smm_funnel.tour_completed_at is null or smm_funnel.tour_completed_via = 'manual' or excluded.tour_completed_at < smm_funnel.tour_completed_at) then excluded.tour_completed_via else smm_funnel.tour_completed_via end,
      converted_pro_at = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_at else smm_funnel.converted_pro_at end,
      converted_pro_via = case when excluded.converted_pro_at is not null and (smm_funnel.converted_pro_at is null or smm_funnel.converted_pro_via = 'manual' or excluded.converted_pro_at < smm_funnel.converted_pro_at) then excluded.converted_pro_via else smm_funnel.converted_pro_via end,
      converted_book_at = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_at else smm_funnel.converted_book_at end,
      converted_book_via = case when excluded.converted_book_at is not null and (smm_funnel.converted_book_at is null or smm_funnel.converted_book_via = 'manual' or excluded.converted_book_at < smm_funnel.converted_book_at) then excluded.converted_book_via else smm_funnel.converted_book_via end,
      pro_cents = greatest(smm_funnel.pro_cents, excluded.pro_cents), book_cents = greatest(smm_funnel.book_cents, excluded.book_cents),
      email = coalesce(smm_funnel.email, excluded.email), updated_at = now();
  delete from public.smm_funnel r using public.lc126_invites i where r.workspace_id = p_ws and r.key like 'inv:%' and i.token = r.token and i.lead_id is not null;

  insert into public.smm_funnel_runs (workspace_id, refreshed_at, n) values (p_ws, now(), v_n + v_m)
    on conflict (workspace_id) do update set refreshed_at = now(), n = excluded.n;
  return v_n + v_m;
end $$;

-- every workspace, from pg_cron
create or replace function public.lc137_refresh_all() returns int language plpgsql security definer set search_path = public as $$
declare w uuid; n int := 0;
begin
  for w in select id from public.smm_workspaces loop
    begin n := n + public._lc137_refresh(w); exception when others then raise notice 'lc137 refresh %: %', w, sqlerrm; end;
  end loop;
  return n;
end $$;

-- ---------------- hand marks (a step the app cannot see: a reply on TikTok, a click from a link in another tool, a sale outside Stripe) ----------------
create or replace function public.smm_funnel_mark(p_ws uuid, p_lead uuid, p_step text, p_on boolean, p_at timestamptz default null, p_cents int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text := 'lead:' || p_lead; v_at timestamptz; v_via text; ts timestamptz := least(coalesce(p_at, now()), now());
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_step is null or p_step not in ('outreach_sent', 'dm_replied', 'link_clicked', 'account_linked', 'tour_completed', 'converted_pro', 'converted_book') then return jsonb_build_object('ok', false, 'error', 'bad_step'); end if;
  if not exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if not exists (select 1 from public.smm_funnel where workspace_id = p_ws and key = k) then perform public._lc137_refresh(p_ws); end if;
  insert into public.smm_funnel (workspace_id, key, lead_id) values (p_ws, k, p_lead) on conflict do nothing;
  execute format('select %I, %I from public.smm_funnel where workspace_id = $1 and key = $2', p_step || '_at', p_step || '_via') into v_at, v_via using p_ws, k;
  if p_on then
    if v_at is not null and v_via <> 'manual' then return jsonb_build_object('ok', true, 'kept', true, 'via', v_via, 'at', v_at); end if;
    execute format('update public.smm_funnel set %I = $3, %I = ''manual'', updated_at = now() where workspace_id = $1 and key = $2', p_step || '_at', p_step || '_via') using p_ws, k, ts;
    if p_cents is not null and p_step in ('converted_pro', 'converted_book') then
      execute format('update public.smm_funnel set %I = greatest(%I, $3) where workspace_id = $1 and key = $2', replace(p_step, 'converted_', '') || '_cents', replace(p_step, 'converted_', '') || '_cents')
        using p_ws, k, greatest(0, least(p_cents, 1000000));
    end if;
    perform public._smm_log(p_ws, 'stage', p_lead, 'Funnel: ' || replace(p_step, '_', ' ') || ' marked by hand', jsonb_build_object('step', p_step));
    return jsonb_build_object('ok', true, 'via', 'manual', 'at', ts);
  end if;
  if v_at is null then return jsonb_build_object('ok', true); end if;
  if v_via <> 'manual' then return jsonb_build_object('ok', false, 'error', 'measured', 'via', v_via); end if;
  execute format('update public.smm_funnel set %I = null, %I = null, updated_at = now() where workspace_id = $1 and key = $2', p_step || '_at', p_step || '_via') using p_ws, k;
  perform public._smm_log(p_ws, 'stage', p_lead, 'Funnel: ' || replace(p_step, '_', ' ') || ' unmarked', jsonb_build_object('step', p_step));
  return jsonb_build_object('ok', true, 'cleared', true);
end $$;

-- one lead's record (the lead card)
create or replace function public.smm_funnel_get(p_ws uuid, p_lead uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.smm_funnel;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select * into r from public.smm_funnel where workspace_id = p_ws and key = 'lead:' || p_lead;
  if r.key is null and exists (select 1 from public.smm_leads where id = p_lead and workspace_id = p_ws) then
    perform public._lc137_refresh(p_ws);
    select * into r from public.smm_funnel where workspace_id = p_ws and key = 'lead:' || p_lead;
  end if;
  if r.key is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'funnel', to_jsonb(r) - 'workspace_id' - 'email');
end $$;

-- a variant set by hand for one or more leads ('' = back to what the data says)
create or replace function public.smm_funnel_variant(p_ws uuid, p_leads uuid[], p_test text, p_variant text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := public._lc137_variant(p_variant); t text := left(btrim(coalesce(p_test, '')), 80); n int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if coalesce(array_length(p_leads, 1), 0) = 0 or array_length(p_leads, 1) > 1000 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if v is not null and t = '' then return jsonb_build_object('ok', false, 'error', 'no_test'); end if;
  perform public._lc137_refresh(p_ws);
  if v is null then
    update public.smm_funnel set ab_manual = false, ab_test = null, ab_variant = null, updated_at = now() where workspace_id = p_ws and lead_id = any(p_leads);
    get diagnostics n = row_count; perform public._lc137_refresh(p_ws);
  else
    update public.smm_funnel set ab_manual = true, ab_test = t, ab_variant = v, updated_at = now() where workspace_id = p_ws and lead_id = any(p_leads);
    get diagnostics n = row_count;
  end if;
  perform public._smm_log(p_ws, 'ab', null, 'Variant ' || coalesce(v, 'cleared') || coalesce(' (' || nullif(t, '') || ')', '') || ' for ' || n || ' leads', jsonb_build_object('n', n));
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- the general link's variant (?v=a|b), set once by the session's own device (anon)
create or replace function public.lc137_variant(p_token text, p_device text, p_variant text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := public._lc137_variant(p_variant); n int;
begin
  if v is null or coalesce(p_token, '') !~ '^[A-Za-z0-9_-]{8,24}$' or coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  update public.lc126_invites set ab_variant = v, ab_test = 'Link: ' || coalesce(nullif(source, ''), 'direct')
    where token = p_token and opened_device = p_device and kind = 'general' and ab_variant is null;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'set', n > 0);
end $$;

-- ---------------- the import log ----------------
-- the queue import (follower / like / comment exports, CSV): one log row per batch
do $w$ begin
  if to_regprocedure('public._lc137_queue_import_core(uuid, jsonb)') is null and to_regprocedure('public.smm_queue_import(uuid, jsonb)') is not null then
    alter function public.smm_queue_import(uuid, jsonb) rename to _lc137_queue_import_core;
  end if;
end $w$;
create or replace function public.smm_queue_import(p_ws uuid, p_rows jsonb, p_meta jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; before_n int; after_n int; v_rows int := jsonb_array_length(coalesce(p_rows, '[]'::jsonb)); v_priv int; t0 timestamptz := clock_timestamp();
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select count(*) into before_n from public.smm_leads where workspace_id = p_ws;
  r := public._lc137_queue_import_core(p_ws, p_rows);
  if coalesce((r ->> 'ok')::boolean, false) then
    select count(*) into after_n from public.smm_leads where workspace_id = p_ws;
    select count(*) into v_priv from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) x
      where lower(coalesce(x ->> 'is_private', x ->> 'private', '')) in ('true', '1', 'yes', 'private');
    insert into public.smm_sync (workspace_id, platform, kind, label, status, source, rows_read, duplicates, private_filtered, unreachable, new_leads, updated_leads, added, detail, by_uid, started_at, finished_at)
      values (p_ws, coalesce(nullif(p_meta ->> 'platform', ''), (select x ->> 'platform' from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) x limit 1), 'instagram'), 'import',
        left(coalesce(nullif(p_meta ->> 'label', ''), 'Queue import'), 120), 'done', 'queue_import', v_rows, coalesce((r ->> 'duplicates')::int, 0), v_priv,
        coalesce((r ->> 'unreachable')::int, 0), greatest(0, after_n - before_n), coalesce((r ->> 'in_dm')::int, 0), coalesce((r ->> 'added')::int, 0),
        jsonb_build_object('invalid', coalesce((r ->> 'invalid')::int, 0)), auth.uid(), t0, clock_timestamp());
    r := r || jsonb_build_object('new_leads', greatest(0, after_n - before_n), 'private', v_priv);
  end if;
  return r;
end $$;

-- "Update & Sync All Channels": one summary row from the app (editor)
create or replace function public.smm_import_log_add(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; i int := 0;
  num text := '^[0-9]{1,7}$';
  f int;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 20000 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  select count(*) into i from public.smm_sync where workspace_id = p_ws and source = 'sync_all' and started_at > now() - interval '1 minute';
  if i >= 3 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  f := case when coalesce(p ->> 'failed', '') ~ num then (p ->> 'failed')::int else 0 end;
  insert into public.smm_sync (workspace_id, platform, kind, label, status, source, rows_read, new_leads, duplicates, detail, by_uid, last_error, started_at, finished_at)
    values (p_ws, 'all', 'api', left(coalesce(nullif(p ->> 'label', ''), 'Update & Sync All Channels'), 120), case when f > 0 then 'error' else 'done' end, 'sync_all',
      case when coalesce(p ->> 'rows', '') ~ num then (p ->> 'rows')::int else 0 end,
      case when coalesce(p ->> 'new_leads', '') ~ num then (p ->> 'new_leads')::int else 0 end,
      case when coalesce(p ->> 'duplicates', '') ~ num then (p ->> 'duplicates')::int else 0 end,
      coalesce(p -> 'steps', '[]'::jsonb), auth.uid(), case when f > 0 then left(coalesce(p ->> 'error', f || ' steps failed'), 300) end,
      now() - make_interval(secs => least(600, greatest(0, coalesce(nullif(p ->> 'seconds', '')::numeric, 0)))), now())
    returning smm_sync.id into v_id;
  perform public._lc137_refresh(p_ws);
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- ---------------- the daily rhythm and the goals ----------------
create or replace function public.smm_rhythm_set(p_ws uuid, p_day date, p_reels int) returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := coalesce(p_day, (now() at time zone 'Europe/Brussels')::date);
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if d > (now() at time zone 'Europe/Brussels')::date or d < (now() at time zone 'Europe/Brussels')::date - 60 then return jsonb_build_object('ok', false, 'error', 'bad_day'); end if;
  insert into public.smm_rhythm (workspace_id, day, reels, updated_at) values (p_ws, d, greatest(0, least(20, coalesce(p_reels, 0))), now())
    on conflict (workspace_id, day) do update set reels = excluded.reels, updated_at = now();
  return jsonb_build_object('ok', true, 'day', d, 'reels', greatest(0, least(20, coalesce(p_reels, 0))));
end $$;

create or replace function public._lc137_goals(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('reels_day', 1, 'pro_week', 4, 'pro_month', 16, 'outreach_day', coalesce((w.settings ->> 'queue_daily_limit')::int, 40), 'ab_min_n', coalesce((w.settings ->> 'ab_min_n')::int, 30))
    || coalesce(w.settings -> 'growth_goals', '{}'::jsonb)
  from public.smm_workspaces w where w.id = p_ws
$$;

create or replace function public.smm_growth_goals_save(p_ws uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare g jsonb := '{}'::jsonb; k text; v numeric; lim jsonb := '{"reels_day":[0,10],"pro_week":[1,500],"pro_month":[1,2000],"outreach_day":[1,500]}'::jsonb;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  for k in select jsonb_object_keys(lim) loop
    begin v := round((p ->> k)::numeric); exception when others then v := null; end;
    if v is not null then g := g || jsonb_build_object(k, greatest((lim -> k ->> 0)::numeric, least((lim -> k ->> 1)::numeric, v))); end if;
  end loop;
  update public.smm_workspaces set settings = settings || jsonb_build_object('growth_goals', coalesce(settings -> 'growth_goals', '{}'::jsonb) || g)
    || case when g ? 'pro_month' then jsonb_build_object('kpi_model', coalesce(settings -> 'kpi_model', '{}'::jsonb) || jsonb_build_object('target_pro', g -> 'pro_month')) else '{}'::jsonb end
    || case when g ? 'outreach_day' then jsonb_build_object('queue_daily_limit', g -> 'outreach_day') else '{}'::jsonb end
  where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, 'Growth goals saved', g);
  return jsonb_build_object('ok', true, 'goals', public._lc137_goals(p_ws));
end $$;

-- ---------------- the dashboard ----------------
create or replace function public._lc137_rate(a numeric, b numeric) returns numeric language sql immutable as $$
  select case when coalesce(b, 0) > 0 then round(100.0 * least(a, b) / b, 1) end
$$;

create or replace function public.smm_growth(p_ws uuid, p_days int default 30) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tz text := 'Europe/Brussels'; days int := greatest(1, least(365, coalesce(p_days, 30)));
  v_from timestamptz := now() - make_interval(days => greatest(1, least(365, coalesce(p_days, 30))));
  v_today date := (now() at time zone 'Europe/Brussels')::date;
  wk_start timestamptz := date_trunc('week', now() at time zone 'Europe/Brussels') at time zone 'Europe/Brussels';
  mo_start timestamptz := date_trunc('month', now() at time zone 'Europe/Brussels') at time zone 'Europe/Brussels';
  mo_end timestamptz := (date_trunc('month', now() at time zone 'Europe/Brussels') + interval '1 month') at time zone 'Europe/Brussels';
  v_own boolean; g jsonb; last_run timestamptz; v_refreshed boolean := false;
  v_reels jsonb; rhythm jsonb; outreach jsonb; dm jsonb; gen jsonb; drops jsonb := '[]'::jsonb; worst jsonb; sales jsonb; ab jsonb; imp jsonb; via jsonb; bysrc jsonb;
  c record; prev numeric; prev_name text; r numeric; worst_rate numeric; t_names text[] := array['Outreach', 'Replies', 'Link clicks', 'Account linked', 'Tour done', 'Pro / Book'];
  vals numeric[]; i int; min_n int; days_wk numeric; days_mo numeric; mo_days numeric;
  wf jsonb; wf_rate numeric; st_n int := 0; tj jsonb; ab2 jsonb; mkey text; va jsonb; vb jsonb; zv numeric; na numeric; nb numeric; xa numeric; xb numeric;
  pro_w int := 0; pro_m int := 0; book_w int := 0; book_m int := 0; pro_c bigint := 0; book_c bigint := 0; pro_dm int := 0; book_dm int := 0; total_rows int;
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select kind = 'owner' into v_own from public.smm_workspaces where id = p_ws;
  g := public._lc137_goals(p_ws); min_n := greatest(5, coalesce((g ->> 'ab_min_n')::int, 30));
  select refreshed_at into last_run from public.smm_funnel_runs where workspace_id = p_ws;
  if last_run is null or last_run < now() - interval '2 minutes' then perform public._lc137_refresh(p_ws); v_refreshed := true; select refreshed_at into last_run from public.smm_funnel_runs where workspace_id = p_ws; end if;

  -- reels: Instagram /reel/ posts and TikTok videos per Brussels day, or the number logged by hand; a reel posted on both counts once
  with d as (select generate_series(v_today - 13, v_today, interval '1 day')::date as day),
  ig as (select (posted_at at time zone tz)::date as day, count(*) n from public.smm_posts where workspace_id = p_ws and platform = 'instagram' and (permalink like '%/reel/%' or coalesce(permalink, '') = '') and posted_at >= now() - interval '15 days' group by 1),
  tt as (select (posted_at at time zone tz)::date as day, count(*) n from public.smm_posts where workspace_id = p_ws and platform = 'tiktok' and posted_at >= now() - interval '15 days' group by 1),
  mn as (select day, reels n from public.smm_rhythm where workspace_id = p_ws and day >= v_today - 13)
  select jsonb_agg(jsonb_build_object('day', d.day, 'ig', coalesce(ig.n, 0), 'tt', coalesce(tt.n, 0), 'manual', mn.n, 'n', greatest(coalesce(ig.n, 0), coalesce(tt.n, 0), coalesce(mn.n, 0))) order by d.day)
    into v_reels from d left join ig on ig.day = d.day left join tt on tt.day = d.day left join mn on mn.day = d.day;
  select jsonb_build_object(
    'today', coalesce((select (x ->> 'n')::int from jsonb_array_elements(v_reels) x where (x ->> 'day')::date = v_today), 0),
    'week', coalesce((select sum((x ->> 'n')::int) from jsonb_array_elements(v_reels) x where (x ->> 'day')::date >= (wk_start at time zone tz)::date), 0),
    'week_days', (v_today - (wk_start at time zone tz)::date) + 1,
    'streak', 0,
    'days', v_reels) into rhythm;
  -- the streak: days in a row with a reel, today included once it has one
  st_n := 0;
  for i in reverse jsonb_array_length(v_reels) - 1 .. 0 loop
    if (v_reels -> i ->> 'n')::int > 0 then st_n := st_n + 1;
    elsif (v_reels -> i ->> 'day')::date = v_today then null;
    else exit; end if;
  end loop;
  rhythm := rhythm || jsonb_build_object('streak', st_n);

  -- outreach: first messages sent (any way) and the filtered queue
  select jsonb_build_object(
    'today', count(*) filter (where outreach_sent_at >= v_today::timestamp at time zone tz),
    'week', count(*) filter (where outreach_sent_at >= wk_start),
    'period', count(*) filter (where outreach_sent_at >= v_from),
    'leads_period', count(*) filter (where entered_at >= v_from),
    'queue_open', (select count(*) from public.smm_leads where workspace_id = p_ws and queue_state = 'open'),
    'queue_today', (select count(*) from public.smm_leads where workspace_id = p_ws and queue_state = 'sent' and queue_done_at >= v_today::timestamp at time zone tz))
    into outreach from public.smm_funnel where workspace_id = p_ws;

  -- the DM funnel (cohort: entered in the period, not an app-link session)
  select count(*) filter (where outreach_sent_at is not null) o, count(*) filter (where dm_replied_at is not null) rp, count(*) filter (where link_clicked_at is not null) cl,
         count(*) filter (where account_linked_at is not null) li, count(*) filter (where tour_completed_at is not null) tr,
         count(*) filter (where converted_pro_at is not null) pr, count(*) filter (where converted_book_at is not null) bk,
         count(*) filter (where converted_pro_at is not null or converted_book_at is not null) pd, count(*) n
    into c from public.smm_funnel where workspace_id = p_ws and entered_at >= v_from and interaction_type <> 'app_link';
  dm := jsonb_build_object('n', c.n, 'outreach', c.o, 'replied', c.rp, 'clicked', c.cl, 'linked', c.li, 'tour', c.tr, 'pro', c.pr, 'book', c.bk, 'paid', c.pd);
  vals := array[c.o, c.rp, c.cl, c.li, c.tr, c.pd];
  for i in 2..6 loop
    prev := vals[i - 1]; r := public._lc137_rate(vals[i], prev);
    drops := drops || jsonb_build_object('from', t_names[i - 1], 'to', t_names[i], 'prev', prev, 'next', vals[i], 'rate', r, 'lost', greatest(0, prev - vals[i]), 'few', prev < 10);
    -- the biggest drop: the lowest rate among steps with 10+ people; only when none has 10, the lowest of the small ones
    if prev >= 10 and (worst_rate is null or r < worst_rate) then worst_rate := r; worst := drops -> (jsonb_array_length(drops) - 1); end if;
    if prev > 0 and (wf_rate is null or r < wf_rate) then wf_rate := r; wf := drops -> (jsonb_array_length(drops) - 1); end if;
  end loop;
  worst := coalesce(worst, wf);
  dm := dm || jsonb_build_object('steps', drops, 'worst', worst);

  -- the general app link (TikTok, link in bio): no DM before the click
  select jsonb_build_object('clicked', count(*) filter (where link_clicked_at is not null), 'linked', count(*) filter (where account_linked_at is not null),
         'tour', count(*) filter (where tour_completed_at is not null), 'pro', count(*) filter (where converted_pro_at is not null), 'book', count(*) filter (where converted_book_at is not null))
    into gen from public.smm_funnel where workspace_id = p_ws and entered_at >= v_from and interaction_type = 'app_link';

  -- per source and per interaction
  select coalesce(jsonb_agg(x order by x.n desc), '[]'::jsonb) into bysrc from (
    select source, interaction_type, count(*) n, count(*) filter (where outreach_sent_at is not null) outreach, count(*) filter (where dm_replied_at is not null) replied,
      count(*) filter (where link_clicked_at is not null) clicked, count(*) filter (where account_linked_at is not null) linked, count(*) filter (where tour_completed_at is not null) tour,
      count(*) filter (where converted_pro_at is not null) pro, count(*) filter (where converted_book_at is not null) book
    from public.smm_funnel where workspace_id = p_ws and entered_at >= v_from group by 1, 2) x;

  -- how each step was measured (in the period): the share that still leans on imports and hand marks
  select jsonb_object_agg(s.step, s.v) into via from (
    select st.step, jsonb_build_object('app', count(*) filter (where st.via = 'app'), 'api', count(*) filter (where st.via = 'api'), 'import', count(*) filter (where st.via = 'import'),
      'manual', count(*) filter (where st.via = 'manual'), 'stripe', count(*) filter (where st.via = 'stripe')) v
    from public.smm_funnel f, lateral (values ('outreach_sent', f.outreach_sent_via), ('dm_replied', f.dm_replied_via), ('link_clicked', f.link_clicked_via),
      ('account_linked', f.account_linked_via), ('tour_completed', f.tour_completed_via), ('converted_pro', f.converted_pro_via), ('converted_book', f.converted_book_via)) st(step, via)
    where f.workspace_id = p_ws and f.entered_at >= v_from and st.via is not null group by st.step) s;

  -- sales: every Pro / book in the owner workspace (not only the funnel's), the funnel's own share, pacing
  days_wk := greatest(0, least(7, extract(epoch from (now() - wk_start)) / 86400));
  mo_days := extract(epoch from (mo_end - mo_start)) / 86400; days_mo := greatest(0, least(mo_days, extract(epoch from (now() - mo_start)) / 86400));
  if v_own then
    select count(*) filter (where kind = 'pro' and at >= wk_start), count(*) filter (where kind = 'pro' and at >= mo_start), count(*) filter (where kind = 'book' and at >= wk_start),
      count(*) filter (where kind = 'book' and at >= mo_start), coalesce(sum(cents) filter (where kind = 'pro' and at >= mo_start), 0), coalesce(sum(cents) filter (where kind = 'book' and at >= mo_start), 0)
      into pro_w, pro_m, book_w, book_m, pro_c, book_c from public._lc137_sales() where at <= now();
  else
    select count(*) filter (where converted_pro_at >= wk_start), count(*) filter (where converted_pro_at >= mo_start), count(*) filter (where converted_book_at >= wk_start),
      count(*) filter (where converted_book_at >= mo_start), coalesce(sum(pro_cents) filter (where converted_pro_at >= mo_start), 0), coalesce(sum(book_cents) filter (where converted_book_at >= mo_start), 0)
      into pro_w, pro_m, book_w, book_m, pro_c, book_c from public.smm_funnel where workspace_id = p_ws;
  end if;
  select count(*) filter (where converted_pro_at >= mo_start), count(*) filter (where converted_book_at >= mo_start) into pro_dm, book_dm from public.smm_funnel where workspace_id = p_ws;
  sales := jsonb_build_object('pro_week', pro_w, 'pro_month', pro_m, 'book_week', book_w, 'book_month', book_m, 'pro_cents_month', pro_c, 'book_cents_month', book_c,
    'pro_month_funnel', pro_dm, 'book_month_funnel', book_dm, 'week_days_gone', round(days_wk, 2), 'month_days_gone', round(days_mo, 2), 'month_days', round(mo_days, 2),
    'pace_week', round((g ->> 'pro_week')::numeric * days_wk / 7, 1), 'pace_month', round((g ->> 'pro_month')::numeric * days_mo / mo_days, 1),
    'need_per_day_month', case when mo_days - days_mo > 0.5 then round(greatest(0, (g ->> 'pro_month')::numeric - pro_m) / (mo_days - days_mo), 2) end,
    'source', case when v_own then 'stripe' else 'funnel' end);

  -- A/B per test and variant (all time: tests run longer than a period)
  select coalesce(jsonb_agg(t order by t.test), '[]'::jsonb) into ab from (
    select x.test, jsonb_agg(jsonb_build_object('variant', x.variant, 'n', x.n, 'outreach', x.o, 'replied', x.rp, 'clicked', x.cl, 'linked', x.li, 'tour', x.tr, 'pro', x.pr, 'book', x.bk,
        'reply_rate', public._lc137_rate(x.rp, greatest(x.o, x.rp)), 'click_rate', public._lc137_rate(x.cl, x.n), 'linked_rate', public._lc137_rate(x.li, x.n), 'tour_rate', public._lc137_rate(x.tr, x.n),
        'paid_rate', public._lc137_rate(x.pr + x.bk, x.n), 'manual', x.manual) order by x.variant) variants,
      bool_and(x.n >= min_n) and count(*) >= 2 enough, min(x.n) smallest, sum(x.n) total, min_n need
    from (select ab_test test, ab_variant variant, count(*) n, count(*) filter (where outreach_sent_at is not null) o, count(*) filter (where dm_replied_at is not null) rp,
            count(*) filter (where link_clicked_at is not null) cl, count(*) filter (where account_linked_at is not null) li, count(*) filter (where tour_completed_at is not null) tr,
            count(*) filter (where converted_pro_at is not null) pr, count(*) filter (where converted_book_at is not null) bk, bool_or(ab_manual) manual
          from public.smm_funnel where workspace_id = p_ws and ab_test is not null and ab_variant is not null group by 1, 2) x
    group by x.test) t;
  -- z for A vs B on the reply rate (opener / step tests) or the click rate (link tests)
  ab2 := '[]'::jsonb;
  for tj in select * from jsonb_array_elements(ab) loop
    mkey := case when (tj ->> 'test') like 'Link:%' then 'clicked' else 'replied' end;
    va := null; vb := null;
    select v into va from jsonb_array_elements(tj -> 'variants') v where v ->> 'variant' = 'A';
    select v into vb from jsonb_array_elements(tj -> 'variants') v where v ->> 'variant' = 'B';
    zv := null;
    if va is not null and vb is not null then
      na := (va ->> 'n')::numeric; nb := (vb ->> 'n')::numeric; xa := (va ->> mkey)::numeric; xb := (vb ->> mkey)::numeric;
      if na > 0 and nb > 0 and xa + xb > 0 and xa + xb < na + nb then
        zv := round(((xb / nb - xa / na) / sqrt(((xa + xb) / (na + nb)) * (1 - (xa + xb) / (na + nb)) * (1 / na + 1 / nb)))::numeric, 2);
      end if;
    end if;
    ab2 := ab2 || jsonb_build_array(tj || jsonb_build_object('z', zv, 'metric', case when mkey = 'clicked' then 'click_rate' else 'reply_rate' end));
  end loop;
  ab := ab2;

  -- the import & sync log
  select jsonb_build_object(
    'runs', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'source', s.source, 'platform', s.platform, 'kind', s.kind, 'label', s.label,
        'status', case when s.status = 'running' and s.started_at < now() - interval '30 minutes' then 'stopped' else s.status end,
        'rows', greatest(s.rows_read, s.threads), 'messages', s.messages, 'added', s.added, 'duplicates', s.duplicates, 'private', s.private_filtered, 'unreachable', s.unreachable,
        'new_leads', s.new_leads, 'updated', s.updated_leads, 'error', s.last_error, 'started_at', s.started_at, 'finished_at', s.finished_at, 'detail', s.detail) order by s.started_at desc)
      from (select * from public.smm_sync where workspace_id = p_ws order by started_at desc limit 25) s), '[]'::jsonb),
    'period', (select jsonb_build_object('runs', count(*), 'rows', coalesce(sum(greatest(rows_read, threads)), 0), 'duplicates', coalesce(sum(duplicates), 0),
        'private', coalesce(sum(private_filtered), 0), 'unreachable', coalesce(sum(unreachable), 0), 'new_leads', coalesce(sum(new_leads), 0), 'updated', coalesce(sum(updated_leads), 0),
        'errors', count(*) filter (where status = 'error' or (status = 'running' and started_at < now() - interval '30 minutes')),
        'last_sync_all', max(started_at) filter (where source = 'sync_all'), 'last_import', max(started_at) filter (where kind = 'import'))
      from public.smm_sync where workspace_id = p_ws and started_at >= v_from))
    into imp;

  select count(*) into total_rows from public.smm_funnel where workspace_id = p_ws;
  return jsonb_build_object('ok', true, 'owner', v_own, 'days', days, 'from', v_from, 'now', now(), 'week_start', wk_start, 'month_start', mo_start, 'goals', g,
    'refreshed_at', last_run, 'refreshed', v_refreshed, 'records', total_rows,
    'rhythm', rhythm, 'outreach', outreach, 'funnel', dm, 'general', gen, 'by_source', bysrc, 'via', coalesce(via, '{}'::jsonb), 'sales', sales, 'ab', ab, 'imports', imp);
end $$;

-- ---------------- grants ----------------
do $g$ declare f text; begin
  foreach f in array array['public._lc137_tg_card()', 'public._lc137_src(text, text, text)', 'public._lc137_itype(text, text, text)', 'public._lc137_variant(text)',
      'public._lc137_sales()', 'public._lc137_refresh(uuid)', 'public.lc137_refresh_all()', 'public._lc137_goals(uuid)', 'public._lc137_rate(numeric, numeric)',
      'public._lc137_queue_import_core(uuid, jsonb)'] loop
    if to_regprocedure(f) is not null then execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end if;
  end loop;
  foreach f in array array['public.smm_funnel_mark(uuid, uuid, text, boolean, timestamptz, integer)', 'public.smm_funnel_get(uuid, uuid)', 'public.smm_funnel_variant(uuid, uuid[], text, text)',
      'public.smm_queue_import(uuid, jsonb, jsonb)', 'public.smm_import_log_add(uuid, jsonb)', 'public.smm_rhythm_set(uuid, date, integer)', 'public.smm_growth_goals_save(uuid, jsonb)',
      'public.smm_growth(uuid, integer)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
  execute 'revoke all on function public.lc137_variant(text, text, text) from public';
  execute 'grant execute on function public.lc137_variant(text, text, text) to anon, authenticated';
end $g$;

-- the first fill, and a refresh every 15 minutes
select public.lc137_refresh_all();
do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc137-funnel';
    perform cron.schedule('lc137-funnel', '*/15 * * * *', 'select public.lc137_refresh_all()');
  end if;
end $c$;
