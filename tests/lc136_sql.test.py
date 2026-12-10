#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210400000_lc136_onboarding_links.sql (LC136, 9.100.0), on the real SQL chain of tests/lc132_sql.test.py
(lc122 ... lc122e, lc126, lc129, lc132, lc133, lc134, lc135).
smm_onboard_link: an Instagram lead and a Messenger lead get a personal link (?start=dm-onboarding&lead=<code>&platform=instagram|messenger,
the chess name when known), the same link on a second click, the message from the template with the first name; a TikTok lead and a
partner workspace get the general link; roles. lc136_open: the chat comes into the guest thread once, in time order, newer DMs on a later
open, never twice; unknown / expired / used elsewhere are refused (the app falls back to the general flow). lc136_session: one session per
device, the name makes it a lead (TikTok / Instagram / Messenger from the source), the same name and device never make a second lead, the
spam guards. Sign-in: the coach chat gets the chat once (the guest copy skips the imported lines). The owner's stats.
Run: python3 tests/lc136_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc136'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc136'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc136 again', S('20261210400000_lc136_onboarding_links.sql'))
J = lambda o: json.dumps(o).replace("'", "''")
LD = {k: '55555555-0000-0000-0000-0000000000%02d' % i for i, k in enumerate(['ig', 'fb', 'tt', 'nn', 'pp'], 1)}
def lead(k, ws, platform, handle, name):
    PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source) values ('%s', '%s', '%s', '%s', 'x-%s', '%s', 'manual')" % (LD[k], ws, platform, handle, k, name))
def msg(k, d, body, ago):
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values ('%s', '%s', '%s', '%s', now() - interval '%s', 'api', %s)"
       % (WS, LD[k], d, body.replace("'", "''"), ago, "'instagram'" if d == 'out' else 'null'))
lead('ig', WS, 'instagram', 'anna_ig', 'Anna Peeters')
msg('ig', 'out', 'Hey Anna, thanks for the follow. How is your chess going?', '3 days')
msg('ig', 'in', 'pretty good, 1200 on chess.com/member/anna_b', '2 days')
msg('ig', 'out', 'Nice. What is holding you back?', '2 days')
lead('fb', WS, 'facebook', 'bart.fb', 'Bart')
msg('fb', 'in', 'hi coach', '5 hours')
lead('tt', WS, 'tiktok', 'cleo_tt', 'Cleo')
lead('pp', WSP, 'instagram', 'partner_lead', 'Pia')
link = lambda k, who=OWN, ws=WS: q("select public.smm_onboard_link('%s', '%s')" % (ws, LD[k]), who)
openl = lambda tok, dev='dev-aaaa-1111': q("select public.lc136_open('%s', '%s')" % (tok, dev), None, 'anon')
sess = lambda dev, src='tiktok', pf='', u='', site='', tok=None: q("select public.lc136_session('%s', '%s', '%s', '%s', '%s', %s)" % (dev, src, pf, u, site, ("'%s'" % tok) if tok else 'null'), None, 'anon')
guest = lambda tok, kind=None: PG("select coalesce(json_agg(json_build_object('k', kind, 'o', from_owner, 'b', body) order by created_at, id), '[]') from public.lc129_guest where token = '%s'%s" % (tok, (" and kind = '%s'" % kind) if kind else ''))

