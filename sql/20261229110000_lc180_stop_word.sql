-- LC180 (9.130.0): "stop" means stop. Whoever writes only that in Instagram or Messenger (stop, unsubscribe, "stop messaging me", "geen berichten meer" ...)
-- gets the tag opt_out: no automatic answer, no follow-up, no draft and no bulk update any more (the bulk update knew the tag already). Only somebody who types a
-- message himself can still answer. "Start" switches it on again. Meta asks for this, and it is the decent thing to do. Run after LC122e and LC132.
-- Tests: node tests/smm.test.mjs. Nothing is removed: waiting drafts are set aside (status discarded).

-- pure: is this whole message a wish to be left alone? A sentence about chess with "stop" in it ("how do I stop blundering?") is not.
create or replace function public._smm_is_stop(p text) returns boolean language sql immutable as $$
  select regexp_replace(lower(trim(coalesce(p, ''))), '[[:space:].!?,]+$', '') ~
    '^((please|pls|ok|okay|hey|hi)[ ,]+)?(stop|stop it|unsubscribe|opt out|opt-out|stop (messaging|texting|writing|contacting|dming|sending) me|stop (sending|with) (me )?(messages|dms|these messages)|(please )?(do not|don''?t|dont) (message|text|contact|dm|write) me( again| anymore)?|leave me alone|no more (messages|dms)|remove me|stoppen|afmelden|uitschrijven|stop (met|aub|alsjeblieft)( .{0,20})?|geen berichten meer|laat me met rust|stuur me niets meer)([ ,]+(please|pls|aub|alsjeblieft|thanks|thank you|bedankt))?$'
$$;
create or replace function public._smm_is_start(p text) returns boolean language sql immutable as $$
  select regexp_replace(lower(trim(coalesce(p, ''))), '[[:space:].!?,]+$', '') ~ '^(start|subscribe|opt in|opt-in)$'
$$;

create or replace function public._smm_tg_stop() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.dir <> 'in' then return null; end if;
  if public._smm_is_stop(new.body) then
    update public.smm_leads set tags = array_append(coalesce(tags, '{}'), 'opt_out'), updated_at = now() where id = new.lead_id and not ('opt_out' = any(coalesce(tags, '{}')));
    if found then
      update public.smm_drafts set status = 'discarded' where lead_id = new.lead_id and status = 'pending';
      perform public._smm_log(new.workspace_id, 'tag', new.lead_id, 'Asked us to stop: no automatic messages or drafts any more', '{}'::jsonb);
    end if;
  elsif public._smm_is_start(new.body) then
    update public.smm_leads set tags = array_remove(coalesce(tags, '{}'), 'opt_out'), updated_at = now() where id = new.lead_id and 'opt_out' = any(coalesce(tags, '{}'));
    if found then perform public._smm_log(new.workspace_id, 'tag', new.lead_id, 'Wrote start: messages are welcome again', '{}'::jsonb); end if;
  end if;
  return null;
end $$;
create or replace trigger smm_msg_zzz_stop after insert on public.smm_messages for each row execute function public._smm_tg_stop();   -- after smm_msg_zz_*: a draft that one of those made for this very message is set aside too

create or replace function public._smm_draft(p_ws uuid, p_lead uuid, p_kind text, p_text text, p_reason text, p_test uuid, p_variant text) returns uuid language plpgsql security definer set search_path = public as $$
declare did uuid;
begin
  -- 9.130.0: they asked us to stop: no automatic text any more, also not as a draft. What Kyenzo or a partner types himself still works
  if p_reason is distinct from 'Written in the inbox' and exists (select 1 from public.smm_leads l where l.id = p_lead and 'opt_out' = any(coalesce(l.tags, '{}'))) then return null; end if;
  -- one pending draft of a kind per lead: a newer one replaces the old text
  select id into did from public.smm_drafts where workspace_id = p_ws and lead_id = p_lead and kind = p_kind and status = 'pending' limit 1;
  if did is null then
    insert into public.smm_drafts (workspace_id, lead_id, kind, body, reason, stage, abtest_id, variant)
      values (p_ws, p_lead, p_kind, public._smm_fill(p_ws, p_lead, p_text), left(coalesce(p_reason, ''), 200), (select stage from public.smm_leads where id = p_lead), p_test, p_variant) returning id into did;
    perform public._smm_log(p_ws, 'draft', p_lead, initcap(replace(p_kind, '_', ' ')) || ' draft: ' || coalesce(p_reason, ''), jsonb_build_object('draft', did, 'variant', p_variant));
  else
    update public.smm_drafts set body = public._smm_fill(p_ws, p_lead, p_text), reason = left(coalesce(p_reason, ''), 200), abtest_id = p_test, variant = p_variant, created_at = now() where id = did;
  end if;
  return did;
end $$;

create or replace function public._smm_guard(p_ws uuid, p_kind text, p_lead uuid) returns text language plpgsql stable security definer set search_path = public as $$
declare a record; s jsonb; cd int; cap int; tot int; burst int;
begin
  select * into a from public.smm_automations where workspace_id = p_ws and kind = p_kind;
  if not found or not a.enabled then return 'off'; end if;
  if exists (select 1 from public.smm_leads l where l.id = p_lead and 'opt_out' = any(coalesce(l.tags, '{}'))) then return 'opt_out'; end if;   -- 9.130.0
  select settings into s from public.smm_workspaces where id = p_ws;
  cd := coalesce((a.config->>'cooldown_hours')::int, 72); cap := coalesce((a.config->>'daily_cap')::int, 60);
  tot := coalesce((s->>'daily_cap_total')::int, 150); burst := coalesce((s->>'burst_per_minute')::int, 8);
  if exists (select 1 from public.smm_log where workspace_id = p_ws and lead_id = p_lead and kind in ('sent', 'would_send') and meta->>'auto' = p_kind and at > now() - make_interval(hours => cd)) then return 'cooldown'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind in ('sent', 'would_send') and meta->>'auto' = p_kind and at > date_trunc('day', now())) >= cap then return 'daily_cap'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind = 'sent' and at > date_trunc('day', now())) >= tot then return 'daily_cap_total'; end if;
  if (select count(*) from public.smm_log where workspace_id = p_ws and kind = 'sent' and at > now() - interval '1 minute') >= burst then return 'burst'; end if;
  return 'ok';
end $$;

-- whoever asked before today
update public.smm_leads l set tags = array_append(coalesce(l.tags, '{}'), 'opt_out'), updated_at = now()
  where not ('opt_out' = any(coalesce(l.tags, '{}'))) and exists (select 1 from public.smm_messages m where m.lead_id = l.id and m.dir = 'in' and public._smm_is_stop(m.body));

do $$ declare f text; begin
  foreach f in array array['_smm_is_stop(text)', '_smm_is_start(text)', '_smm_tg_stop()', '_smm_draft(uuid, uuid, text, text, text, uuid, text)', '_smm_guard(uuid, text, uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;

-- the last function that runs with the owner's rights and had no fixed search path (found by Supabase's own security check on 25 Dec 2026)
do $x$ begin alter function public.lc_direct_is_admin() set search_path = public; exception when undefined_function then null; end $x$;
