# r9125 (9.125.0): real Chromium and real Stockfish, Supabase and Chess.com stubbed. The premium round:
#  L. the landing page: the example board plays, his own lost games per rating, the New Year bar only while the server says so, honest
#     counters and the yearly amount next to the price per month, link previews for every page.
#  W. small pages: 404, robots, sitemap, privacy and terms.
#  U. Upgrades is one question with real prices (LC160), VIP opens with VIP, Home starts with today, Account with the plan.
#  R. pages keep their own address after a reload, page titles, the race in the Social menu.
#  T. Trim: the newest game loads and reviews itself, the result right under the moves, six games, the way to the puzzles.
#  P. LC162: the result and the explanation of every mistake right under the board, the lines play on that board.
#  F. LC161: the player's own mistakes are really trained (his own move, a hint, another good move, the way back, fixed for good).
#  S. #system: the schedule first, one question when it is empty, no leak without data, the system behind one tap.
#  M. "I know this one" from counted games.
import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9122.py')).read().split('\nwith sync_playwright() as p:')[0])
SHUT = "setInterval(() => document.querySelectorAll('.sheet-wrap').forEach(e => { if (!e.querySelector('.lc126-sheet,[data-keep]')) e.remove() }), 250)"
G1 = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'
G2 = '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. O-O Nc6'
def games9(r):
    u = r.request.url; H = {'access-control-allow-origin': '*', 'content-type': 'application/json'}
    if '/pub/player/tester' not in u: return r.fulfill(status=404, headers=H, body='{}')
    if u.endswith('/archives'): return r.fulfill(status=200, headers=H, body=_json.dumps({'archives': ['https://api.chess.com/pub/player/tester/games/2026/12']}))
    if '/games/2026/12' in u:
        g = lambda i: {'uuid': 'g%d' % i, 'url': 'https://www.chess.com/game/live/%d' % (900 + i), 'rules': 'chess', 'rated': True, 'time_class': 'rapid', 'end_time': 1797900000 + i * 7200,
                       'white': {'username': 'tester', 'result': 'checkmated', 'rating': 1010}, 'black': {'username': 'rival%d' % i, 'result': 'win', 'rating': 1022},
                       'pgn': '[White "tester"]\n[Black "rival%d"]\n[Result "0-1"]\n\n%s' % (i, G1 if i == 11 else G2)}
        return r.fulfill(status=200, headers=H, body=_json.dumps({'games': [g(i) for i in range(12)]}))
    if u.endswith('/stats'): return r.fulfill(status=200, headers=H, body=_json.dumps({'chess_rapid': {'last': {'rating': 1010}, 'record': {'win': 5, 'loss': 5, 'draw': 0}}}))
    return r.fulfill(status=200, headers=H, body=_json.dumps({'username': 'tester'}))
