# r9148 (9.141.0, LC207): your mistake as a puzzle for a friend. Real Chromium, real Stockfish in the app; Supabase is a stand-in (the one of r9125).
#  A. the app: the link under a mistake you just fixed, the check for one best move, the name, the link and the share sheet; who found it, on the page and in the bell.
#  P. the page of the friend: /p/<code>, the board, a wrong move, the hint, the right move, the name for the sender, and then his own last game. X. a wrong link, and your own puzzle.
import re
SRC = open(REPO + '/tests/suites/r9125.py', encoding='utf-8').read(); exec(SRC[:SRC.index('\nwith sync_playwright() as p:')].replace("'r9125-'", "'r9148-'"))
C7 = []; FEN7 = FA; PZ = {'ok': True, 'fen': FA, 'played': 'e5f7', 'good': ['c4f7'], 'cost': 3.4, 'name': 'Anna', 'mine': False, 'tried': 0, 'found': 0}; MINE = {'items': []}
def sb7(r):
    u = r.request.url; fn = u.split('/rpc/')[1].split('?')[0] if '/rpc/' in u else ''
    if fn.startswith('lc207_') and r.request.method == 'POST':
        a = _json.loads(r.request.post_data or '{}'); C7.append([fn, a])
        v = {'lc207_make': {'ok': True, 'code': 'ABCD2345', 'name': (a.get('p') or {}).get('name') or ''}, 'lc207_get': PZ, 'lc207_try': {'ok': True}, 'lc207_mine': dict(MINE, ok=True)}[fn]
        return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=_json.dumps(v))
    return sb4(r)
