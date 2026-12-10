#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210600000_lc138_plan_offer_flow.sql (LC138, 9.102.0), on the real SQL chain of tests/lc132_sql.test.py
(lc122 ... lc122e, lc126, lc129, lc132, lc133, lc134, lc135, lc136, lc137).
The DM script: the follow-up asks what holds them back from +200 Elo (seeded texts nobody changed are brought along, a changed one stays),
their answer gets "what have you already tried?", their answer to that gets the answer for the method they name (puzzles = Kyenzo's own
words) plus the free Game Review offer with {app_link}; a "no" gets nothing; drafts only; script off = the old bridge; custom texts.
The road in the app: review_done posts the wait message with the tour (once), tour_done posts the schedule card (once), plan_open posts
the Pro offer (once, the weakness filled in, never for a paying member), offer_seen starts the clock once and never before the offer,
other_offer posts the choice (book / trial) once and blocks the later book downsell, choice_book / choice_trial end the road; the
check-in waits for the offer and never comes after a click; the bonus: a Pro payment by their e-mail inside the hour = 10 tokens once,
after the hour nothing. Claimed links go to the coach chat. Owner settings and report; rate guard; grants.
Run: python3 tests/lc138_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc138'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc138'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS, WSP = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS', 'WSP'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;
alter table public.lc45_payment_events add column if not exists tier text, add column if not exists product text, add column if not exists session_id text;
create table if not exists public.lc36_token_credits (id bigserial primary key, email text, tokens int, pack text, amount_cents int, session_id text, created_at timestamptz default now(), claimed_at timestamptz, claimed_owner text);""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc136', S('20261210400000_lc136_onboarding_links.sql'))
apply('lc137', S('20261210500000_lc137_funnel_dashboard.sql'))
# a seeded opener as 9.96.0 left it, and one Kyenzo changed himself
apply('old openers', """delete from public.smm_openers where workspace_id = '%s';
insert into public.smm_openers(workspace_id, trigger, name, keywords, a_text, followups, enabled, sort) values
 ('%s', 'follow', 'New follower', '{}', 'Hey, thanks for the follow. How is your chess going?', '[{"when":"rating","text":"Nice, that is a good level to build on. What is holding you back right now?"},{"when":"no","text":"No problem."},{"when":"any","text":"I hear you. What is holding you back right now?"}]', true, 10),
 ('%s', 'like', 'Post like', '{}', 'Hey, thanks for the like.', '[{"when":"any","text":"My own question about your games?"}]', true, 20);""" % (WS, WS, WS))
apply('lc138', S('20261210600000_lc138_plan_offer_flow.sql'))
apply('lc138 again', S('20261210600000_lc138_plan_offer_flow.sql'))
J = lambda o: json.dumps(o).replace("'", "''")

# ================= 1. the DM script =================
fu = PG("select followups from public.smm_openers where workspace_id = '%s' and trigger = 'follow'" % WS)
ok([x['text'] for x in fu if x['when'] == 'any'][0].endswith('gaining +200 Elo?') and [x['text'] for x in fu if x['when'] == 'rating'][0].endswith('+200 Elo?'),
   'seeded follow-ups now ask what holds them back from +200 Elo: ' + json.dumps(fu))
ok([x['text'] for x in fu if x['when'] == 'no'][0] == 'No problem.', 'a follow-up that was not the old default stays as it is')
ok(PG("select followups from public.smm_openers where workspace_id = '%s' and trigger = 'like'" % WS) == [{"when": "any", "text": "My own question about your games?"}], 'an opener Kyenzo wrote himself is untouched')
ok(PG("select public._lc138_method('Mostly puzzles, like 50 a day')") == 'puzzles' and PG("select public._lc138_method('ik kijk veel video''s op youtube')") == 'videos'
   and PG("select public._lc138_method('I just play a lot of blitz')") == 'play' and PG("select public._lc138_method('niets eigenlijk')") == 'nothing'
   and PG("select public._lc138_method('I learned the London lines')") == 'openings' and PG("select public._lc138_method('hmm')") == 'other', 'the method they tried is read from their words (EN / NL)')

