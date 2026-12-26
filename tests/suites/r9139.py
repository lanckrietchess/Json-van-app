# r9139 (9.137.0, LC191): the offer. Real Chromium; Supabase and Stripe are stand-ins (the ones of r9135).
#  F. a fair price: somebody in India sees his price, why, and pays exactly that; somebody in Germany sees the normal price; the year follows.
#  P. Manage subscription: pause (how long, what stays, back earlier), during a pause nothing is sold; all the money back (the amount, once more yes, why).
#  G. give a month, get a month: the card on Refer a Friend, the link on the own address.
#  C. /compare: the honest page. N. nothing sideways on a small phone; the four modules are the ones in app.html.
SRC9 = open(REPO + '/tests/suites/r9135.py', encoding='utf-8').read(); exec(SRC9.split('with sync_playwright() as p:')[0].replace("'r9135-'", "'r9139-'"))
_sbx9 = sbx; T0 = int(time.time() * 1000); DAY = 864e5; ISO = lambda ms: time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(ms / 1000)); ST = {}
def reset(**k): ST.clear(); ST.update({'land': '', 'why': 'ok', 'after': None, 'paused': None, 'sub': {}, 'gone': False, 'fail': ''}); ST.update(k)
def sub(): return dict({'id': 'sub_1', 'trial': False, 'stopping': False, 'end': T0 + 18 * DAY, 'next_cents': 3900, 'cents': 3900, 'every': 'month', 'paused': 0, 'can_pause': 120, 'refund_until': T0 + 9 * DAY, 'refund_cents': 999}, **ST['sub'])
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS':
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        if fn == 'lc155_state':
            o = {'why': ST['why'], 'newyear': True, 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 999, 'ends_at': ISO(T0 + 9 * DAY), 'trial_ok': False, 'trial_days': 7}
            if ST['land']: o.update({'std_cents': 1349, 'month_cents': 699, 'first_cents': 349, 'fair': {'c': ST['land'], 'f': 0.35, 'sig': 'a1b2c3d4e5f6a7b8c9d0e1f2', 'first_full': 999, 'std_full': 3900}})
            return Q(r, {'ok': True, 'now': ISO(T0), 'signed_in': FLIP['signed'], 'after': ST['after'], 'paused': ST['paused'], 'friend': False, 'founding_left': 97, 'offer': o, 'counts': {'games': 6208, 'positions': 24998}, 'extra': [], 'gw': {'on': False}})
        if fn == 'mysub':
            SENT.append([fn, a]); op = a.get('op') or 'get'
            if ST['fail'] and op == ST['fail'][0]: return Q(r, {'ok': False, 'reason': ST['fail'][1]}, 409)
            if op == 'pause': ST['sub'] = {'paused': T0 + a['weeks'] * 7 * DAY, 'can_pause': 0, 'end': T0 + (a['weeks'] * 7 + 18) * DAY}; ST['paused'] = {'until': ISO(ST['sub']['paused']), 'since': ISO(T0), 'left_days': 18}; ST['why'] = 'already_member'
            if op == 'unpause': ST['sub'] = {}; ST['paused'] = None
            if op == 'refund': ST['gone'] = True; return Q(r, {'ok': True, 'refunded_cents': 999})
            return Q(r, {'ok': True, 'subs': [] if ST['gone'] else [sub()], 'sub': sub()})
        if fn == 'newyear-year': SENT.append([fn, a]); return Q(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/year'})
        if fn == 'lc75_my_refcode': return Q(r, {'ok': True, 'code': 'kab12cd', 'invited': 4, 'rewards': 0, 'months': 2})
    return _sbx9(r)
HUB = {'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Asha', 'chesscom': 'asha_k'}}), 'lc90-seen': '1', 'lc19-sw': _json.dumps({'on': False, 'level': 5, 'done': True}), 'lc129-seen': '1'}
SIGN = OLD + "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'y', refresh_token: '', exp: Date.now() + 36e5, email: 'asha@x.be' }))"
PRO = "localStorage.setItem('lc-license', JSON.stringify({ key: 'LC-ABCD-EFGH-JKLM', tier: 'vault', at: Date.now() }));"
def until(pg, js, ms=15000):
    try: pg.wait_for_function('() => { try { return !!(' + js + '); } catch (e) { return false; } }', timeout=ms); return True
    except Exception: print('  waited for nothing: ' + js[:120]); return False
def app(br, tag, route, w=390, h=844, signed=True, pro=False, **k):
    reset(**k); FLIP['signed'] = signed; del SENT[:]; c, pg = page(br, tag, w=w, h=h, ls=dict(HUB), pre=SIGN if signed else OLD)
    pg.goto(APP + route, wait_until='commit'); until(pg, "typeof LC155 !== 'undefined' && LC155.state() && document.querySelector('#view').children.length > 0", 60000)
    if pro: pg.evaluate("App.isPro = () => true; undefined")
    return c, pg
