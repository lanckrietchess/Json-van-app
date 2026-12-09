#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210100000_lc133_meta_messenger_tags.sql (LC133, 9.97.0), on the real Social Media Manager SQL chain
(lc122 ... lc122e, lc126, lc129, lc132; the set-up is the one of tests/lc132_sql.test.py).
The rating in a message; the DM script phase (one tag per lead, from the data); budget; ELO bands; struggles + the summary line; the AI
reading merged (only allowed values); unmanaged tags kept; live messages tag at once, imports by the 10-minute job; the button
(smm_tag_all) needs an editor; Messenger leads count as API leads inside the window and get dm_fb (never dm_ig), also after the hourly
retag; the general link for Messenger; an AI bulk job (5 a day, personal links, {app_link} always there, follow-ups replaced, people
asked once); the internal functions are not callable by members.
Run: python3 tests/lc133_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc133'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc133'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc133 again', S('20261210100000_lc133_meta_messenger_tags.sql'))

N = {}
def lead(k, ws=None, platform='instagram', ext='', name='', tags='{}'):
    N[k] = PG("insert into public.smm_leads(workspace_id, platform, handle, ext_user_id, display_name, source, tags) values ('%s', '%s', '%s_h', '%s', '%s', 'manual', '%s') returning id"
              % (ws or WS, platform, k, ext, name, tags))
def msg(k, d, body, ago='1 hour', origin='live', ws=None):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', '%s', '%s', now() - interval '%s', '%s')" % (ws or WS, N[k], d, body.replace("'", "''"), ago, origin))
    PG("update public.smm_leads set last_%s_at = greatest(coalesce(last_%s_at, '-infinity'), now() - interval '%s') where id = '%s'" % (d, d, ago, N[k]))
tags = lambda k: PG("select coalesce(array_to_string(array(select x from unnest(tags) x order by x), '|'), '') from public.smm_leads where id = '%s'" % N[k])
col = lambda k, c: PG("select %s from public.smm_leads where id = '%s'" % (c, N[k]))

# ---------- the rating in one message ----------
E = lambda t: PG("select public._smm_elo_of('%s')" % t.replace("'", "''"))
ok(E('1350') == 1350 and E("I'm around 1200 on chess.com") == 1200 and E('rated 900 blitz') == 900 and E('mijn elo is 1450') == 1450 and E('elo: 800+') == 800,
   'the rating: a bare number, "around 1200", "rated 900", "mijn elo is 1450", "elo: 800+"')
ok(E('My previous goal was 2200 Rapid') in ('', None) and E("What's stopping you from gaining 200+ elo") in ('', None) and E('I want to reach 1500 but I am rated 1100') == 1100 and E('I played 3 games today') in ('', None) and E('it was in 2024') in ('', None) and E('I am 15') in ('', None) and E('rating 40') in ('', None),
   'no rating from a count, a year, an age or a too small number')
B = lambda e: PG("select public._smm_elo_band(%s)" % e)
ok(B(799) == 'ELO < 800' and B(800) == 'ELO 800-1200' and B(1199) == 'ELO 800-1200' and B(1200) == 'ELO 1200-1600' and B(1600) == 'ELO 1600+', 'ELO bands: < 800, 800-1200, 1200-1600, 1600+')

# ---------- phase, budget, ELO, struggles: live messages tag at once ----------
lead('p1', ext='igsid-p1', name='Piet', tags='{no_reply}')
msg('p1', 'out', 'Hey, thanks for the follow. How is your chess going?', '3 hours')
ok({'Fase 1: Opener', 'no_reply', 'dm_ig'} <= set(tags('p1').split('|')) and not any(x.startswith(('ELO', 'Struggle', 'Fase 2')) for x in tags('p1').split('|')) and col('p1', 'phase') == 1, 'our opener only: Fase 1, the unmanaged tag kept: ' + tags('p1'))
msg('p1', 'in', "Not great, I keep blundering pieces and I flag in every blitz game. I'm around 1150", '2 hours')
t = tags('p1').split('|')
ok('Fase 2: Vraag/Pijn' in t and 'ELO 800-1200' in t and 'Struggle: Blunders' in t and 'Struggle: Tijdnood' in t and col('p1', 'elo') == 1150,
   'their answer: Fase 2, ELO 1150 (800-1200), Blunders + Tijdnood: ' + tags('p1'))
