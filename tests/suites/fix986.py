# fix986 (9.86.0): release 1 of the 2 Dec 2026 fixes. Real Chromium, 390x844; Supabase stubbed.
# (1) sign-in: many token() calls at once = ONE refresh (it used to send the same refresh token many times and the first refusal signed the
#     member out); a refused refresh with no newer session signs out, a network error does not.
# (2) boards: a same-route re-render of a board screen keeps the scroll, a route change goes to the top; scrollToEl leaves a board that is
#     in view alone; the board sits in the middle of its box; a wrong move flashes the board's edge and moves nothing.
# (3) opening learn queue: every line of the chapter once, all again (never the same line twice in a row), then the drill.
# (4) Endgame Instant Train: the chapter's exercises in order from the first, no intro screen; the theory screen puts the board first,
#     the theory folded, Coach Lanckriet's voice bar beside it.
# (5) MSPC trainer list: a Gem / course list plays in its own order and ends with "List finished" (never random positions).
# (6) e-book buyer: the welcome sheet asks the library (lc70_open) instead of treating "signed in" as "owned".
import json as _json
APP = 'http://127.0.0.1:8765/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
SIGNED = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: 'r0', exp: Date.now() + 36e5, email: 'member@example.com' }))"
ST = {'refresh': [], 'mode': 'ok', 'open': {'ok': True, 'access': 'owned'}}
FEN = ['r1bq1rk1/ppppnppp/2n5/4P3/3P4/2PB1N2/P1PB2PP/R2QK2R w KQ - 3 11']
def row(i):
    return {'id': 'q' + str(i), 'game_id': '11111111' + str(i), 'kind': 'great', 'fen': FEN[0], 'side': 'w', 'played': 'd3h7', 'best': 'd3h7', 'solution': ['d3h7', 'g8h7', 'f3g5'],
            'line': ['d3h7', 'g8h7', 'f3g5'], 'reply': ['g8h7'], 'prev': 'e8g8', 'prev_fen': 'r1bqk2r/ppppnppp/2n5/4P3/3P4/2PB1N2/P1PB2PP/R2QK2R b KQkq - 2 10', 'tier': '1600-1999', 'eco': 'C20',
            'phase': 'middlegame', 'tags': [], 'featured': False, 'my_rating': 1850, 'opp_rating': 1900, 'time_class': 'rapid', 'end_time': '2026-03-01T10:00:00Z', 'opening': 'Test', 'result': 'win'}
