-- 9.106.0 (LC141): "Kyenzo can use my games in his content" + the thank-you / feedback message.
-- 1. lc141_consent: one row per device (and the account once signed in): the master switch and five parts.
--    Defaults (asked by Kyenzo, 13 Dec 2026): master on, username off, DM name off, game on, conversation on, feedback on.
-- 2. lc141_feedback: what to improve, what content they want, where they want more help, what they like.
-- 3. lc141_tick (pg_cron every 10 minutes): ONE thank-you message per DM-funnel person after the sale step
--    (Pro tapped or the book / free choice made, 10 minutes ago; or the offer seen 24 hours ago), never twice,
--    held while Kyenzo or the person wrote in the last 5 minutes. Settings in lc129_cfg.settings.lc141.

create table if not exists public.lc141_consent (
  device text primary key check (device ~ '^[A-Za-z0-9_-]{8,64}$'),
  uid uuid,
  token text,
  master boolean not null default true,
  username boolean not null default false,
  dm_name boolean not null default false,
  game boolean not null default true,
  conversation boolean not null default true,
  feedback boolean not null default true,
  changed boolean not null default false,
  updated_at timestamptz not null default now());
create index if not exists lc141_consent_uid on public.lc141_consent(uid);
alter table public.lc141_consent enable row level security;

create table if not exists public.lc141_feedback (
  id bigserial primary key,
  device text,
  uid uuid,
  token text,
  improve text check (char_length(improve) <= 2000),
  content text check (char_length(content) <= 2000),
  help text check (char_length(help) <= 2000),
  praise text check (char_length(praise) <= 2000),
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now());
create index if not exists lc141_feedback_dev on public.lc141_feedback(device, created_at desc);
alter table public.lc141_feedback enable row level security;

alter table public.lc126_invites add column if not exists thanks_at timestamptz;

alter table public.lc129_guest drop constraint if exists lc129_guest_kind_check;
alter table public.lc129_guest add constraint lc129_guest_kind_check check (kind in ('chat', 'welcome', 'feedback', 'pro', 'trigger', 'owner', 'checkin', 'downsell', 'import', 'schedule', 'offer', 'choice', 'nudge', 'thanks'));

create or replace function public._lc141_cfg() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'on', true,
    'thanks_body', 'Thank you for being here, {name}. One of my students gained 630 Elo in 6 weeks, so I trust my systems and the way I teach. What I need most right now is proof that the app works as well, and your honest feedback. Could you use the app as much as you can and then tell me: what should I improve, what do you want content on, where do you want more help in the app, and which features or resources you like? That would mean the world to me. I may also do giveaways for the best results, the best feedback and the kindest words about the app.',
    'thanks_label', 'Give my feedback',
    'thanks_href', '#feedback')
  || coalesce((select settings -> 'lc141' from public.lc129_cfg where id = 1), '{}'::jsonb) $$;

create or replace function public._lc141_row(c public.lc141_consent) returns jsonb language sql immutable as $$
  select jsonb_build_object('master', c.master, 'username', c.username, 'dm_name', c.dm_name, 'game', c.game,
    'conversation', c.conversation, 'feedback', c.feedback, 'changed', c.changed, 'at', c.updated_at) $$;

