-- LC176 (build 9.129.0, 25 December 2026): the web address in one place, ready for lanckrietchess.com. Safe to run more than once; run after LC136.
-- Before, four functions wrote the Vercel address themselves. Now every link the database makes (the personal app link in a DM, the general link, the
-- onboarding links) asks public._lc_site(): the setting lc7_cfg 'app_url'. Changing the domain = one call of public.lc176_move('https://lanckrietchess.com')
-- (owner or the service role), also for the links in the Social Media Manager and the trigger words. The old address keeps working: links that are out stay good.
-- Test: python3 tests/lc176_sql.test.py

create or replace function public._lc_site() returns text language sql stable security definer set search_path = public as $$
  select coalesce((select rtrim(v #>> '{}', '/') from public.lc7_cfg where k = 'app_url' and (v #>> '{}') ~ '^https://[a-z0-9.-]+/?$'), 'https://lanckrietchesstrainerhub.vercel.app') $$;
revoke all on function public._lc_site() from public, anon, authenticated;

create or replace function public._lc126_url(p_tok text, p_u text, p_s text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/app.html?' || case when coalesce(p_u, '') <> '' then 'u=' || p_u || '&site=' || coalesce(nullif(p_s, ''), 'chesscom') || '&' else '' end || 'src=inv&inv=' || p_tok $$;
create or replace function public._smm_general_link(p_platform text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/app.html?src=' || case p_platform when 'tiktok' then 'dm_tt' when 'facebook' then 'dm_fb' else 'dm_ig' end $$;
create or replace function public._lc136_url(p_token text, p_platform text, p_u text, p_s text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/?start=dm-onboarding&lead=' || p_token
    || '&platform=' || case when p_platform in ('facebook', 'messenger') then 'messenger' else 'instagram' end
    || case when coalesce(p_u, '') ~ '^[A-Za-z0-9_-]{2,30}$' then '&u=' || p_u || '&site=' || case when p_s = 'lichess' then 'lichess' else 'chesscom' end else '' end $$;
create or replace function public._lc136_general_url(p_source text) returns text language sql stable security definer set search_path = public as $$
  select public._lc_site() || '/?start=dm-onboarding&source=' || public._lc136_source(p_source) $$;
revoke all on function public._lc126_url(text, text, text), public._smm_general_link(text), public._lc136_url(text, text, text, text), public._lc136_general_url(text) from public, anon, authenticated;

-- the app asks once a day which address is ours (LC176: the old address then offers to take the progress along)
create or replace function public.lc176_site() returns jsonb language sql stable security definer set search_path = public as $$ select jsonb_build_object('ok', true, 'site', public._lc_site()) $$;
revoke all on function public.lc176_site() from public;
grant execute on function public.lc176_site() to anon, authenticated;

-- the switch: every link of ours to the new address, in one go. It answers what it changed; calling it again changes nothing.
create or replace function public.lc176_move(p_site text) returns jsonb language plpgsql security definer set search_path = public as $$
declare nw text := rtrim(lower(btrim(coalesce(p_site, ''))), '/'); old text := public._lc_site(); a int; b int;
  who text := coalesce(nullif(current_setting('role', true), 'none'), '');
begin
  -- a call through the app always carries a role; only the owner, the service role, or SQL on the database itself (no role at all) may move it
  if who not in ('', 'service_role', 'postgres') and not public.is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  if nw !~ '^https://(www\.)?lanckrietchess\.com$' and nw <> 'https://lanckrietchesstrainerhub.vercel.app' then return jsonb_build_object('ok', false, 'reason', 'not_ours'); end if;
  insert into public.lc7_cfg (k, v) values ('app_url', to_jsonb(nw || '/')) on conflict (k) do update set v = excluded.v;
  update public.smm_workspaces set settings = replace(settings::text, old, nw)::jsonb where old <> nw and settings::text like '%' || old || '%'; get diagnostics a = row_count;
  update public.lc129_triggers set link_href = replace(link_href, old, nw) where old <> nw and link_href like old || '%'; get diagnostics b = row_count;
  return jsonb_build_object('ok', true, 'was', old, 'site', nw, 'workspaces', a, 'words', b);
end $$;
revoke all on function public.lc176_move(text) from public, anon;
grant execute on function public.lc176_move(text) to authenticated, service_role;
