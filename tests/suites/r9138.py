# r9138 (9.135.0, LC188 + LC189): today's session and the calm layer. Real Chromium; Supabase and the chess sites are stand-ins.
#  S. today's session: the card on the start page (greeting, this week, three parts, one button), the bar while it runs, a part that is done by itself, the end,
#     the day on the server, a reload in the middle, own mistakes first.
#  W. the three questions of the week: Sunday, the answers on the server, the one thing on the card, and a week later "Did it work?".
#  L. the calm pages: one start button, chapters as short rows (a tap opens one, the round button trains it), the rest under More, no banner on other pages,
#     Account as rows, letter size, boards that are earned; nothing sideways on 320, 390 and 1280 px.
#  T. one step at a time (#steps): the four steps with their right and wrong answers, a whole round each, what fits on a small phone, once a day for Free.
#  O. for Kyenzo: what holds a person back beside the chat, and the messages he can change.
SRC8 = open(REPO + '/tests/suites/r9135.py', encoding='utf-8').read(); exec(SRC8.split('with sync_playwright() as p:')[0].replace("'r9135-'", "'r9138-'"))
_sbx8 = sbx
def until(pg, js, ms=20000):
    try: pg.wait_for_function('() => { try { return !!(' + js + '); } catch (e) { return false; } }', timeout=ms); return True
    except Exception: print('  waited for nothing: ' + js[:110]); return False
TEXTS = [{'event': e, 'on': e != 'back30', 'body': 'Text of ' + e, 'label': '', 'href': '', 'subject': ''} for e in ('pro3', 'pro10', 'pro21', 'peak', 'renew30', 'back30', 'mail_pro0', 'mail_pro2', 'mail_pro6', 'mail_book0', 'mail_book4')]
PERSON = {'ok': True, 'weeks': [{'week': '2026-W52', 'went': 'down', 'kept': 'some', 'cost': 'T', 'goal': 'I use my time', 'n': 2}], 'days': 5, 'last': '2026-12-24', 'lessons': [{'kind': 'time', 'done': True}], 'plan': None}
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS' and '/rest/v1/rpc/lc188_' in u:
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        CALLS.append([fn, a])
        if fn == 'lc188_texts_get': return Q(r, {'ok': True, 'texts': TEXTS, 'sent': {'pro3': 4}})
        if fn == 'lc188_person': return Q(r, PERSON)
        return Q(r, {'ok': True})
    if fn == 'mg_openings' and r.request.method != 'OPTIONS': return Q(r, [{'eco': 'B12', 'opening': 'Caro-Kann Defense', 'n': 40, 'solved': 0}, {'eco': 'B13', 'opening': 'Caro-Kann Defense', 'n': 31, 'solved': 0}, {'eco': 'C26', 'opening': 'Vienna Game', 'n': 22, 'solved': 0}])
    return _sbx8(r)
HUB = {'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Anna Peeters', 'chesscom': 'anna_b'}}), 'lc90-seen': '1', 'lc19-sw': _json.dumps({'on': False, 'level': 5, 'done': True}), 'lc129-seen': '1'}
SIGN = OLD + "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'y', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
def day(c, iso): c.add_init_script("window.__lc188Now = () => %d + (performance.now() | 0)" % (__import__('calendar').timegm(__import__('time').strptime(iso + ' 11:00', '%Y-%m-%d %H:%M')) * 1000))
def app(br, tag, route='#community', w=390, h=844, ls=None, when='2026-12-23', pre=None):
    FLIP['signed'] = True; c, pg = page(br, tag, w=w, h=h, ls=dict(HUB, **(ls or {})), pre=SIGN if pre is None else pre); day(c, when)
    pg.goto(APP + route, wait_until='commit'); until(pg, "typeof LC189 !== 'undefined' && document.querySelector('#view') && document.querySelector('#view').children.length > 0", 60000); return c, pg
