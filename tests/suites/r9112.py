# r9112 (9.112.0): real Chromium, Supabase stubbed (the stub of r9102).
# LC145: every leak in the schedule says where it is fixed (Fully covered in Pro / Covered in Book / Covered in Book / Pro), one calm
#        Pro card, the MSPC frame on top, the schedule rebuilds itself after a new analysed game, the empty state (one step, the
#        example, the options), the review card in plain chess (What happened: you played / the punishment / the better move),
#        phone width 360 px without sideways scrolling and thumb-size buttons. LC132: one voice for the whole tour, numbers spoken
#        as words ("twenty-one-oh-five"), "schedule" said once.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
TOK = 'tok12345abc'
F1 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
F2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
F3 = 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3'
G1 = '[Event "Live"]\n[UTCDate "2026.12.08"]\n[White "anna_b"]\n[Black "bob"]\n[Result "0-1"]\n[WhiteElo "1180"]\n[BlackElo "1210"]\n\n1. e4 e5 0-1'
ONB = {'step': 'done', 'user': 'anna_b', 'site': 'chesscom', 'g1': {'pgn': G1, 'color': 'w'},
       'm': {'list': [{'fen': F2, 'no': 2, 'played': {'from': 'f2', 'to': 'f3', 'san': 'f3'}, 'bestUci': 'g1f3', 'bestSan': 'Nf3', 'loss': 0.6, 'oppUci': 'e7e5', 'k': 'S'},
                      {'fen': F1, 'no': 4, 'played': {'from': 'h5', 'to': 'e5', 'san': 'Qxe5+'}, 'bestUci': 'h5f7', 'bestSan': 'Qxf7#', 'loss': 9.9, 'oppUci': 'g8f6', 'k': 'P', 'prevFen': 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'},
                      {'fen': F3, 'no': 3, 'played': {'from': 'e4', 'to': 'd5', 'san': 'exd5'}, 'bestUci': 'f3e5', 'bestSan': 'Nxe5', 'loss': 2.1, 'oppUci': 'd7d5', 'k': 'M'}]}}
PRE = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc129-revseen', '0');"
       " localStorage.setItem('lc42-onb', JSON.stringify(%s));"
       " localStorage.setItem('lc126-inv', JSON.stringify({ t: '%s', u: 'anna_b', site: 'chesscom', at: Date.now(), arrived: Date.now() }));") % (_json.dumps(ONB), TOK)
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
EXTRA = []
MSGS = [{'id': 1, 'owner': True, 'kind': 'welcome', 'body': 'Great, you made it.', 'at': '2026-12-10T09:00:00Z'}]
BODY = {'tour': 'Great, that was your complete game review. I am now building your personal training schedule and analysing your last 10 to 100 games. Meanwhile, take the Pro Tour.',
        'plan': 'Your personal training schedule is ready, Anna.', 'offer': 'You have seen your training schedule. Founding price: EUR 199.50 a year, less than EUR 4 a week.',
        'choice': 'No problem. Two other ways to start: my book (EUR 9.99) or the free trial / free version.'}
S = {'offer_seen_at': None, 'other': False, 'choice': None}
def msg(k, i):
    cta = {'lc138': k}
    if k == 'choice': cta.update({'book_href': '#upgrades', 'book_label': 'Get the book · EUR 9.99'})
    return {'id': 100 + i, 'owner': True, 'kind': 'offer' if k == 'offer' else 'choice' if k == 'choice' else 'schedule', 'body': BODY[k], 'cta': cta, 'at': '2026-12-10T09:%02d:00Z' % (10 + i)}
def state():
    st = {'now': '2026-12-10T10:00:00Z', 'bonus_tokens': 10, 'other': S['other'], 'choice': S['choice'], 'offer_seen_at': S['offer_seen_at'],
          'bonus_until': '2026-12-10T10:59:12Z' if S['offer_seen_at'] else None, 'pro_href': '/buy/pro?src=dm_offer', 'paying': False}
    return st