L = '77777777-0000-0000-0000-000000000001'
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source) values ('%s', '%s', 'instagram', 'tom_ig', 'x-tom', 'Tom', 'manual')" % (L, WS))
msg = lambda d, body, mins, origin='live': PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin, sent_by) values ('%s', '%s', '%s', '%s', now() - interval '%d minutes', '%s', %s)"
    % (WS, L, d, body.replace("'", "''"), mins, origin, "'app'" if d == 'out' else 'null'))
drafts = lambda: PG("select coalesce(json_agg(json_build_object('kind', kind, 'body', body, 'reason', reason, 'status', status) order by created_at), '[]') from public.smm_drafts where lead_id = '%s'" % L)
msg('out', 'Hey, thanks for the follow. How is your chess going?', 60)
PG("update public.smm_leads set opener_at = now() - interval '60 minutes' where id = '%s'" % L)
msg('in', 'Not bad, around 1100', 50)
PG("update public.smm_leads set opener_reply_at = now() - interval '50 minutes' where id = '%s'" % L)
msg('out', 'Nice, that is a good level to build on. What is holding you back from gaining +200 Elo?', 45)
msg('in', 'I keep hanging pieces', 40)
d = drafts()
ok(len(d) == 1 and d[0]['body'].lower().startswith('and what have you already tried') and d[0]['reason'] == 'Ask what they already tried'
   and PG("select tried_at is not null and bridge_at is null from public.smm_leads where id = '%s'" % L), 'their answer to the +200 Elo question gets the "what have you tried?" draft: ' + json.dumps(d))
msg('in', 'and the endgames too', 39)
ok(len(drafts()) == 1, 'a second message before the question was sent adds nothing')
PG("update public.smm_drafts set status = 'sent', done_at = now() where lead_id = '%s'" % L)
msg('out', 'And what have you already tried to fix that?', 30)
msg('in', 'Mostly puzzles, like 50 a day', 20)
d = drafts()
last = d[-1]
ok(len(d) == 2 and "it didn't work at all" in last['body'] and 'sacrifice your queen' in last['body'] and 'http' in last['body'] and 'free Game Review' in last['body']
   and 'personalised training schedule' in last['body'] and '(puzzles)' in last['reason'], 'their answer gets Kyenzo\'s own words about puzzles + the free Game Review with the personal link: ' + last['body'])
ok(PG("select tried_method = 'puzzles' and bridge_at is not null from public.smm_leads where id = '%s'" % L), 'the method is kept on the lead and the bridge is marked once')
msg('in', 'cool', 10)
ok(len(drafts()) == 2, 'after the offer nothing more is drafted automatically')

