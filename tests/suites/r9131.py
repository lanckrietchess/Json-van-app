# r9131 (9.129.0): the first month everywhere, and a calm board. Real Chromium, Supabase and Stripe are stand-ins. The money and the database: node tests/lc173_stripe.test.mjs,
# python3 tests/lc172_sql.test.py / lc173 / lc174 / lc176. Here: what people see and tap.
#  O. the one offer sheet (LC173): from a locked course to paying, the price in the own currency, the box is never ticked, no year in it; somebody who had his first month.
#  M. your month of Pro (LC174): goal, three steps, the numbers, the end of the month; the page for somebody without Pro.
#  G. the owner gives any plan to any address (LC172), and looks up a payment at Stripe (LC113).
#  B. the opening line on a phone (LC175): the board first, the coach's words under it, the rest below; nothing changes on a computer. One note per move.
#  W. the waiting screen of the first review: true lines; a site that does not answer gets "Try again".
#  D. Kyenzo's messages on a phone: one row above them, his face in the corner. C. the calendar, the guide after the first review.
#  A. the new web address (LC176): the progress comes along.
import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9122.py')).read().split('\nwith sync_playwright() as p:')[0])
MM = {'span': None, 'goal': '', 'done': {}, 'base': None, 'cur': None}
GIVEN = []; DM = {'on': False}; _R = _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
def sbm(r):
    u = r.request.url
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}, body='')
    try: a = _json.loads(r.request.post_data or '{}')
    except Exception: a = {}
    if '/functions/v1/stripe/owner-pay' in u: CALLS.append(['owner-pay', a]); return J(r, {'ok': True, 'days': 30, 'count': {'paid': 1, 'refused': 1, 'left': 1}, 'rows': [
        {'state': 'paid', 'email': 'anna@example.com', 'at': _iso(-1), 'what': 'E-book', 'cents': 999, 'shown': {'cents': 869, 'cur': 'gbp'}, 'country': 'GB', 'why': ''},
        {'state': 'refused', 'email': 'tom@example.com', 'at': _iso(-2), 'what': 'Pro, a month', 'cents': 999, 'shown': None, 'country': 'US', 'why': 'the bank said no: not enough money on the card'},
        {'state': 'left', 'email': '', 'at': _iso(-2), 'what': 'E-book', 'cents': 999, 'shown': None, 'country': 'GB', 'why': ''}]})
    if '/functions/v1/stripe/pricing' in u: return J(r, {'ok': True, 'monthly': 3900, 'tranche': 1, 'yearly': [19950, 29925, 35910, 39900], 'base': 39900, 'left': [100, 100, 100], 'fx': {'GBP': 0.8631, 'USD': 1.1742}})
    fn = u.split('/rest/v1/rpc/')[1].split('?')[0] if '/rest/v1/rpc/' in u else ''
    if fn.startswith('lc172_') or fn.startswith('lc174_'): CALLS.append([fn, a])
    if fn == 'lc174_get': return J(r, dict(MM, ok=True))
    if fn == 'lc174_put': MM.update({k: a['p'][k] for k in ('goal', 'done', 'base', 'cur') if k in a['p']}); return J(r, {'ok': True, 'base': MM['base'], 'cur': MM['cur']})
    if fn == 'lc172_who': return J(r, {'ok': True, 'email': a['p_email'], 'account': None if 'new' in a['p_email'] else {'since': _iso(-20), 'chess': {'name': 'annachess', 'rating': 1140}}, 'now': [], 'card': None})
    if fn == 'lc172_log': return J(r, {'ok': True, 'items': [{'id': 'b1', 'title': 'The 2000+ Blueprint'}], 'rows': GIVEN})
    if fn == 'lc172_give':
        q = a['p']; until = _iso(92) if q['what'] in ('pro', 'vip', 'kids') else None
        GIVEN.insert(0, {'id': len(GIVEN) + 1, 'email': q['email'], 'what': q['what'], 'until': until, 'at': _iso(0), 'state': 'waiting' if 'new' in q['email'] else 'active', 'amount': q.get('amount')})
        return J(r, {'ok': True, 'given': {'until': until, 'amount': int(q.get('amount') or 0)}, 'account': None if 'new' in q['email'] else {'since': _iso(-20)}, 'told': 'new' not in q['email']})
    if fn == 'lc172_stop': GIVEN[0]['state'] = 'stopped'; return J(r, {'ok': True})
    if fn == 'lc176_site': return J(r, {'ok': True, 'site': 'https://lanckrietchess.com'})
    if DM['on'] and fn in ('lc129_thread', 'lc129_arrive'): return J(r, {'ok': True, 'name': '', 'claimed': False, 'messages': [{'id': i, 'owner': i % 3 != 0, 'kind': 'chat', 'body': 'Message %d. ' % i + 'A line of text that takes some room on a phone. ' * 2, 'at': _iso(0)} for i in range(1, 9)]})
    return sb4(r)
