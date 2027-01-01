# r9146 (9.140.0, LC204 + LC205): lifetime access next to one month, and what comes after the lesson. Real Chromium with real taps; Supabase and Stripe are stand-ins (the ones of r9145).
#  T. did it help: yes with one sentence (the box is never ticked before), no goes to their own game and never to a price. W. the two ways to pay, and paying lifetime access on the page.
#  M. "one month first" and back. R. a reminder they set themselves. G. "somebody else pays": the link, and the page for somebody who does not play chess. H. his hello video.
#  A. the app: #lifetime, the choice on the offers, the account, "Not right now", the owner. N. lifetime is not for sale: everything as before.
SRC46 = open(REPO + '/tests/suites/r9145.py', encoding='utf-8').read(); exec(SRC46[:SRC46.index('\nwith sync_playwright() as p:')].replace("'r9145-'", "'r9146-'"))
_sbx46 = sbx; STEPS46 = [{'n': 100, 'c': 20000}, {'n': 50, 'c': 30000}, {'n': 50, 'c': 40000}]
LF = {'on': True, 'why': 'sign_in', 'credit': 0, 'mine': None, 'hello': None, 'rem': None, 'mail': True, 'wish': {'ok': True, 'name': 'Sam', 'plan': 'life', 'note': 'I want to beat my brother this year.', 'given': False}, 'quote': {'ok': True, 'amount': 19950, 'month_cents': 999, 'month_std_cents': 3900, 'life_cents': 20000, 'life_next': 30000, 'life_left': None}}
def lifeoff(): return {'why': 'off' if not LF['on'] else LF['why'], 'step': 1, 'full_cents': 20000, 'credit_cents': LF['credit'], 'cents': 20000 - LF['credit'], 'cap': 100, 'next_cents': 30000, 'steps': STEPS46, 'taken': None, 'left': None, 'bonus': True}
LEARNED = [{'id': 1, 'who': 'Priya', 'kind': 'think', 'text': 'Look at what his last move wants', 'ok': True, 'score': 4, 'at': '2027-01-01T10:00:00Z'}, {'id': 2, 'who': 'Tom', 'kind': 'think', 'text': 'Play slower', 'ok': False, 'score': 8, 'at': '2027-01-01T10:00:00Z'}]
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS':
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        if fn.startswith(('lc204_', 'lc205_')): CALLS.append([fn, a])
        if fn == 'lc204_state': return Q(r, {'ok': True, 'signed_in': LF['why'] != 'sign_in', 'offer': lifeoff(), 'mine': LF['mine']})
        if '/functions/v1/stripe/' in u and fn in ('lifetime', 'gift'): SENT.append([fn, a]); return Q(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/life', 'session': 'cs_test_life', 'key': 'a' * 40})
        if fn == 'gift_quote': return Q(r, LF['quote'])
        if fn == 'lc204_admin': return Q(r, {'ok': True, 'cfg': {'on': LF['on'], 'bonus': 10}, 'offer': lifeoff(), 'sold': 2, 'cents': 40000, 'back': 0, 'list': [{'id': 'cs_1', 'n': 2, 'email': 'ana@example.com', 'name': 'Ana', 'uid': 'u1', 'at': '2027-01-02T10:00:00Z', 'cents': 20000, 'bonus': True, 'video': False}]})
        if fn == 'lc205_remind':
            b = a.get('p') or {}
            if b.get('off'): LF['rem'] = None; return Q(r, {'ok': True, 'at': None})
            if b.get('when'): LF['rem'] = {'at': '2027-02-01' if b['when'] == 'first' else b['when'] if b['when'][:2] == '20' else '2027-01-08', 'email': bool(b.get('email'))}
            return Q(r, {'ok': True, 'at': (LF['rem'] or {}).get('at'), 'email': (LF['rem'] or {}).get('email', False), 'mail': LF['mail']})
        if fn == 'lc205_wish_make': b = a.get('p') or {}; return Q(r, {'ok': True, 'code': 'ABCDEFGH23', 'name': b.get('name'), 'plan': b.get('plan'), 'note': b.get('note')})
        if fn == 'lc205_wish': return Q(r, LF['wish'])
        if fn == 'lc205_save': b = a.get('p') or {}; return Q(r, {'ok': True, 'cfg': dict({'hello_on': True, 'hello_video': VID46}, **b)})
        if fn == 'lc203_put' and LF['hello']: CALLS.append([fn, a]); return Q(r, {'ok': True, 'id': 'st-1', 'token': ST['token'], 'name': '', 'kind': '', 'hello': {'v': LF['hello'], 'p': ''}})
        if fn == 'lc203_admin': return Q(r, dict(ADMIN9, rows=[dict(x, took=11, took_no=2, life=3, month=5) for x in ADMIN9['rows']], learned=LEARNED, remind=[{'at': '2027-02-01', 'who': 'Tom', 'mail': True}], wishes=4, wishes_given=1, cfg={'hello_on': True, 'hello_video': VID46}))
    return _sbx46(r)
VID46 = 'https://wllljllajadiwjdsageu.supabase.co/storage/v1/object/public/lc147-videos/reviews/a1b2c3d4.mp4'
def pages46(c):
    def serve(n):
        b = open(REPO + '/%s.html' % n, encoding='utf-8').read(); c.route(re.compile(re.escape(BASE) + r'/%s(/[^?]*)?(\?.*)?$' % n), lambda r: r.fulfill(status=200, content_type='text/html', body=b))
    for n in ('for', 'gift', 'g', 'lifetime'): serve(n)
def totook(br, tag, **k):
    c, pg = start(br, tag, **k); pages46(c); upto(pg); walk(pg, 'think', upto=11); pg.wait_for_selector('.st:last-child .opt [data-v=yes]', timeout=9000); return c, pg
def toways(br, tag, **k):
    c, pg = totook(br, tag, **k); pg.click('.opt [data-v=yes]'); pg.wait_for_selector('.frm [data-skip]'); pg.click('.frm [data-skip]'); pg.wait_for_selector('.st:last-child .num [data-n]', timeout=9000); pg.click('.num [data-n="7"]'); pg.wait_for_selector('.opt [data-v=life]', timeout=9000); pg.wait_for_timeout(200); return c, pg
shot = lambda pg, n, full=False: pg.screenshot(path=SHOTS + '/r9146-%s.png' % n, full_page=full)
import re, os
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= T. did it help =================
    c, pg = totook(br, 'T'); pg.wait_for_timeout(200); shot(pg, 'took')
    out('T1 after the result: did it help [the question, two answers, nothing about money yet]', ['Did you get something out of this?' in T9(pg), pg.locator('.opt button').count(), '€' not in T9(pg)])
    pg.click('.opt [data-v=yes]'); pg.wait_for_selector('.frm textarea'); pg.wait_for_timeout(150); shot(pg, 'took-yes')
    out('T2 yes: one sentence, and the permission is never ticked before [the question, the box]', ['next game' in T9(pg), pg.is_checked('.frm [name=ok]')]); pg.fill('.frm textarea', 'I look at what his last move wants'); pg.check('.frm [name=ok]'); pg.click('.frm .go'); pg.wait_for_selector('.st:last-child .num [data-n]', timeout=9000)
    out('T3 it is kept with the permission, and the road goes on [what was sent, their words in the chat, the next question]', [puts('took'), puts('took_text'), puts('took_ok'), 'I look at what his last move wants' in pg.inner_text('#th'), 'in three months' in T9(pg)]); c.close()
    c, pg = totook(br, 'T4'); pg.click('.opt [data-v=no]'); pg.wait_for_selector('.frm textarea'); pg.fill('.frm textarea', 'Too easy'); pg.click('.frm .go'); pg.wait_for_selector('.frm input#u', timeout=9000); pg.wait_for_timeout(200); shot(pg, 'took-no')
    out('T4 no: he reads what was missing, and then their own game, never a price [sent, the username, no price anywhere]', [puts('took'), puts('took_text'), pg.locator('.frm input#u').count(), '€' in pg.inner_text('#th')]); c.close()
    # ================= W. two ways to pay =================
    c, pg = toways(br, 'W'); shot(pg, 'ways'); t = T9(pg)
    out('W1 how do you want to do this [the price on both, a way out, no "could you put"]', [pg.evaluate("[...document.querySelectorAll('.opt [data-v]')].map(x => x.textContent.replace(/\\u2019/g, \"'\"))"), 'How do you want to do this?' in t, 'Could you put' in t, pg.evaluate(OVER)])
    pg.click('.opt [data-v=life]'); pg.wait_for_selector('form.of', timeout=9000); pg.wait_for_timeout(300); t = T9(pg); shot(pg, 'life', True)
    out('W2 lifetime access on the page [the price, the ladder, nothing renews, the video for the first ten, 14 days, what lifetime means, no sideways scroll]', [puts('way'), '€200' in t, 'For the first 100 members. After that it costs €300, then €400.' in t, 'nothing renews' in t, 'I make a video about one of your own games' in t, '14 days to decide' in t, 'as long as Lanckriet Chess exists' in pg.inner_text('form.of .ok2'), pg.evaluate(OVER)])
    pg.fill('[name=mail]', 'priya@example.com'); pg.locator('#act .go').click(); pg.wait_for_timeout(200); out('W3 nothing is sent without the tick', ['Tick the box' in pg.inner_text('#act .err'), len([x for x in SENT if x[0] == 'lifetime'])])
    pg.check('[name=ok] >> nth=0'); pg.locator('#act .go').click(); pg.wait_for_url('**checkout.stripe.com**', timeout=9000); n = [x[1] for x in SENT if x[0] == 'lifetime'][0]
    out('W4 the payment page [the address, the price she saw, what she agreed to, back to this chat]', [n['guest_email'], n['cents'], 'I pay €200 today, once, for lifetime access' in n['consent_text'], n['consent'], n['ret']])
    pg.goto(BASE + '/start?back=1', wait_until='commit'); pg.wait_for_selector('form.of', timeout=9000); pg.wait_for_timeout(300); out('W5 back without paying: the same offer', ['€200' in T9(pg), "didn't pay anything" in T9(pg)])
    # ================= M. one month first =================
    pg.click('#act [data-no]'); pg.wait_for_function("/first month of Pro/.test(document.querySelector('form.of') && document.querySelector('form.of').innerText || '')", timeout=9000); pg.wait_for_timeout(300); t = T9(pg); shot(pg, 'month', True)
    out('M1 "one month first" instead: a smaller step, and it counts later [the price, comes off, one form, sent]', ['€9.99' in t, 'comes off the lifetime price' in t, pg.locator('form.of').count(), puts('way')[-1:]]); c.close()
    # ================= R. a reminder =================
    c, pg = toways(br, 'R'); pg.click('.opt [data-v=no]'); pg.wait_for_selector('.frm input#u', timeout=9000); pg.wait_for_selector('[data-rem]'); shot(pg, 'no'); pg.click('[data-rem]'); pg.wait_for_selector('.opt [data-v=first]', timeout=9000); t0 = pg.inner_text('.opt [data-v=first]'); pg.click('.opt [data-v=first]'); pg.wait_for_selector('#rm', timeout=9000); pg.wait_for_timeout(200); shot(pg, 'remind')
    pg.fill('#rm', 'priya@example.com'); pg.locator('.frm:has(#rm) .go').click(); pg.wait_for_timeout(500); z = [x[1]['p'] for x in CALLS if x[0] == 'lc205_remind']
    out('R1 not right now: a day they pick themselves, and one mail only when they want it [the day on the button, what was sent, the last words]', [bool(re.match(r'On 1 [A-Z][a-z]+$', t0)), [x.get('when') for x in z], [x.get('email') for x in z], 'One mail on 1 February' in T9(pg)]); c.close()
    # ================= G. somebody else pays =================
    c, pg = toways(br, 'G'); pg.click('.opt [data-v=life]'); pg.wait_for_selector('form.of [data-wi]', timeout=9000); pg.click('form.of [data-wi]'); pg.wait_for_selector('#wn'); pg.fill('#wn', 'Sam'); pg.fill('#wt', 'I want to beat my brother this year.'); shot(pg, 'wish', True); pg.click('[data-wm]'); pg.wait_for_selector('[data-wc]'); pg.wait_for_timeout(150); shot(pg, 'wish-done'); w = [x[1]['p'] for x in CALLS if x[0] == 'lc205_wish_make'][0]
    out('G1 the link for somebody who wants to give it [what was sent, the address]', [w['name'], w['plan'], w['note'], pg.input_value('.wi input[readonly]')])
    pg.goto(BASE + '/for/ABCDEFGH23', wait_until='commit'); pg.wait_for_function("/Give it to Sam/.test((document.querySelector('#go') || {}).textContent || '')", timeout=9000); pg.wait_for_timeout(500); shot(pg, 'for'); shot(pg, 'for-full', True); t = pg.inner_text('#page').replace('\u2019', "'")
    out('G2 the page for somebody who does not play chess [whose wish, the words, the wish first and picked, both prices, one payment, no sideways scroll]', ['Sam wants to get good at chess' in t, 'I want to beat my brother this year.' in t, pg.evaluate("[...document.querySelectorAll('#o label')].map(l => [l.querySelector('b').textContent, l.querySelector('.pr').textContent, l.querySelector('input').checked, !!l.querySelector('em')])"), 'One payment, nothing renews.' in t, pg.evaluate(OVER)])
    pg.click('#go'); pg.wait_for_timeout(200); e0 = pg.inner_text('#err'); pg.fill('[name=from_name]', 'Anna'); pg.fill('[name=email]', 'anna@example.com'); pg.click('#go'); pg.wait_for_url('**checkout.stripe.com**', timeout=9000); n = [x[1] for x in SENT if x[0] == 'gift'][0]
    out('G3 paying: an address is needed, the gift belongs to the wish [the word, what was sent]', ['e-mail address' in e0, n['plan'], n['cents'], n['wish'], n['email'], n['to_name']])
    LF['wish'] = dict(LF['wish'], given=True); pg.goto(BASE + '/for/ABCDEFGH23', wait_until='commit'); pg.wait_for_selector('#solo h1', timeout=9000); g1 = pg.inner_text('#solo h1'); LF['wish'] = {'ok': False, 'error': 'unknown'}; pg.goto(BASE + '/for/ABCDEFGH23', wait_until='commit'); pg.wait_for_selector('#solo h1', timeout=9000); pg.wait_for_timeout(200)
    out('G4 given already, or a wrong link: it says so', [g1, pg.inner_text('#solo h1')])
    pg.goto(BASE + '/gift', wait_until='commit'); pg.wait_for_function("/for €/.test((document.querySelector('#go') || {}).textContent || '')", timeout=9000); pg.wait_for_timeout(200); out('G5 the gift shop: lifetime access stands where the year was', pg.evaluate("[...document.querySelectorAll('.opt label')].filter(l => !l.hidden).map(l => l.querySelector('b').textContent + ' ' + l.querySelector('.pr').textContent)")); c.close()
    # ================= H. his hello =================
    LF['hello'] = BASE + '/assets/none.mp4'; c, pg = start(br, 'H', '/start', slow=True); pg.wait_for_selector('.num [data-n]', timeout=9000); h1 = pg.evaluate("document.querySelectorAll('.num').length"); pg.wait_for_timeout(700)
    out('H1 a video that does not load leaves nothing behind, and the numbers stand there', [h1, pg.locator('.hv').count(), pg.evaluate("[...document.querySelectorAll('.num [data-n]')].every(" + DOWN + ")")]); c.close(); LF['hello'] = None
    # ================= N. not for sale =================
    LF['on'] = False; c, pg = totook(br, 'N'); pg.click('.opt [data-v=yes]'); pg.click('.frm [data-skip]'); pg.wait_for_selector('.st:last-child .num [data-n]', timeout=9000); pg.click('.num [data-n="7"]'); pg.wait_for_selector('#act .go.alt', timeout=9000); pg.wait_for_timeout(400)
    out('N1 lifetime is not for sale: the one question of before, with the month', ['Could you put 10 to 20 euros into your chess' in T9(pg), pg.locator('.opt [data-v=life]').count()]); c.close(); LF['on'] = True
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
