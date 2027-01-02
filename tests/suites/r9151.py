# r9151 (9.144.0, LC210): the link opens in the app, and the whole conversation stays there. Real Chromium with real taps; Supabase, Stripe and the chess sites are the stand-ins of r9145.
#  A. the first page: the menu of the app, the question, a tap on the menu, and back to the same question. B. in the app: the lesson, the no, their name, the review on the same page.
#  C. a later visit opens on the conversation. D. no account at Chess.com or Lichess. E. a question, and his answer while they are there. F. paying from the app, and back.
#  G. the schedule after a no: the free days first; five minutes a day for free; the day after. H. who does not see it: a member, another link, switched off. I. a computer.
SRCA = open(REPO + '/tests/suites/r9146.py', encoding='utf-8').read(); exec(SRCA[:SRCA.index('\nimport re, os\nwith sync_playwright() as p:')].replace("'r9146-'", "'r9151-'"))
import re
SRC13 = open(REPO + '/tests/suites/r9113.py', encoding='utf-8').read(); exec(next(l for l in SRC13.split('\n') if l.startswith('DEMO_PGN = ')))
NEW = {'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': False, 'settings': {}, 'profile': {}, 'access': {'tier': 'free'}})}
_sbxB = sbx
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS' and '/rpc/' in u and fn in ('lc148_sched_set', 'lc148_demo_game'):
        CALLS.append([fn, _json.loads(r.request.post_data or '{}')]); return Q(r, {'ok': True, 'days': []} if fn == 'lc148_sched_set' else {'ok': True, 'id': 'g77', 'pgn': DEMO_PGN, 'color': 'w', 'rating': 1010, 'opening': 'Italian Game', 'date': '2024-03-01'})
    return _sbxB(r)
def app(br, tag, path='/start/ig', w=390, h=664, ls=None):
    ST['tok'] = False; ST['thread'] = []; CALLS.clear(); SENT.clear(); c, pg = page(br, tag, w=w, h=h, ls=dict(NEW, **(ls or {}))); c.add_init_script('window.__lcFast=true')
    pg.route(re.compile(re.escape(BASE) + r'/start([/?].*)?$'), lambda r: r.fulfill(status=200, content_type='text/html', body=LEARN)); pg.route(re.compile(re.escape(BASE) + r'/learn/[a-z]+([/?].*)?$'), lambda r: r.fulfill(status=200, content_type='text/html', body=LEARN))
    pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe</h1>')); pg.goto(BASE + path, wait_until='commit'); return c, pg
def frame(pg, t=15000):
    pg.wait_for_selector('#lc210 iframe', timeout=t, state='attached')
    for _ in range(100):
        g = [f for f in pg.frames if '/learn' in f.url]
        if g: return g[0]
        pg.wait_for_timeout(100)
LIKE = "s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\u2019/g, \"'\") : '' }"
ONLY = "() => [!!document.querySelector('.sheet-wrap'), !!document.querySelector('#lc159'), document.querySelectorAll('.lc30-ask').length]"
ASKS = '/start/ig?n=Priya&ig=priya.chess'; NO = lambda f: f.locator('#act .go.alt').click() if f.locator('#act .go.alt').count() else f.click('.opt [data-v=no]')
_tap = tap
def tap(pg, s, flip):   # the chat is a page of its own, or a frame in the app: then the taps land where the frame stands
    if not hasattr(pg, 'frame_element'): return _tap(pg, s, flip)
    top, e = pg.page, pg.frame_element().bounding_box(); w = top.viewport_size['width']
    class P: viewport_size = {'width': w}; evaluate = staticmethod(pg.evaluate); wait_for_timeout = staticmethod(pg.wait_for_timeout)
    P.touchscreen = type('T', (), {'tap': staticmethod(lambda x, y: top.touchscreen.tap(x + e['x'], y + e['y']))}); P.mouse = type('M', (), {'click': staticmethod(lambda x, y: top.mouse.click(x + e['x'], y + e['y']))}); _tap(P, s, flip)
