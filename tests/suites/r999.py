# r999 (9.99.0): real Chromium, Supabase stubbed.
# LC135: the language bar in the DM (the note for a language other than English / Dutch, Kyenzo's own words never translated),
#        the review card of the last lost game (since 9.102.0 complete: every mistake open, Previous / Next; What went wrong, Your
#        thought process (9.111.0: What happened, in plain chess), What you should have thought (M / S / P / C), Working point with Alarm signal and Active thought), the
#        board large with × (find the move, show both moves, Esc); "I've seen my review" brings the tour message (LC138, stubbed);
#        back from the tour the schedule card; notifications (Kyenzo, a friend, queued during the tour).
# LC132: the tour from the DM: manual (the lock swallows taps outside the card, a foreign route change is undone, Ranked is
#        pointed at and not opened, the last stop goes back to the messages) and automatic (every stop by itself, the English voice
#        with en-GB even in Dutch, mute, pause, then back to the DM); the coach chat gets the bar; #dm-funnel the state and settings.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
TOK = 'tok12345abc'
F1 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
F2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
F3 = 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3'
ONB = {'step': 'done', 'user': 'anna_b', 'site': 'chesscom', 'g1': {'pgn': '1. e4 e5', 'color': 'w'},
       'm': {'list': [{'fen': F2, 'no': 2, 'played': {'from': 'f2', 'to': 'f3', 'san': 'f3'}, 'bestUci': 'g1f3', 'bestSan': 'Nf3', 'loss': 0.6, 'oppUci': 'e7e5'},
                      {'fen': F1, 'no': 4, 'played': {'from': 'h5', 'to': 'e5', 'san': 'Qxe5+'}, 'bestUci': 'h5f7', 'bestSan': 'Qxf7#', 'loss': 9.9, 'oppUci': 'g8f6', 'prevFen': 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'},
                      {'fen': F3, 'no': 3, 'played': {'from': 'e4', 'to': 'd5', 'san': 'exd5'}, 'bestUci': 'f3e5', 'bestSan': 'Nxe5', 'loss': 2.1, 'oppUci': 'd7d5'}]}}
PRE = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc129-revseen', '0');"
       " localStorage.setItem('lc42-onb', JSON.stringify(%s));"
       " localStorage.setItem('lc126-inv', JSON.stringify({ t: '%s', u: 'anna_b', site: 'chesscom', at: Date.now(), arrived: Date.now() }));") % (_json.dumps(ONB), TOK)
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
EXTRA = []
MSGS = [{'id': 1, 'owner': True, 'kind': 'welcome', 'body': 'Great, you made it.', 'at': '2026-12-09T09:00:00Z'},
        {'id': 2, 'owner': False, 'kind': 'chat', 'body': 'thanks coach', 'at': '2026-12-09T09:01:00Z'},
        {'id': 3, 'owner': True, 'kind': 'owner', 'body': 'Hey Anna, Kyenzo here himself.', 'at': '2026-12-09T09:02:00Z'}]
BOOK = {'id': 4, 'owner': True, 'kind': 'downsell', 'body': 'No problem at all, Anna. Start with my book for EUR 9.99.', 'cta': {'label': 'Get the book · EUR 9.99', 'href': '/buy/ebook?src=dm_app'}, 'at': '2026-12-09T09:05:00Z'}
TOURMSG = {'id': 9, 'owner': True, 'kind': 'schedule', 'body': 'Great, that was your complete game review. Take the Pro Tour meanwhile.', 'cta': {'lc138': 'tour'}, 'at': '2026-12-09T09:06:00Z'}
PLANMSG = {'id': 10, 'owner': True, 'kind': 'schedule', 'body': 'Your personal training schedule is ready, Anna.', 'cta': {'lc138': 'plan'}, 'at': '2026-12-09T09:16:00Z'}
STATE = {'lang': None, 'tour_done': False, 'downsell': False, 'claimed': False}
CHAT = {'ok': True, 'allowed': True, 'msgs': [{'id': 5, 'owner': True, 'kind': 'auto', 'body': 'Welcome to the app.', 't': '2026-12-09T09:00:00Z'},
                                              {'id': 6, 'owner': True, 'kind': 'chat', 'body': 'Kyenzo typed this himself.', 't': '2026-12-09T09:03:00Z'}]}
