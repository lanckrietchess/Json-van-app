# r9129 (9.127.0): LC167 "Your chess week" and LC168 the owner's nightly copy. Real Chromium, 390 x 844; Supabase is a stand-in, the player's games
# are put in LC119's own store. The numbers behind the pages: node tests/lc167_unit.test.js; the copy itself: node tests/backup.test.mjs.
#  W. The card on Home from Monday to Thursday, once; the story on the whole screen (pages, keys, back, close, focus), only pages with something to say,
#     the picture to share, #week any time, not enough games, the link on My progress, nothing for somebody who just started in the DM.
#  M. By mail (LC170): only for a signed-in player and only when the server can send; off until the tap; on the last page and under Account.
#  B. The owner's page: last night's copy, the list, a download, a missing server, a late copy, nobody else.
import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9125.py')).read().split('\nwith sync_playwright() as p:')[0])
BK = {'r': {'ok': True, 'now': '2026-12-28T08:00:00Z', 'got_at': None, 'errors': [], 'days': [{'day': '2026-12-28', 'rows': 48211, 'bytes': 6400000, 'at': '2026-12-28T02:12:00Z', 'got_at': None, 'tables': 187}, {'day': '2026-12-27', 'rows': 47900, 'bytes': 6350000, 'at': '2026-12-27T02:12:00Z', 'got_at': None, 'tables': 187}]}, 'days': []}
ML = {'r': {'ok': True, 'ready': True, 'on': False, 'email': 'player@example.com'}, 'set': {'ok': True, 'on': True}, 'sent': []}
def sb7(r):
    u = r.request.url; H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers=H, body='')
    if '/rest/v1/rpc/lc168_status' in u: return r.fulfill(status=200 if BK['r'] else 404, content_type='application/json', headers=H, body=_json.dumps(BK['r'] or {'code': 'PGRST202'}))
    if '/rest/v1/rpc/lc170_get' in u: return r.fulfill(status=200 if ML['r'] else 404, content_type='application/json', headers=H, body=_json.dumps(ML['r'] or {'code': 'PGRST202'}))
    if '/rest/v1/rpc/lc170_set' in u: ML['sent'].append(_json.loads(r.request.post_data or '{}')); return r.fulfill(status=200, content_type='application/json', headers=H, body=_json.dumps(ML['set']))
    if '/functions/v1/backup/day' in u: BK['days'].append(_json.loads(r.request.post_data or '{}').get('day')); return r.fulfill(status=200, content_type='application/x-tar', headers=H, body='x' * 2048)
    return sb4(r)
none = lambda r: r.fulfill(status=404, headers={'access-control-allow-origin': '*'}, body='{}')
# Monday 28 December 2026, 10:00: the clock of the page stands there
CLOCK = "(() => { const T0 = new Date(2026, 11, %d, 10, 0, 0).getTime(), D0 = Date, s = D0.now(); class X extends D0 { constructor(...a) { if (a.length) super(...a); else super(T0 + D0.now() - s) } static now() { return T0 + D0.now() - s } } window.Date = X })();"
F1 = 'r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5'; F2 = 'r1bq2kr/pppnb1pp/3p1n2/4pPN1/4P3/2NP2PP/PPP5/R1BQK2R w KQ - 2 12'
GAMES = """(async n => { const at = (d, h) => new Date(2026, 11, d, h).getTime(), P = (w, b) => '[Event "x"]\\n[WhiteElo "' + w + '"]\\n[BlackElo "' + b + '"]\\n\\n1. e4 e5 *', L = [];
  const A = o => Object.assign({ v: 1, n: 40, acc: 81, bl: 1, mi: 2, in: 0, best: 9, good: 9, lk: { M: 2, S: 1, P: 0, C: 0, T: 0 }, wl: { M: 45, S: 12, P: 6, C: 5, T: 0 }, ph: {}, op: 'Italian Game', worst: [], top: [], at: 1 }, o || {});
  for (let i = 0; i < 6; i++) L.push({ id: 'old' + i, site: 'chesscom', tc: 'rapid', color: 'w', res: i %% 2 ? 'win' : 'loss', t: at(15 + i, 20), opp: 'rival', oppR: 1390, pgn: P(1380 + i, 1390), ana: A({ bl: 2, mi: 3 }) });
  for (let i = 0; i < n; i++) L.push({ id: 'g' + i, site: 'chesscom', tc: 'rapid', color: i %% 2 ? 'b' : 'w', res: i %% 4 === 3 ? 'loss' : 'win', t: at(21 + i %% 6, 19 + (i > 5)), opp: 'rival' + i, oppR: 1400 + i * 14, pgn: i %% 2 ? P(1400, 1390 + i * 4) : P(1390 + i * 4, 1400),
    ana: A(i === 2 ? { top: [{ i: 22, san: 'Ne6', rank: 6, ph: 'middlegame', fen: '%s' }] } : i === 3 ? { worst: [{ i: 8, san: 'Nxf7', best: 'Bxf7+', k: 'M', cls: 'blunder', ph: 'opening', loss: 62, fen: '%s', t: '' }] } : {}) });
  await LC119._t.clearAll(); await LC119._t.addGames(L); return (await LC119._t.all()).length })""" % (F2, F1)
