-- 9.103.0 LC139: sealing the leaks of the improvement doc of 10 Dec 2026.
--  1. Funnel steps: day 7 and day 30 return, Kids / Calm mode (visit, start, 3 active days); the reason behind every drop-off
--     (lc139_reason: a failed first review, a first-run sheet closed without a name, a tour ended early), per device, rate-limited.
--  2. The owner's own records stay out of the DM numbers (smm_funnel): a lead linked to an admin e-mail, an invite opened on an
--     excluded device or claimed by an admin is never written (trigger) and the old ones are removed once.
--  3. Stuck DM syncs: a run on 'running' without news for an hour is set to 'stopped' with its cursor kept; the social function
--     continues the newest unfinished run from that cursor (functions/social/smm.js).
--  4. A/B tests run to a planned end (ends_at = start + 60 days, need_n = the minimum per version); past that date with too few
--     leads the test stops without a winner and the champion stays.
--  5. A checkout started from the DM offer (tap on Upgrade to Pro / the book) without a payment after 60 minutes gets ONE nudge.
--  6. A book buyer with an account who is not Pro gets the free Pro trial offered once, 3 days after the purchase (coach chat).
--  7. A one-week progress message (lc126_dm 'progress7'): blunders + mistakes per game then and now, from the app's numbers,
--     the sentence chosen by the server.
--  8. Clubs and coaches: a request form (lc139_club_request) for /clubs.
--  9. The weekly digest (Monday 06:37 UTC) and the sales ledger, both for the Growth dashboard (lc139_growth_extra).
-- Everything is idempotent (run twice = same result). Internal helpers are not callable by anon / authenticated.

-- ---------- 1. funnel steps and reasons ----------
alter table public.lc94_funnel drop constraint if exists lc94_funnel_step;
alter table public.lc94_funnel add constraint lc94_funnel_step check (step in ('landing','iab_open','first_open','name_entered','first_review_done','signed_in',
  'install','day2_return','paywall_seen','checkout_started','paid','day7_return','day30_return','kids_visit','kids_start','kids_active3','calm_start','calm_active3'));

create table if not exists public.lc139_reasons (
  id bigserial primary key,
  aid text not null,
  kind text not null,
  code text not null,
  detail text,
  src text,
  t timestamptz not null default now(),
  constraint lc139_reasons_kind check (kind in ('review', 'onboard', 'tour', 'offer', 'checkout')),
  constraint lc139_reasons_code check (code ~ '^[a-z0-9_]{2,40}$'),
  constraint lc139_reasons_aid check (aid ~ '^[A-Za-z0-9_-]{8,64}$'));
create index if not exists lc139_reasons_t on public.lc139_reasons (t);
create index if not exists lc139_reasons_aid on public.lc139_reasons (aid, t);
alter table public.lc139_reasons enable row level security;
revoke all on table public.lc139_reasons from public, anon, authenticated;

create or replace function public.lc139_reason(p_aid text, p_kind text, p_code text, p_detail text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_code text := lower(coalesce(p_code, '')); n int;
begin
  if p_aid is null or p_aid !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'aid'); end if;
  if coalesce(p_kind, '') not in ('review', 'onboard', 'tour', 'offer', 'checkout') or v_code !~ '^[a-z0-9_]{2,40}$' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  if exists (select 1 from public.lc94_excluded where aid = p_aid) then return jsonb_build_object('ok', true, 'kept', false, 'why', 'owner'); end if;
  select count(*) into n from public.lc139_reasons where aid = p_aid and t > now() - interval '1 hour';
  if n >= 20 then return jsonb_build_object('ok', true, 'kept', false, 'why', 'rate'); end if;
  if exists (select 1 from public.lc139_reasons where aid = p_aid and kind = p_kind and code = v_code and t > now() - interval '10 minutes') then
    return jsonb_build_object('ok', true, 'kept', false, 'why', 'same'); end if;
  insert into public.lc139_reasons (aid, kind, code, detail, src)
  values (p_aid, p_kind, v_code, nullif(left(regexp_replace(coalesce(p_detail, ''), '[\u0000-\u001f<>]', ' ', 'g'), 200), ''),
          (select src from public.lc94_funnel where aid = p_aid and src is not null order by t limit 1));
  return jsonb_build_object('ok', true, 'kept', true);
