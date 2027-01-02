# r9145 (9.139.0, LC203): one link for everybody, /start. Real Chromium with real taps; Supabase, Stripe and the chess sites are stand-ins (the ones of r9137).
#  S. the road: a number, what holds you back, the lesson, where they want to be, the question about the investment, the first month on the page, paying (nothing is
#     sent without an address or the tick), back from the payment page, "Not today", the username, and the app goes on without asking anything twice.
#  O. their own words go to Kyenzo's DM and pick the lesson that fits. R. a reload goes on. Q. what the question asks for in every price. K. people who know the app.
#  L. the doors: the home page starts with the same question, links that only say where they stood, his short links. B. nothing lies over the page with the price.
#  W. the owner: his link per place, the numbers, their own words and the answer. M. a member: the number again after some weeks, and the year.
SRC9 = open(REPO + '/tests/suites/r9137.py', encoding='utf-8').read(); exec(SRC9[:SRC9.index('\nwith sync_playwright() as p:')].replace("'r9137-'", "'r9145-'"))
_sbx9 = sbx; ST = {'token': 'TOKstart0001', 'kind': '', 'ny': True, 'fair': None, 'thread': [], 'mine': None, 'marks': []}; LEARN = open(REPO + '/learn.html', encoding='utf-8').read()
ADMIN9 = {'ok': True, 'days': 30, 'rows': [{'src': 'all', 'opened': 40, 'score': 30, 'struggle': 28, 'done': 15, 'ask': 14, 'yes': 8, 'offer': 8, 'pay': 4, 'review': 7, 'seen': 5, 'paid': 2, 'avg': 4.6}, {'src': 'ig', 'opened': 25, 'score': 20, 'struggle': 19, 'done': 11, 'ask': 10, 'yes': 6, 'offer': 6, 'pay': 3, 'review': 5, 'seen': 4, 'paid': 2, 'avg': 4.4}],
  'why': {'think': 12, 'time': 9, 'other': 3}, 'words': [{'id': 17, 'token': 'TOKwords0001', 'who': 'Bob', 'handle': 'bob.chess', 'reach': '', 'src': 'ig', 'words': 'I tilt after a loss', 'at': '2026-12-30T10:00:00Z', 'score': 3, 'answered': False}],
  'last': [{'id': 18, 'token': 'TOKlast00001', 'who': 'Priya', 'handle': '', 'src': 'ig', 'at': '2026-12-30T11:00:00Z', 'score': 4, 'goal': 7, 'struggle': 'think', 'kind': 'think', 'done': True, 'result': '3 of 3, first try', 'answer': 'yes', 'offer': True, 'pay': True, 'back': False, 'review': False, 'paid': True}]}
ago9 = lambda d: time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() - d * 86400))
MO9 = {'span': {'kind': 'month', 'start': ago9(21), 'end': ago9(-9), 'first': True}, 'goal': 'blunder', 'done': {'1a': '2026-12-10'}, 'base': None, 'cur': None}; AF9 = {'v': None}
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS':
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        if fn.startswith('lc203_') or fn in ('lc129_say', 'lc129_owner_say') or (fn == 'lc129_thread' and ST['thread']): CALLS.append([fn, a])
        if fn == 'lc203_put': b = a.get('p') or {}; ST['tok'] = ST.get('tok') or bool(b.get('struggle')); return Q(r, {'ok': True, 'id': 'st-1', 'token': ST['token'] if ST['tok'] else None, 'name': '', 'kind': ST['kind'] if b.get('words') else ''})
        if fn == 'lc73_link_open': return Q(r, {'ok': True, 'dest': '/', 'fill': 'any', 'fill_dest': 'review', 'platform': 'instagram'})
        if fn == 'lc174_get': return Q(r, dict(MO9, ok=True))
        if fn == 'lc155_follow': return Q(r, {'ok': True})
        if fn == 'lc203_admin': return Q(r, ADMIN9)
        if fn == 'lc129_owner_say': return Q(r, {'ok': True, 'to': 'guest'})
        if fn == 'lc203_mine': return Q(r, {'ok': True, 'first': ST['mine'], 'marks': ST['marks']})
        if fn == 'lc203_mark': ST['marks'] = [{'day': '2027-01-20', 'score': a.get('p_score')}]; return Q(r, {'ok': True, 'first': ST['mine'], 'marks': ST['marks']})
        if fn == 'lc129_thread' and ST['thread']: return Q(r, {'ok': True, 'claimed': False, 'messages': ST['thread']})
        if fn == 'lc155_state' and AF9['v']: return Q(r, {'ok': True, 'now': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'signed_in': True, 'after': AF9['v'], 'founding_left': 97, 'offer': dict(offer(), why='used'), 'counts': {'games': 6208, 'positions': 24998, 'mg_games': 5078, 'eg_games': 575, 'op_games': 2992}, 'extra': [], 'gw': {'on': False}})
        if fn == 'lc155_state' and '/rpc/' in u and (not ST['ny'] or ST['fair']):
            o = dict(offer()); f = ST['fair']
            if not ST['ny']: o.update(newyear=False, first_cents=1999)
            if f: o.update(fair={'c': 'IN', 'f': .35, 'sig': 'x'}, first_cents=349 if ST['ny'] else 699, month_cents=699, std_cents=1349)
            return Q(r, {'ok': True, 'now': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'signed_in': False, 'after': None, 'offer': o})
    return _sbx9(r)
