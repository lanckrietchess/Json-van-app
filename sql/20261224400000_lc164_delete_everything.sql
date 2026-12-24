-- LC164 (9.126.0): "Delete my account" deletes everything it says it deletes.
--   Before: lc36_delete_login removed the login, the e-mail choice and (through lc36_delete_member) the member row of October. Every table made since
--   (chat, reviewed games, friends, posts, Sprint, linked chess account, content permission, feedback, training days, Kids progress ...) has no
--   foreign key on auth.users, so about 70 tables kept the person. Kids mode holds data about children: that must go too.
--   Now: public._lc164_wipe(uid, e-mail, device) goes through ONE list. A new table with a person in it gets a line there (tests/lc164_sql.test.py
--   compares the list with the live columns).
--   Kept on purpose, because the law asks for it or the money needs it: payments, orders, licences, token purchases, the withdrawal statements and the
--   consent given before a payment, the partner's ledger, and the row that says an address already had its free trial / the entry price.
--   Kyenzo's own conversations on Instagram, TikTok and Messenger stay in the Social Media Manager; only the link to the app account goes.
-- Additive: two functions are new, two old ones (lc36_delete_login, lc36_admin_delete_by_email) call the same list. No table changes. May run twice.

create or replace function public._lc164_wipe(p_uid uuid, p_email text, p_device text) returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare
  v_uid text := p_uid::text; v_mail text := lower(btrim(coalesce(p_email, ''))); v_dev text := coalesce(p_device, '');
  v_tok text[] := '{}'; r record; n int := 0; v_rows int := 0; v_bad text[] := '{}';
