# r9113 (9.113.0): real Chromium, Supabase stubbed.
#  A. the DM claim: ONE username box (a profile link or a name); a name on both sites asks which one; the no-account road.
#  B. no account: a rating guess -> one of Kyenzo's own lost games from that rating, reviewed by the same first review.
#  C. Home: today's puzzle from their own mistakes with the streak, their latest game's turning point.
#  D. feedback after a feature (one card, stars, an optional line), why not Pro (four chips).
#  E. the schedule's support sheet: the estimate (never a promise), What's inside Pro, the LC99 terms with an UNTICKED box, then Stripe.
#  F. #upgrades: What's inside Pro counted from the course data. #schedule: the reminder switch -> the server.
#  G. owner: the Proof inbox (approve = landing), the Student review button in the Studio menu, a YouTube review plays in the DM.
#  H. the automatic messages in Dutch from the fixed translations (no live translation call). Phone widths. Build.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
NEW = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.', 'at': '2026-12-13T09:00:00Z'}]
STATE = {'messages': list(WELCOME)}
DEMO_PGN = '[Event "Live Chess"]\n[White "Lanckrietchess_YT"]\n[Black "Opponent"]\n[Result "0-1"]\n[WhiteElo "1010"]\n[BlackElo "1030"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1'
PROOF = [{'id': 7, 'kind': 'progress', 'name': 'bob_b', 'site': 'lichess', 'start_r': 1200, 'peak_r': 1290, 'days': None, 'body': 'Over 20 analysed games: Mistakes per game 4.0 → 1.0.', 'status': 'pending', 'created_at': '2026-12-17T09:00:00Z'}]
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    mo = month_api(u, args)
    if mo is not None: return J(r, mo)
    if '/functions/v1/translate' in u: CALLS.append(['translate', args]); return J(r, {'ok': True, 'out': {}})
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off'})
        if fn == 'lc136_session':
            return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': not args.get('p_token'), 'source': args.get('p_source'), 'platform': args.get('p_platform') or '',
                         'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': bool(args.get('p_username')), 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': STATE['messages']})
        if fn == 'lc148_demo_game': return J(r, {'ok': True, 'id': 'g77', 'pgn': DEMO_PGN, 'color': 'w', 'rating': 1010, 'opening': 'Italian Game', 'date': '2024-03-01'})
        if fn == 'lc148_proof_list': return J(r, {'ok': True, 'items': PROOF, 'pending': len(PROOF)})
        if fn == 'lc148_proof_decide': return J(r, {'ok': True, 'status': 'approved' if args.get('p_ok') else 'rejected', 'item': 3})
        if fn in ('lc148_sched_set',): return J(r, {'ok': True, 'days': args.get('p_days')})
        if fn in ('lc148_feedback', 'lc148_proof_add', 'lc100_consent_note', 'lc138_step', 'lc129_card', 'lc135_event', 'lc94_step', 'lc139_reason', 'lc137_variant', 'lc146_tr_get'):
            return J(r, {'ok': True, 'out': {}})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
SITES = {'both': 'anna_both'}
def chesscom(r):
    n = r.request.url.split('/pub/player/')[-1].split('/')[0].split('?')[0] if '/pub/player/' in r.request.url else ''
    if n == SITES['both']: return r.fulfill(status=200, content_type='application/json', body='{"username": "anna_both"}')
    return r.fulfill(status=404, content_type='application/json', body='{}')
def lichess(r):
    if '/api/user/' + SITES['both'] in r.request.url: return r.fulfill(status=200, content_type='application/json', body='{"id": "anna_both"}')
    return r.fulfill(status=404, content_type='application/json', body='{}')
GAMES = """(() => { const out = []; for (let i = 0; i < 12; i++) out.push({ id: 'g' + i, site: 'chesscom', color: 'w', res: i % 3 ? 'loss' : 'win', opp: 'bob' + i, t: Date.now() - i * 864e5,
  pgn: '[White "anna_b"]\\n[Black "x"]\\n[Result "' + (i % 3 ? '0-1' : '1-0') + '"]\\n[WhiteElo "' + (1180 + i) + '"]\\n[BlackElo "1200"]\\n\\n1. e4 e5',
  ana: { v: 1, n: 30, lk: { M: 1, S: 2, P: 1, C: 0, T: 0 }, wl: { M: 10, S: 30, P: 8, C: 0, T: 0 }, bl: 1, mi: 2, in: 1, best: 6, good: 10, acc: 74,
    ph: { opening: { bl: 0, mi: 0 }, middlegame: { bl: 1, mi: 2 }, endgame: { bl: 0, mi: 0 } }, op: i % 2 ? 'Caro-Kann Defense' : 'Italian Game',
    worst: [{ i: 6, san: 'Qxe5+', best: 'Qxf7#', k: 'P', cls: 'blunder', ph: 'opening', loss: 40 - i, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4' }] } }); return out; })()"""