ok(col('p1', 'struggle_summary').startswith('Blunders, Tijdnood: “Not great, I keep blundering'), 'a one-line struggle summary in their own words: ' + str(col('p1', 'struggle_summary')))
ok(len([x for x in t if x.startswith('Fase ')]) == 1, 'exactly one phase tag')
msg('p1', 'out', 'Here is your review: https://lanckrietchesstrainerhub.vercel.app/app.html?src=inv&inv=abc123', '90 minutes')
ok('Fase 3: Review Link Gestuurd' in tags('p1') and 'Fase 2: Vraag/Pijn' not in tags('p1'), 'the review link sent: Fase 3 (and Fase 2 is gone)')
PG("insert into public.lc126_invites(token, lead_id, opened_at) values ('tok-p1', '%s', now())" % N['p1']) if PG("select count(*) from information_schema.columns where table_name = 'lc126_invites' and column_name = 'token'") == 1 else None
msg('p1', 'in', 'Thanks! Opened it, the review is cool. But honestly I have no money for a subscription', '80 minutes')
t = tags('p1').split('|')
ok(('Fase 4: In App / Review' in t or PG("select count(*) from public.lc126_invites where lead_id = '%s'" % N['p1']) == 0) and 'Geen budget / Kan niet betalen' in t and col('p1', 'budget_no') in (True, 't'),
   'they opened the link: Fase 4; "no money": Geen budget / Kan niet betalen: ' + tags('p1'))
msg('p1', 'out', 'No stress. If you ever want it: Pro has a free trial, after that €16.63 per month billed yearly', '70 minutes')
ok('Fase 5: Pro Aanbod' in tags('p1'), 'the Pro offer sent: Fase 5')
PG("update public.smm_leads set outcome = 'won' where id = '%s'" % N['p1'])
PG("select public._smm_auto_tags('%s')" % N['p1'])
ok('Fase 6: Klant/Pro' in tags('p1') and col('p1', 'phase') == 6, 'won: Fase 6: Klant/Pro')

# Dutch words, a rating that changes, the endgame and no plan
lead('n1', ext='igsid-n1', name='Noor')
msg('n1', 'out', 'Hoi! Hoe gaat het met je schaken?', '5 hours')
msg('n1', 'in', 'Mijn elo is 900 maar ik weet nooit wat ik in het middenspel moet doen, en eindspelen zijn een ramp', '4 hours')
msg('n1', 'in', 'Ondertussen zit ik rond 980 trouwens', '1 hour')
t = tags('n1').split('|')
ok(col('n1', 'elo') == 980 and 'Struggle: Geen Plan' in t and 'Struggle: Eindspel' in t and 'Struggle: Opening' not in t, 'Dutch: the newest rating (980), Geen Plan + Eindspel, no Opening: ' + tags('n1'))

# imports are tagged by the 10-minute job, not row by row
lead('i1', ext='igsid-i1', name='Imp')
msg('i1', 'out', 'Hey, how is your chess going?', '30 days', 'import')
msg('i1', 'in', 'My openings are a disaster, 1300 rapid', '29 days', 'import')
ok(not any(x.startswith('Fase') for x in tags('i1').split('|') if x), 'an imported message does not tag row by row')
r = PG("select public._smm_tag_tick()")
ok(r['ok'] and 'Struggle: Opening' in tags('i1') and 'ELO 1200-1600' in tags('i1') and 'Fase 2: Vraag/Pijn' in tags('i1'), 'the 10-minute job tags the imported conversation: ' + tags('i1'))
r2 = PG("select public._smm_tag_ws('%s', false, 100)" % WS)
ok(r2['tagged'] == 0, 'the job only takes leads whose conversation changed (nothing twice): ' + json.dumps(r2)[:120])

