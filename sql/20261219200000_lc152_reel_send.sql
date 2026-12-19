-- LC152 (9.117.0): send the reel to the person it is about.
-- Kyenzo records a reel in the Creator Studio with someone's training schedule, result or feedback on the board (LC150). After the
-- take the app uploads it to the public bucket lc147-videos (owner-only writes, LC147) or takes his YouTube link, and this function
-- posts it with his note into that person's messages: the DM thread of their invite (lc126 / lc129, which moves to the coach chat
-- once they signed in), else the coach chat of their account (lc72_msgs). Refs are the Content Studio's: p:<who> (a schedule, who =
-- t:<invite token> or u:<uid>), u:<uid> (a result), f:<id> (a piece of feedback). Owner only. Every send is logged (lc152_reels), so
-- the Studio can show "reel sent" next to the person.

create table if not exists public.lc152_reels (
  id bigserial primary key,
  ref text not null,
  url text not null,
  sent_to text not null default 'none',
  at timestamptz not null default now());
create index if not exists lc152_reels_ref on public.lc152_reels(ref, at desc);
alter table public.lc152_reels enable row level security;
revoke all on public.lc152_reels from public, anon, authenticated;

create or replace function public.lc152_reel_send(p_ref text, p_url text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tok text; u uuid; b text; to_ text := 'none'; v_who text; cta jsonb;
begin
  perform public._lc_require_admin();
  if coalesce(p_url, '') !~ '^https://[A-Za-z0-9.-]+\.supabase\.co/storage/v1/object/public/lc147-videos/[A-Za-z0-9/_.-]{8,200}$'
     and coalesce(p_url, '') !~ '^https://(www\.)?(youtube\.com/(watch\?v=|live/|shorts/)|youtu\.be/)[A-Za-z0-9_-]{6,20}([?&][A-Za-z0-9_=&-]*)?$' then
    return jsonb_build_object('ok', false, 'error', 'bad_url'); end if;
  if coalesce(p_ref, '') !~ '^(p:[tu]:[A-Za-z0-9_-]{8,40}|p:u:[0-9a-f-]{36}|u:[0-9a-f-]{36}|f:[0-9]{1,18})$' then
    return jsonb_build_object('ok', false, 'error', 'bad_ref'); end if;
  if p_ref like 'p:%' then
    v_who := substr(p_ref, 3);
    select p.token, p.uid into tok, u from public.lc150_plans p where p.who = v_who order by p.at desc limit 1;
    if tok is null and u is null then
      if v_who like 't:%' then tok := substr(v_who, 3);
      elsif v_who ~ '^u:[0-9a-f-]{36}$' then u := substr(v_who, 3)::uuid; end if;
    end if;
  elsif p_ref like 'u:%' then u := substr(p_ref, 3)::uuid;
  else select f.token, f.uid into tok, u from public.lc141_feedback f where f.id = substr(p_ref, 3)::bigint;
  end if;
  b := left(regexp_replace(coalesce(p_note, ''), '[\u0001-\u0009\u000b-\u001f<>]', ' ', 'g'), 1500);
  if btrim(b) = '' then
    b := 'I made a short video about your training schedule: where you lose, what to think instead, and how we fix it. Watch it here.';
  end if;
  cta := jsonb_build_object('video', p_url, 'label', 'Watch my video');
  if tok is not null and exists (select 1 from public.lc126_invites where token = tok) then
    if public._lc129_deliver(tok, 'owner', b, cta, 'sent') is not null then to_ := 'dm'; end if;
  end if;
  if to_ = 'none' and u is not null and exists (select 1 from auth.users where id = u) then
    insert into public.lc72_msgs(user_id, from_owner, kind, body, cta) values (u, true, 'chat', b, cta);
    to_ := 'chat';
  end if;
  if to_ = 'none' then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  insert into public.lc152_reels(ref, url, sent_to) values (p_ref, p_url, to_);
  return jsonb_build_object('ok', true, 'to', to_);
end $$;

-- the refs that got a reel (last 180 days, newest time per ref): the Studio shows "reel sent"
create or replace function public.lc152_reel_list() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._lc_require_admin();
  return jsonb_build_object('ok', true, 'sent', coalesce((select jsonb_object_agg(ref, at) from (select ref, max(at) as at from public.lc152_reels
    where at > now() - interval '180 days' group by ref) x), '{}'::jsonb));
end $$;

revoke all on function public.lc152_reel_send(text, text, text), public.lc152_reel_list() from public, anon;
grant execute on function public.lc152_reel_send(text, text, text), public.lc152_reel_list() to authenticated;