S = "document.querySelector('#lc167')"
TX = "document.querySelector('#lc167 .lc167-p').innerText.replace(/\\s+/g, ' ').trim()"

with sync_playwright() as p:
    br = p.chromium.launch()
    def app(tag, hash_, n=11, day=28, pre='', w=390, h=844, wait=2600):
        c = br.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700, accept_downloads=True); c.route('**/*', route); c.add_init_script(script=CLOCK % day); c.add_init_script(script=INIT); c.add_init_script(script=SHUT)
        pg = c.new_page(); watch(pg, 'r9129-' + tag); pg.route(SB + '/**', sb7); pg.route('https://api.chess.com/**', none)
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate(SEED9.replace("'tester'", "'student_one'")); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } })); localStorage.setItem('lc119', JSON.stringify({ auto: false, paused: true }))")
        if pre: pg.evaluate(pre)
        pg.goto(BASE + '/app.html?lc153=0#trim'); pg.wait_for_timeout(1500); k = pg.evaluate(GAMES + '(%d)' % n); pg.evaluate("location.hash = '%s'" % hash_); pg.wait_for_timeout(wait); return c, pg

    # ---------- W. the week ----------
    c, pg = app('card', '#home')
    out('W1 Monday, Home: one card with the numbers of last week', _js(pg, "[document.querySelectorAll('[data-lc167-card]').length, document.querySelector('[data-lc167-card] h2').innerText, document.documentElement.scrollWidth - innerWidth]"))
    pg.evaluate("document.querySelector('[data-lc167-card]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(250); pg.screenshot(path='/tmp/r9129_card.png')
    pg.locator('[data-lc167=open]').click(); pg.wait_for_selector('#lc167', timeout=8000); pg.wait_for_timeout(500); T = [pg.evaluate(TX)]; pg.screenshot(path='/tmp/r9129_1.png')
    out('W2 the story [a dialog, the focus in it, seven pages, the cover]', _js(pg, "[" + S + ".getAttribute('role'), " + S + ".contains(document.activeElement), document.querySelectorAll('.lc167-bars span').length]") + [T[0]])
    for i in range(6):
        if i % 2: pg.keyboard.press('ArrowRight')
        else: pg.locator('[data-lc167=next]').click()
        pg.wait_for_timeout(1200 if i == 0 else 420); T.append(pg.evaluate(TX)); pg.screenshot(path='/tmp/r9129_%d.png' % (i + 2))
        if pg.evaluate("(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)(document.querySelector('.lc167-p'))"): print('does not fit', i + 2, pg.evaluate("(e => [e.scrollHeight, e.clientHeight, e.scrollWidth, e.clientWidth])(document.querySelector('.lc167-p'))"))
    out('W3 the pages say what the games say', T[1:])
    out('W4 boards on two pages were drawn, the last page has no Next', _js(pg, "[getComputedStyle(document.querySelector('[data-lc167=next]')).visibility, document.querySelector('.lc167-n').innerText]"))
    with pg.expect_download(timeout=15000) as dl: pg.locator('[data-lc167=share]').click()
    dl.value.save_as('/tmp/r9129_share.png'); import struct; b = open('/tmp/r9129_share.png', 'rb').read(); out('W5 the picture [name, 1080 x 1920]', [dl.value.suggested_filename, list(struct.unpack('>II', b[16:24])), len(b) > 60000])
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(200); a = pg.evaluate("document.querySelector('.lc167-n').innerText"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    out('W6 back, Esc closes, the card is gone and stays gone', [a, pg.evaluate("!" + S), pg.evaluate("document.querySelectorAll('[data-lc167-card]').length")])
    pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800); a = pg.evaluate("document.querySelectorAll('[data-lc167-card]').length")
    pg.evaluate("location.hash = '#progress'"); pg.wait_for_timeout(2300); b = pg.evaluate("!!document.querySelector('[data-lc167-l]')"); pg.evaluate("document.querySelector('[data-lc167-l]').click()"); pg.wait_for_timeout(1800)
    out('W7 the same week again: no card; My progress has the link, #week opens the story', [a, b, pg.evaluate("[location.hash, !!" + S + "]")]); pg.locator('[data-lc167=close]').click(); pg.wait_for_timeout(500); out('W8 closed: back on My progress', pg.evaluate('location.hash')); c.close()
    c, pg = app('friday', '#home', day=25); out('W9 Friday: no card', pg.evaluate("document.querySelectorAll('[data-lc167-card]').length")); c.close()
    c, pg = app('no', '#home'); pg.locator('[data-lc167=no]').click(); pg.wait_for_timeout(200); pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1800); out('W10 the cross: gone for this week', pg.evaluate("document.querySelectorAll('[data-lc167-card]').length")); c.close()
    c, pg = app('few', '#week', n=2); out('W11 two games: no story, a normal sentence', _js(pg, "[!!" + S + ", /play three games in a week/.test(document.querySelector('#view').innerText)]")); c.close()
    c, pg = app('pc', '#home', w=1280, h=800); pg.locator('[data-lc167=open]').click(); pg.wait_for_selector('#lc167', timeout=8000); pg.wait_for_timeout(400); r = pg.evaluate("(r => [Math.round(r.width) <= 440, Math.abs(r.left + r.width / 2 - innerWidth / 2) < 10, r.top >= 0 && r.bottom <= innerHeight])(document.querySelector('.lc167-c').getBoundingClientRect())"); pg.screenshot(path='/tmp/r9129_pc.png')
    out('W12 a computer: a phone-wide story in the middle of the screen', r); c.close()

    # ---------- M. by mail ----------
    ME = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'player-token', refresh_token: '', exp: Date.now() + 36e5, email: 'player@example.com' }))"
    LAST = "(async () => { for (let i = 0; i < 6; i++) { document.querySelector('[data-lc167=next]').click(); await new Promise(r => setTimeout(r, 60)); } })()"
    MS = "(e => e ? [e.querySelector('input').checked, e.innerText.replace(/\\s+/g, ' ').trim()] : null)(document.querySelector('%s .lc167-m'))"
    c, pg = app('mail', '#week', pre=ME); pg.wait_for_selector('#lc167', timeout=8000); pg.evaluate(LAST); pg.wait_for_timeout(700); a = pg.evaluate(MS % '#lc167'); pg.screenshot(path='/tmp/r9129_mail.png')
    pg.locator('#lc167 .lc167-m').click(); pg.wait_for_timeout(500); out('M1 the last page offers the mail, off until the tap; the tap goes to the server with the chess name [before, sent, after]', [a, ML['sent'], pg.evaluate("document.querySelector('#lc167 .lc167-m input').checked")])
    ML['r'] = dict(ML['r'], on=True); ML['set'] = {'ok': False, 'error': 'no_email'}; pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(2600); unfold(pg); a = pg.evaluate(MS % '[data-lc167-acc]')
    pg.evaluate("document.querySelector('[data-lc167-acc]').scrollIntoView({block: 'center'})"); pg.locator('[data-lc167-acc] .lc167-m').click(); pg.wait_for_timeout(500); out('M2 Account says it is on; the server refuses: the switch goes back [text, still on, one card]', [a, pg.evaluate("document.querySelector('[data-lc167-acc] input').checked"), pg.evaluate("document.querySelectorAll('[data-lc167-acc]').length")]); pg.screenshot(path='/tmp/r9129_mail_acc.png'); c.close()
    ML['r'] = {'ok': True, 'ready': False, 'on': False}; c, pg = app('nomail', '#week', pre=ME); pg.wait_for_selector('#lc167', timeout=8000); pg.evaluate(LAST); pg.wait_for_timeout(600); a = pg.evaluate("!!document.querySelector('.lc167-m')"); pg.keyboard.press('Escape'); pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(1800); out('M3 no mail server: nowhere a promise', [a, pg.evaluate("!!document.querySelector('.lc167-m')")]); c.close()
    ML['r'] = {'ok': True, 'ready': True, 'on': False}; n0 = len(ML['sent']); c, pg = app('guest', '#week'); pg.wait_for_selector('#lc167', timeout=8000); pg.evaluate(LAST); pg.wait_for_timeout(600); out('M4 a guest: nothing asked', [pg.evaluate("!!document.querySelector('.lc167-m')"), len(ML['sent']) - n0]); c.close()

    # ---------- B. the nightly copy ----------
    OWN = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'owner-token', refresh_token: '', exp: Date.now() + 36e5, email: 'owner@example.com' }))"
    c, pg = app('backup', '#home', pre=OWN); pg.evaluate("LC49.owner = () => true; location.hash = '#backups'"); pg.wait_for_timeout(1300); t = pg.evaluate("document.querySelector('.lc168').innerText.replace(/\\s+/g, ' ')")
    out('B1 the owner sees last night [the sentence, rows and tables, two days, no copy at home yet, overflow]', ['Last night’s copy is safe' in t, '48,211 rows in 187 tables, 6.4 MB' in t, pg.evaluate("document.querySelectorAll('.lc168-l li').length"), 'You have no copy on your own computer yet' in t, pg.evaluate('document.documentElement.scrollWidth - innerWidth')]); pg.screenshot(path='/tmp/r9129_backup.png')
    with pg.expect_download(timeout=8000) as dl: pg.locator('[data-lc168]').first.click()
    out('B2 one tap takes it home [the day asked for, the file]', [BK['days'], dl.value.suggested_filename])
    BK['r'] = dict(BK['r'], days=[dict(BK['r']['days'][1], day='2026-12-24', at='2026-12-24T02:12:00Z')], errors=[{'day': '2026-12-27', 'tbl': 'public.big', 'error': 'HTTP 507'}]); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(300); pg.evaluate("location.hash = '#backups'"); pg.wait_for_timeout(1000)
    a = pg.evaluate("[!!document.querySelector('.lc168-now.is-late'), /public\\.big: HTTP 507/.test(document.querySelector('.lc168').innerText)]"); BK['r'] = None; pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(300); pg.evaluate("location.hash = '#backups'"); pg.wait_for_timeout(1000)
    out('B3 a late copy is said, with the reason; no server yet is said too', a + [pg.evaluate("/Not set up on the server yet/.test(document.querySelector('.lc168').innerText)")])
    pg.evaluate("LC49.owner = () => false; location.hash = '#home'"); pg.wait_for_timeout(300); pg.evaluate("location.hash = '#backups'"); pg.wait_for_timeout(500); out('B4 nobody else', pg.evaluate("/Only for the owner\\.$/.test(document.querySelector('#view').innerText.trim())")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_ABORTED' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
