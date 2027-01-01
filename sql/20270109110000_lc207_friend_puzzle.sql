-- LC207 (9.141.0, asked by Kyenzo on 1 January 2027: "people share their mistake as a puzzle with friends"): a mistake out of your own game becomes
-- a link, https://lanckrietchess.com/p/<code>. The friend finds the better move on that page (learn.html), and then may look at his own last game.
-- Only what the page needs is kept: the position, the move that was played, the moves that are good, what the mistake cost and a first name when the
-- sender typed one. No opponent, no game, no free text. Additive, safe to run again. Test: python3 tests/lc207_sql.test.py
create table if not exists public.lc207_puzzles(
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'), device text not null, name text, fen text not null, played text not null, good text[] not null,
  cost numeric(5,1), at timestamptz not null default now(), opens int not null default 0, seen_at timestamptz);
create unique index if not exists lc207_puzzles_one on public.lc207_puzzles(device, fen, played);
create index if not exists lc207_puzzles_dev on public.lc207_puzzles(device, at desc);
create table if not exists public.lc207_tries(
  code text not null references public.lc207_puzzles(code) on delete cascade, device text not null, tries int not null default 0, ok boolean not null default false, name text,
  at timestamptz not null default now(), ok_at timestamptz, primary key (code, device));
alter table public.lc207_puzzles enable row level security;
alter table public.lc207_tries enable row level security;
revoke all on public.lc207_puzzles, public.lc207_tries from public, anon, authenticated;
-- "Delete my account" and "Delete my data" take both along (lc164_list, read by _lc164_wipe)
do $$ begin
  if to_regclass('public.lc164_list') is not null then
    insert into public.lc164_list (tbl, col, k, acct) values ('lc207_puzzles', 'device', 'd', ''), ('lc207_tries', 'device', 'd', '') on conflict do nothing;
  end if;
end $$;

-- a first name, and nothing that could be a message or an address
create or replace function public._lc207_name(p text) returns text language sql immutable as $$
  select case when x ~ '^[[:alpha:]][[:alpha:]''-]{1,19}$' then x end from (select split_part(btrim(coalesce(p, '')), ' ', 1) as x) q $$;

create or replace function public.lc207_make(p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare f text := left(btrim(coalesce(p->>'fen', '')), 100); m text := left(coalesce(p->>'played', ''), 5); g text[]; c text; n text := public._lc207_name(p->>'name'); k int; i int;
begin
  if coalesce(length(p_device), 0) not between 8 and 64 then return jsonb_build_object('ok', false, 'error', 'device'); end if;
  if f !~ '^[pnbrqkPNBRQK1-8/]{15,80} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) [0-9]{1,3} [0-9]{1,3}$' or length(translate(split_part(f, ' ', 1), 'pnbrqkPNBRQK12345678', '')) <> 7
    or m !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then return jsonb_build_object('ok', false, 'error', 'position'); end if;
  select array_agg(x) into g from (select distinct x from jsonb_array_elements_text(case when jsonb_typeof(p->'good') = 'array' then p->'good' else '[]'::jsonb end) x where x ~ '^[a-h][1-8][a-h][1-8][qrbn]?$' and x <> m limit 8) q;
  if g is null then return jsonb_build_object('ok', false, 'error', 'answer'); end if;
  select code into c from lc207_puzzles where device = p_device and fen = f and played = m;
  if c is not null then
    update lc207_puzzles set name = coalesce(n, name), good = g where code = c;
    return jsonb_build_object('ok', true, 'code', c, 'name', coalesce(n, ''));
  end if;
  select count(*) into k from lc207_puzzles where device = p_device and at > now() - interval '1 day';
  if k >= 20 then return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  for i in 1..6 loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, s) % 32, 1), '') into c from (select gen_random_bytes(8) b) q, generate_series(0, 7) s;
    exit when not exists (select 1 from lc207_puzzles where code = c);
  end loop;
  insert into lc207_puzzles(code, device, name, fen, played, good, cost)
    values (c, p_device, n, f, m, g, case when coalesce(p->>'cost', '') ~ '^[0-9]{1,2}(\.[0-9]{1,2})?$' then round((p->>'cost')::numeric, 1) end);
  return jsonb_build_object('ok', true, 'code', c, 'name', coalesce(n, ''));
