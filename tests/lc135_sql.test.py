#!/usr/bin/env python3
"""PostgreSQL test for sql/20261210300000_lc135_dm_tour_checkin.sql (LC135, 9.99.0), on the real SQL chain of tests/lc132_sql.test.py
(lc122 ... lc122e, lc126, lc129, lc132, lc133, lc134).
lc135_event: the language, the tour start (manual / auto) and finish, a Pro tap and the gift are stored once; a wrong token, event or
language is refused; at most 60 events an hour per link. The calm check-in: only after the tour, after the delay, once, not when they said
no, postponed (never cancelled) while a message from Kyenzo or from them is less than 5 minutes old, never for a paying member, draft mode.
The downsell (the EUR 9.99 book): on "Not for me right now", on "no budget" / "not interested" words in the guest thread and in the coach
chat after sign-in, once per link, never for a paying member, never on our own messages. Kyenzo's own message changes no timestamp.
Owner settings (validation, admin only) and the owner report; anon cannot call the internal functions.
Run: python3 tests/lc135_sql.test.py (needs a local PostgreSQL 16)."""
import os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tests', 'lc132_sql.test.py')).read()
setup = src[:src.index('# ---------- style and default openers ----------')].replace("DB = 'lc132'", "DB = 'lc135'")
g = {'__file__': os.path.join(ROOT, 'tests', 'lc132_sql.test.py'), '__name__': 'lc135'}
exec(compile(setup, 'lc132-setup', 'exec'), g)
apply, S, q, PG, ok, OWN, PART, U1, U2, WS = (g[k] for k in ['apply', 'S', 'q', 'PG', 'ok', 'OWN', 'PART', 'U1', 'U2', 'WS'])
apply('lc133', S('20261210100000_lc133_meta_messenger_tags.sql'))
apply('lc134', S('20261210200000_lc134_outbound_queue.sql'))
# _lc100_paying lives in the lc100 file (Stripe licences); here: a licence of tier 2 or more
apply('paying stub', """create or replace function public._lc100_paying(p_email text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.licenses where lower(email) = lower(p_email) and tier >= 2 and not revoked) $$;""")
apply('lc135', S('20261210300000_lc135_dm_tour_checkin.sql'))
apply('lc135 again', S('20261210300000_lc135_dm_tour_checkin.sql'))
J = lambda o: json.dumps(o).replace("'", "''")

def inv(tok, name='Anna', ago='1 hour', claimed=None, email=None):
    PG("insert into public.lc126_invites(token, workspace_id, name, site, username, arrived_at, claimed_uid, claimed_email, claimed_at) values ('%s', '%s', '%s', 'chesscom', 'anna', now() - interval '%s', %s, %s, %s)"
       % (tok, WS, name, ago, ("'%s'" % claimed) if claimed else 'null', ("'%s'" % email) if email else 'null', 'now()' if claimed else 'null'))
ev = lambda tok, e, d=None: q("select public.lc135_event('%s', '%s', '%s')" % (tok, e, J(d or {})), None, 'anon')
col = lambda tok, c: PG("select %s from public.lc126_invites where token = '%s'" % (c, tok))
kinds = lambda tok: PG("select coalesce(json_agg(kind order by id), '[]') from public.lc129_guest where token = '%s' and status <> 'deleted'" % tok)
tick = lambda: PG("select public.lc135_tick()")
back = lambda tok, mins: PG("update public.lc126_invites set tour_done_at = now() - interval '%d minutes' where token = '%s'" % (mins, tok))

