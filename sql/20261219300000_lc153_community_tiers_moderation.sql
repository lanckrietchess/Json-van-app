-- LC153 (9.118.0, asked by Kyenzo on 19 Dec 2026): the community as the heart of the app, with rights per plan and community moderation.
-- One community (code 'main', every account joins it) with four fixed channels, in this order (lc68_categories):
--   general     General Discussion & Polls (the default channel)
--   milestones  Wins & Milestones (rating peaks, finished streaks, feedback)
--   blunders    Blunders & Questions (games from the reviews; Kyenzo answers here)
--   brilliant   Brilliant Moves (good moves with a short context)
-- Rights (the server decides; the app only shows what is allowed):
--   free   reads every channel; no new threads, no replies, no likes, no votes, no polls. Owner switch
--          allow_free_replies_general: a free member may reply (not start a thread) in General.
--   book   (a book buyer: any lc70_grants row) posts and replies in the channels of book_channels (default all four), likes, votes; no polls.
--   pro    (an active licence of tier 2, the Pro trial included) everything, polls too. Blue banner in the app.
--   vip    (tier 3) everything; gold banner, the Priority badge, first in Kyenzo's queue of questions.
--   admin  (the owner, admin_users) everything, and the Mod Queue.
-- Moderation: anyone signed in reports a post or a comment (spam, toxic, offtopic, abuse; once per person and item, 20 a day). When the
-- author's content gets report_threshold unique reporters within report_hours (default 3 in 24 h; report_threshold_paid for Pro / VIP
-- when set), the author gets a temporary restriction (lock_hours, default 24: no posts, replies or direct messages) and the item is in
-- the Mod Queue. One tap: Approve & Lift Lock (the content stays, the reports close, the lock ends), Keep Restricted (the lock runs
-- keep_days, default 7, and the reported item is hidden), Dismiss Reports (the reports close as not a rule break, the lock ends).
-- Enforcement: the community RPCs of LC65 / LC68 / LC72 (lc65_c39_feed, _post_get, _post, _comment, _like, lc65_c46_post,
-- lc65_c46_dm_send, lc68_vote) are renamed to _lc153_o_<name> (no grants) and replaced by a wrapper that checks the rights first and
-- then calls the original, so LC68's sorting, voting and hiding stay as they are. Every wrapper carries the comment 'lc153'. If the
-- LC65, LC68 or LC72 / LC73 file is ever run again it puts an unguarded function back: run THIS file again right after it (it sees the
-- missing comment and wraps the new function).
-- New calls: lc153_me, lc153_teaser (guests too), lc153_members, lc153_report, lc153_poll_set, lc153_poll_vote, and for the owner
-- lc153_unanswered, lc153_modqueue, lc153_mod_action, lc153_cfg_save.

-- ================= the four channels =================
insert into public.lc68_categories(slug, name, sort, admin_only) values
  ('general', 'General Discussion & Polls', 1, false), ('milestones', 'Wins & Milestones', 2, false),
  ('blunders', 'Blunders & Questions', 3, false), ('brilliant', 'Brilliant Moves', 4, false)
  on conflict (slug) do update set name = excluded.name, sort = excluded.sort, admin_only = false;
update public.lc65_posts set category = case category when 'wins' then 'milestones' when 'questions' then 'blunders' when 'games' then 'blunders' else 'general' end
  where category not in ('general', 'milestones', 'blunders', 'brilliant');
delete from public.lc68_categories where slug not in ('general', 'milestones', 'blunders', 'brilliant');
update public.lc65_communities set name = 'Lanckriet Chess Community' where code = 'main';

-- ================= settings and tables =================
create table if not exists public.lc153_cfg(
  id int primary key default 1 check (id = 1),
  start_screen text not null default 'community' check (start_screen in ('community', 'home')),
  allow_free_replies_general boolean not null default false,
  book_channels text[] not null default array['general', 'milestones', 'blunders', 'brilliant'],
  report_threshold int not null default 3 check (report_threshold between 1 and 50),
  report_threshold_paid int check (report_threshold_paid is null or report_threshold_paid between 1 and 50),
  report_hours int not null default 24 check (report_hours between 1 and 720),
  lock_hours int not null default 24 check (lock_hours between 1 and 720),
  keep_days int not null default 7 check (keep_days between 1 and 365),
  updated_at timestamptz not null default now());
insert into public.lc153_cfg(id) values (1) on conflict (id) do nothing;

