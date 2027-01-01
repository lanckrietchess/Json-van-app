# r9150 (9.143.0, LC209): the tools of Kyenzo and his partners live in owner.js. Real Chromium, Supabase is a stand-in (the one of r9114).
#  A. a player never downloads it and misses nothing. B. the owner has it before the app starts, a remembered device asks for it early. C. he signs in on a new device: it comes then.
#  D. a partner. E. #smm opened by somebody the device does not know. F. the file does not come: the app works, the Studio says so and tries again. G. the sizes.
import gzip, re
OWNDEV = False   # the harness leaves the device unknown
SRC = open(REPO + '/tests/suites/r9114.py', encoding='utf-8').read(); exec(SRC[:SRC.index('\nwith sync_playwright() as p:')].replace("'r9114-'", "'r9150-'"))
_sb50 = sb; WHO = {'partner': None}
def sb(r):
    if r.request.url.endswith('/rest/v1/rpc/lc151_me') and WHO['partner']: return J(r, {'ok': True, 'partner': WHO['partner'], 'student_of': None})
    return _sb50(r)
ASK = []
_page50 = page
def page(br, tag, url, pre, w=1280, h=900, studio=False, block=None):
    ASK[:] = []; kw = {'service_workers': 'block'} if block is not None else {}; c = mkctx(br, w, h, True, **kw) if not studio else mkctx(br, w, h, **kw)
    if studio: c.grant_permissions(['camera', 'microphone'], origin=BASE)
    pg = c.new_page(); watch(pg, 'r9150-' + tag); pg.route(SB + '/**', sb); pg.on('request', lambda q: ASK.append(q.url) if '/owner.js' in q.url else None)
    if block is not None: pg.route('**/owner.js*', lambda r: r.abort() if block['on'] else r.continue_())
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_function("typeof LC209 !== 'undefined' && document.getElementById('view') && document.getElementById('view').children.length > 0", timeout=60000); pg.wait_for_timeout(2500); return c, pg
THERE = "[typeof LC79, typeof LC122, typeof LC150, typeof LC202, typeof LC206, typeof LC208, typeof window.LanckrietStudio].map(x => x === 'undefined' ? 0 : 1).join('')"
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # ================= A. a player =================
    c, pg = page(br, 'player', APP + '#home', MEMBER, 390, 844)
    out('A1 a player: nothing of the tools [there, asked, remembered]', [pg.evaluate(THERE), len(ASK), pg.evaluate("localStorage.getItem('lc-own')")])
    seen = []
    for r in ('openings', 'trim', 'system', 'community', 'upgrades', 'endgame', 'account', 'dm'):
        pg.evaluate("location.hash = '#%s'" % r); pg.wait_for_timeout(900); seen.append(pg.evaluate("document.getElementById('view').innerText.trim().length > 40"))
    out('A2 eight pages draw, still nothing asked', [all(seen), len(ASK), pg.evaluate("typeof LC79T")])
    pg.evaluate("location.hash = '#studio'"); pg.wait_for_timeout(1200); out('A3 #studio is closed for a player, without a download', ['Opening your tools' in pg.inner_text('#view'), len(ASK)]); c.close()
    c, pg = page(br, 'guest', APP + '#home', None, 390, 844); out('A4 a guest too', [pg.evaluate(THERE), len(ASK)]); c.close()
    # ================= B. the owner =================
    c, pg = page(br, 'owner', APP + '#home', OWNER, 1440, 900, True)
    out('B1 the owner: everything is there when the app starts [there, asked once, its release, remembered]', [pg.evaluate(THERE), len(ASK), pg.evaluate("window.__lcOwnerV === CONFIG.version"), pg.evaluate("+localStorage.getItem('lc-own') > 0")])
    out('B2 and started once: the Social Media Manager and the Content Studio have their pages', pg.evaluate("[MOUNT.smm.toString().length > 30 && !/wait\\(/.test(MOUNT.smm.toString()), !!LC26.levels.__lc122, Nav5._t.BIZ.sections[0].items.filter(x => x.href === '#smm').length]"))
    pg.evaluate("location.hash = '#studio'"); pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    out('B3 the Studio opens with its menu', [st(pg, "return R.querySelectorAll('#lc79-menu button').length > 10"), st(pg, "return !!R.getElementById('lc54-rec')")]); pg.screenshot(path=SHOTS + '/r9150-studio.png')
    pg.evaluate("location.hash = '#smm'"); pg.wait_for_timeout(2500); out('B4 the Social Media Manager', [pg.evaluate("!!document.querySelector('[class*=lc122]')"), 'Opening your tools' in pg.inner_text('#view')])
    ASK[:] = []; pg.goto(BASE + '/version.json'); pg.goto(APP + '#home'); pg.wait_for_function("typeof LC79 !== 'undefined'", timeout=40000); pg.wait_for_timeout(1500)
    out('B5 the next visit asks for it in the head, before the app itself [the early line, one address]', [pg.evaluate("document.querySelectorAll('link[rel=preload][href^=\"owner.js?v=\"]').length"), len(set(ASK))]); c.close()
    # ================= C. signs in later =================
    c, pg = page(br, 'late', APP + '#home', None, 1280, 900); a = [pg.evaluate(THERE), len(ASK)]
    pg.evaluate("(() => { localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' })); window.dispatchEvent(new CustomEvent('lc39-signed-in', { detail: {} })); render(); })()")
    try: pg.wait_for_function("typeof LC79 !== 'undefined' && typeof LC122 !== 'undefined'", timeout=20000)
    except Exception: pass
    pg.wait_for_timeout(1500); out('C1 he signs in on a new device [before, after, asked]', [a, pg.evaluate(THERE), len(ASK)])
    pg.evaluate("location.hash = '#studio'"); pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    out('C2 and the Studio works in the same visit [record button, the menu, the Content strip]', [st(pg, "return !!R.getElementById('lc54-rec')"), st(pg, "return R.querySelectorAll('#lc79-menu button').length > 10"), pg.evaluate("!!document.getElementById('lc150-strip')")])
    pg.evaluate("location.hash = '#content-studio'"); pg.wait_for_timeout(2500); out('C3 the Content Studio too', [pg.evaluate("!!document.querySelector('[data-lc150-page]')")]); c.close()
    # ================= D. a partner =================
    WHO['partner'] = {'slug': 'pete', 'name': 'Pete', 'share_pct': 50}
    c, pg = page(br, 'partner', APP + '#home', MEMBER.replace('anna@x.be', 'coach.pete@x.be'), 390, 844, True)
    try: pg.wait_for_function("typeof LC79 !== 'undefined'", timeout=25000)
    except Exception: pass
    pg.evaluate("location.hash = '#studio'")
    try: pg.wait_for_function("!!(" + _SR + ")", timeout=40000)
    except Exception: pass
    pg.wait_for_timeout(2000); out('D1 a partner: as soon as the server says who he is [there, asked, the Studio, remembered]', [pg.evaluate(THERE), len(set(ASK)), pg.evaluate("!!(" + _SR + ")"), pg.evaluate("+localStorage.getItem('lc-own') > 0")]); c.close(); WHO['partner'] = None
    # ================= E. an address of the tools =================
    c, pg = page(br, 'smm', APP + '#smm', MEMBER, 390, 844); pg.wait_for_timeout(3000)
    out('E1 #smm opened by a member: the real page answers, not an empty one [asked, still waiting, what LC122 says with this stand-in, overflow]', [len(ASK), pg.evaluate(HAS('[data-lc209-wait]')), pg.inner_text('#view').strip(), pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9150-smm.png'); c.close()
    # ================= F. it does not come =================
    B = {'on': True}; c, pg = page(br, 'gone', APP + '#home', OWNER, 390, 844, True, block=B)
    out('F1 no file: the app itself works [there, home drawn]', [pg.evaluate(THERE), pg.evaluate("document.getElementById('view').innerText.trim().length > 40")])
    pg.evaluate("location.hash = '#studio'"); pg.wait_for_timeout(2500); out('F2 the Studio says so, with a button', [re.sub(r'\s+', ' ', pg.evaluate(TXT('[data-lc209-wait]')))]); pg.screenshot(path=SHOTS + '/r9150-gone.png')
    B['on'] = False; pg.click('[data-lc209-again]')
    try: pg.wait_for_function("!!(" + _SR + ")", timeout=40000)
    except Exception: pass
    out('F3 Try again brings it', [pg.evaluate("!!(" + _SR + ")"), pg.evaluate(THERE)]); c.close()
    br.close()
# ================= G. the sizes =================
gz = lambda f: len(gzip.compress(open(REPO + '/' + f, 'rb').read(), 6)) / 1024
a, o = gz('app.html'), gz('owner.js'); print('sizes', round(a), round(o)); out('G1 the app a player downloads is a good deal smaller [the tools are more than a tenth of it]', [o > a * .1])
errs[:] = [e for e in errs if not ('gone' in e and 'ERR_FAILED' in e)]   # the file that we took away on purpose
print('ERRORS', len(errs)); [print('  ', e) for e in errs[:12]]