L2 = '77777777-0000-0000-0000-000000000002'
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source, opener_at, opener_reply_at, tried_at) values ('%s', '%s', 'instagram', 'eva_ig', 'x-eva', 'Eva', 'manual', now() - interval '2 hours', now() - interval '100 minutes', now() - interval '80 minutes')" % (L2, WS))
for d_, b_, m_ in [('out', 'How is your chess going?', 120), ('in', 'meh', 100), ('out', 'What is holding you back from +200?', 90), ('in', 'time trouble', 85), ('out', 'And what have you already tried to fix that?', 70)]:
    PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', '%s', '%s', now() - interval '%d minutes', 'live')" % (WS, L2, d_, b_, m_))
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', 'in', 'no thanks, not interested', now() - interval '5 minutes', 'live')" % (WS, L2))
ok(PG("select count(*) from public.smm_drafts where lead_id = '%s'" % L2) == 0, 'a "no" gets no offer')
r = q("select public.smm_script_save('%s', '%s')" % (WS, J({'videos': 'My own words about videos.', 'puzzles': '', 'evil': 'x'})), OWN)
ok(r.get('ok') and r['script']['videos'] == 'My own words about videos.' and "didn't work at all" in r['script']['puzzles'] and 'evil' not in r['script'], 'custom texts are saved, an empty field is the default again')
ok(q("select public.smm_script_save('%s', '%s')" % (WS, J({'other': 'x' * 700})), OWN).get('error') == 'too_long' and q("select public.smm_script_save('%s', '{}')" % WS, U1).get('error') == 'not_allowed', 'too long and a member are refused')
ok(q("select public.smm_script_get('%s')" % WS, OWN)['script']['tried'].startswith('And what have you') and 'permission denied' in str(q("select public.smm_script_get('%s')" % WS, None, 'anon')), 'smm_script_get for the team, not for anon')
q("select public.smm_script_save('%s', '{\"on\": false}')" % WS, OWN)
L3 = '77777777-0000-0000-0000-000000000003'
PG("insert into public.smm_leads(id, workspace_id, platform, handle, ext_user_id, display_name, source, opener_at, opener_reply_at) values ('%s', '%s', 'instagram', 'max_ig', 'x-max', 'Max', 'manual', now() - interval '2 hours', now() - interval '100 minutes')" % (L3, WS))
PG("insert into public.smm_messages(workspace_id, lead_id, dir, body, at, origin) values ('%s', '%s', 'out', 'What is holding you back?', now() - interval '90 minutes', 'live'), ('%s', '%s', 'in', 'openings', now() - interval '2 minutes', 'live')" % (WS, L3, WS, L3))
ok(PG("select count(*) from public.smm_drafts where lead_id = '%s' and reason = 'Bridge to the app (personal link)'" % L3) == 1, 'script off = the old bridge right after the follow-up')
q("select public.smm_script_save('%s', '{\"on\": true}')" % WS, OWN)

# ================= 2. the road in the app =================
def inv(tok, claimed=None, email=None):
    PG("insert into public.lc126_invites(token, workspace_id, name, site, username, arrived_at, opened_at, claimed_uid, claimed_email, claimed_at, context) values ('%s', '%s', 'Anna Jansen', 'chesscom', 'anna', now() - interval '1 hour', now() - interval '1 hour', %s, %s, %s, '[]')"
       % (tok, WS, ("'%s'" % claimed) if claimed else 'null', ("'%s'" % email) if email else 'null', 'now()' if claimed else 'null'))
st = lambda tok, e, d=None: q("select public.lc138_step('%s', '%s', '%s')" % (tok, e, J(d or {})), None, 'anon')
col = lambda tok, c: PG("select %s from public.lc126_invites where token = '%s'" % (c, tok))
thread = lambda tok: PG("select coalesce(json_agg(json_build_object('kind', kind, 'body', body, 'cta', cta) order by id), '[]') from public.lc129_guest where token = '%s'" % tok)
T = 'tokPLAN0001'
inv(T)
ok(st('bad', 'review_done').get('error') == 'bad_token' and st('tokNOPE00000', 'review_done').get('error') == 'unknown' and st(T, 'hack').get('error') == 'event', 'bad token, unknown link and unknown event are refused')
ok(st(T, 'offer_seen').get('ok') and col(T, 'offer_seen_at is null'), 'the bonus clock never starts before the offer exists')
r = st(T, 'review_done')
th = thread(T)
ok(r['posted'] == 'tour' and th[-1]['kind'] == 'schedule' and th[-1]['cta'] == {'lc138': 'tour'} and '10 to 100 games' in th[-1]['body'] and 'Pro Tour' in th[-1]['body'],
   'after the complete review: one message, the schedule and 10 to 100 games take a moment, take the Pro Tour: ' + th[-1]['body'][:120])
