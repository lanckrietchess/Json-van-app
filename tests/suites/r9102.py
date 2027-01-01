# r9102 (9.102.0): real Chromium, Supabase stubbed.
# LC135: the complete review (every mistake open, Previous / Next, Triple-T in the text, every MSPC step explained, Specifics with
#        the pawn structure, the Working Point / Alarm Signal / Active Thought defined), "I've seen my review: what's next?" =
#        lc138_step review_done -> the tour message with its two buttons (and the last 100 games started in the background).
# LC138: back from the tour the schedule card; #my-plan with 3 tabs (As-Is: the estimate within 75 of the rating, the phases,
#        strengths / weaknesses; Mistakes & Working Points: only legal moves of their games; What to do next) and the download
#        (a real .html file); opening the plan = plan_open (with the weakness) -> the Pro offer; the first time the offer is on
#        screen = offer_seen, the clock counts down from the server's time; "Upgrade to Pro" (pro_click + the checkout),
#        "Maybe another offer" -> the choice (the book, the free trial / free version); empty and partial plans; the owner's
#        texts in #dm-funnel; phone width.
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
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9102-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(PRE)
    # 9.105.0: this suite tests the DM review / tour / offer mechanics of 9.99-9.102; LC140's DM-first road (install step, automatic
    # next message) is off here and covered by r9105
    pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off', road: 'tour' } }))")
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
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = fresh(br, 'flow', APP + '#home')
    sheet(pg)
    # ---------- 1. the complete review ----------
    out('V1 complete review [3 chips, none locked, Mistake 1 of 3, Previous off, no lock note]', [pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc135-pick]').length"), pg.evaluate("document.querySelectorAll('.lc135-chip.is-locked').length"),
        pg.evaluate(TXT('[data-lc135-pos]')), pg.evaluate("document.querySelector('[data-lc135-step=\"-1\"]').disabled"), pg.evaluate("!document.querySelector('[data-lc135-locknote]')")])
    rev = pg.evaluate(TXT('.lc129-sheet [data-lc135-rev]'))
    out('V2 his systems in the text [Triple-T, Think / Theory / Trim, the 4 MSPC steps explained, the 3 definitions]', ['Triple-T' in rev and 'Think' in rev and 'Theory' in rev and 'Trim' in rev,
        'Move, the 1st MSPC step, means' in rev, 'Specifics, the 2nd step, means' in rev, 'Priorities, the 3rd step' in rev, 'Calculation, the 4th step' in rev,
        'Working Point = the one habit' in rev and 'Alarm Signal = the moment' in rev and 'Active Thought = the exact question' in rev])
    out('V3 Specifics reads the structure of this position [the centre]', 'centre' in pg.evaluate(TXT('.lc129-sheet .lc135-mspc li:nth-child(2)')))
    click(pg, '.lc129-sheet [data-lc135-step="1"]', 600)
    out('V4 Next [Mistake 2 of 3, the second chip on]', [pg.evaluate(TXT('[data-lc135-pos]')), pg.evaluate("document.querySelector('[data-lc135-pick=\"1\"]').classList.contains('is-on')")])
    click(pg, '.lc129-sheet [data-lc135-step="1"]', 600)
    out('V5 the last one [Mistake 3 of 3, Next off]', [pg.evaluate(TXT('[data-lc135-pos]')), pg.evaluate("document.querySelector('[data-lc135-step=\"1\"]').disabled")])
    click(pg, '.lc129-sheet [data-lc135-step="-1"]', 600)
    out('V6 Previous [Mistake 2 of 3]', pg.evaluate(TXT('[data-lc135-pos]')))
    click(pg, '.lc129-sheet [data-lc135-board]', 900)
    out('V7 the board opens large and closes with × [overlay, ×]', [pg.evaluate(HAS('#lc135-ov')), pg.evaluate(HAS('#lc135-ov [data-lc135-close]'))])
    click(pg, '[data-lc135-close]', 300)
    out('V8 ×: gone, the DM stays', [pg.evaluate("!document.querySelector('#lc135-ov')"), pg.evaluate(HAS('.lc129-sheet'))])
    # ---------- 2. review done -> the tour message ----------
    click(pg, '.lc129-sheet [data-lc135-next]', 1500)
    out('W1 I have seen my review [the step, the waiting message with 10 to 100 games and the Pro Tour, two buttons, the review marked done]', [steps()[:1],
        '10 to 100 games' in pg.evaluate(TXT('.lc129-sheet [data-lc129-list]')), pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc138-cta=tour] [data-lc135-tour]').length"), pg.evaluate(HAS('.lc129-sheet [data-lc135-after]'))])
    out('W2 the last 100 games start in the background', pg.evaluate("window.__mf && window.__mf.slice(0, 3)"))
    click(pg, '.lc129-sheet [data-lc135-next]', 300)
    out('W3 no second button, no second step', [pg.evaluate("!document.querySelector('.lc129-sheet [data-lc135-next]')"), steps().count('review_done')])
    # ---------- 3. the tour -> the schedule card ----------
    pg.evaluate("localStorage.setItem('lc132-mute', 'true')")
    click(pg, '.lc129-sheet [data-lc135-tour="manual"]', 1500)
    out('T1 the tour starts from the message [running, the DM closed]', [pg.evaluate("LC132.running()"), pg.evaluate("!document.querySelector('.lc129-sheet')")])
    for i in range(8): click(pg, '#lc132-card [data-lc132=next]', 500)
    out('T2 the last stop points to the schedule', 'training schedule' in pg.evaluate(TXT('#lc132-card')))
    click(pg, '#lc132-card [data-lc132=dm]', 1600)
    out('T3 back in the DM [tour_done step, the schedule card, tour buttons say done]', ['tour_done' in steps(), pg.evaluate(HAS('.lc129-sheet [data-lc138-open]')), 'Tour done' in pg.evaluate(TXT('.lc129-sheet [data-lc138-cta=tour]'))])
    # ---------- 4. the plan ----------
    click(pg, '.lc129-sheet [data-lc138-open]', 3500)
    out('P1 the card opens #my-plan [hash, the DM closed, 3 tabs, download, print]', [pg.evaluate("location.hash"), pg.evaluate("!document.querySelector('.lc129-sheet')"),
        pg.evaluate("Array.from(document.querySelectorAll('[data-lc138-tab]')).map(b => b.innerText)"), pg.evaluate(HAS('[data-lc138-dl]')), pg.evaluate(HAS('[data-lc138-print]'))])
    est = pg.evaluate("LC138._t.model() && LC138._t.model().est")
    out('P2 As-Is [an estimate within 75 of the rating, the phases, the middlegame as the leak, strengths and weaknesses]', [bool(est) and abs(est['est'] - est['base']) <= 75, est and est['from'],
        pg.evaluate("document.querySelectorAll('.lc138-phc').length"), pg.evaluate("Array.from(document.querySelectorAll('.lc138-phc.is-leak b')).map(b => b.innerText)"),
        pg.evaluate("document.querySelectorAll('.lc138-sw li').length >= 3")])
    click(pg, '[data-lc138-tab="mist"]', 400)
    ms = pg.evaluate("LC138._t.model().mistakes.map(x => x.san)")
    out('P3 Mistakes [the reviewed game first, the illegal Ke2 of a game left out, boards, the three Working Point lines]', [ms[:3], 'Ke2' not in ms, pg.evaluate("document.querySelectorAll('.lc138-m svg').length") == len(ms),
        pg.evaluate("Array.from(document.querySelectorAll('.lc138-m')[0].querySelectorAll('.lc138-wp b')).map(b => b.innerText)")])
    click(pg, '[data-lc138-tab="next"]', 400)
    nx = pg.evaluate(TXT('[data-lc138-panel]'))
    out('P4 What to do next [the segment, 4 weeks, 3 sessions, before every game, pick my days]', ['1200 - 1600 Elo' in nx or '800 - 1200 Elo' in nx, 'Week 4' in nx, '3 sessions' in nx, 'Before every game' in nx, pg.evaluate(HAS('[data-lc138-panel] a[href="#schedule"]'))])
    with pg.expect_download() as dl:
        click(pg, '[data-lc138-dl]', 600)
    d = dl.value; path = d.path(); txt = open(path, encoding='utf-8').read()
    out('P5 the download [a .html file, the 3 parts, boards, no script]', [d.suggested_filename, txt.startswith('<!DOCTYPE html>'), '1. As-Is situation' in txt and '2. Mistakes & Working Points' in txt and '3. What to do next' in txt, '<svg' in txt, '<script' not in txt])
    pg.wait_for_timeout(2600)
    pc = [x for x in calls('lc138_step') if x.get('p_event') == 'plan_open']
    out('P6 opening the plan = plan_open, once, with the weakness', [len(pc), bool(((pc or [{}])[0].get('p_data') or {}).get('weak'))])
    out('M1 phone [no overflow on the plan]', pg.evaluate(OVER))
    # ---------- 5. the offer ----------
    sheet(pg); pg.wait_for_timeout(1800)
    out('O1 the Pro offer in the DM [the big blue button first, Maybe another offer under it]', [pg.evaluate(TXT('.lc129-sheet [data-lc138-pro]')), pg.evaluate("(() => { const a = document.querySelector('.lc129-sheet [data-lc138-pro]'), b = document.querySelector('.lc129-sheet [data-lc138-other]'); return !!a && !!b && a.getBoundingClientRect().top < b.getBoundingClientRect().top && a.getBoundingClientRect().height > b.getBoundingClientRect().height; })()"),
        pg.evaluate(TXT('.lc129-sheet [data-lc138-other]'))])
    pg.evaluate("document.querySelector('.lc129-sheet [data-lc138-offer]').scrollIntoView()"); pg.wait_for_timeout(2500)
    t1 = pg.evaluate(TXT('.lc129-sheet [data-lc138-timer]'))
    out('O2 the clock starts when the offer is on screen [offer_seen once, the countdown, 10 tokens]', [steps().count('offer_seen'), 'Join within' in t1, '10 free tokens' in t1])
    pg.wait_for_timeout(2100)
    t2 = pg.evaluate(TXT('.lc129-sheet [data-lc138-timer]'))
    out('O3 it counts down', t1 != t2)
    click(pg, '.lc129-sheet [data-lc138-other]', 1500)
    out('O4 Maybe another offer [the step, the choice message: the book and the free road, the button says below]', ['other_offer' in steps(), pg.evaluate(HAS('.lc129-sheet [data-lc138-choice=book]')), pg.evaluate(HAS('.lc129-sheet [data-lc138-choice=trial]')),
        pg.evaluate("document.querySelector('.lc129-sheet [data-lc138-other]').disabled")])
    click(pg, '.lc129-sheet [data-lc138-choice=trial]', 900)
    out('O5 keep the free version [the step, no second offer, the DM steps aside]', ['choice_trial' in steps(), pg.evaluate("!window.__lc90.some(o => o && o.from === 'dm-choice')"), pg.evaluate("!document.querySelector('.lc129-sheet:not(.lc129-page)')")])
    sheet(pg); pg.wait_for_timeout(800)
    click(pg, '.lc129-sheet [data-lc138-choice=book]', 1800)
    out('O6 the book [the step, the link followed]', ['choice_book' in steps(), pg.evaluate("location.hash")])
    sheet(pg); pg.wait_for_timeout(800)
    click(pg, '.lc129-sheet [data-lc138-pro]', 1000)
    pg.wait_for_timeout(1500); out('O7 Start Pro [pro_click, the one offer sheet opens, no checkout behind their back, the DM steps aside]', ['pro_click' in steps(), pg.evaluate("!!document.querySelector('.lc173-sheet [data-lc173]')"), pg.evaluate("window.__co"), pg.evaluate("!document.querySelector('.lc129-sheet:not(.lc129-page)')")])
    c.close(); EXTRA.clear(); S.update({'offer_seen_at': None, 'other': False, 'choice': None})
    # ---------- empty and partial plans ----------
    c, pg = fresh(br, 'empty', APP + '#home', "localStorage.removeItem('lc42-onb'); localStorage.removeItem('lc126-inv')", games=False)
    n0 = len(calls('lc138_step')); pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(3500)
    tx = pg.evaluate(TXT('[data-lc138-page]'))
    # 9.111.0 (LC145): a plan without any game is never an empty page: ONE step (the username), the example and the options
    out('E1 an empty plan [the empty card with one step, the username form, never undefined / NaN, no plan_open without an invite]', [pg.evaluate(HAS('[data-lc138-page] [data-lc145-empty]')), pg.evaluate(HAS('[data-lc145-form] input[name=u]')), 'undefined' not in tx and 'NaN' not in tx, len(calls('lc138_step')) - n0])
    out('E2 no made-up mistakes', pg.evaluate("document.querySelectorAll('[data-lc138-page] .lc138-m').length") == 0)
    c.close()
    c, pg = fresh(br, 'partial', APP + '#home', games=False)
    pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(3000)
    out('E3 only the reviewed game [the estimate from its rating, phases from the game, 3 mistakes]', [pg.evaluate("LC138._t.model().est && LC138._t.model().est.base"), pg.evaluate("LC138._t.model().phases.map(p => p.src)"), pg.evaluate("LC138._t.model().mistakes.length")])
    c.close()
    # ---------- owner: the texts ----------
    c, pg = fresh(br, 'owner', APP + '#dm-funnel', OWNER, 1280, 900)
    pg.wait_for_timeout(1500)
    out('A1 the owner card [the texts, the bonus, the links]', [pg.evaluate(HAS('[data-lc138-cfg] [name=offer_body]')), pg.evaluate("document.querySelector('[data-lc138-cfg] [name=bonus_tokens]').value"), pg.evaluate("document.querySelector('[data-lc138-cfg] [name=book_href]').value")])
    pg.evaluate("document.querySelector('[data-lc138-cfg] [name=bonus_minutes]').value = '45'"); click(pg, '[data-lc138-cfg] button[type=submit]', 900)
    out('A2 save [the settings sent]', [(x.get('p') or {}).get('bonus_minutes') for x in calls('lc138_cfg_save')][-1:])
    out('A3 embedded copies [lc138, lc135, lc129, lc72, lc132, lc122] + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; }; return [await one('lc138'), await one('lc135'), await one('lc129'), await one('lc72'), await one('lc132'), await one('lc122'), LC138.version, CONFIG.version]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