def first(pg, n='4'): pg.wait_for_selector('.num [data-n]', timeout=15000); pg.click('.num [data-n="%s"]' % n); pg.wait_for_selector('.opt [data-v]', timeout=9000)
def intoapp(pg, k=4):   # a tap on the menu of the first page, then back to the chat inside the app
    pg.click('#ab a:nth-child(%d)' % k); pg.wait_for_url('**/app.html**', timeout=15000); pg.wait_for_selector('#lc210-chip', timeout=30000); pg.keyboard.press('Escape'); pg.evaluate("document.querySelector('#lc210-chip').click()"); return frame(pg)
def toask(f):   # number and trouble are given: the lesson, and the question what they want to do
    f.wait_for_selector(GO, timeout=15000); walk(f, 'think', upto=11); took(f); f.wait_for_selector('.st:last-child .num', timeout=9000); f.click('.num [data-n="7"]'); f.wait_for_selector('#act .go.alt, .opt [data-v=no]', timeout=9000); f.wait_for_timeout(300)
BACKD = """(d)=>{const M=d*864e5;for(const k of ['lc186','lc42-onb','lc126-inv','lc136-start','lc140','lc187','lc210','lc203-days']){try{let s=localStorage.getItem(k);if(!s)continue;s=s.replace(/\\b(1[78]\\d{11})\\b/g,(m)=>String(+m-M));localStorage.setItem(k,s)}catch(e){}}}"""
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= A. the first page =================
    c, pg = app(br, 'A', ASKS); pg.wait_for_selector('.num [data-n]', timeout=15000); pg.wait_for_timeout(400)
    out('A1 the menu of the app on top, the question under it, all ten numbers in sight [menu, welcome, in sight, no sideways scroll]', [pg.evaluate("[...document.querySelectorAll('#ab a')].map(a => a.innerText.trim()).filter(Boolean)"), T9(pg).startswith('Hey Priya, great you made it!'), pg.evaluate("[...document.querySelectorAll('.num [data-n]')].every(" + DOWN + ")"), pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9151-first.png')
    pg.click('.num [data-n="4"]'); pg.wait_for_selector('.opt [data-v]'); pg.click('#ab a:nth-child(4)'); pg.wait_for_url('**/app.html**', timeout=15000); pg.wait_for_selector('#lc210-chip', timeout=30000)
    try: pg.wait_for_function("(document.querySelector('#tabs [data-n5=ranked]')||{getAttribute(){}}).getAttribute('aria-expanded')==='true'", timeout=9000)
    except Exception: pass
    out('A2 a tap on "Ranked" opens that menu in the app, with one button back to the chat [open, button, nothing in front, the address is clean]', [pg.evaluate("document.querySelector('#tabs [data-n5=ranked]').getAttribute('aria-expanded')"), pg.inner_text('#lc210-chip').strip(), pg.evaluate(ONLY), 'menu=' in pg.url]); pg.screenshot(path=SHOTS + '/r9151-menu.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); pg.click('#lc210-chip'); f = frame(pg); f.wait_for_selector('.opt [data-v]', timeout=15000); pg.wait_for_timeout(500)
    out('A3 back in the chat, at the same question, under the menu of the app [the page, her number is known, the question, the menu stays above it, no second menu]', [pg.evaluate('location.hash'), 'You gave your chess a 4' in f.inner_text('body'), 'holds you back' in f.evaluate(LIKE, '.st:last-child'), pg.evaluate("(()=>{const t=document.querySelector('#topbar').getBoundingClientRect(),h=document.querySelector('#lc210').getBoundingClientRect();return Math.abs(t.bottom-h.top)<2&&h.width===innerWidth&&Math.abs(h.bottom-innerHeight)<2})()"), f.evaluate("(()=>{const a=document.querySelector('#ab');return !a||getComputedStyle(a).display==='none'})()")]); pg.screenshot(path=SHOTS + '/r9151-inapp.png')
    # ================= B. in the app =================
    f.click('.opt [data-v=think]'); toask(f); t = f.evaluate(LIKE, '.st:last-child')
    out('B1 the lesson and the question with the three ways, in the app [lifetime, the first month, not now; no sideways scroll, nothing in front]', [f.evaluate("[...document.querySelectorAll('.st:last-child .opt [data-v]')].map(x => x.textContent.replace(/\\u2019/g, \"'\"))"), f.evaluate(OVER), pg.evaluate(ONLY)]); pg.screenshot(path=SHOTS + '/r9151-ask.png')
    NO(f); f.wait_for_selector('.frm input#u', timeout=9000); t = f.evaluate(LIKE, '.st:last-child'); out('B2 a no is fine: the look at their own game, free [the words, one box]', ['last lost game' in t, f.locator('.frm input#u').count()])
    NAV = []; pg.on('request', lambda r: NAV.append(r.url) if r.is_navigation_request() and r.frame == pg.main_frame else None); f.fill('#u', 'anna_b'); f.click('.frm .go'); pg.wait_for_selector('.lc42-sheet [data-lc186-go]', timeout=90000); pg.wait_for_timeout(500)
    out('B3 the review of that game starts on the same page, without loading the app again [no new page, the chat is over, the conversation goes along, who she is]', [NAV, pg.evaluate('LC210.on()'), pg.evaluate("(JSON.parse(localStorage.getItem('lc126-inv'))||{}).t"), puts('u'), puts('answer')[:1]]); pg.screenshot(path=SHOTS + '/r9151-review.png')
    # ================= G. the schedule after a no =================
    pg.evaluate("document.querySelector('.lc42-sheet [data-lc186-go]').click()"); pg.wait_for_function(SHOWN, timeout=30000); pg.wait_for_timeout(1500); t = pg.evaluate("document.querySelector('[data-lc186]').innerText")
    out('G1 the schedule, and who said no sees the free days first [the schedule is there, today costs nothing]', [[x.replace('\t', ' ') for x in t.split('\n') if x.startswith(('Today', 'After that', 'Start'))][:4], pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9151-schedule.png')
    pg.evaluate("document.querySelector('[data-lc203-no]').click()"); pg.wait_for_selector('[data-lc203-why]', timeout=9000); pg.click('[data-lc203-why=money]'); pg.wait_for_selector('[data-lc203-free]', timeout=9000); pg.click('[data-lc203-free]'); pg.wait_for_selector('[data-lc203-days=all]', timeout=9000); pg.wait_for_timeout(300)
    out('G2 no money: train five minutes a day for free, and on which days [the ways]', [pg.evaluate("[...document.querySelectorAll('[data-lc203-days]')].map(x => x.innerText.split('\\n')[0].trim())")]); pg.screenshot(path=SHOTS + '/r9151-days.png')
    pg.click('[data-lc203-days=all]'); pg.wait_for_selector('[data-lc203-today]', timeout=9000); s5 = [x[1] for x in CALLS if x[0] == 'lc148_sched_set'][-1:]
    out('G3 every day: seven days, five minutes, and the message leads to the session', [s5 and len(s5[0]['p_days']), s5 and s5[0]['p_sessions'][0], s5 and s5[0]['p_on']])
    pg.click('[data-lc203-today]'); pg.wait_for_function("document.querySelector('#lc188-bar')", timeout=15000); pg.wait_for_timeout(800); out('G4 "Start my five minutes" starts one part of training [where, one part]', [pg.evaluate("location.hash"), 'of 3' not in pg.inner_text('#lc188-bar')]); pg.screenshot(path=SHOTS + '/r9151-five.png')
    st = pg.evaluate("JSON.stringify(Object.assign({}, localStorage))"); c.close()
    keep = {k: v for k, v in _json.loads(st).items()}; c, pg = app(br, 'G', '/app.html', ls=keep); pg.evaluate(BACKD, 1); pg.goto(BASE + '/app.html', wait_until='commit'); pg.wait_for_selector('[data-lc188-card]', timeout=30000); pg.wait_for_timeout(1500)
    out('G5 the next day the app opens on the five minutes of today [the page, the card, nothing in front, no old start page]', [pg.evaluate('location.hash'), 'Today · 5 minutes' in pg.inner_text('[data-lc188-card]'), pg.evaluate(ONLY), pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9151-day2.png')
    pg.evaluate("location.hash='#today'"); pg.wait_for_function("document.querySelector('#lc188-bar')", timeout=15000); out('G6 the button in the daily message (#today) starts the session', [pg.evaluate("!!document.querySelector('#lc188-bar')")]); c.close()
    # ================= C. a later visit =================
    c, pg = app(br, 'C', ASKS); first(pg); pg.goto(BASE + '/app.html?source=pwa', wait_until='commit'); f = frame(pg); f.wait_for_selector('.opt [data-v]', timeout=15000); pg.wait_for_function("typeof App !== 'undefined' && App.onboarded", timeout=30000); pg.wait_for_timeout(1500)
    out('C1 the app on the home screen opens on the unfinished chat [the page, the question, nothing in front, the app is really started]', [pg.evaluate('location.hash'), 'holds you back' in f.evaluate(LIKE, '.st:last-child'), pg.evaluate(ONLY), pg.evaluate('App.onboarded')])
    pg.goto(BASE + '/app.html#openings', wait_until='commit'); pg.wait_for_selector('#lc210-chip', timeout=30000); pg.wait_for_timeout(1200); out('C2 a page of the app opens that page, with the way back [the page, the chat is not over it, the button, nothing in front]', [pg.evaluate('location.hash'), pg.evaluate('LC210.up()'), pg.locator('#lc210-chip').count(), pg.evaluate(ONLY)])
    pg.goto(BASE + '/start/ig', wait_until='commit'); pg.wait_for_selector('.opt [data-v]', timeout=15000); out('C3 the link once more: the same question, not the first one', ['holds you back' in T9(pg), pg.locator('.num [data-n]').count()])
    # ================= D. no account =================
    pg.click('.opt [data-v=think]'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); toask(pg); NO(pg); pg.wait_for_selector('.frm input#u', timeout=9000); pg.click('.frm [data-no]'); pg.wait_for_selector('.opt [data-v]', timeout=9000); pg.wait_for_timeout(300)
    out('D1 no account: about how strong are you [the question, the choices]', [T9(pg).split('\n')[0][:120], pg.evaluate("[...document.querySelectorAll('.st:last-child .opt [data-v]')].map(x => x.innerText.trim())")]); pg.screenshot(path=SHOTS + '/r9151-noaccount.png')
    NAV = []; pg.on('request', lambda r: NAV.append(r.url) if r.is_navigation_request() and r.frame == pg.main_frame else None); pg.locator('.st:last-child .opt [data-v]').nth(1).click(); pg.wait_for_url('**/app.html**', timeout=15000); u = NAV[-1]; pg.wait_for_selector('.lc42-sheet', timeout=60000); pg.wait_for_timeout(2500)
    out('D2 and one of his own lost games opens, without another question [the address, asked near her rating, no username box, the game]', [bool(re.search(r'demo=\d+', u)), 'inv=' in u, [x[1].get('p_rating') for x in CALLS if x[0] == 'lc148_demo_game'][:1], pg.locator('#lc159 input').count(), pg.inner_text('.lc42-sheet').replace('\n', ' ')[:160]]); pg.screenshot(path=SHOTS + '/r9151-demo.png'); c.close()
    # ================= E. a question, and his answer =================
    c, pg = app(br, 'E', ASKS); first(pg); f = intoapp(pg); f.wait_for_selector('.opt [data-v]', timeout=15000); f.click('.opt [data-v=think]'); toask(f); ST['thread'] = []; f.click('.opt [data-v=life]'); f.wait_for_selector('#act [data-q]', timeout=9000); f.wait_for_timeout(300); pg.screenshot(path=SHOTS + '/r9151-offer.png')
    f.click('#act [data-q]'); f.fill('#qq', 'Is this also for beginners?'); f.click('[data-ask] .go'); pg.wait_for_timeout(600); q = [x[1] for x in CALLS if x[0] == 'lc129_say']
    out('E1 a question goes to his DM, and it says where the answer comes [sent, the words]', [q and q[0]['p_text'], 'I answer you myself' in f.evaluate(LIKE, '.st:last-child') or 'answer you myself' in f.inner_text('body')])
    ST['thread'] = [{'id': 90, 'owner': False, 'kind': 'chat', 'body': 'Is this also for beginners?', 'cta': None, 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}, {'id': 91, 'owner': True, 'kind': 'owner', 'body': 'Yes, half of them started under 800.', 'cta': None, 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 2))}]
    try: f.wait_for_function("document.body.innerText.includes('half of them started under 800')", timeout=45000); hit = True
    except Exception: hit = False
    out('E2 his answer comes into the chat while they are there, once', [hit, f.evaluate("(document.body.innerText.match(/half of them started under 800/g)||[]).length")]); pg.screenshot(path=SHOTS + '/r9151-answer.png')
    # ================= F. paying =================
    pg.evaluate("window.__same = 1"); f.fill('[name=mail]', 'priya@example.com'); f.check('[name=ok] >> nth=0'); f.locator('#act .go').first.click(); pg.wait_for_url('**checkout.stripe.com**', timeout=15000); n = [x[1] for x in SENT if x[0] == 'lifetime']
    out('F1 lifetime access, paid from the app: the payment page in the whole window [there, the address, the price she saw]', ['checkout.stripe.com' in pg.url, n and n[0]['guest_email'], n and n[0]['cents']])
    pg.goto(BASE + '/start?back=1', wait_until='commit'); pg.wait_for_selector('form.of', timeout=15000); pg.wait_for_timeout(300); out('F2 back without paying: the same place, nothing lost [the words, the offer, her address]', ["didn't pay anything" in T9(pg), 'for lifetime' in T9(pg).lower() or '€200' in T9(pg), pg.input_value('[name=mail]')]); c.close()
    # ================= H. who does not see it =================
    c, pg = app(br, 'H', ASKS); first(pg); ls = pg.evaluate("JSON.stringify(Object.assign({}, localStorage))"); c.close(); keep = _json.loads(ls)
    c, pg = app(br, 'H2', '/app.html?u=anna_b&site=chesscom&src=ig', ls=keep); pg.wait_for_function("typeof LC210 !== 'undefined' && typeof LC140 !== 'undefined'", timeout=30000); pg.wait_for_timeout(1500); out('H1 a link with a name goes first: no chat over it', [pg.evaluate('LC210.on()'), pg.locator('#lc210').count()]); c.close()
    mem = dict(keep); mem['lc-hub-v2'] = _json.dumps({'v': 2, 'onboarded': True, 'settings': {}, 'profile': {}, 'access': {'tier': 'pro'}}); c, pg = app(br, 'H3', '/app.html', ls=mem); pg.wait_for_function("typeof LC210 !== 'undefined'", timeout=30000); pg.wait_for_timeout(1500); out('H2 a member opens the app', [pg.evaluate('LC210.on()'), pg.locator('#lc210').count()]); c.close()
    c, pg = app(br, 'H4', '/app.html?lc210=0', ls=keep); pg.wait_for_function("typeof LC210 !== 'undefined'", timeout=30000); pg.wait_for_timeout(1000); out('H3 ?lc210=0 switches it off', [pg.evaluate('LC210.on()'), pg.locator('#lc210').count()]); c.close()
    # ================= I. a computer =================
    c, pg = app(br, 'I', ASKS, w=1280, h=800); pg.wait_for_selector('.num [data-n]', timeout=15000); pg.wait_for_timeout(300); pg.screenshot(path=SHOTS + '/r9151-wide.png'); first(pg); f = intoapp(pg); f.wait_for_selector('.opt [data-v]', timeout=15000); pg.wait_for_timeout(800)
    out('I1 a computer: the chat under the menu, in the app too [no sideways scroll, under the menu]', [pg.evaluate(OVER), f.evaluate(OVER), pg.evaluate("Math.abs(document.querySelector('#topbar').getBoundingClientRect().bottom-document.querySelector('#lc210').getBoundingClientRect().top)<2")]); pg.screenshot(path=SHOTS + '/r9151-wide-app.png'); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