def go(pg, r, ms=1500): pg.evaluate("location.hash = '%s'" % r); pg.wait_for_timeout(ms)
CARD = "document.querySelector('[data-lc188-card] .lc188-go')"
TX = lambda s: "((document.querySelector('%s') || {}).innerText || '').replace(/\\s+/g, ' ').trim()" % s
called = lambda fn: [x[1] for x in CALLS if x[0] == fn]
FILLED = "[...document.querySelectorAll('#view .btn-primary, #view .btn-gold')].filter(b => { const r = b.getBoundingClientRect(); return b.checkVisibility() && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(b).backgroundColor === 'rgb(56, 189, 248)'; }).length"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- S. today's session ----------
    c, pg = app(br, 'today'); until(pg, CARD)
    out('S1 the start page [hello, this week, the three parts, one button, no banner above it]', pg.evaluate("[%s, %s, [...document.querySelectorAll('[data-lc188-card] .lc188-parts small')].map(x => x.textContent).join(), %s, [...document.querySelector('#view').children].find(e => e.getBoundingClientRect().height > 0).hasAttribute('data-lc188-card')]" % (TX('.lc188-hd h1'), TX('.lc188-hd p'), TX('.lc188-go'))))
    pg.wait_for_timeout(1500); out('S1b one thing to do on the first screen [filled buttons, sideways]', [pg.evaluate(FILLED), pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9138-start.png')
    pg.click('[data-lc188-card] .lc188-go'); until(pg, "location.hash === '#steps' && document.getElementById('lc188-bar')")
    out('S2 it opens the first part, with one quiet row at the bottom [where, the row, on the screen]', pg.evaluate("[location.hash, %s, (r => r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth)(document.getElementById('lc188-bar').getBoundingClientRect())]" % TX('#lc188-bar .lc188-bt')))
    a = pg.evaluate("document.getElementById('lc188-bar').classList.contains('is-done')"); pg.evaluate("document.dispatchEvent(new CustomEvent('lc-part'))")
    out('S3 the round is over and the part is done by itself [before, after]', [a, pg.evaluate("document.getElementById('lc188-bar').classList.contains('is-done')")])
    pg.reload(wait_until='commit'); until(pg, "document.getElementById('lc188-bar')", 60000); out('S4 a reload goes on where they were', pg.evaluate(TX('#lc188-bar .lc188-bt')))
    pg.click('#lc188-bar [data-lc188=next]'); until(pg, "location.hash === '#openings' && document.querySelector('#theory-root .back-bar')")
    out('S5 the second part opens the next line itself [where, a line is open, the row]', pg.evaluate("[location.hash, !!document.querySelector('#theory-root .back-bar'), %s]" % TX('#lc188-bar .lc188-bt')))
    [pg.evaluate("V6.recordAnswer('openings', 1, 1)") for _ in range(3)]; b4 = pg.evaluate("document.getElementById('lc188-bar').classList.contains('is-done')"); pg.evaluate("V6.recordAnswer('openings', 1, 1)"); out('S5b four moves of the line and it is done [after three, after four]', [b4, pg.evaluate("document.getElementById('lc188-bar').classList.contains('is-done')")]); pg.click('#lc188-bar [data-lc188=next]'); pg.wait_for_timeout(1200); s3 = pg.evaluate(TX('#lc188-bar .lc188-bt')); pg.evaluate("LC188._t.partDone(); document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())"); pg.click('#lc188-bar [data-lc188=next]'); until(pg, "document.querySelector('.lc188-sheet')")
    out('S6 the end [the third part, what they did, the week, what now, the day on the server]', [s3, pg.evaluate("document.querySelectorAll('.lc188-sheet .is-done').length"), pg.evaluate(TX('.lc188-sheet .lc188-wk')), pg.evaluate("/What now\\? Rest\\. The next one is /.test(%s)" % TX('.lc188-sheet .lc188-next')), [x['p_parts'] for x in called('lc188_day_put')]]); pg.screenshot(path=SHOTS + '/r9138-done.png')
    pg.evaluate("document.querySelector('.lc188-sheet [data-lc188=home]').click()"); until(pg, "/Done for today/.test(%s)" % TX('[data-lc188-card]'))
    out('S7 back on the start page it says so, and more is a choice', pg.evaluate("[%s, %s]" % (TX('.lc188-big'), TX('[data-lc188-card] [data-lc188=start]')))); c.close()
    ML = [{'id': 'g1|%d' % i, 'fen': f, 'san': sn, 'best': b, 'bestSan': bs, 'color': 'w', 'num': 5 + i, 'cls': 'blunder', 'k': 'P', 'before': 80, 'after': -420, 't': 1} for i, (f, sn, b, bs) in enumerate([('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'a3', 'f3f7', 'Qxf7#'), ('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3', 'd1d8', 'Rd8#')])]
    c, pg = app(br, 'mine', ls={'lc-hub-mistakes-v1': _json.dumps(ML)}); until(pg, CARD)
    m = pg.evaluate("[MistakeLog.all().length, LC161.count().due]"); pg.evaluate(CARD + ".click()"); pg.wait_for_timeout(1500); until(pg, "document.querySelector('#view').classList.contains('lc161-on')", 9000)
    out('S8 their own mistakes come first [how many wait, where, the first one is on the board]', m + pg.evaluate("[location.hash, document.querySelector('#view').classList.contains('lc161-on')]")); c.close()
    # ---------- W. the week ----------
    w = {'lc188': _json.dumps({'w': {'2026-W52': ['2026-12-22', '2026-12-24']}})}
    c, pg = app(br, 'week', ls=w, when='2026-12-27'); until(pg, "document.querySelector('[data-lc188-ask]')")
    a = pg.evaluate(TX('[data-lc188-ask] h2')); pg.evaluate("document.querySelector('[data-lc188-q=went][data-v=up]').click()"); b = pg.evaluate(TX('[data-lc188-ask] h2')); pg.evaluate("document.querySelector('[data-lc188-q=cost][data-v=M]').click()")
    out('W1 three questions on Sunday [1, 2, 3, my words already there]', [a, b, pg.evaluate(TX('[data-lc188-ask] h2')), pg.evaluate("document.querySelector('[data-lc188-goal]').value")])
    pg.fill('[data-lc188-goal]', 'I look at  their move <first>'); pg.evaluate("document.querySelector('[data-lc188=week]').click()"); pg.wait_for_timeout(700)
    out('W2 kept, also on the server, and the questions are gone', [[{k: x[k] for k in ('p_week', 'p_went', 'p_cost', 'p_goal', 'p_n')} for x in called('lc188_week_put')], pg.evaluate("!document.querySelector('[data-lc188-ask]')")]); c.close()
    q = {'lc188': _json.dumps({'w': {'2026-W52': ['2026-12-22'], '2026-W53': ['2026-12-29']}, 'q': {'2026-W52': {'went': 'up', 'cost': 'M', 'goal': 'I look at their move first', 'at': 1}}})}
    c, pg = app(br, 'week2', ls=q, when='2026-12-30'); until(pg, "document.querySelector('.lc188-goal')"); out('W3 the one thing stands on the card all week', pg.evaluate(TX('.lc188-goal'))); c.close()
    c, pg = app(br, 'week3', ls=q, when='2027-01-03'); until(pg, "document.querySelector('[data-lc188-ask]')"); out('W4 a week later: did it work? [the question, the answers]', [pg.evaluate(TX('[data-lc188-ask] h2')), pg.evaluate("[...document.querySelectorAll('[data-lc188-ask] .lc188-chip')].map(x => x.textContent).join()")]); c.close()
    # ---------- Q. nothing moves by itself (9.135.1: two modules put the same block somewhere else, twelve times a second) ----------
    REST = """ms => new Promise(ok => { const n = {}, o = new MutationObserver(m => m.forEach(x => { if ((x.addedNodes.length || x.removedNodes.length) && !/evalnum|cp-/.test(x.target.className)) { const e = x.addedNodes[0] || x.removedNodes[0], k = (x.target.id || x.target.className || x.target.nodeName) + ' <- ' + (e.id || e.className || e.nodeName); n[k] = (n[k] || 0) + 1 } })); o.observe(document.querySelector('#view'), { childList: true, subtree: true }); setTimeout(() => { o.disconnect(); ok(n) }, ms) })"""
    rest = lambda pg, ms=2500: (lambda n: sum(n.values()) <= 6 or sorted(n.items(), key=lambda x: -x[1])[:2])(pg.evaluate(REST, ms))
    c, pg = app(br, 'rest-guest', ls={'lc19-sw': _json.dumps({'on': True, 'level': 1, 'base': 0, 't0': 1798300000000})}, pre=''); until(pg, CARD); until(pg, "document.querySelector('#lc88') && document.querySelector('#lc88').checkVisibility()"); pg.wait_for_timeout(3500)
    a = [rest(pg), pg.evaluate("(e => !!e && getComputedStyle(e).opacity === '1' && e.previousElementSibling.hasAttribute('data-lc188-card'))(document.querySelector('#lc88'))")]; go(pg, '#trim', 3500); a.append(rest(pg)); go(pg, '#quests', 3500); a.append(rest(pg, 6000) if pg.evaluate("!!document.querySelector('.lc19-q')") else 'no quest page')
    out('Q1 a new player: the start page stands still, the guide can be read under the card, the review and the quest page stand still', a); c.close()
    c, pg = app(br, 'rest-member'); until(pg, CARD); pg.wait_for_timeout(3500); a = [rest(pg)]
    for r in ('#trim', '#refer', '#openings', '#middlegame', '#system', '#account'): go(pg, r, 3500); a.append(rest(pg))
    out('Q2 a member: seven pages stand still, also when an answer of the server does not come', a)
    go(pg, '#openings', 2500); until(pg, "document.querySelector('[data-lc95-card]')", 6000)
    out('Q3 my own games on the openings page: one row under More, every opening once', pg.evaluate("(e => [!!e.closest('[data-lc189-g=more]'), e.querySelector('small').textContent, e.getAttribute('href'), document.querySelectorAll('[data-lc95-card]').length])(document.querySelector('[data-lc95-card]'))")); c.close()
    # ---------- L. the calm pages ----------
    c, pg = app(br, 'calm', '#openings'); until(pg, "document.querySelectorAll('[data-lc189-ch]').length > 5"); pg.wait_for_timeout(1500)
    out('L1 openings [one start button, no banner, chapters as short rows, the rest under More]', pg.evaluate("[%s, !!document.querySelector('#lc88') && getComputedStyle(document.querySelector('#lc88')).display !== 'none' && document.querySelector('#lc88').getBoundingClientRect().height > 0, Math.max(...[...document.querySelectorAll('.ch37[data-lc189-ch]')].map(x => x.getBoundingClientRect().height)) < 130, [...document.querySelectorAll('[data-lc189-g=more] summary b')].map(x => x.textContent).join()]" % FILLED)); pg.screenshot(path=SHOTS + '/r9138-openings.png')
    n0 = pg.evaluate("document.querySelector('[data-lc189-ch] .lv39-rail').getBoundingClientRect().height"); pg.evaluate("document.querySelector('[data-lc189-ch] .ch37-h').click()"); n1 = pg.evaluate("document.querySelector('[data-lc189-ch] .lv39-rail').getBoundingClientRect().height"); e1 = pg.evaluate("document.querySelector('[data-lc189-ch] .ch37-h').getAttribute('aria-expanded')")
    pg.focus('[data-lc189-ch] .ch37-h'); pg.keyboard.press('Enter'); out('L2 a tap opens a chapter, the keyboard closes it [levels hidden, shown, said, closed again]', [n0 == 0, n1 > 30, e1, pg.evaluate("document.querySelector('[data-lc189-ch] .ch37-h').getAttribute('aria-expanded')")])
    pg.evaluate("document.querySelector('[data-lc189-g=more] details').open = true"); pg.wait_for_timeout(300); f = pg.evaluate("document.querySelector('[data-lc189-g=more] details .lc189-fb').getBoundingClientRect().height > 60"); pg.evaluate("rerender()"); pg.wait_for_timeout(1500)
    out('L3 a row opens, and stays open when the page draws itself again [content, open, still one of each]', [f, pg.evaluate("document.querySelector('[data-lc189-g=more] details').open"), pg.evaluate("[...document.querySelectorAll('[data-lc189-f]')].map(x => x.getAttribute('data-lc189-f')).filter((x, i, a) => a.indexOf(x) !== i).length")])
    pg.evaluate("document.querySelector('[data-lc189-ch] .rm-instant').click()"); until(pg, "document.querySelector('#theory-root .back-bar')"); pg.wait_for_timeout(900); out('L4 the round button trains the chapter [a line is open, no rows around it, the board on the screen]', pg.evaluate("[!!document.querySelector('#theory-root .back-bar'), document.querySelectorAll('[data-lc189-g=more] details').length, (r => !!r && r.top < innerHeight - 160 && r.bottom > 160)([...document.querySelectorAll('#theory-root .board-b72b1,#theory-root .board')].map(x => x.getBoundingClientRect()).filter(r => r.width > 200)[0])]"))
    go(pg, '#middlegame', 2500); a = pg.evaluate("[document.querySelectorAll('.rm-chap[data-lc189-ch]').length > 1, [...document.querySelectorAll('[data-lc189-g=more] summary b')].map(x => x.textContent).join()]"); go(pg, '#endgame', 2500)
    out('L5 middlegame and endgame the same way [chapters, rows; chapters, rows]', a + pg.evaluate("[document.querySelectorAll('.rm-chap[data-lc189-ch]').length > 1, [...document.querySelectorAll('[data-lc189-g=more] summary b')].map(x => x.textContent).join()]")); pg.screenshot(path=SHOTS + '/r9138-endgame.png')
    # 9.135.0: Instant Play did nothing on these two pages while the chapters were short rows (LC56 took the round button for a hidden one)
    BRD = "(r => !!r && r.top < innerHeight - 160 && r.bottom > 160)([...document.querySelectorAll('#theory-root .board-b72b1,#theory-root .board')].map(x => x.getBoundingClientRect()).filter(r => r.width > 200)[0])"; ip = []
    for r in ('endgame', 'middlegame', 'openings'):
        go(pg, '#community', 700); go(pg, '#' + r, 2500); pg.evaluate("(b => b && b.click())(document.querySelector('#theory-root .back-bar button'))"); pg.wait_for_timeout(700); pg.locator('#view [data-lc56=instant]:visible').first.click(); until(pg, "document.querySelector('#theory-root .back-bar')", 9000); pg.wait_for_timeout(1800); ip.append(pg.evaluate("[!!document.querySelector('#theory-root .back-bar'), %s]" % BRD))
    out('L5b the big start button on all three [an exercise is open, the board on the screen]', ip)
    def leave(r):   # an exercise stays open on its page until you go back
        go(pg, '#community', 700); go(pg, '#' + r, 1500); pg.evaluate("(b => b && b.click())(document.querySelector('#theory-root .back-bar button'))"); pg.wait_for_timeout(500)
    leave('middlegame'); leave('openings')
    pg.evaluate("sessionStorage.setItem('lc105-focus', JSON.stringify((x => ({ id: x.id, title: x.title, lvl: x.lvl || 1 }))(CONTENT.mgthemes[4]))); undefined"); T4 = pg.evaluate("CONTENT.mgthemes[4].title"); go(pg, '#community', 500); go(pg, '#middlegame', 3500)
    out('L5d a link to one lesson opens its chapter [the lesson can be seen, on the screen]', pg.evaluate("t => (e => e ? [e.checkVisibility(), (r => r.top > 0 && r.bottom < innerHeight)(e.getBoundingClientRect())] : null)([...document.querySelectorAll('#view button, #view a, #view h3, #view h4, #view .card, #view li')].filter(e => (e.textContent || '').trim().indexOf(t) === 0)[0])", T4))
    go(pg, '#community', 700); go(pg, '#openings', 2500); pg.locator('[data-lc189-f=white] summary').click(); pg.wait_for_timeout(300); pg.locator('[data-lc104-pick=e4]').click(); pg.wait_for_timeout(400)
    out('L5c the White repertoire is one tap away [picked]', pg.evaluate("App.settings.repWhite")); pg.evaluate("App.settings.repWhite = ''; undefined")
    go(pg, '#account', 2500); out('L6 the account as rows [their rows, a level and ranks row, a button for each stays reachable]', pg.evaluate("[[...document.querySelectorAll('[data-lc189-g=acc]>details>summary b')].map(x => x.textContent).join(), !!document.querySelector('[data-lc189-f=ranks]'), document.querySelectorAll('[data-lc189-f] [data-lc189-f]').length]")); pg.screenshot(path=SHOTS + '/r9138-account.png')
    pg.evaluate("document.querySelector('[data-lc189-size=l]').click(); document.querySelector('[data-lc189-board=sand]').click()"); a = pg.evaluate("[document.documentElement.getAttribute('data-lc189-size'), document.documentElement.style.getPropertyValue('--sq-dark')]")
    pg.evaluate("localStorage.setItem('lc155', JSON.stringify({ race: { at: 1 } })); document.querySelector('[data-lc189-board=snow]').click()"); b = pg.evaluate("document.documentElement.style.getPropertyValue('--sq-dark')"); pg.reload(wait_until='commit'); until(pg, "typeof LC189 !== 'undefined' && document.documentElement.classList.contains('lc189')", 60000)
    out('L7 letter size and boards [larger, a board that is not earned stays off, snow for who joined the giveaway, both kept]', a + [b, pg.evaluate("[document.documentElement.getAttribute('data-lc189-size'), document.documentElement.style.getPropertyValue('--sq-dark')]")]); c.close()
    sw = []
    for wd, hg in ((320, 640), (390, 844), (1280, 900)):
        c, pg = app(br, 'w%d' % wd, w=wd, h=hg); until(pg, CARD)
        for r in ('community', 'trim', 'openings', 'middlegame', 'endgame', 'think', 'account', 'system', 'my-mistakes', 'upgrades'):
            go(pg, '#' + r, 1300); o = pg.evaluate(OVER)
            if o: sw.append([wd, r, o])
            if wd != 390: pg.screenshot(path=SHOTS + '/r9138-%s-%d.png' % (r, wd))
        c.close()
    out('L8 nothing sideways on 320, 390 and 1280 px, ten pages', sw)
    FLIP['signed'] = False; c, pg = page(br, 'guest', w=390, h=844, ls=dict(HUB), pre=OLD); day(c, '2026-12-23'); pg.goto(APP + '#account', wait_until='commit'); until(pg, "document.querySelector('#lc45-signin [data-lc39-google]') && document.querySelector('[data-lc189-g=acc]')", 60000); pg.wait_for_timeout(2500); until(pg, "document.querySelector('#lc45-signin [data-lc39-google]') && document.querySelector('[data-lc189-g=acc]')", 60000)
    out('L6b not signed in: signing in stays open and comes first, deleting comes last', pg.evaluate("[(e => e.id)([...document.querySelector('#view').children].filter(e => e.getBoundingClientRect().height > 0).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0]), document.querySelector('#lc45-signin [data-lc39-google]').checkVisibility(), [...document.querySelectorAll('[data-lc189-g=acc]>details>summary b')].pop().textContent]")); c.close(); FLIP['signed'] = True
    c, pg = app(br, 'off', ls={'lc189-off': '1', 'lc188-off': '1'}); pg.wait_for_timeout(1500); out('L9 switched off for one device: the old arrangement', pg.evaluate("[document.documentElement.classList.contains('lc189'), !!document.querySelector('[data-lc188-card]')]")); c.close()
    # ---------- T. one step at a time ----------
    c, pg = app(br, 'steps', '#steps', h=664, ls={'lc190': '{}'}); c.add_init_script('window.__lcFast=true'); pg.reload(wait_until='commit'); until(pg, "document.querySelectorAll('[data-lc190-go]').length === 4", 60000)
    out('T1 the page [the four steps, all four together, sideways]', pg.evaluate("[[...document.querySelectorAll('[data-lc190-go] b')].map(x => x.textContent).join(), !!document.querySelector('.lc190 a[href=\"#ranked-mspc\"]'), %s]" % OVER))
    sq = lambda s_: pg.evaluate("document.querySelector('[data-lc190-sq=%s]').click()" % s_); act = lambda a: pg.evaluate("document.querySelector('[data-lc190=%s]').click()" % a); R = lambda: pg.evaluate(TX('[data-lc190-r]')); S_ = lambda: pg.evaluate("(s => ({ i: s.i, s: s.L[s.i].s, fen: s.fen }))(LC190._t.state())")
    def begin(k): pg.evaluate("document.querySelector('[data-lc190-go=%s]').click()" % k); until(pg, "document.querySelectorAll('[data-lc190-sq]').length === 64")
    def after(): until(pg, "document.querySelector('[data-lc190=next]')"); act('next'); pg.wait_for_timeout(120)
    VIEW = "(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; })"
    begin('M'); pg.wait_for_timeout(900); a = pg.evaluate("[%s(document.querySelector('[data-lc190-b]')), %s(document.querySelector('[data-lc190-q]')), %s(document.querySelector('[data-lc190-a]'))]" % (VIEW, VIEW, VIEW)); pg.screenshot(path=SHOTS + '/r9138-step-m.png'); said = []
    for i in range(5):
        x = S_()['s']
        if x['t']: [sq(t['sq']) for t in x['t']]; act('check')
        else: act('none')
        said.append(R()[:11]); after()
    out('T2 M, every answer right [board, question and buttons on a small phone, a round of five, the score]', [a, sorted(set(said)), pg.evaluate(TX('.lc190-big'))])
    act('home'); until(pg, "document.querySelectorAll('[data-lc190-go]').length === 4"); begin('P'); x = S_(); q = pg.evaluate("""(o => { const g = new Chess(o.fen), t = o.s.t.map(y => y.u); return g.moves({ verbose: true }).filter(m => !m.captured && !/[+#]/.test(m.san) && !m.promotion && t.indexOf(m.from + m.to) < 0)[0] })(%s)""" % _json.dumps(x)); sq(q['from']); sq(q['to']); w = R(); n0 = pg.evaluate(TX('[data-lc190-n]')); [(sq(t['u'][:2]), sq(t['u'][2:4])) for t in x['s']['t']]
    out('T3 P: a quiet move is not one, and every right one counts [what it says, the counters move, the end]', [w.split(' ', 1)[1], n0 != pg.evaluate(TX('[data-lc190-n]')), R()[:12]]); after(); act('check'); out('T3b giving up names what was missed', R().startswith('You missed ')); pg.screenshot(path=SHOTS + '/r9138-step-p.png')
    # five positions in which the last move starts from a square that is still empty on the board (a piece that moved in the line): those must be possible to answer too
    def empty(f, q): row = __import__('re').sub(r'\d', lambda m: '.' * int(m.group()), f.split(' ')[0].split('/')[8 - int(q[1])]); return row['abcdefgh'.index(q[0])] == '.'
    C1 = _json.load(open(REPO + '/data/steps/c-1.json')); E5 = [x['i'] for x in C1 if not x.get('x') and empty(x['f'], x['u'][-1])][:5]
    pg.evaluate("L => { const s = JSON.parse(localStorage.getItem('lc190') || '{}'); s.seen = s.seen || {}; L.forEach(i => { s.seen[i] = 9; }); localStorage.setItem('lc190', JSON.stringify(s)); }", [x['i'] for x in C1 if x['i'] not in E5])
    pg.evaluate("location.hash = '#community'"); pg.wait_for_timeout(800); go(pg, '#steps', 900); begin('C'); done_ = []
    for i in range(5):
        x = S_()['s']
        if x.get('x'): sq(x['x'])
        else:
            if i == 0: sq(x['ask'][:2]); sq('a1' if x['ask'][2:4] != 'a1' else 'h8'); done_.append(R()[:8])
            sq(x['ask'][:2]); sq(x['ask'][2:4])
        until(pg, "document.querySelector('[data-lc190=next]')"); done_.append(R().split(' ')[0]); act('next'); pg.wait_for_timeout(120)
    out('T4 C: the line plays after the answer, also when the last piece stands somewhere else by then [how many of those, what it said, the score]', [len(E5), sorted(set(done_)), pg.evaluate(TX('.lc190-big')) in ('100 %', '90 %')])
    act('home'); until(pg, "document.querySelectorAll('[data-lc190-go]').length === 4"); begin('S'); f0 = S_()['fen']; pg.evaluate("rerender()"); pg.wait_for_timeout(900); out('T4b the page draws itself again and the round is still there', [S_()['fen'] == f0, pg.evaluate("document.querySelectorAll('[data-lc190-sq]').length")]); x = S_()['s']; f = x['f']; [sq((z + '4') if f.get('file') else z) for z in f['sq']]; until(pg, "document.querySelectorAll('[data-lc190-plan]').length === 3"); a = pg.evaluate(TX('[data-lc190-q]')); wrong = [o for o in x['opts'] if o != x['plan']][0]; pg.evaluate("document.querySelector('[data-lc190-plan=%s]').click()" % wrong)
    out('T5 S: the feature, then the plan [the second question, a wrong plan is explained]', [a, bool(__import__('re').match(r'The plan is: .+ The move is .+ does not fit here', R()))]); pg.screenshot(path=SHOTS + '/r9138-step-s.png')
    go(pg, '#community'); go(pg, '#steps', 900); pg.evaluate("document.querySelector('[data-lc190-go=M]').click()"); pg.wait_for_timeout(1500); out('T6 once a day for Free [said on the row, no second round]', pg.evaluate("[!document.querySelector('[data-lc190-sq]'), !!document.querySelector('.sheet-wrap') || location.hash]")); c.close()
    # ---------- O. for Kyenzo ----------
    FLIP['owner'] = True; c, pg = app(br, 'owner', '#lesson-links', pre=OLD + OWNER, w=1280, h=900); until(pg, "document.querySelectorAll('[data-lc188-text]').length > 5")
    out('O1 the messages that go by themselves [how many, sent, one is off]', pg.evaluate("[document.querySelectorAll('[data-lc188-text]').length, [...document.querySelectorAll('[data-lc188-texts] summary')][0].innerText.replace(/\\s+/g, ' ').trim(), [...document.querySelectorAll('[data-lc188-texts] summary small')].filter(x => x.textContent === 'off').length]"))
    pg.evaluate("(f => { f.elements.body.value = 'Hey {name}, three days in'; f.requestSubmit(); })(document.querySelector('[data-lc188-text=pro3]'))"); pg.wait_for_timeout(600); out('O2 his own words are saved', called('lc188_texts_save'))
    out('O3 beside a chat: what holds this person back', pg.evaluate("(d => { d.innerHTML = LC188.personHTML(%s); return d.innerText.replace(/\\s+/g, ' ').trim(); })(document.createElement('div'))" % _json.dumps(PERSON)))
    go(pg, '#community', 2500); out('O4 the start page of Kyenzo works too', pg.evaluate("!!document.querySelector('[data-lc188-card] .lc188-go') && " + OVER + " === 0")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