# ---------- 1. the personal link ----------
r = link('ig')
tok = r.get('token') or ''
ok(r.get('ok') and r['kind'] == 'personal' and r['url'] == 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=%s&platform=instagram&u=anna_b&site=chesscom' % tok, 'Instagram: the personal link with the chess name found in the chat: ' + str(r.get('url')))
ok(len(tok) >= 12 and LD['ig'] not in r['url'], 'the link holds a random code, never the lead\'s database id')
ok(r['message'].startswith('Here is your personal link, Anna: https://') and r['url'] in r['message'], 'the message to paste: ' + r['message'][:70])
ok(r['messages'] == 3 and r['expires_at'] and r['opened'] is False, 'it carries the 3 messages of the chat and expires if never opened')
r2 = link('ig')
ok(r2['url'] == r['url'], 'a second click gives the same link (no new invite)')
ok(PG("select count(*) from public.lc126_invites where lead_id = '%s'" % LD['ig']) == 1, 'one invite for the lead')
r = link('fb')
ok(r.get('ok') and '&platform=messenger' in r['url'] and '&u=' not in r['url'], 'Messenger: platform=messenger, no chess name yet: ' + r['url'])
ok(r['platform'] == 'messenger', 'the answer names Messenger')
r = link('tt')
ok(r.get('ok') and r['kind'] == 'general' and r['url'].endswith('?start=dm-onboarding&source=tiktok'), 'a TikTok lead gets the general link (no chat to bring along)')
ok(link('ig', U1).get('error') == 'not_allowed', 'a member cannot make links')
ok(link('pp', PART, WSP).get('kind') == 'general', 'a partner workspace gets its general link, never a personal invite of the owner app')
r = q("select public.smm_onboard_msg_save('%s', '%s', '%s')" % (WS, 'Yo {first_name}, tap {link}', 'Free review: {link}'), OWN)
ok(r.get('ok') and link('fb')['message'].startswith('Yo Bart, tap https://'), 'the owner\'s own template is used')
ok(q("select public.smm_onboard_msg_save('%s', 'no link here', '')" % WS, OWN).get('error') == 'no_link', 'a template without {link} is refused')
ok(link('tt')['message'].startswith('Free review: https://'), 'the general template for the general link')

# ---------- 2. opening the personal link: the chat in the guest thread ----------
r = openl(tok)
ok(r.get('ok') and r['kind'] == 'personal' and r['username'] == 'anna_b' and r['platform'] == 'instagram' and r['lead'] and r['imported'] == 3, 'open: valid, the chess name, 3 messages imported: ' + json.dumps(r))
q("select public.lc129_arrive('%s', 'dev-aaaa-1111')" % tok, None, 'anon')
th = q("select public.lc129_thread('%s')" % tok, None, 'anon')['messages']
ok([m['kind'] for m in th] == ['import', 'import', 'import', 'welcome'], 'time order: the imported chat first, then Kyenzo\'s welcome: ' + str([m['kind'] for m in th]))
ok(th[0]['body'].startswith('Instagram · Hey Anna') and th[0]['owner'] and not th[1]['owner'], 'who said what is kept (Kyenzo / Anna) with the Instagram label')
ok(openl(tok)['imported'] == 0 and len(guest(tok, 'import')) == 3, 'a second open imports nothing twice')
msg('ig', 'in', 'ok I opened your link', '1 minute')
ok(openl(tok)['imported'] == 1 and len(guest(tok, 'import')) == 4, 'a DM that came later comes along on the next open')
ok(PG("select 'in_app' = any(tags) from public.smm_leads where id = '%s'" % LD['ig']), 'arriving tags the lead in_app (the CRM knows they are in the app)')
ok(openl('nope0000aaaa').get('error') == 'unknown' and openl('x').get('error') == 'bad_token', 'an unknown or broken code is refused (the app falls back)')
r = link('fb'); tfb = r['token']
PG("update public.lc126_invites set created_at = now() - interval '61 days' where token = '%s'" % tfb)
ok(openl(tfb).get('error') == 'expired', 'a personal link never opened in 60 days has expired')
PG("update public.lc126_invites set created_at = now() where token = '%s'" % tfb)
ok(openl(tfb, 'dev-bbbb-2222').get('ok'), 'Messenger link opens')
ok(guest(tfb, 'import')[0]['b'].startswith('Messenger · hi coach'), 'the Messenger chat is labelled Messenger')

# ---------- sign-in: the coach chat gets the chat once ----------
PG("select set_config('request.jwt.claims', '', false)")
n72 = PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U1)
r = q("select public.lc126_invite_claim('%s', null, '{}', 'Anna')" % tok, U1)
ok(r.get('ok') and r['imported'] == 4, 'sign-in imports the 4 messages into the coach chat: ' + json.dumps(r))
imp = PG("select count(*) from public.lc72_msgs where user_id = '%s' and kind = 'import' and body like 'Instagram · %%'" % U1)
ok(imp == 4, 'each chat line once in the coach chat (the guest copy skipped the imported lines): %s' % imp)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and body like 'Great, you made it%%'" % U1) == 1, 'the welcome comes along once')
ok(openl(tok, 'dev-other-999').get('error') == 'used', 'after sign-in the link does not open on another device')
ok(openl(tok).get('ok') and openl(tok)['claimed'], 'on the same device it still opens (the app sends them to the coach chat)')
ok(PG("select app_email from public.smm_leads where id = '%s'" % LD['ig']) is not None, 'the lead is linked to the app account')

