# r996 (9.96.0): real Chromium, Supabase stubbed.
# LC132: the Pro tour (#pro-tour): the page, the coach card, Next opens the courses / the Trimbot / Working Points / Upgrades, the last
#        step offers the trial and the chat, End closes it; phone width.
# The PRO menu as buttons: in the coach chat (a tap sends "2") and in the guest sheet (a tap sends "3").
# #dm-funnel: Kyenzo's quick sends (PRO menu, 1 / 2 / 3, Product list) and the option editor of a menu word.
# LC122: Inbox "Fix tags now" and "Draft for open leads"; the Playbook's style + bridge card (save); the Bulk update tab (preview,
#        confirm, Send N by API through /smm/bulk/run, the Copy & open list). LC129's Trimbot draft ends with the Working Point,
#        the alarm signal and the active thought, and lists the other mistakes.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc42-onb', JSON.stringify({ step: 'done' }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
CALLS = []
OPTS = {'opts': [{'label': '1 · Explanation', 'say': '1'}, {'label': '2 · Video', 'say': '2'}, {'label': '3 · Interactive tour', 'say': '3'}]}
MENU = 'Pro in one line: the app finds your leaks and sends you to the exact course that fixes them. How do you want to see it?\n1. Explanation\n2. Video\n3. Interactive tour\nReply 1, 2 or 3.'
TH = {'msgs': [{'id': 1, 'owner': True, 'kind': 'trigger', 'body': MENU, 'cta': OPTS, 'at': '2026-12-09T09:00:00Z'}]}
CHAT = {'ok': True, 'allowed': True, 'msgs': [{'id': 5, 'owner': True, 'kind': 'auto', 'body': MENU, 'cta': OPTS, 't': '2026-12-09T09:00:00Z'}]}
OPTIONS = [{'n': 1, 'label': 'Explanation', 'body': 'A free engine tells you a move was bad.', 'video_url': '', 'href': '#upgrades', 'link_label': 'See Pro'},
           {'n': 2, 'label': 'Video', 'body': 'Here is the short video about Pro:', 'video_url': '', 'href': '#pro-tour', 'link_label': 'Or take the tour'},
           {'n': 3, 'label': 'Interactive tour', 'body': 'Take the 1-minute tour.', 'video_url': '', 'href': '#pro-tour', 'link_label': 'Start the tour'}]