# the AI's reading: only allowed values, merged with the rules
lead('a1', ext='igsid-a1', name='Ada')
msg('a1', 'out', 'Hey, what holds your chess back?', '3 hours')
msg('a1', 'in', 'honestly money is a bit tight right now, and I lose won positions', '2 hours')
r = PG("select public._smm_ai_tags_set('%s', '%s')" % (N['a1'], json.dumps({'elo': 1420, 'budget_no': True, 'struggles': ['Eindspel', 'Hacking'], 'summary': 'Loses winning endgames; tight budget.'})))
t = tags('a1').split('|')
ok('ELO 1200-1600' in t and col('a1', 'elo') == 1420 and 'Geen budget / Kan niet betalen' in t and 'Struggle: Eindspel' in t and not any('Hacking' in x for x in t),
   'the AI adds the rating, the budget and Eindspel; an unknown struggle is dropped: ' + tags('a1'))
ok(col('a1', 'struggle_summary') == 'Loses winning endgames; tight budget.' and col('a1', 'ai_tagged_at') is not None, 'the AI summary is the lead card line')
PG("select public._smm_ai_tags_set('%s', '%s')" % (N['p1'], json.dumps({'elo': 99999})))
ok(col('p1', 'elo') == 1150, 'a rating from the rules wins; an impossible AI rating is ignored')

# the button and the counts
ok(q("select public.smm_tag_all('%s')" % WS, U1).get('error') == 'not_allowed', 'Analyze & tag all leads needs an editor of the workspace')
r = q("select public.smm_tag_all('%s')" % WS, OWN)
ok(r.get('ok') and r['tagged'] >= 5 and r['counts'].get('Struggle: Blunders', 0) >= 1, 'smm_tag_all tags every lead and gives the counts: ' + json.dumps(r)[:200])
c = q("select public.smm_tag_counts('%s')" % WS, OWN)
ok(c.get('ok') and c['settings']['auto_tags'] is True and c['settings']['ai_tags_daily'] == 40, 'counts + the switches (rules on, AI cap 40 a day)')
ok(q("select public.smm_tag_settings_save('%s', '%s')" % (WS, json.dumps({'auto_tags': False, 'ai_tags_daily': 999})), OWN)['settings'] == {'auto_tags': False, 'ai_tags_daily': 200}, 'settings saved, the AI cap clamped to 200')
lead('off', ext='igsid-off')
msg('off', 'in', 'I blunder all the time, 700 elo')
ok(not any(x.startswith(('Fase', 'ELO', 'Struggle')) for x in tags('off').split('|')), 'with the rules switched off a message tags nothing: ' + tags('off'))
q("select public.smm_tag_settings_save('%s', '%s')" % (WS, json.dumps({'auto_tags': True, 'ai_tags_daily': 40})), OWN)

# ---------- Messenger ----------
lead('fb', platform='facebook', ext='psid-fb1', name='Frank Messenger')
msg('fb', 'in', 'Hi, saw your page. I am stuck at 1000', '2 hours')
msg('fb', 'out', 'Hey Frank, what is holding you back?', '1 hour')
t = tags('fb').split('|')
ok('dm_fb' in t and 'dm_ig' not in t and 'ELO 800-1200' in t, 'a Messenger lead gets dm_fb, never dm_ig: ' + tags('fb'))
PG("select public._smm_retag('%s')" % WS)
ok('dm_fb' in tags('fb') and 'dm_ig' not in tags('fb'), 'also after the hourly retag')
ok(PG("select public._smm_channel('{}'::jsonb, l) from public.smm_leads l where id = '%s'" % N['fb']) == 'api', 'Messenger inside the 24 h window = API')
PG("update public.smm_leads set last_in_at = now() - interval '2 days' where id = '%s'" % N['fb'])
ok(PG("select public._smm_channel('{}'::jsonb, l) from public.smm_leads l where id = '%s'" % N['fb']) == 'manual', 'after 24 h = Copy & open')
ok(PG("select public._smm_general_link('facebook')").endswith('src=dm_fb') and PG("select public._smm_general_link('tiktok')").endswith('src=dm_tt'), 'the general link names the channel (dm_fb)')

