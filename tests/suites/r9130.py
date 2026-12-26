# r9130 (9.128.0): LC171, Pro as a gift. Real Chromium, Supabase and Stripe are stand-ins. The money and the database: node tests/gift_stripe.test.mjs,
# python3 tests/lc171_sql.test.py. Here: what people see and tap.
#  B. gift.html, the shop: both prices from the server, the card moves along, what goes to the server, another price, no answer, coming back.
#  M. gift.html?k=, the giver's page: the payment that is a little late, the card with a QR code that scans, share / copy / print, changing it, opened, money back.
#  G. g.html, the card's page: unwrapping, typing the code, a used / refunded / unknown card.
#  A. the app: a real new visitor with a gift link sees only the gift, signs in and it starts by itself; a member taps once; the thank-you; what can go wrong;
#     a gift that waits; the gifts on Account; every older gift button; the owner's hub; Instagram keeps the code.
import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9122.py')).read().split('\nwith sync_playwright() as p:')[0])
KEY, CODE = 'a' * 40, 'K7PMX2QD9RTA'
GF = {'g': None, 'look': None, 'open': None, 'wait': [], 'mine': [], 'quote': True, 'buy': None, 'check': 0}
def card(**k): return dict(dict(key=KEY, code=CODE, plan='month', cents=999, status='paid', from_name='Anna', to_name='Tom', note='Merry Christmas! See you on the board.', to_email='', from_email='giver@example.com', paid_at=_iso(0), seen=False, opened_at=None, until=None, thanks=None), **k)
def sbg(r):
    u = r.request.url
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}, body='')
    try: a = _json.loads(r.request.post_data or '{}')
    except Exception: a = {}
    if '/functions/v1/stripe/gift_quote' in u: return J(r, {'ok': True, 'amount': 19950, 'why': 'launch', 'month_cents': 999, 'month_std_cents': 3900} if GF['quote'] else {'ok': False})
    if '/functions/v1/stripe/gift_check' in u:
        GF['check'] += 1
        if GF['check'] >= 2: GF['g'] = card()
        return J(r, {'ok': True, 'paid': GF['check'] >= 2})
    if '/functions/v1/stripe/gift' in u: CALLS.append(['gift', a]); return J(r, GF['buy'] or {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/gift', 'key': KEY})
    fn = u.split('/rest/v1/rpc/')[1].split('?')[0] if '/rest/v1/rpc/' in u else ''
    if fn.startswith('lc171_') or fn == 'lc76_gift_thanks': CALLS.append([fn, a])
    if fn == 'lc171_card': return J(r, {'ok': True, 'gift': GF['g']} if GF['g'] and a.get('p_key') == KEY else {'ok': False, 'error': 'unknown'})
    if fn == 'lc171_edit': GF['g'] = dict(GF['g'], **{k: v for k, v in a['p'].items()}); return J(r, {'ok': True, 'gift': GF['g']})
    if fn == 'lc171_look': return J(r, GF['look'] or {'ok': True, 'state': 'ready', 'plan': 'month', 'from_name': 'Anna', 'to_name': 'Tom', 'note': 'Merry Christmas! See you on the board.'})
    if fn == 'lc171_open': return J(r, GF['open'] or {'ok': True, 'plan': 'month', 'from_name': 'Anna', 'until': '2027-01-25T10:00:00Z', 'later': False, 'gkey': 'LC-GIFTKEY1', 'can_thank': True})
    if fn == 'lc171_waiting': return J(r, {'ok': True, 'codes': GF['wait']})
    if fn == 'lc171_mine': return J(r, {'ok': True, 'gifts': GF['mine']})
    if fn == 'lc171_admin': return J(r, {'ok': True, 'paid': 2, 'opened': 1, 'cents': 20949, 'refunded': 0, 'rows': [dict(card(status='opened', until='2027-01-25T10:00:00Z'), opened_email='tom@example.com', id=2), dict(card(from_name='', to_name='<img src=x>', plan='year', cents=19950), id=1)]})
    if fn == 'lc76_gift_thanks': return J(r, {'ok': True})
    if fn == 'lc36_claim_my_licence': CALLS.append([fn, a]); return J(r, {'ok': True, 'key': 'LC-GIFTKEY1', 'tier': 2, 'kind': 'Pro gift (1 month)', 'expires_at': '2027-01-25T10:00:00Z', 'daily_tokens': 10})
    if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off'})
    if fn == 'lc136_session': return J(r, {'ok': True, 'token': 'tokGENERAL09', 'made': True, 'source': 'ig', 'platform': 'instagram', 'username': '', 'site': '', 'lead': False, 'claimed': False})
    if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it!', 'at': '2026-12-16T09:00:00Z'}]})
    if fn == 'lc30_whoami' and GF.get('guest'): return J(r, {'ok': True, 'is_admin': False})
    return sb4(r)
OV = "document.documentElement.scrollWidth - innerWidth"
SHEETS = "[...document.querySelectorAll('.sheet-wrap,.lc30-ask')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').length"
VT = "document.querySelector('#view').innerText.replace(/\\s+/g, ' ').trim()"
with sync_playwright() as p:
    br = p.chromium.launch()
    def page(tag, w=390, h=844, pre='', dm=True):
        c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9130-' + tag); pg.route(SB + '/**', sbg); pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe')); pg.goto(BASE + '/version.json')
        if pre: pg.evaluate(pre)
        CALLS.clear(); return c, pg
    def sent(n): return [a for k, a in CALLS if k == n]

    # ---------- B. the shop ----------
    c, pg = page('buy'); pg.goto(BASE + '/gift.html'); pg.wait_for_timeout(1600); pg.screenshot(path='/tmp/r9130_buy.png')
    out('B1 the shop on a phone [month, year, the button, overflow]', _js(pg, "[document.getElementById('p-m').textContent, document.getElementById('p-y').textContent, document.getElementById('go').textContent, document.getElementById('go').disabled, " + OV + "]"))
    out('B2 it says what a month and a year mean', _js(pg, "[/The normal price is €39\\./.test(document.getElementById('s-m').textContent), /€16\\.63 a month/.test(document.getElementById('s-y').textContent)]"))
    a = pg.evaluate("document.getElementById('pre').toDataURL().length"); pg.click('#go'); pg.wait_for_timeout(200); out('B3 no address: asked for, nothing sent', [_js(pg, "document.getElementById('err').textContent"), _js(pg, "document.activeElement.name"), len(sent('gift'))])
    pg.fill('[name=to_name]', 'Tom'); pg.fill('[name=from_name]', 'Anna'); pg.click('[data-idea]:nth-child(2)'); pg.fill('[name=email]', 'giver@example.com'); pg.click('summary:has-text("Add their")'); pg.fill('[name=to]', 'tom@'); pg.click('#go'); pg.wait_for_timeout(200); b1 = _js(pg, "document.getElementById('err').textContent"); pg.fill('[name=to]', 'tom@example.com'); pg.wait_for_timeout(300)
    out('B4 the card moves along, a wrong second address is named', [pg.evaluate("document.getElementById('pre').toDataURL().length") != a, b1])
    pg.click('label:has([value=year])'); pg.wait_for_timeout(100); t1 = _js(pg, "document.getElementById('go').textContent"); GF['buy'] = {'ok': False, 'reason': 'changed'}; pg.click('#go'); pg.wait_for_timeout(500); t2 = _js(pg, "[document.getElementById('err').textContent, document.getElementById('go').disabled]")
    out('B5 the year; the server has another price: said, and the button works again', [t1, t2]); GF['buy'] = None; CALLS.clear(); pg.click('#go'); pg.wait_for_url('https://checkout.stripe.com/**', timeout=8000); g = sent('gift')[0]
    out('B6 to Stripe with the price of the page [plan, cents, names, both addresses]', [g['plan'], g['cents'], g['to_name'], g['from_name'], g['note'], g['email'], g['to']])
    pg.goto(BASE + '/gift.html?cancel=1'); pg.wait_for_timeout(900); out('B7 back without paying: nothing was charged, everything is still filled in', _js(pg, "[!document.getElementById('back').hidden, document.querySelector('[name=to_name]').value, document.querySelector('[name=plan]:checked').value]")); c.close()
    GF['quote'] = False; c, pg = page('down'); pg.goto(BASE + '/gift.html'); pg.wait_for_timeout(11500); out('B8 no prices: no button that charges a guess', _js(pg, "[document.getElementById('go').disabled, document.getElementById('go').textContent, /Nothing was charged/.test(document.getElementById('err').textContent)]")); c.close(); GF['quote'] = True
    c, pg = page('pc', 1280, 900, "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'y', exp: Date.now() + 36e5, email: 'player@example.com' }))"); pg.goto(BASE + '/gift.html?plan=year'); pg.wait_for_timeout(900); pg.screenshot(path='/tmp/r9130_buy_pc.png'); out('B9 a computer, a member [the year from the link, his address, side by side, overflow]', _js(pg, "[document.querySelector('[name=plan]:checked').value, document.querySelector('[name=email]').value, document.getElementById('f').getBoundingClientRect().left > 600, " + OV + "]")); c.close()

    # ---------- M. the giver's page ----------
    GF['g'] = card(status='new', code=None); GF['check'] = 0; c, pg = page('mine'); c.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE); pg.goto(BASE + '/gift.html?k=' + KEY + '&ok=1'); pg.wait_for_timeout(700); a = _js(pg, "document.getElementById('st').textContent"); pg.wait_for_timeout(4200); pg.screenshot(path='/tmp/r9130_mine.png')
    out('M1 the payment is a little late: checked until it is there, then the card', [a, _js(pg, "[document.getElementById('h').textContent, document.getElementById('st').textContent, !document.getElementById('send').hidden, getComputedStyle(document.getElementById('buy')).display, " + OV + "]"), GF['check']])
    import cv2 as _cv, numpy as _np, base64 as _b6
    def scan(): return _cv.QRCodeDetector().detectAndDecode(_cv.imdecode(_np.frombuffer(_b6.b64decode(pg.evaluate("document.getElementById('card').toDataURL('image/png')").split(',')[1]), _np.uint8), 1))[0]
    a = scan(); pg.click('[data-look=light]'); pg.wait_for_timeout(200); out('M2 the QR code on the card really scans, dark and light', [a, scan()])
    pg.click('#copy'); pg.wait_for_timeout(200); out('M3 copy, WhatsApp and a mail to myself [the secret link, the message does not say what it is, my own address]', [pg.evaluate("navigator.clipboard.readText()"), 'Tom%2C%20I%20have%20something%20for%20you' in _js(pg, "document.getElementById('wa').href") and 'Pro' not in _js(pg, "decodeURIComponent(document.getElementById('wa').href)"), _js(pg, "/^mailto:giver%40example\\.com\\?/.test(document.querySelector('#keep a').getAttribute('href')) && decodeURIComponent(document.querySelector('#keep a').getAttribute('href')).includes('/gift?k=" + KEY + "')")])
    with pg.expect_download(timeout=8000) as dl: pg.click('#dl')
    out('M4 the picture', dl.value.suggested_filename); pg.evaluate("window.print = () => { window.__p = [getComputedStyle(document.getElementById('paper')).display, document.querySelectorAll('#paper img').length] }"); pg.click('#pr'); pg.wait_for_timeout(500); out('M5 print: one light card', _js(pg, "window.__p[1]"))
    pg.click('.ed summary'); pg.fill('#e [name=to_name]', 'Tommy <b>'); pg.fill('#e [name=note]', 'New words'); pg.click('#e button'); pg.wait_for_timeout(500); out('M6 changed until it is opened [sent, on the page as text]', [sent('lc171_edit')[0]['p']['note'], _js(pg, "document.getElementById('h').textContent"), _js(pg, "document.querySelectorAll('#h b').length")])
    GF['g'] = card(status='opened', opened_at='2026-12-25T09:00:00Z', until='2027-01-25T09:00:00Z', thanks='Thank you <3 see you tonight'); pg.goto(BASE + '/gift.html?k=' + KEY); pg.wait_for_timeout(900); pg.screenshot(path='/tmp/r9130_opened.png'); out('M7 opened: when, until when, the thank-you, no secret link any more', _js(pg, "[document.getElementById('st').textContent, document.getElementById('h').textContent, /runs until 25 January 2027/.test(document.getElementById('say').textContent), /see you tonight/.test(document.getElementById('mine').innerText), document.getElementById('send').hidden]"))
    GF['g'] = card(status='refunded'); pg.goto(BASE + '/gift.html?k=' + KEY); pg.wait_for_timeout(700); a = _js(pg, "document.getElementById('h').textContent"); pg.goto(BASE + '/gift.html?k=' + 'b' * 40); pg.wait_for_timeout(700); out('M8 money back; an address that does not exist', [a, _js(pg, "document.getElementById('h').textContent"), _js(pg, "document.getElementById('cardbox').hidden")]); c.close()

    # ---------- G. the card's page ----------
    c, pg = page('g'); pg.goto(BASE + '/g.html?c=k7pm-x2qd-9rta'); pg.wait_for_timeout(900); pg.screenshot(path='/tmp/r9130_g1.png'); a = _js(pg, "document.getElementById('out').innerText.replace(/\\s+/g, ' ')"); pg.click('#out button'); pg.wait_for_timeout(2600); pg.screenshot(path='/tmp/r9130_g2.png')
    out('G1 wrapped: for whom and from whom, not what it is', a); out('G2 unwrapped: what it is, the message, the way to the app [and no sign-in or card first]', [_js(pg, "document.querySelector('#out h1').textContent"), _js(pg, "document.querySelector('blockquote').textContent"), _js(pg, "document.querySelector('#out a').getAttribute('href')"), _js(pg, OV)])
    out('G3 the code went to the server as it is', [sent('lc171_look')[0]['p_code'], bool(_re.match(r'^[A-Za-z0-9_-]{8,64}$', sent('lc171_look')[0]['p_device']))] if '_re' in globals() else [sent('lc171_look')[0]['p_code'], len(sent('lc171_look')[0]['p_device']) >= 8])
    GF['look'] = {'ok': False, 'error': 'unknown'}; pg.goto(BASE + '/g.html'); pg.wait_for_timeout(500); pg.type('#out input', 'k7pmx2qd9rtb'); a = pg.input_value('#out input'); pg.click('#out button'); pg.wait_for_timeout(600); out('G4 typed by hand: dashes by themselves; an unknown code is said and stays there', [a, _js(pg, "document.querySelector('.msg').textContent"), pg.input_value('#out input')]); L = []
    for s in ({'ok': True, 'state': 'opened'}, {'ok': True, 'state': 'gone'}, {'ok': True, 'state': 'mine', 'until': '2027-01-25T10:00:00Z'}): GF['look'] = s; pg.goto(BASE + '/g.html?c=' + CODE); pg.wait_for_timeout(500); L.append(_js(pg, "[document.querySelector('#out h1').textContent, document.querySelector('#out a').getAttribute('href')]"))
    out('G5 used, refunded, mine', L); GF['look'] = None; c.close()

    # ---------- A. the app ----------
    GF['guest'] = True; c, pg = page('new', pre=NEWP); pg.goto(BASE + '/app.html?gift=' + CODE + '#my-gift'); pg.wait_for_timeout(7000); pg.screenshot(path='/tmp/r9130_new.png')
    out('A1 a new visitor with a gift [the page, the code left the address, nothing in front, no DM]', [_js(pg, "location.hash"), _js(pg, "location.search"), _js(pg, SHEETS), _js(pg, "[!!document.querySelector('.lc171-page'), (e => !e || getComputedStyle(e).display === 'none')(document.querySelector('#lc129-chip')), " + OV + "]")])
    out('A2 one step left', _js(pg, VT)); pg.click('[data-lc171-start]'); pg.wait_for_timeout(1200); a = _js(pg, "!!document.querySelector('.sheet-wrap')"); _js(pg, FREE); _js(pg, "(document.querySelectorAll('.sheet-wrap').forEach(x => x.remove()), window.dispatchEvent(new Event('lc39-signed-in')))"); pg.wait_for_timeout(5000); pg.screenshot(path='/tmp/r9130_done.png')
    out('A3 the sign-in opens; after it the gift starts by itself, once, and Pro is on this device', [a, len(sent('lc171_open')), sent('lc171_open')[0]['p_code'] if sent('lc171_open') else None, len(sent('lc36_claim_my_licence')) >= 1, _js(pg, "location.hash")]); out('A4 what they read', _js(pg, VT))
    pg.fill('[data-lc171-thx] textarea', 'Thank you Anna!'); pg.click('[data-lc171-thx] button'); pg.wait_for_timeout(500); out('A5 the thank-you goes to the giver', [sent('lc76_gift_thanks')[0]['p_body'], sent('lc76_gift_thanks')[0]['p_key'], 'Anna can read it on the gift page' in _js(pg, VT)])
    pg.click('.lc171-card a[href="#system"]'); pg.wait_for_timeout(2500); out('A6 the first step: the schedule, not a page in between', [_js(pg, "location.hash"), _js(pg, SHEETS)]); c.close(); GF['guest'] = False
    c, pg = page('google', pre=FREE + "; localStorage.setItem('lc171', JSON.stringify({ code: '" + CODE + "', at: Date.now(), go: Date.now() })); localStorage.setItem('lc155', JSON.stringify({ back: Date.now(), to: 'my-gift' }))"); pg.goto(BASE + '/app.html?lc153=0#home'); pg.wait_for_timeout(3500); _js(pg, "window.dispatchEvent(new Event('lc39-signed-in'))"); pg.wait_for_timeout(5000)
    out('A3b back from the Google page: the gift page again, started once without a second tap', [_js(pg, "location.hash"), len(sent('lc171_open')), 'Your month of Pro has started' in _js(pg, VT)]); c.close()
    c, pg = page('member', pre=FREE); GF['open'] = {'ok': False, 'error': 'month_once'}; pg.goto(BASE + '/app.html?lc153=0&lc140=0&gift=' + CODE + '#my-gift'); pg.wait_for_timeout(5000); a = _js(pg, VT); n0 = len(sent('lc171_open')); pg.click('[data-lc171-start]'); pg.wait_for_timeout(900)
    out('A7 a member: nothing starts without the tap, the account is named; a second gift month is refused in words', [n0, 'It starts on the account' in a and '@' in a, 'The card still works for somebody else' in _js(pg, VT)])
    GF['open'] = {'ok': True, 'plan': 'year', 'from_name': '', 'until': '2028-02-01T10:00:00Z', 'later': True, 'gkey': 'k', 'can_thank': False}; pg.click('[data-lc171-start]'); pg.wait_for_timeout(1500); out('A8 a year after the time they had, a giver without a name', _js(pg, VT)); GF['open'] = None; c.close()
    c, pg = page('typed', pre=FREE); pg.goto(BASE + '/app.html?lc153=0&lc140=0#my-gift'); pg.wait_for_timeout(4000); a = _js(pg, VT); pg.fill('[data-lc171-code] input', 'k7pm x2qd 9rta'); pg.click('[data-lc171-code] button'); pg.wait_for_timeout(900); out('A9 without a link: type the code', ['Do you have a gift card?' in a, sent('lc171_look')[-1]['p_code'], 'Anna gave you a month of Pro' in _js(pg, VT)]); c.close()
    GF['wait'] = [CODE]; c, pg = page('wait', pre=FREE); pg.goto(BASE + '/app.html?lc153=0&lc140=0#openings'); pg.wait_for_timeout(5000); pg.screenshot(path='/tmp/r9130_wait.png'); a = _js(pg, "(e => e ? [e.innerText.replace(/\\s+/g, ' '), document.querySelector('.lc171-w a').getAttribute('href')] : null)(document.querySelector('.lc171-w'))")
    n0 = len(sent('lc171_waiting')); pg.reload(); pg.wait_for_timeout(5000); out('A10 a gift waits for this address: one note, asked once a day', [a, n0, len(sent('lc171_waiting'))]); c.close(); GF['wait'] = []
    GF['mine'] = [card(seen=True), card(key='b' * 40, to_name='<i>Bo</i>', plan='year', status='opened', until='2027-12-25T10:00:00Z')]; c, pg = page('acc', pre=FREE); pg.goto(BASE + '/app.html?lc153=0&lc140=0#account'); pg.wait_for_timeout(5500); pg.evaluate("document.querySelector('[data-lc171-mine]').scrollIntoView({block:'center'})"); pg.screenshot(path='/tmp/r9130_acc.png')
    unfold(pg)
    out('A11 Account: the gifts I gave, each with its page, asked once', _js(pg, "[...document.querySelectorAll('[data-lc171-mine] .lc171-list a')].map(a => [a.innerText.replace(/\\s+/g, ' '), a.getAttribute('href')])") + [len(sent('lc171_mine'))]); L = []
    pg.route('**/gift', lambda r: r.fulfill(status=200, content_type='text/html', body='<title>gift page</title>'))
    pg.goto(BASE + '/app.html?lc153=0&lc140=0#upgrades'); pg.wait_for_timeout(5000); pg.evaluate("document.querySelector('[data-lc128=gift]').click()"); pg.wait_for_timeout(1200); L.append(pg.title()); pg.goto(BASE + '/app.html?lc153=0&lc140=0#new-year'); pg.wait_for_timeout(4000); L.append(_js(pg, "!!document.querySelector('.lc155-page a[href=\"/gift\"]')")); pg.evaluate("LC85.gift()"); pg.wait_for_timeout(900); L.append(pg.title()); pg.goto(BASE + '/#gift'); pg.wait_for_timeout(1500); L.append(pg.url.split('8765')[-1][-5:])
    out('A12 every older way leads to the gift page [Upgrades, the New Year page, code, the old address]', L); c.close()
    c, pg = page('ig', pre=NEWP); GF['guest'] = True; pg.goto(BASE + '/app.html?gift=' + CODE + '#my-gift'); pg.wait_for_timeout(5000); out('A13 from Instagram to Chrome or Safari: the code goes along', _js(pg, "(u => [u.searchParams.get('gift'), u.searchParams.get('signin'), u.hash])(new URL(LC39.outsideUrl ? LC39.outsideUrl() : LC39._t.outsideUrl()))")); c.close(); GF['guest'] = False
    c, pg = page('hub', 1280, 900, ADM if 'ADM' in globals() else "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: 'r', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"); pg.goto(BASE + '/app.html?lc153=0&lc140=0#trim'); pg.wait_for_timeout(4000); pg.evaluate("(() => { const d = document.createElement('div'); d.id = 'hubtest'; d.innerHTML = LC171.hubHTML(); document.body.prepend(d) })()"); pg.evaluate("document.querySelector('[data-lc171-load]').click()"); pg.wait_for_timeout(600)
    out('A14 the owner: the link, a text, every gift [no HTML from a name]', _js(pg, "(e => [e.querySelector('input').value, /Nothing renews, not for you and not for them/.test(e.querySelector('textarea').value), e.querySelector('[data-lc171-admin]').innerText.replace(/\\s+/g, ' '), e.querySelectorAll('img').length])(document.querySelector('#hubtest'))")); c.close()
    br.close()
print('ERRORS', len(errs)); [print('  ', e) for e in errs[:12]]
