# r9114 (9.114.0): real Chromium, Supabase stubbed, real Stockfish for the student moment.
#  A. Creator Studio: "🎓 Student game" and "🎓 Student moment" replace "Student review"; neither starts recording.
#     Student game = a whole student game on the board (lc149_student_game), the take goes to the student + "Student reviews".
#     Student moment = the Position card on student games, the same instructive check as Kyenzo's own games; the move's class is
#     stored (lc149_moment_set); the name shows only when the server says the student allows it; "⭐ Move of the day";
#     "Make a project" + a take = a Short for that student, into "Student moments".
#  B. Home: the Move of the day (a student's move, the same all day), the solve sheet, the credit with or without a name,
#     "Add <name>" only when the name is shown.
#  C. #friends: requests (Accept / Not now), friends (Message, Remove), the requests switch; one bell line for new requests;
#     the Friends bar on #community. Phone widths. Build.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'y', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
_SR = "(() => { const h = [...document.querySelectorAll('*')].find(e => e.shadowRoot && e.shadowRoot.getElementById('stage')); return h ? h.shadowRoot : null; })()"
CALLS = []
G = _json.load(open(FIX + '/master/games-2026-2.json', encoding='utf-8'))
GAME = [x for x in G if str(x['id']) == '170980449306'][0]
STUDENT_PGN = '[White "Opponent"]\n[Black "Student"]\n[Result "' + (GAME.get('result') or '*') + '"]\n[BlackElo "1388"]\n\n' + GAME['pgn'].split('\n\n', 1)[-1]
FEN = 'r4rk1/5ppp/1qn1p3/p7/1ppB4/P4B1P/1P3PP1/R2QR1K1 b - - 0 19'
MOTD = {'ok': True, 'day': '2026-12-18', 'fen': 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'san': 'Qxf7#', 'cls': 'brilliant',
        'rating': 1401, 'opening': 'Italian Game', 'name': 'anna_b', 'can_friend': True, 'mine': False}