A135 = {'ok': True, 'cfg': {'checkin_on': True, 'checkin_delay_min': 15, 'checkin_mode': 'sent', 'checkin_body': 'x', 'downsell_on': True, 'downsell_body': 'Book', 'downsell_label': 'Get the book', 'downsell_href': '/buy/ebook?src=dm_app'},
        'rows': [], 'totals': {}, 'cfg138': {'on': True, 'bonus_tokens': 10, 'bonus_minutes': 60, 'wait_body': 'Wait', 'plan_body': 'Plan', 'offer_body': 'Offer {weak}', 'choice_body': 'Choice', 'bonus_body': 'Bonus',
        'price_line': 'EUR 199.50 a year', 'book_label': 'Get the book · EUR 9.99', 'book_href': '/buy/ebook?src=dm_offer', 'pro_href': '/buy/pro?src=dm_offer'}}
ADMIN = {'ok': True, 'drafts': 0, 'cfg': {'welcome_on': True, 'welcome_body': 'x', 'feedback_on': True, 'feedback_delay_min': 3, 'feedback_mode': 'draft', 'feedback_body': 'x', 'pro_on': True, 'pro_delay_min': 10, 'pro_mode': 'draft', 'pro_body': 'x', 'triggers_on': True, 'list_intro': 'x'}, 'triggers': [], 'threads': []}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    mo = month_api(u, args)
    if mo is not None: return J(r, mo)
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 1})
        if fn == 'lc129_arrive': return J(r, {'ok': True, 'first': False, 'name': 'Anna', 'claimed': False, 'messages': MSGS + EXTRA})
        if fn == 'lc129_thread': return J(r, {'ok': True, 'claimed': False, 'name': 'Anna', 'messages': MSGS + EXTRA})
        if fn == 'lc135_event': return J(r, {'ok': True, 'event': args.get('p_event'), 'sent': False, 'state': {}, 'messages': MSGS + EXTRA})
        if fn == 'lc138_step':
            e = args.get('p_event'); k = {'review_done': 'tour', 'tour_done': 'plan', 'plan_open': 'offer', 'other_offer': 'choice'}.get(e); posted = None
            if k and not any(m['cta'].get('lc138') == k for m in EXTRA if m.get('cta')):
                EXTRA.append(msg(k, len(EXTRA))); posted = k
            if e == 'offer_seen' and any(m.get('cta', {}).get('lc138') == 'offer' for m in EXTRA): S['offer_seen_at'] = S['offer_seen_at'] or '2026-12-10T09:59:12Z'
            if e == 'other_offer': S['other'] = True
            if e in ('choice_book', 'choice_trial'): S['choice'] = S['choice'] or e.replace('choice_', '')
            return J(r, {'ok': True, 'event': e, 'posted': posted, 'state': state(), 'messages': MSGS + EXTRA})
        if fn == 'lc138_state': return J(r, {'ok': True, 'state': state()})
        if fn == 'lc129_admin': return J(r, ADMIN)
        if fn == 'lc135_admin': return J(r, A135)
        if fn == 'lc138_cfg_save': return J(r, {'ok': True, 'cfg': A135['cfg138']})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
# 12 analysed games (LC119 records) for the plan
GAMES = """(() => { const out = []; for (let i = 0; i < 12; i++) out.push({ id: 'g' + i, site: 'chesscom', color: 'w', res: i % 3 ? 'loss' : 'win', t: Date.now() - i * 864e5,
  pgn: '[White "anna_b"]\\n[Black "x"]\\n[Result "' + (i % 3 ? '0-1' : '1-0') + '"]\\n[WhiteElo "' + (1180 + i) + '"]\\n[BlackElo "1200"]\\n\\n1. e4 e5',
  ana: { v: 1, n: 30, lk: { M: 1, S: 2, P: 1, C: 0, T: 0 }, wl: { M: 10, S: 30, P: 8, C: 0, T: 0 }, bl: 1, mi: 2, in: 1, best: 6, good: 10, acc: 74,
    ph: { opening: { bl: 0, mi: 0 }, middlegame: { bl: 1, mi: 2 }, endgame: { bl: 0, mi: 0 } }, op: i % 2 ? 'Caro-Kann Defense' : 'Italian Game',
    worst: [{ i: 9, san: i === 0 ? 'Ke2' : 'f6', best: 'Nc6', k: 'S', cls: 'mistake', ph: 'opening', loss: 18 - i, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2' }] } }); return out; })()"""
