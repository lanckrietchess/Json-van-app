# r9135 (9.132.0, LC186): one link, the app does the rest, and the first month of Pro at the end of it. Real Chromium and real Stockfish; Supabase, Stripe and
# the chess sites are stand-ins (the ones of r9105).
#  A. the first screen: one question, it stays until it is answered; no account = one of Kyenzo's games; a wrong name is said right there.
#  B. the review: the last button opens the schedule, no sign-up in between; the short schedule: their leak on their own board, four weeks, what is in Pro
#     (counted), the first month, paid on the page; nothing slides over it; "See my full schedule" is the page everybody else has.
#  C. paying without an account: the held-back button says what is missing, a slip in the address, what is sent, a known address, back from Stripe.
#  D. after paying: Pro is on, one sign-in keeps it (Google; from inside Instagram first to the real browser), and the purchase moves to that account.
#  T. (9.132.1) three positions for free: at their level, the board right under the way back, nothing else on the page, and the first month at the end.
#  E. a later visit and the same link again open on the schedule. F. the New Year page. G. the Review link page with both ways, the button in a chat, the script.
import json as _json
SRC5 = open(REPO + '/tests/suites/r9105.py', encoding='utf-8').read(); exec(SRC5.split('def fresh(')[0])
OUTB = out                                       # the lines of this suite only
IGUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 360.0.0.30.109 (iPhone16,1; iOS 18_1; en_GB; en; scale=3.00; 1179x2556; 670219388)'
H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}
FLIP = {'signed': False, 'offer': 'sign_in', 'paid': False, 'claim': {'ok': True, 'moved': True}}; SENT = []
def offer(): return {'why': FLIP['offer'], 'newyear': True, 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 999, 'ends_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 9 * 86400)), 'trial_ok': False, 'trial_days': 7}
def Q(r, o, s=200): return r.fulfill(status=s, headers=H, content_type='application/json', body=_json.dumps(o))
MGP = [p for p in _json.load(open(FIX + '/master_data/puzzles-2026-2.json', encoding='utf-8')) if p['kind'] in ('brilliant', 'great', 'punish')]; MGP = (MGP + [dict(p, id=p['id'] + 'b') for p in MGP] + [dict(p, id=p['id'] + 'c') for p in MGP])[:3]
def sbx(r):
    u = r.request.url.split('?')[0]
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=H)
    try: a = _json.loads(r.request.post_data or '{}')
    except Exception: a = {}
    fn = u.split('/')[-1]
    if '/functions/v1/stripe/' in u:
        SENT.append([fn, a])
        if fn == 'pricing': return Q(r, {'ok': True, 'tranche': 1, 'base': 39900, 'monthly': 3900, 'gift': 19950, 'yearly': [19950, 29925, 35910, 39900], 'discountPct': [50, 25, 10], 'caps': [100, 100, 100], 'left': [97, 100, 100]})
        if fn == 'newyear': return Q(r, {'ok': False, 'reason': 'known'}, 409) if a.get('guest_email') == 'known@example.com' else Q(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/cs_test_abcdefgh12345', 'session': 'cs_test_abcdefgh12345'})
        if fn == 'claim': return Q(r, {'ok': True, 'status': 'paid', 'key': 'LC-ABCD-EFGH-JKLM', 'plan': 'monthly', 'tranche': 0, 'expires': 0} if FLIP['paid'] else {'ok': True, 'status': 'pending'})
        return Q(r, {'ok': False})
    if fn in ('lc155_state', 'lc_redeem_key', 'lc186_claim_sale', 'lc186_road', 'lc36_claim_my_licence') or (fn == 'lc30_whoami' and not FLIP.get('owner')): CALLS.append([fn, a])
    if fn == 'lc155_state': return Q(r, {'ok': True, 'now': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'signed_in': FLIP['signed'], 'after': None, 'founding_left': 97, 'offer': offer(), 'counts': {'games': 6208, 'positions': 24998, 'mg_games': 5078, 'eg_games': 575, 'op_games': 2992}, 'extra': [], 'gw': {'on': True, 'ends_at': '2027-02-01T00:00:00+01:00', 'mail_on': False, 'race': None}})
    if fn == 'lc_redeem_key': return Q(r, {'ok': True, 'tier': 2, 'key': 'LC-ABCD-EFGH-JKLM', 'expires_at': '2027-02-05T00:00:00Z', 'kind': 'Pro monthly', 'source': 'stripe'})
    if fn == 'lc186_claim_sale': return Q(r, FLIP['claim'])
    if fn == 'lc186_road': return Q(r, {'ok': True, 'days': 14, 'all': True, 'opened': 40, 'named': 30, 'seen': 20, 'plan': 18, 'offer': 12, 'pay': 4, 'paid': 2})
    if fn == 'lc30_whoami' and not FLIP.get('owner'): return Q(r, {'ok': False})
    if fn in ('mg_daily', 'mg_puzzles'): CALLS.append([fn, a]); return Q(r, MGP)
    if fn == 'lc140_cfg_public': return Q(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off', 'road': 'short'})
    class R:
        request = r.request
        def fulfill(s, **k): k['headers'] = dict(H, **(k.get('headers') or {})); return r.fulfill(**k)
    return sb(R())
G1 = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'; G2 = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 6. Bg5 h6 7. Bh4 g5 8. Nxg5 hxg5 9. Bxg5 Rg8 10. h4 Nd4 11. Nc3 Bg4 12. Qd2 Nf3+ 13. gxf3 Bxf3+ 14. Kh2 Bxd1 15. Raxd1 Qd7'
def chess(r):
    u = r.request.url.lower()
    if '/pub/player/anna_b' not in u: return Q(r, {}, 404)
    if u.endswith('/archives'): return Q(r, {'archives': ['https://api.chess.com/pub/player/anna_b/games/2026/12']})
    if '/games/2026/12' in u:
        now = int(time.time()); g = lambda i: {'uuid': 'g%d' % i, 'url': 'https://www.chess.com/game/live/%d' % (900 + i), 'rules': 'chess', 'rated': True, 'time_class': 'rapid', 'time_control': '600', 'end_time': now - 86400 * (4 - i) + i * 60, 'white': {'username': 'anna_b', 'result': 'resigned', 'rating': 1010}, 'black': {'username': 'rival%d' % i, 'result': 'win', 'rating': 1022}, 'pgn': '[White "anna_b"]\n[Black "rival%d"]\n[Result "0-1"]\n[WhiteElo "1010"]\n[BlackElo "1022"]\n\n%s' % (i, G2 if i % 2 else G1)}
        return Q(r, {'games': [g(i) for i in range(3)]})
    if u.endswith('/stats'): return Q(r, {'chess_rapid': {'last': {'rating': 1010}, 'record': {'win': 5, 'loss': 5, 'draw': 0}}})
    return Q(r, {'username': 'anna_b', 'player_id': 1})
def page(br, tag, w=390, h=664, ua=None, ls=None, pre=''):
    k = dict(viewport={'width': w, 'height': h}, is_mobile=w < 600, has_touch=w < 600, device_scale_factor=1, locale='en-GB', timezone_id='Europe/London')
    if ua: k['user_agent'] = ua
    c = br.new_context(**k); c.route('**/*', route); c.add_init_script(script=INIT); pg = c.new_page(); watch(pg, 'r9135-' + tag); pg.route(SB + '/**', sbx); pg.route('https://api.chess.com/**', chess); pg.route('https://lichess.org/**', lambda r: Q(r, {}, 404)); pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe</h1>'))
    pg.goto(BASE + '/version.json'); pg.evaluate("localStorage.clear()")
    if ls: pg.evaluate("L => { for (const k in L) localStorage.setItem(k, L[k]) }", ls)
    else: pg.evaluate(NEW)
    if pre: pg.evaluate(pre)
    return c, pg
steps = lambda: [c[1].get('p_step') for c in CALLS if c[0] == 'lc94_step']; ev = lambda: [c[1].get('p_event') for c in CALLS if c[0] == 'lc138_step']
VIS = "(q => [...document.querySelectorAll(q)].filter(x => { const r = x.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(x).visibility !== 'hidden' }).length)"
SHOWN = "!!document.querySelector('[data-lc186] .lc186-pos svg')"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- A: the first screen ----------
    c, pg = page(br, 'A'); pg.goto(APP + '?src=dm1', wait_until='commit'); pg.wait_for_selector('#lc159 input', timeout=9000); pg.wait_for_timeout(9000)
    J_ = lambda s: pg.evaluate(s)
    out('A1 one question, and it stays [on screen, one field, says free and no e-mail, two quiet links]', J_("(() => { const e = document.querySelector('#lc159'); return e ? [true, e.querySelectorAll('input').length, /No e-mail, no password/.test(e.innerText), [...e.querySelectorAll('[data-demo],[data-more]')].map(x => x.innerText.trim())] : null })()"))
    J_("document.querySelector('#lc159 [data-demo]').click()"); pg.wait_for_timeout(300); out('A2 no account: about how strong are you', J_("[...document.querySelectorAll('#lc159 [data-rate]')].map(x => x.innerText.trim()).join()"))
    c.close()
    c, pg = page(br, 'A3'); pg.goto(APP + '?src=dm1', wait_until='commit'); pg.wait_for_selector('#lc159 input', timeout=9000); pg.wait_for_timeout(4500); pg.fill('#lc159 input', 'nobody_here'); pg.click('#lc159 .go'); pg.wait_for_timeout(2600)
    out('A3 a name that does not exist is said on the same screen [there, the words]', pg.evaluate("[!!document.querySelector('#lc159 input'), /can.t find/.test((document.querySelector('#lc159') || {}).innerText || '')]"))
    # ---------- B: the review, and the schedule ----------
    CALLS.clear(); pg.fill('#lc159 input', 'anna_b'); pg.wait_for_timeout(500); pg.click('#lc159 .go'); pg.wait_for_selector('.lc42-sheet [data-lc42-go]', timeout=60000); pg.wait_for_timeout(800)
    J_ = lambda s: pg.evaluate(s)
    out('B1 their own game, and the way on [the move they played, a way to the schedule, no sign-up]', J_("[/You played Nxf7/.test(document.querySelector('.lc42-sheet').innerText), !!document.querySelector('.lc42-sheet [data-lc186-go]'), document.querySelectorAll('.lc42-sheet [data-lc39-google], .lc42-sheet input[type=email]').length]"))
    J_("document.querySelector('.lc42-sheet [data-lc186-go]').click()"); pg.wait_for_timeout(250); pg.wait_for_function(SHOWN, timeout=9000)
    out('B2 the schedule [page, no sheet left, whose, the leak in plain words, their own board, the move they played]', J_("[location.hash, document.querySelectorAll('.sheet-wrap').length, document.querySelector('.lc186 h1').firstChild.textContent, document.querySelector('.lc186-leak h2').innerText.replace(/\\s+/g, ' '), document.querySelectorAll('.lc186-pos svg rect').length >= 64, /You played 5. Nxf7/.test(document.querySelector('.lc186-pos figcaption').innerText)]"))
    out('B3 four weeks, the last one looks at their own numbers', J_("(() => { const w = [...document.querySelectorAll('.lc186-wk li')]; return [w.length, w[0].querySelector('b').innerText, w[3].querySelector('b').innerText] })()"))
    pg.wait_for_selector('[data-lc186-pay] [data-lc155-mail]', timeout=9000); a = J_("document.querySelector('.lc186-offer').innerText.replace(/\\s+/g, ' ')")
    out('B4 the first month, with what is in it [price, until when, openings, middlegame, endgame, money back, no year and no free days in front]', [x in a for x in ['€9.99', 'until', 'My full opening repertoire:', 'middlegame chapters, so you always have a plan', 'endgame chapters, so you know how to finish a winning game', 'all your money back']] + ['199' not in a, 'free days' not in a])
    out('B5 the box is not ticked, the button waits', J_("[document.querySelector('[data-lc186-pay] [data-lc155-ok]').checked, document.querySelector('[data-lc186-pay] [data-lc155-buy]').disabled]"))
    pg.wait_for_timeout(16000)
    out('B6 nothing slides over it [toasts, bars, notes, chat button, install or Google question, sideways scroll]', J_("[%s('.toast, .lc140-backfix.is-on, #lc140-keep, #lc135-note, #lc129-chip, #lc119-pill, .sheet-wrap, .lc186 h1 button'), %s]" % (VIS, OVER)))
    out('B7 the DM gets its messages in the right order, the funnel its steps', [ev()[:2], [s in steps() for s in ('dm_claim', 'review_seen', 'plan_seen')]])
    # the bar with the price: only while the payment itself is not on screen
    J_("window.scrollTo(0, 700)"); pg.wait_for_timeout(500); a = J_("document.querySelector('[data-lc186-stick]').classList.contains('is-on')"); J_("document.querySelector('[data-lc186-jump]').click()"); pg.wait_for_timeout(1300)
    out('B8 the price stays in reach, and steps aside at the payment [on the way, at the payment, seen]', [a, J_("document.querySelector('[data-lc186-stick]').classList.contains('is-on')"), 'paywall_seen' in steps()])
    # ---------- C: paying with only an address ----------
    bb = lambda: (J_("document.querySelector('[data-lc186-pay] [data-lc155-buy]').scrollIntoView({ block: 'center', behavior: 'instant' })"), pg.wait_for_timeout(700), J_("(r => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector('[data-lc186-pay] [data-lc155-buy]').getBoundingClientRect())"))[-1]
    x, y = bb(); pg.wait_for_timeout(200); pg.mouse.click(x, y); pg.wait_for_timeout(300); out('C1 a tap on the button that waits says what is missing', J_("document.querySelector('[data-lc186-pay] [data-lc155-err]').innerText"))
    pg.fill('[data-lc186-pay] [data-lc155-mail]', 'anna@gmial.com'); J_("document.querySelector('[data-lc186-pay] [data-lc155-mail]').blur()"); pg.wait_for_timeout(300); a = J_("(document.querySelector('[data-lc155-slip]') || {}).innerText"); J_("document.querySelector('[data-lc155-slip]').click()"); pg.wait_for_timeout(200)
    out('C2 a slip in the address [asked, put right]', [a, J_("document.querySelector('[data-lc186-pay] [data-lc155-mail]').value")])
    pg.fill('[data-lc186-pay] [data-lc155-mail]', 'known@example.com'); J_("document.querySelector('[data-lc186-pay] [data-lc155-ok]').click()"); pg.wait_for_timeout(200); SENT.clear(); J_("document.querySelector('[data-lc186-pay] [data-lc155-buy]').click()"); pg.wait_for_timeout(900)
    out('C3 an address with a trial or Pro signs in first [the words, a sign-in button, nothing opened]', J_("[/know this address already/.test(document.querySelector('[data-lc186-pay] [data-lc155-err]').innerText), !!document.querySelector('[data-lc186-pay] [data-lc155-err] [data-lc155-signin]'), location.hash]"))
    LS = J_("Object.fromEntries(Object.entries(localStorage))")
    pg.fill('[data-lc186-pay] [data-lc155-mail]', 'anna@example.com'); SENT.clear(); J_("document.querySelector('[data-lc186-pay] [data-lc155-buy]').click()"); pg.wait_for_url('**checkout.stripe.com/**', timeout=9000)
    b = [z[1] for z in SENT if z[0] == 'newyear'][0]; out('C4 straight to Stripe [the address, the box, the prices of the page, paid today, the words they ticked, no account needed]', [b['guest_email'], b['consent'], b['first_cents'], b['std_cents'], b['trial_days'], b['pay_now'], b['consent_text'].startswith('I ask for Pro to start right away. Today I pay €9.99 for my first month'), b['token']])
    pg.goto(APP + '#upgrades?paid=cancel', wait_until='commit'); pg.wait_for_function("location.hash === '#system' && " + SHOWN, timeout=20000); out('C5 left the payment page: back on the schedule', J_("location.hash"))
    # ---------- D: after paying ----------
    FLIP['paid'] = True; pg.goto(BASE + '/version.json'); pg.goto(APP + '#upgrades?paid=cs_test_abcdefgh12345', wait_until='commit'); pg.wait_for_selector('.lc155-save', timeout=30000); pg.wait_for_timeout(500)
    out('D1 paid [title, open now, one sign-in to keep it, Google, a code, the goal, Pro on this phone]', J_("(() => { const s = [...document.querySelectorAll('.sheet-wrap')].pop(), t = s.innerText; return [s.querySelector('h2').innerText, /Everything is open now/.test(t), /One step to keep it/.test(t), !!s.querySelector('.lc155-save [data-lc39-google]'), !!s.querySelector('[data-lc155-code]'), !!s.querySelector('a[href=\"#my-month\"]'), LC145.paying()] })()"))
    CALLS.clear(); FLIP.update(signed=True, offer='already_member'); J_("(localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna.b@gmail.com' })), window.dispatchEvent(new Event('lc39-signed-in')))"); pg.wait_for_timeout(3500)
    out('D2 signed in with another address: the purchase moves to that account [the paid session is the key, asked once, to the goal of the month]', [[z[1] for z in CALLS if z[0] == 'lc186_claim_sale'], J_("JSON.parse(localStorage.getItem('lc155')).sess"), J_("location.hash")])
    c.close(); FLIP.update(signed=False, offer='sign_in')
    c, pg = page(br, 'D3', ua=IGUA, ls=LS); J_ = lambda s: pg.evaluate(s); pg.goto(APP + '#upgrades?paid=cs_test_abcdefgh12345', wait_until='commit'); pg.wait_for_selector('.lc155-save', timeout=30000); pg.wait_for_timeout(400)
    J_("(window.__o = '', LC87.out = u => { window.__o = u })"); a = J_("[...document.querySelectorAll('.lc155-save button')].map(x => x.innerText.trim())"); J_("document.querySelector('[data-lc155-out]').click()"); out('D3 inside Instagram: first to the real browser, with the paid session [button, where to]', [a, J_("__o.replace(location.origin, '')")]); c.close()
    # ---------- T: three positions for free ----------
    c, pg = page(br, 'T', ls=LS); pg.goto(APP + '#system', wait_until='commit'); pg.wait_for_function("!!document.querySelector('.lc186-try')", timeout=20000); pg.wait_for_timeout(1500); J_ = lambda s: pg.evaluate(s); CALLS.clear()
    J_("(window.__in = [], new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; const q = '.toast, .sheet-wrap, [data-lc148-fb], #lc135-note', x = n.matches(q) ? n : n.querySelector(q); if (x) window.__in.push(x.innerText.slice(0, 80)) }))).observe(document.documentElement, { childList: true, subtree: true }))"); a = J_("document.querySelector('.lc186-try').innerText.trim()"); J_("document.querySelector('.lc186-try').click()"); pg.wait_for_selector('[data-lc95-board] .lc-board', timeout=15000); pg.wait_for_timeout(1500)
    out('T1 three positions for free [the button, the page, the way back, whose positions, the board right under it, nothing else on the page, sideways scroll]', [a, J_("location.hash"), J_("document.querySelector('[data-lc186-bar] a').innerText.trim()"), 'from my own games, from when I was at about your level' in J_("document.querySelector('[data-lc186-bar]').innerText"), J_("document.querySelector('[data-lc95-board] .lc-board').getBoundingClientRect().top < 300"), J_("%s('.lc95-hd, .lc95-climb, .lc95-tabs, #lc88, #lc129-chip, #lc119-pill, #lc135-note, .toast')" % VIS), J_(OVER)])
    out('T2 at their level [the band of their rating, three]', [[z[1].get('p_tier'), z[1].get('p_limit')] for z in CALLS if z[0] == 'mg_puzzles'])
    for k in range(3):
        J_("LC95._t.play((p => (p.solution && p.solution[0]) || p.best)(LC95._t.state().list[LC95._t.state().i]))"); pg.wait_for_timeout(1500); J_("(b => b && b.click())(document.querySelector('[data-lc95=next]'))"); pg.wait_for_timeout(700)
    out('T3 after the third [how it went, what week 1 is, the first month, no free days in front, two ways on]', J_("(() => { const e = document.querySelector('.lc186-done'), t = e.innerText; return [e.querySelector('h2').innerText, /ten of these a day/.test(t), /first month costs €9.99/.test(t), !/days are free/.test(t), [...e.querySelectorAll('.btn')].map(x => x.innerText.trim())] })()"))
    J_("document.querySelector('[data-lc186-topay]').click()"); pg.wait_for_timeout(2200); out('T4 the first month: the payment is on the screen [page, the address in sight]', [J_("location.hash"), J_("(r => r.top > 60 && r.bottom < innerHeight)(document.querySelector('[data-lc186-pay] [data-lc155-mail]').getBoundingClientRect())")])
    out('T5 the same day the schedule says so [no button, the words]', [J_("document.querySelectorAll('.lc186-try').length"), J_("(document.querySelector('.lc186-tom') || {}).innerText.trim()")]); out('T6 nothing slid in between', J_("window.__in")); c.close()
    # ---------- E: a later visit ----------
    FLIP['paid'] = False; r = []
    for u in ('', '?src=dm1', '?u=anna_b&src=dm1'):
        c, pg = page(br, 'E', ls=LS); pg.goto(APP + u, wait_until='commit')
        try: pg.wait_for_function(SHOWN, timeout=15000)
        except Exception: pass
        pg.wait_for_timeout(2500); r.append(pg.evaluate("[location.hash, %s, document.querySelectorAll('.sheet-wrap, #lc135-note').length]" % SHOWN)); c.close()
    out('E1 the app, the same link and a link with their name open on the schedule', r)
    c, pg = page(br, 'E2', ls=LS); pg.goto(APP + '#system', wait_until='commit'); pg.wait_for_function(SHOWN, timeout=20000); J_ = lambda s: pg.evaluate(s); J_("document.querySelector('[data-lc186-full]').click()"); pg.wait_for_timeout(900)
    out('E2 "See my full schedule" is the page everybody has [short one gone, the full one there], also after a reload', [J_("[!!document.querySelector('[data-lc186]'), !!document.querySelector('[data-lc140-sched]')]"), (pg.reload(wait_until='commit'), pg.wait_for_selector('[data-lc140-sched]', timeout=20000), pg.wait_for_timeout(1200), J_("!!document.querySelector('[data-lc186]')"))[-1]]); c.close()
    c, pg = page(br, 'E3', w=1280, h=860, ls=LS); pg.goto(APP + '#system', wait_until='commit'); pg.wait_for_function(SHOWN, timeout=20000); pg.wait_for_timeout(1500); out('E3 on a computer [a readable column, no sideways scroll]', pg.evaluate("[document.querySelector('.lc186').getBoundingClientRect().width <= 660, %s]" % OVER)); c.close()
    # ---------- F: the New Year page ----------
    c, pg = page(br, 'F', pre="localStorage.clear()"); pg.goto(APP + '?src=newyear#new-year', wait_until='commit'); pg.wait_for_selector('[data-lc155-jump]', timeout=25000); pg.wait_for_timeout(1200); J_ = lambda s: pg.evaluate(s)
    out('F1 a button on the first screen of a phone, and what is in it right under the price card [visible, order]', J_("(() => { const r = document.querySelector('[data-lc155-jump]').getBoundingClientRect(), y = q => { const e = document.querySelector(q); return e ? e.getBoundingClientRect().top : -1 }; return [r.bottom < innerHeight, y('.lc155-offer') < y('[data-lc155-value]') && y('[data-lc155-value]') < y('.lc155-gw') && y('.lc155-gw') < y('.lc155-mini')] })()"))
    J_("document.querySelector('[data-lc155-jump]').click()"); pg.wait_for_timeout(1200); out('F2 it goes to the address', J_("(r => r.top > 60 && r.bottom < innerHeight)(document.querySelector('[data-lc155-mail]').getBoundingClientRect())")); c.close()
    # ---------- G: Kyenzo's side ----------
    FLIP['owner'] = True; c, pg = page(br, 'G', w=1280, h=900, pre="localStorage.clear();" + OLD + OWNER + ";" + "0"); J_ = lambda s: pg.evaluate(s)
    pg.add_init_script("window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip.push(t); return Promise.resolve() } } })")
    pg.goto(APP + '#review-link', wait_until='commit'); pg.wait_for_selector('[data-lc185-app]', timeout=25000); pg.wait_for_function("/€9.99/.test((document.querySelector('[data-lc185-price]') || {}).innerText || '')", timeout=15000); pg.wait_for_selector('.lc185-road', timeout=9000)
    J_("document.querySelector('[data-lc185-copy=app]').click()"); pg.wait_for_timeout(200)
    out('G1 the app does it all [two ways, one message with one link, the price of today, the numbers]', [J_("[...document.querySelectorAll('[data-lc185-tab] b')].map(x => x.innerText)"), J_("__clip.pop()").endswith('https://lanckrietchess.com/l/dm1'), J_("document.querySelector('[data-lc185-price]').innerText.replace(/until .*?\\./, 'until <day>.').replace(/\\s+/g, ' ')"), J_("[...document.querySelectorAll('.lc185-road li')].map(x => x.innerText.replace(/\\s+/g, ' ')).join(' | ')")])
    J_("document.querySelector('[data-lc185-tab=talk]').click()"); pg.wait_for_timeout(400); pg.fill('[data-lc185-form] input', 'anna_b'); pg.wait_for_selector('[data-lc185-talk]', timeout=60000); pg.wait_for_timeout(500)
    a = J_("document.querySelector('[data-lc185-t=talk]').value"); b = J_("document.querySelector('[data-lc185-t=offer]').value"); d = J_("document.querySelector('[data-lc185-t=yes]').value")
    out('G2 I talk to them myself [their move, the better one, a question | what is in it, the first month, the free days, the money back | the link]', [a.startswith('About that game: you played 5. Nxf7.') and 'Better was ' in a and a.endswith('?'), all(x in b for x in ['openings with', 'middlegame chapters', 'endgame chapters', '€9.99 instead of €39', '7 free days', 'all your money back']), 'https://lanckrietchess.com/newyear?src=dm1' in d])
    J_("document.querySelector('[data-lc185-more]').click()"); pg.wait_for_selector('[data-lc185-habit]', timeout=90000); out('G3 is it a habit: up to five more games on this device', J_("/ of 3|in 3 games/.test(document.querySelector('[data-lc185-habit]').innerText)"))
    J_("LC185.openFor('anna_b')"); pg.wait_for_timeout(700); out('G4 from a chat: their name is filled in', J_("[location.hash, document.querySelector('[data-lc185-form] input').value]")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e]; print('ERRORS', len(errs)); [print('  ', e) for e in errs[:25]]