def sb(r):
    u = r.request.url
    if '/auth/v1/token' in u:
        ST['refresh'].append(_json.loads(r.request.post_data or '{}').get('refresh_token'))
        if ST['mode'] == 'ok' and len(ST['refresh']) == 1:
            import time; time.sleep(0.3)
            return r.fulfill(status=200, content_type='application/json', body=_json.dumps({'access_token': 'new1', 'refresh_token': 'r1', 'expires_in': 3600}))
        return r.fulfill(status=400, content_type='application/json', body='{"error":"invalid_grant","error_description":"Invalid Refresh Token: Already Used"}')
    if '/rest/v1/rpc/mg_by_ids' in u:
        return r.fulfill(status=200, content_type='application/json', body=_json.dumps([row(3), row(1), row(2)]))
    if '/rest/v1/rpc/lc70_open' in u:
        return r.fulfill(status=200, content_type='application/json', body=_json.dumps(ST['open']))
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre=''):
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'fix986-' + tag); pg.route(SB + '/**', sb)
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    return c, pg
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
with sync_playwright() as p:
    br = p.chromium.launch()
    # (1) one refresh for many callers
    c, pg = fresh(br, 'token', APP + '#home'); pg.evaluate(CLOSE)
    del ST['refresh'][:]; ST['mode'] = 'ok'
    pg.evaluate("localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'old', refresh_token: 'r0', exp: Date.now() - 1000, email: 'member@example.com' }))")
    toks = pg.evaluate("""(async () => { const t = await Promise.all([0,1,2,3,4,5,6,7].map(() => LC26.sync.token())); const a = LC26.sync.session(); return [[...new Set(t)], a && a.access_token, a && a.refresh_token]; })()""")
    out('one refresh for 8 callers [refresh calls, tokens, session token, refresh token]', [len(ST['refresh'])] + toks)
    del ST['refresh'][:]; ST['mode'] = 'refuse'
    pg.evaluate("localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'old', refresh_token: 'rX', exp: Date.now() - 1000, email: 'member@example.com' }))")
    out('a refused refresh with no newer session [token, signed out]', pg.evaluate("(async () => { const t = await LC26.sync.token(); return [t, !LC26.sync.session()]; })()"))
    c.close()
    # (2) boards and scroll
    c, pg = fresh(br, 'board', APP + '#openings'); pg.evaluate(CLOSE)
    pg.evaluate("""(() => { const l = Trees.lines()[0]; App.ui.op = Object.assign(App.ui.op || {}, { tab: l.group, screen: 'train', lineId: l.id, lv: l.lvl, lvLine: l.id, mode: 'drill', only: false, picked: true, scope: 'line' }); rerender(); })()"""); pg.wait_for_timeout(2500)
    pg.evaluate("window.scrollTo(0, document.querySelector('#view .lc-board').getBoundingClientRect().top + pageYOffset - 200)"); pg.wait_for_timeout(300); y0 = pg.evaluate("Math.round(document.querySelector('#view .lc-board').getBoundingClientRect().top)")
    pg.evaluate("rerender()"); pg.wait_for_timeout(2500)
    y1 = pg.evaluate("Math.round(document.querySelector('#view .lc-board').getBoundingClientRect().top)")
    out('same board screen re-rendered [the board stays on the same spot of the screen]', [abs(y1 - y0) <= 3] + ([] if abs(y1 - y0) <= 3 else [y0, y1]))
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1200)
    out('another route [top]', pg.evaluate("Math.round(pageYOffset)"))
    out('board box [left gap equals right gap, a wrong move moves nothing, the edge flashes]', pg.evaluate("""(async () => { const host = document.createElement('div'); host.style.width = '366px'; document.querySelector('#view').prepend(host);
      const b = Board(host, {}); await new Promise(r => setTimeout(r, 300)); const hr = host.getBoundingClientRect(), br = host.querySelector('.board-b72b1').getBoundingClientRect();
      b.shake(); await new Promise(r => setTimeout(r, 80)); const w = host.querySelector('.lc-board');
      const res = [Math.abs((br.left - hr.left) - (hr.right - br.right)) <= 1, getComputedStyle(w).transform, getComputedStyle(host.querySelector('.board-b72b1')).animationName]; b.destroy && b.destroy(); host.remove(); return res; })()"""))
    out('scrollToEl with the board in view [no scroll]', pg.evaluate("""(async () => { const host = document.createElement('div'); host.style.width = '300px'; document.querySelector('#view').prepend(host); const b = Board(host, {});
      window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 300)); scrollToEl(host); await new Promise(r => setTimeout(r, 600)); const y = Math.round(pageYOffset); b.destroy && b.destroy(); host.remove(); return y; })()"""))
    # (3) the chapter learn queue
    out('learn queue [lines started in order: pass 1, pass 2, then the drill]', pg.evaluate("""(async () => { location.hash = '#openings'; App.ui.op = Object.assign({}, App.ui.op, { screen: '' }); rerender(); await new Promise(r => setTimeout(r, 1800)); localStorage.removeItem('lc67-lq');   // no real trainer on the page: its own draw takes LC67.flow.cur over
      const panel = document.createElement('div'); panel.innerHTML = '<div class="st-feedback"></div>'; document.querySelector('#view').appendChild(panel);
      const set = [{ id: 'A' }, { id: 'B' }, { id: 'C' }], log = []; let line = set[0];
      for (let n = 0; n < 6; n++) { const c = { topic: 'x', set: set, line: line, panel: panel, learn: true, v: { finished: true }, start: (l, lrn) => { log.push(l.id + (lrn ? 'L' : 'D')); line = l } };
        LC67.flow.cur = c; LC67.flow.chapterLearn(c);
        for (let k = 0; k < 24 && log.length <= n; k++) { await new Promise(r => setTimeout(r, 250)); document.querySelectorAll('.sheet-wrap').forEach(x => x.remove()); } }   // the next step waits while a pop-up of another module is open: close it, as a person does
      panel.remove(); return [log.join(' '), log.every((x, i) => !i || x !== log[i - 1])]; })()"""))
    c.close()
    # (4) Endgame Instant Train and the theory screen
    c, pg = fresh(br, 'eg', APP + '#endgame', SIGNED); pg.evaluate(CLOSE)
    exp = pg.evaluate("""(() => { const b = document.querySelector('[data-eg-chain]'); if (!b) return null; return b.getAttribute('data-eg-chain').split(',').length; })()""")
    pg.evaluate("document.querySelector('[data-eg-chain]').click()"); pg.wait_for_timeout(1500)
    out('Instant Train [a chapter button, the puzzle screen at puzzle 1, label, no learn screen]', [bool(exp), pg.evaluate("((document.querySelector('#egp-panel .st-kicker') || {}).textContent || '').replace(/ · rated \\d+/, '')").startswith('Instant Train · puzzle 1 of '), pg.evaluate("!document.querySelector('#egx-theory')")])
    pg.evaluate("(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'next'); document.querySelector('#egp-panel').appendChild(b); b.click(); })()"); pg.wait_for_timeout(800)
    out('Next [puzzle 2]', pg.evaluate("/puzzle 2 of/.test((document.querySelector('#egp-panel .st-kicker') || {}).textContent || '')"))
    pg.evaluate("(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'back'); document.querySelector('#egp-panel').appendChild(b); b.click(); })()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-eg-open$=\"|learn\"]').click()"); pg.wait_for_timeout(1500)
    out('theory screen [board before the theory, theory folded, voice bar]', pg.evaluate("""(() => { const b = document.querySelector('#egl-board'), t = document.querySelector('#egx-theory'); if (!b || !t) return [!!b, !!t];
      return [!!(b.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING), !t.querySelector('details[open]'), !!document.querySelector('[data-egv]')]; })()"""))
    c.close()
    # (5) MSPC trainer list in its order, then the end
    c, pg = fresh(br, 'list', APP + '#home'); pg.evaluate(CLOSE)
    pg.evaluate("sessionStorage.setItem('lc95-open', JSON.stringify({ ids: ['q1', 'q2', 'q3'], label: 'Kyenzo’s Gems' })); location.hash = '#think'"); pg.wait_for_timeout(2500)
    out('list order [as given]', pg.evaluate("LC95._t.state().list.map(x => x.id).join(',')"))
    for _ in range(3):
        pg.evaluate("document.querySelector('[data-lc95=\"next\"]') && document.querySelector('[data-lc95=\"next\"]').click()"); pg.wait_for_timeout(600)
    out('after the last one [List finished, play again button]', pg.evaluate("[/List finished/.test(document.body.innerText), !!document.querySelector('[data-lc95=\"again\"]')]"))
    c.close()
    # (6) the e-book buyer's welcome sheet
    ST['open'] = {'ok': True, 'access': 'owned'}
    c, pg = fresh(br, 'book1', APP + '?paid=dm&tier=ebook&session_id=cs_t1#home', SIGNED)
    try: pg.wait_for_function("document.querySelector('[data-lc113-w]')", timeout=8000)      # the sheet comes about 3 s after the page
    except Exception: pass
    out('book owned [sheet says it is in the library]', pg.evaluate("/Your book is in your library/.test(document.body.innerText)"))
    c.close()
    ST['open'] = {'ok': False, 'error': 'no_access'}
    c, pg = fresh(br, 'book2', APP + '?paid=dm&tier=ebook&session_id=cs_t2#home', SIGNED)
    try: pg.wait_for_function("document.querySelector('[data-lc113-w]')", timeout=8000)
    except Exception: pass
    out('book not on this account [names the account, no "in your library"]', pg.evaluate("[/This account \\(member@example\\.com\\) has no The 2000\\+ Blueprint yet/.test(document.body.innerText), !/Your book is in your library/.test(document.body.innerText)]"))
    c.close(); br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
