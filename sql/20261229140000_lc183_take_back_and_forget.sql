-- LC183 (9.130.0, 25 Dec 2026): what the reviewers of Meta try out in an inbox, and what the privacy law asks (asked by Kyenzo on 24 Dec 2026).
--   1. somebody takes a message back in Instagram or Messenger ("unsend"): the words go away here too, also in the log, in the chat that went along into the app
--      and in the invite. Meta sends the id of that message (functions/social/smm.js -> _smm_unsend)
--   2. the coach takes one message out of the app (smm_message_remove). It stays in Instagram: apps cannot take a message back there
--   3. somebody edits a message: the new words replace the old ones (_smm_msg_edit)
--   4. somebody wants to be forgotten: smm_lead_forget empties everything we know about that person in this workspace (words, name, notes, tags, rating).
--      The rows stay as empty marks, so the numbers of past weeks do not change. A new message from them starts a new, empty lead
-- The rows are emptied, never taken out of the tables: a synced conversation can then not bring the words back (its id is still known).

alter table public.smm_messages add column if not exists unsent_at timestamptz;
alter table public.smm_messages add column if not exists removed_at timestamptz;
alter table public.smm_messages add column if not exists edited_at timestamptz;

-- the same words in the other places the app keeps them. p_new = '' (taken back) or the edited words
create or replace function public._smm_same_words(p_lead uuid, p_body text, p_new text) returns void language plpgsql security definer set search_path = public as $$
declare b text := coalesce(p_body, ''); n int := char_length(coalesce(p_body, '')); w text := coalesce(nullif(p_new, ''), '(message taken back)'); i record;
begin
  if char_length(btrim(b)) < 2 then return; end if;
  update public.smm_log set detail = regexp_replace(detail, ':.*$', '') || ': ' || left(w, 120)
    where lead_id = p_lead and kind = 'trigger' and detail ~ '^(DM|Messenger|Story reply): ' and right(detail, char_length(left(b, 120))) = left(b, 120);
  for i in select token, claimed_uid, context from public.lc126_invites where lead_id = p_lead loop
    if jsonb_typeof(i.context) = 'array' and jsonb_array_length(i.context) > 0 then
      update public.lc126_invites set context = (select coalesce(jsonb_agg(case when e ->> 'body' = b then e || jsonb_build_object('body', w) else e end order by o), '[]'::jsonb) from jsonb_array_elements(i.context) with ordinality x(e, o)) where token = i.token;
    end if;
    update public.lc129_guest set body = left(body, char_length(body) - n) || w where token = i.token and kind = 'import' and char_length(body) between n and n + 20 and right(body, n) = b;
    if i.claimed_uid is not null then
      update public.lc72_msgs set body = left(body, char_length(body) - n) || w where user_id = i.claimed_uid and kind = 'import' and char_length(body) between n and n + 20 and right(body, n) = b;
    end if;
  end loop;
end $$;

create or replace function public._smm_unsend(p_ws uuid, p_mid text) returns uuid language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if coalesce(p_mid, '') = '' then return null; end if;
  select id, lead_id, body into m from public.smm_messages where workspace_id = p_ws and ext_id = p_mid and unsent_at is null for update;
  if not found then return null; end if;
  update public.smm_messages set body = '', unsent_at = now() where id = m.id;
  perform public._smm_same_words(m.lead_id, m.body, '');
  -- a waiting reply was an answer to words that are gone: the coach looks again
  update public.smm_drafts set status = 'discarded', done_at = now() where lead_id = m.lead_id and status = 'pending' and kind in ('reply', 'opener_reply') and created_at > (select at from public.smm_messages where id = m.id);
  perform public._smm_log(p_ws, 'trigger', m.lead_id, 'They took a message back: its text is gone here too', '{}'::jsonb);
  return m.lead_id;
end $$;

create or replace function public._smm_msg_edit(p_ws uuid, p_mid text, p_text text) returns uuid language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if coalesce(p_mid, '') = '' or coalesce(p_text, '') = '' then return null; end if;
  select id, lead_id, body into m from public.smm_messages where workspace_id = p_ws and ext_id = p_mid and unsent_at is null and removed_at is null for update;
  if not found or m.body = left(p_text, 4000) then return null; end if;
  update public.smm_messages set body = left(p_text, 4000), edited_at = now() where id = m.id;
  perform public._smm_same_words(m.lead_id, m.body, left(p_text, 1990));
  return m.lead_id;
end $$;