ADMIN = {'ok': True, 'drafts': 0, 'cfg': {'welcome_on': True, 'welcome_body': 'Great, you made it.', 'feedback_on': True, 'feedback_delay_min': 3, 'feedback_mode': 'draft', 'feedback_body': 'x', 'pro_on': True, 'pro_delay_min': 10, 'pro_mode': 'draft', 'pro_body': 'x', 'triggers_on': True, 'list_intro': 'Send one word:'},
         'triggers': [{'id': 't1', 'word': 'PRO', 'kind': 'menu', 'title': 'Pro membership', 'body': 'Pro in one line.', 'video_url': '', 'link_href': '#upgrades', 'link_label': 'See Pro', 'enabled': True, 'sort': 10, 'hits': 4, 'options': OPTIONS}],
         'threads': [{'token': 'tok12345abc', 'name': 'Anna Peeters', 'username': 'anna_b', 'site': 'chesscom', 'platform': 'instagram', 'created_at': '2026-12-09T08:00:00Z', 'arrived_at': '2026-12-09T09:00:00Z', 'feedback_at': None, 'pro_at': None, 'claimed': False, 'email': None,
                      'card': None, 'review': '', 'game': None, 'unread': 0, 'messages': [{'id': 1, 'owner': True, 'kind': 'welcome', 'status': 'sent', 'body': 'Great, you made it.', 'at': '2026-12-09T09:00:00Z'}]}]}
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f', 'goal': 'g'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
WS = '11111111-1111-1111-1111-111111111111'
JOB = {'id': '99999999-9999-9999-9999-999999999999', 'name': 'Huge update', 'status': 'ready', 'template': 'x', 'fallback_url': 'https://x', 'pause_ms': 8000, 'batch': 10, 'created_at': '2026-12-09T09:00:00Z', 'updated_at': '2026-12-09T09:00:00Z',
       'counts': {'total': 3, 'pending': 3, 'sent': 0, 'discarded': 0, 'api_now': 2}, 'clicked': 0, 'claimed': 0}
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': [], 'members': []}, 'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []}, 'smm_abtests_report': {'ok': True, 'tests': []},
  'smm_openers_list': {'ok': True, 'openers': []},
  'smm_style': {'ok': True, 'style': {'n': 1387, 'greet': 'hey', 'cap': 0.92, 'dot': 0.06, 'emoji': 0.06, 'len': 169}, 'sample': 'Hey, thanks for the follow. How is your chess going?', 'bridge': 'That is exactly what I built my app for. {app_link}', 'bridge_custom': False, 'bridge_on': True, 'auto_open_drafts': True},
  'smm_retag': {'ok': True, 'changed': 12, 'linked': 1, 'tags': {}}, 'smm_open_drafts': {'ok': True, 'openers': 4, 'replies': 3, 'seeded': 0},
  'smm_funnel_save': {'ok': True},
  'smm_bulk_preview': {'ok': True, 'total': 3, 'api': 2, 'manual': 1, 'personal': True, 'template': 'x', 'rows': [{'lead': 'l1', 'handle': 'bob', 'platform': 'instagram', 'channel': 'api', 'text': 'hey Bob, huge update just dropped. [personal link]'},
      {'lead': 'l2', 'handle': 'cleo', 'platform': 'instagram', 'channel': 'api', 'text': 'hi Cleo, huge update just dropped. [personal link]'}, {'lead': 'l3', 'handle': 'dirk', 'platform': 'instagram', 'channel': 'manual', 'text': 'hey Dirk, huge update just dropped. [personal link]'}]},
  'smm_bulk_create': {'ok': True, 'id': JOB['id'], 'drafts': 3, 'api': 2, 'manual': 1},
  'smm_bulk_list': {'ok': True, 'jobs': [JOB]},
  'smm_bulk_get': {'ok': True, 'items': [{'draft': 'd3', 'lead': 'l3', 'handle': 'dirk', 'platform': 'instagram', 'body': 'hey Dirk, huge update just dropped. https://lanckrietchess.com/app.html?src=inv&inv=abc', 'status': 'pending', 'channel': 'manual'}]}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 4})
        if fn == 'lc129_arrive': return J(r, {'ok': True, 'first': False, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'feedback': True, 'card': True, 'messages': TH['msgs']})
        if fn == 'lc129_thread': return J(r, {'ok': True, 'claimed': False, 'name': 'Anna', 'messages': TH['msgs']})
        if fn == 'lc129_say': return J(r, {'ok': True, 'answered': True, 'messages': TH['msgs'] + [{'id': 9, 'owner': True, 'kind': 'trigger', 'body': 'Take the 1-minute tour.', 'cta': {'label': 'Start the tour', 'href': '#pro-tour'}, 'at': '2026-12-09T09:06:00Z'}]})
        if fn == 'lc129_admin': return J(r, ADMIN)
        if fn == 'lc129_owner_send': return J(r, {'ok': True, 'to': 'guest', 'body': 'x'})
        if fn in ('lc129_trigger_save',): return J(r, {'ok': True, 'trigger': {'word': 'PRO'}})
        if fn == 'lc72_me': return J(r, {'ok': True, 'code': '', 'title': '', 'tier': 0, 'owner': False, 'unread': 0, 'priority': False, 'priority_tokens': 5, 'review_tokens': 20, 'coach': 'Kyenzo'})
        if fn == 'lc72_chat_get': return J(r, CHAT)
        if fn == 'lc72_chat_send': return J(r, {'ok': True})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/bulk/run' in u:
        CALLS.append(['bulk_run', args]); return J(r, {'ok': True, 'sent': 2, 'failed': 0, 'manual': 0, 'stopped': None, 'api_left': 0, 'pending': 1, 'manual_left': 1})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=390, h=844, close=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r996-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    if close: pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    return c, pg
def go(pg, h, ms=1300):
    pg.evaluate("location.hash = '%s'" % h); pg.wait_for_timeout(ms)
def last(name):
    x = [c[1] for c in CALLS if c[0] == name]; return x[-1] if x else None
