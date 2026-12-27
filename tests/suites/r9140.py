# r9140 (9.138.0): everything new around the coach, the lessons and Kyenzo's overview. Real Chromium; Supabase and the chess sites are stand-ins.
#  T. "How much time is this move worth?" (LC190 T), and the weekly test that also asks your own mistakes.
#  G. Guess my move (LC195). L. a lesson with one goal, tried first, explained after (LC198). C. the idea of an opening on one card, five positions after a level (LC196).
#  H. the hint in three steps, the signs and the words (LC194). K. where your clock goes (LC192), O. your openings in numbers (LC193).
#  B. the bot plays like a person (LC201). F. the free coach says what the board proves. R. the Elo race, season 2 (LC200). N. what's new (LC199), the help page.
#  W. without a connection: the courses, an exercise, your mistakes and the bot. V. for Kyenzo: the overview (LC197). S. nothing sideways on a small phone, nothing keeps moving.
SRC0 = open(REPO + '/tests/suites/r9138.py', encoding='utf-8').read(); exec(SRC0.split('\nwith sync_playwright() as p:')[0].replace("'r9138-'", "'r9140-'"))
_sbx0 = sbx; RACE = {'on': False}; OVER_ = {'ok': True}
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS' and '/rest/v1/rpc/' in u:
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        if fn == 'lc155_state' and RACE['on']:
            return Q(r, {'ok': True, 'now': RACE['now'], 'signed_in': True, 'after': None, 'founding_left': 97, 'extra': [], 'counts': {'games': 6263}, 'offer': {'why': 'ok', 'newyear': False, 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 1999, 'ends_at': RACE['now'], 'trial_ok': False, 'trial_days': 7},
                         'gw': {'on': True, 'ends_at': '2027-04-01T00:00:00+02:00', 'season': 2, 'from': '2027-02-01T00:00:00+01:00', 'months': 1, 'goes_on': True, 'mail': False, 'promo': '', 'promo_url': '', 'mail_on': False, 'race': RACE.get('me'), 'last': RACE.get('last')}})
        if fn == 'lc155_race_join': CALLS.append([fn, a]); RACE['me'] = {'site': a['p_site'], 'name': a['p_name'], 'at': '2027-02-02T10:00:00+01:00'}; return Q(r, {'ok': True, 'at': RACE['me']['at']})
        if fn == 'lc197_overview': return Q(r, OV)
        if fn.startswith('lc197_'): CALLS.append([fn, a]); return Q(r, {'ok': True, 'mates': MATES} if fn == 'lc197_mates' else {'ok': True})
    return _sbx0(r)