-- one message out of the app, by the coach (editor or owner of the workspace)
create or replace function public.smm_message_remove(p_ws uuid, p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare m record;
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  select id, lead_id, body, removed_at, unsent_at into m from public.smm_messages where id = p_id and workspace_id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if m.removed_at is null and m.unsent_at is null then
    update public.smm_messages set body = '', removed_at = now() where id = m.id;
    perform public._smm_same_words(m.lead_id, m.body, '');
  end if;
  return jsonb_build_object('ok', true, 'lead', m.lead_id);
end $$;

-- somebody asks to be forgotten: everything about that person in this workspace is emptied. The app account of a member is not touched
-- (that one has its own button on Account, LC164)
create or replace function public.smm_lead_forget(p_ws uuid, p_lead uuid, p_confirm boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare l record; n int; w text := '(removed on request)';
begin
  if not public._smm_can(p_ws, 'editor') then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  if not coalesce(p_confirm, false) then return jsonb_build_object('ok', false, 'error', 'confirm'); end if;
  select id, handle, display_name into l from public.smm_leads where id = p_lead and workspace_id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.smm_messages set body = '', removed_at = coalesce(removed_at, now()) where lead_id = p_lead;
  get diagnostics n = row_count;
  update public.smm_drafts set body = '', reason = '', status = case when status = 'pending' then 'discarded' else status end, done_at = coalesce(done_at, now()) where lead_id = p_lead;
  update public.smm_log set detail = w, meta = '{}'::jsonb where lead_id = p_lead;
  update public.smm_interactions set body = '', permalink = '' where lead_id = p_lead;
  update public.lc129_guest set body = w where kind = 'import' and token in (select token from public.lc126_invites where lead_id = p_lead);
  update public.lc126_invites set name = '', username = '', context = '[]'::jsonb where lead_id = p_lead;
  update public.smm_leads set handle = 'removed-' || left(id::text, 8), ext_user_id = 'removed:' || id::text, display_name = '', notes = '', tags = '{}', intents = '{}', app_email = null, ref_comment = null,
    elo = null, elo_band = null, struggles = '{}', struggle_summary = null, ai_tags = null, queue_state = 'trashed', queue_opener = null, pinned = false, pinned_reason = '', timer_for = null, updated_at = now()
    where id = p_lead;
  perform public._smm_log(p_ws, 'setting', null, 'One person was removed on request (' || n || ' messages emptied)', '{}'::jsonb);
  return jsonb_build_object('ok', true, 'messages', n);
end $$;

-- the chat says what happened to a message
create or replace function public.smm_lead_get(p_ws uuid, p_lead uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public._smm_can(p_ws) then return jsonb_build_object('ok', false, 'error', 'not_allowed'); end if;
  return jsonb_build_object('ok', true,
    'lead', (select to_jsonb(l) - 'workspace_id' from public.smm_leads l where l.id = p_lead and l.workspace_id = p_ws),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'dir', dir, 'body', body, 'at', at, 'automated', automated, 'stage', stage, 'variant', variant, 'sent_by', sent_by, 'origin', origin)
      || case when unsent_at is not null then jsonb_build_object('unsent', true) else '{}'::jsonb end || case when removed_at is not null then jsonb_build_object('removed', true) else '{}'::jsonb end
      || case when edited_at is not null then jsonb_build_object('edited', true) else '{}'::jsonb end order by at) from public.smm_messages where lead_id = p_lead and workspace_id = p_ws), '[]'::jsonb),
    'drafts', coalesce((select jsonb_agg(to_jsonb(d) - 'workspace_id' order by d.created_at desc) from public.smm_drafts d where d.lead_id = p_lead and d.workspace_id = p_ws), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('from', from_stage, 'to', to_stage, 'outcome', outcome, 'at', at) order by at) from public.smm_stage_hist where lead_id = p_lead), '[]'::jsonb));
end $$;

revoke all on function public._smm_same_words(uuid, text, text), public._smm_unsend(uuid, text), public._smm_msg_edit(uuid, text, text) from public, anon, authenticated;
grant execute on function public._smm_unsend(uuid, text), public._smm_msg_edit(uuid, text, text) to service_role;
revoke all on function public.smm_message_remove(uuid, bigint), public.smm_lead_forget(uuid, uuid, boolean), public.smm_lead_get(uuid, uuid) from public, anon;
grant execute on function public.smm_message_remove(uuid, bigint), public.smm_lead_forget(uuid, uuid, boolean), public.smm_lead_get(uuid, uuid) to authenticated, service_role;