CARDTXT = "(() => { const c = document.querySelector('#lc132-card'); return c ? c.innerText : null; })()"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- LC132: the Pro tour ----------
    c, pg = fresh(br, 'tour', APP + '#pro-tour', MEMBER)
    try: pg.wait_for_function("!!document.querySelector('#lc132-card')", timeout=6000)
    except Exception: pass
    t = pg.evaluate(CARDTXT) or ''
    out('T1 the tour starts [page, card, mode choice, automatic + manual]', [pg.evaluate("!!document.querySelector('.lc132-page')"), bool(t), pg.evaluate("!!document.querySelector('#lc132-card [data-lc132=auto]')"), pg.evaluate("!!document.querySelector('#lc132-card [data-lc132=manual]')")])
    nx = lambda: (pg.evaluate("document.querySelector('#lc132-card [data-lc132=next]').click()"), pg.wait_for_timeout(1500))
    pg.evaluate("document.querySelector('#lc132-card [data-lc132=manual]').click()"); pg.wait_for_timeout(1500)
    t = pg.evaluate(CARDTXT) or ''
    out('T2 stop 1 of the Pro Tour (9.105.0) [the openings, every chapter, Next]', [pg.evaluate("location.hash"), 'every chapter' in t, pg.evaluate("!!document.querySelector('[data-lc132=next]')")])
    nx(); nx()
    out('T3 stop 3 [Trim, 10 tokens a day]', [pg.evaluate("location.hash"), '10' in (pg.evaluate(CARDTXT) or '')])
    nx()
    out('T4 stop 4 [the schedule on the MSPC System page]', [pg.evaluate("location.hash"), 'schedule' in (pg.evaluate(CARDTXT) or '')])
    nx(); nx(); nx()
    out('T5 last step [one Pro button (9.129.0: the first month), no Next]', [pg.evaluate("document.querySelectorAll('[data-lc132=up]').length"), pg.evaluate("!document.querySelector('[data-lc132=trial]')"), pg.evaluate("!document.querySelector('[data-lc132=next]')")])
    out('T6 phone [overflow-x, the card fits]', [pg.evaluate(OVER), pg.evaluate("document.querySelector('#lc132-card').getBoundingClientRect().width <= innerWidth")])
    pg.evaluate("document.querySelector('[data-lc132=back]').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-lc132=end]').click()"); pg.wait_for_timeout(400)
    out('T7 End [card gone, ring gone, lock gone, not resumed]', [pg.evaluate("!document.querySelector('#lc132-card')"), pg.evaluate("!document.querySelector('.lc132-ring')"), pg.evaluate("!document.querySelector('#lc132-lock')"), pg.evaluate("LC132._t.cur() === null")])
    # ---------- the PRO menu in the coach chat ----------
    go(pg, '#coach-chat', 2200)
    out('C1 coach chat [the menu with three buttons]', pg.evaluate("document.querySelectorAll('[data-lc72-opt]').length"))
    pg.evaluate("document.querySelector('[data-lc72-opt=\"2\"]').click()"); pg.wait_for_timeout(900)
    out('C2 a tap sends the number', (last('lc72_chat_send') or {}).get('p_body'))
    c.close()
    # ---------- the PRO menu in the guest sheet ----------
    c, pg = fresh(br, 'guest', APP + '?u=anna_b&site=chesscom&src=inv&inv=tok12345abc#home', close=False)
    pg.wait_for_timeout(1500)
    pg.evaluate("(() => { if (!document.querySelector('.lc129-sheet')) { const b = document.querySelector('[data-lc129-open]'); if (b) b.click(); } })()"); pg.wait_for_timeout(900)
    out('G1 guest sheet [three option buttons]', pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc129-opt]').length"))
    pg.evaluate("document.querySelector('.lc129-sheet [data-lc129-opt=\"3\"]').click()"); pg.wait_for_timeout(1000)
    out('G2 a tap sends 3 and the tour button shows', [(last('lc129_say') or {}).get('p_text'), pg.evaluate("!!document.querySelector('.lc129-sheet a[href=\"#pro-tour\"]')")])
    c.close()
    # ---------- #dm-funnel: quick sends and the option editor ----------
    c, pg = fresh(br, 'funnel', APP + '#dm-funnel', OWNER, 1280, 900)
    pg.wait_for_timeout(1500)
    pg.evaluate("(() => { const d = document.querySelector('[data-lc129-th]'); if (d) d.open = true; })()")
    out('F1 quick sends [5 buttons in the thread]', pg.evaluate("document.querySelectorAll('[data-lc129-th] [data-lc129-send]').length"))
    pg.evaluate("document.querySelector('[data-lc129-send][data-n=\"2\"]').click()"); pg.wait_for_timeout(900)
    a = last('lc129_owner_send') or {}
    out('F2 send option 2 [token, word, option]', [a.get('p_token'), a.get('p_word'), a.get('p_n')])
    out('F3 menu word [kind menu, 4 option rows, option 2 is Video]', pg.evaluate("(() => { const f = document.querySelector('[data-lc129-word=\"t1\"]'); return f ? [f.elements.kind.value, f.querySelectorAll('.lc129-opt').length, f.elements.o1_label.value] : null; })()"))
    pg.evaluate("(() => { const f = document.querySelector('[data-lc129-word=\"t1\"]'); f.elements.o1_video_url.value = 'https://youtu.be/pro'; f.requestSubmit(); })()"); pg.wait_for_timeout(800)
    s = (last('lc129_trigger_save') or {}).get('p') or {}
    out('F4 save the menu [kind, options, the video on option 2]', [s.get('kind'), len(s.get('options') or []), ((s.get('options') or [{}, {}])[1]).get('video_url')])
    # ---------- LC122: inbox tools, playbook style card, bulk update ----------
    go(pg, '#smm', 2500)
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=inbox]'); if (t) t.click(); })()"); pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelector('[data-lc122-retag]').click()"); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('[data-lc122-opendrafts]').click()"); pg.wait_for_timeout(800)
    out('S1 inbox tools [Fix tags called, Draft for open leads called]', [last('smm_retag') is not None, last('smm_open_drafts') is not None])
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=playbook]'); if (t) t.click(); })()"); pg.wait_for_timeout(1200)
    out('S2 playbook style card [your DMs counted, the sample, the bridge form]', pg.evaluate("(() => { const f = document.querySelector('[data-lc122-funnel]'); const c = f && f.closest('.lc122-card'); return c ? [/1,387|1387/.test(c.innerText), /How is your chess going/.test(c.innerText), !!f.elements.bridge] : null; })()"))
    pg.evaluate("(() => { const f = document.querySelector('[data-lc122-funnel]'); f.elements.bridge.value = 'Want the review? {app_link}'; f.requestSubmit(); })()"); pg.wait_for_timeout(800)
    s = (last('smm_funnel_save') or {}).get('p') or {}
    out('S3 save the bridge [text, bridge on]', [s.get('bridge_text'), s.get('bridge_on')])
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=bulk]'); if (t) t.click(); })()"); pg.wait_for_timeout(1200)
    out('B1 bulk tab [form with {app_link} in the message, the job list]', pg.evaluate("(() => { const f = document.querySelector('[data-lc122-bform]'); return f ? [/\\{app_link\\}/.test(f.elements.template.value), /Huge update/.test(document.querySelector('[data-lc122-body]').innerText)] : null; })()"))
    pg.evaluate("document.querySelector('[data-lc122-bform]').requestSubmit()"); pg.wait_for_timeout(1000)
    pv = last('smm_bulk_preview') or {}
    out('B2 preview [called with the template, 3 rows, API and Copy & open marked, Confirm]', [('{app_link}' in ((pv.get('p') or {}).get('template') or '')), pg.evaluate("document.querySelectorAll('.lc122-bpvr').length"), pg.evaluate("document.querySelectorAll('.lc122-ch.is-api').length"), pg.evaluate("!!document.querySelector('[data-lc122-bcreate]')")])
    pg.evaluate("document.querySelector('[data-lc122-bcreate]').click()"); pg.wait_for_timeout(1200)
    cr = (last('smm_bulk_create') or {}).get('p') or {}
    out('B3 confirm [confirm true, pause 8000 ms, follow-ups replaced]', [cr.get('confirm'), cr.get('pause_ms'), cr.get('replace_followups')])
    pg.evaluate("document.querySelector('[data-lc122-brun]').click()"); pg.wait_for_timeout(1500)
    out('B4 send by API [bulk/run called with the job and the batch]', [(last('bulk_run') or {}).get('bulk') == JOB['id'], (last('bulk_run') or {}).get('max')])
    pg.evaluate("(() => { if (!document.querySelector('.lc122-bjob.is-open')) document.querySelector('[data-lc122-bopen]').click(); })()"); pg.wait_for_timeout(1000)
    out('B5 the Copy & open list [one item with its personal link, Copy & open, I sent it]', pg.evaluate("(() => { const d = document.querySelectorAll('.lc122-bjob [data-lc122-draft]'); return [d.length, d[0] && /src=inv&inv=/.test(d[0].querySelector('textarea').value), !!(d[0] && d[0].querySelector('[data-lc122-copy]')), !!(d[0] && d[0].querySelector('[data-lc122-sent]'))]; })()"))
    c.close()
    c, pg = fresh(br, 'bulkphone', APP + '#smm', OWNER)
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=bulk]'); if (t) t.click(); })()"); pg.wait_for_timeout(1200)
    out('B6 phone [overflow-x]', pg.evaluate(OVER))
    # ---------- the Trimbot draft ----------
    out('R1 Trimbot draft [Working Point, alarm signal, active thought, other mistakes]', pg.evaluate("""(() => { const d = LC129._t.reviewDraft({ fen: '%s', san: 'Qxf7+', best: 'd3', no: 4, side: 'w', text: 'The queen can be taken.' }, { k: 'S', others: ['move 23.Nf3'] });
      return [/Your Working Point: Keep every piece defended\\./.test(d), /Alarm signal: A piece of yours has no defender\\./.test(d), /Active thought for the next game: “Which of my pieces is loose after my move\\?”/.test(d), /Other mistakes in this game: move 23\\.Nf3\\./.test(d)]; })()""" % FEN))
    out('R2 other mistakes from the review list', pg.evaluate("""JSON.stringify(LC129._t.othersOf([{ fen: '%s', loss: 9 }, { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', played: 'b8c6', loss: 3 }, { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1', played: 'e7e5', loss: 5 }], { fen: '%s' }))""" % (FEN, FEN)))
    c.close()
    c = mkctx(br, 390, 844, True); pg = c.new_page()
    pg.goto(BASE + '/version.json')
    out('E1 embedded copies', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; }; return [await one('lc72'), await one('lc122'), await one('lc129'), await one('lc132')]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