# ---------- events ----------
inv('tokAAAA1111')
r = ev('tokAAAA1111', 'lang', {'lang': 'ru'})
ok(r.get('ok') and r['state']['lang'] == 'ru' and col('tokAAAA1111', 'lang') == 'ru', 'the language is stored: ' + json.dumps(r.get('state')))
ok(ev('tokAAAA1111', 'lang', {'lang': 'r<u'}).get('error') == 'lang', 'a bad language code is refused')
ok(ev('bad', 'lang', {'lang': 'nl'}).get('error') == 'bad_token', 'a bad token is refused')
ok(ev('tokZZZZ9999', 'lang', {'lang': 'nl'}).get('error') == 'unknown', 'an unknown token is refused')
ok(ev('tokAAAA1111', 'hack', {}).get('error') == 'event', 'an unknown event is refused')
ev('tokAAAA1111', 'tour_start', {'mode': 'auto'})
ev('tokAAAA1111', 'tour_start', {'mode': 'manual'})
ok(col('tokAAAA1111', 'tour_mode') == 'auto' and col('tokAAAA1111', 'tour_started_at is not null'), 'the tour start and its mode are kept once (the first mode wins)')
r = ev('tokAAAA1111', 'tour_done')
t1 = col('tokAAAA1111', "to_char(tour_done_at, 'HH24:MI:SS.US')")
ev('tokAAAA1111', 'tour_done')
ok(r['state']['tour_done'] and col('tokAAAA1111', "to_char(tour_done_at, 'HH24:MI:SS.US')") == t1, 'the tour is done once (a second finish keeps the first time)')
ev('tokAAAA1111', 'pro_click'); ev('tokAAAA1111', 'gift')
ok(col('tokAAAA1111', 'pro_click_at is not null and gift_at is not null'), 'a Pro tap and the gift are stored')
ok(isinstance(r.get('messages'), list), 'the answer carries the thread for the guest')

# ---------- the check-in ----------
ok(tick()['checkin'] == 0 and 'checkin' not in kinds('tokAAAA1111'), 'no check-in before the delay (15 minutes)')
back('tokAAAA1111', 20)
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('tokAAAA1111', true, 'owner', 'Hey Anna, any questions?')")
ok(tick()['checkin'] == 0 and col('tokAAAA1111', 'checkin_at is null'), 'a message from Kyenzo 1 minute ago postpones the check-in (not cancelled)')
PG("update public.lc129_guest set created_at = now() - interval '6 minutes' where token = 'tokAAAA1111'")
ok(tick()['checkin'] == 1 and kinds('tokAAAA1111').count('checkin') == 1, 'after 5 quiet minutes the check-in goes out')
body = PG("select body from public.lc129_guest where token = 'tokAAAA1111' and kind = 'checkin'")
ok(body.startswith('Are you not convinced yet?') and 'help you' in body, 'the check-in text: ' + body)
ok(PG("select guest_unread from public.lc126_invites where token = 'tokAAAA1111'") >= 1, 'it counts as unread for the person (the badge)')
tick()
ok(kinds('tokAAAA1111').count('checkin') == 1, 'the check-in is sent once')
inv('tokBBBB2222'); ev('tokBBBB2222', 'tour_start'); back_ = PG("update public.lc126_invites set tour_started_at = now() - interval '1 hour' where token = 'tokBBBB2222'")
ok(tick()['checkin'] == 0, 'no check-in without a finished tour')
inv('tokCCCC3333', 'Pat', claimed=U2, email='pro@x.be'); ev('tokCCCC3333', 'tour_done'); back('tokCCCC3333', 30)
n72 = PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U2)
tick()
ok(col('tokCCCC3333', 'checkin_at is not null') and PG("select count(*) from public.lc72_msgs where user_id = '%s'" % U2) == n72, 'a paying member gets no check-in (marked, nothing sent)')
inv('tokDDDD4444', 'Dirk', claimed=U1, email='anna@x.be'); ev('tokDDDD4444', 'tour_done'); back('tokDDDD4444', 30)
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', 'how do I start the trial?')" % U1)
ok(tick()['checkin'] == 0, 'a signed-in member who just wrote in the coach chat: the check-in waits')
PG("update public.lc72_msgs set created_at = now() - interval '10 minutes' where user_id = '%s'" % U1)
tick()
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner and body like 'Are you not convinced yet?%%'" % U1) == 1, 'a signed-in member gets the check-in in the coach chat')
inv('tokEEEE5555'); ev('tokEEEE5555', 'tour_done'); back('tokEEEE5555', 60 * 24 * 8)
ok(tick()['checkin'] == 0, 'a tour of more than 7 days ago gets no check-in')