OV = "document.documentElement.scrollWidth - innerWidth"
def sent(n): return [a for k, a in CALLS if k == n]
OPEN_LINE = """([c, md]) => { const l = Trees.line((Trees.lines(c)[0] || {}).id || Trees.lines(c)[0]); App.ui.op = Object.assign({ repId: null, engine: false }, App.ui.op || {}, { tab: l.group, screen: 'train', lineId: l.id, mode: md, only: false }); location.hash = '#home'; setTimeout(() => { location.hash = '#openings'; }, 250); }"""
with sync_playwright() as p:
    br = p.chromium.launch()
    def page(tag, hash_, pre, w=390, h=844, wait=3200, tz=None, close=True):
        c = br.new_context(viewport={'width': w, 'height': h}, has_touch=w < 600, is_mobile=w < 600, service_workers='block', timezone_id=tz or 'Europe/Brussels'); ctx_route(c) if 'ctx_route' in globals() else None
        c.close(); c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9131-' + tag); pg.route(SB + '/**', sbm); pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe'))
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
        if tz: pg.add_init_script("(() => { const o = Intl.DateTimeFormat.prototype.resolvedOptions; Intl.DateTimeFormat.prototype.resolvedOptions = function () { const r = o.call(this); r.timeZone = '%s'; return r; }; })()" % tz)
        if pre: pg.evaluate(pre)
        CALLS.clear(); pg.goto(APP + hash_ if not hash_.startswith('?') else APP + ('&' + hash_[1:] if '?' in APP else hash_)); pg.wait_for_timeout(wait)
        if close: pg.evaluate(CLOSE); pg.wait_for_timeout(300)
        return c, pg
    def until(pg, cond, ms=9000):
        try: pg.wait_for_function(cond, timeout=ms); return True
        except Exception: return False

    # ---------- O. one offer ----------
    ST.update(why=None, trial=True, ny=True)
    c, pg = page('offer', '#middlegame', FREE, tz='Europe/London')
    pg.evaluate("LC173.open({ cat: 'middlegame', from: 'test' })"); until(pg, "document.querySelector('.lc173-sheet [data-lc173]')"); pg.wait_for_timeout(900)
    out('O1 the sheet [the first month, the price, after that, no year in it]', _js(pg, "(s => { const t = s.innerText; return [s.querySelector('[data-lc173]').getAttribute('data-lc173'), /9\\.99/.test(t), /€39 a month/.test(t), /a year|yearly|199/i.test(t)]; })(document.querySelector('.lc173-sheet'))"))
    out('O2 somebody in London sees pounds next to it', _js(pg, "/£8\\.\\d\\d/.test(document.querySelector('.lc173-sheet').innerText)"))
    out('O3 the box is never ticked for them, and the button waits for it', _js(pg, "(s => { const b = [...s.querySelectorAll('input[type=checkbox]')]; return [b.length, b.some(x => x.checked), s.querySelector('[data-lc155-buy]').disabled]; })(document.querySelector('.lc173-sheet'))"))
    out('O4 phone [overflow, a way out, money back]', _js(pg, "[%s, !!document.querySelector('.lc173-sheet [data-close], .sheet-wrap [data-close]'), /14 days/.test(document.querySelector('.lc173-sheet').innerText)]" % OV)); c.close()
    ST.update(why='used'); c, pg = page('back', '#middlegame', FREE); pg.evaluate("LC173.open({ from: 'test' })"); until(pg, "document.querySelector('.lc173-sheet [data-lc173]')"); pg.wait_for_timeout(600)
    out('O5 somebody who had his first month [welcome back, the normal month, now the year is there]', _js(pg, "(s => [s.querySelector('[data-lc173]').getAttribute('data-lc173'), !!s.querySelector('[data-lc173-buy=monthly]'), !!s.querySelector('[data-lc173-buy=yearly]')])(document.querySelector('.lc173-sheet'))")); c.close(); ST.update(why=None)

    # ---------- M. your month ----------
    c, pg = page('nomonth', '#my-month', FREE); until(pg, "/9\\.99/.test((document.querySelector('[data-lc174-page]') || { innerText: '' }).innerText)")
    out('M1 without Pro [no month, one card, the first-month price]', _js(pg, "(t => [/no Pro at the moment/.test(t), document.querySelectorAll('[data-lc173-card]').length, /9\\.99/.test(t)])(document.querySelector('[data-lc174-page]').innerText)")); c.close()
    MM.update(span={'kind': 'month', 'start': _iso(-5), 'end': _iso(25), 'first': True}, goal='', done={}, base={'n': 20, 'err': 4.1, 'acc': 71, 'elo': 1040}, cur={'n': 9, 'err': 3.2, 'acc': 75, 'elo': 1068})
    c, pg = page('month', '#my-month', PRO if 'PRO' in globals() else FREE.replace('free', 'pro')); until(pg, "document.querySelectorAll('[data-lc174-goal]').length > 3")
    out('M2 first one question: what should this month do [goals]', _js(pg, "document.querySelectorAll('[data-lc174-goal]').length"))
    _js(pg, "document.querySelector('[data-lc174-goal]').click()"); until(pg, "document.querySelectorAll('[data-lc174-tick]').length > 2"); pg.wait_for_timeout(900)
    out('M3 then three steps for this week, and the goal is kept on the account', [_js(pg, "document.querySelectorAll('[data-lc174-tick]').length"), len(sent('lc174_put')) > 0, MM['goal'] != ''])
    out('M4 their own numbers, before and now', _js(pg, "(t => [/4\\.1/.test(t), /3\\.2/.test(t)])(document.querySelector('[data-lc174-page]').innerText)"))
    _js(pg, "document.querySelector('[data-lc174-tick]').click()"); pg.wait_for_timeout(1300); out('M5 a step ticked is kept [on the account]', [len(MM['done']), _js(pg, OV)]); c.close(); MM.update(span=None, goal='', done={})

    # ---------- G. the owner ----------
    c, pg = page('member', '#give-access', FREE); out('G1 not for a member', _js(pg, "/for the owner/.test(document.querySelector('#view').innerText)")); c.close()
    c, pg = page('owner', '#give-access', OWNER, 1280, 900, 4200); until(pg, "document.querySelector('[data-lc172-form]')")
    pg.fill('[data-lc172-form] [name=email]', 'new@example.com'); pg.wait_for_timeout(900); _js(pg, "document.querySelector('[data-lc172-set=\"what:vip\"]').click()"); _js(pg, "document.querySelector('[data-lc172-set=\"time:3\"]').click()"); pg.wait_for_timeout(200)
    out('G2 an address without an account: it says what happens', _js(pg, "/opens at the first sign-in/.test(document.querySelector('[data-lc172-who]').innerText)"))
    _js(pg, "document.querySelector('[data-lc172-form] [type=submit]').click()"); until(pg, "document.querySelector('[data-lc172-done]')"); pg.wait_for_timeout(500)
    out('G3 given [what went to the server, the message for Instagram, the list]', [(lambda q: [q.get('email'), q.get('what'), q.get('months')])((sent('lc172_give') or [{'p': {}}])[0]['p']), _js(pg, "/Sign in with new@example\\.com/.test(document.querySelector('[data-lc172-dm]').value)"), _js(pg, "document.querySelectorAll('[data-lc172-list] li').length")])
    _js(pg, "document.querySelector('[data-lc172-stop]').click()"); pg.wait_for_timeout(300); n = len(sent('lc172_stop')); _js(pg, "document.querySelector('[data-lc172-stop]').click()"); pg.wait_for_timeout(600); out('G4 stopping asks once more', [n, len(sent('lc172_stop'))])
    out('G5 every plan can be given', _js(pg, "(document.querySelector('[data-lc172-new]').click(), [...document.querySelectorAll('[data-lc172-set^=\"what:\"]')].map(b => b.getAttribute('data-lc172-set').slice(5)).join())"))
    pg.evaluate("location.hash = '#dm-sales'"); until(pg, "document.querySelector('[data-lc113-pay]')"); _js(pg, "document.querySelector('[data-lc113-pay]').click()"); until(pg, "document.querySelectorAll('.lc113-pays li').length > 2")
    out('G6 did they pay [three answers, pounds and euro, the reason of a refusal, the land]', _js(pg, "(t => [document.querySelectorAll('.lc113-pays li').length, /£8\\.69/.test(t) && /€9\\.99/.test(t), /not enough money/.test(t), /United Kingdom/.test(t)])(document.querySelector('.lc113-pays').innerText)"))
    pg.fill('[data-lc113-payq]', 'tom@'); pg.wait_for_timeout(400); out('G7 their address finds them', _js(pg, "(t => [/tom@example\\.com/.test(t), /anna@/.test(t)])(document.querySelector('.lc113-pays').innerText)")); c.close()

    # ---------- B. the board page ----------
    c, pg = page('board', '#openings', PRO if 'PRO' in globals() else FREE.replace('free', 'pro')); pg.evaluate(OPEN_LINE, ['caro-advance-3-c5-4-c3', 'learn']); until(pg, "document.querySelector('#op-body .board-host')"); pg.wait_for_timeout(2600)
    for k in range(3): _js(pg, "(b => b && b.click())([...document.querySelectorAll('#op-panel button')].filter(x => /Show move/i.test(x.innerText) && !x.disabled)[0])"); pg.wait_for_timeout(700)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(300)
    Y = "(s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : -1; })"
    y = {k: _js(pg, Y + "('%s')" % s) for k, s in {'board': '#op-board', 'words': '#op-panel', 'note': '#op-panel .tt40-note', 'line': '#op-toolbar', 'engine': '#op-board-learn', 'levels': '#op-levels'}.items()}
    out('B1 phone [the board starts near the top, his words right under it, then the line, the engine, the levels]', [y['board'] < 230, y['board'] < y['words'] < 660, y['words'] < y['note'] < 844, y['note'] < y['line'] < y['engine'] < y['levels']])
    out('B2 the board is as wide as the phone, nothing scrolls sideways', _js(pg, "[document.querySelector('#op-board').offsetWidth >= 340, %s]" % OV))
    out('B3 the engine is one line, a tap opens the numbers', _js(pg, "(e => { const a = e.offsetHeight; e.querySelector('.lrn5-body').click(); const b = e.offsetHeight; e.querySelector('.lrn5-body').click(); return [a < 80, b > a + 40, e.offsetHeight === a]; })(document.querySelector('#op-board-learn'))"))
    out('B4 one note, and it does not shout [notes on screen, words in capitals]', _js(pg, "[[...document.querySelectorAll('.tt40-notes > .tt40-note')].length, /(?:[A-Z]{4,} ){2,}/.test(document.querySelector('.tt40-notes').innerText)]"))
    pg.evaluate("window.scrollTo(0, 420)"); pg.wait_for_timeout(300); out('B5 the board stays in view while they read', _js(pg, "(r => r.top >= 0 && r.bottom <= innerHeight)(document.querySelector('#op-board').getBoundingClientRect())"))
    for md in ('drill', 'explore'): _js(pg, "document.querySelector('#op-body [data-mode=\"%s\"]').click()" % md); pg.wait_for_timeout(1500)
    out('B6 the other modes too [mode, board, overflow]', _js(pg, "[document.querySelector('#op-body [data-mode][aria-pressed=\"true\"]').getAttribute('data-mode'), document.querySelector('#op-board').offsetWidth >= 340, %s]" % OV)); c.close()
    c, pg = page('drill', '#middlegame', PRO if 'PRO' in globals() else FREE.replace('free', 'pro')); _js(pg, "[...document.querySelectorAll('#view button, #view a')].filter(b => b.offsetParent && b.innerText.trim().startsWith('Instant Play'))[0].click()"); pg.wait_for_timeout(4200)
    out('B7 a drill [the board in view, the question under it in view, the hint below it]', _js(pg, "(() => { const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; }, b = r('.trainer .board-host'), q = r('.trainer .trainer-panel'), h = r('.v6-strip'); return [!!b && b.top >= 0 && b.bottom <= innerHeight, !!q && q.top < innerHeight - 60, !h || h.top > q.top]; })()")); c.close()
    c, pg = page('desk', '#openings', PRO if 'PRO' in globals() else FREE.replace('free', 'pro'), 1280, 900); pg.evaluate(OPEN_LINE, ['caro-advance-3-c5-4-c3', 'learn']); until(pg, "document.querySelector('#op-body .board-host')"); pg.wait_for_timeout(1800)
    out('B8 a computer keeps the words beside the board', _js(pg, "(() => { const a = document.querySelector('.board-shell').getBoundingClientRect(), b = document.querySelector('#op-panel').getBoundingClientRect(); return [b.left > a.right - 5, getComputedStyle(document.querySelector('#op-panel .st-title')).display !== 'none']; })()")); c.close()

    # ---------- W. while they wait ----------
    c, pg = page('wait', '#home', FREE); pg.evaluate("() => { window.__f = window.fetch; window.fetch = () => new Promise(() => {}); LC42._t.put({ step: 'tease', site: 'chesscom', user: 'tester', m: null, g1: null }); LC42._t.teaser(); }"); pg.wait_for_timeout(700)
    out('W1 true lines while the engine reads [counted games, the climb, a player, free]', _js(pg, "[/lost games/.test(document.querySelector('[data-lc42-fact]').textContent), LC42._t.facts(700)[0].includes('425') && LC42._t.facts(700)[0].includes('277'), LC42._t.facts()[0].includes('2,340'), LC42._t.facts().length]")); c.close()
    c, pg = page('noanswer', '#home', FREE); pg.route('https://api.chess.com/**', lambda r: r.abort()); pg.evaluate("() => { LC42._t.put({ step: 'tease', site: 'chesscom', user: 'tester', m: null, g1: null }); LC42._t.teaser(); }"); until(pg, "document.querySelector('[data-lc42-again]')", 15000)
    out('W2 the site does not answer [said plainly, try again, or go on]', _js(pg, "(s => [/did not answer/.test(s.innerText), /Continue\\.$/m.test(s.innerText.split('\\n')[0]), !!s.querySelector('[data-lc42-again]'), !!s.querySelector('[data-lc42-abort]')])(document.querySelector('.lc42-tease'))")); c.close()

    # ---------- D. Kyenzo's messages on a phone ----------
    INV = "localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokDM0000001', at: Date.now(), arrived: Date.now() })); localStorage.setItem('lc129-seen', '0')"
    DM['on'] = True; c, pg = page('dm', '#dm', FREE + ';' + INV, h=664, close=False); until(pg, "document.querySelector('.lc129-page .lc129-m')"); pg.wait_for_timeout(500)
    out('D1 the messages get the screen [language and switch in one row, room for the messages, nothing sideways]', _js(pg, "(b => { const t = b.querySelector('.lc129-top').getBoundingClientRect(), l = b.querySelector('.lc129-list').getBoundingClientRect(); return [t.height <= 56, l.height >= 270, %s]; })(document.querySelector('.lc129-page'))" % OV))
    out('D2 the settings still open in full', _js(pg, "(b => { b.querySelector('[data-lc141-more]').click(); const p = document.querySelector('.lc141-parts'); return !!p && p.getBoundingClientRect().width > 250; })(document.querySelector('.lc129-page'))"))
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500)
    out('D3 elsewhere his face waits in the corner [round, on the right, how many are new, a name for the screen reader]', _js(pg, "(b => { if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width) === Math.round(r.height) && r.width <= 56, r.right > innerWidth - 20, (b.querySelector('.lc129-n') || {}).textContent || '', /^Messages from Kyenzo/.test(b.getAttribute('aria-label'))]; })(document.querySelector('#lc129-chip'))")); c.close(); DM['on'] = False
    # ---------- C. their own calendar, and the guide after the first review ----------
    c, pg = page('cal', '#schedule', FREE + "; localStorage.setItem('lc126-plan', JSON.stringify({ k: 'M', wp: 'Look at their last move', at: Date.now(), days: [1, 3, 6], done: {}, s: [{ id: 'A', title: 'Think', min: 20, steps: ['x'], href: '#kgames' }, { id: 'B', title: 'Theory', min: 20, steps: ['x'], href: '#openings' }, { id: 'C', title: 'Play', min: 30, steps: ['x'], href: '#trim' }] }))")
    out('C1 the training days in their calendar [Google with the days, a file too]', _js(pg, "(b => b ? [/BYDAY%3DMO%2CWE%2CSA/.test(b.querySelector('a').href), !!b.querySelector('[data-lc148-ics]')] : null)(document.querySelector('[data-lc148-cal]'))")); c.close()
    # 9.135.0: the one banner only stands on the start page; here its words are read on the page of the older arrangement
    c, pg = page('guide', '#kgames', FREE + "; localStorage.setItem('lc189-off', '1'); localStorage.setItem('lc19-sw', JSON.stringify({ on: true, level: 1 })); localStorage.setItem('lc42-onb', JSON.stringify({ step: 'tease', user: 'anna', site: 'chesscom', m: { idx: 1, fin: true, list: [{ fen: 'x', no: 5 }] } }))")
    out('C2 nobody who just went through a game is asked to analyse a first game', _js(pg, "(b => b ? [/Analyse my first game/.test(b.innerText), /Claim Level 2/.test(b.innerText)] : null)(document.querySelector('#lc88'))")); c.close()
    # ---------- A. the new address ----------
    c, pg = page('pack', '#home', FREE); mv = pg.evaluate("LC176._t.pack({ 'lc-hub-v2': JSON.stringify({ v: 2, onboarded: true, settings: { sound: false, board: false, autoVault: true }, profile: { elo: 1234, name: 'Carry' }, access: { tier: 'free' } }), 'lc-r9131': '{\"a\":1}', 'lc26-auth': 'NEVER' })"); c.close()
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9131-arrive'); pg.route(SB + '/**', sbm); pg.on('dialog', lambda d: d.accept()); pg.goto(BASE + '/version.json'); pg.evaluate("localStorage.removeItem('lc-hub-v2'); localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false }))")
    pg.goto(BASE + '/app.html?lc140=0&lc153=0#move=' + mv); pg.wait_for_timeout(5200)
    out('A1 the progress is there on the new address [rating, the rest, never a sign-in, a clean address]', _js(pg, "[/1234/.test(localStorage.getItem('lc-hub-v2')), localStorage.getItem('lc-r9131') === '{\"a\":1}', localStorage.getItem('lc26-auth'), /move=/.test(location.href)]")); c.close()
    out('B9 build [inline equal, wired]', [all(open(_os.path.join(_R, 'lc%s.js' % n), encoding='utf-8').read().strip() in open(_os.path.join(_R, 'app.html'), encoding='utf-8').read() for n in ('172', '173', '174', '175', '176')), all(('LC%s.init' % n) in open(_os.path.join(_R, 'app.html'), encoding='utf-8').read() for n in ('172', '173', '174', '175', '176'))])
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs)); [print(e) for e in errs[:12]]