def fresh(br, tag, url, pre='', w=1280, h=900, wait=3500, lc140=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9113-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', chesscom)
    pg.route('https://lichess.org/**', lichess)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if not lc140: pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    else: pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: true, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- A. the claim: one box, both sites ----------
    c, pg = fresh(br, 'claim', APP + '?src=ig_bio', NEW, 390, 844, 5000)
    out('A1 one username box [visible inputs, its label, the no-account link]', [pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet [data-lc140-claim] input')).filter(i => i.type !== 'hidden').length"),
        pg.evaluate(TXT('.lc129-sheet [data-lc140-claim] label')), pg.evaluate(TXT('.lc129-sheet [data-lc148-noacc-open]'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'anna_both'; f.requestSubmit(); })()"); pg.wait_for_timeout(1500)
    out('A2 a name on both sites [the question, two buttons, no review yet]', [pg.evaluate(TXT('.lc129-sheet [data-lc140-both] p')), pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc140-site]').length"), len(calls('lc136_session')) and (last('lc136_session') or {}).get('p_username') or ''])
    out('A3 phone [overflow with the question open]', pg.evaluate(OVER))
    click(pg, '.lc129-sheet [data-lc140-site="lichess"]', 2500)
    s = last('lc136_session') or {}
    out('A4 Lichess picked [the name, the site]', [s.get('p_username'), s.get('p_site')])
    c.close()
    CALLS.clear()
    c, pg = fresh(br, 'claim2', APP + '?src=ig_bio', NEW, 390, 844, 5000)
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'only_here'; f.requestSubmit(); })()"); pg.wait_for_timeout(2500)
    s = last('lc136_session') or {}
    # 9.125.0: a name that neither site knows is a typo: said at once, no review that cannot work
    out('A5 a name found on neither site [no review, no question, the words]', [s.get('p_username') or '', pg.evaluate("document.querySelectorAll('[data-lc140-site]').length"), pg.evaluate(TXT('.lc129-sheet [data-lc140-claim] [data-lc140-err]'))])
    c.close()
    # ---------- B. no account ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    c, pg = fresh(br, 'demo', APP + '?src=tt_bio', NEW, 390, 844, 5000)
    click(pg, '.lc129-sheet [data-lc148-noacc-open]', 400)
    out('B1 No account? [the question, six rating chips]', [pg.evaluate(TXT('.lc129-sheet [data-lc148-noacc] p'))[:40], pg.evaluate("document.querySelectorAll('.lc129-sheet [data-lc148-rate]').length")])
    click(pg, '.lc129-sheet [data-lc148-rate="1000"]', 6000)
    out('B2 a rating picked [asked for a game near 1000, the claim is Kyenzo\'s game, funnel dm_demo]', [(last('lc148_demo_game') or {}).get('p_rating'), pg.evaluate("(LC140._t.st().claim || {}).site"),
        any(a.get('p_step') == 'dm_demo' for a in calls('lc94_step')) or any('dm_demo' in _json.dumps(a) for a in calls('lc94_step'))])
    out('B3 the review says whose game it is [the note on top]', pg.evaluate(TXT('.lc42-tease [data-lc148-demo-note]'))[:60])
    out('B4 the game list for the review [one game, his side, no opponent name]', pg.evaluate("LC39._t.games('kyenzo', 'Kyenzo', 10).then(g => [g.length, g[0].color, g[0].opp])"))
    pg.screenshot(path='/tmp/r9113-demo.png')
    c.close()
    # ---------- C. Home: today's puzzle and the latest game ----------
    CALLS.clear()
    c, pg = fresh(br, 'home', APP + '#home', '', 390, 844, 3000, False)
    pg.evaluate("LC119._t.all = async () => " + GAMES); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800)
    out('C1 Home [today\'s puzzle, the streak line, the latest game, its turning point]', [pg.evaluate(HAS('[data-lc148-home] [data-lc148-daily]')), 'Start a streak today' in pg.evaluate(TXT('[data-lc148-home]')),
        pg.evaluate(HAS('[data-lc148-home] [data-lc148-last]')), 'move 4.Qxe5+' in pg.evaluate(TXT('[data-lc148-home]'))])
    click(pg, '[data-lc148-daily]', 1200)
    out('C2 Solve it [a sheet with the board and the question]', [pg.evaluate(HAS('.lc148-pz [data-lc148-board]')), 'Find the better move' in pg.evaluate(TXT('.lc148-pz'))])
    pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    pg.evaluate("LC148._t.solvedToday('g0:6')"); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800)
    out('C3 solved [1 day in a row on Home]', '🔥 1 day in a row' in pg.evaluate(TXT('[data-lc148-home]')))
    out('C4 phone [overflow]', pg.evaluate(OVER))
    pg.screenshot(path='/tmp/r9113-home.png')
    # ---------- D. feedback after a feature, why not Pro ----------
    pg.evaluate("LC148._t.put({ fb: { 'my-plan': 'q' }, fbDay: '' }); LC148._t.askNow()"); pg.wait_for_timeout(400)
    out('D1 one feedback card [the question, five stars]', [pg.evaluate(TXT('[data-lc148-fb] p')), pg.evaluate("document.querySelectorAll('[data-lc148-fb] [data-lc148-star]').length")])
    click(pg, '[data-lc148-fb] [data-lc148-star="4"]', 300)
    pg.evaluate("document.querySelector('[data-lc148-fbtext]').value = 'more examples'"); click(pg, '[data-lc148-fbsend]', 800)
    f = last('lc148_feedback') or {}
    out('D2 sent [feature, rating, text, the card gone]', [f.get('p_feature'), f.get('p_rating'), f.get('p_text'), pg.evaluate(HAS('[data-lc148-fb]'))])
    pg.evaluate("LC148._t.put({ fb: { 'my-plan': 'done', 'system': 'q' } }); LC148._t.askNow()"); pg.wait_for_timeout(300)
    out('D3 never twice a day', pg.evaluate(HAS('[data-lc148-fb]')))
    pg.evaluate("document.querySelector('#view').insertAdjacentHTML('beforeend', '<div id=why>' + LC148.whyHTML() + '</div>')"); click(pg, '#why [data-lc148-whyc="price"]', 600)
    out('D4 why not Pro [four chips, the reason logged, thanks]', [any(a.get('p_code') == 'why_price' or 'why_price' in _json.dumps(a) for a in calls('lc139_reason')), pg.evaluate(TXT('#why'))])
    c.close()
    # ---------- E. the support sheet: estimate, inside Pro, the pay box ----------
    CALLS.clear()
    c, pg = fresh(br, 'pay', APP + '#home', '', 390, 844, 3000, False)
    pg.evaluate("LC119._t.all = async () => " + GAMES)
    pg.evaluate("window.__co = []; LC44.checkout = async function () { window.__co.push(Array.from(arguments)); return true; }")
    pg.evaluate("LC145.refreshGain()"); pg.wait_for_timeout(800)
    pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    click(pg, '[data-lc138-tab="mist"]', 700)
    out('E1 every leak has a free first sample', [pg.evaluate("document.querySelectorAll('#view .lc145-leak').length") >= 1, pg.evaluate("Array.from(document.querySelectorAll('#view .lc145-leak')).every(l => !!l.querySelector('a[data-lc145-work]'))")])
    click(pg, '#view [data-lc145-support]', 900)
    pg.wait_for_timeout(700); sh = pg.evaluate("(document.querySelector('.lc173-sheet') || {}).textContent || ''")
    out('E2 the offer sheet [what the leaks cost now, not a promise, what is open, when which amount is paid]', [bool(__import__('re').search(r'cost you about \d+ Elo right now', sh)), 'not a promise' in sh, bool(__import__('re').search(r'My full opening repertoire: [\d,]+ openings, [\d,]+ chapters, [\d,]+ lines', sh)), pg.evaluate("document.querySelectorAll('.lc173-sheet .lc155-pay tr, .lc173-sheet .lc155-pay li').length") >= 2])
    out('E3 the box [unticked, the pay button off]', [pg.evaluate("document.querySelector('.lc173-sheet [data-lc155-ok]').checked"), pg.evaluate("document.querySelector('.lc173-sheet [data-lc155-buy]').disabled")])
    click(pg, '.lc173-sheet [data-lc155-ok]', 300)
    out('E4 ticked [the pay button on]', pg.evaluate("!document.querySelector('.lc173-sheet [data-lc155-buy]').disabled"))
    out('E5 phone [overflow with the sheet open]', pg.evaluate(OVER))
    pg.screenshot(path='/tmp/r9113-pay.png')
    pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe')); click(pg, '.lc173-sheet [data-lc155-buy]', 1500)
    cn = (MONTH['paid'] or [{}])[-1]
    out('E6 pay [the consent goes along with the words shown, one payment, on to Stripe]', [cn.get('consent'), len(cn.get('consent_text') or '') > 60, len(MONTH['paid']), 'checkout.stripe.com' in pg.url]); pg.goto(APP + '#home'); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    # ---------- F. #upgrades and #schedule ----------
    pg.evaluate("location.hash = '#upgrades'"); pg.wait_for_timeout(1800)
    up = pg.evaluate(TXT('[data-lc148-inside]'))
    out('F1 #upgrades [What\'s inside Pro, counted: lines in openings and repertoires, middlegame positions]', [bool(__import__('re').search(r'\d[\d,]* opening lines in \d+ openings and \d repertoires', up)), 'middlegame positions and how to play them' in up])
    pg.evaluate("localStorage.setItem('lc126-plan', JSON.stringify({ v: 1, at: Date.now(), k: 'S', wp: 'Check loose pieces', days: [1, 3, 6], done: {}, s: [{ id: 'A', title: 'Think: loose pieces', min: 15, steps: ['a'], href: '#think' }, { id: 'B', title: 'Theory: the lesson', min: 20, steps: ['b'], href: '#openings' }, { id: 'C', title: 'Play and Trim', min: 30, steps: ['c'], href: '#trim' }] }))")
    pg.evaluate("location.hash = '#schedule'"); pg.wait_for_timeout(2000)
    ss = last('lc148_sched_set') or {}
    out('F2 #schedule [the reminder switch, on, the plan sent: days, the Working Point, the sessions]', [pg.evaluate(HAS('[data-lc148-remind-on]')), pg.evaluate("document.querySelector('[data-lc148-remind-on]').checked"),
        ss.get('p_days'), ss.get('p_wp'), len(ss.get('p_sessions') or []), ss.get('p_on')])
    click(pg, '[data-lc148-remind-on]', 1200)
    out('F3 switched off [sent again with off]', (last('lc148_sched_set') or {}).get('p_on'))
    c.close()
    # ---------- G. owner: proof inbox, Studio button, YouTube review ----------
    CALLS.clear()
    c, pg = fresh(br, 'owner', APP + '#home', OWNER, 1280, 900, 3500, False)
    pg.evaluate("location.hash = '#growth'"); pg.wait_for_timeout(1500)
    out('G1 #growth links the Proof inbox', pg.evaluate(HAS('[data-lc148-plink] a[href="#proof-inbox"]')))
    pg.evaluate("location.hash = '#proof-inbox'"); pg.wait_for_timeout(1800)
    out('G2 the Proof inbox [one waiting result, its text editable, Approve]', [pg.evaluate("document.querySelectorAll('[data-lc148-pid]').length"), pg.evaluate("document.querySelector('[data-lc148-pbody]').value")[:20], pg.evaluate(HAS('[data-lc148-pok]'))])
    pg.evaluate("document.querySelector('[data-lc148-pbody]').value = 'Bob cut his mistakes from 4 to 1 a game.'"); click(pg, '[data-lc148-pok]', 900)
    d = last('lc148_proof_decide') or {}
    out('G3 approved [id, yes, the edited text, the row gone]', [d.get('p_id'), d.get('p_ok'), d.get('p_body'), pg.evaluate("document.querySelectorAll('[data-lc148-pid]').length")])
    out('G4 a YouTube review plays in the DM', pg.evaluate("LC147.videoHTML({ video: 'https://youtu.be/dQw4w9WgXcQ' }).indexOf('youtube-nocookie.com/embed/dQw4w9WgXcQ') > 0 && LC147.videoHTML({ video: 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ' }) === ''"))
    out('G5 the Student review button is in the Studio menu', pg.evaluate("(async () => (await (await fetch('/lc79.js')).text()).indexOf('data-lc148-studgame') > 0 && typeof LC148.studentReview === 'function')()"))   # 9.114.0: Student game + Student moment
    pg.evaluate("window.LanckrietStudio = window.LanckrietStudio || null"); pg.evaluate("window.__p = []; LC147.pick = async (k, o) => { window.__p.push([k, o]); return { ok: true, empty: true }; }")
    pg.evaluate("window.__ls = window.LanckrietStudio; window.LanckrietStudio = { board: { loadPGN() {}, goto() {} }, rec: { start() {} } }"); pg.evaluate("LC148.studentReview()"); pg.wait_for_timeout(600)
    pg.evaluate("window.LanckrietStudio = window.__ls")
    c.close()
    # ---------- H. the automatic messages from the fixed translations ----------
    CALLS.clear(); STATE['messages'] = list(WELCOME)
    c, pg = fresh(br, 'nl', APP + '?src=ig_bio', NEW, 390, 844, 5000)
    pg.evaluate("try { delete window.Translator } catch (e) {} window.Translator = undefined")
    pg.evaluate("LC117.set('nl', { quiet: true })"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove()); LC129.open()"); pg.wait_for_timeout(3500)
    out('H1 Dutch [the welcome from the fixed translation, no live translation call for it]', [pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m p')).some(p => p.textContent.indexOf('Wat fijn dat je er bent!') === 0)"),
        any("So happy that you made it" in _json.dumps(a) for a in calls('translate'))])
    out('H2 build [lc148 inline equal, init + afterRender wired, lc140 / lc145 / lc146 / lc42 equal, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [await one('lc148'), html.indexOf('LC148.init()') > 0 && html.indexOf('LC148.afterRender(route)') > 0, (await one('lc140')) && (await one('lc145')) && (await one('lc146')) && (await one('lc42')), CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
