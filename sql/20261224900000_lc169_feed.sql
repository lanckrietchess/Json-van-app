-- LC169 (24 Dec 2026, B3: the code goes private): GitHub's jobs bring their results to the function "feed"; nothing is read from the public address of
-- the repository any more.
-- 1. lc169_code: the code of an Edge Function for one hour, so a deploy can read it once; 2. the weekly pull of 9.60.0 stops (its two loaders
-- stay: feed uses them). Run it after the function "feed" is live. Test: node tests/feed.test.mjs.

create table if not exists public.lc169_code (sha text not null, path text not null, body text not null, at timestamptz not null default now(), primary key (sha, path));
alter table public.lc169_code enable row level security;
revoke all on public.lc169_code from anon, authenticated;

do $c$ begin
  perform cron.unschedule(jobid) from cron.job where command ilike '%mg_pull%' or command ilike '%mg_collect%';
  perform cron.unschedule(jobid) from cron.job where jobname = 'lc169-code';
  perform cron.schedule('lc169-code', '7 * * * *', $j$delete from public.lc169_code where at < now() - interval '1 hour'$j$);
exception when others then raise notice 'cron: %', sqlerrm; end $c$;