st(T, 'review_done'); ok(len(thread(T)) == 1, 'a second review_done posts nothing')
ok(isinstance(r.get('messages'), list) and len(r['messages']) == 1 and r['state']['review_done'] and not r['state']['tour_done'], 'the answer carries the thread and the state')
r = st(T, 'tour_done')
th = thread(T)
ok(r['posted'] == 'plan' and th[-1]['cta'] == {'lc138': 'plan'} and 'Anna' in th[-1]['body'] and 'Working Points' in th[-1]['body'], 'after the tour: the card that opens the training schedule (their name in it)')
st(T, 'tour_done'); ok(len(thread(T)) == 2, 'once')
r = st(T, 'plan_open', {'weak': 'Move: missing what their last move threatens <b>'})
th = thread(T)
ok(r['posted'] == 'offer' and th[-1]['kind'] == 'offer' and th[-1]['cta'] == {'lc138': 'offer'} and 'Move: missing what their last move threatens b' in th[-1]['body'].replace('<', '').replace('>', '')
   and 'EUR 199.50 a year' in th[-1]['body'] and 'less than EUR 4 a week' in th[-1]['body'] and '<' not in th[-1]['body'], 'opening the schedule posts ONE Pro offer with the weakness (cleaned) and the founding price')
ok(r['state']['offer'] and r['state']['offer_seen_at'] is None and r['state']['bonus_tokens'] == 10, 'the offer exists, the clock has not started yet (not seen)')
st(T, 'plan_open'); ok(len(thread(T)) == 3, 'opening the schedule again posts no second offer')
r = st(T, 'offer_seen'); t1 = col(T, "to_char(offer_seen_at, 'HH24:MI:SS.US')")
st(T, 'offer_seen')
ok(r['state']['offer_seen_at'] and col(T, "to_char(offer_seen_at, 'HH24:MI:SS.US')") == t1 and r['state']['bonus_until'], 'the clock starts the first time the offer is on screen, once, with its end time')
ok(PG("select public.lc135_tick()")['checkin'] == 0, 'no check-in right after the offer')
PG("update public.lc126_invites set offer_seen_at = now() - interval '20 minutes' where token = '%s'" % T)
ok(PG("select public.lc135_tick()")['checkin'] == 1 and thread(T)[-1]['kind'] == 'checkin', 'the check-in comes 15 minutes after the offer was seen, when nothing was clicked')
r = st(T, 'other_offer')
th = thread(T)
ok(r['posted'] == 'choice' and th[-1]['kind'] == 'choice' and th[-1]['cta']['lc138'] == 'choice' and th[-1]['cta']['book_href'] == '/buy/ebook?src=dm_offer' and 'EUR 9.99' in th[-1]['body'] and 'free trial' in th[-1]['body'],
   '"Maybe another offer fits me better" posts ONE choice: the book or the free trial')
st(T, 'other_offer'); ok(len(thread(T)) == len(th), 'once')
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('%s', false, 'chat', 'no budget right now')" % T)
ok(not any(x['kind'] == 'downsell' for x in thread(T)), 'after the choice no second book offer, even on "no budget"')
st(T, 'choice_book'); st(T, 'choice_trial')
ok(col(T, 'choice') == 'book' and col(T, 'choice_at is not null'), 'the choice ends the road (the first choice is kept)')

# a click: no check-in; a paying member gets no offer
T2 = 'tokPLAN0002'; inv(T2)
st(T2, 'review_done'); st(T2, 'tour_done'); st(T2, 'plan_open'); st(T2, 'offer_seen'); st(T2, 'pro_click')
PG("update public.lc126_invites set offer_seen_at = now() - interval '30 minutes' where token = '%s'" % T2)
PG("select public.lc135_tick()")
ok(not any(x['kind'] == 'checkin' for x in thread(T2)) and col(T2, 'pro_click_at is not null'), 'after "Upgrade to Pro" no check-in')
T3 = 'tokPLAN0003'; inv(T3, claimed=U1, email='paid@x.be')
PG("insert into public.licenses(email, tier, revoked, source, kind) values ('paid@x.be', 2, false, 'stripe', 'pro')")
r = st(T3, 'plan_open')
ok(r['posted'] is None and col(T3, 'offer_at is null') and r['state']['paying'], 'a paying member gets no Pro offer')

# claimed links: the messages go to the coach chat
T4 = 'tokPLAN0004'; inv(T4, claimed=U2, email='bea@x.be')
r = st(T4, 'review_done')
ok(r['posted'] == 'tour' and r['messages'] == [] and PG("select count(*) from public.lc72_msgs where user_id = '%s' and (cta ->> 'lc138') = 'tour'" % U2) == 1, 'a signed-in person gets the messages in the coach chat')

