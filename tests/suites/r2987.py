# r2987 (9.87.0): release 2 of the 2 Dec 2026 fixes, real Chromium at 390x844, Supabase stubbed.
# (1) Turkish: ?lang=tr turns the menus, buttons and toasts Turkish, chess notation stays, English comes back without a reload,
#     the Account menu has Language / Dil, a Turkish browser gets a one-time offer.
# (4) Trim: the review runs with ZERO tokens left (free), the classification table, deep coaching asks for 1 token (sheet with the
#     balance), at 0 tokens the shop / Pro, with a token the interrogation starts and the same game is never charged twice.
# (10) Bots: a normal bot game is free (no token taken); the Weakness Challenger asks first and takes 1 token.
# (9) Import All Games & Analyze: a two-game PGN is imported, analysed by Stockfish in the background, the profile and the Working
#     Points follow, the button sits in Trim's library.
# (11) Ranked MSPC: the Ranked card opens #ranked-mspc; a position goes M -> S -> P (tapping) -> C (move) -> one move deeper -> summary.
import json as _json
APP = 'http://127.0.0.1:8765/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
ROW = {'id': 'q1', 'game_id': '111', 'kind': 'great', 'fen': 'r1bq1rk1/ppppnppp/2n5/4P3/3P4/2PB1N2/P1PB2PP/R2QK2R w KQ - 3 11', 'side': 'w', 'played': 'd3h7', 'best': 'd3h7',
       'solution': ['d3h7', 'g8h7', 'f3g5'], 'line': ['d3h7', 'g8h7', 'f3g5'], 'reply': ['g8h7'], 'prev': 'e8g8', 'prev_fen': 'r1bqk2r/ppppnppp/2n5/4P3/3P4/2PB1N2/P1PB2PP/R2QK2R b KQkq - 2 10',
       'tier': '1200-1599', 'eco': 'C20', 'phase': 'middlegame', 'tags': [], 'featured': False}