# ---------- the downsell ----------
inv('tokFFFF6666', 'Femke')
r = ev('tokFFFF6666', 'no_budget')
ok(r['sent'] and r['state']['downsell'] and kinds('tokFFFF6666').count('downsell') == 1, '"Not for me right now" sends the book once')
cta = PG("select cta from public.lc129_guest where token = 'tokFFFF6666' and kind = 'downsell'")
dsb = PG("select body from public.lc129_guest where token = 'tokFFFF6666' and kind = 'downsell'")
ok(cta['href'] == '/buy/ebook?src=dm_app' and '9.99' in cta['label'] and 'Femke' in dsb and '9.99' in dsb, 'the downsell: the book, EUR 9.99, the first name, the tracked link: ' + dsb[:80])
ok(not ev('tokFFFF6666', 'no_budget')['sent'] and kinds('tokFFFF6666').count('downsell') == 1, 'never twice')
inv('tokGGGG7777', 'Gert')
q("select public.lc129_say('tokGGGG7777', 'sorry, I have no money for this right now')", None, 'anon')
ok(kinds('tokGGGG7777').count('downsell') == 1 and col('tokGGGG7777', 'downsell_at is not null'), '"no money" in the guest thread brings the book')
inv('tokHHHH8888', 'Hilde')
q("select public.lc129_say('tokHHHH8888', 'niet geinteresseerd, bedankt')", None, 'anon')
ok(kinds('tokHHHH8888').count('downsell') == 1, '"niet geinteresseerd" (Dutch) brings the book')
inv('tokIIII9999', 'Ivo')
q("select public.lc129_say('tokIIII9999', 'what does Pro cost per month?')", None, 'anon')
ok('downsell' not in kinds('tokIIII9999'), 'a normal question gets no downsell')
PG("insert into public.lc129_guest(token, from_owner, kind, body) values ('tokIIII9999', true, 'owner', 'No money? Then start with the book.')")
ok('downsell' not in kinds('tokIIII9999'), 'our own message with the words never triggers (no loop)')
ok(not ev('tokCCCC3333', 'no_budget')['sent'], 'a paying member never gets the downsell')
# the coach chat after sign-in
inv('tokJJJJ0000', 'Jan', claimed=U1, email='anna@x.be')
PG("update public.lc126_invites set downsell_at = now() where token = 'tokDDDD4444'")
n72 = PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U1)
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', 'Too expensive for me as a student')" % U1)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U1) == n72 + 1 and col('tokJJJJ0000', 'downsell_at is not null'), '"too expensive" in the coach chat: the book in the coach chat, once')
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'chat', 'still too expensive')" % U1)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U1) == n72 + 1, 'and not again')
PG("insert into public.lc72_msgs(user_id, from_owner, kind, body) values ('%s', false, 'import', 'no money')" % U1)
ok(PG("select count(*) from public.lc72_msgs where user_id = '%s' and from_owner" % U1) == n72 + 1, 'an imported old message never triggers')

# ---------- Kyenzo's own message keeps the flow ----------
inv('tokKKKK1212', 'Karel'); ev('tokKKKK1212', 'tour_done')
before = PG("select row_to_json(x) from (select tour_done_at, checkin_at, downsell_at, feedback_at, pro_at from public.lc126_invites where token = 'tokKKKK1212') x")
r = q("select public.lc129_owner_say('tokKKKK1212', 'Hey Karel, I am here if you need me')", OWN)
after = PG("select row_to_json(x) from (select tour_done_at, checkin_at, downsell_at, feedback_at, pro_at from public.lc126_invites where token = 'tokKKKK1212') x")
ok(r.get('ok') and before == after, 'a manual message from Kyenzo changes no timestamp of the automatic flow')
back('tokKKKK1212', 30); PG("update public.lc129_guest set created_at = now() - interval '10 minutes' where token = 'tokKKKK1212'")
tick()
ok(kinds('tokKKKK1212').count('checkin') == 1, 'and the check-in still comes after it')