ADMIN = {'ok': True, 'drafts': 0, 'cfg': {'welcome_on': True, 'welcome_body': 'Great, you made it.', 'feedback_on': True, 'feedback_delay_min': 3, 'feedback_mode': 'draft', 'feedback_body': 'x', 'pro_on': True, 'pro_delay_min': 10, 'pro_mode': 'draft', 'pro_body': 'x', 'triggers_on': True, 'list_intro': 'x'},
         'triggers': [], 'threads': [{'token': TOK, 'name': 'Anna Peeters', 'username': 'anna_b', 'site': 'chesscom', 'platform': 'instagram', 'created_at': '2026-12-09T08:00:00Z', 'arrived_at': '2026-12-09T09:00:00Z',
                      'feedback_at': None, 'pro_at': None, 'claimed': False, 'card': None, 'review': '', 'game': None, 'unread': 0, 'messages': [{'id': 1, 'owner': True, 'kind': 'welcome', 'status': 'sent', 'body': 'Great, you made it.', 'at': '2026-12-09T09:00:00Z'}]}]}
A135 = {'ok': True, 'cfg': {'checkin_on': True, 'checkin_delay_min': 15, 'checkin_mode': 'sent', 'checkin_body': 'Are you not convinced yet?', 'downsell_on': True, 'downsell_body': 'Book', 'downsell_label': 'Get the book · EUR 9.99', 'downsell_href': '/buy/ebook?src=dm_app'},
        'rows': [{'token': TOK, 'lang': 'ru', 'tour_mode': 'auto', 'tour_started_at': '2026-12-09T09:10:00Z', 'tour_done_at': '2026-12-09T09:13:00Z', 'checkin_at': None, 'downsell_at': '2026-12-09T09:20:00Z', 'pro_click_at': '2026-12-09T09:14:00Z', 'gift_at': None}],
        'totals': {'arrived': 4, 'tour_started': 3, 'tour_done': 2, 'auto': 1, 'checkin': 1, 'downsell': 1, 'pro_click': 1, 'gift': 1}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 3})
        if fn == 'lc129_arrive': return J(r, {'ok': True, 'first': False, 'name': 'Anna', 'claimed': False, 'feedback': True, 'card': True, 'messages': MSGS})
        if fn == 'lc129_thread': return J(r, {'ok': True, 'claimed': False, 'name': 'Anna', 'messages': MSGS + EXTRA})
        if fn == 'lc135_event':
            e = args.get('p_event'); sent = e == 'no_budget'
            if e == 'lang': STATE['lang'] = (args.get('p_data') or {}).get('lang')
            if e == 'tour_done': STATE['tour_done'] = True
            return J(r, {'ok': True, 'event': e, 'sent': sent, 'state': dict(STATE, downsell=sent), 'messages': MSGS + EXTRA + ([BOOK] if sent else [])})
        if fn == 'lc138_step':
            e = args.get('p_event'); m = {'review_done': TOURMSG, 'tour_done': PLANMSG}.get(e)
            if m and m not in EXTRA: EXTRA.append(m)
            return J(r, {'ok': True, 'event': e, 'posted': 'tour' if e == 'review_done' else 'plan' if e == 'tour_done' else None, 'state': {'now': '2026-12-09T09:06:00Z'}, 'messages': MSGS + EXTRA})
        if fn == 'lc138_state': return J(r, {'ok': True, 'state': {'now': '2026-12-09T09:06:00Z'}})
        if fn == 'lc129_admin': return J(r, ADMIN)
        if fn == 'lc135_admin': return J(r, A135)
        if fn == 'lc135_cfg_save': return J(r, {'ok': True, 'cfg': A135['cfg']})
        if fn == 'lc72_me': return J(r, {'ok': True, 'code': '', 'title': '', 'tier': 0, 'owner': False, 'unread': 0, 'priority': False, 'priority_tokens': 5, 'review_tokens': 20, 'coach': 'Kyenzo'})
        if fn == 'lc72_chat_get': return J(r, CHAT)
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=390, h=844):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r999-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(PRE)
    # 9.105.0: this suite tests the DM review / tour / offer mechanics of 9.99-9.102; LC140's DM-first road (install step, automatic
    # next message) is off here and covered by r9105
    pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off', road: 'tour' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    # the 10-game analysis would go to Chess.com: recorded instead
    pg.evaluate("window.__mf = null; LC126.makeFramework = function () { window.__mf = Array.from(arguments); return Promise.resolve({ ok: true }); }")
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def events(): return [(c.get('p_event'), (c.get('p_data') or {}).get('mode') or (c.get('p_data') or {}).get('lang')) for c in calls('lc135_event')]
def sheet(pg):
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove()); LC129.open()"); pg.wait_for_timeout(700)
def click(pg, sel, ms=700):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
CARD = "(() => { const c = document.querySelector('#lc132-card'); return c ? c.innerText : ''; })()"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- the DM: language bar, review card, the board ----------
    c, pg = fresh(br, 'dm', APP + '#home')
    sheet(pg)
    out('L1 language bar at the top of the DM [select, label, 19 languages, not translated]', [pg.evaluate(HAS('.lc129-sheet [data-lc135-lang]')), 'Select your language' in pg.evaluate(TXT('.lc129-sheet .lc135-lang')),
        pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc135-lang] option').length"), pg.evaluate("!!document.querySelector('.lc129-sheet .lc135-lang label[data-lc117-keep]')")])
    out('L2 only bot messages are translated [welcome, their own, Kyenzo himself]', pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m p')).slice(-3).map(p => p.hasAttribute('data-lc117-keep'))"))
    out('R1 review card [card, 3 mistakes, biggest open first, nothing locked, Mistake 1 of 3]', [pg.evaluate(HAS('.lc129-sheet [data-lc135-rev]')), pg.evaluate("document.querySelectorAll('[data-lc135-pick]').length"),
        pg.evaluate("document.querySelector('[data-lc135-pick=\"0\"]').classList.contains('is-on') && document.querySelector('[data-lc135-pick=\"0\"]').innerText.indexOf('Qxe5+') >= 0"),
        pg.evaluate("document.querySelectorAll('.lc135-chip.is-locked').length"), pg.evaluate(TXT('[data-lc135-pos]'))])
    out('R2 the four parts [headings, M S P C, alarm + active thought, the better move named]', [pg.evaluate("Array.from(document.querySelectorAll('[data-lc135-rev] .lc135-sec h4')).map(h => h.innerText.split(':')[0])"),
        pg.evaluate("Array.from(document.querySelectorAll('.lc135-mspc li > b')).map(b => b.innerText).join('')"),
        'Alarm Signal' in pg.evaluate(TXT('.lc135-wp')) and 'Active Thought' in pg.evaluate(TXT('.lc135-wp')), 'Qxf7#' in pg.evaluate(TXT('[data-lc135-rev] .lc135-secs'))])
    out('R3 the review card is read first [list at the top]', pg.evaluate("document.querySelector('[data-lc129-list]').scrollTop"))
    click(pg, '[data-lc135-pick="1"]')
    out('R4 another mistake opens at once [the second, Mistake 2 of 3]', [pg.evaluate("document.querySelector('[data-lc135-pick=\"1\"]').classList.contains('is-on')"), pg.evaluate(TXT('[data-lc135-pos]'))])
    click(pg, '[data-lc135-pick="0"]')
    click(pg, '[data-lc135-board]', 900)
    out('B1 the board opens large [overlay, 64 squares, ×, wider than the thumbnail]', [pg.evaluate(HAS('#lc135-ov')), pg.evaluate("document.querySelectorAll('#lc135-ov .lc126-b > *').length"), pg.evaluate(HAS('#lc135-ov [data-lc135-close]')),
        pg.evaluate("document.querySelector('#lc135-ov .lc126-b').getBoundingClientRect().width > document.querySelector('.lc135-thumb').getBoundingClientRect().width")])
    pg.evaluate("window.__lc158Speed = .1"); click(pg, '#lc135-ov [data-lc158-play="good"]', 1200)
    out('B2 the better move plays on the large board [the step, one row of buttons]', [pg.evaluate(TXT('#lc135-ov [data-lc158-t]')), pg.evaluate("document.querySelectorAll('#lc135-ov [data-lc135-show]').length")])
    out('B3 their answer is not known in this fixture: only the better move is offered [buttons]', pg.evaluate("[...document.querySelectorAll('#lc135-ov [data-lc158-play]')].map(b => b.innerText.trim())"))
    click(pg, '[data-lc135-close]', 300)
    out('B4 × closes it [overlay gone, the DM still open]', [pg.evaluate("!document.querySelector('#lc135-ov')"), pg.evaluate(HAS('.lc129-sheet'))])
    click(pg, '[data-lc135-board]', 600); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    out('B5 Esc closes it too', pg.evaluate("!document.querySelector('#lc135-ov')"))
    pg.evaluate("(() => { const s = document.querySelector('[data-lc135-lang]'); s.value = 'ru'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1500)
    out('L3 Russian [the note at once, exact words, kept in English, the event]', [pg.evaluate(HAS('[data-lc135-note]')), pg.evaluate(TXT('[data-lc135-note]')), pg.evaluate("document.querySelector('[data-lc135-note]').hasAttribute('data-lc117-keep')"), ('lang', 'ru') in events()])
    pg.evaluate("(() => { const s = document.querySelector('[data-lc135-lang]'); s.value = 'nl'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1500)
    out('L4 Dutch [no note]', [pg.evaluate("!document.querySelector('[data-lc135-note]')"), pg.evaluate("LC117.current()")])
    out('M1 phone [overflow-x, the sheet fits]', [pg.evaluate(OVER), pg.evaluate("document.querySelector('.lc129-box').getBoundingClientRect().width <= innerWidth")])
    # ---------- the manual tour from the review card, the lock ----------
    pg.evaluate("localStorage.setItem('lc132-mute', 'true')")
    pg.wait_for_timeout(7000)
    out('R5 I have seen my review [the step, the tour message with its two buttons, the review says done]', [[c.get('p_event') for c in calls('lc138_step')][:1], pg.evaluate(HAS('.lc129-sheet [data-lc138-cta=tour] [data-lc135-tour=auto]')), pg.evaluate(HAS('.lc129-sheet [data-lc135-after]'))])
    click(pg, '[data-lc135-tour="manual"]', 2200)
    out('T1 manual tour from the DM [DM closed, running, lock, stop 1 Triple-T + MSPC, the event, the 10 games started]', [pg.evaluate("!document.querySelector('.lc129-sheet')"), pg.evaluate("LC132.running()"), pg.evaluate(HAS('#lc132-lock')),
        pg.evaluate("location.hash"), 'Triple-T' in pg.evaluate(CARD) and 'MSPC' in pg.evaluate(CARD), ('tour_start', 'manual') in events(), pg.evaluate("window.__mf && window.__mf.slice(0, 3)")])
    out('T2 Dutch text, English voice [the line under the card, the step text in Dutch]', [pg.evaluate(TXT('#lc132-card .lc132-sub')), 'Alles hier volgt twee kaders' in pg.evaluate(CARD)])
    pg.mouse.click(30, 25); pg.wait_for_timeout(500)
    out('T3 the lock [the tap hits the lock, nothing opens, the hash stays]', [pg.evaluate("document.elementFromPoint(30, 25).id"), pg.evaluate("location.hash"), pg.evaluate("!document.querySelector('.n5-menu.is-open, .n5-drop.is-open')")])
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(900)
    out('T4 a foreign route change is undone', pg.evaluate("location.hash"))
    pg.keyboard.press('KeyA'); pg.wait_for_timeout(100)
    click(pg, '#lc132-card [data-lc132=next]', 1500)
    out('T5 stop 2 [openings, theory]', [pg.evaluate("location.hash"), 'openingen, middenspel, eindspel en puzzels' in pg.evaluate(CARD)])
    click(pg, '#lc132-card [data-lc132=next]', 1500)
    out('T6 Ranked is pointed at, not opened [hash, the pointer ring, its place]', [pg.evaluate("location.hash"), pg.evaluate(HAS('.lc132-ring.is-point')),
        pg.evaluate("(() => { const r = document.querySelector('.lc132-ring'), b = document.querySelector('[data-n5=\"ranked\"]'); if (!r || !b) return false; const x = r.getBoundingClientRect(), y = b.getBoundingClientRect(); return Math.abs(x.left + 6 - y.left) < 3; })()")])
    seen = []
    for i in range(4):
        click(pg, '#lc132-card [data-lc132=next]', 1400); seen.append(pg.evaluate("location.hash"))
    out('T7 the other stops [trim, books, system, community]', seen)
    click(pg, '#lc132-card [data-lc132=next]', 900)
    out('T8 the last stop [back to my messages, no Next]', [pg.evaluate(HAS('#lc132-card [data-lc132=dm]')), pg.evaluate("!document.querySelector('#lc132-card [data-lc132=next]')"), pg.evaluate("LC132._t.state().i === LC132._t.STEPS.length - 1")])
    # a message from Kyenzo during the tour waits
    EXTRA.append({'id': 11, 'owner': True, 'kind': 'owner', 'body': 'Any questions?', 'at': '2026-12-09T09:30:00Z'})
    pg.evaluate("LC129._t.setTH(Object.assign({}, LC129._t.th(), { messages: LC129._t.th().messages.concat([{ id: 11, owner: true, kind: 'owner', body: 'Any questions?', at: '2026-12-09T09:30:00Z' }]) }))"); pg.wait_for_timeout(400)
    out('N1 during the tour a new message waits [no note, queued]', [pg.evaluate("!document.querySelector('#lc135-note')"), pg.evaluate("LC135._t.queue().length")])
    click(pg, '#lc132-card [data-lc132=dm]', 1600)
    out('D1 back in the DM [tour off, lock gone, the DM open, the event]', [pg.evaluate("LC132.running()"), pg.evaluate("!document.querySelector('#lc132-lock')"), pg.evaluate(HAS('.lc129-sheet')), ('tour_done', None) in events()])
    out('D2 every mistake open [no lock, no note, all 3 can be picked]', [pg.evaluate("document.querySelectorAll('.lc135-chip.is-locked').length"), pg.evaluate("!document.querySelector('[data-lc135-locknote]')"), pg.evaluate("LC135.unlocked()")])
    click(pg, '.lc129-sheet [data-lc135-pick="2"]', 600)
    out('D3 another mistake [its move in the card]', [pg.evaluate("document.querySelector('.lc129-sheet [data-lc135-pick=\"2\"]').classList.contains('is-on')"), 'Nf3' in pg.evaluate(TXT('.lc129-sheet [data-lc135-rev] .lc135-secs'))])
    out('D4 the schedule card instead of the old gift / Pro block [plan card, no gift, no Pro buttons, tour_done step]', [pg.evaluate(HAS('.lc129-sheet [data-lc138-open]')), pg.evaluate("!document.querySelector('[data-lc135-gift], [data-lc135-pro], [data-lc135-no]')"), 'tour_done' in [c.get('p_event') for c in calls('lc138_step')]])
    out('N2 the waiting message after the tour [no extra note: the DM is open and shows it]', [pg.evaluate("!document.querySelector('#lc135-note')"), 'Any questions?' in pg.evaluate(TXT('.lc129-sheet [data-lc129-list]'))])
    c.close(); EXTRA.clear()
    # ---------- the automatic tour ----------
    c, pg = fresh(br, 'auto', APP + '#home')
    pg.evaluate("""(() => { window.__lc132Speed = 0.06; window.__said = []; window.__hashes = [];
      addEventListener('hashchange', () => window.__hashes.push(location.hash));
      const ss = window.speechSynthesis; ss.speak = u => { if (u.text.trim()) window.__said.push([u.lang, u.text]); setTimeout(() => u.onend && u.onend(), 60); }; ss.cancel = () => {}; })()""")
    pg.evaluate("LC117.set('nl')"); pg.wait_for_timeout(1200)
    pg.evaluate("LC132._t.setClips({})")   # 9.111.0: no recordings here, so the whole tour runs on the device voice (one engine per tour)
    sheet(pg)
    pg.wait_for_timeout(2500)
    click(pg, '[data-lc135-tour="auto"]', 600)
    out('A1 automatic [running, locked, Pause, the event]', [pg.evaluate("LC132.running()"), pg.evaluate(HAS('#lc132-lock')), pg.evaluate(HAS('#lc132-card [data-lc132=pause]')), ('tour_start', 'auto') in events()])
    pg.wait_for_function("!LC132.running()", timeout=30000); pg.wait_for_timeout(800)
    out('A2 every stop by itself [the pages]', [h for i, h in enumerate(pg.evaluate("window.__hashes")) if h in ('#learn-mspc', '#openings', '#trim', '#books', '#system', '#community') and (i == 0 or pg.evaluate("window.__hashes")[i - 1] != h)])
    out('A3 the voice is English [8 texts, en-GB, the step texts]', [len(pg.evaluate("window.__said")), sorted(set(x[0] for x in pg.evaluate("window.__said"))), pg.evaluate("window.__said.every((x, i) => LC132._t.STEPS.some(s => LC132._t.spoken(s) === x[1]))")])
    out('A4 back to the DM by itself [sheet open, everything unlocked, lock gone]', [pg.evaluate(HAS('.lc129-sheet')), pg.evaluate("LC135.unlocked()"), pg.evaluate("!document.querySelector('#lc132-lock')")])
    # pause and mute
    pg.evaluate("window.__said = []; window.__lc132Speed = 0.3; LC132.start('dm', 'auto')"); pg.wait_for_timeout(500)
    click(pg, '#lc132-card [data-lc132=pause]', 300)
    h0 = pg.evaluate("location.hash"); pg.wait_for_timeout(2500)
    out('A5 Pause holds the stop [same page, Resume]', [pg.evaluate("location.hash") == h0, pg.evaluate(HAS('#lc132-card [data-lc132=resume]'))])
    m0 = pg.evaluate("localStorage.getItem('lc132-mute')")
    click(pg, '#lc132-card [data-lc132=mute]', 300)
    out('A6 mute [switch, aria-pressed]', [pg.evaluate("localStorage.getItem('lc132-mute')") != m0, pg.evaluate("document.querySelector('#lc132-card [data-lc132=mute]').getAttribute('aria-pressed')")])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    out('A7 Esc ends at once [not running, unlocked page]', [pg.evaluate("LC132.running()"), pg.evaluate("!document.querySelector('#lc132-lock')")])
    c.close()
    # ---------- notifications: Kyenzo and a friend ----------
    c, pg = fresh(br, 'notes', APP + '#home', MEMBER)
    pg.evaluate("document.title = 'Lanckriet Chess'; LC129._t.setTH(Object.assign({}, LC129._t.th(), { messages: LC129._t.th().messages.concat([{ id: 12, owner: true, kind: 'owner', body: 'New one', at: '2026-12-09T10:00:00Z' }]) }))"); pg.wait_for_timeout(400)
    out('N3 a new message from Kyenzo [note, the badge on the chip, (n) in the title]', [pg.evaluate(TXT('#lc135-note')), pg.evaluate(TXT('#lc129-chip .lc129-n')) != '', pg.evaluate("document.title.slice(0, 4)")])
    click(pg, '#lc135-note [data-lc135-nopen]', 700)
    out('N4 Open [the DM opens, the note goes]', [pg.evaluate(HAS('.lc129-sheet')), pg.evaluate("!document.querySelector('#lc135-note')")])
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove())")
    pg.evaluate("Quota.call = async (n) => n === 'c46_dm_threads' ? { ok: true, threads: [{ name: 'Bob', unread: 2 }, { name: 'Cleo', unread: 0 }] } : { ok: false }")
    pg.evaluate("LC135._t.pollFriends()"); pg.wait_for_timeout(500)
    out('N5 a friend [note with the name]', pg.evaluate(TXT('#lc135-note')))
    go_ = pg.evaluate("location.hash = '#coach-chat'"); pg.wait_for_timeout(2200)
    out('C1 the coach chat [the language bar, Kyenzo himself kept, the automatic message translated]', [pg.evaluate(HAS('[data-lc72-chat] [data-lc135-lang]')),
        pg.evaluate("Array.from(document.querySelectorAll('.lc72-msgs .lc72-msg p')).map(p => p.hasAttribute('data-lc117-keep'))")])
    c.close()
    # ---------- owner: #dm-funnel ----------
    c, pg = fresh(br, 'owner', APP + '#dm-funnel', OWNER, 1280, 900)
    pg.wait_for_timeout(1500)
    out('O1 the state per person [language warning, tour done + mode, tapped Pro, book offered]', [pg.evaluate("Array.from(document.querySelectorAll('[data-lc129-th] summary .lc129-tag')).map(e => e.innerText)")])
    out('O2 the settings card [check-in delay, downsell link, totals]', [pg.evaluate(HAS('[data-lc135-cfg] [name=checkin_delay_min]')), pg.evaluate("document.querySelector('[data-lc135-cfg] [name=downsell_href]').value"), '2 finished' in pg.evaluate(TXT('[data-lc135-cfg]'))])
    pg.evaluate("document.querySelector('[data-lc135-cfg] [name=checkin_delay_min]').value = '20'"); click(pg, '[data-lc135-cfg] button[type=submit]', 900)
    out('O3 save [the settings sent]', [(x.get('p') or {}).get('checkin_delay_min') for x in calls('lc135_cfg_save')][-1:])
    out('E1 embedded copies [lc135, lc132, lc129, lc72] + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; }; return [await one('lc135'), await one('lc132'), await one('lc129'), await one('lc72'), LC135.version, CONFIG.version]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