-- the person (anon, by device; the account and the invite are linked when known)
create or replace function public.lc141_consent_get(p_device text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.lc141_consent;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  select * into c from public.lc141_consent where device = p_device;
  if not found and auth.uid() is not null then select * into c from public.lc141_consent where uid = auth.uid() order by updated_at desc limit 1; end if;
  if c.device is null then return jsonb_build_object('ok', true, 'saved', false); end if;
  return jsonb_build_object('ok', true, 'saved', true) || public._lc141_row(c);
end $$;

create or replace function public.lc141_consent_set(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.lc141_consent; tok text := null;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  if jsonb_typeof(coalesce(p, 'null'::jsonb)) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  insert into public.lc141_consent as k (device, uid, token, master, username, dm_name, game, conversation, feedback, changed, updated_at)
  values (p_device, auth.uid(), tok,
    coalesce((p ->> 'master')::boolean, true), coalesce((p ->> 'username')::boolean, false), coalesce((p ->> 'dm_name')::boolean, false),
    coalesce((p ->> 'game')::boolean, true), coalesce((p ->> 'conversation')::boolean, true), coalesce((p ->> 'feedback')::boolean, true),
    coalesce((p ->> 'changed')::boolean, true), now())
  on conflict (device) do update set
    uid = coalesce(auth.uid(), k.uid), token = coalesce(tok, k.token),
    master = coalesce((p ->> 'master')::boolean, k.master), username = coalesce((p ->> 'username')::boolean, k.username),
    dm_name = coalesce((p ->> 'dm_name')::boolean, k.dm_name), game = coalesce((p ->> 'game')::boolean, k.game),
    conversation = coalesce((p ->> 'conversation')::boolean, k.conversation), feedback = coalesce((p ->> 'feedback')::boolean, k.feedback),
    changed = k.changed or coalesce((p ->> 'changed')::boolean, true), updated_at = now()
  returning * into c;
  return jsonb_build_object('ok', true) || public._lc141_row(c);
exception when invalid_text_representation then return jsonb_build_object('ok', false, 'error', 'bad_input');
end $$;

create or replace function public.lc141_feedback_add(p_device text, p_token text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare tok text := null; n int; f text; g text; h text; r text; rt int;
begin
  if coalesce(p_device, '') !~ '^[A-Za-z0-9_-]{8,64}$' then return jsonb_build_object('ok', false, 'error', 'bad_device'); end if;
  select count(*) into n from public.lc141_feedback where device = p_device and created_at > now() - interval '1 day';
  if n >= 5 then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  f := nullif(btrim(left(coalesce(p ->> 'improve', ''), 2000)), ''); g := nullif(btrim(left(coalesce(p ->> 'content', ''), 2000)), '');
  h := nullif(btrim(left(coalesce(p ->> 'help', ''), 2000)), ''); r := nullif(btrim(left(coalesce(p ->> 'praise', ''), 2000)), '');
  rt := case when (p ->> 'rating') ~ '^[1-5]$' then (p ->> 'rating')::int end;
  if f is null and g is null and h is null and r is null and rt is null then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if coalesce(p_token, '') ~ '^[A-Za-z0-9_-]{8,24}$' and exists (select 1 from public.lc126_invites where token = p_token) then tok := p_token; end if;
  insert into public.lc141_feedback(device, uid, token, improve, content, help, praise, rating) values (p_device, auth.uid(), tok, f, g, h, r, rt);
  return jsonb_build_object('ok', true);
end $$;

-- the thank-you message after the sale step
create or replace function public.lc141_tick() returns int language plpgsql security definer set search_path = public as $$
declare cfg jsonb := public._lc141_cfg(); v record; n int := 0;
begin
  if not coalesce((cfg ->> 'on')::boolean, true) then return 0; end if;
  for v in select i.* from public.lc126_invites i
    where i.thanks_at is null and i.offer_seen_at is not null and i.offer_seen_at > now() - interval '14 days'
      and (coalesce(i.choice_at, i.pro_click_at) < now() - interval '10 minutes' or i.offer_seen_at < now() - interval '24 hours')
      and not exists (select 1 from public.lc129_guest g where g.token = i.token and g.created_at > now() - interval '5 minutes')
    order by i.offer_seen_at limit 50
  loop
    update public.lc126_invites set thanks_at = now() where token = v.token and thanks_at is null;
    if found then
      perform public._lc129_deliver(v.token, 'thanks',
        replace(cfg ->> 'thanks_body', '{name}', coalesce(nullif(split_part(coalesce(v.name, ''), ' ', 1), ''), 'friend')),
        jsonb_build_object('href', cfg ->> 'thanks_href', 'label', cfg ->> 'thanks_label'), 'sent');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- owner
create or replace function public.lc141_cfg_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare cur jsonb; nxt jsonb;
begin
  perform public._lc_require_admin();
  if jsonb_typeof(coalesce(p, 'null'::jsonb)) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_input'); end if;
  if p ? 'thanks_body' and (char_length(p ->> 'thanks_body') not between 20 and 1900 or (p ->> 'thanks_body') ~* '(lifetime|for life|forever)') then
    return jsonb_build_object('ok', false, 'error', 'bad_text'); end if;
  if p ? 'thanks_href' and (p ->> 'thanks_href') !~ '^(#[a-z0-9-]{1,40}|/[A-Za-z0-9/_?=&.-]{0,120}|https://[^\s"<>]{4,250})$' then
    return jsonb_build_object('ok', false, 'error', 'bad_link'); end if;
  select coalesce(settings -> 'lc141', '{}'::jsonb) into cur from public.lc129_cfg where id = 1;
  nxt := coalesce(cur, '{}'::jsonb) || (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from jsonb_each(p) where key in ('on', 'thanks_body', 'thanks_label', 'thanks_href'));
  update public.lc129_cfg set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{lc141}', nxt) where id = 1;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_cfg'); end if;
  return jsonb_build_object('ok', true, 'cfg', public._lc141_cfg());
end $$;

create or replace function public.lc141_admin(p_days int) returns jsonb language plpgsql security definer set search_path = public as $$
declare d int := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'cfg', public._lc141_cfg(),
    'totals', (select jsonb_build_object('people', count(*), 'master', count(*) filter (where master), 'username', count(*) filter (where master and username),
        'dm_name', count(*) filter (where master and dm_name), 'game', count(*) filter (where master and game),
        'conversation', count(*) filter (where master and conversation), 'feedback', count(*) filter (where master and feedback))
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
          'praise_ok', coalesce((select k.master and k.feedback from public.lc141_consent k where k.device = f.device), false)) as x
        from public.lc141_feedback f left join public.lc126_invites i on i.token = f.token left join auth.users u on u.id = f.uid
        where f.created_at > now() - make_interval(days => d) order by f.created_at desc limit 300) q), '[]'::jsonb));
end $$;

revoke all on function public._lc141_cfg(), public._lc141_row(public.lc141_consent), public.lc141_tick() from public, anon, authenticated;
revoke all on function public.lc141_cfg_save(jsonb), public.lc141_admin(int) from public, anon;
grant execute on function public.lc141_cfg_save(jsonb), public.lc141_admin(int) to authenticated;
grant execute on function public.lc141_consent_get(text), public.lc141_consent_set(text, text, jsonb), public.lc141_feedback_add(text, text, jsonb) to anon, authenticated;

do $c$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'lc141-tick';
    perform cron.schedule('lc141-tick', '*/10 * * * *', 'select public.lc141_tick()');
  end if;
exception when others then raise notice 'lc141-tick not scheduled: %', sqlerrm;
end $c$;
