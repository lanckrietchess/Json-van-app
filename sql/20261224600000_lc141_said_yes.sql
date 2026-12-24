-- LC141b (9.126.0, asked by Kyenzo on 24 Dec 2026: "maak het zichtbaar, mooi en luxueus"). Games stay on by default (shown without a name).
-- To show somebody's WORDS (their feedback, a piece of the chat) the app asks once, with one tap: yes with my name / yes without my name / keep
-- it private. The answer itself is kept here (`said`), because a switch that is on by default is not a valid yes in the EU.
--   * lc141_consent.said: {"feedback": "name|anon|no", "conversation": "name|anon|no"}
--   * the feedback of the older form counts as "may be shown" (quote_ok) only after such a yes, and no longer when the person takes it back:
--     every row without a trigger becomes trigger 'form', so the Content Studio (lc150_queue) asks for quote_ok, as for the in-app question.
-- Safe to run more than once. Run after 20261219100000_lc151_partners_split.sql.

alter table public.lc141_consent add column if not exists said jsonb not null default '{}'::jsonb;

create or replace function public._lc141_said(p jsonb) returns jsonb language sql immutable set search_path = public as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from jsonb_each(case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end)
  where key in ('feedback', 'conversation') and jsonb_typeof(value) = 'string' and (value #>> '{}') in ('name', 'anon', 'no') $$;

create or replace function public._lc141_row(c public.lc141_consent) returns jsonb language sql immutable as $$
  select jsonb_build_object('master', c.master, 'username', c.username, 'dm_name', c.dm_name, 'game', c.game,
    'conversation', c.conversation, 'feedback', c.feedback, 'changed', c.changed, 'said', c.said, 'at', c.updated_at) $$;

-- may this person's written feedback be shown? only with their own yes, and only while the switches are on
create or replace function public._lc141_words_ok(c public.lc141_consent) returns boolean language sql immutable as $$
  select coalesce(c.master and c.feedback and (c.said ->> 'feedback') in ('name', 'anon'), false) $$;

create or replace function public.lc141_consent_set(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.lc141_consent; tok text := null; sd jsonb;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if jsonb_typeof(coalesce(p, 'null'::jsonb)) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  sd := public._lc141_said(p -> 'said');
  insert into public.lc141_consent as k (device, uid, token, master, username, dm_name, game, conversation, feedback, changed, said, updated_at)
  values (p_device, auth.uid(), tok,
    coalesce((p ->> 'master')::boolean, true), coalesce((p ->> 'username')::boolean, false), coalesce((p ->> 'dm_name')::boolean, false),
    coalesce((p ->> 'game')::boolean, true), coalesce((p ->> 'conversation')::boolean, true), coalesce((p ->> 'feedback')::boolean, true),
    coalesce((p ->> 'changed')::boolean, true), sd, now())
  on conflict (device) do update set
    uid = coalesce(auth.uid(), k.uid), token = coalesce(tok, k.token),
    master = coalesce((p ->> 'master')::boolean, k.master), username = coalesce((p ->> 'username')::boolean, k.username),
    dm_name = coalesce((p ->> 'dm_name')::boolean, k.dm_name), game = coalesce((p ->> 'game')::boolean, k.game),
    conversation = coalesce((p ->> 'conversation')::boolean, k.conversation), feedback = coalesce((p ->> 'feedback')::boolean, k.feedback),
    changed = k.changed or coalesce((p ->> 'changed')::boolean, true), said = k.said || sd, updated_at = now()
  returning * into c;
  update public.lc141_feedback f set quote_ok = public._lc141_words_ok(c)
    where f.device = p_device and f.trigger = 'form' and f.quote_ok is distinct from public._lc141_words_ok(c);
  return jsonb_build_object('ok', true) || public._lc141_row(c);
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

-- the older form: its rows say where they come from, and start with the answer the person gave before
create or replace function public.lc141_feedback_add(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tok text := null; n int; f text; g text; h text; r text; rt int; c public.lc141_consent;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  select count(*) into n from public.lc141_feedback where device = p_device and created_at > now() - interval '1 day';
  if n >= 5 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  f := nullif(btrim(left(coalesce(p ->> 'improve', ''), 2000)), ''); g := nullif(btrim(left(coalesce(p ->> 'content', ''), 2000)), '');
  h := nullif(btrim(left(coalesce(p ->> 'help', ''), 2000)), ''); r := nullif(btrim(left(coalesce(p ->> 'praise', ''), 2000)), '');
  rt := case when (p ->> 'rating') ~ '^[1-5]$' then (p ->> 'rating')::int end;
  if f is null and g is null and h is null and r is null and rt is null then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  select * into c from public.lc141_consent where device = p_device;
  insert into public.lc141_feedback(device, uid, token, improve, content, help, praise, rating, trigger, quote_ok)
    values (p_device, auth.uid(), tok, f, g, h, r, rt, 'form', public._lc141_words_ok(c));
  return jsonb_build_object('ok', true);
end $$;

update public.lc141_feedback f set trigger = 'form',
  quote_ok = coalesce((select public._lc141_words_ok(k) from public.lc141_consent k where k.device = f.device), false)
where f.trigger is null;

create or replace function public.lc141_admin(p_days int) returns jsonb language plpgsql security definer set search_path = public as $$
declare d int := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc141_cfg(),
    'totals', (select jsonb_build_object('people', count(*), 'master', count(*) filter (where master), 'username', count(*) filter (where master and username),
        'dm_name', count(*) filter (where master and dm_name), 'game', count(*) filter (where master and game),
        'conversation', count(*) filter (where master and conversation and said ->> 'conversation' in ('name', 'anon')),
        'feedback', count(*) filter (where master and feedback and said ->> 'feedback' in ('name', 'anon')))
      from public.lc141_consent),
    'thanks_sent', (select count(*) from public.lc126_invites where thanks_at > now() - make_interval(days => d)),
    'people', coalesce((select jsonb_agg(x order by x ->> 'at' desc) from (
        select public._lc141_row(c) || jsonb_build_object('who', coalesce(nullif(i.name, ''), nullif(i.username, ''), 'device ' || left(c.device, 6)),
          'chess', i.username, 'email', u.email) as x
        from public.lc141_consent c left join public.lc126_invites i on i.token = c.token left join auth.users u on u.id = c.uid
        order by c.updated_at desc limit 300) q), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(x order by (x ->> 'at') desc) from (
        select jsonb_build_object('id', f.id, 'at', f.created_at, 'improve', f.improve, 'content', f.content, 'help', f.help, 'praise', f.praise, 'rating', f.rating,
          'who', coalesce(nullif(i.name, ''), nullif(i.username, ''), u.email, 'device ' || left(f.device, 6)),
          'praise_ok', f.quote_ok and coalesce((select k.master from public.lc141_consent k where k.device = f.device), false)) as x
        from public.lc141_feedback f left join public.lc126_invites i on i.token = f.token left join auth.users u on u.id = f.uid
        where f.created_at > now() - make_interval(days => d) order by f.created_at desc limit 300) q), '[]'::jsonb));
end $$;

revoke all on function public._lc141_said(jsonb), public._lc141_row(public.lc141_consent), public._lc141_words_ok(public.lc141_consent) from public, anon, authenticated;
revoke all on function public.lc141_admin(int) from public, anon;
grant execute on function public.lc141_admin(int) to authenticated;
grant execute on function public.lc141_consent_set(text, text, jsonb), public.lc141_feedback_add(text, text, jsonb) to anon, authenticated;