end $$;
revoke all on function public.lc139_reason(text, text, text, text) from public;
grant execute on function public.lc139_reason(text, text, text, text) to anon, authenticated;

-- ---------- 2. the owner's own records out of the DM numbers ----------
create or replace function public._lc139_admin_email(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_email, '') <> '' and (lower(p_email) = lower(public._lc72_owner_email())
    or exists (select 1 from public.admin_users a join auth.users u on u.id = a.user_id where lower(u.email) = lower(p_email))) $$;

create or replace function public._lc139_owner_row(p_lead uuid, p_token text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_email text; i record;
begin
  if p_lead is not null then
    select app_email into v_email from public.smm_leads where id = p_lead;
    if public._lc139_admin_email(v_email) then return true; end if;
  end if;
  if p_token is not null then
    select opened_device, claimed_email into i from public.lc126_invites where token = p_token;
    if found and (public._lc139_admin_email(i.claimed_email) or exists (select 1 from public.lc94_excluded where aid = i.opened_device)) then return true; end if;
  end if;
  return false;
end $$;

create or replace function public._lc139_tg_funnel() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public._lc139_owner_row(new.lead_id, new.token) then return null; end if;   -- the owner testing himself: never a funnel record
  return new;
end $$;
drop trigger if exists smm_funnel_aa_owner on public.smm_funnel;
create trigger smm_funnel_aa_owner before insert on public.smm_funnel for each row execute function public._lc139_tg_funnel();
delete from public.smm_funnel f where public._lc139_owner_row(f.lead_id, f.token);

-- ---------- 3. stuck DM syncs ----------
do $k$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'public.smm_sync'::regclass and pg_get_constraintdef(oid) like '%status%running%';
  if c is not null then execute 'alter table public.smm_sync drop constraint ' || quote_ident(c); end if;
end $k$;
alter table public.smm_sync add constraint smm_sync_status_check check (status in ('running', 'done', 'error', 'stopped'));
create or replace function public.lc139_sync_sweep() returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; m int := 0;
begin
  update public.smm_sync set status = 'stopped', last_error = 'Ran out of time. The next sync continues from where this one stopped.'
   where status = 'running' and kind = 'api' and cursor is not null and started_at < now() - interval '1 hour';
  get diagnostics n = row_count;
  update public.smm_sync set status = 'error', finished_at = now(), last_error = coalesce(last_error, 'Stopped without any progress.')
   where status = 'running' and (kind <> 'api' or cursor is null) and started_at < now() - interval '1 hour';
  get diagnostics m = row_count;
  return n + m;
end $$;

-- ---------- 4. A/B tests with a planned end ----------
alter table public.smm_abtests add column if not exists ends_at timestamptz;
alter table public.smm_abtests add column if not exists need_n int;
create or replace function public._lc139_tg_ab() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'running' and new.ends_at is null then
    new.ends_at := now() + interval '60 days';
    new.need_n := coalesce(new.min_n, (select (settings ->> 'ab_min_n')::int from public.smm_workspaces where id = new.workspace_id), 30);
  end if;
  return new;
end $$;
drop trigger if exists smm_abtests_aa_end on public.smm_abtests;
create trigger smm_abtests_aa_end before insert or update on public.smm_abtests for each row execute function public._lc139_tg_ab();
update public.smm_abtests set ends_at = coalesce(approved_at, created_at) + interval '60 days', need_n = coalesce(min_n, 30) where status in ('running', 'paused') and ends_at is null;

create or replace function public.lc139_ab_tick() returns int language plpgsql security definer set search_path = public as $$
declare t record; nums jsonb; n int := 0; a int; b int;
begin
  for t in select * from public.smm_abtests where status in ('running', 'paused') and ends_at is not null and ends_at < now() loop
    nums := coalesce(public._smm_ab_numbers(t.id), '{}'::jsonb);
    a := coalesce((nums #>> '{A,sent}')::int, 0); b := coalesce((nums #>> '{B,sent}')::int, 0);
    if least(a, b) < coalesce(t.need_n, t.min_n, 30) then
      update public.smm_abtests set status = 'done', winner = null, ended_at = now() where id = t.id;
      insert into public.smm_log (workspace_id, kind, detail, meta) values (t.workspace_id, 'ab', 'A/B test reached its planned end with too few leads (' || a || ' + ' || b || '): no winner, the champion stays.', jsonb_build_object('test', t.id));
      n := n + 1;
    end if;
  end loop;
  return n;
exception when others then return n;   -- never let the tick break on a log kind or a column it does not know
end $$;

-- ---------- 5. one nudge after a checkout from the DM offer without a payment ----------
alter table public.lc126_invites add column if not exists nudge_at timestamptz;
alter table public.lc126_invites add column if not exists nudge_kind text;
alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell', 'import', 'schedule', 'offer', 'choice', 'nudge'));

create or replace function public._lc139_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nudge_on', true, 'nudge_minutes', 60,
    'nudge_pro_body', 'Hi {name}, I saw you opened the Pro checkout. If something stopped you (a question, the card, the price), just tell me here. Here is the link again, and if you already joined: thank you, you can ignore this.',
    'nudge_book_body', 'Hi {name}, the book checkout is still open. Here is the link again. Already bought it? Then thank you, the book is in your library.',
    'book_trial_on', true, 'book_trial_days', 3)
  || coalesce((select settings -> 'lc139' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

create or replace function public.lc139_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare o jsonb := '{}'::jsonb; k text;
begin
  perform public._lc_require_admin();
  if p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad'); end if;
  if p ? 'nudge_on' then o := o || jsonb_build_object('nudge_on', coalesce((p ->> 'nudge_on')::boolean, true)); end if;
  if p ? 'book_trial_on' then o := o || jsonb_build_object('book_trial_on', coalesce((p ->> 'book_trial_on')::boolean, true)); end if;
  if p ? 'nudge_minutes' then o := o || jsonb_build_object('nudge_minutes', greatest(15, least(1440, coalesce((p ->> 'nudge_minutes')::int, 60)))); end if;
  if p ? 'book_trial_days' then o := o || jsonb_build_object('book_trial_days', greatest(1, least(21, coalesce((p ->> 'book_trial_days')::int, 3)))); end if;
  foreach k in array array['nudge_pro_body', 'nudge_book_body'] loop
    if p ? k then
      if btrim(coalesce(p ->> k, '')) = '' then return jsonb_build_object('ok', false, 'error', 'empty', 'field', k); end if;
      if (p ->> k) ~* '(lifetime|for life|forever)' then return jsonb_build_object('ok', false, 'error', 'lifetime', 'field', k); end if;
      o := o || jsonb_build_object(k, left(regexp_replace(p ->> k, '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 800));
    end if;
  end loop;
  insert into public.lc129_cfg (id, settings) values (1, jsonb_build_object('lc139', o))
  on conflict (id) do update set settings = jsonb_set(coalesce(lc129_cfg.settings, '{}'::jsonb), '{lc139}', coalesce(lc129_cfg.settings -> 'lc139', '{}'::jsonb) || o), updated_at = now();
  return jsonb_build_object('ok', true, 'cfg', public._lc139_cfg());
end $$;

create or replace function public.lc139_checkout_tick() returns int language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc139_cfg(); i record; n int := 0; mins int; nm text; body text; href text; c138 jsonb;
begin
  if not coalesce((c ->> 'nudge_on')::boolean, true) then return 0; end if;
  mins := coalesce((c ->> 'nudge_minutes')::int, 60);
  begin c138 := public._lc138_cfg(); exception when others then c138 := '{}'::jsonb; end;
  for i in select * from public.lc126_invites
    where nudge_at is null and (
      (pro_click_at is not null and pro_click_at < now() - make_interval(mins => mins) and pro_click_at > now() - interval '2 days')
      or (choice = 'book' and choice_at is not null and choice_at < now() - make_interval(mins => mins) and choice_at > now() - interval '2 days'))
    order by coalesce(pro_click_at, choice_at) limit 50 loop
    -- paid already (by the e-mail they signed in with)? then nothing, and never again
    if i.claimed_email is not null and (public._lc100_paying(i.claimed_email)
        or exists (select 1 from public._lc137_sales() s where lower(s.email) = lower(i.claimed_email) and s.at > coalesce(i.pro_click_at, i.choice_at) - interval '5 minutes'
                   and s.kind = case when i.pro_click_at is not null then 'pro' else 'book' end)) then
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'paid' where token = i.token;
      continue;
    end if;
    nm := coalesce(nullif(i.name, ''), 'there');
    if i.pro_click_at is not null then
      body := replace(c ->> 'nudge_pro_body', '{name}', nm); href := coalesce(nullif(c138 ->> 'pro_href', ''), '/buy/pro?src=dm_nudge');
      perform public._lc129_deliver(i.token, 'nudge', body, jsonb_build_object('label', 'Join Pro', 'href', href), 'sent');
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'pro' where token = i.token;
    else
      body := replace(c ->> 'nudge_book_body', '{name}', nm); href := coalesce(nullif(c138 ->> 'book_href', ''), '/buy/ebook?src=dm_nudge');
      perform public._lc129_deliver(i.token, 'nudge', body, jsonb_build_object('label', 'Get the book', 'href', href), 'sent');
      update public.lc126_invites set nudge_at = now(), nudge_kind = 'book' where token = i.token;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- 6. book buyer -> the free Pro trial, once ----------
alter table public.lc72_auto drop constraint if exists lc72_auto_event_check;
alter table public.lc72_auto add constraint lc72_auto_event_check check (event in ('welcome', 'trial', 'pro', 'vip', 'buyer', 'inv_hello', 'inv_fixed', 'schedule',
  'day2', 'day3', 'day7', 'elo50', 'challenge', 'progress7', 'book_trial'));
insert into public.lc72_auto (event, body, cta_label, cta_href) values
  ('progress7', 'One week in, {name}. Blunders and mistakes per game: {start} in your first games, {now} in your latest ones. {progress}', 'See my progress', '#progress'),
  ('book_trial', 'Hi {name}, how is the book going? You have read how MSPC and the Working Points work. Pro lets the app do it with your own games: every review, every course level and a schedule built on your leaks. Try it 7 days for EUR 0, cancel in one tap.', 'Try Pro free', '#upgrades')
on conflict (event) do nothing;

create table if not exists public.lc139_book_trial (email text primary key, user_id uuid, sent_at timestamptz not null default now(), sent boolean not null default false);
alter table public.lc139_book_trial enable row level security;
revoke all on table public.lc139_book_trial from public, anon, authenticated;

create or replace function public.lc139_book_tick() returns int language plpgsql security definer set search_path = public as $$
declare c jsonb := public._lc139_cfg(); r record; uid uuid; ok boolean; n int := 0; d int;
begin
  if not coalesce((c ->> 'book_trial_on')::boolean, true) then return 0; end if;
  d := coalesce((c ->> 'book_trial_days')::int, 3);
  for r in select lower(s.email) as email, min(s.at) as at from public._lc137_sales() s where s.kind = 'book' and coalesce(s.email, '') <> ''
             group by lower(s.email) having min(s.at) < now() - make_interval(days => d) and min(s.at) > now() - interval '45 days' loop
    if exists (select 1 from public.lc139_book_trial where email = r.email) then continue; end if;
    if public._lc72_tier(r.email) >= 2 or public._lc139_admin_email(r.email) then
      insert into public.lc139_book_trial (email, sent) values (r.email, false) on conflict do nothing; continue; end if;
    select id into uid from auth.users where lower(email) = r.email limit 1;
    if uid is null then continue; end if;   -- no account yet: try again on a later day
    ok := public._lc126_post(uid, 'book_trial', split_part(r.email, '@', 1), '{}'::jsonb, null, '#upgrades');
    insert into public.lc139_book_trial (email, user_id, sent) values (r.email, uid, ok) on conflict do nothing;
    if ok then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- ---------- 7. the one-week progress message ----------
create or replace function public.lc126_dm(p_event text, p_ctx jsonb, p_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_email text := public._lc72_email(); age numeric; tier int; ev text := coalesce(p_event, ''); key text; up text := '';
  href text := null; ctx jsonb := coalesce(p_ctx, '{}'::jsonb); today_n int; ok boolean; a numeric; b numeric; g int;
begin
  if uid is null or v_email = '' then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  if public._lc72_admin() or v_email = public._lc72_owner_email() then return jsonb_build_object('ok', true, 'sent', false, 'why', 'owner'); end if;
  if ev not in ('inv_fixed', 'schedule', 'day2', 'day3', 'day7', 'elo50', 'challenge', 'progress7') then return jsonb_build_object('ok', false, 'error', 'bad_event'); end if;
  select extract(epoch from now() - created_at) / 86400 into age from auth.users where id = uid;
  tier := public._lc72_tier(v_email);
  key := ev;
  if ev in ('day2', 'day3', 'day7') then
    select count(*) into today_n from public.lc72_auto_log where user_id = uid and event in ('day2', 'day3', 'day7') and sent_at > now() - interval '20 hours';
    if today_n > 0 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'today'); end if;
    if ev = 'day2' and not (age >= 1 and age < 6) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day3' and not (age >= 2 and age < 9) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day7' and not (age >= 6 and age < 15) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if ev = 'day7' and tier >= 2 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'member'); end if;
    if ev = 'day2' and coalesce(ctx ->> 'move', '') = '' then return jsonb_build_object('ok', true, 'sent', false, 'why', 'no_mistake'); end if;
  end if;
  if ev = 'progress7' then
    -- 9.103.0: the app sends two numbers (blunders + mistakes per game, first games / latest games); the sentence is the server's
    if not (age >= 6 and age < 31) then return jsonb_build_object('ok', true, 'sent', false, 'why', 'not_day'); end if;
    if coalesce(ctx ->> 'start', '') !~ '^[0-9]{1,2}(\.[0-9])?$' or coalesce(ctx ->> 'now', '') !~ '^[0-9]{1,2}(\.[0-9])?$' then return jsonb_build_object('ok', false, 'error', 'bad_numbers'); end if;
    a := (ctx ->> 'start')::numeric; b := (ctx ->> 'now')::numeric;
    g := case when coalesce(ctx ->> 'gain', '') ~ '^-?[0-9]{1,4}$' then (ctx ->> 'gain')::int else 0 end;
    ctx := jsonb_build_object('start', ctx ->> 'start', 'now', ctx ->> 'now', 'progress',
      (case when b < a then 'That is the MSPC check working. Keep the same Working Point this week.'
            else 'Not lower yet, and that is normal in the first week. This week, one thing only: your Alarm Signal before every move.' end)
      || case when g >= 10 then ' Your rating: +' || g || '.' else '' end);
    href := '#progress';
  end if;
  if ev = 'elo50' then
    if (case when coalesce(ctx ->> 'gain', '') ~ '^-?[0-9]{1,5}$' then (ctx ->> 'gain')::int else 0 end) < 50 then return jsonb_build_object('ok', true, 'sent', false, 'why', 'gain'); end if;
  end if;
  if ev = 'challenge' then
    if coalesce(ctx ->> 'id', '') !~ '^[a-z0-9_-]{2,30}$' then return jsonb_build_object('ok', false, 'error', 'bad_challenge'); end if;
  end if;
  if ev in ('elo50', 'challenge') then
    if tier >= 2 then up := 'Keep this rhythm: your schedule and the next Working Point are ready.'; href := '#progress';
    else up := 'Pro keeps it going: every course level, the full MSPC trainer and Kyenzo''s games. 7 days free.'; href := '#upgrades'; end if;
    ctx := ctx || jsonb_build_object('upsell', up);
  end if;
  if ev = 'challenge' then
    insert into public.lc72_auto_log(user_id, event) values (uid, 'ch:' || (ctx ->> 'id')) on conflict do nothing;
    if not found then return jsonb_build_object('ok', true, 'sent', false, 'why', 'done'); end if;
    delete from public.lc72_auto_log where user_id = uid and event = 'challenge';
  end if;
  ok := public._lc126_post(uid, ev, p_name, ctx, ctx -> 'card', href);
  return jsonb_build_object('ok', true, 'sent', ok, 'why', case when ok then null else 'done_or_off' end);
end $$;
revoke all on function public.lc126_dm(text, jsonb, text) from public, anon;
grant execute on function public.lc126_dm(text, jsonb, text) to authenticated;

-- ---------- 8. clubs and coaches ----------
create table if not exists public.lc139_clubs (
  id bigserial primary key, name text not null, club text not null default '', email text not null, seats int, msg text not null default '',
  device text, created_at timestamptz not null default now(), handled_at timestamptz);
alter table public.lc139_clubs enable row level security;
revoke all on table public.lc139_clubs from public, anon, authenticated;

create or replace function public.lc139_club_request(p_name text, p_club text, p_email text, p_seats int, p_msg text, p_device text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare nm text := btrim(left(regexp_replace(coalesce(p_name, ''), '[\u0000-\u001f<>]', ' ', 'g'), 80)); em text := lower(btrim(coalesce(p_email, '')));
begin
  if nm = '' then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  if em !~ '^[^@\s]{1,64}@[^@\s]{1,190}\.[a-z]{2,24}$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  if (select count(*) from public.lc139_clubs where created_at > now() - interval '1 day' and (email = em or (p_device is not null and device = p_device))) >= 3 then
    return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  if (select count(*) from public.lc139_clubs where created_at > now() - interval '1 hour') >= 30 then return jsonb_build_object('ok', false, 'error', 'busy'); end if;
  insert into public.lc139_clubs (name, club, email, seats, msg, device)
  values (nm, btrim(left(regexp_replace(coalesce(p_club, ''), '[\u0000-\u001f<>]', ' ', 'g'), 120)), em,
          case when p_seats between 1 and 5000 then p_seats else null end,
          btrim(left(regexp_replace(coalesce(p_msg, ''), '[\u0000-\u0009\u000b-\u001f<>]', ' ', 'g'), 1000)),
          case when coalesce(p_device, '') ~ '^[A-Za-z0-9_-]{8,64}$' then p_device else null end);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.lc139_club_request(text, text, text, int, text, text) from public;
grant execute on function public.lc139_club_request(text, text, text, int, text, text) to anon, authenticated;

create or replace function public.lc139_club_done(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  update public.lc139_clubs set handled_at = case when handled_at is null then now() else null end where id = p_id;
  return jsonb_build_object('ok', found);
end $$;
revoke all on function public.lc139_club_done(bigint) from public, anon;
grant execute on function public.lc139_club_done(bigint) to authenticated;

-- ---------- 9. weekly digest, sales ledger, the extra Growth numbers ----------
create table if not exists public.lc139_weekly (week date primary key, data jsonb not null, made_at timestamptz not null default now());
alter table public.lc139_weekly enable row level security;
revoke all on table public.lc139_weekly from public, anon, authenticated;

create or replace function public._lc139_owner_ws() returns uuid language sql stable security definer set search_path = public as $$
  select id from public.smm_workspaces where kind = 'owner' order by created_at limit 1 $$;

-- one week of the owner workspace, from the base tables (the cron has no signed-in user)
create or replace function public._lc139_week(p_from timestamptz, p_to timestamptz) returns jsonb language plpgsql security definer set search_path = public as $$
declare ws uuid := public._lc139_owner_ws(); o jsonb; f record; steps text[] := array['outreach_sent', 'dm_replied', 'link_clicked', 'account_linked', 'tour_completed', 'converted_pro'];
  cnt int[]; i int; worst text := null; wr numeric := 2; r numeric; v_reels int; v_manual int;
begin
  if ws is not null then begin perform public._lc137_refresh(ws); exception when others then null; end; end if;
  select count(distinct coalesce(nullif(regexp_replace(lower(coalesce(caption, '')), '[^a-z0-9]', '', 'g'), ''), post_id)) into v_reels from public.smm_posts
    where workspace_id = ws and posted_at >= p_from and posted_at < p_to and (platform = 'tiktok' or permalink ~ '/reel/');
  select coalesce(sum(reels), 0) into v_manual from public.smm_rhythm where workspace_id = ws and day >= (p_from at time zone 'Europe/Brussels')::date and day < (p_to at time zone 'Europe/Brussels')::date;
  cnt := array[
    (select count(*) from public.smm_funnel where workspace_id = ws and outreach_sent_at >= p_from and outreach_sent_at < p_to),
    (select count(*) from public.smm_funnel where workspace_id = ws and dm_replied_at >= p_from and dm_replied_at < p_to),
    (select count(*) from public.smm_funnel where workspace_id = ws and link_clicked_at >= p_from and link_clicked_at < p_to),
    (select count(*) from public.smm_funnel where workspace_id = ws and account_linked_at >= p_from and account_linked_at < p_to),
    (select count(*) from public.smm_funnel where workspace_id = ws and tour_completed_at >= p_from and tour_completed_at < p_to),
    (select count(*) from public.smm_funnel where workspace_id = ws and converted_pro_at >= p_from and converted_pro_at < p_to)];
  for i in 1..5 loop
    if cnt[i] >= 5 then r := cnt[i + 1]::numeric / cnt[i]; if r < wr then wr := r; worst := steps[i] || ' -> ' || steps[i + 1]; end if; end if;
  end loop;
  o := jsonb_build_object('from', p_from, 'to', p_to, 'reels', greatest(coalesce(v_reels, 0), coalesce(v_manual, 0)),
    'new_leads', (select count(*) from public.smm_leads where workspace_id = ws and created_at >= p_from and created_at < p_to),
    'funnel', jsonb_build_object('outreach', cnt[1], 'replied', cnt[2], 'link', cnt[3], 'account', cnt[4], 'tour', cnt[5], 'pro', cnt[6]),
    'pro_sales', (select count(*) from public._lc137_sales() s where s.kind = 'pro' and s.at >= p_from and s.at < p_to),
    'pro_cents', (select coalesce(sum(s.cents), 0) from public._lc137_sales() s where s.kind = 'pro' and s.at >= p_from and s.at < p_to),
    'books', (select count(*) from public._lc137_sales() s where s.kind = 'book' and s.at >= p_from and s.at < p_to),
    'app', jsonb_build_object('first_open', (select count(*) from public.lc94_funnel where step = 'first_open' and t >= p_from and t < p_to),
      'name_entered', (select count(*) from public.lc94_funnel where step = 'name_entered' and t >= p_from and t < p_to),
      'first_review_done', (select count(*) from public.lc94_funnel where step = 'first_review_done' and t >= p_from and t < p_to)),
    'reasons', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'code', code, 'n', n) order by n desc) from
      (select kind, code, count(*) n from public.lc139_reasons where t >= p_from and t < p_to group by kind, code order by count(*) desc limit 5) x), '[]'::jsonb),
    'worst', worst, 'worst_rate', case when worst is null then null else round(wr * 100) end);
  return o;
end $$;

create or replace function public.lc139_weekly_make() returns jsonb language plpgsql security definer set search_path = public as $$
declare wk date := (date_trunc('week', now() at time zone 'Europe/Brussels'))::date; d jsonb;
begin
  d := public._lc139_week((wk - 7)::timestamp at time zone 'Europe/Brussels', wk::timestamp at time zone 'Europe/Brussels');
  insert into public.lc139_weekly (week, data) values (wk - 7, d) on conflict (week) do update set data = excluded.data, made_at = now();
  return d;
end $$;

create or replace function public.lc139_sales(p_days int default 90) returns jsonb language plpgsql security definer set search_path = public as $$
declare dd int := greatest(1, least(coalesce(p_days, 90), 730));
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'days', dd, 'rows', coalesce((select jsonb_agg(x order by x.at desc) from (
    select s.at, s.kind, s.cents, s.ref, s.email,
      (select jsonb_build_object('id', l.id, 'name', l.handle, 'platform', l.platform, 'source', l.source)
         from public.smm_leads l where lower(coalesce(l.app_email, '')) = lower(s.email) order by l.created_at limit 1) as lead
    from public._lc137_sales() s where s.at > now() - make_interval(days => dd) and not public._lc139_admin_email(s.email)) x), '[]'::jsonb));
end $$;

create or replace function public.lc139_growth_extra(p_days int default 30) returns jsonb language plpgsql security definer set search_path = public as $$
declare dd int := greatest(1, least(coalesce(p_days, 30), 365)); since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
  ret jsonb; kids jsonb; bookpro jsonb; kp int := 0;
begin
  perform public._lc_require_admin();
  -- return: per source, of the devices that opened the app in the window (each later day only counts devices old enough for it)
  select coalesce(jsonb_agg(x order by x.opened desc), '[]'::jsonb) into ret from (
    select coalesce(f.src, '(none)') as src, count(*) as opened,
      count(*) filter (where f.t < now() - interval '2 days') as d2_base, count(d2.aid) as d2,
      count(*) filter (where f.t < now() - interval '7 days') as d7_base, count(d7.aid) as d7,
      count(*) filter (where f.t < now() - interval '30 days') as d30_base, count(d30.aid) as d30
    from public.lc94_funnel f
    left join public.lc94_funnel d2 on d2.aid = f.aid and d2.step = 'day2_return'
    left join public.lc94_funnel d7 on d7.aid = f.aid and d7.step = 'day7_return'
    left join public.lc94_funnel d30 on d30.aid = f.aid and d30.step = 'day30_return'
    where f.step = 'first_open' and f.t > since group by coalesce(f.src, '(none)')) x;
  begin select count(*) into kp from public.licenses where coalesce((flags ->> 'kids')::boolean, false) and created_at > since; exception when others then kp := 0; end;
  kids := jsonb_build_object('visit', (select count(*) from public.lc94_funnel where step = 'kids_visit' and t > since),
    'start', (select count(*) from public.lc94_funnel where step = 'kids_start' and t > since),
    'active3', (select count(*) from public.lc94_funnel where step = 'kids_active3' and t > since), 'paid', kp,
    'calm_start', (select count(*) from public.lc94_funnel where step = 'calm_start' and t > since),
    'calm_active3', (select count(*) from public.lc94_funnel where step = 'calm_active3' and t > since));
  select jsonb_build_object('buyers', count(*), 'pro', count(*) filter (where exists (select 1 from public._lc137_sales() p where p.kind = 'pro' and lower(p.email) = b.email and p.at > b.at)),
      'trial_offered', count(*) filter (where exists (select 1 from public.lc139_book_trial t where t.email = b.email and t.sent)))
    into bookpro from (select lower(email) as email, min(at) as at from public._lc137_sales() where kind = 'book' and at > now() - interval '365 days' group by lower(email)) b;
  return jsonb_build_object('ok', true, 'days', dd,
    'retention', ret,
    'reasons', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'code', code, 'n', n, 'last', last) order by n desc) from
      (select kind, code, count(*) n, max(t) last from public.lc139_reasons where t > since group by kind, code) r), '[]'::jsonb),
    'kids', kids, 'book', bookpro,
    'nudges', jsonb_build_object('pro', (select count(*) from public.lc126_invites where nudge_kind = 'pro' and nudge_at > since),
      'book', (select count(*) from public.lc126_invites where nudge_kind = 'book' and nudge_at > since)),
    'clubs', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'club', club, 'email', email, 'seats', seats, 'msg', msg, 'at', created_at, 'handled', handled_at is not null) order by created_at desc)
      from (select * from public.lc139_clubs order by created_at desc limit 50) c), '[]'::jsonb),
    'weekly', coalesce((select jsonb_agg(jsonb_build_object('week', week, 'data', data) order by week desc) from (select * from public.lc139_weekly order by week desc limit 4) w), '[]'::jsonb),
    'this_week', public._lc139_week(date_trunc('week', now() at time zone 'Europe/Brussels') at time zone 'Europe/Brussels', now()),
    'cfg', public._lc139_cfg());