# ---------- 3. the general link ----------
r = sess('dev-tt-0001')
t1 = r.get('token')
ok(r.get('ok') and r['made'] and r['platform'] == 'tiktok' and not r['lead'], 'general link: a DM session for the device, source TikTok, no lead before a name')
ok(sess('dev-tt-0001')['token'] == t1 and not sess('dev-tt-0001')['made'], 'the same device gets the same session (a reload, a sign-in, a return)')
q("select public.lc129_arrive('%s', 'dev-tt-0001')" % t1, None, 'anon')
ok([m['k'] for m in guest(t1)] == ['welcome'], 'Kyenzo\'s welcome in the session thread')
r = sess('dev-tt-0001', u='https://www.chess.com/member/Carl_99', tok=t1)
ok(r.get('ok') and r['username'] == 'Carl_99' and r['site'] == 'chesscom' and r['lead'], 'the name (from a pasted profile link) makes it a lead')
ld = PG("select row_to_json(x) from (select platform, source, source_ref, display_name, ext_user_id, tags from public.smm_leads where id = (select lead_id from public.lc126_invites where token = '%s')) x" % t1)
ok(ld['platform'] == 'tiktok' and ld['source'] == 'app_link' and ld['source_ref'] == 'tiktok' and ld['display_name'] == 'Carl_99' and 'app_link' in ld['tags'], 'the lead: TikTok, source app_link, the chess name: ' + json.dumps(ld))
ok(PG("select count(*) from public.smm_log where kind = 'invite' and detail like 'New lead from the general app link (tiktok)%'") == 1, 'the Activity log says where it came from')
r = sess('dev-tt-0002', u='Carl_99')
ok(r['lead'] and PG("select count(*) from public.smm_leads where ext_user_id = 'app:carl_99'") == 1, 'the same chess name on another device: no second lead')
ok(sess('dev-ig-0003', src='instagram', u='dina')['platform'] == 'instagram' and sess('dev-fb-0004', src='messenger')['platform'] == 'messenger', 'the source decides the platform (Instagram, Messenger)')
ok(sess('dev-xx-0005', src='YouTube Bio!')['source'] == 'youtubebio', 'a source is cleaned to a slug')
ok(sess('short').get('error') == 'bad_device' and sess('dev-tt-0006', u='bad name!').get('error') == 'bad_username', 'a bad device id or name is refused')
for i in range(5): PG("insert into public.lc126_invites(token, kind, opened_device, created_at, claimed_uid) values ('spam%08d', 'general', 'dev-spam-777', now(), '%s')" % (i, U2))
ok(sess('dev-spam-777').get('error') == 'slow_down', 'at most 5 new sessions a day per device (an open one is reused, so only signed-in ones count up)')
PG("update public.lc126_invites set created_at = now() - interval '2 days' where opened_device = 'dev-spam-777'")
ok(sess('dev-spam-777').get('made'), 'the next day a new session works again')
ok(openl(t1, 'dev-other-1').get('error') == 'unknown' and openl(t1, 'dev-tt-0001').get('ok'), 'a general session only opens on its own device')

# ---------- stats, roles ----------
st = q("select public.smm_onboard_stats('%s', 30)" % WS, OWN)
tt = [x for x in st['general'] if x['source'] == 'tiktok'][0]
ok(st.get('ok') and tt['sessions'] >= 2 and tt['leads'] >= 2 and st['personal']['made'] == 2 and st['personal']['opened'] == 1 and st['personal']['signed_in'] == 1, 'stats per source and for the personal links: ' + json.dumps(st)[:200])
ok(q("select public.smm_onboard_stats('%s', 30)" % WS, U1).get('error') == 'not_allowed', 'a member cannot read the stats')
for fn in ["public._lc136_history('%s')" % tok, "public._lc136_settings('%s')" % WS]:
    ok('_error' in q("select " + fn, None, 'anon') and '_error' in q("select " + fn, U1), 'internal, not callable: ' + fn.split('(')[0])
ok('_error' in q("select public.smm_onboard_link('%s', '%s')" % (WS, LD['ig']), None, 'anon'), 'anon cannot make links')

print('lc136_sql: %d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
