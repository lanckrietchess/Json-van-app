# r994 (9.94.0): real Chromium, Supabase / Stripe / Chess.com stubbed.
# LC126: the personal invite (?inv= kept, the address cleaned, opened anonymously, claimed after sign-in with the card of the first
#        review's biggest mistake), the board card in the coach chat drawn as a PNG with "Save image", #fix-moment (a wrong move, the
#        better move, Kyenzo's next message asked, the schedule link), the Level 2 sheet block, #schedule (3 days, the message, today's
#        session on Home), #progress, #system (the one lesson for the primary Working Point, what each leak costs, "Make my framework"
#        reading 200 games), the opening exit under a Trim report, the note after a new game (bell + LC88 step), Pre-Game Focus.
# LC127: #premove (six endgames, the clock by rating, a move, a premove played or dropped).
# LC128: #upgrades (the price as a week, the GPS table, Gift a Friend), #vip (features, Vault, clubs), #review-vault (locked: the box,
#        the checkout with the exact words; VIP: the videos), the question before Manage subscription.
# LC122: the quick reply and the personal app link in the Inbox composer.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
MIST = {'ply': 6, 'no': 4, 'loss': 600, 'fen': FEN, 'played': {'san': 'Qxf7+', 'from': 'h5', 'to': 'f7', 'promotion': ''}, 'bestUci': 'd2d3', 'bestSan': 'd3', 'replyUci': 'e8f7', 'replySan': 'Kxf7', 'k': 'M'}
ONB = "Store.set('lc42-onb', { step: 'sys', m: { list: [%s], idx: 0 } })" % _json.dumps(MIST)
CARD = {'fen': FEN, 'from': 'h5', 'to': 'f7', 'bfrom': 'd2', 'bto': 'd3', 'san': 'Qxf7+', 'best': 'd3', 'no': 4, 'side': 'w', 'title': 'Move 4: Qxf7+ · better: d3', 'text': 'The queen can be taken by the king.'}
CALLS = []
S = {'rv': {'ok': True, 'access': False, 'why': '', 'items': [{'id': 1, 'title': 'The rook ending he did not see', 'category': 'Endgames', 'level': '1200-1600', 'summary': 'Lucena in a real game', 'video_url': '', 'pgn': '', 'has_video': True, 'has_game': True}, {'id': 2, 'title': 'The Caro-Kann trap', 'category': 'Openings', 'level': '', 'summary': '', 'video_url': '', 'pgn': '', 'has_video': True, 'has_game': False}]}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
WS = '11111111-1111-1111-1111-111111111111'
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': [{'id': 'l1', 'handle': 'anna.chess', 'platform': 'instagram', 'last_text': 'REVIEW', 'last_dir': 'in', 'last_at': '2026-12-08T09:00:00Z', 'stage': 1, 'tags': []}], 'members': []},
  'smm_lead_get': {'ok': True, 'lead': {'id': 'l1', 'handle': 'anna.chess', 'platform': 'instagram', 'stage': 1, 'tags': [], 'last_in_at': '2026-12-08T09:00:00Z', 'can_api': True}, 'messages': [{'id': 'm1', 'dir': 'in', 'body': 'REVIEW', 'at': '2026-12-08T09:00:00Z'}], 'drafts': []},
  'smm_profile': {'ok': True, 'app': True, 'email': None, 'lead': {'id': 'l1'}}, 'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []}, 'smm_abtests_report': {'ok': True, 'tests': []}}
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 4})
        if fn == 'lc126_invite_claim': return J(r, {'ok': True, 'imported': 4, 'sent': True})
        if fn == 'lc126_dm': return J(r, {'ok': True, 'sent': args.get('p_event') in ('inv_fixed', 'schedule')})
        if fn == 'lc72_me': return J(r, {'ok': True, 'code': '', 'title': '', 'tier': 0, 'owner': False, 'unread': 0, 'priority_tokens': 5, 'review_tokens': 20})
        if fn == 'lc72_chat_get': return J(r, {'ok': True, 'allowed': True, 'priority': False, 'msgs': [
            {'id': 1, 'owner': False, 'kind': 'import', 'body': 'Instagram · REVIEW', 'cta': None, 't': '2026-12-08T08:00:00Z'},
            {'id': 2, 'owner': True, 'kind': 'auto', 'body': 'Hi Anna, the biggest mistake from your last game, move 4.Qxf7+.', 'cta': {'label': 'Find the better move', 'href': '#fix-moment', 'card': CARD}, 't': '2026-12-08T08:01:00Z'}]})
        if fn == 'rv_list': return J(r, S['rv'])
        if fn == 'lc128_churn_note': return J(r, {'ok': True})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'smm_invite_create': return J(r, {'ok': True, 'token': 'tok12345abc', 'messages': 3, 'username': args.get('p_username'), 'site': args.get('p_site'), 'url': 'https://lanckrietchesstrainerhub.vercel.app/app.html?u=anna_b&site=chesscom&src=inv&inv=tok12345abc'})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/stripe/' in u:
        path = u.split('/functions/v1/stripe/')[1].split('?')[0]; CALLS.append(['stripe:' + path, args])
        if path == 'vault': return J(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/cs_vault'})
        return J(r, {'ok': False})
    return J(r, {'ok': False, 'error': 'stub'})
ARCH = {'archives': ['https://api.chess.com/pub/player/anna_b/games/2026/11', 'https://api.chess.com/pub/player/anna_b/games/2026/12']}
def game(i, white):
    return {'uuid': 'g%d' % i, 'rules': 'chess', 'time_class': 'rapid', 'end_time': 1796000000 + i * 3600, 'white': {'username': 'anna_b' if white else 'bob', 'result': 'win' if white else 'resigned', 'rating': 1200},
            'black': {'username': 'bob' if white else 'anna_b', 'result': 'resigned' if white else 'win', 'rating': 1210},
            'pgn': '[White "%s"]\n[Black "%s"]\n[Result "%s"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 %s' % ('anna_b' if white else 'bob', 'bob' if white else 'anna_b', '1-0' if white else '0-1', '1-0' if white else '0-1')}
def cc(r):
    u = r.request.url
    if u.endswith('/games/archives'): return J(r, ARCH)
    if '/games/2026/12' in u: return J(r, {'games': [game(i, i % 2 == 0) for i in range(120)]})
    if '/games/2026/11' in u: return J(r, {'games': [game(200 + i, True) for i in range(130)]})
    return J(r, {}, 404)
def fresh(br, tag, url, pre='', w=390, h=844, close=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r994-' + tag)
    pg.route(SB + '/**', sb); pg.route('https://api.chess.com/**', cc)
    pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe test</h1>'))
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    if close: pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    return c, pg
def go(pg, h, ms=1300):
    pg.evaluate("location.hash = '%s'" % h); pg.wait_for_timeout(ms)
def last(name):
    x = [c[1] for c in CALLS if c[0] == name]; return x[-1] if x else None
def sq(pg, s): pg.click('[data-sq="%s"]' % s); pg.wait_for_timeout(120)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- 0. the invite ----------
    c, pg = fresh(br, 'inv', APP + '?src=inv&inv=tok12345abc#home')
    out('I1 invite kept [token on the device, the address cleaned, opened anonymously, the name]', pg.evaluate("(() => { const v = JSON.parse(localStorage.getItem('lc126-inv') || 'null'); return [v && v.t, /inv=/.test(location.search), v && v.name, v && v.user]; })()"))
    pg.evaluate(ONB); pg.evaluate(MEMBER); pg.evaluate("window.dispatchEvent(new Event('lc39-signed-in'))"); pg.wait_for_timeout(2500)
    a = last('lc126_invite_claim') or {}
    out('I2 claim after sign-in [token, the card of the biggest mistake, the move, done on the device]', [a.get('p_token'), (a.get('p_card') or {}).get('from'), (a.get('p_card') or {}).get('bto'), (a.get('p_ctx') or {}).get('move'), pg.evaluate("(JSON.parse(localStorage.getItem('lc126-inv')) || {}).result")])
    c.close()
    # ---------- the card in the coach chat, #fix-moment ----------
    c, pg = fresh(br, 'chat', APP + '#coach-chat', MEMBER)
    pg.wait_for_timeout(2000)
    out('C1 chat [imported message marked, the card drawn as a PNG, Save image, its button]', pg.evaluate("""(() => { const f = document.querySelector('figure[data-lc126-card] img'); return [!!document.querySelector('.lc72-msg.is-import'), !!f && /^data:image\\/png/.test(f.src), !!document.querySelector('figure[data-lc126-card] a[download]'), !!document.querySelector('.lc72-msg a[href="#fix-moment"]')]; })()"""))
    out('C1b the PNG size [width, height]', pg.evaluate("(() => { const i = document.querySelector('figure[data-lc126-card] img'); return i ? [i.naturalWidth, i.naturalHeight] : null; })()"))
    go(pg, '#fix-moment', 1500)
    out('F1 fix [board, the move from the game named]', pg.evaluate("[document.querySelectorAll('[data-lc126-fixb] [data-sq]').length, /You played <b>Qxf7\\+<\\/b>/.test(document.querySelector('.lc126-page').innerHTML)]"))
    sq(pg, 'h5'); sq(pg, 'f7'); pg.wait_for_timeout(300)
    out('F2 the move from the game again [told so]', pg.evaluate("document.querySelector('[data-lc126-fb]').innerText"))
    pg.wait_for_timeout(900); sq(pg, 'd2'); sq(pg, 'd3'); pg.wait_for_timeout(800)
    out('F3 the better move [found, Kyenzo asked for the next message, schedule link]', [pg.evaluate("/Yes: d3/.test(document.querySelector('[data-lc126-fb]').innerText)"), (last('lc126_dm') or {}).get('p_event'), pg.evaluate("!!document.querySelector('[data-lc126-fixrow] a[href=\"#schedule\"]')")])
    out('F4 phone [overflow-x]', pg.evaluate(OVER))
    # ---------- #schedule, Home, #progress ----------
    go(pg, '#schedule')
    pg.evaluate("document.querySelectorAll('[data-lc126-days] input').forEach(i => { i.checked = ['1','3','6'].includes(i.value); })")
    pg.evaluate("document.querySelector('[data-lc126-days]').requestSubmit()"); pg.wait_for_timeout(900)
    out('S1 schedule [3 days, 3 sessions, the message to Kyenzo]', [pg.evaluate("JSON.parse(localStorage.getItem('lc126-plan')).days.join()"), pg.evaluate("document.querySelectorAll('.lc126-ses article').length"), (last('lc126_dm') or {}).get('p_event'), bool(((last('lc126_dm') or {}).get('p_ctx') or {}).get('schedule'))])
    pg.evaluate("document.querySelectorAll('[data-lc126-days] input').forEach(i => { i.checked = ['1','3'].includes(i.value); })")
    pg.evaluate("document.querySelector('[data-lc126-days]').requestSubmit()"); pg.wait_for_timeout(300)
    out('S2 two days only [still three days saved]', pg.evaluate("JSON.parse(localStorage.getItem('lc126-plan')).days.join()"))
    pg.evaluate("(() => { const p = JSON.parse(localStorage.getItem('lc126-plan')); p.days = [0,1,2].map(i => (new Date().getDay() + i) % 7).sort((a,b)=>a-b); localStorage.setItem('lc126-plan', JSON.stringify(p)); })()")
    go(pg, '#home', 1800)
    out('H1 Home [today\'s session, My Mistakes, Pre-Game Focus, progress link, Gift a Friend]', pg.evaluate("(() => { const h = document.querySelector('[data-lc126-home]'); return [!!h && /Today's session/.test(h.innerText), !!h && !!h.querySelector('a[href=\"#my-mistakes\"]'), !!document.querySelector('[data-lc126=\"pregame\"]'), !!h && !!h.querySelector('a[href=\"#progress\"]'), !!document.querySelector('[data-lc128-homegift]')]; })()"))
    pg.click('[data-lc126="pregame"]'); pg.wait_for_timeout(500)
    out('H2 Pre-Game Focus [Working Point, alarm signal, active thought, play link]', pg.evaluate("(() => { const s = document.querySelector('.lc126-pg1'); return s ? [/One Working Point/i.test(s.innerText), /alarm signal/i.test(s.innerText), /active thought/i.test(s.innerText), !!s.querySelector('a[target=_blank]')] : null; })()"))
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    go(pg, '#progress', 1800)
    out('P1 progress [week and month, six numbers each]', pg.evaluate("[document.querySelectorAll('.lc126-pc').length, [...document.querySelectorAll('.lc126-pc')].map(x => x.querySelectorAll('li').length)]"))
    out('P2 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- #system: the lesson, the costs, Make my framework ----------
    c, pg = fresh(br, 'sys', APP + '#home', MEMBER)
    pg.evaluate("Framework.coachAdd('M', null, { sev: 3, freq: 3, pers: 2 })")
    pg.evaluate("""LC119._t.addGames([0,1,2,3,4].map(i => ({ id: 'p:t' + i, site: 'pgn', pgn: '1. e4 e5', color: 'w', res: 'loss', t: Date.now() - i * 864e5, ana: { v: 1, n: 30, lk: { M: 4, S: 1, P: 0, C: 0, T: 0 }, wl: { M: 60, S: 12, P: 0, C: 0, T: 0 }, bl: 2, mi: 1, acc: 78, ph: { opening: { bl: 0, mi: 0 }, middlegame: { bl: 2, mi: 1 }, endgame: { bl: 0, mi: 0 } }, op: 'Italian', worst: [], at: Date.now() } })))""")
    pg.wait_for_timeout(300); go(pg, '#system', 2500)
    out('Y1 system [the card, one lesson, its title, the costs list, M first with Elo]', pg.evaluate("(() => { const b = document.querySelector('[data-lc126-sys]'); if (!b) return null; const li = [...b.querySelectorAll('.lc126-cost li')]; return [!!b, !!b.querySelector('[data-lc126=\"rec\"]'), (b.querySelector('.lc126-rec b') || {}).textContent, li.length, li[0] && li[0].getAttribute('data-k'), li[0] && li[0].querySelector('b').textContent]; })()"))
    out('Y2 Elo chip on the Working Point card', pg.evaluate("[...document.querySelectorAll('.fw-pt .lc126-chip')].map(x => x.textContent)"))
    pg.click('[data-lc126="rec"]'); pg.wait_for_timeout(1500)
    out('Y3 the lesson opens [route, the lesson on the page]', pg.evaluate("[location.hash, /Blunder Check/.test(document.querySelector('#view').innerText)]"))
    go(pg, '#system', 2200)
    pg.fill('[data-lc126-mf] input[name=user]', 'anna_b'); pg.evaluate("document.querySelector('[data-lc126-mf]').requestSubmit()"); pg.wait_for_timeout(3500)
    out('Y4 Make my framework [the message, games stored, the notice about time]', [pg.evaluate("document.querySelector('[data-lc126-mfmsg]').innerText"), pg.evaluate("(async () => (await LC119._t.all()).filter(g => g.site === 'chesscom').length)()"), pg.evaluate("JSON.parse(localStorage.getItem('lc126-mf')).n")])
    out('Y5 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- the Level 2 sheet, the opening exit, the note after a game ----------
    c, pg = fresh(br, 'trim', APP + '#home', MEMBER)
    pg.evaluate("Store.set('lc42-onb', Object.assign({}, Store.get('lc42-onb', {}), { m: { leaks: { M: 3, C: 1 }, list: [] } }))")   # 9.125.0: a tendency is only named when a review found one
    pg.evaluate("openSheet({ title: 'Level 2', html: '<ul data-lc42-ovlist><li>x</li></ul>' })"); pg.wait_for_timeout(700)
    out('L1 Level 2 sheet [tendency, MSPC Learn, Make my training schedule]', pg.evaluate("(() => { const b = document.querySelector('[data-lc126-l2]'); return b ? [/biggest tendency/i.test(b.innerText), !!b.querySelector('a[href=\"#learn-mspc\"]'), !!b.querySelector('a[href=\"#schedule\"]')] : null; })()"))
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    ex = pg.evaluate("""(() => { const ls = Trees.lines().filter(l => { const t = Trees.all().find(x => x.id === l.tree); return t && t.side === 'b' && l.pgn; });
      for (const l of ls) { const c = new Chess(); if (!c.load_pgn(l.pgn)) continue; const h = c.history(); if (h.length < 10) continue;
        const g = new Chess(); for (let i = 0; i < 7; i++) g.move(h[i]); const alt = g.moves().filter(m => m !== h[7])[0]; if (!alt) continue;
        const sans = h.slice(0, 7).concat([alt]); const html = V34.reportExtra({ A: { moves: sans.map(s => ({ san: s })), user: 'b', review: null } });
        return { sans: sans, html: html }; } return null; })()""")
    pg.evaluate("(h) => { const d = document.createElement('div'); d.id = 'lc126-test'; d.innerHTML = h; document.querySelector('#view').prepend(d); }", (ex or {}).get('html', ''))
    out('O1 opening exit under the Trim report [card, the move, the course move, the line button]', pg.evaluate("(() => { const b = document.querySelector('#lc126-test [data-lc126-exit]'); return b ? [/Your opening/i.test(b.innerText), /move 4/.test(b.innerText) && /you played/.test(b.innerText), /In my .* course I play/.test(b.innerText), !!b.querySelector('[data-lc126-line]')] : null; })()"))
    pg.click('#lc126-test [data-lc126-line]'); pg.wait_for_timeout(1200)
    out('O2 Learn the right move [the course trainer on that line, learn mode]', pg.evaluate("[location.hash, App.ui.op.screen, App.ui.op.mode, !!App.ui.op.lineId]"))
    pg.evaluate("""window.dispatchEvent(new CustomEvent('lc119-game', { detail: { x: { id: 'cc:new1', t: Date.now() - 600000, color: 'w', opp: 'bob', res: 'loss', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 d6 4. Ng5 Nh6 *',
      ana: { v: 1, worst: [{ i: 6, san: 'Ng5', best: 'd3', k: 'S', cls: 'blunder' }] } } } }))"""); pg.wait_for_timeout(300)
    go(pg, '#home', 1500)
    out('N1 note after a new game [stored, the bell, the LC88 step text]', [pg.evaluate("JSON.parse(localStorage.getItem('lc126-notes')).length"), pg.evaluate("JSON.parse(localStorage.getItem('lc-hub-quiet-v1')).items.some(x => /move 4\\.Ng5 \\(a blunder/.test(x.text))"), pg.evaluate("(LC126.guide() || {}).html || ''")])
    c.close()
    # ---------- LC127 #premove ----------
    c, pg = fresh(br, 'pm', APP + '#premove')
    out('M1 premove list [six endgames, the clock for a new player]', pg.evaluate("[document.querySelectorAll('[data-lc127-go]').length, /60 seconds/.test(document.querySelector('[data-lc127-list]').innerText)]"))
    pg.click('[data-lc127-go="kq"]'); pg.wait_for_timeout(400)
    out('M2 a game [board, clock running, technique, safe premoves]', pg.evaluate("[document.querySelectorAll('[data-lc127-board] [data-sq]').length, /\\d+\\.\\d s/.test(document.querySelector('[data-lc127-clock]').innerText), !!document.querySelector('.lc127-how'), document.querySelectorAll('.lc127-how').length]"))
    t0 = pg.evaluate("parseFloat(document.querySelector('[data-lc127-clock]').innerText)"); pg.wait_for_timeout(1100)
    out('M3 the clock runs on your move', pg.evaluate("parseFloat(document.querySelector('[data-lc127-clock]').innerText)") < t0)
    mv = pg.evaluate("""(() => { const g = LC127._t.cur().B.g; const q = g.moves({ verbose: true }).filter(m => m.piece === 'q' && !m.captured); for (const m of q) { const t = new Chess(g.fen()); t.move(m); if (!t.in_stalemate() && !t.moves({ verbose: true }).some(x => x.captured === 'q')) return [m.from, m.to]; } return null; })()""")
    sq(pg, mv[0]); sq(pg, mv[1])
    km = pg.evaluate("""(() => { const g = LC127._t.cur().B.g; const k = g.board().flat().find(p => p && p.type === 'k' && p.color === 'w'); let ks = ''; g.board().forEach((r, i) => r.forEach((p, j) => { if (p && p.type === 'k' && p.color === 'w') ks = 'abcdefgh'[j] + (8 - i); })); return ks; })()""")
    pg.evaluate("(s) => { const b = document.querySelector('[data-lc127-board]'); b.querySelector('[data-sq=\"' + s + '\"]').click(); }", km)
    tgt = pg.evaluate("""(s) => { const f = 'abcdefgh'.indexOf(s[0]), r = +s[1]; const c = [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(d => [f + d[0], r + d[1]]).filter(x => x[0] >= 0 && x[0] < 8 && x[1] >= 1 && x[1] <= 8)[0]; return 'abcdefgh'[c[0]] + c[1]; }""", km)
    pg.evaluate("(s) => { const b = document.querySelector('[data-lc127-board]'); b.querySelector('[data-sq=\"' + s + '\"]').click(); }", tgt)
    out('M4 premove queued while their king thinks', pg.evaluate("!!LC127._t.cur().B.premove() || !!document.querySelector('.lc126-sq.is-pre') || LC127._t.cur().B.g.history().length >= 3"))
    pg.wait_for_timeout(1300)
    out('M5 after their move [the premove was played at once or dropped]', pg.evaluate("(() => { const n = LC127._t.cur().B.g.history().length; return n >= 3 || /Premove dropped/.test(document.querySelector('[data-lc127-msg]').innerText); })()"))
    out('M6 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- LC128: upgrades, vip, vault, churn ----------
    c, pg = fresh(br, 'up', APP + '#upgrades', MEMBER)
    pg.wait_for_timeout(1500)
    out('U1 upgrades [the price as a week, the coach hour, the GPS table, Gift a Friend first]', pg.evaluate("(() => { const a = document.querySelector('[data-lc128-anchor]'); return [!!a && /€16\\.63/.test(a.innerText), !!a && /€3\\.84/.test(a.innerText) && /a week/.test(a.innerText), !!a && /€80/.test(a.innerText), document.querySelectorAll('[data-lc128-gps] tbody tr').length, !!document.querySelector('#view [data-lc128-gift]')]; })()"))
    G = []; pg.route('**/gift', lambda r: (G.append(1), r.fulfill(status=204)))      # 9.128.0: its own page (204 = the test stays here)
    pg.click('#view [data-lc128="gift"]'); pg.wait_for_timeout(900)
    out('U2 Gift a Friend opens the gift page', [len(G), pg.evaluate("location.pathname")])
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    pg.evaluate("(() => { const b = document.createElement('button'); b.setAttribute('data-lc73', 'portal'); b.id = 'pt'; b.textContent = 'Manage subscription'; window.__portal = 0; b.addEventListener('click', () => { window.__portal++; }); document.querySelector('#view').appendChild(b); })()")
    pg.click('#pt'); pg.wait_for_timeout(500)
    out('X1 before Manage subscription [the question, the portal not yet]', pg.evaluate("[!!document.querySelector('[data-lc128-churn]'), document.querySelectorAll('[data-lc128-churn] input[name=r]').length, window.__portal]"))
    pg.click('[data-lc128-churn] input[value=price]'); pg.wait_for_timeout(200)
    out('X2 the alternative for price [yearly]', pg.evaluate("document.querySelector('[data-lc128-offer]').innerText"))
    pg.click('[data-lc128-go]'); pg.wait_for_timeout(700)
    out('X3 continue [reason stored, the portal opened]', [(last('lc128_churn_note') or {}).get('p_reason'), (last('lc128_churn_note') or {}).get('p_took'), pg.evaluate("window.__portal")])
    go(pg, '#vip', 1200)
    out('V1 vip [features, the Vault included, the price, clubs section]', pg.evaluate("(() => { const v = document.querySelector('[data-lc128-vip]'); return v ? [v.querySelectorAll('.lc128-card ul li').length >= 3, /Review Vault included/.test(v.innerText), /€299\\.50/.test(v.innerText), !!v.querySelector('[data-lc128-b2b]')] : null; })()"))
    go(pg, '#review-vault', 1800); pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    out('R1 vault locked [titles, categories, no watch link, the box, pay off]', pg.evaluate("[document.querySelectorAll('.lc128-rv').length, document.querySelectorAll('[data-lc128-cat]').length, document.querySelectorAll('.lc128-rv a[href^=\"https\"]').length, !!document.querySelector('[data-lc128-ok]'), document.querySelector('[data-lc128=\"vault-buy\"]').disabled]"))
    pg.check('[data-lc128-ok]'); pg.click('[data-lc128="vault-buy"]'); pg.wait_for_timeout(1500)
    v = last('stripe:vault') or {}
    out('R2 checkout [e-mail, consent, version, exact words, Stripe opened]', [v.get('email'), v.get('consent'), v.get('consent_v'), (v.get('consent_text') or '').startswith('I want access to The Review Vault to start right away'), pg.url.split('/c/')[0]])
    c.close()
    S['rv'] = dict(S['rv'], access=True, why='vip', items=[dict(S['rv']['items'][0], video_url='https://youtu.be/abc', pgn='1. e4 e5')])
    c, pg = fresh(br, 'vault', APP + '#review-vault', MEMBER)
    pg.wait_for_timeout(1500)
    out('R3 VIP [included, Watch, Open the game]', pg.evaluate("[/Included with your VIP/.test(document.querySelector('[data-lc128-vault]').innerText), !!document.querySelector('.lc128-rv a[href=\"https://youtu.be/abc\"]'), !!document.querySelector('[data-lc128-game]')]"))
    out('R4 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- LC122: quick reply and the personal link ----------
    c, pg = fresh(br, 'smm', APP + '#smm', OWNER, 1280, 860)
    pg.wait_for_timeout(1500); pg.click('[data-lc122-ibopen="l1"]'); pg.wait_for_timeout(900)
    pg.select_option('[data-lc122-qr]', '0'); pg.wait_for_timeout(200)
    out('Q1 quick reply [the price per week in the message]', pg.evaluate("/€3\\.84 a week/.test(document.querySelector('[data-lc122-compose] textarea').value)"))
    pg.evaluate("document.querySelector('.lc122-inv').open = true"); pg.fill('[data-lc122-invform] input[name=user]', 'anna_b')
    pg.evaluate("document.querySelector('[data-lc122-invform]').requestSubmit()"); pg.wait_for_timeout(900)
    a = last('smm_invite_create') or {}
    out('Q2 personal app link [lead, username, the link in the message]', [a.get('p_lead'), a.get('p_username'), pg.evaluate("/inv=tok12345abc/.test(document.querySelector('[data-lc122-compose] textarea').value)")])
    pg.evaluate("document.querySelector('[data-lc122-tab=playbook]').click()"); pg.wait_for_timeout(1000)
    out('Q3 the quick replies editor on the Playbook', pg.evaluate("!!document.querySelector('[data-lc122-qrform] textarea') && document.querySelector('[data-lc122-qrform] textarea').value.split('\\n').length >= 4"))
    c.close()
    # ---------- the build ----------
    c, pg = fresh(br, 'build', APP + '#home')
    out('B1 build [lc126, lc127, lc128 inline equal, inits, version, menus]', pg.evaluate("""(async () => { const h = await (await fetch('/app.html')).text(); const eq = async n => { const f = await (await fetch('/' + n + '.js')).text(); const a = h.indexOf('/*@@module ' + n + '*/'), b = h.indexOf('/*@@end ' + n + '*/'); return a > 0 && h.slice(a, b + 10 + n.length) === f.trim(); };
      return [await eq('lc126'), await eq('lc127'), await eq('lc128'), ['LC126.init()', 'LC127.init()', 'LC128.init()'].every(x => h.indexOf(x) > 0), CONFIG.version, ['#premove', '#schedule', '#progress', '#review-vault'].every(x => h.indexOf('I("' + x + '"') > 0)]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
