-- LC179 (9.130.0, asked by Kyenzo on 24 December 2026: "dat ik vanuit mijn app content kan posten en schedulen", for himself and for his partners): one video, every channel.
-- A concept of the Social Media Manager holds one video and what happens to it per channel. New: YouTube (yt), and a video the workspace uploads itself (video_path), in the private
-- bucket creator-content under ws/<workspace>/. The work is done by the function social (functions/social/content.js and youtube.js); the page reaches these rows only through here.
-- Nothing in this file removes data.
alter table public.smm_content add column if not exists yt jsonb not null default '{}'::jsonb;         -- {status: sending|scheduled|published|error|manual, at, video_id, permalink, note, error}
alter table public.smm_content add column if not exists video_path text not null default '';            -- ws/<workspace>/<uuid>.mp4, or empty
create index if not exists smm_content_due on public.smm_content (updated_at) where tt->>'status' in ('scheduled', 'processing') or yt->>'status' = 'scheduled';

create or replace function public.smm_content_save(p_ws uuid, p_item jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare cid uuid := nullif(p_item->>'id', '')::uuid; u text := trim(coalesce(p_item->>'video_url', '')); f text := trim(coalesce(p_item->>'video_path', ''));
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if u <> '' and u !~ '^https://' then return jsonb_build_object('ok', false, 'error', 'url'); end if;
  -- only a file of this workspace: somebody else's address is refused, whatever the page sends
  if f <> '' and f !~ ('^ws/' || p_ws::text || '/[0-9a-f-]{36}\.(mp4|mov|webm)$') then return jsonb_build_object('ok', false, 'error', 'file'); end if;
  if length(trim(coalesce(p_item->>'title', ''))) = 0 and length(trim(coalesce(p_item->>'caption', ''))) = 0 then return jsonb_build_object('ok', false, 'error', 'texts'); end if;
  if cid is null then
    insert into public.smm_content (workspace_id, title, caption, video_url, cover_url, library_id, video_path, created_by)
      values (p_ws, left(coalesce(p_item->>'title', ''), 120), left(coalesce(p_item->>'caption', ''), 2200), left(u, 1000), left(coalesce(p_item->>'cover_url', ''), 1000), nullif(left(coalesce(p_item->>'library_id', ''), 80), ''), f, auth.uid()) returning id into cid;
  else
    update public.smm_content set title = left(coalesce(p_item->>'title', ''), 120), caption = left(coalesce(p_item->>'caption', ''), 2200), video_url = left(u, 1000),
      cover_url = left(coalesce(p_item->>'cover_url', ''), 1000), library_id = nullif(left(coalesce(p_item->>'library_id', ''), 80), ''), video_path = case when p_item ? 'video_path' then f else video_path end, updated_at = now()
    where id = cid and workspace_id = p_ws;
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  end if;
  return jsonb_build_object('ok', true, 'id', cid);
end $$;

-- by hand: "I posted it" on a channel, or cancel a time that has not come (YouTube holds its own time: that one is stopped in YouTube Studio)
create or replace function public.smm_content_mark(p_ws uuid, p_id uuid, p_channel text, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if p_channel not in ('ig', 'tt', 'yt') or p_status not in ('manual', 'idle') then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p_channel = 'ig' then
    update public.smm_content set ig = case when p_status = 'idle' and ig->>'status' in ('scheduled', 'error', 'manual') then '{}'::jsonb when p_status = 'manual' then jsonb_build_object('status', 'manual', 'at', now()) else ig end, updated_at = now() where id = p_id and workspace_id = p_ws;
  elsif p_channel = 'yt' then
    update public.smm_content set yt = case when p_status = 'idle' and yt->>'status' in ('error', 'manual') then '{}'::jsonb when p_status = 'manual' then jsonb_build_object('status', 'manual', 'at', now()) else yt end, updated_at = now() where id = p_id and workspace_id = p_ws;
  else
    update public.smm_content set tt = case when p_status = 'manual' then jsonb_build_object('status', 'manual', 'at', now()) when tt->>'status' in ('sending', 'processing', 'published') then tt else '{}'::jsonb end, updated_at = now() where id = p_id and workspace_id = p_ws;
  end if;
  return jsonb_build_object('ok', found);
end $$;

do $g$ declare f text; begin
  foreach f in array array['public.smm_content_save(uuid, jsonb)', 'public.smm_content_mark(uuid, uuid, text, text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $g$;