SEED9 = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: true, settings: { sound: false, board: false, autoVault: true }, profile: { elo: 950, chess_com_username: 'tester' }, access: { tier: 'free' } })); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc110-core', JSON.stringify({ unlockedAt: Date.now() }));"
FA = 'r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5'; FB = 'r4rk1/pp4pp/4p1n1/3p1bq1/3Q4/2N5/PP2BPPP/2R2RK1 w - - 0 17'
MK = lambda i, fen, no, san, best, bs, k, cls, op, t, b, a: {'id': i, 'g': i.split('|')[0], 'ply': (no - 1) * 2, 'num': no, 'color': 'w', 'san': san, 'fen': fen, 'best': best, 'bestSan': bs, 'cls': cls, 'k': k, 'phase': 'opening', 'opening': op, 'before': b, 'after': a, 't': t}
LOG9 = [MK('g1|32', FB, 17, 'Bg4', 'f2f4', 'f4', 'S', 'blunder', 'Caro-Kann', 3, -650, -1000), MK('g2|8', FA, 5, 'Nxf7', 'c4f7', 'Bxf7+', 'M', 'blunder', 'Italian Game', 5, -40, -380), MK('g3|8', FA, 5, 'Nxf7', 'c4f7', 'Bxf7+', 'M', 'blunder', 'Italian Game', 6, -40, -380)]
with sync_playwright() as p:
    br = p.chromium.launch()
    def app(tag, hash_, pre='', w=390, h=844, wait=3200, shut=True):
        c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9125-' + tag); pg.route(SB + '/**', sb4); pg.route('https://api.chess.com/**', games9)
        pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe'))
        if shut: pg.add_init_script(SHUT)
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate(SEED9); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
        if pre: pg.evaluate(pre)
        pg.goto(BASE + '/app.html?lc153=0' + hash_); pg.wait_for_timeout(wait); return c, pg
    def land(tag, w, h, ny):
        ST['ny'] = ny; ST['why'] = None if ny else 'off'
        c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9125-' + tag); pg.route(SB + '/**', sb4)
        pg.goto(BASE + '/?land=1'); pg.wait_for_timeout(1800); return c, pg

    # ---------- L. the landing page ----------
    c, pg = land('land', 1280, 900, True)
    out('L1 the example [board, two buttons, the text from the coach]', _js(pg, "[!!document.querySelector('#ex-b svg'), document.querySelectorAll('[data-ex]').length, document.querySelector('#example').innerText.length > 200]"))
    a = _js(pg, "document.querySelector('#ex-cap').innerText"); pg.evaluate("document.querySelector('[data-ex=bad]').click()"); pg.wait_for_timeout(2600); b = _js(pg, "document.querySelector('#ex-cap').innerText"); pg.evaluate("document.querySelector('[data-ex=good]').click()"); pg.wait_for_timeout(1600)
    out('L2 it plays [the caption follows, the better move too]', [a != b and b[:2] == '12', _js(pg, "document.querySelector('#ex-cap').innerText") != b])
    out('L3 his lost games [the count, 4 ratings, one open]', _js(pg, "[/2,370/.test(document.querySelector('#lost').innerText), document.querySelectorAll('[data-lost]').length, [...document.querySelectorAll('.lost-p')].filter(x => !x.hidden).length]"))
    _ld = _json.load(open(_os.path.join(REPO, 'data/lost-games.json')))['bands']['1600-2000']; LOSTPC = round(100 * _ld['one'] / _ld['n'])
    pg.evaluate("document.querySelector('[data-lost=\"1600-2000\"]').click()"); out('L4 another rating [open, its numbers]', _js(pg, "[!document.getElementById('lost-p-1600-2000').hidden, new RegExp('\\\\b' + %d + ' ?%%').test(document.getElementById('lost-p-1600-2000').innerText)]" % LOSTPC))
    out('L5 the New Year bar while the server says so', _js(pg, "[!document.getElementById('ny-bar').classList.contains('hide'), /9\\.99/.test(document.getElementById('ny-bar').innerText)]"))
    out('L6 honest numbers [no "100 of 100", the first month from the server, what comes after it, no yearly price]', _js(pg, "[!/100 of 100/.test(document.body.innerText), document.getElementById('vs-price').innerText.trim(), document.getElementById('vs-micro').innerText, !/199\\.50|16\\.63/.test(document.body.innerText)]"))
    c.close(); c, pg = land('land-off', 390, 844, False)
    out('L7 no offer = no sale in the bar; phone [overflow]', [_js(pg, "!/New Year sale/.test(document.getElementById('ny-bar').innerText)"), _js(pg, "document.documentElement.scrollWidth - innerWidth")]); c.close(); ST['ny'] = True; ST['why'] = None
    import re as _re2
    def og(f):
        s = open(_os.path.join(REPO, f), encoding='utf-8').read(); m = _re2.search(r'property="og:image" content="https://lanckrietchess\.com(/[^"?]+)', s)
        return bool(m) and _os.path.exists(_os.path.join(REPO, m.group(1).lstrip('/'))) and 'og:title' in s and 'twitter:card' in s
    out('L8 link previews [landing, app, short link, new year, kids, calm, clubs]', [og(f) for f in ('index.html', 'app.html', 'l.html', 'newyear.html', 'kids.html', 'seniors.html', 'clubs.html')])

    # ---------- W. the small pages ----------
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9125-pages')
    pg.goto(BASE + '/404.html'); out('W1 404 [text, the way on, overflow]', _js(pg, "[document.querySelector('h1').innerText, document.querySelector('.btn.primary').getAttribute('href'), document.documentElement.scrollWidth - innerWidth]"))
    rob, sm, vi = [open(_os.path.join(REPO, f)).read() for f in ('robots.txt', 'sitemap.xml', '.vercelignore')]
    out('W2 robots, sitemap, no sources on the site', ['Sitemap: https://lanckrietchess.com/sitemap.xml' in rob and 'Disallow' not in rob, sm.count('<loc>'), '\nsources/\n' in vi and '\ndocs/\n' in vi])
    pg.goto(BASE + '/privacy.html'); out('W3 privacy says what the app does [sections, content switch, kids, giveaways, inbox, dark]', _js(pg, "[document.querySelectorAll('h2').length, /Kyenzo can use my games in his content/.test(document.body.innerText), /Kids mode/.test(document.body.innerText), /Giveaways and races/.test(document.body.innerText), /our own inbox/.test(document.body.innerText), getComputedStyle(document.body).backgroundColor]"))
    c.close()

    # ---------- U. Upgrades, VIP, Home, Account ----------
    c, pg = app('up', '#upgrades', FREE, wait=4200)
    out('U1 one question [heading, cards, the offer price, folds shut]', _js(pg, "[document.querySelector('[data-lc160-box] h2').innerText, document.querySelectorAll('[data-lc160-box] .lc160-c').length, /9\\.99/.test(document.querySelector('[data-lc160-box]').innerText), [...document.querySelectorAll('.lc160-fold')].filter(b => !b.hidden && b.getAttribute('aria-expanded') === 'false').length > 1]"))
    h1 = _js(pg, "document.documentElement.scrollHeight"); pg.evaluate("[...document.querySelectorAll('.lc160-fold')].filter(b => !b.hidden)[0].click()"); pg.wait_for_timeout(300)
    out('U2 a fold opens [longer page, overflow]', [_js(pg, "document.documentElement.scrollHeight") > h1, _js(pg, OVER)])
    out('U3 choices [offer open, offer used + trial, nothing left]', _js(pg, """(() => { const f = LC160._t.choices, P = { ok: true, monthly: 3900, tranche: 1, yearly: [19950], base: 39900 };
      const o = { why: 'ok', newyear: true, std_cents: 3900, month_cents: 1999, first_cents: 999, trial_ok: true, trial_days: 7, ends_at: '2027-01-11T00:00:00+01:00' };
      return [f(o, P, true).map(x => x.id).join(), f({ why: 'used' }, P, true).map(x => x.id).join(), f({ why: 'used' }, P, false).map(x => x.id).join()] })()"""))
    pg.evaluate("location.hash = '#vip'"); pg.wait_for_timeout(2500); out('U4 the VIP page opens with VIP, nothing else on top', _js(pg, "[document.documentElement.classList.contains('lc160-money'), getComputedStyle(document.querySelector('#lc88') || document.body).display === 'none' || !document.querySelector('#lc88')]"))
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(2500)
    out('U5 Home [today first, the method behind one tap]', _js(pg, "(() => { const v = document.querySelector('#view'), b = v.querySelector('[data-lc160-about]'), h = v.querySelector('.hero'); const shut = !h || getComputedStyle(h).display === 'none'; if (b) b.click(); return [v.classList.contains('lc160-home'), !!b, shut, !h || getComputedStyle(h).display !== 'none'] })()"))
    pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(2500)
    out('U6 Account [the plan and the e-mail first, the content switch, the e-mail card]', _js(pg, "[document.querySelector('[data-lc160-acc]').innerText.replace(/\\s+/g, ' ').slice(0, 40), !!document.querySelector('[data-lc141-acc] [data-lc141-k=master]'), !!document.querySelector('.lc39-mailcard')]"))
    out('U7 the ranks are readable on a phone [levels in one row, no bar over the text]', _js(pg, "(() => { const m = document.querySelector('.v6-mod'), l = [...m.querySelectorAll('.v8-pill')], t = m.querySelector('div>span').getBoundingClientRect(), b = m.querySelector('.v6-bar').getBoundingClientRect(); return [new Set(l.map(x => Math.round(x.getBoundingClientRect().top))).size, b.left >= t.left + t.width || b.top >= t.bottom || b.bottom <= t.top || b.left >= m.querySelector('div').getBoundingClientRect().right] })()"))
    pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500); out('U8 the e-mail card stays on Account', _js(pg, "!document.querySelector('.lc39-mailcard')")); c.close()

    # ---------- R. addresses, titles, the race ----------
    R = []
    for x in ('refer', 'ai-keys', 'hall'):
        c, pg = app('route-' + x, '#' + x, FREE, wait=3600); R.append([x, _js(pg, "location.hash"), _js(pg, "!document.querySelector('#view.lc160-home,#view .hero')")]); c.close()
    out('R1 a page opens at its own address after a reload', R)
    c, pg = app('titles', '#trim', FREE); T = []
    for x in ('trim', 'my-mistakes', 'schedule', 'my-plan', 'new-year', 'system', 'kgames'):
        pg.evaluate("h => { location.hash = '#' + h }", x); pg.wait_for_timeout(1100); T.append(_js(pg, "document.title"))
    out('R2 page titles', [all('undefined' not in t and 'Lanckriet Chess' in t for t in T), len(set(T)) == len(T) or T])
    out('R3 the race in the menu', _js(pg, "(() => { const o = LC155.race(); return [!!o, /Elo race/.test(JSON.stringify(Nav5._t && Nav5._t.GROUPS || [])) && /wins 3 extra months of Pro/.test(JSON.stringify(Nav5._t.GROUPS))] })()")); c.close()

    # ---------- T. Trim ----------
    c, pg = app('trim', '#trim', FREE, wait=2500)
    try: pg.wait_for_function("document.querySelectorAll('#an-moves .mv').length > 3 && /Review complete/i.test(document.getElementById('view').innerText)", timeout=90000)
    except Exception: pass
    pg.wait_for_timeout(1200)
    out('T1 the newest game reviews itself [moves, a report]', _js(pg, "[document.querySelectorAll('#an-moves .mv').length, /Accuracy/.test(document.getElementById('an-report').innerText)]"))
    out('T2 the result right under the moves, the coach after it', _js(pg, "(() => { const y = s => document.querySelector(s).getBoundingClientRect().top; return y('#an-moves') < y('#an-report') && y('#an-report') < y('#coach') })()"))
    # 9.126.0: the page is drawn again right after the game went on the board (late data): it comes back and is reviewed all the same
    c2, p2 = app('trim-late', '#home', FREE, wait=2500)
    p2.evaluate("(() => { let k = 0; const o = window.toast; window.toast = function (m) { if (/newest game is on the board/.test(m) && !k++) setTimeout(() => rerender(), 60); return o.apply(this, arguments) }; location.hash = '#trim' })()")
    try: p2.wait_for_function("document.querySelectorAll('#an-moves .mv').length > 3 && /Review complete/i.test(document.getElementById('view').innerText)", timeout=90000)
    except Exception: pass
    out('T6 drawn again while loading: the newest game still reviews itself [moves, remembered]', [_js(p2, "document.querySelectorAll('#an-moves .mv').length"), _js(p2, "Object.keys(JSON.parse(localStorage.getItem('lc39-auto') || '{}')).length")]); c2.close()
    # LC162: the result and the mistakes right under the board
    P2 = "document.querySelector('section[data-lc162]')"
    try: pg.wait_for_function("LC162._t.state().mode === 'done'", timeout=15000)
    except Exception: print('panel state', _js(pg, "[JSON.stringify(LC162._t.state()), (document.querySelector('section[data-lc162]') || {}).innerText, document.getElementById('an-review-status').textContent]"))
    out('P1 the result under the board [what decided it, the numbers, two buttons, before the moves]', _js(pg, "[" + P2 + ".querySelector('h2').innerText, /accuracy as White/.test(" + P2 + ".innerText), " + P2 + ".querySelectorAll('.btn').length, " + P2 + ".getBoundingClientRect().top < document.querySelector('#an-moves').getBoundingClientRect().top]"))
    pg.locator('[data-lc162=open],[data-lc162=first]').first.click(); pg.wait_for_timeout(900)
    if _js(pg, "LC162._t.state().cur") != 8 and pg.locator('.lc162-nav [aria-label="Next mistake"]:not([disabled])').count(): pg.locator('.lc162-nav [aria-label="Next mistake"]').click(); pg.wait_for_timeout(700)
    out('P2 the mistake explained [the position, four facts, their move by name, the better move, the rule]', _js(pg, "[LC162._t.state().cur, " + P2 + ".querySelectorAll('.lc145-row').length, /Qxg2/.test(" + P2 + ".querySelectorAll('.lc145-row')[1].innerText), /Better: 5\\. Bxf7\\+/.test(" + P2 + ".innerText), !!" + P2 + ".querySelector('.lc162-rule')]"))
    pg.evaluate("window.__lc158Speed = .1"); pg.evaluate(P2 + ".querySelector('[data-lc158-play=bad]').click()"); pg.wait_for_timeout(1500)
    out('P3 "What happens" plays on the board above it [the line is there, the board moved, overflow]', _js(pg, "[/^\\d+\\.+\\S+/.test(" + P2 + ".querySelector('[data-lc158-t]').innerText), !document.querySelector('#an-board .square-e5 img[data-piece=wN]'), document.documentElement.scrollWidth - innerWidth]"))
    pg.evaluate("document.querySelector('#view [data-act=goto]') && document.querySelector('#view [data-act=goto]').click()"); pg.wait_for_timeout(700); out('P4 "Show" in the report opens the same panel', _js(pg, "LC162._t.state().mode"))
    pg.evaluate("(() => { const l = document.querySelector('#lc39-lib'); if (l.classList.contains('lc71-col')) l.querySelector('[data-lc71-lib]').click() })()"); pg.wait_for_timeout(300)
    SHOWN = "[...document.querySelectorAll('#lc39-lib [data-lc39-game]')].filter(x => x.offsetParent).length"
    n1 = _js(pg, SHOWN); t1 = _js(pg, "document.querySelector('[data-lc160-games]').textContent"); pg.evaluate("document.querySelector('[data-lc160-games]').click()"); out('T3 six games, the rest behind one button', [n1, t1, _js(pg, SHOWN)])
    out('T4 the mistake is a puzzle now [text, logged]', _js(pg, "[document.querySelector('[data-lc161-tr] b').innerText, LC161.count().due]"))
    pg.evaluate("document.querySelector('[data-lc161-fix]').click()"); pg.wait_for_timeout(1500); out('T5 one tap starts it [page, the question]', _js(pg, "[location.hash, document.querySelector('[data-lc161-page] h2').innerText]")); c.close()

    # ---------- F. the mistakes trainer ----------
    c, pg = app('fix', '#home', FREE + ';' + "localStorage.setItem('lc-hub-mistakes-v1', JSON.stringify(%s))" % _json.dumps(LOG9), wait=3600)
    try: pg.wait_for_selector('[data-lc161-start]', state='attached', timeout=15000)
    except Exception: pass
    out('F1 Home counts positions, not games, and the button starts them', _js(pg, "[document.querySelector('[data-lc161-start]').innerText, JSON.stringify(LC161.count())]"))
    pg.evaluate("location.hash = '#my-mistakes'"); pg.wait_for_timeout(1500)
    out('F2 the page [title, letters, boards, how often, the empty trainer part is gone]', _js(pg, "[document.querySelector('[data-lc161-page] h2').innerText, document.querySelectorAll('[data-lc161-k]').length, document.querySelectorAll('.lc161-th svg').length, /in 2 games/.test(document.querySelector('.lc161-ths').innerText), getComputedStyle(document.querySelector('#view > .metrics')).display]"))
    pg.locator('[data-lc161=go]').click(); pg.wait_for_timeout(1200)
    sq = lambda a: pg.locator('[data-lc161-b] [data-sq="%s"]' % a)
    def mv(a, b): sq(a).click(); pg.wait_for_timeout(150); sq(b).click()
    FBX = "document.querySelector('[data-lc161-fb]').innerText"
    out('F3 the question [text, buttons shown]', _js(pg, "[document.querySelector('.lc161 h2').innerText, [...document.querySelectorAll('.lc161 .btn-row .btn')].filter(b => b.offsetParent).map(b => b.innerText.trim()).join()]"))
    mv('e5', 'f7'); pg.wait_for_function("/from your game/.test(" + FBX + ")", timeout=15000); pg.wait_for_timeout(1300)
    out('F4 his own move hears what it allows [a real reason, the board is back, Show me]', _js(pg, "[" + FBX + ".length > 60 && /Qxg2/.test(" + FBX + "), !!document.querySelector('[data-lc161-b] [data-sq=e5] img'), !!document.querySelector('[data-lc161=show]').offsetParent]"))
    mv('c4', 'f7'); pg.wait_for_function("!!document.querySelector('.lc161-why .lc145-row')", timeout=20000)
    out('F5 the better move [said, the facts, the lines play on the board]', _js(pg, "[/^Yes: 5\\.Bxf7\\+/.test(" + FBX + "), document.querySelectorAll('.lc161-why .lc145-row').length >= 3, document.querySelectorAll('.lc161-why [data-lc158-play]').length]"))
    pg.evaluate("document.querySelector('.lc161-why [data-lc158-play=bad]').click()"); pg.wait_for_timeout(1000); out('F6 "What happens" moves the big board', _js(pg, "!!document.querySelector('[data-lc161-b] [data-sq=f7] img')"))
    pg.locator('[data-lc161=next]').click(); pg.wait_for_timeout(600); pg.locator('[data-lc161=hint]').click(); pg.wait_for_timeout(150); H1 = _js(pg, FBX); pg.locator('[data-lc161=hint]').click(); pg.wait_for_timeout(150)   # 9.138.0: three steps: the question, the piece, the square
    out('F7a the first hint is a question, not the piece', [bool(H1), 'f2' not in H1])
    out('F7 the hint points at the piece', _js(pg, "document.querySelector('.lc161-b .is-hint').getAttribute('data-sq')")); mv('f2', 'f4'); pg.wait_for_timeout(1500); pg.locator('[data-lc161=next]').click(); pg.wait_for_timeout(500)
    out('F8 missed ones come once more', _js(pg, "document.querySelector('.lc161-top b').innerText")); 
    for a, b in (('c4', 'f7'), ('f2', 'f4')): mv(a, b); pg.wait_for_timeout(1300); pg.locator('[data-lc161=next]').click(); pg.wait_for_timeout(500)
    out('F9 the end [score, both back tomorrow, a game next]', _js(pg, "(() => { const s = JSON.parse(localStorage.getItem('lc161')).m, d = new Date(); d.setHours(0, 0, 0, 0); return [document.querySelector('[data-lc161-page] h2').innerText, Object.values(s).every(r => r.ok === 0 && r.due === +d + 864e5), !!document.querySelector('[data-lc161=play]')] })()"))
    pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('lc161')); Object.values(s.m).forEach(r => { r.ok = 1; r.due = 1 }); localStorage.setItem('lc161', JSON.stringify(s)); LC161.go({}) })()"); pg.wait_for_timeout(900)
    mv(*(('c4', 'f7') if _js(pg, "/Nxf7/.test(document.querySelector('.lc161 h2').innerText)") else ('f2', 'f4'))); pg.wait_for_timeout(1500); out('F10 right again = fixed for good', _js(pg, "/Fixed for good/.test(" + FBX + ")"))
    out('F11 phone [overflow]', _js(pg, OVER)); c.close()

    # ---------- S. the schedule page ----------
    c, pg = app('sys', '#system', FREE, wait=4200)
    try: pg.wait_for_selector('[data-lc145-empty] form', timeout=15000)   # the page is built again after a few seconds: on a slow computer the look fell in between
    except Exception: pass
    out('S1 nothing analysed [one question, no leak is named, no second form]', _js(pg, "[!!document.querySelector('[data-lc145-empty] form'), !/biggest leak is/i.test(document.querySelector('#view').innerText), ![...document.querySelectorAll('[data-lc126-sys]')].some(e => e.offsetParent)]"))
    ORD = "[...document.querySelector('#view').children].filter(x => x.offsetParent).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(x => x.hasAttribute('data-lc145-snav') ? 'views' : x.hasAttribute('data-lc140-sched') ? 'schedule' : x.hasAttribute('data-lc160-sys') ? 'fold' : x.id === 'v6-page' ? 'system' : '').filter(Boolean).join()"
    a = _js(pg, ORD); pg.evaluate("document.querySelector('[data-lc160-sys]').click()"); out('S2 the order, and the system behind one tap', [a, _js(pg, ORD)])
    pg.evaluate("location.hash = '#schedule'"); pg.wait_for_timeout(1200); pg.evaluate("document.querySelector('[data-lc126-days]').requestSubmit()"); pg.wait_for_timeout(1500)
    out('S3 a week without data [no "your biggest leak", the mistakes button]', _js(pg, "[/work at every rating/.test(document.querySelector('#view').innerText), !!document.querySelector('.lc126-ses [data-lc161-start]')]")); c.close()

    # ---------- M. his own numbers (the photo scan has its checks in the suite lc56) ----------
    c, pg = app('mine', '#home', FREE)
    out('M1 "I know this one" only from counted games [a line for a hanging piece, none for an unknown tag]', _js(pg, "[/^I know this one\\. When I was rated 800 to 1200, it was the biggest mistake in 1 of every \\d+ games I lost\\.$/.test(LC145.mineLine('Hanging piece', 950)), LC145.mineLine('Nonsense', 950)]")); c.close()
    s = open(_os.path.join(REPO, 'app.html'), encoding='utf-8').read(); rd = lambda n: open(_os.path.join(REPO, n), encoding='utf-8').read().strip()
    out('B1 build [inline equal, wired, one version]', [all(rd(n + '.js') in s for n in ('lc83', 'lc126', 'lc138', 'lc145', 'lc158', 'lc160', 'lc161', 'lc162')), all('LC%d.init()' % n in s and 'LC%d.afterRender(route)' % n in s for n in (158, 160, 161, 162)), _json.loads(rd('version.json'))['build'] in s and _json.loads(rd('version.json'))['build'] in rd('index.html')])
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs[:12]: print('  ', e)