def fresh(br, tag, url, pre='', w=390, h=844, games=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9112-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb2)
    pg.goto(BASE + '/version.json'); pg.evaluate(PRE)
    # 9.105.0: this suite tests the DM review / tour / offer mechanics of 9.99-9.102; LC140's DM-first road (install step, automatic
    # next message) is off here and covered by r9105
    pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    pg.evaluate("window.__mf = null; LC126.makeFramework = function () { window.__mf = Array.from(arguments); return Promise.resolve({ ok: true }); }")
    if games: pg.evaluate("LC119._t.all = async () => " + GAMES)
    else: pg.evaluate("LC119._t.all = async () => []")
    pg.evaluate("window.__co = []; LC44.checkout = async function () { window.__co.push(Array.from(arguments)); return true; }; window.__lc90 = []; LC90.open = function (o) { window.__lc90.push(o); }")
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def steps(): return [c.get('p_event') for c in calls('lc138_step')]
def sheet(pg):
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove()); LC129.open()"); pg.wait_for_timeout(700)
def click(pg, sel, ms=700):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)

NEW = []
TR = {'Great, you made it.': 'Super, tu es là.'}
def sb2(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/functions/v1/translate' in u:
        NEW.append(['translate', args]); return J(r, {'ok': True, 'out': {t: TR[t] for t in args.get('texts', []) if t in TR}})
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        if fn in ('lc146_tr_get', 'lc147_put', 'lc147_plan_put', 'lc147_plan_get', 'lc147_send_video'):
            NEW.append([fn, args])
            if fn == 'lc146_tr_get': return J(r, {'ok': True, 'out': {}})
            if fn == 'lc147_put': return J(r, {'ok': True, 'games': len(args.get('p_games') or []), 'moments': 2})
            if fn == 'lc147_plan_put': return J(r, {'ok': True, 'saved': True})
            if fn == 'lc147_plan_get': return J(r, {'ok': True, 'name': 'Anna B', 'username': 'anna_b', 'site': 'chesscom', 'plan_at': '2026-12-17T09:00:00Z', 'video_at': None,
                'plan': {'name': 'Anna', 'analysed': 12, 'est': {'est': 1185, 'low': 1135, 'high': 1235}, 'wps': [{'k': 'S', 'letter': 'Specifics', 'elo': 105}],
                         'mistakes': [{'fen': F1, 'san': 'Qxe5+', 'from': 'h5', 'to': 'e5', 'best': 'Qxf7#', 'loss': 9.9, 'k': 'P', 'ph': 'opening', 'side': 'w', 'no': 4}]}})
            return J(r, {'ok': True})
    return sb(r)
def new(fn): return [a for f, a in NEW if f == fn]
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- 1. the schedule: pain, promise, Fix this with Pro, the support sheet ----------
    c, pg = fresh(br, 'plan', APP + '#my-plan', '', 360, 740)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    click(pg, '[data-lc138-tab="mist"]', 700)
    lk = pg.evaluate(TXT('.lc145-leak'))
    out('P1 a Working Point names the pain and the fix [leaks, pain line, Pro promise, one Fix button each]', [pg.evaluate("document.querySelectorAll('#view .lc145-leak').length") >= 1, len(lk) > 30, 'Fully covered in Pro' in lk or 'Covered in Book' in lk,
        pg.evaluate("Array.from(document.querySelectorAll('#view .lc145-leak')).every(l => l.querySelectorAll('[data-lc145-support],[data-lc145-paid]').length === 1)")])
    out('P2 the tags lead to Pro (Book only for the thinking system)', pg.evaluate("Array.from(document.querySelectorAll('#view .lc145-tag')).every(a => /Fully covered in Pro|Covered in Book/.test(a.textContent) && !/Book \\/ Pro/.test(a.textContent))"))
    click(pg, '#view [data-lc145-support]', 900)
    pg.wait_for_timeout(700); sh = pg.evaluate(TXT('.lc173-sheet'))
    out('P3 the offer sheet (9.129.0) [the leak on top, the first month with the normal price struck, no yearly price, the coach anchor, the payment box, the tour]', [bool(pg.evaluate(TXT('.lc173-sheet .lc173-leak'))), '€9.99' in sh and '€39' in sh, '199' in sh, 'about €80' in sh, pg.evaluate(HAS('.lc173-sheet [data-lc155-ok]')), pg.evaluate(HAS('.lc173-sheet [data-lc173-tour]'))])
    out('P4 phone [overflow with the sheet open]', pg.evaluate(OVER))
    pg.screenshot(path='/tmp/r9112-sheet.png')
    pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe')); click(pg, '.lc173-sheet [data-lc173-jump]', 700); click(pg, '.lc173-sheet [data-lc155-ok]', 300); click(pg, '.lc173-sheet [data-lc155-buy]', 1500)
    out('P5 pay [the first-month route once, with the words that stood next to the box, on to Stripe]', [len(MONTH['paid']), MONTH['paid'][-1].get('consent') if MONTH['paid'] else None, 'first month' in (MONTH['paid'][-1].get('consent_text') or '') if MONTH['paid'] else None, 'checkout.stripe.com' in pg.url]); c.close(); c, pg = fresh(br, 'plan2', APP + '#my-plan', '', 360, 740); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    out('P6 one schedule, three views [the bar on #my-plan, its tabs]', [pg.evaluate(HAS('[data-lc145-snav]')), pg.evaluate("Array.from(document.querySelectorAll('[data-lc145-snav] a')).map(a => a.textContent)"), pg.evaluate("(document.querySelector('[data-lc145-snav] a.is-on') || {}).textContent || ''")])
    pg.evaluate("location.hash = '#schedule'"); pg.wait_for_timeout(1500)
    out('P7 the bar on #schedule too', [pg.evaluate(HAS('[data-lc145-snav]')), pg.evaluate("(document.querySelector('[data-lc145-snav] a.is-on') || {}).textContent || ''"), pg.evaluate(OVER)])
    out('P8 the snapshot for the framework video reached the server', len(new('lc147_plan_put')) >= 1 and new('lc147_plan_put')[-1]['p_token'] == TOK)
    c.close()
    # ---------- 2. the review: the Working Point, the fix, free AI in two taps ----------
    c, pg = fresh(br, 'review', APP + '#home', '', 360, 740)
    pg.evaluate("localStorage.removeItem('lc92-ai'); window.__fw = []; Framework.coachAdd = function (k) { window.__fw.push(k); return { text: 'x' }; }")
    sheet(pg); pg.wait_for_timeout(900)
    rv = pg.evaluate(TXT('.lc129-sheet [data-lc135-rev]'))
    pg.evaluate("(document.querySelector('.lc129-sheet .lc145-leak')||document.body).scrollIntoView()"); pg.screenshot(path='/tmp/r9112-rev.png')
    out('R1 the review makes its Working Point [framework call, the line, Fix this with Pro]', [len(pg.evaluate("window.__fw")) >= 1, 'Added to your training schedule as a Working Point' in rv, pg.evaluate(HAS('.lc129-sheet [data-lc135-rev] [data-lc145-support]'))])
    out('R2 the ✨ button on the review', pg.evaluate("(document.querySelector('.lc129-sheet [data-lc92=\\'explain\\']') || {}).textContent || ''"))
    click(pg, '.lc129-sheet [data-lc92="explain"]', 1200)
    q = pg.evaluate(TXT('.lc146-sheet'))
    out('R3 no key yet: the 2-tap sheet [Google AI Studio link, Paste my key, other providers]', ['Open Google AI Studio' in q, pg.evaluate(HAS('.lc146-sheet [data-lc146-paste]')), 'Other providers' in q])
    pg.evaluate("window.__t = []; LC92.test = async function (c) { window.__t.push(c); return { model: 'gemini-flash-latest' }; }; navigator.clipboard.readText = async () => 'AIzaSyTESTKEY1234567890abcdefgh';")
    # with the key saved the explanation is asked for at once: the provider answers here, so nothing leaves the machine
    pg.route('https://generativelanguage.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=_json.dumps({'candidates': [{'content': {'parts': [{'text': '{"headline":"One look back first","what_happened":"Their last move came first.","action_step":"Ask what their last move did."}'}]}}]})))
    click(pg, '.lc146-sheet [data-lc146-paste]', 1600)
    out('R4 Paste my key [provider read from the key, tested, saved on this device]', [pg.evaluate("window.__t.length && window.__t[0].prov"), pg.evaluate("JSON.parse(localStorage.getItem('lc92-ai') || '{}').prov"), pg.evaluate("LC92.on()")])
    out('R5 phone [overflow]', pg.evaluate(OVER))
    c.close()
    # ---------- 3. the automatic messages in the person's language ----------
    c, pg = fresh(br, 'lang', APP + '#home', '', 390, 844)
    pg.evaluate("try { delete window.Translator } catch (e) {} window.Translator = undefined")
    pg.evaluate("LC117.set('fr', { quiet: true })"); pg.wait_for_timeout(1500)
    sheet(pg); pg.wait_for_timeout(2500)
    out('T1 no on-device translator: the automatic message is translated by the server [cache asked, function asked, text]', [len(new('lc146_tr_get')) >= 1, len(new('translate')) >= 1,
        pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m p')).some(p => p.textContent.indexOf('Super, tu es là.') >= 0)")])
    out('T2 the language note [automatic messages in your language, Kyenzo answers in English or Dutch]', 'The automatic messages come in your language' in pg.evaluate("(document.querySelector('[data-lc135-note]') || {}).textContent || ''"))
    c.close()
    # ---------- 4. student games for Kyenzo ----------
    c, pg = fresh(br, 'students', APP + '#home', '', 390, 844)
    pg.evaluate("""LC119._t.all = async () => [{ id: 'cc:77', site: 'chesscom', color: 'w', res: 'loss', t: Date.now(), pgn: '[White "anna_b"]\\n[Black "SecretOpponent"]\\n[WhiteElo "1180"]\\n\\n1. e4 e5 2. Nf3 Nc6 0-1',
      ana: { v: 1, op: 'Italian Game', worst: [{ i: 2, san: 'Nf3', best: 'Bc4', k: 'M', ph: 'opening', loss: 30, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' }], top: [] } }]""")
    n = pg.evaluate("LC147.upload()"); pg.wait_for_timeout(500)
    put = new('lc147_put')
    out('S1 analysed games go to Kyenzo with the permission [sent, one game, the moment, the opponent name stays on the device]', [n, len(put) and len(put[-1]['p_games']), put and put[-1]['p_games'][0]['moments'][0]['kind'], 'SecretOpponent' not in _json.dumps(put)])
    pg.evaluate("localStorage.setItem('lc141', JSON.stringify({ c: { master: true, game: false } })); localStorage.removeItem('lc147')")
    out('S2 games switched off: nothing is sent', pg.evaluate("LC147.upload()"))
    c.close()
    # ---------- 5. the framework video ----------
    c, pg = fresh(br, 'video', APP + '#home', OWNER, 1280, 900)
    pg.evaluate("location.hash = '#fw-record?t=" + TOK + "'"); pg.wait_for_timeout(2500)
    out('F1 #fw-record [their name, the canvas 720 x 1280, slides, Record]', [pg.evaluate(TXT('.lc147-page h1')), pg.evaluate("(() => { const c = document.querySelector('#lc147-cv'); return c ? [c.width, c.height] : null; })()"),
        pg.evaluate("LC147._t.R.slides.length"), pg.evaluate(HAS('[data-lc147=rec]'))])
    pg.screenshot(path='/tmp/r9112-fw.png')
    click(pg, '[data-lc147=next]', 400)
    out('F2 next slide', pg.evaluate("LC147._t.R.i"))
    pg.evaluate("document.body.insertAdjacentHTML('beforeend', '<div id=fake><form data-lc129-reply=\"tokABC12345\"></form></div>'); LC147._t.decorate()")
    out('F3 every DM thread gets Record framework video', pg.evaluate("(document.querySelector('#fake [data-lc147-rec]') || {}).getAttribute ? document.querySelector('#fake [data-lc147-rec]').getAttribute('href') : ''"))
    out('F4 a video message shows as a video', pg.evaluate("LC147.videoHTML({ video: 'https://wllljllajadiwjdsageu.supabase.co/storage/v1/object/public/lc147-videos/tok12345/abc123456.webm' }).indexOf('<video') === 0"))
    c.close()
    # ---------- 6. the tour says schedule the way Kyenzo does ----------
    c, pg = fresh(br, 'tour', APP + '#home', '', 1280, 900)
    sp = pg.evaluate("LC132._t.TOURS.app.concat(LC132._t.TOURS.pro).map(s => LC132._t.spoken(s)).join(' ')")
    out('V1 spoken text [no schedule, skedule, the card text keeps schedule]', ['schedule' in sp, 'skedule' in sp, pg.evaluate("LC132._t.TOURS.pro.some(s => /schedule/.test(s.text))")])
    out('B1 build [lc146, lc147 inline equal, inits wired, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [await one('lc146'), await one('lc147'), html.indexOf('LC146.init()') > 0 && html.indexOf('LC147.init()') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