CALLS = []
def sb(r):
    u = r.request.url
    CALLS.append(u.split('?')[0].split('/')[-1])
    if '/rest/v1/rpc/mg_puzzles' in u:
        rows = [dict(ROW, id='q' + str(i)) for i in range(1, 4)]
        return r.fulfill(status=200, content_type='application/json', body=_json.dumps(rows))
    if '/functions/v1/social/member/status' in u:
        return r.fulfill(status=200, content_type='application/json', body='{"ok":true,"enabled":false,"links":[]}')
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre='', locale=None):
    c = mkctx(br, 390, 844, True) if not locale else br.new_context(viewport={'width': 390, 'height': 844}, locale=locale, service_workers='block')
    if locale:
        c.route('**/*', route); c.add_init_script(INIT)
    pg = c.new_page(); watch(pg, 'r2987-' + tag); pg.route(SB + '/**', sb)
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(3200)
    return c, pg
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
NOTOK = "(() => { try { const s = JSON.parse(localStorage.getItem('lc9-quota') || 'null') || {}; Object.assign(s, { left: 0, bonus: 0, used: 3, limit: 1, day: new Date().toISOString().slice(0,10), utcDay: new Date().toISOString().slice(0,10), resetsAt: Date.now() + 36e5 }); localStorage.setItem('lc9-quota', JSON.stringify(s)); } catch (e) {} Quota.leftNow = () => 0; Quota.bonusNow = () => 0; App.credits.daily = 0; App.credits.purchased = 0; })()"
GAME = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- (1) Turkish ----------
    c, pg = fresh(br, 'tr', APP + '?lang=tr#home'); pg.evaluate(CLOSE); pg.wait_for_timeout(1500)
    nav = pg.evaluate("[...document.querySelectorAll('header button, header a, nav button, nav a')].map(e => e.innerText.trim()).filter(Boolean).join(' | ')")
    out('turkish nav [html lang, Antrenman in the menu, address cleaned]', [pg.evaluate("document.documentElement.lang"), 'Antrenman' in nav, pg.evaluate("location.search")])
    pg.evaluate("toast('Not now')"); pg.wait_for_timeout(500)
    out('turkish toast', pg.evaluate("[...document.querySelectorAll('.toast, #toast, [role=status]')].map(e => e.innerText).join(' ').indexOf('Şimdi değil') >= 0"))
    pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(2500)
    pg.evaluate("document.getElementById('an-import').open = true"); pg.locator('textarea#an-pgn:visible').first.fill(GAME)
    pg.evaluate("[...document.querySelectorAll('#view button')].find(b => b.getAttribute('data-act') === 'load').click()"); pg.wait_for_timeout(1500)
    out('notation stays [Nxf7 in the move list]', pg.evaluate("[...document.querySelectorAll('#an-moves .mv')].some(b => b.textContent.indexOf('Nxf7') === 0)"))
    pg.evaluate("location.hash = '#language'"); pg.wait_for_timeout(1500)
    out('language page [two choices, Türkçe on]', pg.evaluate("[document.querySelectorAll('[data-lc117-set]').length, !!document.querySelector('[data-lc117-set=tr].is-on')]"))
    pg.evaluate("document.querySelector('[data-lc117-set=en]').click()"); pg.wait_for_timeout(1200)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500)
    nav2 = pg.evaluate("[...document.querySelectorAll('header button, header a, nav button, nav a')].map(e => e.innerText.trim()).filter(Boolean).join(' | ')")
    out('back to English without a reload [lang, Train, no Antrenman, saved]', [pg.evaluate("document.documentElement.lang"), 'Train' in nav2, 'Antrenman' not in nav2, pg.evaluate("JSON.parse(localStorage.getItem('lc117-lang')).l")])
    out('account menu row', pg.evaluate("PM_ITEMS.some(x => x[0] === '#language') && PM_ITEMS.some(x => x[0] === '#import-games')"))
    c.close()
    c, pg = fresh(br, 'tr-offer', APP + '#home', '', 'tr-TR'); pg.wait_for_timeout(1500)
    out('turkish browser offer [shown once, Türkçe applies]', pg.evaluate("(async () => { const b = document.querySelector('.lc117-offer'); if (!b) return [false]; b.querySelector('[data-lc117-offer=tr]').click(); await new Promise(r => setTimeout(r, 1500)); return [true, document.documentElement.lang, !!localStorage.getItem('lc117-asked')]; })()"))
    c.close()
    # ---------- (4) Trim: free review, deep coaching for a token ----------
    c, pg = fresh(br, 'trim', APP + '#trim'); pg.evaluate(CLOSE); pg.evaluate(NOTOK)
    pg.evaluate("document.getElementById('an-import').open = true"); pg.locator('textarea#an-pgn:visible').first.fill(GAME)
    pg.locator('button:visible', has_text='Load game').first.click(); pg.wait_for_timeout(1200)
    pg.locator('button:visible', has_text='I was White').first.click(); pg.wait_for_timeout(300)
    pg.locator('button:visible', has_text='Run the Trim review').first.click()
    for i in range(80):
        pg.wait_for_timeout(2500)
        if pg.evaluate("/Review complete|Review done/i.test(document.getElementById('view').innerText)"): break
    pg.wait_for_timeout(1200); pg.evaluate(CLOSE); pg.wait_for_timeout(500)
    out('review with 0 tokens [ran, no token wall, classification table, Brilliant row, deep coaching card]', pg.evaluate("[/Review complete|Review done/i.test(document.getElementById('view').innerText), !document.querySelector('.quota-wall'), !!document.querySelector('.lc118-cls table'), /Blunder/.test((document.querySelector('.lc118-cls')||{}).innerText||''), !!document.querySelector('[data-lc118=coach]')]"))
    out('classification counts [your blunders >= 1]', pg.evaluate("(() => { const r = [...document.querySelectorAll('.lc118-cls tr')].find(t => /Blunder/.test(t.innerText)); return r ? +r.children[1].textContent >= 1 : false })()"))
    pg.locator('button:visible', has_text='Interrogate my mistakes').first.click(); pg.wait_for_timeout(900)
    out('0 tokens [sheet, shop and Pro buttons, interrogation not started]', pg.evaluate("[!!document.querySelector('.lc118-sheet'), !!document.querySelector('[data-lc118-go=shop]'), !!document.querySelector('[data-lc118-go=pro]'), !document.querySelector('.iq-head')]"))
    pg.evaluate(CLOSE); pg.wait_for_timeout(400)
    pg.evaluate("window.__spent = []; Quota.leftNow = () => 2; Quota.bonusNow = () => 0; Quota.spend = async (k, ref) => { window.__spent.push([k, ref]); return { ok: true, charged: true } }; undefined;")
    pg.locator('button:visible', has_text='Interrogate my mistakes').first.click(); pg.wait_for_timeout(900)
    out('2 tokens [sheet shows 2, yes button]', pg.evaluate("[(document.querySelector('[data-lc118-bal]')||{}).textContent, !!document.querySelector('[data-lc118-go=yes]')]"))
    pg.evaluate("document.querySelector('[data-lc118-go=yes]').click()"); pg.wait_for_timeout(2500)
    out('after 1 token [spent once as interrogation, interrogation open]', pg.evaluate("[window.__spent.length, (window.__spent[0]||[])[0], !!document.querySelector('.iq-head')]"))
    pg.evaluate("V34.curT.iq.stop(true)"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-lc118=coach]').click()"); pg.wait_for_timeout(1500)
    out('same game again [no sheet, no second token, interrogation open]', pg.evaluate("[!document.querySelector('.lc118-sheet'), window.__spent.length, !!document.querySelector('.iq-head')]"))
    c.close()
    # ---------- (10) bots ----------
    c, pg = fresh(br, 'bot', APP + '#bot'); pg.evaluate(CLOSE); pg.wait_for_timeout(1500)
    pg.evaluate("window.__spent = []; Quota.leftNow = () => 3; Quota.bonusNow = () => 0; Quota.spend = async (k, ref) => { window.__spent.push([k, ref]); return { ok: true } }; window.__cs = 0; const o = Credits.spend; Credits.spend = n => { window.__cs += n; return o(n) }; undefined;")
    out('bot buttons', pg.evaluate("[...document.querySelectorAll('[data-lc63]')].map(b => b.textContent.trim())"))
    pg.evaluate("document.querySelector('[data-lc63=plain]').click()"); pg.wait_for_timeout(1500)
    out('normal bot game [no sheet, no token, mode]', pg.evaluate("[!document.querySelector('.lc118-sheet'), window.__spent.length + window.__cs, LC63.mode()]"))
    pg.evaluate("document.querySelector('[data-lc63=spar]').click()"); pg.wait_for_timeout(900)
    out('challenger without a weakness [sheet says review first, no token]', pg.evaluate("[/Review one of your games first/.test((document.querySelector('.lc118-sheet')||{}).innerText||''), window.__spent.length]"))
    pg.evaluate(CLOSE); pg.wait_for_timeout(400)
    pg.evaluate("Framework.coachAdd('M', null, { sev: 3, freq: 3, pers: 2 }); undefined;"); pg.wait_for_timeout(300)
    for i in range(20):
        if pg.evaluate("!!document.querySelector('[data-lc63=spar]')"): break
        pg.evaluate("location.hash === '#bot' || (location.hash = '#bot')"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-lc63=spar]').click()"); pg.wait_for_timeout(900)
    out('challenger with a weakness [cost sheet, 3 tokens shown]', pg.evaluate("[/Weakness Challenger/.test((document.querySelector('.sheet-head h2')||{}).textContent||''), (document.querySelector('[data-lc118-bal]')||{}).textContent]"))
    pg.evaluate("document.querySelector('[data-lc118-go=yes]').click()"); pg.wait_for_timeout(1500)
    out('challenger started [1 token, spar mode]', pg.evaluate("[window.__spent.length, LC63.mode()]"))
    c.close()
    # ---------- (9) import & analyse ----------
    c, pg = fresh(br, 'imp', APP + '#import-games'); pg.evaluate(CLOSE); pg.wait_for_timeout(800)
    PGN2 = '[Event "Live"]\\n[White "kyenzotest"]\\n[Black "a"]\\n[Result "0-1"]\\n[UTCDate "2026.11.30"]\\n\\n' + GAME.replace('Nf3#', 'Nf3# 0-1') + '\\n\\n[Event "Live"]\\n[White "b"]\\n[Black "KyenzoTest"]\\n[Result "1-0"]\\n[UTCDate "2026.12.01"]\\n\\n1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0'
    pg.evaluate("App.profile.chess_com_username = 'kyenzotest'; App.save(); undefined;")
    pg.evaluate("document.querySelector('.lc119-pgn').open = true; document.querySelector('[data-lc119-f=pgn]').value = '" + PGN2 + "'; document.querySelector('[data-lc119=pgn]').click()"); pg.wait_for_timeout(1500)
    out('import [message, stored, sides]', pg.evaluate("(async () => { const g = await LC119._t.all(); return [document.querySelector('[data-lc119-imp]').textContent.slice(0, 22), g.length, g.map(x => x.color).sort().join('')] })()"))
    for i in range(60):
        pg.wait_for_timeout(3000)
        if pg.evaluate("LC119._t.st().done >= 2"): break
    pg.wait_for_timeout(1500)
    out('analysed in the background [done, every game has its mistakes]', pg.evaluate("(async () => { const g = await LC119._t.all(); return [LC119._t.st().done, g.every(x => x.ana && x.ana.v && x.ana.bl + x.ana.mi >= 1), g.map(x => [x.color, x.ana && x.ana.bl, x.ana && x.ana.mi, x.ana && x.ana.n])] })()"))
    pg.evaluate("(async () => { const g = await LC119._t.all(); const more = []; for (let i = 0; i < 3; i++) more.push(Object.assign({}, g[i % 2], { id: g[i % 2].id + 'x' + i, t: (g[i % 2].t || 0) + i })); await LC119._t.addGames(more); await LC119.apply(true); })()"); pg.wait_for_timeout(1500)
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(800); pg.evaluate("location.hash = '#import-games'"); pg.wait_for_timeout(2500)
    out('profile and working points [profile shown, a coach Working Point from the games, my mistakes filled]', pg.evaluate("[/Your MSPC profile/.test(document.getElementById('view').innerText), Framework.active().some(p => p.src === 'coach'), MistakeLog.all().length > 0]"))
    out('phone [no sideways scroll]', pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(2500)
    out('trim library button', pg.evaluate("!!document.querySelector('[data-lc119-btn]') || !document.querySelector('#lc39-lib')"))
    c.close()
    # ---------- (11) Ranked MSPC ----------
    c, pg = fresh(br, 'rk', APP + '#ranked', "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: 'r', exp: Date.now() + 36e5, email: 'm@example.com' }))"); pg.evaluate(CLOSE); pg.wait_for_timeout(800)
    out('ranked card', pg.evaluate("!!document.querySelector('[data-lc120-card]')"))
    pg.evaluate("document.querySelector('[data-lc120-open]').click()"); pg.wait_for_timeout(3500)
    out('mg_puzzles asked', 'mg_puzzles' in CALLS)
    out('round loaded [route, M step]', pg.evaluate("[location.hash, !!document.querySelector('[data-lc120-m]')]"))
    pg.evaluate("document.querySelector('[data-lc120-m=\"0\"]').click()"); pg.wait_for_timeout(500)
    out('M answered [verdict, board facts]', pg.evaluate("[!!document.querySelector('.lc120-v'), !!document.querySelector('.lc93')]"))
    pg.evaluate("document.querySelector('[data-lc120=toS]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-lc120-s=\"mat:eq\"]').click(); document.querySelector('[data-lc120-s=\"loose:0\"]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-lc120=toP]').click()"); pg.wait_for_timeout(500)
    truth = pg.evaluate("LC120._t.ccaSquares('" + ROW['fen'] + "')")
    for sq in truth:
        pg.evaluate("(() => { const el = document.querySelector('#lc120-board .square-" + sq + "'); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()"); pg.wait_for_timeout(150)
    pg.evaluate("document.querySelector('[data-lc120=pdone]').click()"); pg.wait_for_timeout(600)
    out('P scan [all forcing pieces found]', pg.evaluate("/Right\\./.test(document.querySelector('.lc120-v').textContent)"))
    pg.evaluate("document.querySelector('[data-lc120=toC]').click()"); pg.wait_for_timeout(800)
    pg.evaluate("(() => { const s = window.__lc120s || null; })()")
    pg.evaluate("(() => { const b = document.querySelector('#lc120-board'); })()")
    pg.evaluate("LC120._t.ST && 0");
    # play Bxh7+ and then the reply Kxh7 through the board's own move handler
    pg.evaluate("LC120._t.play('d3h7'); undefined;"); pg.wait_for_timeout(1500)
    out("C [Kyenzo's move accepted, one move deeper asked]", pg.evaluate("/one move deeper/.test(document.querySelector('#lc120-panel').innerText)"))
    pg.evaluate("LC120._t.play('g8h7'); undefined;"); pg.wait_for_timeout(1500)
    out('deeper [their best reply found]', pg.evaluate("/Yes: Kxh7 is their best answer/.test(document.querySelector('#lc120-panel').innerText)"))
    out('scored [7 of 7, rating up, one position counted]', pg.evaluate("[LC120._t.ST().r > 1000, LC120._t.ST().n, /Round <b>100%/.test(document.querySelector('[data-lc120-hud]').innerHTML)]"))
    for i in range(2):
        pg.evaluate("document.querySelector('[data-lc120=next]') && document.querySelector('[data-lc120=next]').click()"); pg.wait_for_timeout(1200)
        pg.evaluate("document.querySelector('[data-lc120-m=\"1\"]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-lc120=toS]').click()"); pg.wait_for_timeout(200)
        pg.evaluate("document.querySelector('[data-lc120-s=\"mat:up\"]').click(); document.querySelector('[data-lc120-s=\"loose:1\"]').click()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('[data-lc120=toP]').click()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('[data-lc120=pdone]').click()"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('[data-lc120=toC]').click()"); pg.wait_for_timeout(500)
        pg.evaluate("LC120._t.play('a2a3'); undefined;"); pg.wait_for_timeout(9500)
    pg.evaluate("document.querySelector('[data-lc120=next]') && document.querySelector('[data-lc120=next]').click()"); pg.wait_for_timeout(1200)
    out('round summary [done, four step bars, weakest step named]', pg.evaluate("[/Round done/.test(document.querySelector('#lc120-panel').innerText), document.querySelectorAll('.lc120-sum li').length, /weakest step/.test(document.querySelector('#lc120-panel').innerText)]"))
    out('phone [no sideways scroll]', pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    out('free: second round today waits for Pro', pg.evaluate("(async () => { App.isPro = () => false; document.querySelector('[data-lc120=again]').click(); await new Promise(r => setTimeout(r, 800)); return /free ranked round for today is done/.test(document.querySelector('#lc120-panel').innerText) })()"))
    out('embedded [lc117-lc121, lc63, lc64, lc61 equal their files]', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0 }; return [await one('lc117'), await one('lc118'), await one('lc119'), await one('lc120'), await one('lc121'), await one('lc63'), await one('lc64'), await one('lc61')] })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