begin
  if v_dev !~ '^[A-Za-z0-9_-]{8,64}$' then v_dev := ''; end if;
  if v_uid is null and v_mail = '' and v_dev = '' then return jsonb_build_object('ok', false, 'error', 'nobody'); end if;

  -- the personal link(s) this person came in with: their guest chat, schedule and games hang on the token
  begin
    select coalesce(array_agg(token), '{}') into v_tok from public.lc126_invites
     where claimed_uid::text = v_uid or (v_mail <> '' and lower(claimed_email) = v_mail) or (v_dev <> '' and opened_device = v_dev and claimed_uid is null);
  exception when undefined_table or undefined_column then v_tok := '{}'; end;

  -- things that point at other rows of this person come first
  for r in select * from (values
    ('delete from public.lc72_land_items where kind = ''proof'' and id in (select item_id from public.lc148_proof where item_id is not null and (uid::text = $1 or token = any($4) or ($3 <> '''' and device = $3 and uid is null)))'),
    ('delete from public.lc65_likes where (kind = ''p'' and ref in (select id from public.lc65_posts where user_id::text = $1)) or (kind = ''c'' and ref in (select id from public.lc65_comments where user_id::text = $1))'),
    ('delete from public.lc153_reports where target::text = $1 or reporter::text = $1'),
    ('update public.lc73_tribes t set owner = (select m.user_id from public.lc73_tribe_members m where m.tribe_id = t.id and m.user_id::text <> $1 order by m.joined_at limit 1) where t.owner::text = $1 and exists (select 1 from public.lc73_tribe_members m where m.tribe_id = t.id and m.user_id::text <> $1)'),
    ('delete from public.lc73_tribes where owner::text = $1'),
    ('delete from public.lc150_recorded where ref like ''%'' || $1'),
    ('delete from public.lc152_reels where ref like ''%'' || $1'),
    ('delete from public.smm_leads where source = ''app_link'' and id in (select lead_id from public.lc126_invites where token = any($4) and lead_id is not null)'),
    ('update public.smm_leads set app_email = null where $2 <> '''' and lower(app_email) = $2'),
    ('delete from public.smm_funnel where lead_id is null and token = any($4)'),
    ('update public.smm_funnel set email = null where $2 <> '''' and lower(email) = $2'),
    ('update public.lc151_students set uid = null, email = null, device = null where uid::text = $1 or ($2 <> '''' and lower(email) = $2) or ($3 <> '''' and device = $3 and uid is null)'),
    ('update public.lc14_keys set issued_to = null where $2 <> '''' and issued_to in (select id from public.lc7_members where lower(email) = $2)'),
    ('update public.lc14_keys set redeemed_by = null where $2 <> '''' and redeemed_by in (select id from public.lc7_members where lower(email) = $2)'),
    ('delete from public.lc8_member_state where $2 <> '''' and id in (select id::text from public.lc7_members where lower(email) = $2)'),
    ('delete from public.lc7_members where $2 <> '''' and lower(email) = $2')
  ) as t(q) loop
    begin
      execute r.q using v_uid, v_mail, v_dev, v_tok;
      get diagnostics n = row_count; v_rows := v_rows + n;
    exception when undefined_table or undefined_column then null;   -- not in this deployment
      when others then v_bad := v_bad || (substring(r.q from 'public\.([a-z0-9_]+)') || ': ' || sqlerrm); end;
  end loop;

  -- the list: table, column, what the column holds (u = account, e = e-mail, d = device, t = personal link), and for a device the column that names the account
  for r in select * from (values
    -- chat with Kyenzo, community, friends
    ('lc72_msgs','user_id','u',''), ('lc72_threads','user_id','u',''), ('lc72_seen','user_id','u',''), ('lc72_auto_log','user_id','u',''), ('lc72_chat_rate','user_id','u',''),
    ('lc129_guest','token','t',''), ('lc129_menu','who','t',''), ('lc129_menu','who','u',''), ('lc129_trig_log','who','t',''), ('lc129_trig_log','who','u',''),
    ('lc65_comments','user_id','u',''), ('lc65_posts','user_id','u',''), ('lc65_likes','user_id','u',''), ('lc65_votes','user_id','u',''), ('lc65_msgs','user_id','u',''), ('lc68_down','user_id','u',''),
    ('lc65_dms','from_id','u',''), ('lc65_dms','to_id','u',''), ('lc65_reports','reporter','u',''), ('lc65_notices','user_id','u',''), ('lc65_guardian','user_id','u',''), ('lc65_bans','user_id','u',''), ('lc65_members','user_id','u',''),
    ('lc153_poll_votes','uid','u',''), ('lc153_locks','uid','u',''), ('lc74_shares','user_id','u',''),
    ('lc149_friends','a','u',''), ('lc149_friends','b','u',''), ('lc149_friend_prefs','uid','u',''), ('lc73_dm_ok','a','u',''), ('lc73_dm_ok','b','u',''), ('lc73_rivals','a','u',''), ('lc73_rivals','b','u',''),
    ('lc73_tribe_members','user_id','u',''), ('lc73_hub','user_id','u',''), ('lc73_week_xp','user_id','u',''), ('lc73_spam','user_id','u',''), ('lc73_reviews','user_id','u',''), ('lc73_reviews','email','e',''),
    -- games, training, ratings
    ('lc147_games','uid','u',''), ('lc147_games','token','t',''), ('lc147_games','device','d','uid'), ('lc150_plans','uid','u',''), ('lc150_plans','token','t',''), ('lc150_plans','device','d','uid'),
    ('lc148_sched','uid','u',''), ('lc148_sched','token','t',''), ('lc148_sched','device','d','uid'), ('lc148_proof','uid','u',''), ('lc148_proof','token','t',''), ('lc148_proof','device','d','uid'),
    ('lc106_sprint','user_id','u',''), ('lc59_links','user_id','u',''), ('lc59_milestones','user_id','u',''), ('lc59_catchup','user_id','u',''), ('lc59_proof','user_id','u',''),
    ('lc61_warnings','user_id','u',''), ('lc62_elite','user_id','u',''), ('lc62_journeys','user_id','u',''), ('lc82_entries','user_id','u',''), ('lc85_proof','user_id','u',''), ('lc26_profiles','email','e',''),
    ('lc56_fen_scans','email','e',''), ('lc72_caption_use','email','e',''), ('lc100_contrib','email','e',''), ('lc154_done','email','e',''),
    -- Kids
    ('kids_rew_log','user_id','u',''), ('kids_mail_log','user_id','u',''), ('kids_mail_log','to_email','e',''), ('kids_progress','user_id','u',''), ('kids_progress','email','e',''),
    -- permission, feedback, how they came in, what they saw
    ('lc141_consent','uid','u',''), ('lc141_consent','token','t',''), ('lc141_consent','device','d','uid'), ('lc141_feedback','uid','u',''), ('lc141_feedback','token','t',''), ('lc141_feedback','device','d','uid'),
    ('app_feedback','user_email','e',''), ('lc128_churn','user_id','u',''), ('lc128_churn','email','e',''), ('lc139_book_trial','email','e',''), ('lc139_clubs','email','e',''), ('lc139_reasons','aid','d',''),
    ('lc73_attrib','user_id','u',''), ('lc75_refcodes','user_id','u',''), ('lc73_hits','device','d',''), ('lc113_dm_clicks','device','d',''), ('lc30_attribution','email','e',''), ('lc30_attribution','device','d','email'),
    ('lc30_submissions','email','e',''), ('lc30_submissions','device','d','email'), ('lc94_funnel','aid','d',''), ('lc89_paywall_events','email','e',''), ('lc89_paywall_events','device','d','email'), ('lc97_log','email','e',''), ('lc97_log','device','d','email'),
    ('lc97_member_state','email','e',''), ('lc155_giveaway','user_id','u',''), ('lc155_giveaway','email','e',''), ('lc155_gw_hits','device','d',''), ('lc76_gift_seen','email','e',''), ('lc76_thanks','from_email','e',''), ('lc76_thanks','to_email','e',''),
    ('lc57_bonus_redemptions','user_id','u',''), ('lc57_welcome_queue','user_id','u',''), ('lc57_welcome_queue','email','e',''), ('lc36_email_consent','email','e',''), ('lc117_prefs','user_id','u',''), ('profiles','id','u',''),
    ('lc126_invites','token','t','')
  ) as t(tbl, col, k, acct) loop
    begin
      n := 0;
      if r.k = 'u' and v_uid is not null then
        execute format('delete from public.%I where %I::text = $1', r.tbl, r.col) using v_uid; get diagnostics n = row_count;
      elsif r.k = 'e' and v_mail <> '' then
        execute format('delete from public.%I where lower(%I::text) = $1', r.tbl, r.col) using v_mail; get diagnostics n = row_count;
      elsif r.k = 't' and cardinality(v_tok) > 0 then
        execute format('delete from public.%I where %I::text = any($1)', r.tbl, r.col) using v_tok; get diagnostics n = row_count;
      elsif r.k = 'd' and v_dev <> '' then   -- a family can share a device: rows that name another account stay
        execute format('delete from public.%I where %I::text = $1', r.tbl, r.col)
          || case when r.acct = '' then '' else format(' and (%1$I is null or %1$I::text = '''' or %1$I::text = $2 or lower(%1$I::text) = $3)', r.acct) end
          using v_dev, coalesce(v_uid, '-'), case when v_mail = '' then '-' else v_mail end; get diagnostics n = row_count;
      end if;
      v_rows := v_rows + n;
    exception when undefined_table or undefined_column then null;
      when others then v_bad := v_bad || (r.tbl || ': ' || sqlerrm); end;
  end loop;

  if cardinality(v_bad) > 0 then raise warning 'LC164: not everything could be deleted: %', array_to_string(v_bad, ' | '); end if;
  return jsonb_build_object('ok', cardinality(v_bad) = 0, 'rows', v_rows, 'failed', cardinality(v_bad));
end $fn$;

-- 1. The person, in the app ("Delete my account", after typing DELETE). Signed in: everything of the account, this device and the login. Not signed in:
--    everything that hangs on this device. When one table refuses, the login stays, so nobody is told "deleted" too early and it can be tried again.
create or replace function public.lc164_delete_me(p_device text, p_confirm text) returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare v_uid uuid := auth.uid(); v_mail text := lower(coalesce(public._lc26_email(), '')); w jsonb;
begin
  if upper(btrim(coalesce(p_confirm, ''))) <> 'DELETE' then return jsonb_build_object('ok', false, 'error', 'confirm'); end if;
  if v_uid is null then
    if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'device'); end if;
    if not public.lc7_rate_ok('lc164_dev', p_device, 5, interval '1 day') then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
    return public._lc164_wipe(null, '', p_device) || jsonb_build_object('login', false);
  end if;
  if public.is_admin() then return jsonb_build_object('ok', false, 'error', 'owner'); end if;   -- the owner's own account runs the whole app
  w := public._lc164_wipe(v_uid, v_mail, p_device);
  if not coalesce((w->>'ok')::boolean, false) then return w; end if;
  delete from auth.users where id = v_uid;
  if v_mail <> '' then update public.lc36_deletion_requests set status = 'done', handled_at = now() where email = v_mail and status = 'open'; end if;
  return w || jsonb_build_object('login', true);
