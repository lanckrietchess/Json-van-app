-- LC184 (9.130.0): who gets the Social Media Manager, and who may look into a workspace.
-- 1. A business partner (Business > Business partners, lc151_partners) had the menu but no workspace: only the older "business" accounts were
--    known to _smm_is_business. Now a partner gets his own workspace, and the owner can give the tool to any e-mail address (smm_access):
--    a coach without a profit split, or the account the reviewers of Meta, TikTok and Google log in with.
-- 2. "Only you, and the people you add, can open it" is what /creators and the privacy policy say. The owner of the app no longer reads the
--    messages in somebody else's workspace, unless that person switches "Let Lanckriet Chess help in this workspace" on (settings.support_access).
-- 3. Access can be stopped: the workspace closes, its accounts rest, nothing in it is lost; switched on again, it goes on.
-- Run after LC122 (a to e), LC133, LC151 and LC183. May run twice.

alter table public.smm_workspaces add column if not exists closed_at timestamptz;

create table if not exists public.smm_access (
  email       text primary key check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  name        text not null default '',
  active      boolean not null default true,
  by_uid      uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.smm_access enable row level security;
revoke all on table public.smm_access from public, anon, authenticated;

-- the e-mail address of the person who asks, as the sign-in proved it
create or replace function public._smm_email() returns text language plpgsql stable security definer set search_path = public as $$
declare e text;
begin
  if auth.uid() is null then return null; end if;
  begin select lower(u.email) into e from auth.users u where u.id = auth.uid(); exception when others then e := null; end;
  if coalesce(e, '') = '' then begin e := lower(public._lc26_email()); exception when others then e := null; end; end if;
  return nullif(e, '');
end $$;
revoke all on function public._smm_email() from public, anon, authenticated;

-- what somebody is in the tool: 'admin', 'given', 'partner', 'business' or nothing. An address that was stopped by hand stays stopped.
create or replace function public._smm_tool(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a record; n text;
begin
  if coalesce(p_email, '') = '' then return '{}'::jsonb; end if;
  select * into a from public.smm_access where email = lower(p_email);
  if a.email is not null then return case when a.active then jsonb_build_object('how', 'given', 'name', a.name) else '{}'::jsonb end; end if;
  begin
    execute 'select name from public.lc151_partners where active and lower(email) = $1 limit 1' into n using lower(p_email);
    if n is not null then return jsonb_build_object('how', 'partner', 'name', n); end if;
  exception when undefined_table or undefined_column then null; end;
  begin
    execute 'select coalesce(m.email, '''') from public.lc7_members m where lower(m.email) = $1 and m.account_type = ''business'' and not coalesce(m.banned, false) limit 1' into n using lower(p_email);
    if n is not null then return jsonb_build_object('how', 'business', 'name', ''); end if;
  exception when undefined_table or undefined_column then null; end;
  return '{}'::jsonb;
end $$;
revoke all on function public._smm_tool(text) from public, anon, authenticated;

create or replace function public._smm_is_business() returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.admin_users where user_id = auth.uid()) then return true; end if;
  return public._smm_tool(public._smm_email()) <> '{}'::jsonb;
end $$;
revoke all on function public._smm_is_business() from public, anon, authenticated;

-- the role of one person in one workspace. The owner of the app: his own workspace, one he was added to, or one whose owner lets him in.
create or replace function public._smm_role_of(p_ws uuid, p_uid uuid) returns text language sql stable security definer set search_path = public as $$
  select case
    when p_uid is null then null
    when m.role is not null and (w.closed_at is null or a.user_id is not null) then m.role
    when a.user_id is not null and (w.kind = 'owner' or coalesce(w.settings ->> 'support_access', '') = 'true') then 'owner'
  end
  from public.smm_workspaces w
  left join public.smm_members m on m.workspace_id = w.id and m.user_id = p_uid
  left join public.admin_users a on a.user_id = p_uid
  where w.id = p_ws
$$;
revoke all on function public._smm_role_of(uuid, uuid) from public, anon, authenticated;
do $$ begin grant execute on function public._smm_role_of(uuid, uuid) to service_role; exception when undefined_object then null; end $$;
create or replace function public._smm_role(p_ws uuid) returns text language sql stable security definer set search_path = public as $$
  select public._smm_role_of(p_ws, auth.uid())
$$;
revoke all on function public._smm_role(uuid) from public, anon, authenticated;

create or replace function public.smm_bootstrap() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); adm boolean; ws uuid; biz boolean; nm text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'sign_in'); end if;
  adm := exists (select 1 from public.admin_users where user_id = uid);
  biz := public._smm_is_business();
  if adm and not exists (select 1 from public.smm_workspaces where kind = 'owner') then
    insert into public.smm_workspaces (name, kind, created_by, settings) values ('Lanckriet Chess', 'owner', uid,
      jsonb_build_object('roadmap_link', 'https://lanckrietchesstrainerhub.vercel.app/app.html#roadmap', 'offer_link', 'https://lanckrietchesstrainerhub.vercel.app/buy/pro')) returning id into ws;
    insert into public.smm_members values (ws, uid, 'owner') on conflict do nothing;
    perform public._smm_defaults(ws);
  elsif not adm and biz and not exists (select 1 from public.smm_members where user_id = uid) then
    nm := nullif(trim(left(coalesce(public._smm_tool(public._smm_email()) ->> 'name', ''), 80)), '');
    insert into public.smm_workspaces (name, kind, created_by) values (coalesce(nm, 'My workspace'), 'partner', uid) returning id into ws;
    insert into public.smm_members values (ws, uid, 'owner');
    perform public._smm_defaults(ws);
  end if;
  return jsonb_build_object('ok', true, 'admin', adm, 'business', biz,
    'workspaces', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'kind', w.kind, 'role', public._smm_role(w.id)) order by w.kind, w.created_at)
      from public.smm_workspaces w where public._smm_role(w.id) is not null), '[]'::jsonb),
    'private', case when adm then (select count(*) from public.smm_workspaces w where public._smm_role(w.id) is null) else 0 end);
end $$;

-- a partner lets the owner of the app in, or closes the door again. Only somebody who is an owner of that workspace himself can do it.
create or replace function public.smm_support_access(p_ws uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.smm_members m join public.smm_workspaces w on w.id = m.workspace_id where m.workspace_id = p_ws and m.user_id = auth.uid() and m.role = 'owner' and w.kind <> 'owner' and w.closed_at is null) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  update public.smm_workspaces set settings = settings || jsonb_build_object('support_access', coalesce(p_on, false)) where id = p_ws;
  perform public._smm_log(p_ws, 'setting', null, case when p_on then 'Lanckriet Chess may help in this workspace' else 'Lanckriet Chess can no longer open this workspace' end, '{}'::jsonb);
  return jsonb_build_object('ok', true, 'on', coalesce(p_on, false));
end $$;

-- ---------------- the owner of the app: who has the tool ----------------
create or replace function public.smm_access_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare partners jsonb := '[]'::jsonb;
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  begin execute 'select coalesce(jsonb_agg(jsonb_build_object(''email'', lower(email), ''name'', name)), ''[]''::jsonb) from public.lc151_partners where active and coalesce(email, '''') <> ''''' into partners; exception when undefined_table then null; end;
  return jsonb_build_object('ok', true, 'people', coalesce((
    select jsonb_agg(jsonb_build_object('email', x.email, 'name', x.name, 'how', x.how, 'active', x.active, 'signed_up', u.id is not null, 'last_seen', u.last_sign_in_at,
        'workspace', w.id is not null, 'open', w.id is not null and w.closed_at is null, 'lets_you_in', coalesce(w.settings ->> 'support_access', '') = 'true',
        'accounts', coalesce((select jsonb_agg(c.platform order by c.platform) from public.smm_accounts c where c.workspace_id = w.id and c.status = 'connected'), '[]'::jsonb)) order by x.active desc, x.name, x.email)
    from (
      select s.email, coalesce(nullif(s.name, ''), p.name, '') as name, case when p.email is not null then 'partner' else 'given' end as how, s.active
        from public.smm_access s left join (select e ->> 'email' as email, e ->> 'name' as name from jsonb_array_elements(partners) e) p on p.email = s.email
      union all
      select e ->> 'email', coalesce(e ->> 'name', ''), 'partner', true from jsonb_array_elements(partners) e where not exists (select 1 from public.smm_access s where s.email = e ->> 'email')
    ) x
    left join lateral (select id, last_sign_in_at from auth.users where lower(email) = x.email limit 1) u on true
    left join lateral (select ws.* from public.smm_members m join public.smm_workspaces ws on ws.id = m.workspace_id where m.user_id = u.id and m.role = 'owner' and ws.kind <> 'owner' order by ws.created_at limit 1) w on true), '[]'::jsonb));
end $$;

create or replace function public.smm_access_set(p_email text, p_name text, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); u uuid; ids uuid[];
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if length(e) > 200 or e !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  insert into public.smm_access (email, name, active, by_uid) values (e, trim(left(coalesce(p_name, ''), 80)), coalesce(p_on, true), auth.uid())
    on conflict (email) do update set active = excluded.active, name = coalesce(nullif(excluded.name, ''), smm_access.name), by_uid = excluded.by_uid, updated_at = now();
  select id into u from auth.users where lower(email) = e limit 1;
  if u is not null and not exists (select 1 from public.admin_users where user_id = u) then
    select array_agg(w.id) into ids from public.smm_members m join public.smm_workspaces w on w.id = m.workspace_id where m.user_id = u and m.role = 'owner' and w.kind <> 'owner';
    if coalesce(p_on, true) then
      update public.smm_workspaces set closed_at = null where id = any (ids) and closed_at is not null;
      update public.smm_accounts set status = 'connected', last_error = null, updated_at = now() where workspace_id = any (ids) and status = 'pending' and last_error = 'Access is off.';
    else
      update public.smm_workspaces set closed_at = now() where id = any (ids) and closed_at is null;
      update public.smm_accounts set status = 'pending', last_error = 'Access is off.', updated_at = now() where workspace_id = any (ids) and status = 'connected';
    end if;
  end if;
  return jsonb_build_object('ok', true, 'email', e, 'on', coalesce(p_on, true), 'signed_up', u is not null);
end $$;

revoke all on function public.smm_support_access(uuid, boolean), public.smm_access_list(), public.smm_access_set(text, text, boolean), public.smm_bootstrap() from public, anon;
grant execute on function public.smm_support_access(uuid, boolean), public.smm_access_list(), public.smm_access_set(text, text, boolean), public.smm_bootstrap() to authenticated;