def start(br, tag, path='/start/ig', w=390, h=664, ls=None, slow=False):
    ST['tok'] = False; CALLS.clear(); SENT.clear(); c, pg = page(br, tag, w=w, h=h, ls=ls or {'x': '1'})
    if not slow: c.add_init_script('window.__lcFast=true')
    pg.route(re.compile(re.escape(BASE) + r'/start([/?].*)?$'), lambda r: r.fulfill(status=200, content_type='text/html', body=LEARN)); pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe</h1>'))
    pg.goto(BASE + path, wait_until='commit'); return c, pg
puts = lambda k: [c[1]['p'][k] for c in CALLS if c[0] == 'lc203_put' and k in c[1].get('p', {})]
T9 = lambda pg, s='.st:last-child': pg.evaluate("s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\u2019/g, \"'\") : '' }", s)
DOWN = "(e => { const r = e.getBoundingClientRect(), a = document.querySelector('#act'); return r.top >= 60 && r.bottom <= innerHeight - (a && !a.hidden ? a.offsetHeight : 0) + 1 })"
def took(pg):   # 9.140.0 (LC205): "Did you get something out of this?" comes first; yes, without a sentence
    pg.wait_for_selector('.st:last-child .opt [data-v=yes]', timeout=9000); pg.click('.opt [data-v=yes]'); pg.wait_for_selector('.frm [data-skip]', timeout=9000); pg.click('.frm [data-skip]')
def upto(pg, n='4', why='think'):
    pg.wait_for_selector('.num [data-n]', timeout=9000); pg.click('.num [data-n="%s"]' % n); pg.wait_for_selector('.opt [data-v]', timeout=9000); pg.click('.opt [data-v=%s]' % why); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_selector(GO, timeout=9000)
