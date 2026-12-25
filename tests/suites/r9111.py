# r9111 (9.111.0): real Chromium, Supabase stubbed (the stub of r9102).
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
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9111-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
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
TAGS = "Array.from(document.querySelectorAll('#view .lc145-tag')).map(a => a.textContent.trim())"
OK_TAGS = {'Fully covered in Pro', 'Covered in Book', 'Covered in Book / Pro'}
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- 1. the schedule: tags, the MSPC frame, the Pro card ----------
    c, pg = fresh(br, 'plan', APP + '#my-plan', '', 360, 740)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500)
    pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    t1 = pg.evaluate(TAGS)
    out('T1 As-Is [a tag on the leaking phase, only the three tag texts, links to a page]', [len(t1) >= 1, set(t1) <= OK_TAGS, pg.evaluate("Array.from(document.querySelectorAll('#view .lc145-tag')).every(a => /^#[a-z-]+$/.test(a.getAttribute('href')))")])
    out('T2 the MSPC frame [built on MSPC, 4 letters, the lead marked, games counted]', [pg.evaluate("(document.querySelector('[data-lc145-mspc] .lc145-k') || {}).textContent || ''").strip(), pg.evaluate("document.querySelectorAll('[data-lc145-mspc] li').length"),
        pg.evaluate("document.querySelectorAll('[data-lc145-mspc] li.is-lead').length"), '12 most recent analysed games' in pg.evaluate(TXT('[data-lc145-mspc]'))])
    pro = pg.evaluate(TXT('[data-lc173-card]'))
    out('T3 the Pro card (9.129.0) [the first month with its price, one start button + the tour, no yearly price, no VIP]', ['One month of Pro for €9.99' in pro, [pg.evaluate("document.querySelectorAll('[data-lc173-card] [data-lc173-open]').length"), pg.evaluate("document.querySelectorAll('[data-lc173-card] [data-lc173-tour]').length")], '199' in pro, 'VIP' in pro])
    click(pg, '[data-lc138-tab="mist"]', 600)
    t2 = pg.evaluate(TAGS)
    out('T4 Mistakes & Working Points [a tag on every mistake and Working Point, only the three texts]', [pg.evaluate("document.querySelectorAll('.lc138-m').length") + pg.evaluate("document.querySelectorAll('.lc138-wpc').length") == len(t2), set(t2) <= OK_TAGS])
    over = []
    for tab in ('asis', 'mist', 'next'):
        click(pg, '[data-lc138-tab="%s"]' % tab, 500); over.append(pg.evaluate(OVER))
    out('T5 phone 360 px [overflow per tab, tab height, Pro button height]', [over, pg.evaluate("Math.round(document.querySelector('[data-lc138-tab]').getBoundingClientRect().height) >= 44"), pg.evaluate("Math.round(document.querySelector('[data-lc173-card] button').getBoundingClientRect().height) >= 44")])
    click(pg, '[data-lc173-card] [data-lc173-open]', 1500)
    out('T6 the button [the offer sheet: the month, the unticked box; no checkout behind its back]', [pg.evaluate("(document.querySelector('.lc173-sheet .lc173-now b') || {}).textContent"), pg.evaluate("document.querySelector('.lc173-sheet [data-lc155-ok]').checked"), pg.evaluate("(window.__co || []).length")]); pg.evaluate(CLOSE)
    # the schedule follows the newest games by itself
    pg.evaluate("window.__lc138RefreshMs = 300; const all = LC119._t.all; LC119._t.all = async () => { const l = await all(); l.push(Object.assign({}, l[0], { id: 'g12', t: Date.now() })); return l; }")
    pg.evaluate("dispatchEvent(new CustomEvent('lc119-game', { detail: {} }))"); pg.wait_for_timeout(2500)
    out('T7 a new analysed game [rebuilt by itself, 13 games, same tab]', [pg.evaluate("window.__lc138Refreshed || 0") >= 1, '13 most recent analysed games' in pg.evaluate(TXT('[data-lc145-mspc]')), pg.evaluate("document.querySelector('[data-lc138-tab].is-on').getAttribute('data-lc138-tab')")])
    # a paying member: no card, "In your Pro"
    pg.evaluate("App.access = Object.assign({}, App.access || {}, { tier: 'pro' })"); pg.evaluate("dispatchEvent(new CustomEvent('lc119-game', { detail: {} }))"); pg.wait_for_timeout(2000)
    click(pg, '[data-lc138-tab="mist"]', 600)
    out('T8 a Pro member [no Pro card, tags say In your Pro]', [pg.evaluate(HAS('[data-lc173-card]')), set(pg.evaluate(TAGS)) == {'In your Pro'}])
    c.close()
    # ---------- 2. #system: the same tags and frame ----------
    c, pg = fresh(br, 'system', APP + '#system', '', 360, 740)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#system'"); pg.wait_for_timeout(3500); pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    out('S1 #system [MSPC frame, tags, Pro card, overflow]', [pg.evaluate(HAS('[data-lc140-sched] [data-lc145-mspc]')), len(pg.evaluate(TAGS)) >= 1, pg.evaluate(HAS('[data-lc140-sched] [data-lc173-card]')), pg.evaluate(OVER)])
    c.close()
    # ---------- 3. the empty state ----------
    c, pg = fresh(br, 'empty', APP + '#home', "localStorage.removeItem('lc42-onb')", 360, 740, games=False)
    pg.evaluate("location.hash = '#my-plan'"); pg.wait_for_timeout(2500); pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    out('E1 no games [the empty card, one primary button, the form, nothing broken]', [pg.evaluate(HAS('[data-lc145-empty]')), pg.evaluate("document.querySelectorAll('[data-lc145-empty] .btn-primary').length"), pg.evaluate(HAS('[data-lc145-form] input[name=u]')), pg.evaluate(OVER)])
    pg.evaluate("document.querySelector('[data-lc145-more], .lc145-more').open = true"); click(pg, '[data-lc145-example]', 800)
    ex = pg.evaluate(TXT('[data-lc145-exbox]'))
    out('E2 the example [labelled, a real position, tags, overflow]', ['not your data' in ex, pg.evaluate("document.querySelectorAll('[data-lc145-exbox] .lc138-m').length"), pg.evaluate("document.querySelectorAll('[data-lc145-exbox] .lc145-tag').length") >= 2, pg.evaluate(OVER)])
    out('E3 the options [book EUR 9.99, the month]', [pg.evaluate("(document.querySelector('[data-lc145-opt=book]') || {}).getAttribute && document.querySelector('[data-lc145-opt=book]').getAttribute('href')"), pg.evaluate(HAS('.lc145-opts [data-lc173-open=plan_empty]'))])
    click(pg, '.lc145-opts [data-lc173-open=plan_empty]', 1500)
    out('E4 Pro from the empty schedule [the offer sheet]', pg.evaluate(HAS('.lc173-sheet [data-lc173=first]'))); pg.evaluate(CLOSE)
    pg.evaluate("window.fetch = (u) => Promise.resolve(new Response('{}', { status: /chess\\.com/.test(String(u)) ? 200 : 404 }))")
    pg.evaluate("document.querySelector('[data-lc145-form] input[name=u]').value = 'anna_b'"); click(pg, '[data-lc145-form] button[type=submit]', 1500)
    out('E5 build my schedule [the import started for anna_b on Chess.com, the busy line]', [(pg.evaluate("window.__mf") or [None, None])[:2], pg.evaluate(HAS('[data-lc145-busy]'))])
    c.close()
    # ---------- 4. the review in plain chess ----------
    c, pg = fresh(br, 'review', APP + '#home', '', 360, 740)
    sheet(pg); pg.wait_for_timeout(800)
    rv = pg.evaluate(TXT('.lc129-sheet [data-lc135-rev]'))
    out('R1 the review card [headings, the four numbered lines, a tag]', [pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet [data-lc135-rev] .lc135-sec h4')).map(h => h.innerText.split(':')[0])"),
        pg.evaluate("document.querySelectorAll('.lc129-sheet .lc145-fx .lc145-n').length"), pg.evaluate("document.querySelectorAll('.lc129-sheet .lc145-chip').length") >= 1])
    out('R2 the biggest mistake in plain chess [missed mate named, the better move, MSPC step marked, no guessing words]', ['You had checkmate: Qxf7#' in rv, 'Better: 4. Qxf7#' in rv, pg.evaluate(HAS('.lc129-sheet .lc135-mspc li.is-here')), 'thinks went on in your head' not in rv])
    out('R3 phone [overflow, chip height]', [pg.evaluate(OVER), pg.evaluate("Math.round(document.querySelector('.lc129-sheet .lc135-chip').getBoundingClientRect().height) >= 44")])
    c.close()
    # ---------- 5. the tour: one voice, numbers as words ----------
    c, pg = fresh(br, 'tour', APP + '#home', '', 1280, 900)
    pg.evaluate("""(() => { window.__lc132Speed = 0.06; window.__said = []; const ss = window.speechSynthesis; ss.speak = u => { if (u.text.trim()) window.__said.push([u.lang, u.text, u.voice ? u.voice.name : '', u.rate, u.pitch]); setTimeout(() => u.onend && u.onend(), 60); }; ss.cancel = () => {};
      window.__audio = 0; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!/^data:/.test(this.src)) window.__audio++; const me = this; setTimeout(() => me.onended && me.onended(), 60); return Promise.resolve(); }; })()""")
    pg.evaluate("LC132._t.setClips({})"); pg.evaluate("LC132.start('page', 'auto', 'app')")
    pg.wait_for_function("!LC132.running()", timeout=40000); pg.wait_for_timeout(500)
    said = pg.evaluate("window.__said")
    out('V1 no recordings: one device voice for the whole tour [steps spoken, one lang / voice / rate / pitch, no recording played]', [len(said), len(set((x[0], x[2], x[3], x[4]) for x in said)), pg.evaluate("window.__audio")])
    out('V2 numbers as a chess player says them [2105 never read as digits, twenty-one-oh-five said]', [any('2105' in x[1] for x in said), any('twenty-one-oh-five' in x[1] for x in said)])
    all_steps = pg.evaluate("LC132._t.TOURS.app.concat(LC132._t.TOURS.pro).map(s => [s.title + ' ' + s.text, LC132._t.spoken(s)])")
    out('V3 "schedule" at most once per step [card title + text, spoken: said as skedule since 9.112.0]', [max(x[0].lower().count('schedule') for x in all_steps), max(x[1].lower().count('schedule') for x in all_steps)])
    pg.evaluate("window.__said = []; window.__audio = 0; const c = {}; LC132._t.TOURS.app.concat(LC132._t.TOURS.pro).forEach(s => { if (s.id !== 'mode') c[(LC132._t.TOURS.pro.includes(s) ? 'pro-' : 'app-') + s.id] = { h: LC132._t.fnv(LC132._t.spoken(s)), file: 'app-think.mp3' }; }); LC132._t.setClips(c)")
    pg.evaluate("LC132.start('page', 'auto', 'pro')"); pg.wait_for_function("!LC132.running()", timeout=40000); pg.wait_for_timeout(300)
    out('V4 every step recorded: his recordings only [recordings played, device voice used]', [pg.evaluate("window.__audio") >= 6, len(pg.evaluate("window.__said"))])
    pg.evaluate("window.__said = []; window.__audio = 0; const c = Object.assign({}, LC132._t.clipOf ? {} : {}); LC132._t.setClips({ 'pro-p-open': { h: LC132._t.fnv(LC132._t.spoken(LC132._t.TOURS.pro[1])), file: 'app-think.mp3' } })")
    pg.evaluate("LC132.start('page', 'auto', 'pro')"); pg.wait_for_function("!LC132.running()", timeout=40000); pg.wait_for_timeout(300)
    out('V5 one recording missing: the device voice for ALL steps, never a mix [recordings played, steps spoken]', [pg.evaluate("window.__audio"), len(pg.evaluate("window.__said"))])
    out('B1 build [lc145 inline equal, init + afterRender wired, lc132 / lc135 / lc138 / lc140 / lc42 equal, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [await one('lc145'), html.indexOf('LC145.init()') > 0 && html.indexOf('LC145.afterRender(route)') > 0, (await Promise.all(['lc132', 'lc135', 'lc138', 'lc140', 'lc42'].map(one))).every(Boolean), CONFIG.version]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