create table if not exists public.lc153_reports(
  id bigserial primary key, kind text not null check (kind in ('p', 'c')), ref bigint not null, target uuid not null, reporter uuid not null,
  reason text not null check (reason in ('spam', 'toxic', 'offtopic', 'abuse')), note text not null default '',
  status text not null default 'open' check (status in ('open', 'approved', 'kept', 'dismissed')), created_at timestamptz not null default now(),
  decided_at timestamptz, unique (kind, ref, reporter));
create index if not exists lc153_reports_target on public.lc153_reports(target, created_at);
create table if not exists public.lc153_locks(
  uid uuid primary key, until timestamptz not null, status text not null default 'locked' check (status in ('locked', 'kept', 'lifted')),
  reports int not null default 0, created_at timestamptz not null default now(), decided_at timestamptz);
create table if not exists public.lc153_polls(post_id bigint primary key references public.lc65_posts(id) on delete cascade, options jsonb not null, created_at timestamptz not null default now());
create table if not exists public.lc153_poll_votes(post_id bigint not null references public.lc153_polls(post_id) on delete cascade, uid uuid not null, opt int not null, primary key (post_id, uid));
do $$ declare t text; begin
  foreach t in array array['lc153_cfg', 'lc153_reports', 'lc153_locks', 'lc153_polls', 'lc153_poll_votes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ================= who may do what =================
create or replace function public._lc153_owner_uid() returns uuid language sql stable security definer set search_path = public as $$
  select id from auth.users where lower(email) = lower(public._lc72_owner_email()) limit 1 $$;

create or replace function public._lc153_staff(p_uid uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_uid is null then return false; end if;
  if p_uid = public._lc153_owner_uid() then return true; end if;
  if p_uid = auth.uid() and public._lc65_admin() then return true; end if;
  return exists (select 1 from public.admin_users a where a.user_id = p_uid);
exception when others then return false;
end $$;

-- the plan that counts in the community: admin, vip, pro, book, free (or none without an account)
create or replace function public._lc153_tier(p_uid uuid) returns text language plpgsql security definer set search_path = public as $$
declare em text; t int;
begin
  if p_uid is null then return 'none'; end if;
  if public._lc153_staff(p_uid) then return 'admin'; end if;
  select lower(email) into em from auth.users where id = p_uid;
  if coalesce(em, '') = '' then return 'free'; end if;
  t := coalesce(public._lc70_tier(em), 0);
  if t >= 3 then return 'vip'; end if;
  if t >= 2 then return 'pro'; end if;
  if exists (select 1 from public.lc70_grants g where lower(g.email) = em) then return 'book'; end if;
  return 'free';
exception when others then return 'free';
end $$;

-- the label next to a name
create or replace function public._lc153_badge(p_uid uuid) returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if p_uid is null then return null; end if;
  if p_uid = public._lc153_owner_uid() then return 'coach'; end if;
  t := public._lc153_tier(p_uid);
  return case when t in ('vip', 'pro', 'book') then t else null end;
end $$;

create or replace function public._lc153_locked_until(p_uid uuid) returns timestamptz language sql stable security definer set search_path = public as $$
  select until from public.lc153_locks where uid = p_uid and status in ('locked', 'kept') and until > now() $$;

-- may this person do this in this channel? null = yes, otherwise the refusal
create or replace function public._lc153_can(p_uid uuid, p_action text, p_channel text) returns jsonb language plpgsql security definer set search_path = public as $$
declare t text := public._lc153_tier(p_uid); c public.lc153_cfg; lu timestamptz; ch text := coalesce(nullif(p_channel, ''), 'general');
begin
  if t = 'admin' then return null; end if;
  select * into c from public.lc153_cfg where id = 1;
  if p_action in ('post', 'comment') then
    lu := public._lc153_locked_until(p_uid);
    if lu is not null then return jsonb_build_object('ok', false, 'status', 200, 'reason', 'restricted', 'until', (extract(epoch from lu) * 1000)::bigint, 'tier', t); end if;
  end if;
  if t in ('pro', 'vip') then return null; end if;
  if p_action = 'poll' then return jsonb_build_object('ok', false, 'status', 200, 'reason', 'needs_pro', 'tier', t); end if;
  if t = 'book' then
    if p_action in ('post', 'comment') and not (ch = any(coalesce(c.book_channels, array['general', 'milestones', 'blunders', 'brilliant']))) then
      return jsonb_build_object('ok', false, 'status', 200, 'reason', 'needs_pro', 'tier', t); end if;
    return null;
  end if;
  if p_action = 'comment' and ch = 'general' and coalesce(c.allow_free_replies_general, false) then return null; end if;
  return jsonb_build_object('ok', false, 'status', 200, 'reason', 'read_only', 'tier', t);
end $$;

create or replace function public._lc153_post_cat(p_post bigint) returns text language sql stable security definer set search_path = public as $$
  select category from public.lc65_posts where id = p_post $$;

create or replace function public._lc153_answered(p_post bigint, p_author uuid) returns boolean language sql stable security definer set search_path = public as $$
  select p_author = public._lc153_owner_uid()
    or exists (select 1 from public.lc65_comments c where c.post_id = p_post and not c.deleted and c.user_id = public._lc153_owner_uid()) $$;

create or replace function public._lc153_poll(p_post bigint, p_uid uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select case when p.post_id is null then null else jsonb_build_object('options', p.options,
    'counts', (select coalesce(jsonb_agg((select count(*) from public.lc153_poll_votes v where v.post_id = p.post_id and v.opt = o.i - 1) order by o.i), '[]'::jsonb)
                 from generate_series(1, jsonb_array_length(p.options)) o(i)),
    'my', (select opt from public.lc153_poll_votes v where v.post_id = p.post_id and v.uid = p_uid)) end
  from (select 1) x left join public.lc153_polls p on p.post_id = p_post $$;

-- badges, "Kyenzo answered" and polls on a list of posts / comments
create or replace function public._lc153_dec_posts(p jsonb, p_uid uuid) returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(x.v || jsonb_build_object('badge', public._lc153_badge(po.user_id), 'kyenzo', coalesce(public._lc153_answered(po.id, po.user_id), false),
      'poll', public._lc153_poll(po.id, p_uid)) order by x.n), '[]'::jsonb)
    from jsonb_array_elements(coalesce(p, '[]'::jsonb)) with ordinality x(v, n)
    left join public.lc65_posts po on po.id = (x.v->>'id')::bigint $$;
create or replace function public._lc153_dec_comments(p jsonb) returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(x.v || jsonb_build_object('badge', public._lc153_badge(c.user_id), 'coach', c.user_id = public._lc153_owner_uid()) order by x.n), '[]'::jsonb)
    from jsonb_array_elements(coalesce(p, '[]'::jsonb)) with ordinality x(v, n)
    left join public.lc65_comments c on c.id = (x.v->>'id')::bigint $$;

-- ================= rename the originals once (again after an LC65 / LC68 / LC72 re-run) =================
do $$
declare f text; o text; sig text; p regprocedure;
begin
  foreach f in array array['lc65_c39_feed', 'lc65_c39_post_get', 'lc65_c39_post', 'lc65_c39_comment', 'lc65_c39_like', 'lc65_c46_post', 'lc65_c46_dm_send', 'lc68_vote'] loop
    sig := case when f = 'lc68_vote' then '(bigint, integer)' else '(jsonb)' end;
    o := '_lc153_o_' || substr(f, 6);
    p := to_regprocedure('public.' || f || sig);
    if p is null or coalesce(obj_description(p, 'pg_proc'), '') = 'lc153' then continue; end if;
    execute 'drop function if exists public.' || quote_ident(o) || sig;
    execute 'alter function public.' || quote_ident(f) || sig || ' rename to ' || quote_ident(o);
    execute 'revoke all on function public.' || quote_ident(o) || sig || ' from public, anon, authenticated';
  end loop;
end $$;

-- ================= the guarded community calls =================
create or replace function public.lc65_c39_feed(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r jsonb;
begin
  r := public._lc153_o_c39_feed(p_a);
  if uid is not null and coalesce((r->>'ok')::boolean, false) then
    r := r || jsonb_build_object('posts', public._lc153_dec_posts(r->'posts', uid), 'tier', public._lc153_tier(uid));
  end if;
  return r;
end $$;

create or replace function public.lc65_c39_post_get(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pid bigint; author uuid; r jsonb;
begin
  r := public._lc153_o_c39_post_get(p_a);
  if uid is null or not coalesce((r->>'ok')::boolean, false) then return r; end if;
  begin pid := (p_a->>'id')::bigint; exception when others then pid := null; end;
  select user_id into author from public.lc65_posts where id = pid;
  return r || jsonb_build_object('post', (r->'post') || jsonb_build_object('badge', public._lc153_badge(author), 'kyenzo', coalesce(public._lc153_answered(pid, author), false),
      'poll', public._lc153_poll(pid, uid)), 'comments', public._lc153_dec_comments(r->'comments'), 'tier', public._lc153_tier(uid));
end $$;

create or replace function public.lc65_c39_post(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare no jsonb; ch text := coalesce(nullif(p_a->>'category', ''), 'general');
begin
  if auth.uid() is not null then
    if not exists (select 1 from public.lc68_categories where slug = ch) then ch := 'general'; end if;
    no := public._lc153_can(auth.uid(), 'post', ch); if no is not null then return no; end if;
  end if;
  return public._lc153_o_c39_post(p_a);
end $$;

create or replace function public.lc65_c39_comment(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare pid bigint; no jsonb;
begin
  begin pid := (p_a->>'post')::bigint; exception when others then pid := null; end;
  if auth.uid() is not null then no := public._lc153_can(auth.uid(), 'comment', public._lc153_post_cat(pid)); if no is not null then return no; end if; end if;
  return public._lc153_o_c39_comment(p_a);
end $$;

create or replace function public.lc65_c39_like(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare ref bigint; pid bigint; no jsonb;
begin
  begin ref := (p_a->>'ref')::bigint; exception when others then ref := null; end;
  if p_a->>'kind' = 'c' then select post_id into pid from public.lc65_comments where id = ref; else pid := ref; end if;
  if auth.uid() is not null then no := public._lc153_can(auth.uid(), 'like', public._lc153_post_cat(pid)); if no is not null then return no; end if; end if;
  return public._lc153_o_c39_like(p_a);
end $$;

create or replace function public.lc68_vote(p_post bigint, p_v integer) returns jsonb language plpgsql security definer set search_path = public as $$
declare no jsonb;
begin
  if auth.uid() is not null then
    no := public._lc153_can(auth.uid(), 'like', public._lc153_post_cat(p_post));
    if no is not null then return jsonb_build_object('ok', false, 'error', no->>'reason', 'tier', no->>'tier'); end if;
  end if;
  return public._lc153_o_vote(p_post, p_v);
end $$;

-- the older chat channels (LC46) follow the same rule as a new thread; direct messages pause during a restriction
create or replace function public.lc65_c46_post(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare no jsonb;
begin
  if auth.uid() is not null then no := public._lc153_can(auth.uid(), 'post', 'general'); if no is not null then return no; end if; end if;
  return public._lc153_o_c46_post(p_a);
end $$;

create or replace function public.lc65_c46_dm_send(p_a jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare lu timestamptz;
begin
  if auth.uid() is not null and not public._lc153_staff(auth.uid()) then
    lu := public._lc153_locked_until(auth.uid());
    if lu is not null then return jsonb_build_object('ok', false, 'status', 200, 'reason', 'restricted', 'until', (extract(epoch from lu) * 1000)::bigint); end if;
  end if;
  return public._lc153_o_c46_dm_send(p_a);
end $$;

comment on function public.lc65_c39_feed(jsonb) is 'lc153';
comment on function public.lc65_c39_post_get(jsonb) is 'lc153';
comment on function public.lc65_c39_post(jsonb) is 'lc153';
comment on function public.lc65_c39_comment(jsonb) is 'lc153';
comment on function public.lc65_c39_like(jsonb) is 'lc153';
comment on function public.lc65_c46_post(jsonb) is 'lc153';
comment on function public.lc65_c46_dm_send(jsonb) is 'lc153';
comment on function public.lc68_vote(bigint, integer) is 'lc153';

-- ================= polls (Pro / VIP / the owner, in General) =================
create or replace function public.lc153_poll_set(p_post bigint, p_options jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); po public.lc65_posts; opts jsonb; no jsonb;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into po from public.lc65_posts where id = p_post and not deleted;
  if not found or po.user_id <> uid then return jsonb_build_object('ok', false, 'error', 'not_yours'); end if;
  if po.category <> 'general' then return jsonb_build_object('ok', false, 'error', 'general_only'); end if;
  no := public._lc153_can(uid, 'poll', 'general'); if no is not null then return jsonb_build_object('ok', false, 'error', no->>'reason'); end if;
  if po.created_at < now() - interval '10 minutes' or exists (select 1 from public.lc153_polls where post_id = p_post) then return jsonb_build_object('ok', false, 'error', 'too_late'); end if;
  select coalesce(jsonb_agg(left(btrim(x), 80)), '[]'::jsonb) into opts from jsonb_array_elements_text(case when jsonb_typeof(p_options) = 'array' then p_options else '[]'::jsonb end) x where btrim(x) <> '';
  if jsonb_array_length(opts) < 2 or jsonb_array_length(opts) > 4 then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  insert into public.lc153_polls(post_id, options) values (p_post, opts);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lc153_poll_vote(p_post bigint, p_opt int) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); n int; no jsonb;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select jsonb_array_length(options) into n from public.lc153_polls where post_id = p_post;
  if n is null or p_opt < 0 or p_opt >= n then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  no := public._lc153_can(v_uid, 'like', 'general'); if no is not null then return jsonb_build_object('ok', false, 'error', no->>'reason'); end if;
  insert into public.lc153_poll_votes(post_id, uid, opt) values (p_post, v_uid, p_opt) on conflict (post_id, uid) do update set opt = excluded.opt;
  return jsonb_build_object('ok', true, 'poll', public._lc153_poll(p_post, v_uid));
end $$;

-- ================= reports and the automatic restriction =================
create or replace function public.lc153_report(p_kind text, p_ref bigint, p_reason text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); k text := case when p_kind = 'c' then 'c' else 'p' end; tgt uuid; c public.lc153_cfg; n int; need int; t text; today int; locked boolean := false;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_reason not in ('spam', 'toxic', 'offtopic', 'abuse') then return jsonb_build_object('ok', false, 'error', 'bad_reason'); end if;
  if k = 'p' then select user_id into tgt from public.lc65_posts where id = p_ref and not deleted;
  else select user_id into tgt from public.lc65_comments where id = p_ref and not deleted; end if;
  if tgt is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if tgt = v_uid then return jsonb_build_object('ok', false, 'error', 'own'); end if;
  select count(*) into today from public.lc153_reports where reporter = v_uid and created_at > now() - interval '1 day';
  if today >= 20 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  insert into public.lc153_reports(kind, ref, target, reporter, reason, note) values (k, p_ref, tgt, v_uid, p_reason, left(regexp_replace(coalesce(p_note, ''), '[<>]', '', 'g'), 300))
    on conflict (kind, ref, reporter) do nothing;
  if not found then return jsonb_build_object('ok', true, 'already', true); end if;
  if public._lc153_staff(tgt) then return jsonb_build_object('ok', true); end if;
  select * into c from public.lc153_cfg where id = 1;
  t := public._lc153_tier(tgt);
  need := case when t in ('pro', 'vip') and c.report_threshold_paid is not null then c.report_threshold_paid else c.report_threshold end;
  select count(distinct reporter) into n from public.lc153_reports where target = tgt and status = 'open' and created_at > now() - make_interval(hours => c.report_hours);
  if n >= need and public._lc153_locked_until(tgt) is null then
    insert into public.lc153_locks(uid, until, status, reports) values (tgt, now() + make_interval(hours => c.lock_hours), 'locked', n)
      on conflict (uid) do update set until = excluded.until, status = 'locked', reports = excluded.reports, created_at = now(), decided_at = null;
    locked := true;
  end if;
  return jsonb_build_object('ok', true, 'locked', locked);
end $$;

-- the Mod Queue: every reported item with open reports, locked authors first
create or replace function public.lc153_modqueue() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'items', (select coalesce(jsonb_agg(to_jsonb(q) order by q.locked desc, q.last_at desc), '[]'::jsonb) from (
    select r.kind, r.ref, r.target, count(*) reports, count(distinct r.reporter) reporters,
      (select jsonb_object_agg(z.reason, z.n) from (select x.reason, count(*) n from public.lc153_reports x where x.kind = r.kind and x.ref = r.ref and x.status = 'open' group by x.reason) z) reasons,
      (extract(epoch from max(r.created_at)) * 1000)::bigint last_at,
      (select jsonb_agg(left(x.note, 200)) from public.lc153_reports x where x.kind = r.kind and x.ref = r.ref and x.status = 'open' and x.note <> '') notes,
      coalesce((select m.name from public.lc65_members m where m.user_id = r.target), 'Member') author, public._lc153_badge(r.target) badge,
      case when r.kind = 'p' then (select p.title || E'\n' || left(p.body, 400) from public.lc65_posts p where p.id = r.ref) else (select left(c.body, 400) from public.lc65_comments c where c.id = r.ref) end body,
      case when r.kind = 'p' then (select p.category from public.lc65_posts p where p.id = r.ref) else (select p.category from public.lc65_comments c join public.lc65_posts p on p.id = c.post_id where c.id = r.ref) end channel,
      case when r.kind = 'p' then r.ref else (select c.post_id from public.lc65_comments c where c.id = r.ref) end post_id,
      public._lc153_locked_until(r.target) is not null locked,
      (select (extract(epoch from l.until) * 1000)::bigint from public.lc153_locks l where l.uid = r.target and l.status in ('locked', 'kept') and l.until > now()) until
    from public.lc153_reports r where r.status = 'open' group by r.kind, r.ref, r.target) q),
    'locks', (select count(*) from public.lc153_locks where status in ('locked', 'kept') and until > now()));
end $$;

create or replace function public.lc153_mod_action(p_kind text, p_ref bigint, p_action text) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text := case when p_kind = 'c' then 'c' else 'p' end; tgt uuid; c public.lc153_cfg; st text;
begin
  perform public._lc_require_admin();
  if p_action not in ('approve', 'keep', 'dismiss') then return jsonb_build_object('ok', false, 'error', 'bad_action'); end if;
  select target into tgt from public.lc153_reports where kind = k and ref = p_ref limit 1;
  if tgt is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  select * into c from public.lc153_cfg where id = 1;
  st := case p_action when 'approve' then 'approved' when 'keep' then 'kept' else 'dismissed' end;
  update public.lc153_reports set status = st, decided_at = now() where kind = k and ref = p_ref and status = 'open';
  if p_action = 'keep' then
    insert into public.lc153_locks(uid, until, status, reports) values (tgt, now() + make_interval(days => c.keep_days), 'kept', 0)
      on conflict (uid) do update set until = greatest(public.lc153_locks.until, excluded.until), status = 'kept', decided_at = now();
    if k = 'p' then update public.lc65_posts set deleted = true where id = p_ref; else update public.lc65_comments set deleted = true where id = p_ref; end if;
  elsif not exists (select 1 from public.lc153_reports where target = tgt and status = 'open' and created_at > now() - make_interval(hours => c.report_hours)
                    group by target having count(distinct reporter) >= c.report_threshold) then
    -- approve / dismiss: the lock ends unless other open reports still reach the threshold on their own
    update public.lc153_locks set status = 'lifted', decided_at = now() where uid = tgt and status in ('locked', 'kept');
  end if;
  return jsonb_build_object('ok', true, 'status', st, 'locked', public._lc153_locked_until(tgt) is not null);
end $$;

-- ================= numbers, me, the teaser =================
create or replace function public._lc153_stats() returns jsonb language plpgsql security definer set search_path = public as $$
declare own uuid := public._lc153_owner_uid(); members int := 0; posts7 int; ans7 int; hrs numeric; n int; cm int;
begin
  begin
    execute 'select count(distinct lower(email)) from public.licenses where status = ''active'' and coalesce(revoked, false) = false and tier >= 2
             and (coalesce(lifetime, false) or expires_at > now())' into members;
  exception when others then members := 0; end;
  select count(*) into posts7 from public.lc65_posts p where p.community = 'main' and not p.deleted and p.created_at > now() - interval '7 days';
  select count(*) into ans7 from public.lc65_posts p where p.community = 'main' and p.category = 'blunders' and not p.deleted and p.created_at > now() - interval '7 days'
    and p.user_id is distinct from own and exists (select 1 from public.lc65_comments c where c.post_id = p.id and not c.deleted and c.user_id = own);
  select count(*), percentile_cont(0.5) within group (order by h) into n, hrs from (
    select extract(epoch from (min(c.created_at) - p.created_at)) / 3600.0 h
      from public.lc65_posts p join public.lc65_comments c on c.post_id = p.id and not c.deleted and c.user_id = own
     where p.community = 'main' and p.category = 'blunders' and not p.deleted and p.user_id is distinct from own and p.created_at > now() - interval '60 days'
     group by p.id, p.created_at) q;
  select count(*) into cm from public.lc65_members;
  return jsonb_build_object('members', coalesce(members, 0), 'posts_7d', posts7, 'answered_7d', ans7,
    'answer_hours', case when n >= 3 then round(hrs::numeric, 1) else null end, 'community_members', cm,
    'channels', (select coalesce(jsonb_object_agg(cat, k), '{}'::jsonb) from (select category cat, count(*) k from public.lc65_posts where community = 'main' and not deleted group by 1) z));
end $$;

create or replace function public.lc153_me() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t text; c public.lc153_cfg; lo bigint; un int; mq int; lu timestamptz;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  t := public._lc153_tier(uid);
  select * into c from public.lc153_cfg where id = 1;
  select (extract(epoch from max(created_at)) * 1000)::bigint into lo from public.lc65_posts where community = 'main' and not deleted and user_id <> uid;
  lu := public._lc153_locked_until(uid);
  if t = 'admin' then
    select count(*) into un from public.lc65_posts p where p.community = 'main' and p.category = 'blunders' and not p.deleted and p.created_at > now() - interval '30 days'
      and not public._lc153_answered(p.id, p.user_id);
    select count(*) into mq from (select 1 from public.lc153_reports where status = 'open' group by kind, ref) z;
  end if;
  return jsonb_build_object('ok', true, 'tier', t, 'badge', public._lc153_badge(uid),
    'cfg', jsonb_build_object('start_screen', coalesce(c.start_screen, 'community'), 'allow_free_replies_general', coalesce(c.allow_free_replies_general, false),
      'book_channels', to_jsonb(coalesce(c.book_channels, array['general', 'milestones', 'blunders', 'brilliant'])),
      'report_threshold', c.report_threshold, 'report_threshold_paid', c.report_threshold_paid, 'report_hours', c.report_hours, 'lock_hours', c.lock_hours, 'keep_days', c.keep_days),
    'stats', public._lc153_stats(), 'latest', lo, 'until', case when lu is null then null else (extract(epoch from lu) * 1000)::bigint end,
    'unanswered', un, 'modqueue', mq);
end $$;

-- for guests (the sign-in page): the numbers and Kyenzo's own post titles, nothing written by members
create or replace function public.lc153_teaser() returns jsonb language plpgsql security definer set search_path = public as $$
declare own uuid := public._lc153_owner_uid();
begin
  return jsonb_build_object('ok', true, 'stats', public._lc153_stats(),
    'kyenzo', (select coalesce(jsonb_agg(jsonb_build_object('title', title, 'category', category, 'created', (extract(epoch from created_at) * 1000)::bigint) order by created_at desc), '[]'::jsonb)
      from (select title, category, created_at from public.lc65_posts where community = 'main' and not deleted and user_id = own order by created_at desc limit 5) a));
end $$;

-- ================= people to meet =================
create or replace function public._lc153_friend(p_me uuid, p_other uuid) returns text language plpgsql stable security definer set search_path = public as $$
declare f record;
begin
  select * into f from public.lc149_friends where a = least(p_me, p_other) and b = greatest(p_me, p_other);
  if not found then return null; end if;
  if f.status = 'accepted' then return 'friends'; end if;
  if f.status = 'pending' then return case when f.requester = p_me then 'sent' else 'asked' end; end if;
  return null;
exception when others then return null;
end $$;
create or replace function public._lc153_allow(p_uid uuid) returns boolean language plpgsql stable security definer set search_path = public as $$
begin return coalesce((select allow from public.lc149_friend_prefs where uid = p_uid), true);
exception when others then return true; end $$;
create or replace function public._lc153_rating(p_uid uuid) returns int language plpgsql stable security definer set search_path = public as $$
begin return (select max(coalesce(last_rating, start_rating)) from public.lc59_links where user_id = p_uid);
exception when others then return null; end $$;

create or replace function public.lc153_members(p_q text, p_paid boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); q text := left(btrim(coalesce(p_q, '')), 40); rows jsonb;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  with cand as (
    select m.user_id, m.name, m.updated_at from public.lc65_members m
     where m.user_id <> uid and m.updated_at > now() - interval '120 days'
       and (q = '' or m.name ilike '%' || replace(replace(q, '%', ''), '_', '') || '%')
     order by m.updated_at desc limit 300),
  t as (select c.*, public._lc153_tier(c.user_id) tier from cand c),
  pick as (select * from t where not coalesce(p_paid, false) or tier in ('admin', 'vip', 'pro', 'book')
           order by (tier = 'admin') desc, (tier = 'vip') desc, updated_at desc limit 60)
  select coalesce(jsonb_agg(jsonb_build_object('uid', p.user_id, 'name', p.name, 'badge', public._lc153_badge(p.user_id), 'rating', public._lc153_rating(p.user_id),
      'active', (extract(epoch from p.updated_at) * 1000)::bigint, 'friend', public._lc153_friend(uid, p.user_id), 'allow', public._lc153_allow(p.user_id))
      order by (p.tier = 'admin') desc, (p.tier = 'vip') desc, p.updated_at desc), '[]'::jsonb) into rows from pick p;
  return jsonb_build_object('ok', true, 'members', rows);
end $$;

-- ================= the owner =================
-- questions in Blunders & Questions of the last 30 days without a comment of Kyenzo: VIP first, then the oldest
create or replace function public.lc153_unanswered() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'posts', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'title', q.title, 'preview', left(q.body, 160), 'category', q.category,
      'name', q.name, 'badge', q.badge, 'created', (extract(epoch from q.created_at) * 1000)::bigint, 'comments', q.comments) order by (q.badge = 'vip') desc, q.created_at), '[]'::jsonb)
    from (select p.id, p.title, p.body, p.category, p.created_at, coalesce(m.name, 'Member') name, public._lc153_badge(p.user_id) badge,
                 (select count(*) from public.lc65_comments c where c.post_id = p.id and not c.deleted) comments
            from public.lc65_posts p left join public.lc65_members m on m.user_id = p.user_id
           where p.community = 'main' and p.category = 'blunders' and not p.deleted and p.created_at > now() - interval '30 days' and not public._lc153_answered(p.id, p.user_id)) q));
end $$;

create or replace function public.lc153_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare bc text[];
begin
  perform public._lc_require_admin();
  if p ? 'start_screen' and p->>'start_screen' not in ('community', 'home') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p ? 'book_channels' then
    select coalesce(array_agg(x), array[]::text[]) into bc from jsonb_array_elements_text(p->'book_channels') x where x in ('general', 'milestones', 'blunders', 'brilliant');
  end if;
  update public.lc153_cfg set
    start_screen = coalesce(p->>'start_screen', start_screen),
    allow_free_replies_general = coalesce((p->>'allow_free_replies_general')::boolean, allow_free_replies_general),
    book_channels = coalesce(bc, book_channels),
    report_threshold = case when coalesce(p->>'report_threshold', '') = '' then report_threshold else least(50, greatest(1, (p->>'report_threshold')::int)) end,
    report_threshold_paid = case when p ? 'report_threshold_paid' then case when coalesce(p->>'report_threshold_paid', '') = '' then null else least(50, greatest(1, (p->>'report_threshold_paid')::int)) end else report_threshold_paid end,
    report_hours = case when coalesce(p->>'report_hours', '') = '' then report_hours else least(720, greatest(1, (p->>'report_hours')::int)) end,
    lock_hours = case when coalesce(p->>'lock_hours', '') = '' then lock_hours else least(720, greatest(1, (p->>'lock_hours')::int)) end,
    keep_days = case when coalesce(p->>'keep_days', '') = '' then keep_days else least(365, greatest(1, (p->>'keep_days')::int)) end,
    updated_at = now() where id = 1;
  return jsonb_build_object('ok', true);
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- ================= grants =================
revoke all on function public._lc153_owner_uid(), public._lc153_staff(uuid), public._lc153_tier(uuid), public._lc153_badge(uuid), public._lc153_locked_until(uuid),
  public._lc153_can(uuid, text, text), public._lc153_post_cat(bigint), public._lc153_answered(bigint, uuid), public._lc153_poll(bigint, uuid),
  public._lc153_dec_posts(jsonb, uuid), public._lc153_dec_comments(jsonb), public._lc153_stats(), public._lc153_friend(uuid, uuid), public._lc153_allow(uuid),
  public._lc153_rating(uuid), public.lc153_me(), public.lc153_teaser(), public.lc153_members(text, boolean), public.lc153_report(text, bigint, text, text),
  public.lc153_poll_set(bigint, jsonb), public.lc153_poll_vote(bigint, int), public.lc153_modqueue(), public.lc153_mod_action(text, bigint, text),
  public.lc153_unanswered(), public.lc153_cfg_save(jsonb) from public, anon, authenticated;
revoke all on function public.lc65_c39_feed(jsonb), public.lc65_c39_post_get(jsonb), public.lc65_c39_post(jsonb), public.lc65_c39_comment(jsonb), public.lc65_c39_like(jsonb),
  public.lc65_c46_post(jsonb), public.lc65_c46_dm_send(jsonb), public.lc68_vote(bigint, integer) from public, anon;
grant execute on function public.lc65_c39_feed(jsonb), public.lc65_c39_post_get(jsonb), public.lc65_c39_post(jsonb), public.lc65_c39_comment(jsonb), public.lc65_c39_like(jsonb),
  public.lc65_c46_post(jsonb), public.lc65_c46_dm_send(jsonb), public.lc68_vote(bigint, integer),
  public.lc153_me(), public.lc153_members(text, boolean), public.lc153_report(text, bigint, text, text), public.lc153_poll_set(bigint, jsonb), public.lc153_poll_vote(bigint, int),
  public.lc153_modqueue(), public.lc153_mod_action(text, bigint, text), public.lc153_unanswered(), public.lc153_cfg_save(jsonb) to authenticated;
grant execute on function public.lc153_teaser() to anon, authenticated;