MATES = [{'uid': 'u%d' % i, 'name': n, 'elo': 900 + 100 * i, 'chess': '', 'friend': 'none'} for i, n in enumerate(['Bram', 'Chloe'])]
exec(open(REPO + '/tests/fixtures/r9140_overview.py', encoding='utf-8').read())   # OV: what the overview of the owner gets from the server
# a player's own games: Black with the Caro-Kann (3...Bf5, where the course plays 3...c5), White with the Italian; the clock runs fast in the big mistakes
def clock(sans, base, took):
    b = [base, base]; out = []
    for i, s in enumerate(sans):
        b[i % 2] -= took(i); out.append('%s%s {[%%clk 0:%02d:%02d]}' % ('%d.%s ' % (i // 2 + 1, '' if i % 2 == 0 else '..') if True else '', s, b[i % 2] // 60, b[i % 2] % 60))
    return ' '.join(out)
CK = 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O Ne7 b3 Ng6 c4 Be7 Nc3 O-O Be3 dxc4 bxc4 Bb4 Rc1 Qa5 Nb1 Qxa2 Bd3 Bxd3 Qxd3 Qb2 Rb1 Qa3 d5 exd5 cxd5 Ngxe5 Nxe5 Nxe5 Qe4 Ng6'.split()
IT = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 Nbd2 h6 Nf1 Be6 Bc2 d5 exd5 Qxd5 Ng3 Rad8 Qe2 Rfe8 h3 b5 Be3 Bxe3 Qxe3 Qd6 Rad1 Nd5 Qe2 Nf4 Qf1 f6'.split()
def games():
    L = []
    for i in range(14):
        black = i < 8; S = CK if black else IT; res = ('1-0' if i % 3 else '0-1') if black else ('1-0' if i % 3 else '1/2-1/2'); me = 'black' if black else 'white'
        pgn = '[Event "Live Chess"]\n[Site "Chess.com"]\n[Date "2026.12.%02d"]\n[White "%s"]\n[Black "%s"]\n[Result "%s"]\n[ECOUrl "https://www.chess.com/openings/%s"]\n[WhiteElo "900"]\n[BlackElo "900"]\n[TimeControl "600"]\n\n%s %s' % (i + 5, 'opp%d' % i if black else 'anna_b', 'anna_b' if black else 'opp%d' % i, res, 'Caro-Kann-Defense-Advance-Variation-3...Bf5' if black else 'Italian-Game-Giuoco-Piano', clock(S, 600, lambda k: 2 if k % 2 == (1 if black else 0) and k > 16 else 9), res)
        w = 23 if black else 24
        L.append({'id': 'g%d' % i, 'pgn': pgn, 'color': 'b' if black else 'w', 'res': {'1-0': 'loss' if black else 'win', '0-1': 'win' if black else 'loss', '1/2-1/2': 'draw'}[res], 't': 1797800000000 - i * 864e5, 'site': 'chesscom', 'url': '', 'tc': 'rapid', 'elo': 900,
                  'ana': {'v': 1, 'acc': 70, 'b': 1, 'm': 1, 'k': {'M': 1, 'P': 1}, 'worst': [{'i': w, 'cls': 'blunder', 'k': 'M'}, {'i': w + 6, 'cls': 'mistake', 'k': 'P'}]}})
    return L
PUT = """async L => { const db = await new Promise((ok, no) => { const r = indexedDB.open('lc119', 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('games')) r.result.createObjectStore('games', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  await new Promise((ok, no) => { const t = db.transaction('games', 'readwrite'), s = t.objectStore('games'); L.forEach(x => s.put(x)); t.oncomplete = ok; t.onerror = () => no(t.error); }); db.close(); return L.length; }"""
REST = "() => new Promise(ok => { const n = {}, o = new MutationObserver(m => m.forEach(x => { if ((x.addedNodes.length || x.removedNodes.length) && !/evalnum|cp-/.test(x.target.className)) { const k = (x.target.id || x.target.className || x.target.nodeName); n[k] = (n[k] || 0) + 1 } })); o.observe(document.querySelector('#view'), { childList: true, subtree: true }); setTimeout(() => { o.disconnect(); ok(n) }, 3000) })"
rest = lambda pg: (lambda n: sum(n.values()) <= 6 or sorted(n.items(), key=lambda x: -x[1])[:2])(pg.evaluate(REST))
mv = lambda pg, u: pg.evaluate("u => { const q = s => document.querySelector('#view .square-' + s) || document.querySelector('#view [data-lc190-sq=' + s + ']'); }", u)
import re as _re
OWNER = OLD + "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
_sbx1 = sbx
def sbx(r):
    if r.request.url.split('?')[0].endswith('/lc197_month') and r.request.method != 'OPTIONS': return Q(r, MONTH_)
    return _sbx1(r)
def press(pg, u):   # a move on a board of LC126 or LC190, square by square
    for s_ in (u[:2], u[2:4]): pg.evaluate("s => { const e = document.querySelector('#view [data-sq=\"' + s + '\"]') || document.querySelector('#view [data-lc190-sq=\"' + s + '\"]'); e && e.click(); }", s_)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- T. how much time is this move worth ----------
    c, pg = app(br, 'time', '#steps', h=664, ls={'lc190': '{}'}); c.add_init_script('window.__lcFast=true'); pg.reload(wait_until='commit'); until(pg, "document.querySelectorAll('[data-lc190-go]').length >= 5", 60000)
    out('T1 the page [the steps, the test of the week]', pg.evaluate("[...document.querySelectorAll('[data-lc190-go] b')].map(x => x.textContent).join()"))
    pg.evaluate("document.querySelector('[data-lc190-go=T]').click()"); until(pg, "LC190._t.state() && document.querySelectorAll('[data-lc190-worth]').length === 3"); said = []
    for i in range(5):
        a = pg.evaluate("(s => s.L[s.i].s.a)(LC190._t.state())"); w = a if i else (a + 1) % 3
        pg.evaluate("w => document.querySelector('[data-lc190-worth=\"' + w + '\"]').click()", w); until(pg, "document.querySelector('[data-lc190=next]')"); said.append(pg.evaluate(TX('[data-lc190-r]')).split('.')[0])
        if i == 0: pg.screenshot(path=SHOTS + '/r9140-time.png')
        pg.evaluate("document.querySelector('[data-lc190=next]').click()"); pg.wait_for_timeout(150)
    out('T2 a round: the first one wrong, four right [what it says, the score]', [said[0], sorted(set(said[1:])), pg.evaluate(TX('.lc190-big'))]); c.close()
    ML = [{'id': 'g1|%d' % i, 'fen': f, 'san': sn, 'best': b, 'bestSan': bs, 'color': 'w', 'num': 5 + i, 'cls': 'blunder', 'k': 'P', 'before': 80, 'after': -420, 't': 1} for i, (f, sn, b, bs) in enumerate([('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'a3', 'f3f7', 'Qxf7#'), ('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3', 'd1d8', 'Rd8#')])]
    c, pg = app(br, 'test', '#steps', ls={'lc190': '{}', 'lc-hub-mistakes-v1': _json.dumps(ML)}); c.add_init_script('window.__lcFast=true'); pg.reload(wait_until='commit'); until(pg, "document.querySelector('[data-lc190-go=test]')", 60000)
    pg.evaluate("document.querySelector('[data-lc190-go=test]').click()"); until(pg, "LC190._t.state()"); out('T3 the test of the week asks your own mistakes too [which steps, how many]', pg.evaluate("(s => [s.L.map(x => x.k || x.s.k || '').join(''), s.L.length])(LC190._t.state())")); c.close()
    # ---------- G. guess my move ----------
    c, pg = app(br, 'guess', '#guess', h=720); c.add_init_script('window.__lcFast=true'); until(pg, "document.querySelector('[data-lc195=go]')"); pg.evaluate("document.querySelector('[data-lc195=go]').click()"); until(pg, "LC195._t.S() && LC195._t.S().wait", 40000)
    x = pg.evaluate("(s => ({ rated: s.g.r, his: s.g.q[s.i].u || s.m[s.ply], n: s.g.q.length }))(LC195._t.S())"); out('G1 a game of his near the rating of the player [moments, the question]', [x['n'], pg.evaluate(TX('.lc195-q')) != '']); pg.screenshot(path=SHOTS + '/r9140-guess.png')
    u = pg.evaluate("(s => { const g = new Chess(); s.m.slice(0, s.ply).forEach(m => g.move(m)); const v = g.move(s.m[s.ply]); return v.from + v.to + (v.promotion || ''); })(LC195._t.S())"); press(pg, u); until(pg, "LC195._t.S().res.length === 1")
    out('G2 his own move counts three points', pg.evaluate("(s => [s.pts, s.res.length])(LC195._t.S())")); c.close()
    # ---------- L. one goal per lesson ----------
    c, pg = app(br, 'lesson', '#middlegame', h=844); until(pg, "typeof LC198 !== 'undefined'"); pg.evaluate("LC198.load()"); pg.wait_for_timeout(800)
    until(pg, "document.querySelector('[data-eg-open$=\"|learn\"]')", 30000); pg.evaluate("document.querySelector('[data-eg-open$=\"|learn\"]').click()"); until(pg, "document.querySelector('[data-lc198-g]')")
    tr = pg.evaluate("[...document.querySelectorAll('#view .egx-fold')].map(d => d.open).join()")
    out('L1 the lesson says its one goal first, the explanation waits until you tried', pg.evaluate("(e => e ? [e.checkVisibility(), e.innerText.length > 20] : ['no goal on ' + location.hash])(document.querySelector('[data-lc198-g]'))") + [set(tr.split(',')) == {'false'}]); pg.screenshot(path=SHOTS + '/r9140-lesson.png'); c.close()
    # ---------- C. the idea on one card ----------
    c, pg = app(br, 'card', '#openings'); until(pg, "document.querySelector('[data-lc196]')", 30000); pg.evaluate("document.querySelector('[data-lc196]').open = true"); pg.wait_for_timeout(500)
    out('C1 the idea of an opening on one card [the row, a board, where the pieces go, the middlegame]', pg.evaluate("(e => [e.getAttribute('data-lc196'), !!e.querySelector('svg'), e.querySelectorAll('ul li').length >= 3, /The middlegame you get/.test(e.innerText)])(document.querySelector('[data-lc196]'))")); pg.screenshot(path=SHOTS + '/r9140-card.png')
    out('C2 the courses, his three first', pg.evaluate("CONTENT.groups.map(g => g.name).join()")); c.close()
    # ---------- H. the hint in three steps, the signs and the words ----------
    c, pg = app(br, 'hint', '#my-mistakes', ls={'lc-hub-mistakes-v1': _json.dumps(ML)}); until(pg, "document.querySelector('[data-lc161=go]')", 30000); pg.evaluate("document.querySelector('[data-lc161=go]').click()"); until(pg, "document.querySelector('[data-lc161=hint]')"); h = []
    for i in range(3):
        pg.evaluate("(b => b && !b.hidden && b.click())(document.querySelector('[data-lc161=hint]'))"); pg.wait_for_timeout(250); h.append(pg.evaluate("(e => e ? e.innerText.trim() : '')(document.querySelector('.lc161-fb,.lc161-say,[data-lc161-say]'))") or pg.evaluate("document.querySelector('#view').innerText.replace(/\\s+/g, ' ').slice(0, 400)"))
    out('H1 three hints: where to look, the piece, the square', [len(set(h)), bool(_re.search('first', h[0])), bool(_re.search('queen|rook', h[1])), bool(_re.search('f7|d8', h[2])) or pg.evaluate("!!document.querySelector('#view .is-hint')")]); pg.screenshot(path=SHOTS + '/r9140-hint.png')
    out('H2 no word in a hint that the board does not prove', pg.evaluate("[1, 2, 3].map(n => LC194.hint('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8', n)).every(x => x && x.t && !/undefined|null/.test(x.t))"))
    pg.evaluate("location.hash = '#think'"); until(pg, "document.querySelector('[data-lc194-legend]')", 30000); pg.evaluate("document.querySelector('[data-lc194-legend]').open = true"); pg.wait_for_timeout(300)
    out('H3 the signs and the words [folded row, a small board per word]', pg.evaluate("(e => [e.tagName, e.querySelectorAll('svg').length >= 4])(document.querySelector('[data-lc194-legend]'))")); c.close()
    # ---------- K. where the time goes, O. the openings in numbers ----------
    c, pg = app(br, 'clock', '#home'); pg.evaluate(PUT, games()); pg.evaluate("location.hash = '#my-plan'"); until(pg, "(e => e && e.innerText.length > 40)(document.querySelector('[data-lc192-slot]'))", 40000)
    out('K1 how long they think, on the schedule', pg.evaluate("document.querySelector('[data-lc192-slot]').innerText.replace(/\\s+/g, ' ').slice(0, 260)")); pg.screenshot(path=SHOTS + '/r9140-clock.png')
    pg.evaluate("location.hash = '#my-openings'"); until(pg, "(e => e && !/Counting/.test(e.innerText))(document.querySelector('[data-lc193]'))", 30000); pg.wait_for_timeout(400)
    out('O1 the first sentence', pg.evaluate(TX('.lc193-h'))); out('O2 the rows', pg.evaluate("[...document.querySelectorAll('.lc193-l li')].map(l => l.querySelector('b').textContent + ' ' + l.querySelector('.lc193-p').innerText.trim())"))
    out('O3 where they leave my lines', pg.evaluate("(e => e ? e.innerText.replace(/\\s+/g, ' ').slice(0, 160) : '')(document.querySelector('.lc193-x li'))")); pg.screenshot(path=SHOTS + '/r9140-openings.png')
    pg.evaluate("(b => b && b.click())(document.querySelector('[data-lc193-line]'))"); pg.wait_for_timeout(2500); out('O4 Learn this move opens the line', pg.evaluate("[location.hash, !!document.querySelector('#view .square-e4, #view [data-square=e4]')]")); c.close()
    # ---------- B. the bot plays like a person ----------
    c, pg = app(br, 'bot', '#bot', h=844); until(pg, "typeof LC201 !== 'undefined'"); x = pg.evaluate("""(async () => { const F = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', g = new Chess(F), L = g.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')), r = {};
      for (const e of [500, 1100, 1700]) { const S = []; for (let i = 0; i < 12; i++) { const m = await LC201.pick(new Chess(F), { rating: e, start: F }, () => (i + .5) / 12); S.push(m && m.uci); } r[e] = [S.every(u => L.indexOf(u) >= 0), new Set(S).size, S[0]]; } return r; })()""")
    out('B1 its moves are legal, and a lower rating plays more different moves', [x['500'][0] and x['1100'][0] and x['1700'][0], x['500'][1] >= x['1700'][1], x['1700'][2]])
    out('B2 a strong level stays with Stockfish', pg.evaluate("[LC201.on({ rating: 1900 }), LC201.on({ rating: 2200 })]")); c.close()
    # ---------- F. the free coach ----------
    c, pg = app(br, 'coach', '#home'); F0 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 5 4'
    x = pg.evaluate("f => { const l = { san: 'Qh5', color: 'w', num: 4, from: 'd1', to: 'h5' }, a = { fen: f, last: l, before: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 4 4', moves: [1, 2, 3, 4, 5, 6, 7] }; return [hintReply(a).text, mspcMReply(a).text, planReply(a).text]; }", F0)
    out('F1 the free coach sees the mate on f7, in all three answers', [bool(_re.search(r'mate|f7', t)) for t in x]); out('F2 no loose word, nothing empty', not _re.search(r'undefined|null|loose', ' '.join(x))); c.close()
    # ---------- R. the Elo race, season 2 ----------
    RACE.update(on=True, now='2027-02-02T10:00:00+01:00', last={'season': 1, 'won': False, 'name': 'anna_b'}); c, pg = app(br, 'race', '#race', when='2027-02-02'); until(pg, "document.querySelector('[data-lc155-raceform]')", 30000)
    out('R1 season 2 [its name, the prize, the last race]', pg.evaluate("(e => [/season 2/i.test(e.innerText), /a month of Pro/i.test(e.innerText), /last race is over/i.test(e.innerText)])(document.querySelector('#view'))")); pg.screenshot(path=SHOTS + '/r9140-race.png')
    pg.evaluate("(f => { const i = f.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=email])'); i.value = 'anna_b'; const m = f.querySelector('input[type=email]'); if (m) m.value = 'anna@x.be'; f.querySelectorAll('input[type=checkbox]').forEach(x => { x.checked = true; }); f.requestSubmit(); })(document.querySelector('[data-lc155-raceform]'))"); pg.wait_for_timeout(2500)
    out('R2 in the race [asked the server, says it]', [any(k[0] == 'lc155_race_join' for k in CALLS), pg.evaluate("/You are in/i.test(document.querySelector('#view').innerText)")]); c.close(); RACE.update(on=False)
    # ---------- N. what's new ----------
    c, pg = app(br, 'news', '#community', ls={'lc199': _json.dumps({'v': '9.120.0'}), 'lc42-onb': '1'}); until(pg, "document.querySelector('[data-lc199]')", 30000); t0 = pg.evaluate(TX('[data-lc199] span'))
    pg.evaluate("document.querySelector('[data-lc199-x]').click()"); pg.wait_for_timeout(300); gone = pg.evaluate("!document.querySelector('[data-lc199]')"); pg.evaluate("location.hash = '#whats-new'"); until(pg, "document.querySelectorAll('.lc199-p li').length > 2")
    out('N1 one line on the start page, put away for good, the whole list [a sentence, gone, sentences on the page]', [len(t0) > 20, gone, pg.evaluate("document.querySelectorAll('.lc199-p li').length") >= 5]); c.close()
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9140-help'); pg.goto('http://127.0.0.1:8765/help.html'); pg.wait_for_timeout(600)
    out('N2 the help page [questions, no sideways]', [pg.evaluate("document.querySelectorAll('details').length") >= 6, pg.evaluate(OVER)]); c.close()
    # ---------- V. for Kyenzo ----------
    c, pg = app(br, 'overview', '#overview', pre=OWNER); until(pg, "document.querySelector('.lc197-n')", 40000)
    out('V1 the overview [people with three trainings, the rows]', [pg.evaluate(TX('.lc197-n')), pg.evaluate("[...document.querySelectorAll('[data-lc197-r]')].map(x => x.getAttribute('data-lc197-r')).join()")])
    pg.evaluate("document.querySelectorAll('[data-lc197-r]').forEach(d => { d.open = true; })"); pg.wait_for_timeout(1500)
    out('V2 open [the map has countries, the sale with what came before it, the month, nobody sees a mail address]', [pg.evaluate("[document.querySelectorAll('[data-lc197-r=map] svg path').length >= 3, document.querySelectorAll('[data-lc197-r=map] .lc197-c li').length]"), 'Shall we start?' in pg.evaluate(TX('[data-lc197-r=sales]')), 'two sales' in pg.evaluate(TX('[data-lc197-month]')), '@' not in pg.evaluate(TX('.lc197'))]); pg.screenshot(path=SHOTS + '/r9140-overview.png', full_page=True); c.close()
    # ---------- S. a small phone, and everything at rest ----------
    c, pg = app(br, 'small', '#home', w=320, h=640, ls={'lc190': '{}', 'lc-hub-mistakes-v1': _json.dumps(ML)}); pg.evaluate(PUT, games()); W_, R_ = [], []
    for r_ in ('steps', 'guess', 'my-openings', 'my-mistakes', 'whats-new', 'race', 'openings', 'bot', 'my-plan'):
        pg.evaluate("r => { location.hash = '#' + r; }", r_); pg.wait_for_timeout(2600); o_ = pg.evaluate(OVER); q_ = rest(pg)
        if o_: W_.append([r_, o_])
        if q_ is not True: R_.append([r_, q_])
    out('S1 no page wider than a phone of 320', W_); out('S2 nothing keeps moving on a page at rest', R_); c.close(); br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_FAILED' not in e]
print('ERRORS', len(errs))
for e in errs: print(e[:600])
