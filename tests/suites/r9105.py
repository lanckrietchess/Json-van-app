# r9105 (9.105.0): real Chromium, Supabase stubbed.
# LC140, every new player starts in Kyenzo's DM:
#  L. the landing page: no username box, one Download button; a link goes straight into the app (or stays on the download page by
#     Kyenzo's setting), the road is kept (lc140-arm); after the install "Open the app?" and, after "Not yet", the no-pressure bar
#     that stays on a reload.
#  N. a new person on the app: no first-run sheet, no "How did you find us?", Kyenzo's DM with the welcome and two boxes; a bad name is
#     refused; a name starts the review (the DM steps aside); a review that finds no games brings the boxes back with the reason.
#  R. the review in the DM: only the biggest mistake open, the install step (smart: "Continue in the browser" without a one-tap
#     install), the native prompt accepted = unlocked, then the message about the 100 games and the app tour comes by itself.
#  O. the Pro offer: Upgrade right now, the live price, Go on to the Pro Tour, Maybe I'm interested in another offer; the Pro Tour
#     (its own stops, labelled Pro Tour, Upgrade right now / Back to my messages at the end); the app tour keeps its own label.
#  S. #system: the live training schedule on top (As-Is, the mistakes with priority and severity, the next steps, "always up to
#     date"), the Google sign-in asked once with the reason.
#  W. owner #dm-funnel: the switches and the report per road. ?lc140=0: the old first-run sheet. Phone width.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
NEW = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"   # a new person (the harness seeds 'onboarded' when the key is missing)
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CALLS = []
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.', 'at': '2026-12-13T09:00:00Z'}]
WAIT = {'id': 21, 'owner': True, 'kind': 'chat', 'body': 'To make your personalized training schedule, I will take the time to analyse your last 100 games.', 'at': '2026-12-13T09:05:00Z', 'cta': {'lc138': 'tour'}}
OFFER = {'id': 22, 'owner': True, 'kind': 'chat', 'body': 'Knowing everything about you, I would highly recommend you to upgrade to Pro. For less than €4 a week, billed yearly, you will get the best results.', 'at': '2026-12-13T09:30:00Z', 'cta': {'lc138': 'offer'}}
F1 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
F2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2'
F3 = 'rnbqkb1r/pppp1ppp/5n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3'
ONB = {'step': 'done', 'user': 'anna_b', 'site': 'chesscom', 'g1': {'pgn': '1. e4 e5', 'color': 'w'},
       'm': {'list': [{'fen': F1, 'no': 4, 'played': {'from': 'h5', 'to': 'e5', 'san': 'Qxe5+'}, 'bestUci': 'h5f7', 'bestSan': 'Qxf7#', 'loss': 9.9, 'oppUci': 'g8f6'},
                      {'fen': F2, 'no': 2, 'played': {'from': 'f7', 'to': 'f6', 'san': 'f6'}, 'bestUci': 'b8c6', 'bestSan': 'Nc6', 'loss': 2.1},
                      {'fen': F3, 'no': 3, 'played': {'from': 'd1', 'to': 'e2', 'san': 'Qe2'}, 'bestUci': 'd2d3', 'bestSan': 'd3', 'loss': 0.8}]}}