TX = lambda s: "((document.querySelector('%s') || {}).innerText || '').replace(/\\s+/g, ' ').trim()" % s
VISB = "[...document.querySelectorAll('.lc155-msheet [data-lc155-sub] .btn-row')][0]"
sent = lambda fn: [x[1] for x in SENT if x[0] == fn]
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- F. a fair price ----------
    c, pg = app(br, 'india', '#new-year', land='IN'); until(pg, "/3\\.49/.test(document.querySelector('#view').innerText)"); pg.wait_for_timeout(700); t = pg.evaluate(TX('#view'))
    out('F1 India [the price, then the price, the normal one is not used, why]', ['€3.49' in t, '€13.49' in t, '€9.99' in t, pg.evaluate(TX('.lc155-fair'))]); pg.screenshot(path=SHOTS + '/r9139-india.png')
    pg.evaluate("(() => { const b = document.querySelector('#view [data-lc155-tick], #view input[type=checkbox]'); if (b && !b.checked) b.click(); })()"); pg.wait_for_timeout(200); w = pg.evaluate(TX('[data-lc155-words]'))
    pg.evaluate("document.querySelector('#view [data-lc155-pay], #view [data-lc155-go]').click()"); pg.wait_for_timeout(1500); s = (sent('newyear') or [{}])[-1]
    out('F2 the words he agrees to and what is sent [both prices in the words, the prices, the country with its signature]', ['3.49' in w and '13.49' in w, s.get('first_cents'), s.get('std_cents'), s.get('fair')]); c.close()
    c, pg = app(br, 'germany', '#new-year'); until(pg, "/9\\.99/.test(document.querySelector('#view').innerText)"); out('F3 Germany: the normal price, not a word about it', [pg.evaluate("/€9\\.99/.test(document.querySelector('#view').innerText)"), pg.evaluate("!!document.querySelector('.lc155-fair')")]); c.close()
    AFTER = {'due': True, 'can_year': True, 'ends_at': ISO(T0 + 2 * DAY), 'left': 97, 'every': 'month', 'cents': 1349}
    c, pg = app(br, 'year', '#account', land='IN', why='already_member', after=AFTER, pro=True); pg.evaluate("LC155.openAfter && LC155.openAfter(true); undefined"); pg.wait_for_timeout(1200)
    y = pg.evaluate("LC155._t.yearHTML ? LC155._t.yearHTML() : ''"); out('F4 the year follows the country [69.99 instead of 199.50]', ['€69.99' in y, '199.50' in y]); c.close()
    # ---------- P. pause and all the money back ----------
    MS = '.lc155-msheet'
    c, pg = app(br, 'manage', '#account', why='already_member', pro=True); pg.evaluate("LC155.manage(); undefined"); until(pg, "document.querySelector('.lc155-msheet [data-lc155-sub]')")
    out('P1 Manage subscription [the choices]', pg.evaluate("[...%s.querySelectorAll('button')].map(b => b.innerText.trim()).join()" % VISB)); pg.screenshot(path=SHOTS + '/r9139-manage.png')
    pg.locator(MS + ' [data-lc155-ms=askpause]').first.click(); pg.wait_for_timeout(200)
    out('P2 a pause says what happens first [closes, no payment, the days stay, how long]', pg.evaluate("(e => [e.checkVisibility(), /Pro closes and nothing is charged/.test(e.innerText), /days you paid for stay yours/.test(e.innerText), [...e.querySelectorAll('button')].map(b => b.innerText.trim()).join()])(document.querySelector('[data-lc155-pause]'))")); pg.screenshot(path=SHOTS + '/r9139-pause.png')
    pg.locator(MS + ' [data-w="4"]').click(); until(pg, "/Paused until/.test(%s)" % TX(MS)); pg.evaluate("App.isPro = () => false; undefined")
    out('P3 paused [sent, the page says until when and when the next payment is, one button to go on]', [[{k: x.get(k) for k in ('op', 'id', 'weeks')} for x in sent('mysub') if x.get('op') == 'pause'], pg.evaluate("/Paused until .+Nothing is charged.+next payment is on/.test(%s)" % TX(MS)), pg.evaluate("[...%s.querySelectorAll('button')].map(b => b.innerText.trim()).join()" % VISB)])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(900); pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(2500); unfold(pg)
    out('P4 during a pause the account says it, and nothing is sold [until when, the days, what the offer thinks]', pg.evaluate("[/Paused until/.test(document.querySelector('#view').innerText), /18 days of Pro/.test(document.querySelector('#view').innerText), LC173._t.kindOf(LC155.state().offer, false)]")); pg.screenshot(path=SHOTS + '/r9139-paused.png')
    pg.evaluate("LC155.manage(); undefined"); until(pg, "document.querySelector('.lc155-msheet [data-lc155-ms=unpause]')"); pg.locator(MS + ' [data-lc155-ms=unpause]').click(); until(pg, "!/Paused until/.test(%s)" % TX(MS))
    out('P5 going on earlier [sent, back to the normal choices]', [[x.get('op') for x in sent('mysub') if x.get('op') not in (None, 'get')], pg.evaluate("!!document.querySelector('.lc155-msheet [data-lc155-ms=askpause]')")])
    pg.locator(MS + ' [data-lc155-ms=askmoney]').click(); pg.wait_for_timeout(200); a = pg.evaluate("(e => [e.checkVisibility(), /You get €9\\.99 back/.test(e.innerText), /Pro stops now/.test(e.innerText), document.querySelector('[data-lc155-pause]').checkVisibility()])(document.querySelector('[data-lc155-money]'))"); n = len([x for x in sent('mysub') if x.get('op') == 'refund'])
    out('P6 all the money back asks once more [shown, the amount, what stops, the pause block is closed, nothing sent yet]', a + [n]); pg.screenshot(path=SHOTS + '/r9139-money.png')
    pg.fill('[data-lc155-why]', 'No time to train'); pg.locator(MS + ' [data-lc155-ms=refund]').click(); until(pg, "/on its way back/.test(%s)" % TX(MS))
    out('P7 done [sent with the second yes and the reason, what they read]', [[{k: x.get(k) for k in ('confirm', 'reason', 'id')} for x in sent('mysub') if x.get('op') == 'refund'], pg.evaluate("/€9\\.99 is on its way back to your card/.test(%s)" % TX(MS))]); c.close()
    c, pg = app(br, 'old', '#account', why='already_member', pro=True, sub={'refund_until': 0, 'refund_cents': 0, 'can_pause': 20}, fail=['pause', 'paused_enough']); pg.evaluate("LC155.manage(); undefined"); until(pg, "document.querySelector('.lc155-msheet [data-lc155-sub]')")
    a = pg.evaluate("[!!document.querySelector('[data-lc155-ms=askmoney]'), [...document.querySelectorAll('[data-lc155-pause] [data-w]')].map(b => b.innerText.trim()).join()]"); pg.locator(MS + ' [data-lc155-ms=askpause]').first.click(); pg.locator(MS + ' [data-w="2"]').click(); pg.wait_for_timeout(700)
    out('P8 after the 14 days, with twenty pause days left [no money-back button, only two weeks, a no in plain words]', a + [pg.evaluate("/paused 120 days this year already/.test(%s)" % TX('.lc155-msheet [data-lc155-err]'))])
    pg.locator(MS + ' [data-lc155-ms=ask]').first.click(); pg.wait_for_timeout(200); out('P9 cancelling offers the pause once, quietly', pg.evaluate("/Only no time right now\\? Pause it/.test(%s)" % TX('[data-lc155-sure]'))); c.close()
    # ---------- G. give a month ----------
    c, pg = app(br, 'refer', '#refer'); until(pg, "/Give a month/.test(document.querySelector('#view').innerText)"); pg.wait_for_timeout(500)
    out('G1 Refer a Friend [the title, the link on the own address, how many, no word about ten percent]', pg.evaluate("(t => [/You both get a month of Pro on top/.test(t), (document.querySelector('.lc75-link code') || {}).innerText, /4 joined through your link · 2 months of Pro earned/.test(t), /10 ?%/.test(t)])(document.querySelector('#view').innerText)")); pg.screenshot(path=SHOTS + '/r9139-refer.png'); c.close()
    # ---------- N. small phone, the build ----------
    sw = []; c, pg = app(br, 'small', '#new-year', w=320, h=640, land='IN'); until(pg, "/3\\.49/.test(document.querySelector('#view').innerText)")
    for rt in ('new-year', 'refer', 'account'):
        pg.evaluate("location.hash = '#%s'" % rt); pg.wait_for_timeout(1500); o = pg.evaluate(OVER)
        if o: sw.append([rt, o])
    ST.update({'why': 'already_member'}); pg.evaluate("LC155.manage(); undefined"); until(pg, "document.querySelector('.lc155-msheet [data-lc155-sub]')"); pg.locator(MS + ' [data-lc155-ms=askpause]').first.click(); pg.wait_for_timeout(300); o = pg.evaluate("(e => e.scrollWidth - e.clientWidth)(document.querySelector('.lc155-msheet'))")
    out('N1 nothing sideways on 320 px, also not in the sheet', [sw, o <= 1]); pg.screenshot(path=SHOTS + '/r9139-small.png'); c.close(); br.close()
html = open(REPO + '/app.html', encoding='utf-8').read()
def same(m): s_ = open(REPO + '/%s.js' % m, encoding='utf-8').read().strip(); i_ = html.index('/*@@module %s*/' % m); return html[i_:html.index('/*@@end %s*/' % m) + len('/*@@end %s*/' % m)] == s_
out('N2 app.html has the same four modules', [same(m) for m in ('lc73', 'lc75', 'lc155', 'lc173')])
real = [e for e in errs if 'Failed to load resource' not in e and 'net::ERR' not in e]
print('ERRORS', len(real)); [print('  ', e[:300]) for e in real[:8]]