got = lambda f: [a for n, a in C7 if n == f]
def page7(br, tag, w=390, h=720):
    c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9148-' + tag); pg.route(SB + '/**', sb7); pg.route('https://api.chess.com/**', games9); C7.clear(); return c, pg
def friend(br, tag, code='ABCD2345'):
    c, pg = page7(br, tag); c.add_init_script('window.__lcFast=true'); one = lambda n: (lambda r: r.fulfill(status=200, content_type='text/html', body=open(REPO + '/' + n, encoding='utf-8').read()))
    pg.route(re.compile(re.escape(BASE) + r'/p/[^?]*$'), one('p.html')); pg.route(re.compile(re.escape(BASE) + r'/learn(/[^?]*)?(\?.*)?$'), one('learn.html')); pg.goto(BASE + '/p/' + code, wait_until='commit'); return c, pg
T = lambda pg, s='.st:last-child': pg.evaluate("s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\u2019/g, \"'\") : '' }", s)
SQ = "(s => { const b = window.__lc187.B.el.getBoundingClientRect(), fl = window.__lc187.B.el.dataset.flip === '1', f = 'abcdefgh'.indexOf(s[0]), r = +s[1] - 1; return [b.left + (f + .5) * b.width / 8, b.top + (7 - r + .5) * b.height / 8] })"
def tap(pg, *q):
    for s in q: x = pg.evaluate(SQ, s); pg.mouse.click(x[0], x[1]); pg.wait_for_timeout(160)
OV7 = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= P. the friend =================
    c, pg = friend(br, 'P'); pg.wait_for_function('window.__lc187 && window.__lc187.B', timeout=15000); pg.wait_for_timeout(400); pg.screenshot(path=SHOTS + '/r9148-friend.png')
    out('P1 the puzzle on the first screen [the address, whose it is, which side, the whole board in sight, no sideways scroll]', [pg.evaluate('location.pathname'), 'Anna had this position in a real game' in T(pg), 'You are White' in T(pg), pg.evaluate("(() => { const r = window.__lc187.B.el.getBoundingClientRect(), a = document.querySelector('#act'); return r.top >= 0 && r.bottom <= innerHeight - a.offsetHeight + 1 })()"), pg.evaluate(OV7)])
    tap(pg, 'e5', 'f7'); pg.wait_for_timeout(1100); out('P2 the same mistake hears that it is the same mistake, and the board is back [the words, kept as a try]', ['what Anna played too' in T(pg, '#act'), got('lc207_try')[-1]['p']])
    pg.click('#act [data-fh]'); pg.wait_for_timeout(200); h1 = T(pg, '#act'); out('P3 a hint points at the piece, and then the move can be shown [the words, the button]', ['This piece' in h1, pg.inner_text('#act [data-fh]')])
    tap(pg, 'c4', 'f7'); pg.wait_for_timeout(500); pg.screenshot(path=SHOTS + '/r9148-found.png'); t = T(pg, '#act')
    out('P4 found [the move, what it cost Anna, kept as found]', ['Yes, Bxf7+!' in t, 'Anna played Nxf7, and that cost 3.4 pawns.' in t, got('lc207_try')[-1]['p']])
    pg.fill('#fn', 'Bob'); pg.click('.frm:has(#fn) .go'); pg.wait_for_timeout(300); out('P5 Anna hears who found it', [got('lc207_try')[-1]['p'].get('name'), 'Anna reads it in the app' in T(pg)])
    pg.click('#act .go'); pg.wait_for_selector('.frm input#u', timeout=9000); pg.wait_for_timeout(300); pg.screenshot(path=SHOTS + '/r9148-own.png'); out('P6 and then his own last game [the question, no price, no sideways scroll]', ['cost you your last game' in T(pg), '€' in pg.inner_text('#th'), pg.evaluate(OV7)])
    pg.route(re.compile(re.escape(BASE) + r'/app\.html.*'), lambda r: r.fulfill(status=200, content_type='text/html', body='app')); pg.fill('#u', 'https://www.chess.com/member/bob_b'); pg.click('.frm .go[type=submit]'); pg.wait_for_url('**/app.html**', timeout=9000)
    u = pg.url; out('P7 into the app with the name and where he comes from, never with the code as a personal link', ['u=bob_b' in u and 'site=chesscom' in u, 'source=puzzle' in u, 'ABCD2345' in u]); c.close()
    # ================= X. other links =================
    PZ0 = dict(PZ); PZ.clear(); PZ.update(ok=False, error='unknown'); c, pg = friend(br, 'X'); pg.wait_for_selector('#act .go', timeout=9000); out('X1 a link that does not work says so, with a way on', ['does not exist any more' in T(pg), pg.inner_text('#act .go')]); c.close()
    PZ.clear(); PZ.update(PZ0, mine=True, tried=3, found=2); c, pg = friend(br, 'X2'); pg.wait_for_function('window.__lc187 && window.__lc187.B', timeout=15000); t = T(pg); tap(pg, 'c4', 'f7'); pg.wait_for_timeout(400); out('X2 your own puzzle: how it goes, and your own try is not counted [the words, nothing sent]', ['2 of 3 friends found it' in t, len(got('lc207_try'))]); c.close(); PZ.update(PZ0)
    c, pg = page7(br, 'X3'); pg.goto(BASE + '/version.json'); pg.evaluate("localStorage.setItem('lc94-excluded', '1')"); one = lambda n: (lambda r: r.fulfill(status=200, content_type='text/html', body=open(REPO + '/' + n, encoding='utf-8').read())); pg.route(re.compile(re.escape(BASE) + r'/learn(/[^?]*)?(\?.*)?$'), one('learn.html')); C7.clear(); pg.goto(BASE + '/learn/friend/ABCD2345', wait_until='commit')
    try: pg.wait_for_function('window.__lc187 && window.__lc187.B', timeout=15000)
    except Exception: pass
    out('X3 on his own phone, which never counts, a puzzle opens too [the board, asked once, nothing sent]', [pg.evaluate('!!(window.__lc187 && window.__lc187.B)'), len(got('lc207_get')), len(got('lc207_try'))]); c.close()
    # ================= A. the app =================
    c, pg = page7(br, 'A', h=844); pg.add_init_script("navigator.share = async d => { window.__sh = { text: d.text, files: (d.files || []).map(f => [f.name, f.type, f.size > 9000]) } }; navigator.canShare = () => true"); pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    pg.evaluate("localStorage.setItem('lc-hub-mistakes-v1', JSON.stringify(%s))" % _json.dumps(LOG9)); pg.goto(APP + '#my-mistakes'); pg.wait_for_selector('[data-lc161=go]', timeout=30000); pg.wait_for_timeout(1500); pg.evaluate(CLOSE); pg.locator('[data-lc161=go]').click(); pg.wait_for_timeout(1000)
    sq = lambda a: pg.locator('[data-lc161-b] [data-sq="%s"]' % a)
    sq('c4').click(); pg.wait_for_timeout(150); sq('f7').click(); pg.wait_for_selector('[data-lc161-fb] [data-lc207]', timeout=15000); pg.screenshot(path=SHOTS + '/r9148-fixed.png')
    out('A1 the one you just fixed can go to a friend', pg.inner_text('[data-lc161-fb] [data-lc207]')); pg.click('[data-lc161-fb] [data-lc207]'); pg.wait_for_selector('[data-lc207-go]:not([disabled])', timeout=30000); pg.wait_for_timeout(300); pg.screenshot(path=SHOTS + '/r9148-send.png')
    out('A2 the sheet [the board, what the friend sees, no sideways scroll]', [pg.locator('.lc207-b svg').count(), 'Nobody sees your username, your opponent or your game' in pg.inner_text('[data-lc207-box]'), pg.evaluate(OV7)])
    pg.fill('[data-lc207-n]', 'Anna'); pg.click('[data-lc207-go]'); pg.wait_for_selector('[data-lc207-copy]', timeout=9000); pg.wait_for_timeout(900); m = got('lc207_make')[-1]['p']; pg.screenshot(path=SHOTS + '/r9148-ready.png')
    out('A3 what is sent, and nothing else [the keys, the position, the move from the game, the answer, the cost, the name]', [sorted(m), m['fen'] == FA, m['played'], m['good'][:1], m['cost'], m['name']])   # on a busy computer Stockfish takes castling as good too (two good moves are allowed)
    out('A4 the phone’s own share sheet with the link and a picture [the words, the picture]', [pg.evaluate("window.__sh.text"), pg.evaluate("window.__sh.files")])
    pg.evaluate(CLOSE); MINE['items'] = [{'code': 'ABCD2345', 'fen': FA, 'played': 'e5f7', 'at': '2027-01-01T10:00:00Z', 'opens': 3, 'tried': 3, 'found': 2, 'first': 1, 'names': ['Bob'], 'new': 2}]
    pg.evaluate("window.__q = []; const o = Quiet.push; Quiet.push = function (k, t, x) { window.__q.push([t, x]); return o.apply(this, arguments) }"); pg.evaluate("LC207._t.look()"); pg.wait_for_timeout(700)
    out('A5 one line in the bell when somebody found it', pg.evaluate("window.__q")); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1200); pg.evaluate("location.hash = '#my-mistakes'"); pg.wait_for_selector('[data-lc207-s]', timeout=9000); pg.wait_for_timeout(400); pg.locator('[data-lc207-s]').scroll_into_view_if_needed(); pg.screenshot(path=SHOTS + '/r9148-mine.png')
    out('A6 and on the page of your mistakes [the line, no sideways scroll]', [pg.inner_text('[data-lc207-s] b'), pg.evaluate(OV7)]); c.close(); br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