end $$;

-- ---------- grants and schedules ----------
do $g$ declare f text; begin
  foreach f in array array['public._lc139_admin_email(text)', 'public._lc139_owner_row(uuid, text)', 'public._lc139_tg_funnel()', 'public.lc139_sync_sweep()',
    'public._lc139_tg_ab()', 'public.lc139_ab_tick()', 'public._lc139_cfg()', 'public.lc139_checkout_tick()', 'public.lc139_book_tick()',
    'public._lc139_owner_ws()', 'public._lc139_week(timestamptz, timestamptz)', 'public.lc139_weekly_make()'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.lc139_cfg_save(jsonb)', 'public.lc139_sales(int)', 'public.lc139_growth_extra(int)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;

do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('lc139-sweep', 'lc139-checkout', 'lc139-daily', 'lc139-weekly');
    perform cron.schedule('lc139-sweep', '*/10 * * * *', 'select public.lc139_sync_sweep()');
    perform cron.schedule('lc139-checkout', '*/10 * * * *', 'select public.lc139_checkout_tick()');
    perform cron.schedule('lc139-daily', '7 10 * * *', 'select public.lc139_book_tick(); select public.lc139_ab_tick()');
    perform cron.schedule('lc139-weekly', '37 6 * * 1', 'select public.lc139_weekly_make()');
  end if;
end $c$;