STATE = {'motd': dict(MOTD), 'friends': {'ok': True, 'allow': True, 'outgoing': 1, 'incoming': [{'uid': '11111111-1111-4111-8111-111111111111', 'name': 'Bob', 'via': 'motd', 'at': '2026-12-18T10:00:00Z'},
                                                                                                {'uid': '22222222-2222-4222-8222-222222222222', 'name': 'Cleo', 'via': 'app', 'at': '2026-12-18T09:00:00Z'}],
                                          'friends': [{'uid': '33333333-3333-4333-8333-333333333333', 'name': 'Dirk', 'since': '2026-12-10T10:00:00Z'}]}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': 'lanckrietchess' in (r.request.headers.get('authorization') or '') or True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc149_student_game': return J(r, {'ok': True, 'id': 41, 'pgn': STUDENT_PGN, 'color': 'b', 'rating': 1388, 'opening': 'Caro-Kann', 'buyer': 'Pro', 'name': None, 'key_plies': [37, 39], 'waiting': 3})
        if fn == 'lc147_pick': return J(r, {'ok': True, 'id': 501, 'kind': 'good', 'cls': '', 'ply': 39, 'fen': FEN, 'san': 'Nxd4', 'best': 'Nxd4', 'pgn': STUDENT_PGN, 'color': 'b', 'rating': 1388,
                                            'opening': 'Caro-Kann', 'name': None, 'name_ok': False, 'name_allowed': True, 'buyer': None})
        if fn == 'lc149_moment_set': return J(r, {'ok': True, 'name': 'anna_b' if args.get('p_cls') in ('great', 'brilliant') else None})
        if fn == 'lc149_motd_set': return J(r, {'ok': True, 'day': '2026-12-19', 'name': 'anna_b'})
        if fn == 'lc149_review_send': return J(r, {'ok': True, 'to': 'dm', 'item': 9})
        if fn == 'lc149_motd_get': return J(r, STATE['motd'])
        if fn == 'lc149_unchecked': return J(r, {'ok': True, 'waiting': 2, 'checked': 0, 'items': [{'id': 601, 'ply': 39, 'san': 'Nxf3+', 'pgn': STUDENT_PGN, 'color': 'b'}, {'id': 602, 'ply': 37, 'san': 'Nxd4', 'pgn': STUDENT_PGN, 'color': 'b'}]})
        if fn == 'lc149_friends_get': return J(r, STATE['friends'])
        if fn == 'lc149_friend_request_motd': return J(r, {'ok': True, 'status': 'pending'})
        if fn in ('lc149_friend_answer', 'lc149_friend_prefs_set', 'lc149_friend_remove'): return J(r, {'ok': True, 'status': 'friends' if args.get('p_accept') else 'declined'})
        if fn in ('lc147_mark', 'lc94_step', 'lc139_reason', 'lc148_feedback', 'lc148_sched_set', 'lc147_put'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/storage/v1/' in u: return J(r, {'Key': 'x'})
    return J(r, {'ok': False, 'error': 'stub'})
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def st(pg, js): return pg.evaluate("(async () => { const R = " + _SR + "; if (!R) return 'no studio'; " + js + " })()")
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
def page(br, tag, url, pre, w=1280, h=900, studio=False):
    c = mkctx(br, w, h, True) if not studio else mkctx(br, w, h)
    if studio: c.grant_permissions(['camera', 'microphone'], origin=BASE)
    pg = c.new_page(); watch(pg, 'r9114-' + tag)
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url)
    return c, pg
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # ---------- A. Creator Studio ----------
    c, pg = page(br, 'studio', APP + '#studio', OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))", 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    st(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); return 1"); pg.wait_for_timeout(1000)
    st(pg, "R.querySelector('[data-mb-tab=shoot]').click(); return 1"); pg.wait_for_timeout(1500)
    out('A1 the Studio menu [Student game, Student moment, no Student review]', st(pg, "return [!!R.querySelector('[data-lc148-studgame]'), !!R.querySelector('[data-lc148-studmom]'), !!R.querySelector('[data-lc148-studrev]'), (R.querySelector('[data-lc148-studgame]') || {}).textContent, (R.querySelector('[data-lc148-studmom]') || {}).textContent]"))
    pg.evaluate("window.__rec = 0; (() => { const S = LanckrietStudio, o = S.rec.start.bind(S.rec); S.rec.start = function () { window.__rec++; return o.apply(this, arguments); }; })()")
    st(pg, "R.querySelector('[data-lc148-studgame]').click(); return 1"); pg.wait_for_timeout(1800)
    out('A2 Student game [asked buyers first, the game on the board at the start, NOT recording, the toast]', [(last('lc149_student_game') or {}).get('p_buyers_first'), pg.evaluate("Array.from(document.querySelectorAll('.toast, [role=status]')).map(t => t.textContent).join(' ').indexOf('Student game on the board') >= 0"),
        pg.evaluate("window.__rec"), pg.evaluate("Array.from(document.querySelectorAll('.toast, [role=status]')).map(t => t.textContent).join(' ').indexOf('Press Record when you are ready') >= 0")])
    pg.evaluate("LC79.afterTake({ id: 't1', name: 'Take 1', blob: new Blob(['x'.repeat(2000)], { type: 'video/webm' }) })"); pg.wait_for_timeout(1200)
    out('A3 after the take [the send sheet, Student reviews]', [pg.evaluate(TXT('.lc148-sheet .sheet-title, .lc148-sheet h2')) or pg.evaluate("(document.querySelector('.lc148-sheet') || {}).textContent ? 'sheet' : ''"), 'Student reviews' in pg.evaluate(TXT('.lc148-send'))])
    pg.evaluate("document.querySelector('[data-lc148-yt]').value = 'https://youtu.be/dQw4w9WgXcQ'"); pg.evaluate("document.querySelector('[data-lc148-sendgo]').click()"); pg.wait_for_timeout(1200)
    s = last('lc149_review_send') or {}
    out('A4 sent [the game, no moment, form game, the link]', [s.get('p_game'), s.get('p_moment'), s.get('p_form'), s.get('p_url')])
    pg.evaluate(CLOSE); pg.wait_for_timeout(400)
    st(pg, "R.querySelector('[data-lc148-studmom]').click(); return 1"); pg.wait_for_timeout(500)
    out('A5a Student moment asks first [open, not searching, student games, the two choices, no request yet]', [pg.evaluate("[LC79.pos().open, LC79.pos().busy, LC79.pos().src]"), st(pg, "return Array.from(R.querySelectorAll('#lc79-pos [data-ps=kind]')).map(b => b.textContent.trim())"), last('lc147_pick') is None])
    st(pg, "R.querySelector('#lc79-pos [data-ps=kind][data-v=good]').click(); return 1"); pg.wait_for_timeout(300)
    try: pg.wait_for_function("LC79.pos().open && !LC79.pos().busy", timeout=120000)
    except Exception: print('position card still busy:', pg.evaluate("JSON.stringify(LC79.pos())"))
    pz = pg.evaluate("JSON.stringify(LC79.posState().pz || {})"); pz = _json.loads(pz)
    out('A5 Student moment [the Position card on student games, a good move, NOT recording, the move classed, stored]', [pg.evaluate("LC79.pos().src"), pg.evaluate("LC79.pos().kind"), pg.evaluate("window.__rec"),
        pz.get('cls') in ('great', 'brilliant', 'good'), (last('lc149_moment_set') or {}).get('p_id')])
    hint = st(pg, "const e = R.getElementById('lc79-pos'); return e ? e.innerText : ''")
    want = 'may be shown' if pz.get('cls') in ('great', 'brilliant') else 'names are only shown'
    out('A6 the name rule on the card [the right sentence for the class, the Move of the day button]', [want in hint, st(pg, "return !!R.querySelector('#lc79-pos [data-ps=motd]')")])
    st(pg, "R.querySelector('#lc79-pos [data-ps=motd]').click(); return 1"); pg.wait_for_timeout(1000)
    out('A7 Move of the day [asked for this moment]', (last('lc149_motd_set') or {}).get('p_moment'))
    pg.screenshot(path=SHOTS + '/r9114-student-moment.png')
    st(pg, "R.querySelector('#lc79-pos [data-ps=make]').click(); return 1"); pg.wait_for_timeout(800)
    pg.evaluate("LC79.afterTake({ id: 't2', name: 'Take 2', blob: new Blob(['y'.repeat(2000)], { type: 'video/webm' }) })"); pg.wait_for_timeout(1200)
    out('A8 the Short [the send sheet says Student moments]', 'Student moments' in pg.evaluate(TXT('.lc148-send')))
    pg.evaluate("document.querySelector('[data-lc148-yt]').value = 'https://youtu.be/dQw4w9WgXcQ'"); pg.evaluate("document.querySelector('[data-lc148-sendgo]').click()"); pg.wait_for_timeout(1200)
    s = last('lc149_review_send') or {}
    out('A9 sent [no game, the moment, form moment]', [s.get('p_game'), s.get('p_moment'), s.get('p_form')])
    out('A10 never recorded by itself', pg.evaluate("window.__rec"))
    c.close()
    # ---------- B. the Move of the day on Home ----------
    CALLS.clear()
    c, pg = page(br, 'motd', APP + '#home', MEMBER, 390, 844)
    pg.wait_for_timeout(4500); pg.evaluate(CLOSE)
    pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(2000)
    out('B1 Home [the card, find it]', [pg.evaluate(TXT('[data-lc149-motd] b')), pg.evaluate(HAS('[data-lc149-motd] [data-lc149-motd-open]'))])
    pg.evaluate("document.querySelector('[data-lc149-motd-open]').click()"); pg.wait_for_timeout(1000)
    out('B2 the solve sheet [a board, the question]', [pg.evaluate(HAS('.lc149-sheet [data-lc149-board] svg, .lc149-sheet [data-lc149-board] div')), 'what did they play' in pg.evaluate(TXT('.lc149-sheet'))])
    pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    pg.evaluate("LC149._t.put({ solved: { '2026-12-18': 1 } })"); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800)
    out('B3 solved [the credit with her name, Add anna_b]', [pg.evaluate(TXT('[data-lc149-motd] small')), pg.evaluate(TXT('[data-lc149-motd] [data-lc149-motd-friend]'))])
    pg.evaluate("document.querySelector('[data-lc149-motd] [data-lc149-motd-friend]').click()"); pg.wait_for_timeout(1000)
    out('B4 friend request [by the day, never an id in the page]', [(last('lc149_friend_request_motd') or {}).get('p_day'), 'uid' in _json.dumps(last('lc149_friend_request_motd') or {})])
    out('B5 phone [overflow]', pg.evaluate(OVER))
    pg.screenshot(path=SHOTS + '/r9114-motd.png')
    STATE['motd'] = dict(MOTD, name=None, can_friend=False, cls='good')
    pg.evaluate("LC149._t.put({ motd: null }); LC149.motd(true)"); pg.wait_for_timeout(600); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800)
    out('B6 anonymous [a student rated N, no Add button]', [pg.evaluate(TXT('[data-lc149-motd] small')), pg.evaluate(HAS('[data-lc149-motd] [data-lc149-motd-friend]'))])
    STATE['motd'] = dict(MOTD)
    # ---------- C. friends ----------
    pg.evaluate("LC149._t.put({ bellAt: 0, seenIn: 0 })"); pg.evaluate("LC149._t.bell()"); pg.wait_for_timeout(1200)
    out('C1 one bell line for two requests', pg.evaluate("JSON.parse(localStorage.getItem('lc-hub-quiet-v1') || '{}').items.filter(x => /friend request/.test(x.title)).map(x => x.title + ': ' + x.text)"))
    pg.evaluate("location.hash = '#community'"); pg.wait_for_timeout(1800)
    out('C2 #community [the Friends bar with the count]', pg.evaluate("(document.querySelector('[data-lc149-cbar]') || {}).textContent"))
    pg.evaluate("location.hash = '#friends'"); pg.wait_for_timeout(1800)
    out('C3 #friends [two requests, one friend, the switch on, the older friend codes still below]', [pg.evaluate("document.querySelectorAll('[data-lc149-friends]').length"), pg.evaluate("document.querySelectorAll('[data-lc149-yes]').length"), pg.evaluate("document.querySelectorAll('[data-lc149-msg]').length"), pg.evaluate("document.querySelector('[data-lc149-allow]').checked"),
        'Saw your Move of the day' in pg.evaluate(TXT('[data-lc149-fbody]'))])
    pg.evaluate("document.querySelector('[data-lc149-yes]').click()"); pg.wait_for_timeout(900)
    a = last('lc149_friend_answer') or {}
    out('C4 Accept [Bob, yes]', [a.get('p_other'), a.get('p_accept')])
    pg.evaluate("document.querySelector('[data-lc149-allow]').click()"); pg.wait_for_timeout(800)
    out('C5 requests off [sent]', (last('lc149_friend_prefs_set') or {}).get('p_allow'))
    out('C6 phone [overflow]', pg.evaluate(OVER))
    pg.screenshot(path=SHOTS + '/r9114-friends.png')
    c.close()
    # ---------- D. the owner checks student moves for the Move of the day ----------
    CALLS.clear(); STATE['motd'] = {'ok': True, 'empty': True}
    c, pg = page(br, 'check', APP + '#home', OWNER, 1280, 900)
    pg.wait_for_timeout(4500); pg.evaluate(CLOSE); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(2000)
    out('D1 owner, no checked move yet [the empty card, the check button]', [pg.evaluate(HAS('[data-lc149-motd].lc149-home .lc149-empty')), pg.evaluate(HAS('[data-lc149-check]'))])
    pg.evaluate("document.querySelector('[data-lc149-check]').click()")
    try: pg.wait_for_function("(() => { const t = [...document.querySelectorAll('.toast, [role=status]')].map(x => x.textContent).join(' '); return /Checked 2/.test(t); })()", timeout=240000)
    except Exception: print('check still running:', pg.evaluate(TXT('[data-lc149-own]')))
    sets = calls('lc149_moment_set'); hides = [a for a in calls('lc147_mark') if a.get('p_what') == 'hide']
    out('D2 Stockfish on the device [the counter-intuitive Nxf3+ classed great or brilliant, the plain recapture Nxd4 hidden]', [[(a.get('p_id'), a.get('p_cls') in ('great', 'brilliant')) for a in sets], [a.get('p_id') for a in hides]])
    pg.goto(APP + '#home')
    out('C7 build [lc149 inline equal, init + afterRender wired, lc148 / lc147 / lc79 equal, LC46 can open a chat, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [await one('lc149'), html.indexOf('LC149.init()') > 0 && html.indexOf('LC149.afterRender(route)') > 0, (await one('lc148')) && (await one('lc147')) && (await one('lc79')), typeof LC46._t.showThread === 'function', CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