end $$;

create or replace function public.lc207_get(p_code text, p_device text default '') returns jsonb language plpgsql security definer set search_path = public as $$
declare z lc207_puzzles; a int; b int;
begin
  select * into z from lc207_puzzles where code = upper(left(coalesce(p_code, ''), 8)) and at > now() - interval '1 year';
  if z.code is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if coalesce(p_device, '') <> z.device then update lc207_puzzles set opens = opens + 1 where code = z.code; end if;
  select count(*), count(*) filter (where ok) into a, b from lc207_tries where code = z.code;
  return jsonb_build_object('ok', true, 'fen', z.fen, 'played', z.played, 'good', to_jsonb(z.good), 'cost', z.cost, 'name', z.name, 'mine', coalesce(p_device, '') = z.device, 'tried', a, 'found', b);
end $$;

-- one row per person: how many tries it took, and a first name for the sender when they typed one
create or replace function public.lc207_try(p_code text, p_device text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare z lc207_puzzles; k int;
begin
  if coalesce(length(p_device), 0) not between 8 and 64 then return jsonb_build_object('ok', false, 'error', 'device'); end if;
  select * into z from lc207_puzzles where code = upper(left(coalesce(p_code, ''), 8)) and at > now() - interval '1 year';
  if z.code is null then return jsonb_build_object('ok', false, 'error', 'unknown'); end if;
  if z.device = p_device then return jsonb_build_object('ok', true, 'mine', true); end if;
  select count(*) into k from lc207_tries where code = z.code;
  if k >= 2000 then return jsonb_build_object('ok', true, 'full', true); end if;
  insert into lc207_tries(code, device, tries, ok, name, ok_at)
    values (z.code, p_device, least(99, greatest(0, case when coalesce(p->>'n', '') ~ '^[0-9]{1,2}$' then (p->>'n')::int else 0 end)), coalesce(p->>'found', '') = 'true', public._lc207_name(p->>'name'), case when coalesce(p->>'found', '') = 'true' then now() end)
  on conflict (code, device) do update set tries = case when lc207_tries.ok then lc207_tries.tries else greatest(lc207_tries.tries, excluded.tries) end, ok = lc207_tries.ok or excluded.ok,
    name = coalesce(excluded.name, lc207_tries.name), ok_at = coalesce(lc207_tries.ok_at, excluded.ok_at);
  return jsonb_build_object('ok', true);
end $$;

-- what the sender sees: his last puzzles, and how many found it since he last looked
create or replace function public.lc207_mine(p_device text, p_seen boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if coalesce(length(p_device), 0) not between 8 and 64 then return jsonb_build_object('ok', false); end if;
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) into r from (
    select jsonb_build_object('code', z.code, 'fen', z.fen, 'played', z.played, 'at', z.at, 'opens', z.opens, 'tried', count(t.device), 'found', count(t.device) filter (where t.ok),
      'first', count(t.device) filter (where t.ok and t.tries <= 1), 'names', coalesce(jsonb_agg(t.name order by t.ok_at) filter (where t.ok and t.name is not null), '[]'::jsonb),
      'new', count(t.device) filter (where t.ok and t.ok_at > coalesce(z.seen_at, z.at))) as x
    from (select * from lc207_puzzles where device = p_device order by at desc limit 12) z left join lc207_tries t on t.code = z.code group by z.code, z.fen, z.played, z.at, z.opens, z.seen_at) q;
  if p_seen then update lc207_puzzles set seen_at = now() where device = p_device; end if;
  return jsonb_build_object('ok', true, 'items', r);
end $$;

revoke all on function public._lc207_name(text) from public, anon, authenticated;
revoke all on function public.lc207_make(text, jsonb), public.lc207_get(text, text), public.lc207_try(text, text, jsonb), public.lc207_mine(text, boolean) from public;
grant execute on function public.lc207_make(text, jsonb), public.lc207_get(text, text), public.lc207_try(text, text, jsonb), public.lc207_mine(text, boolean) to anon, authenticated;