import re
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= S. the road =================
    c, pg = start(br, 'S', '/start/ig?n=Priya&ig=priya.chess'); pg.wait_for_selector('.num [data-n]', timeout=9000); pg.wait_for_timeout(300)
    out('S1 one question on the first screen [her name, ten numbers, all of it in sight, no sideways scroll]', ['Hey Priya, great you made it!' in T9(pg), pg.locator('.num [data-n]').count(), pg.evaluate("[...document.querySelectorAll('.num [data-n]')].every(" + DOWN + ")"), pg.evaluate(OVER)])
    pg.click('.num [data-n="4"]'); pg.wait_for_selector('.opt [data-v]'); pg.wait_for_timeout(200)
    out('S2 her number stands in the chat, an answer that fits it, and the second question [4, words, seven choices]', [pg.inner_text('.b.me'), "doesn't show up every game" in T9(pg), pg.locator('.opt [data-v]').count()])
    pg.click('.opt [data-v=think]'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_selector(GO); op = names('lc187_open')
    out('S3 the lesson starts in the same chat [what was sent, where from, one section]', [puts('score'), puts('struggle'), puts('kind'), op and op[0]['p_src'], pg.locator('.st').count(), 'Kyenzo here' in T9(pg)])
    walk(pg, 'think', upto=11); took(pg); pg.wait_for_selector('.st:last-child .num', timeout=9000)
    out('S4 the result is kept, and then: where do you want it to be [the result sent, her own 4, 5 to 10]', [puts('done'), 'you gave your chess a 4' in T9(pg), pg.evaluate("[...document.querySelectorAll('.st:last-child .num [data-n]')].map(x => x.textContent).join()")])
    pg.click('.num [data-n="7"]'); pg.wait_for_selector('#act .go.alt', timeout=9000); pg.wait_for_timeout(500); t = T9(pg)
    out('S5 the proof and the question [the climb, "results differ", what it takes, ten to twenty euros, two answers, sent]', [pg.locator('.pf svg path').count() >= 3 and '525' in t and '1175' in t, 'Results differ per person' in t, 'about an hour a week' in t, 'Could you put 10 to 20 euros into your chess' in t, pg.evaluate("[...document.querySelectorAll('#act .go')].map(x => x.textContent.replace(/\\u2019/g, \"'\")).join(' | ')"), puts('goal'), puts('ask')])
    pg.locator('#act .go').first.click(); pg.wait_for_selector('form.of', timeout=9000); pg.wait_for_timeout(500); t = T9(pg)
    out('S6 yes: the first month [the price, no free days in front, what it costs after the sale and later, her own goal, all the money back, the box is empty]', ['€9.99' in t, 'free days' not in t and 'days are free' not in t] + [x in t for x in ('the first month costs €19.99', 'from a 4 to a 7', 'You get all your money back', '€39')] + [pg.is_checked('[name=ok]'), pg.evaluate(OVER)])
    pg.screenshot(path=SHOTS + '/r9145-offer.png'); pg.locator('#act .go').click(); pg.wait_for_timeout(200); e1 = pg.inner_text('#act .err'); pg.fill('[name=mail]', 'priya@example.com'); pg.locator('#act .go').click(); pg.wait_for_timeout(200); e2 = pg.inner_text('#act .err')
    out('S7 nothing is sent without an address or the tick, and it says what is missing', ['e-mail' in e1, 'Tick the box' in e2, len([x for x in SENT if x[0] == 'newyear'])])
    pg.check('[name=ok]'); pg.locator('#act .go').click(); pg.wait_for_url('**checkout.stripe.com**', timeout=9000); n = [x[1] for x in SENT if x[0] == 'newyear'][0]
    out('S8 the payment page [the address, what she agreed to, the prices she saw, back to this chat; the step is counted]', [n['guest_email'], n['consent'], 'Today I pay €9.99 for my first month, then €39 a month until I cancel' in n['consent_text'], [n['first_cents'], n['std_cents'], n['trial_days'], n['pay_now']], n['ret'], puts('pay'), 'checkout_started' in steps(), 'mail' in str([c[1] for c in CALLS if c[0] == 'lc203_put'])])
    pg.goto(BASE + '/start?back=1', wait_until='commit'); pg.wait_for_selector('form.of', timeout=9000); pg.wait_for_timeout(300)
    out('S9 back without paying: the same chat, nothing lost [the words, the offer, her address is still there]', ["didn't pay anything" in T9(pg), pg.locator('form.of').count(), pg.input_value('[name=mail]'), len(puts('back')) == 1])
    pg.click('#act [data-q]'); pg.fill('#qq', 'Is this also for beginners?'); pg.click('[data-ask] .go'); pg.wait_for_timeout(400); q = [c[1] for c in CALLS if c[0] == 'lc129_say']
    out('S10 a question first goes to his DM, and the offer stays', [q and q[0]['p_token'], q and q[0]['p_text'], 'I answer you myself' in T9(pg), pg.locator('form.of').count()])
    pg.click('#act [data-no]'); pg.wait_for_selector('.frm input#u', timeout=9000); NAV = []; pg.on('request', lambda r: NAV.append(r.url) if r.is_navigation_request() else None); out('S11 not today: the free review instead', ['I look up your last lost game' in T9(pg)])
    pg.fill('#u', 'anna_b'); pg.click('.frm .go'); pg.wait_for_url('**/app.html**', timeout=9000); url = NAV[-1]
    out('S12 her username goes along into the app, with the conversation', [x in url for x in ('u=anna_b', 'site=chesscom', 'src=ig', 'inv=TOKstart0001')] + [puts('u'), puts('site')])
    pg.wait_for_function("/Your last game|biggest|Step \\d of|lost/i.test(document.body.innerText) && !document.querySelector('#lc159 input')", timeout=60000)
    out('S13 the app reads her game at once and asks nothing twice [no question, the same conversation]', pg.evaluate("[!document.querySelector('#lc159 input'), !document.querySelector('[data-lc136-name]'), JSON.parse(localStorage.getItem('lc126-inv')).t]"))
    pg.wait_for_selector('.lc42-sheet [data-lc186-go]', timeout=60000); pg.evaluate("document.querySelector('.lc42-sheet [data-lc186-go]').click()"); pg.wait_for_function(SHOWN, timeout=20000); pg.wait_for_timeout(1500)
    out('S15 the schedule starts with her own number, and "Not right now" stands under the payment', ['You gave your chess a 4, and you want a 7' in pg.inner_text('[data-lc186]'), pg.locator('[data-lc186] [data-lc203-no]').count(), pg.evaluate(OVER)])
    pg.evaluate("document.querySelector('[data-lc203-no]').click()"); pg.wait_for_selector('[data-lc203-why]', timeout=9000); n = pg.locator('[data-lc203-why]').count(); a = []
    for k in ('try', 'sub', 'money'):
        pg.click('[data-lc203-why=%s]' % k); pg.wait_for_timeout(200); a.append(pg.evaluate("(b => [b.querySelector('h3').innerText, (b.querySelector('.btn-primary').getAttribute('href') || b.querySelector('.btn-primary').innerText.trim())])(document.querySelector('[data-lc203-box]'))"))
        if k == 'try': pg.screenshot(path=SHOTS + '/r9145-no.png')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500); pg.evaluate("document.querySelector('[data-lc203-no]').click()"); pg.wait_for_selector('[data-lc203-why]', timeout=9000)
    out('S16 what makes you wait: four reasons, and to each what fits [the free days, the book, training for free]', [n, a]); a = pg.inner_text('[data-lc186-pay]'); pg.click('[data-lc203-why=try]'); pg.click('[data-lc203-free7]'); pg.wait_for_timeout(1800); b = pg.inner_text('[data-lc186-pay]')
    out('S17 the free days: who said no in the chat sees them first, and "I want to try it first" leads to the same payment [there already, nothing today, the button, in sight]', ['Start free, then €9.99' in a, 'I pay €0 today. After 7 free days I pay €9.99' in b, 'Start free, then €9.99' in b] + pg.evaluate("[document.querySelectorAll('.sheet-wrap').length, (r => r.top > 0 && r.top < innerHeight)(document.querySelector('[data-lc186-pay] [data-lc155-mail]').getBoundingClientRect())]")); c.close()
    c, pg = start(br, 'N', '/start/tt'); upto(pg, '9', 'time'); walk(pg, 'time', upto=6); took(pg); pg.wait_for_selector(GO, timeout=9000); pg.wait_for_timeout(200); a = pg.locator('.st:last-child .num').count(); pg.locator(GO).last.click(); pg.wait_for_selector('#act .go.alt', timeout=9000); pg.click('#act .go.alt'); pg.wait_for_selector('.frm input#u', timeout=9000)
    out('S14 a 9 is not asked for more, and a no is a no [no numbers, thanked, the free review, sent]', [a, 'thanks for being honest' in T9(pg), puts('answer'), pg.locator('form.of').count()]); c.close()
    # ================= O. their own words =================
    ST['kind'] = 'openings'; c, pg = start(br, 'O', '/start/tt', w=360, h=640); pg.wait_for_selector('.num [data-n]'); pg.click('.num [data-n="2"]'); pg.wait_for_selector('.opt [data-v]'); pg.click('.opt [data-v=other]'); pg.wait_for_selector('.frm textarea'); pg.click('.frm .go'); pg.wait_for_timeout(150); e = pg.inner_text('.frm .er')
    pg.fill('.frm textarea', 'I never know what to play in the opening'); pg.click('.frm .go'); pg.wait_for_selector('#wh', timeout=9000); pg.fill('#wh', 'bob.tiktok'); pg.click('.frm .go'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_selector(GO)
    out('O1 their own words [an empty box says so, sent with where he can answer, the lesson that fits]', [len(e) > 5, puts('words'), puts('reach'), puts('kind'), 'I have a lesson for exactly that' in T9(pg)]); c.close(); ST['kind'] = ''
    c, pg = start(br, 'O2', '/start/ig?ig=bob.chess', ls={'lc187': _json.dumps({'v': 1, 'r': {}, 'st': {'at': int(time.time() * 1000), 'score': 3, 'struggle': 'other', 'words': 'I tilt', 'dm': 'TOKwords0001'}})}); ST['thread'] = [{'id': 1, 'owner': False, 'kind': 'chat', 'body': 'I tilt', 'at': '2026-12-30T10:00:00Z'}, {'id': 2, 'owner': True, 'kind': 'owner', 'body': 'Stop after two losses in a row.', 'at': '2026-12-30T11:00:00Z'}]
    pg.wait_for_selector('#th .st', timeout=9000); pg.wait_for_timeout(300); pg.reload(wait_until='commit'); pg.wait_for_selector('.opt [data-v]', timeout=9000); pg.wait_for_timeout(500)
    pg.click('#th .st .bk'); pg.wait_for_selector('#th .st textarea', timeout=9000); CALLS.clear(); pg.fill('#th .st textarea', 'Thanks, I will'); pg.click('#th .st form [type=submit]'); pg.wait_for_timeout(300); q = [c[1] for c in CALLS if c[0] == 'lc129_say']
    out('O2 he wrote back: his answer stands on top, and they write back on the spot [the answer, what was sent, their words in the chat]', ['Stop after two losses in a row.' in pg.inner_text('#th .st'), q and q[0]['p_text'], 'Thanks, I will' in pg.inner_text('#th .st')]); ST['thread'] = []; c.close()
    # ================= R. a reload; Q. the price in the question; K. people who know the app =================
    c, pg = start(br, 'R', '/start/yt?s=6&k=plans'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_selector(GO); a = [puts('score'), puts('struggle')]; walk(pg, 'plans', upto=3); pg.wait_for_function('window.__lc187.i === 3'); pg.reload(wait_until='commit'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_timeout(400)
    out('R1 a number and a lesson in the link, and a reload goes on in the same place', a + [pg.evaluate('window.__lc187.i'), 'Welcome back' in T9(pg)]); c.close()
    def asked(tag):
        c, pg = start(br, tag, '/start/dm?s=3&k=time'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_selector(GO); walk(pg, 'time', upto=6); took(pg); pg.wait_for_selector('.st:last-child .num', timeout=9000); pg.click('.num [data-n="6"]'); pg.wait_for_selector('#act .go.alt', timeout=9000); pg.wait_for_timeout(300); t = T9(pg); c.close()
        return (re.search(r'Could you put (.*?) into your chess', t) or [0, '?'])[1]
    q = []; ST['ny'] = False; q.append(asked('Q1')); ST['fair'] = True; q.append(asked('Q2')); ST['ny'] = True; q.append(asked('Q3')); ST['fair'] = None
    out('Q1 what the question asks for is what the month costs [after the sale, after the sale in India, in the sale in India]', q)
    c, pg = start(br, 'K', '/start/ig', ls={'lc42-onb': _json.dumps({'m': {'list': [{'fen': 'x'}]}})}); pg.wait_for_selector(GO, timeout=9000); a = ['good to see you again' in T9(pg)]; pg.click('#act .go.alt'); pg.wait_for_selector('.num [data-n]'); a.append(pg.locator('.num [data-n]').count()); c.close()
    c, pg = start(br, 'K2', '/start/ig', ls={'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'access': {'tier': 'vault'}})}); pg.wait_for_selector(GO, timeout=9000); a += ['you have Pro already' in T9(pg), pg.locator('.num').count()]; out('K1 somebody from the app may give a number, a member goes to his training', a); c.close()
    # ================= L. the doors =================
    c, pg = page(br, 'L', ls={'x': '1'}); pg.goto(BASE + '/?land=1', wait_until='domcontentloaded'); pg.wait_for_selector('.st-num a')
    out('L1 the home page starts with the same question [ten numbers, where they go, all in sight, the app is still there]', [pg.locator('.st-num a').count(), pg.get_attribute('.st-num a:nth-child(4)', 'href'), pg.evaluate("[...document.querySelectorAll('.st-num a')].every(a => { const r = a.getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight })"), pg.locator('#lc140-dl [data-install]').count(), pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9145-home.png'); c.close()
    def goes(tag, path):
        c, pg = page(br, tag, ls={'x': '1'}); NAV = []; pg.on('request', lambda r: NAV.append(r.url.replace(BASE, '')) if r.is_navigation_request() else None); pg.route(re.compile(re.escape(BASE) + r'/(start|app\.html)([/?#].*)?$'), lambda r: r.fulfill(status=200, content_type='text/html', body='ok'))
        if path.startswith('/l/'): pg.route(re.compile(re.escape(BASE) + r'/l/'), lambda r: r.fulfill(status=200, content_type='text/html', body=open(REPO + '/l.html', encoding='utf-8').read()))
        pg.goto(BASE + path, wait_until='commit'); pg.wait_for_timeout(2200); c.close(); return NAV[-1]
    out('L2 a link that only says where it stood opens the chat; a name, a friend or a DM opens the app', [goes('L2a', '/?src=IG&fbclid=abc'), goes('L2b', '/?utm_source=youtube&utm_medium=video'), goes('L2c', '/?src=dm&u=anna_b'), goes('L2d', '/?ref=tom')])
    out('L3 his short links [in a bio: the chat; with a username: the review]', [goes('L3a', '/l/igb'), goes('L3b', '/l/dm1/c/anna_b')])
    # ================= B. nothing over the page with the price =================
    c, pg = page(br, 'B', ls={'lc136-start': _json.dumps({'v': 1, 'at': int(time.time() * 1000), 'lead': '', 'source': 'ig', 'platform': 'instagram', 'bad': '', 'token': 'TOKstart0001', 'kind': 'general'}), 'lc126-inv': _json.dumps({'t': 'TOKstart0001', 'at': int(time.time() * 1000)})}); pg.goto(APP + '#new-year', wait_until='commit'); pg.wait_for_selector('[data-lc155-offer]', timeout=40000); pg.wait_for_timeout(9000)
    out('B1 who came through a DM link sees the price, and nothing lies over it [no sheet, no question, the offer is there]', [pg.locator('.sheet-wrap').count(), pg.locator('[data-lc136-name]').count(), pg.locator('[data-lc155-offer]').count() >= 1]); 
    out('C1 what /start says is in Pro is what the app counts', pg.evaluate("async () => { const n = (await (await fetch('/data/learn/start.json')).json()).n, c = LC155.counts(); return [n.op === c.op, n.lines === c.lines.toLocaleString('en-GB'), n.groups === c.groups, n.mg === c.mg, n.eg === c.eg] }")); c.close()
    # ================= E. a lesson that was sent by itself ends the same way =================
    CALLS.clear(); ST['tok'] = False; c, pg = lesson(br, 'E', 'think'); pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe</h1>')); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); walk(pg, 'think', upto=11); took(pg); pg.wait_for_selector('.st:last-child .num [data-n]', timeout=9000); pg.wait_for_timeout(150)
    a = [[x[1]['p'].get('src') for x in CALLS if x[0] == 'lc203_put'], puts('kind'), puts('done'), 'how is your chess going right now?' in T9(pg), pg.locator('.st:last-child .num [data-n]').count()]
    pg.click('.st:last-child .num [data-n="5"]'); pg.wait_for_function("document.querySelectorAll('.st:last-child .num [data-n]').length === 5", timeout=9000); pg.wait_for_timeout(200); b = 'where do you want it to be in three months' in T9(pg)
    out('E1 the number comes after the result, then the wish [a line of its own, the lesson, the result, the question, ten numbers, then 6 to 10]', a + [b])
    pg.click('.st:last-child .num [data-n="8"]'); pg.wait_for_selector('#act .go.alt', timeout=9000); pg.wait_for_timeout(200); a = 'From a 5 to an 8' in pg.inner_text('#th'); pg.locator('#act .go').first.click(); pg.wait_for_selector('form.of', timeout=9000); pg.wait_for_timeout(300)
    out('E2 the same question and the same first month [an 8, sent, the price, her goal]', [a, puts('score'), puts('goal'), '€9.99' in T9(pg), 'from a 5 to an 8' in T9(pg), pg.evaluate(OVER)])
    pg.click('#act [data-no]'); pg.wait_for_selector('.frm input#u', timeout=9000); out('E3 not today: the words of this lesson about her own games', ['The lesson stays yours' in T9(pg), 'which of the four steps was missing' in T9(pg)]); c.close()
    c, pg = lesson(br, 'E4', 'time', ls={'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'access': {'tier': 'vault'}}), 'lc26-auth': _json.dumps({'access_token': 'p', 'exp': int(time.time() * 1000) + 36 * 10**5, 'email': 'priya@example.com'})}); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); walk(pg, 'time', upto=6); pg.wait_for_function("/Open my training schedule/.test((document.querySelector('#act') || { innerText: '' }).innerText)", timeout=9000)
    out('E4 a member gets his lesson and his own schedule, nothing is sold', [pg.locator('.num').count(), pg.locator('form.of').count(), 'euros' in pg.inner_text('#th')]); c.close()
    # ================= W. the owner =================
    CALLS.clear(); FLIP['owner'] = True; c, pg = page(br, 'W', pre="localStorage.clear();" + OLD + OWNER); pg.goto(APP + '?lc140=0#lesson-links', wait_until='commit'); pg.wait_for_selector('.lc203-road', timeout=40000); pg.wait_for_timeout(600); t = pg.inner_text('.lc203-own')
    out('W1 his one link on top of the page [three places and three messages, the addresses, how far they came, where most people stop]', [pg.locator('.lc203-l [data-lc203-copy]').count(), 'https://lanckrietchess.com/start/ig?n={{first_name}}&ig={{ig_username}}' in t, 'https://lanckrietchess.com/start/tt' in t, pg.locator('.lc203-road li').count(), pg.inner_text('.lc203-road .is-low span'), '7 went on to the free review' in t, pg.evaluate(OVER)])
    pg.evaluate("navigator.clipboard.writeText = t => { window.__cp = t; return Promise.resolve() }"); cp = lambda k: (pg.click('[data-lc203-copy=%s]' % k), pg.wait_for_timeout(200), pg.evaluate("window.__cp"))[2].replace('\u2019', "'")
    a = [cp('m1'), cp('m2'), cp('m3')]; pg.click('[data-lc203-next="5"]'); pg.wait_for_timeout(200)
    out('W2 in a chat, in his own words: the question, the offer to help, the link; and after a number the link with that number in it', [a, pg.evaluate("window.__cp"), pg.locator('[data-lc203-next]').count()])
    pg.fill('[data-lc203-a] textarea', 'Stop after two losses.'); pg.click('[data-lc203-a] [type=submit]'); pg.wait_for_timeout(700); s_ = names('lc129_owner_say')
    out('W3 their own words, and his answer goes into their chat [the words, sent to whom, answered]', ['I tilt after a loss' in t, s_ and [s_[-1]['p_token'], s_[-1]['p_body']], 'You answered' in pg.inner_text('.lc203-w')]); pg.screenshot(path=SHOTS + '/r9145-owner.png', full_page=True); c.close(); FLIP['owner'] = False
    # ================= M. a member =================
    ME9 = {'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Priya'}, 'access': {'tier': 'vault', 'source': 'license', 'remote': True, 'license': True, 'bound': True, 'verifiedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'exp': ago9(-9)[:10]}}), 'lc26-auth': _json.dumps({'access_token': 'p', 'refresh_token': '', 'exp': int(time.time() * 1000) + 36 * 10**5, 'email': 'priya@example.com'})}
    ST['mine'] = {'score': 4, 'goal': 7, 'struggle': 'think', 'at': ago9(21)}; ST['marks'] = []; c, pg = page(br, 'M', ls=ME9); pg.goto(APP + '?lc140=0#my-month', wait_until='commit'); pg.wait_for_selector('[data-lc203-month] [data-lc203-n]', timeout=40000); pg.wait_for_timeout(500); a = pg.inner_text('[data-lc203-month]')
    out('M1 three weeks later the same question [her first number, ten buttons, no sideways scroll]', ['you gave your chess a 4' in a, pg.locator('[data-lc203-n]').count(), pg.evaluate(OVER)])
    pg.click('[data-lc203-n="6"]'); pg.wait_for_timeout(700); a = pg.inner_text('[data-lc203-month]').replace('\u2019', "'")
    out('M2 a number that went up [said back in her own numbers, her goal, sent, a way to tell him]', ['From a 4 to a 6' in a and "That's your own number" in a, 'You wanted a 7' in a, names('lc203_mark') and names('lc203_mark')[-1]['p_score'], pg.locator('[data-lc203-month] [data-lc203-ask]').count()])
    out('M2b as much room on the right as on the left', pg.evaluate("(r => [Math.round(r.left), Math.round(innerWidth - r.right)])(document.querySelector('[data-lc203-month]').getBoundingClientRect())")); pg.screenshot(path=SHOTS + '/r9145-month.png'); out('M3 and in the step to the year', pg.evaluate("[/a <b>4<\/b> on .*, and a <b>6<\/b> now/.test(LC203.line()), /Your own goal is a 7/.test(LC203.line())]")); c.close()
    ST['mine'] = {'score': 6, 'goal': 8, 'struggle': 'think', 'at': ago9(21)}; ST['marks'] = [{'day': ago9(1)[:10], 'score': 5}]; c, pg = page(br, 'M4', ls=ME9); pg.goto(APP + '?lc140=0#my-month', wait_until='commit'); pg.wait_for_selector('[data-lc203-month]:not([hidden])', timeout=40000); pg.wait_for_timeout(400); a = pg.inner_text('[data-lc203-month]')
    out('M4 a number that went down is met with a question, and never used to sell [the words, no year]', ["What's missing" in a.replace('\u2019', "'"), pg.locator('[data-lc203-month] [data-lc174-year]').count(), pg.evaluate("LC203.line()")]); c.close()
    # ================= Y. from the month to the year, on a phone that came through his link =================
    ST['mine'] = {'score': 4, 'goal': 7, 'struggle': 'openings', 'at': ago9(28)}; ST['marks'] = [{'day': ago9(3)[:10], 'score': 6}]; MO9.update(span={'kind': 'month', 'start': ago9(28), 'end': ago9(-2), 'first': True}, goal='opening', done={'1a': 'x', '1b': 'x'}, base={'n': 20, 'err': 4.1, 'acc': 71, 'elo': 1040}, cur={'n': 19, 'err': 3.2, 'acc': 75, 'elo': 1068}); FLIP.update(signed=True, offer='used', paid=True)
    AF9['v'] = {'can_year': True, 'in_trial': False, 'due': True, 'month_ends': ago9(-2), 'choice': None}; ROAD9 = dict(ME9, **{'lc126-inv': _json.dumps({'t': 'TOKstart0001', 'at': int(time.time() * 1000) - 28 * 86400000, 'done': 1, 'result': 'ok'}), 'lc19-sw': _json.dumps({'on': False, 'level': 5, 'done': True}), 'lc90-seen': '1'})
    c, pg = page(br, 'Y', ls=ROAD9); pg.goto(APP + '#home', wait_until='commit'); pg.wait_for_selector('.lc155-sheet [data-lc174-rep]', timeout=30000); pg.wait_for_timeout(500); a = pg.inner_text('.lc155-sheet'); pg.click('.lc155-sheet [data-lc155-af=report]'); pg.wait_for_selector('.lc155-sheet [data-lc155-fb]'); pg.click('.lc155-sheet [data-lc155-af=skip]'); pg.wait_for_timeout(500); b = pg.inner_text('.lc155-sheet').replace('\u2019', "'")
    out('Y1 two days before the month ends it opens by itself [what the month did, her own number, what a year costs, sideways scroll]', ['Look what one month did' in a and '3.2' in a, "You gave your chess a 4 on" in b and "and a 6 now. Your own goal is a 7: that's what the year is for" in b, 'A year costs about as much as 5 months. You get twelve, and you save €268.50' in b, pg.evaluate(OVER)]); c.close()
    AF9['v']['due'] = False; c, pg = page(br, 'Y2', ls=ROAD9); pg.goto(APP + '#my-month', wait_until='commit'); pg.wait_for_selector('[data-lc203-month] [data-lc174-year]', timeout=30000); pg.wait_for_timeout(400)
    out('Y2 and on the page of the month, also when it is the first page of the day [her number with the way to the year, the end of the month too]', [pg.inner_text('[data-lc203-month] h2'), pg.locator('[data-lc174-end] [data-lc174-year]').count()]); c.close()
    MO9.update(span={'kind': 'month', 'start': ago9(.01), 'end': ago9(-31), 'first': True}, goal='', done={}, cur=None); ST['mine'] = None; ST['marks'] = []; AF9['v'] = None
    c, pg = page(br, 'Y3', ls=dict(ROAD9, lc187=_json.dumps({'v': 1, 'r': {}, 'st': {'at': int(time.time() * 1000), 'score': 4, 'goal': 7, 'struggle': 'openings', 'dm': 'TOKstart0001'}}))); pg.goto(APP + '#my-month', wait_until='commit'); pg.wait_for_selector('[data-lc174-goal]', timeout=30000); pg.wait_for_timeout(1200)
    out('Y3 day 1: her own words come first, and nothing is asked twice [the first goal, no question about the number, no empty box]', [pg.inner_text('[data-lc174-goal]').replace('\n', ' | '), pg.locator('[data-lc203-n]').count(), pg.evaluate("(b => !b || b.getBoundingClientRect().height)(document.querySelector('[data-lc203-month]'))")]); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