end $fn$;

-- 2. An app that is still cached (before 9.126.0) calls this one: it now deletes the same things
create or replace function public.lc36_delete_login() returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare r jsonb;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  r := public.lc164_delete_me(null, 'DELETE');
  return case when coalesce((r->>'ok')::boolean, false) then jsonb_build_object('ok', true) else r end;
end $fn$;

-- 3. The owner, for a request from /delete-account.html (Withdrawals & consents page)
create or replace function public.lc36_admin_delete_by_email(p_email text) returns jsonb
language plpgsql security definer set search_path = public as $fn$
declare v_mail text := lower(btrim(coalesce(p_email, ''))); u record; w jsonb; v_n int := 0; v_rows int := 0; v_ok boolean := true;
begin
  perform public._lc_require_admin();
  if v_mail = '' then return jsonb_build_object('ok', false, 'error', 'bad_email'); end if;
  if exists (select 1 from auth.users x join public.admin_users a on a.user_id = x.id where lower(x.email) = v_mail) then return jsonb_build_object('ok', false, 'error', 'owner'); end if;
  for u in select id from auth.users where lower(email) = v_mail loop
    w := public._lc164_wipe(u.id, v_mail, null); v_rows := v_rows + coalesce((w->>'rows')::int, 0);
    if coalesce((w->>'ok')::boolean, false) then delete from auth.users where id = u.id; v_n := v_n + 1; else v_ok := false; end if;
  end loop;
  w := public._lc164_wipe(null, v_mail, null); v_rows := v_rows + coalesce((w->>'rows')::int, 0); v_ok := v_ok and coalesce((w->>'ok')::boolean, false);
  if v_ok then update public.lc36_deletion_requests set status = 'done', handled_at = now() where email = v_mail and status = 'open'; end if;
  return jsonb_build_object('ok', v_ok, 'login_deleted', v_n, 'rows', v_rows);
end $fn$;

revoke all on function public._lc164_wipe(uuid, text, text) from public, anon, authenticated;
revoke all on function public.lc164_delete_me(text, text), public.lc36_delete_login(), public.lc36_admin_delete_by_email(text) from public;
grant execute on function public.lc164_delete_me(text, text) to anon, authenticated, service_role;
revoke all on function public.lc36_delete_login(), public.lc36_admin_delete_by_email(text) from anon;
grant execute on function public.lc36_delete_login(), public.lc36_admin_delete_by_email(text) to authenticated, service_role;
-- The training-day reminder is the clock's job only (it never sends twice, but a member could start it)
do $fs$ begin if to_regprocedure('public.lc148_sched_tick()') is not null then revoke all on function public.lc148_sched_tick() from public, anon, authenticated; end if; end $fs$;