# ---------- AI drafts as a bulk job ----------
ids = [N['n1'], N['a1'], N['fb']]
PG("insert into public.smm_drafts(workspace_id, lead_id, kind, body, reason) values ('%s', '%s', 'follow_up', 'old follow-up', 'timer')" % (WS, N['n1']))
r = PG("select public._smm_bulk_ai_new('%s', '%s', 'AI test', 'The app now reviews your last game.', array['%s']::uuid[])" % (WS, OWN, "','".join(ids)))
ok(r['ok'] and r['people'] == 3, 'an AI bulk job with 3 people: ' + json.dumps(r))
BID = r['id']
todo = PG("select array_to_json(public._smm_bulk_ai_todo('%s', 10))" % BID)
ok(sorted(todo) == sorted(ids), 'all three are to do')
a = PG("select public._smm_bulk_ai_add('%s', '%s', 'Hey {first_name}, the app now reviews your last game: {app_link}')" % (BID, N['n1']))
b = PG("select public._smm_bulk_ai_add('%s', '%s', 'Hey, new update, take a look')" % (BID, N['a1']))
body_n = PG("select body from public.smm_drafts where bulk_id = '%s' and lead_id = '%s'" % (BID, N['n1']))
body_a = PG("select body from public.smm_drafts where bulk_id = '%s' and lead_id = '%s'" % (BID, N['a1']))
ok(a['ok'] and body_n.startswith('Hey Noor, the app now reviews your last game: https://lanckrietchesstrainerhub.vercel.app/app.html?') and 'inv=' in body_n, 'the AI text gets the first name and a personal link: ' + body_n)
ok(b['ok'] and 'app.html?' in body_a and '{app_link}' not in body_a, 'a text without {app_link} still gets the link: ' + body_a)
ok(PG("select status from public.smm_drafts where lead_id = '%s' and kind = 'follow_up'" % N['n1']) == 'discarded', 'their pending follow-up is set aside (not deleted)')
PG("select public._smm_bulk_ai_skip('%s', '%s', 'test')" % (BID, N['fb']))
ok(PG("select array_to_json(public._smm_bulk_ai_todo('%s', 10))" % BID) == [], 'drafted or skipped people are not asked again')
ok(PG("select public._smm_bulk_ai_add('%s', '%s', 'again {app_link}')" % (BID, N['n1'])).get('duplicate'), 'one draft per person per job')
lst = q("select public.smm_bulk_list('%s')" % WS, OWN)
ok(any(j['id'] == BID and j['counts']['total'] == 2 for j in lst['jobs']), 'the job shows in the normal bulk list (send / Copy & open as in 9.96.0)')
for i in range(5): PG("select public._smm_bulk_ai_new('%s', '%s', 'x', 'note', array['%s']::uuid[])" % (WS, OWN, N['n1']))
ok(PG("select public._smm_bulk_ai_new('%s', '%s', 'x', 'note', array['%s']::uuid[])" % (WS, OWN, N['n1'])).get('error') == 'slow_down', 'at most 5 bulk jobs a day')
ok(PG("select public._smm_bulk_ai_new('%s', '%s', 'x', 'note', array['%s']::uuid[])" % (WSP, PART, N['n1'])).get('error') in ('no_leads', 'slow_down'), 'a job only takes leads of its own workspace')

# ---------- not callable by members ----------
for f in ["_smm_auto_tags('%s')" % N['p1'], "_smm_ai_tags_set('%s', '{}')" % N['p1'], "_smm_tag_ws('%s', true, 10)" % WS, "_smm_tag_tick()",
          "_smm_bulk_ai_new('%s', '%s', 'x', 'y', array[]::uuid[])" % (WS, OWN), "_smm_bulk_ai_add('%s', '%s', 'x')" % (BID, N['p1'])]:
    ok(q("select public." + f, OWN).get('_error'), 'members cannot call ' + f.split('(')[0])
ok(q("select public.smm_tag_counts('%s')" % WS, None, 'anon').get('_error'), 'anon cannot read the tag counts')
if PG("select count(*) from pg_extension where extname = 'pg_cron'"):
    ok(PG("select count(*) from cron.job where jobname = 'lc133-smm-tags'") == 1, 'the 10-minute job is scheduled')
print('%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