# ---------- rate guard ----------
inv('tokLLLL3434')
for i in range(60): ev('tokLLLL3434', 'lang', {'lang': 'nl'})
ok(ev('tokLLLL3434', 'lang', {'lang': 'de'}).get('error') == 'rate' and col('tokLLLL3434', 'lang') == 'nl', 'at most 60 events an hour per link')
PG("update public.lc126_invites set ev_at = now() - interval '61 minutes' where token = 'tokLLLL3434'")
ok(ev('tokLLLL3434', 'lang', {'lang': 'de'}).get('ok'), 'and the next hour it works again')

# ---------- settings and report (owner) ----------
ok('_error' in q("select public.lc135_cfg_save('%s')" % J({'checkin_delay_min': 5}), U1), 'a member cannot change the settings')
ok(q("select public.lc135_cfg_save('%s')" % J({'downsell_href': 'javascript:alert(1)'}), OWN).get('error') == 'href', 'a bad button link is refused')
ok(q("select public.lc135_cfg_save('%s')" % J({'checkin_body': '  '}), OWN).get('error') == 'empty', 'an empty text is refused')
r = q("select public.lc135_cfg_save('%s')" % J({'checkin_delay_min': 5000, 'checkin_mode': 'draft', 'downsell_body': 'Book for {name}: EUR 9.99', 'checkin_on': True}), OWN)
ok(r.get('ok') and r['cfg']['checkin_delay_min'] == 1440 and r['cfg']['checkin_mode'] == 'draft', 'the delay is capped at a day; draft mode is kept')
ok(PG("select settings ? 'welcome_body' or not (settings ? 'welcome_body') from public.lc129_cfg where id = 1") and PG("select (settings -> 'lc135') ? 'checkin_mode' from public.lc129_cfg where id = 1"), 'the settings sit under lc135 next to the LC129 settings')
q("select public.lc135_cfg_save('%s')" % J({'checkin_delay_min': 1}), OWN)
inv('tokMMMM5656'); ev('tokMMMM5656', 'tour_done'); back('tokMMMM5656', 3)
tick()
ok(PG("select status from public.lc129_guest where token = 'tokMMMM5656' and kind = 'checkin'") == 'draft', 'draft mode: the check-in waits for Kyenzo as a draft')
inv('tokNNNN7878', 'Nina'); ev('tokNNNN7878', 'no_budget')
ok('Book for Nina' in PG("select body from public.lc129_guest where token = 'tokNNNN7878' and kind = 'downsell'"), 'the owner\'s own downsell text is used')
rep = q("select public.lc135_admin(30)", OWN)
ok(rep.get('ok') and rep['totals']['tour_done'] >= 5 and rep['totals']['downsell'] >= 4 and rep['totals']['auto'] >= 1, 'the owner report: ' + json.dumps(rep.get('totals')))
ok('_error' in q("select public.lc135_admin(30)", U1), 'a member cannot read the report')
ok('_error' in q("select public.lc135_admin(30)", None, 'anon'), 'anon cannot read the report')
for fn in ["public.lc135_tick()", "public._lc135_downsell('tokAAAA1111')", "public._lc135_cfg()"]:
    ok('_error' in q("select " + fn, None, 'anon') and '_error' in q("select " + fn, U1), 'not callable by anon or members: ' + fn)

print('lc135_sql: %d passed, %d failed' % (g['P'], g['F']))
raise SystemExit(1 if g['F'] else 0)
