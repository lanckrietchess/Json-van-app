#!/usr/bin/env python3
"""PostgreSQL test for sql/20261226110000_lc173_month_first.sql (LC173), on the real SQL chain of tests/lc140_sql.test.py plus the real offer (LC155): the
messages of the DM road name the first month with the price of that day (the New Year price with its last day, then the entry price, or no number while the
offer is off); the old year texts are replaced, a text Kyenzo wrote himself stays; the trigger word PRO too; the road setting (short | tour), owner only;
the Sprint bonus waits 45 days; no exchange rate row can be read by the browser. Run: python3 tests/lc173_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc140_sql.test.py')).read()
setup = src[:src.index('# ================= 1. settings =================')].replace("\"DB = 'lc140'\"", "\"DB = 'lc173'\"").replace("__name__': 'lc140'", "__name__': 'lc173'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc140_sql.test.py'), '__name__': 'lc173'}
exec(compile(setup, 'lc140-setup', 'exec'), g)
g = dict(g); H = g['g']
apply, S, q, PG, ok, OWN, U1 = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'U1'])
apply('offer', """create table if not exists public.t_offer (v jsonb);
create or replace function public._lc155_offer(p_email text) returns jsonb language sql stable as $$ select coalesce((select v from public.t_offer limit 1), '{"why":"off"}'::jsonb) $$;
create table if not exists public.lc106_cfg (k text primary key, v jsonb, updated_at timestamptz default now()); insert into public.lc106_cfg (k, v) values ('main', '{"on": true, "reward": "month", "reward_hours": 48}') on conflict do nothing;
create or replace function public._lc106_cfg() returns jsonb language sql stable as $$ select v from public.lc106_cfg where k = 'main' $$;""")
offer = lambda **k: (PG("delete from public.t_offer"), PG("insert into public.t_offer values ('%s')" % json.dumps(k)))
OLD = "Having analysed everything about you, I highly suggest Pro: less than €4 a week, billed yearly."
PG("update public.lc129_cfg set settings = settings || jsonb_build_object('lc138', jsonb_build_object('offer_body', '%s', 'wait_body', 'My story. Even 10 takes a few minutes, so take the app tour first.', 'plan_body', 'Free here.\n\nYour schedule is being built from your games right now. Tap below as soon as it is ready.')) where id = 1" % OLD)
apply('lc173', S('20261226110000_lc173_month_first.sql')); apply('lc173 again', S('20261226110000_lc173_month_first.sql'))
line = lambda: PG("select public._lc173_price_line()")

offer(why='sign_in', newyear=True, first_cents=999, std_cents=3900, ends_at='2027-01-11T00:00:00+01:00'); ok(line() == 'Your first month is €9.99 until 10 January, then €39 a month. Cancel any time.', 'in the sale: ' + line())
offer(why='sign_in', newyear=False, first_cents=1999, std_cents=3900, ends_at='2027-01-11T00:00:00+01:00'); ok(line() == 'Your first month is €19.99, then €39 a month. Cancel any time.', 'after it: ' + line())
offer(why='sign_in', newyear=False, first_cents=3900, std_cents=3900); ok(line() == 'Pro is €39 a month. Cancel any time.', 'no discount: ' + line())
offer(why='off', first_cents=999, std_cents=3900); ok('€' not in line(), 'switched off: no number: ' + line())
offer(why='sign_in', newyear=True, first_cents=999, std_cents=3900, ends_at='2027-01-11T00:00:00+01:00')

c = PG("select settings -> 'lc138' from public.lc129_cfg where id = 1")
ok('one month of Pro' in c['offer_body'] and '{price}' in c['offer_body'] and 'year' not in c['offer_body'], 'the year text of the offer became the month')
ok('tour first' not in c['wait_body'] and 'Your personal training schedule is ready' in c['wait_body'] and '304' in c['wait_body'] and c['plan_body'].endswith('Your schedule is open, and it gets sharper while I read your other games. Tap below.') and c['plan_body'].startswith('Free here.'), 'the message after the review opens the schedule, his own words stay')
PG("insert into public.lc126_invites (token, name, weak) values ('tok_lc173_aa', 'Tom Jansen', 'you miss checks, captures and tactics')")
b = PG("select to_jsonb(public._lc138_fill(public._lc138_cfg() ->> 'offer_body', i, public._lc138_cfg())) from public.lc126_invites i where token = 'tok_lc173_aa'")
ok('right now: you miss checks, captures and tactics.' in b and b.endswith('Your first month is €9.99 until 10 January, then €39 a month. Cancel any time.') and '{' not in b, 'what they read: ' + b.replace('\n', ' / ')[:230])
PG("update public.lc129_cfg set settings = jsonb_set(settings, '{lc138,offer_body}', '\"My own words about the year\"') where id = 1"); apply('lc173 third', S('20261226110000_lc173_month_first.sql')); ok(PG("select settings #>> '{lc138,offer_body}' from public.lc129_cfg where id = 1") == 'My own words about the year', 'a text he writes himself afterwards stays')
PG("update public.lc129_cfg set settings = settings #- '{lc138}' where id = 1"); d = PG("select public._lc138_cfg()"); ok('one month of Pro' in d['offer_body'] and 'yearly' not in json.dumps(d) and '199' not in json.dumps(d), 'the built-in texts do not sell the year either')

r = PG("select public._lc129_render(t, 1) from public.lc129_triggers t where word = 'PRO'") or {}
PG("update public.lc129_triggers set options = '[{\"n\":1,\"label\":\"Explanation\",\"body\":\"How it works. EUR 199.50 a year (about EUR 3.84 a week) or EUR 39 a month, and you can try it 7 days for EUR 0.\"}]', kind = 'menu' where word = 'PRO'"); apply('lc173 4', S('20261226110000_lc173_month_first.sql')); r = PG("select public._lc129_render(t, 1) from public.lc129_triggers t where word = 'PRO'")
ok('Your first month is €9.99 until 10 January' in r['body'] and '199' not in r['body'] and '7 free days first' in r['body'], 'the word PRO answers with the month: ' + r['body'].replace('\n', ' / ')[:200])

p = q("select public.lc140_cfg_public()", None, 'anon'); ok(p['road'] == 'short' and p['entry'] and p['gate'], 'the short road is the default: ' + json.dumps(p))
ok(q("""select public.lc140_cfg_save('{"road": "tour"}')""", OWN)['cfg']['road'] == 'tour' and q("select public.lc140_cfg_public()", None, 'anon')['road'] == 'tour' and q("""select public.lc140_cfg_save('{"road": "long"}')""", OWN)['error'] == 'road' and '_error' in q("""select public.lc140_cfg_save('{"road": "short"}')""", U1), 'the owner switches the road, nobody else')
ok(PG("select (v ->> 'reward_hours')::int from public.lc106_cfg where k = 'main'") == 1080, 'the Sprint bonus waits 45 days')
ok('_error' in q("select rates from public.lc173_fx", U1) and '_error' in q("select public._lc173_price_line()", U1), 'rates and helpers stay on the server')

# ---------- the free days count as a start ----------
apply('trials', "create table if not exists public.lc73_trials (session_id text primary key, email text not null, subscription_id text, customer_id text, started_at timestamptz not null default now(), trial_end timestamptz not null default now() + interval '7 days', converted_at timestamptz, cancelled boolean not null default false);")
apply('lc173 5', S('20261226110000_lc173_month_first.sql'))
inv = lambda tok, mail: PG("insert into public.lc126_invites (token, name, claimed_email, claimed_uid, offer_seen_at, pro_click_at) values ('%s', 'Sam', '%s', null, now() - interval '80 minutes', now() - interval '75 minutes')" % (tok, mail))
inv('tok_free_days', 'free@x.be'); inv('tok_nothing', 'nothing@x.be'); PG("insert into public.lc73_trials (session_id, email, started_at) values ('cs_free', 'Free@x.be', now() - interval '70 minutes')")
PG("insert into public.licenses (license_key, email, tier, revoked) values ('LC-FREE', 'free@x.be', 2, false)") if PG("select count(*) from information_schema.columns where table_name = 'licenses' and column_name = 'license_key'") else PG("insert into public.licenses (email, tier, revoked) values ('free@x.be', 2, false)")
PG("select public.lc138_bonus_tick()"); ok(PG("select coalesce(sum(tokens), 0) from public.lc36_token_credits where session_id = 'lc138:tok_free_days'") == 10 and PG("select count(*) from public.lc36_token_credits where session_id = 'lc138:tok_nothing'") == 0, 'started with free days inside the hour: the 10 promised tokens arrive')
PG("select public.lc138_bonus_tick()"); ok(PG("select count(*) from public.lc36_token_credits where session_id = 'lc138:tok_free_days'") == 1, 'once')
PG("select public.lc139_checkout_tick()"); ok(PG("select nudge_kind from public.lc126_invites where token = 'tok_free_days'") == 'paid' and PG("select nudge_kind from public.lc126_invites where token = 'tok_nothing'") == 'pro' and PG("select count(*) from public.lc129_guest where token = 'tok_free_days' and kind = 'nudge'") == 0, 'no "did something stop you?" for somebody who started; the other one gets it')
print('%d passed, %d failed' % (H['P'], H['F'])); raise SystemExit(1 if H['F'] else 0)