# ================= 3. the bonus =================
st(T4, 'tour_done'); st(T4, 'plan_open'); st(T4, 'offer_seen')
PG("insert into public.lc45_payment_events(source, status, email, amount_cents, tier, session_id, created_at) values ('dm', 'done', 'bea@x.be', 19950, 'pro', 'cs_b1', now())")
ok(PG("select public.lc138_bonus_tick()")['bonus'] == 1 and PG("select tokens from public.lc36_token_credits where session_id = 'lc138:%s'" % T4) == 10
   and PG("select count(*) from public.lc72_msgs where user_id = '%s' and body like '%%10 bonus tokens%%'" % U2) == 1, 'a Pro payment by their e-mail inside the hour: 10 tokens on the account and a thank-you message')
ok(PG("select public.lc138_bonus_tick()")['bonus'] == 0 and PG("select count(*) from public.lc36_token_credits where session_id = 'lc138:%s'" % T4) == 1, 'once')
T5 = 'tokPLAN0005'; inv(T5, claimed=U1, email='late@x.be')
st(T5, 'review_done'); st(T5, 'tour_done'); st(T5, 'plan_open'); st(T5, 'offer_seen')
PG("update public.lc126_invites set offer_seen_at = now() - interval '3 hours' where token = '%s'" % T5)
PG("insert into public.lc45_payment_events(source, status, email, amount_cents, tier, session_id, created_at) values ('dm', 'done', 'late@x.be', 19950, 'pro', 'cs_l1', now())")
ok(PG("select public.lc138_bonus_tick()")['bonus'] == 0 and col(T5, 'bonus_at is null'), 'a payment after the hour gets no bonus')

# ================= 4. settings, report, guard, grants =================
r = q("select public.lc138_cfg_save('%s')" % J({'bonus_tokens': 500, 'bonus_minutes': 2, 'offer_body': 'Pro {price} {weak}', 'book_href': 'javascript:alert(1)'}), OWN)
ok(r.get('error') == 'href' and r.get('field') == 'book_href', 'a bad link is refused')
r = q("select public.lc138_cfg_save('%s')" % J({'bonus_tokens': 500, 'bonus_minutes': 2, 'price_line': 'EUR 99 a year'}), OWN)
ok(r.get('ok') and r['cfg']['bonus_tokens'] == 100 and r['cfg']['bonus_minutes'] == 5 and r['cfg']['price_line'] == 'EUR 99 a year', 'settings are clamped and saved')
ok(q("select public.lc138_cfg_save('%s')" % J({'offer_body': 'Pro for life'}), OWN).get('error') == 'lifetime', 'never "for life" in an offer')
ok('admin' in str(q("select public.lc138_cfg_save('{}')", U1)).lower() or 'not' in str(q("select public.lc138_cfg_save('{}')", U1)).lower(), 'a member cannot change the settings')
a = q("select public.lc135_admin(30)", OWN)
tot = a.get('totals', {})
ok(a.get('ok') and tot.get('review_done', 0) >= 4 and tot.get('offer_seen', 0) >= 3 and tot.get('book') == 1 and tot.get('bonus') == 1 and any(x.get('choice') == 'book' for x in a['rows']), 'the owner report has the whole road: ' + json.dumps(tot))
T6 = 'tokPLAN0006'; inv(T6)
PG("update public.lc126_invites set ev_n = 60, ev_at = now() where token = '%s'" % T6)
ok(st(T6, 'review_done').get('error') == 'rate', 'at most 60 events an hour per link')
for f in ["public.lc138_bonus_tick()", "public._lc138_cfg()", "public._lc138_rebuttal('%s', 'x')" % WS]:
    ok('permission denied' in str(q("select %s" % f, OWN)), 'internal %s is not callable' % f.split('(')[0])
ok(q("select public.lc138_state('%s')" % T, None, 'anon')['state']['choice'] == 'book', 'lc138_state for the link (anon, by the token)')
print('%d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