CFG = {'v': {'on': True, 'entry': 'app', 'gate': 'smart', 'road': 'tour'}}
STATE = {'messages': list(WELCOME)}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc140_cfg_public': v = CFG['v']; return J(r, {'ok': True, 'on': v['on'], 'entry': v['entry'], 'gate': v['gate']})
        if fn == 'lc140_cfg_save': return J(r, {'ok': True, 'cfg': dict(CFG['v'], **(args.get('p') or {}))})
        if fn == 'lc129_admin': return J(r, {'ok': True, 'cfg': {'feedback_delay_min': 3, 'feedback_mode': 'draft', 'pro_mode': 'draft'}, 'threads': [], 'triggers': [], 'drafts': 0})
        if fn == 'lc140_entry_report': return J(r, {'ok': True, 'days': 30, 'arms': {'app': 40, 'landing': 38}, 'steps': {'app': {'dm_open': 40, 'dm_claim': 22, 'gate_install': 9}, 'landing': {'dm_open': 12, 'dm_claim': 7, 'install': 10}}})
        if fn == 'lc136_session':
            return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': not args.get('p_token'), 'source': args.get('p_source'), 'platform': args.get('p_platform') or '',
                         'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': bool(args.get('p_username')), 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread') and args.get('p_token') == 'goneTOKEN001': return J(r, {'ok': False, 'error': 'unknown'})   # a conversation that no longer exists
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': STATE['messages']})
        if fn == 'lc138_step':
            e = args.get('p_event')
            if e == 'review_done': STATE['messages'] = STATE['messages'] + [WAIT]
            if e == 'plan_open': STATE['messages'] = STATE['messages'] + [OFFER]
            return J(r, {'ok': True, 'posted': e, 'state': {'now': '2026-12-13T09:30:00Z'}, 'messages': STATE['messages']})
        if fn == 'lc138_state': return J(r, {'ok': True, 'state': {'now': '2026-12-13T09:30:00Z'}})
        if fn in ('lc129_card', 'lc135_event', 'lc94_step', 'lc139_reason', 'lc137_variant'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900, wait=3500, cfg=None):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9105-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if cfg: pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now(), v: %s }))" % _json.dumps(cfg))
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def steps(): return sorted(set(a.get('p_step') for a in calls('lc94_step')))
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
_G5 = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'
def games5(r):   # one lost game of "tester" on Chess.com
    u = r.request.url; H = {'access-control-allow-origin': '*', 'content-type': 'application/json'}
    if '/pub/player/tester' not in u: return r.fulfill(status=404, headers=H, body='{}')
    if u.endswith('/archives'): return r.fulfill(status=200, headers=H, body=_json.dumps({'archives': ['https://api.chess.com/pub/player/tester/games/2026/12']}))
    if '/games/2026/12' in u:
        g = {'uuid': 'g1', 'url': 'https://www.chess.com/game/live/901', 'rules': 'chess', 'rated': True, 'time_class': 'rapid', 'end_time': 1797900000, 'white': {'username': 'tester', 'result': 'checkmated', 'rating': 1010},
             'black': {'username': 'rival', 'result': 'win', 'rating': 1022}, 'pgn': '[White "tester"]\n[Black "rival"]\n[Result "0-1"]\n\n' + _G5}
        return r.fulfill(status=200, headers=H, body=_json.dumps({'games': [g]}))
    if u.endswith('/stats'): return r.fulfill(status=200, headers=H, body=_json.dumps({'chess_rapid': {'last': {'rating': 1010}, 'record': {'win': 5, 'loss': 5, 'draw': 0}}}))
    return r.fulfill(status=200, headers=H, body=_json.dumps({'username': 'tester'}))
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- L. the landing page ----------
    c, pg = fresh(br, 'landing', BASE + '/', '', 390, 844, 2500)
    out('L1 the landing page [no username box, no quick start, one line to download the app]', [pg.evaluate(HAS('#lc94-qs')), pg.evaluate(HAS('#lc140-dl input')), pg.evaluate(TXT('#lc140-dl [data-install]')),
        pg.evaluate("!/username/i.test(document.querySelector('.mission-band').innerText)")])
    pg.evaluate("window.__lc140After('accepted')"); pg.wait_for_timeout(300)
    out('L2 after the install [Open the app?]', [pg.evaluate(TXT('#lc140-ask h3')), pg.evaluate("document.querySelector('#lc140-ask [data-lc140-go]').getAttribute('href')"), pg.evaluate(TXT('#lc140-ask [data-lc140-later]'))])
    click(pg, '#lc140-ask [data-lc140-later]', 400)
    out('L3 Not yet [the bar at the top, kept]', [pg.evaluate(TXT('#lc140-bar')), pg.evaluate("localStorage.getItem('lc140-bar')"), pg.evaluate("document.querySelector('#lc140-bar').getBoundingClientRect().top")])
    pg.reload(); pg.wait_for_timeout(1500)
    out('L4 a reload [the bar stays]', pg.evaluate(HAS('#lc140-bar')))
    pg.evaluate("window.__lc140After('guide')"); pg.wait_for_timeout(300)
    out('L5 iPhone after the 2 steps [open it from the Home Screen]', pg.evaluate(TXT('#lc140-ask p')).startswith('Then open Lanckriet Chess from your Home Screen'))
    out('L6 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    c, pg = fresh(br, 'link-app', BASE + '/?src=ig_bio', '', 390, 844, 3000, CFG['v'])
    out('L7 a link, setting app [straight into the chat of /start, the road kept]', [pg.evaluate("location.pathname"), pg.evaluate("localStorage.getItem('lc140-arm')")])
    c.close()
    c, pg = fresh(br, 'link-landing', BASE + '/?src=ig_bio', '', 390, 844, 2500, {'on': True, 'entry': 'landing', 'gate': 'smart'})
    out('L8 a link, setting landing [the download page first, visible, the road kept]', [pg.evaluate("location.pathname"), pg.evaluate("localStorage.getItem('lc140-arm')"),
        pg.evaluate("getComputedStyle(document.body).visibility"), pg.evaluate(HAS('#lc140-dl [data-install]'))])
    c.close()
    c, pg = fresh(br, 'link-nocache', BASE + '/?src=tt_bio', '', 390, 844, 3500)
    out('L9 a link without a cached setting [the setting is read, then the chat of /start]', [pg.evaluate("location.pathname"), 'lc140_cfg_public' in [x[0] for x in CALLS]])
    c.close()
    # ---------- N. a new person on the app ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    c, pg = fresh(br, 'new', APP + '?src=ig_bio', NEW, 390, 844, 5000)
    out('N1 no first-run sheet, no source question [onboarding form, LC80 welcome, attribution sheet]', [pg.evaluate(HAS('#onb')), pg.evaluate("Array.from(document.querySelectorAll('.sheet-wrap')).map(s => s.innerText.slice(0, 40))"),
        pg.evaluate(HAS('.lc30-ask'))])
    out('N2 Kyenzo\'s DM [open, the welcome, two boxes, the button]', [pg.evaluate(HAS('.lc129-sheet')), pg.evaluate(TXT('.lc129-sheet .lc129-m p')).startswith('So happy that you made it!'),
        pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc140-claim] input').length"), pg.evaluate(TXT('.lc129-sheet [data-lc140-claim] button'))])
    s = last('lc136_session') or {}
    out('N3 the DM session [source from the link, Instagram, no name yet; funnel dm_open + arm_app]', [s.get('p_source'), s.get('p_platform'), s.get('p_username'), 'dm_open' in steps(), 'arm_app' in steps()])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.requestSubmit(); })()"); pg.wait_for_timeout(300)
    out('N4 nothing typed [the reason, the DM stays]', [pg.evaluate(TXT('[data-lc140-err]')), pg.evaluate(HAS('.lc129-sheet'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'bad name!'; f.requestSubmit(); })()"); pg.wait_for_timeout(300)
    out('N5 a bad name [refused]', pg.evaluate(TXT('[data-lc140-err]')))
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'https://www.chess.com/member/Anna_B'; f.elements.li.value = 'anna_li'; f.requestSubmit(); })()"); pg.wait_for_timeout(2500)
    s = last('lc136_session') or {}
    out('N6 the name [profile link read, both kept on the profile, the session gets it, dm_claim, the DM steps aside for the review]', [s.get('p_username'), s.get('p_site'),
        pg.evaluate("[(App.profile || {}).chess_com_username, (App.profile || {}).lichess_username]"), 'dm_claim' in steps(), pg.evaluate(HAS('.lc129-sheet:not(.lc129-page)'))])
    pg.wait_for_timeout(4000)
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-lc42-abort], .sheet-wrap [data-close]').forEach(b => b.click())"); pg.wait_for_timeout(2500)
    out('N7 no games found [the DM comes back with the reason and the boxes]', [pg.evaluate(HAS('.lc129-sheet [data-lc140-claim]')), pg.evaluate(TXT('.lc129-sheet [data-lc140-err]'))])
    pg.wait_for_timeout(5000)
    out('N8 counting [no games: not a finished review, no mistake seen]', ['first_review_done' in steps(), 'review_seen' in steps()])
    c.close()
    # ---------- R. the review in the DM, the install step ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    PRE = ("localStorage.setItem('lc42-onb', JSON.stringify(%s)); localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL01', at: Date.now(), arrived: Date.now(), cardSent: Date.now() }));"
           " localStorage.setItem('lc136-start', JSON.stringify({ v: 1, at: Date.now(), source: 'ig_bio', platform: 'instagram', token: 'tokGENERAL01', kind: 'general', u: 'anna_b', site: 'chesscom', named: 'anna_b' }));") % _json.dumps(ONB)
    c, pg = fresh(br, 'review', APP, PRE, 390, 844, 5000)
    out('R1 back in the DM after the review [the DM opened by itself, the review card]', [pg.evaluate(HAS('.lc129-sheet')), pg.evaluate(HAS('.lc129-sheet [data-lc135-rev]'))])
    for _i in range(12):
        if 'review_seen' in steps(): break
        pg.wait_for_timeout(700)
    out('R1b counting [their first mistake is on the screen: review_seen]', 'review_seen' in steps())
    out('R2 only the biggest mistake is open [locked chips, the install step, no next step yet]', [pg.evaluate("document.querySelectorAll('.lc129-sheet .lc135-chip.is-locked').length"),
        pg.evaluate(TXT('.lc129-sheet [data-lc140-gate] .lc140-gk')), pg.evaluate(HAS('.lc129-sheet [data-lc135-next]')), 'gate_seen' in steps(), len(calls('lc138_step'))])
    out('R3 smart, no one-tap install here [Continue in the browser offered]', pg.evaluate(TXT('.lc129-sheet [data-lc140-skip]')))
    click(pg, '.lc129-sheet .lc135-chip.is-locked', 500)
    out('R4 a locked mistake [the install step shakes]', pg.evaluate("document.querySelector('.lc129-sheet [data-lc140-gate]').classList.contains('is-shake')"))
    pg.evaluate("window.__lcBip = { prompt() { window.__prompted = 1 }, userChoice: Promise.resolve({ outcome: 'accepted' }) }")
    click(pg, '.lc129-sheet [data-lc140-install]', 3500)
    out('R5 the native prompt, accepted [prompted, unlocked, gate_install]', [pg.evaluate("window.__prompted"), pg.evaluate("document.querySelectorAll('.lc129-sheet .lc135-chip.is-locked').length"), 'gate_install' in steps()])
    out('R6 the next message comes by itself [review_done sent once, the 100 games and the app tour, the tour buttons]', [[a.get('p_event') for a in calls('lc138_step')].count('review_done'),
        pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m p')).some(p => /last 100 games/.test(p.innerText))"), pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc135-tour]').length")])
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove())")
    pg.evaluate("window.__lc132Speed = 0.05; LC135.startTour('manual')"); pg.wait_for_timeout(900)
    out('R7 the app tour [labelled App tour, 6 stops]', [pg.evaluate(TXT('#lc132-card .lc132-k')), pg.evaluate("document.querySelectorAll('#lc132-card .lc132-dots i').length")])
    pg.evaluate("LC132.end(false)"); pg.wait_for_timeout(300)
    c.close()
    # ---------- O. the Pro offer and the Pro Tour ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME) + [WAIT, OFFER]
    c, pg = fresh(br, 'offer', APP, PRE + " localStorage.setItem('lc140', JSON.stringify({ installedAt: Date.now(), dmBack: Date.now() })); localStorage.setItem('lc135', JSON.stringify({ reviewed: Date.now(), t: 'tokGENERAL01' }));", 390, 844, 4000)
    pg.evaluate("if (!document.querySelector('.lc129-sheet')) LC129.open()"); pg.wait_for_timeout(1200)
    out('O1 the offer [Upgrade right now, the price line, Go on to the Pro Tour, Maybe I\'m interested in another offer]', [pg.evaluate(TXT('.lc129-sheet [data-lc138-pro]')), pg.evaluate(TXT('.lc129-sheet [data-lc138-price]')),
        pg.evaluate(TXT('.lc129-sheet [data-lc138-protour]')), pg.evaluate(TXT('.lc129-sheet [data-lc138-other]'))])
    pg.evaluate("window.__lc132Speed = 0.05"); click(pg, '.lc129-sheet [data-lc138-protour]', 900)
    out('O2 the Pro Tour [running, labelled Pro Tour, the mode question, the DM steps aside]', [pg.evaluate("LC132.running()"), pg.evaluate(TXT('#lc132-card .lc132-k')), pg.evaluate(TXT('#lc132-card h3')), pg.evaluate(HAS('.lc129-sheet:not(.lc129-page)'))])
    click(pg, '#lc132-card [data-lc132="manual"]', 1200)
    out('O2b the Pro stops [7 dots]', [pg.evaluate(TXT('#lc132-card .lc132-k')), pg.evaluate("document.querySelectorAll('#lc132-card .lc132-dots i').length")])
    titles = []
    for i in range(7):
        titles.append(pg.evaluate(TXT('#lc132-card h3')) + ' @' + pg.evaluate("location.hash"))
        if pg.evaluate(HAS('#lc132-card [data-lc132="up"]')): break
        click(pg, '#lc132-card [data-lc132="next"]', 1100)
    out('O3 the Pro stops [title @ page]', titles)
    out('O4 the end [Upgrade right now, Back to my messages]', [pg.evaluate(TXT('#lc132-card [data-lc132="up"]')), pg.evaluate(TXT('#lc132-card [data-lc132="dm"]'))])
    click(pg, '#lc132-card [data-lc132="dm"]', 2000)
    out('O5 back to my messages [tour over, the DM open at the offer, pro_tour_done]', [pg.evaluate("LC132.running()"), pg.evaluate(HAS('.lc129-sheet [data-lc138-offer]')), 'pro_tour_done' in steps()])
    c.close()
    # ---------- S. #system: the live training schedule ----------
    CALLS.clear()
    c, pg = fresh(br, 'system', APP + '#system', PRE + ";localStorage.setItem('lc140', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('lc140') || '{}'), { installedAt: Date.now() })));localStorage.setItem('lc186', JSON.stringify({ at: Date.now(), full: Date.now() }))", 390, 844, 6000)   # 9.109.0: installed, so the install wall steps aside and the Google question comes
    out('S1 the schedule on top [title, the three parts, always up to date]', [pg.evaluate(TXT('[data-lc140-sched] .lc140-k')), pg.evaluate("Array.from(document.querySelectorAll('[data-lc140-sched] .lc140-h3')).map(h => h.innerText)"),
        pg.evaluate(TXT('[data-lc140-sched] .lc140-live')).startswith('Always up to date')])
    out('S2 the Google question [once, with the reason, the Google button]', [pg.evaluate(TXT('.sheet-wrap .lc140-gsheet p, .lc140-gsheet p')).startswith('All your data is stored on this device') if pg.evaluate(HAS('.lc140-gsheet')) else pg.evaluate("Array.from(document.querySelectorAll('.sheet-wrap')).map(s => s.innerText.slice(0, 60))"),
        pg.evaluate(HAS('.lc140-gsheet [data-lc39-google]'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"); pg.wait_for_timeout(400)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(800); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(3500)
    out('S3 the next visit [no second question within 3 days, plan_seen]', [pg.evaluate(HAS('.lc140-gsheet')), 'plan_seen' in steps()])
    out('S4 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- W. the owner, and the old road ----------
    CALLS.clear()
    c, pg = fresh(br, 'owner', APP + '#dm-funnel', OWNER, 1280, 900, 4500)
    pg.wait_for_timeout(1500)
    out('W1 the owner card [title, the switches, the report per road]', [pg.evaluate(TXT('[data-lc140-own] h2')), pg.evaluate("Array.from(document.querySelectorAll('[data-lc140-cfg] select')).map(s => s.name + '=' + s.value)"),
        pg.evaluate("document.querySelectorAll('.lc140-rep tbody tr').length"), pg.evaluate(TXT('.lc140-rep thead'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-cfg]'); f.elements.entry.value = 'split'; f.requestSubmit(); })()"); pg.wait_for_timeout(1200)
    out('W2 save [the call, the local copy]', [(last('lc140_cfg_save') or {}).get('p'), pg.evaluate("JSON.parse(localStorage.getItem('lc140-cfg')).v.entry")])
    c.close()
    CALLS.clear()
    c, pg = fresh(br, 'off', APP + '?lc140=0', NEW, 1280, 900, 4500)
    out('W3 ?lc140=0 [no DM first, the old first-run road]', [pg.evaluate(HAS('.lc129-sheet')), len(calls('lc136_session')), pg.evaluate("document.querySelectorAll('.sheet-wrap, .lc30-ask').length") > 0])
    out('E1 embedded copies [lc140, lc129, lc132, lc135, lc136, lc138] + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0 }; return [await one('lc140'), await one('lc129'), await one('lc132'), await one('lc135'), await one('lc136'), await one('lc138'), CONFIG.version] })()"))
    c.close()
    # ---------- P. 9.112.0: a phone in Instagram's browser: the username is the only input, the chat box too ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    c, pg = fresh(br, 'phone-wait', APP + '?src=dm1', NEW, 390, 640, 5000)
    out('P1 while the username is missing [the chat box asks the username, its button, on screen; tip and content bar hidden; no sideways scroll; no badge pop-up]', [pg.evaluate("document.querySelector('.lc129-sheet form[data-lc129-say] input').placeholder"),
        pg.evaluate(TXT('.lc129-sheet form[data-lc129-say] button')),
        pg.evaluate("(() => { const r = document.querySelector('.lc129-sheet form[data-lc129-say] button').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()"),
        pg.evaluate("(() => { const b = document.querySelector('.lc129-sheet .lc141-bar'); return b ? getComputedStyle(b).display : 'none'; })()"),
        pg.evaluate("document.documentElement.scrollWidth - innerWidth"), pg.evaluate("Array.from(document.querySelectorAll('body *')).some(e => /Status unlocked/.test(e.textContent || '') && e.offsetParent && e.children.length < 6)")])
    pg.screenshot(path='/tmp/r9105-p1.png')
    pg.evaluate("(() => { const f = document.querySelector('.lc129-sheet form[data-lc129-say]'); f.elements.t.value = 'hello Kyenzo, what does it cost'; f.requestSubmit(); })()"); pg.wait_for_timeout(800)
    out('P2 a normal message while waiting [no review started, it goes to Kyenzo, the hint]', [pg.evaluate("LC140._t.st().claim || null"), any('hello Kyenzo' in _json.dumps(a) for a in calls('lc129_say')),
        pg.evaluate(TXT('.lc129-sheet [data-lc140-err]'))])
    # 9.125.0: a name that neither site knows is said at once (no review that cannot work)
    pg.evaluate("(() => { const f = document.querySelector('.lc129-sheet form[data-lc129-say]'); f.elements.t.value = 'nosuchname99'; f.requestSubmit(); })()"); pg.wait_for_timeout(900)
    out('P2b a typo in the chat box [no review, not sent, the words]', [pg.evaluate("LC140._t.st().claim || null"), any('nosuchname99' in _json.dumps(a) for a in calls('lc129_say')), pg.evaluate(TXT('.lc129-sheet [data-lc140-err]'))])
    pg.route('https://api.chess.com/pub/player/anna_b', lambda r: r.fulfill(status=200, content_type='application/json', body='{"username":"anna_b"}'))
    pg.evaluate("(() => { const f = document.querySelector('.lc129-sheet form[data-lc129-say]'); f.elements.t.value = '@Anna_B'; f.requestSubmit(); })()"); pg.wait_for_timeout(5000)
    s = last('lc136_session') or {}
    out('P3 a username typed in the chat box [it starts the review: the name, dm_claim, not sent as a message]', [s.get('p_username'), 'dm_claim' in steps(), any('Anna_B' in _json.dumps(a) for a in calls('lc129_say'))])
    c.close()
    # ---------- Q. 9.125.1: a device whose conversation is gone on the server (a tester's thread is wiped after 6 hours, deleted data) ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    GONE = NEW + "; localStorage.setItem('lc126-inv', JSON.stringify({ t: 'goneTOKEN001', at: Date.now() - 9 * 36e5, arrived: Date.now() - 9 * 36e5, via: 'general' })); localStorage.setItem('lc136-start', JSON.stringify({ v: 1, at: Date.now() - 9 * 36e5, lead: '', platform: '', source: 'direct', token: 'goneTOKEN001', ok: true, kind: 'general' }))"
    c, pg = fresh(br, 'gone', APP + '#dm', GONE, 390, 844, 5000)
    out('Q1 a conversation that is gone [a new one is started, the welcome is there, the username box too]', [[a.get('p_token') for a in calls('lc136_session')], pg.evaluate("(JSON.parse(localStorage.getItem('lc126-inv')) || {}).t"),
        pg.evaluate(TXT('.lc129-sheet .lc129-m p')).startswith('So happy that you made it!'), pg.evaluate(HAS('.lc129-sheet [data-lc140-claim] input'))])
    # the first review: a way out on the card, the DM comes back
    pg.route('https://api.chess.com/**', games5)
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'tester'; f.requestSubmit(); })()")
    try: pg.wait_for_selector('.lc42-tease .lc42-x', timeout=60000)
    except Exception: pass
    pg.wait_for_timeout(1200)
    out('Q2 the card of the first review [a close button of 44 px on the screen, air above the first line]', pg.evaluate("(() => { const x = document.querySelector('.lc42-tease .lc42-x'); if (!x) return 'none'; const r = x.getBoundingClientRect(), s = x.closest('.sheet') || x.closest('.lc42-tease'), f = s.querySelector('.lc45-coachrow, .lc42-m').getBoundingClientRect(); return [Math.round(r.width) >= 44 && Math.round(r.height) >= 44, r.top >= 0 && r.right <= innerWidth, f.top - s.getBoundingClientRect().top >= 14]; })()"))
    pg.evaluate("(document.querySelector('.lc42-tease .lc42-x') || {click() {}}).click()"); pg.wait_for_timeout(3500)
    out('Q3 closed [the card is gone, Kyenzo\'s DM with the review]', [pg.evaluate("!document.querySelector('.lc42-tease')"), pg.evaluate("location.hash"), pg.evaluate("!!document.querySelector('.lc129-sheet .lc135-rev, .lc129-sheet [data-lc135]') || /Mistake/.test((document.querySelector('.lc129-sheet') || {}).textContent || '')")])
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]   # a toast vibrates before the first tap
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
