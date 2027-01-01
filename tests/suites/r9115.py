# r9115 (9.115.0): real Chromium, Supabase stubbed. LC150, the Content Studio.
#  A. #content-studio (owner): Best picks ranked from lc150_queue, anonymous by default, Use -> the preview (Format A overview,
#     the expected gain fine-tuned, every mistake on a clean board with the Alarm Signal / Active Thought / where it is fixed,
#     Previous / Next, playing a move on the preview), the name only when allowed + ticked + Anonymize off, Before vs now,
#     Format B (result, result + what comes next), Format C (the quote, its tags), Mark as recorded, examples with the ribbon.
#  B. Pop Out Stage: /stage.html gets the scene, a tap on its board and its arrow keys come back, a blocked pop-up shows the
#     link, ?obs=1 hides the buttons, the localStorage fallback without BroadcastChannel.
#  C. The Creator Studio menu has "🎬 Content". D. The feedback question at the right moment (a clean game), the box unticked,
#     once per moment, never for the owner. E. A member's schedule goes into the history. F. Phone. G. Not the owner. H. Build.
import json as _json, re as _re
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'y', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
_SR = "(() => { const h = [...document.querySelectorAll('*')].find(e => e.shadowRoot && e.shadowRoot.getElementById('stage')); return h ? h.shadowRoot : null; })()"
F1 = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'
F2 = 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4'
F3 = '3r2k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'
MS = [{'fen': F1, 'san': 'Nf6', 'from': 'g8', 'to': 'f6', 'best': 'g6', 'bfrom': 'g7', 'bto': 'g6', 'loss': 90, 'k': 'M', 'ph': 'opening', 'side': 'b', 'no': 3},
      {'fen': F2, 'san': 'Bc5', 'from': 'f8', 'to': 'c5', 'best': 'd5', 'bfrom': 'd7', 'bto': 'd5', 'loss': 35, 'k': 'M', 'ph': 'opening', 'side': 'b', 'no': 4},
      {'fen': F3, 'san': 'Ra7', 'from': 'a1', 'to': 'a7', 'best': 'h3', 'bfrom': 'h2', 'bto': 'h3', 'loss': 95, 'k': 'S', 'ph': 'endgame', 'side': 'w', 'no': 30}]
PLAN = {'est': {'est': 1310}, 'analysed': 48, 'lead': 'M', 'wps': [{'k': 'M', 'elo': 140, 'share': 0.5}, {'k': 'S', 'elo': 90, 'share': 0.3}], 'mistakes': MS}
SMALL = {'est': {'est': 1500}, 'analysed': 12, 'wps': [{'k': 'C', 'elo': 30, 'share': 0.2}], 'mistakes': [MS[2]]}
QUEUE = {'ok': True, 'hidden': {'schedules': 4, 'proof': 1, 'feedback': 2},
  'schedules': [{'ref': 'p:t:tokSMALL0001', 'plan': SMALL, 'snaps': 1, 'rating': 1500, 'tier': 'Free', 'names': {}, 'recorded': []},
                {'ref': 'p:t:tokCARLA0001', 'plan': PLAN, 'first': {'wps': [{'k': 'C', 'elo': 80, 'share': 0.4}, {'k': 'M', 'elo': 150, 'share': 0.5}], 'est': {'est': 1240}}, 'first_at': '2026-11-20T10:00:00Z', 'at': '2026-12-18T10:00:00Z',
                 'snaps': 3, 'rating': 1310, 'tier': 'Free', 'names': {'chess': 'carla_c'}, 'recorded': []}],
  'proof': [{'ref': 'u:aaaaaaaa-1111-4111-8111-111111111111', 'start': 1200, 'now': 1330, 'peak': 1345, 'days': 21, 'site': 'chesscom', 'tier': 'Pro', 'proofs': [],
             'first': {'wps': [{'k': 'M', 'elo': 120, 'share': 0.5}, {'k': 'S', 'elo': 60, 'share': 0.3}], 'mistakes': [MS[0]]}, 'last': {'wps': [{'k': 'S', 'elo': 60, 'share': 0.4}]}, 'names': {}, 'recorded': []}],
  'feedback': [{'ref': 'f:7', 'result': 'I followed the training schedule for 2 weeks and gained 80 Elo.', 'problem': 'I kept hanging pieces.', 'feature': 'schedule', 'rating': 5,
                'elo': 1420, 'start': 1340, 'tier': 'Pro', 'quote_ok': True, 'trigger': 'schedule', 'names': {'dm': 'Pete'}, 'recorded': []},
               {'ref': 'f:8', 'praise': 'nice app', 'rating': 3, 'names': {}, 'recorded': []}]}
CALLS = []
STATE = {'queue': QUEUE}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc150_queue': return J(r, STATE['queue'])
        if fn == 'lc150_mark': return J(r, {'ok': True, 'formats': [args.get('p_format')] if args.get('p_on') else []})
        if fn in ('lc150_feedback_add', 'lc150_plan_put'): return J(r, {'ok': True, 'id': 3, 'saved': True})
        if fn in ('lc94_step', 'lc139_reason', 'lc148_feedback', 'lc148_sched_set', 'lc147_put'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
PV = "(document.querySelector('[data-lc150-preview]') || {}).innerText || ''"
def page(br, tag, url, pre, w=1280, h=900, studio=False, init=None):
    c = mkctx(br, w, h, True) if not studio else mkctx(br, w, h)
    if studio: c.grant_permissions(['camera', 'microphone'], origin=BASE)
    if init: c.add_init_script(init)
    pg = c.new_page(); watch(pg, 'r9115-' + tag)
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url)
    return c, pg
def click(pg, sel): pg.evaluate("document.querySelector(%s).click()" % _json.dumps(sel)); pg.wait_for_timeout(350)
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # ---------- A. the Content Studio ----------
    c, pg = page(br, 'cs', APP + '#content-studio', OWNER, 1440, 900)
    pg.wait_for_selector('[data-lc150-page]', timeout=30000); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    pg.wait_for_function("document.querySelectorAll('[data-lc150-list=schedules] .lc150-pick').length >= 2", timeout=15000)
    out('A1 Best picks [3 lists, asked the queue, the hidden note, anonymous names, no EXAMPLE on real data]', [pg.evaluate("document.querySelectorAll('[data-lc150-list]').length"), len(calls('lc150_queue')) >= 1,
        '4 more without content permission' in pg.evaluate(TXT('[data-lc150-list=schedules]')), pg.evaluate("[...document.querySelectorAll('[data-lc150-list=schedules] .lc150-pick b')].every(b => /^Student #\\d{3}$/.test(b.textContent))"),
        pg.evaluate(HAS('[data-lc150-list=schedules] .lc150-ex'))])
    out('A2 ranking [the biggest, clearest pain first; the readable feedback with a result first]', [pg.evaluate("document.querySelector('[data-lc150-list=schedules] .lc150-pick').getAttribute('data-lc150-pick')"),
        pg.evaluate("document.querySelector('[data-lc150-list=feedback] .lc150-pick').getAttribute('data-lc150-pick')")])
    click(pg, '[data-lc150-list=schedules] [data-lc150-use][data-ref="p:t:tokCARLA0001"]'); pg.wait_for_timeout(500)
    t = pg.evaluate(PV)
    out('A3 Format A overview [the Working Point, the leak, the potential gain line, +140 Elo, the estimate line]', ['See what their last move changed' in t, '≈ 230 Elo' in t, 'ESTIMATED POTENTIAL GAIN OVER 12 MONTHS WITH PRO' in t.upper(), '+140 Elo' in t, 'not a promise' in t])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-a.png')
    click(pg, '[data-lc150-gain="10"]'); click(pg, '[data-lc150-gain="10"]')
    pg.evaluate("(() => { const i = document.querySelector('[data-lc150-gainv]'); i.value = '200'; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(400)
    out('A4 fine-tune the gain [+10 twice, then typed]', ['+200 Elo' in pg.evaluate(PV), pg.evaluate("JSON.parse(localStorage.getItem('lc150-ui')).gain['p:t:tokCARLA0001']")])
    click(pg, '[data-lc150-mi="0"]'); pg.wait_for_timeout(500); t = pg.evaluate(PV)
    out('A5 a mistake on the board [board, played vs better, Alarm Signal, Active Thought, where it is fixed, 1 of 3]', [pg.evaluate("!!document.querySelector('[data-lc150-preview] .s-board svg')"), 'You played Nf6' in t and 'Better: g6' in t,
        'ALARM SIGNAL' in t.upper(), 'ACTIVE THOUGHT' in t.upper(), 'WHERE IT IS FIXED' in t.upper() and 'Pro' in t, 'Mistake 1 of 3' in t])
    click(pg, '[data-lc150-step="1"]'); pg.wait_for_timeout(300)
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    out('A6 Next (button, then the arrow key) [mistake 3, the endgame tag]', ['Mistake 3 of 3' in pg.evaluate(PV), 'Endgame' in pg.evaluate(PV)])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-mistake.png')
    pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(400)
    click(pg, '[data-lc150-wp="S"]'); pg.wait_for_timeout(300)
    out('A7 a Working Point opens its own position [S -> Ra7]', 'You played Ra7' in pg.evaluate(PV))
    click(pg, '[data-lc150-mi="0"]')
    pg.evaluate("document.querySelector('[data-lc150-preview] [data-sq=g7]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-lc150-preview] [data-sq=g6]').click()"); pg.wait_for_timeout(500)
    out('A8 play the better move on the preview [one move, g6, the board shows it]', [pg.evaluate("LC150._t.board().idx"), pg.evaluate("LC150._t.board().sans[0]")])
    pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(300)
    out('A9 back on the board (arrow up)', pg.evaluate("LC150._t.board().idx"))
    out('A10 the name [anonymous by default, the box off while Anonymize is on]', [pg.evaluate("document.querySelector('[data-lc150-preview]').innerText.indexOf('carla_c') < 0"), pg.evaluate("document.querySelector('[data-lc150-showname]').disabled")])
    pg.evaluate("(() => { const a = document.querySelector('[data-lc150-anon]'); a.checked = false; a.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(400)
    pg.evaluate("(() => { const a = document.querySelector('[data-lc150-showname]'); a.checked = true; a.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(500)
    out('A11 Anonymize off + Show the name [the allowed chess username on the stage]', 'carla_c' in pg.evaluate(PV))
    pg.keyboard.press('a'); pg.wait_for_timeout(500)
    out('A12 the A key = Anonymize on again [the name is gone]', ['carla_c' in pg.evaluate(PV), pg.evaluate("document.querySelector('[data-lc150-anon]').checked")])
    click(pg, '[data-lc150-mode=diff]'); pg.wait_for_timeout(400); t = pg.evaluate(PV)
    out('A13 Before vs now [two columns, Calculate one move deeper fixed, Specifics new, the estimate 1240 -> 1310]', ['BEFORE' in t.upper() and 'NOW' in t.upper(), pg.evaluate("[...document.querySelectorAll('[data-lc150-preview] .s-row.fixed b')].map(b => b.textContent).join('|')"),
        pg.evaluate("[...document.querySelectorAll('[data-lc150-preview] .s-row.new b')].map(b => b.textContent).join('|')"), '1240 Elo → 1310 Elo' in t and '+70 Elo' in t])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-diff.png')
    click(pg, '[data-lc150-list=proof] [data-lc150-use]'); pg.wait_for_timeout(500); t = pg.evaluate(PV)
    out('A14 Format B result [1200 -> 1330, +130 Elo, 21 days, Pro, the fixed Working Point, never "k"]', ['1200 Elo → 1330 Elo' in t, '+130 Elo' in t, 'in 21 days' in t, 'Pro' in t, 'See what their last move changed' in t, not _re.search(r'\d(\.\d)?\s?k\b', t)])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-proof.png')
    click(pg, '[data-lc150-sub=future]'); pg.wait_for_timeout(400); t = pg.evaluate(PV)
    out('A15 Result + what comes next [already, still costs, what fixes it in Pro, the expectation, the estimate line]', ['ALREADY REACHED' in t.upper(), 'Keep every piece defended' in t, 'WHAT FIXES IT IN PRO' in t.upper(), 'MY EXPECTATION OVER 12 MONTHS WITH PRO' in t.upper(), 'not a promise' in t])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-future.png')
    click(pg, '[data-lc150-then]'); pg.wait_for_timeout(500)
    out('A16 "then" on the board [the Board tab, their old move]', [pg.evaluate("JSON.parse(localStorage.getItem('lc150-ui')).mode"), 'Then: Nf6' in pg.evaluate(PV)])
    click(pg, '[data-lc150-list=feedback] [data-lc150-use][data-ref="f:7"]'); pg.wait_for_timeout(500); t = pg.evaluate(PV)
    out('A17 Format C [the quote, the tags, anonymous, their problem]', ['gained 80 Elo' in t, '1420 Elo' in t and '+80 Elo' in t and 'Training schedule' in t, 'Pete' not in t, 'I kept hanging pieces' in t])
    pg.locator('[data-lc150-preview]').screenshot(path=SHOTS + '/r9115-scene-feedback.png')
    click(pg, '[data-lc150-field=problem]'); pg.wait_for_timeout(300)
    out('A18 another field as the quote', pg.evaluate("(document.querySelector('[data-lc150-preview] .s-quote') || {}).textContent"))
    click(pg, '[data-lc150-list=schedules] [data-lc150-mark][data-ref="p:t:tokCARLA0001"]'); pg.wait_for_timeout(700)
    a = last('lc150_mark') or {}
    out('A19 Mark as recorded [sent, the pick leaves the top list]', [a.get('p_ref'), a.get('p_format'), a.get('p_on'), pg.evaluate(HAS('[data-lc150-list=schedules] [data-lc150-pick="p:t:tokCARLA0001"]'))])
    pg.evaluate("(() => { const a = document.querySelector('[data-lc150-recorded]'); a.checked = true; a.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(400)
    out('A20 Show recorded [back, marked Recorded]', pg.evaluate("(document.querySelector('[data-lc150-pick=\"p:t:tokCARLA0001\"] [data-lc150-mark]') || {}).textContent || ''").strip())
    pg.screenshot(path=SHOTS + '/r9115-content-studio.png')
    # ---------- B. the Stage ----------
    click(pg, '[data-lc150-mode=schedule]'); click(pg, '[data-lc150-list=schedules] [data-lc150-use][data-ref="p:t:tokCARLA0001"]'); click(pg, '[data-lc150-mi="0"]')
    with pg.expect_popup() as pop: pg.evaluate("document.querySelector('[data-lc150-pop]').click()")
    sg = pop.value; watch(sg, 'r9115-stage'); sg.wait_for_load_state(); sg.wait_for_selector('#scene .lc150-scene', timeout=15000); sg.wait_for_timeout(800)
    out('B1 the Stage [scene drawn, the same scene as the preview, the style arrived, connected both ways]', [sg.evaluate("!!document.querySelector('#scene .lc150-scene .s-board svg')"), 'You played Nf6' in sg.evaluate("document.getElementById('scene').innerText"),
        sg.evaluate("document.getElementById('lc150-css').textContent.length > 1000"), sg.evaluate("document.getElementById('dot').textContent"), pg.evaluate(TXT('[data-lc150-status]'))])
    out('B2 fits the window [scaled, nothing outside]', sg.evaluate("(() => { const r = document.querySelector('#scene').getBoundingClientRect(); return r.width <= innerWidth + 1 && r.height <= innerHeight + 1 && r.width > 100; })()"))
    sg.evaluate("document.querySelector('#scene [data-sq=g7]').click()"); sg.wait_for_timeout(300); sg.evaluate("document.querySelector('#scene [data-sq=g6]').click()"); pg.wait_for_timeout(700)
    out('B3 a tap on the Stage board plays the move in the Studio [move 1 = g6, the Stage redrawn]', [pg.evaluate("LC150._t.board().sans.join(' ')"), sg.evaluate("!!document.querySelector('#scene .s-moves')")])
    pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(300)
    sg.keyboard.press('ArrowRight'); pg.wait_for_timeout(700)
    out('B4 the arrow key on the Stage -> next mistake in the Studio and on the Stage', ['Mistake 2 of 3' in pg.evaluate(PV), 'Mistake 2 of 3' in sg.evaluate("document.getElementById('scene').innerText")])
    pg.evaluate("(() => { const s = document.querySelector('[data-lc150-aspect]'); s.value = '169'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(700)
    out('B5 16:9 on the Stage [the scene class, still inside the window]', [sg.evaluate("document.querySelector('#scene .lc150-scene').className"), sg.evaluate("(() => { const r = document.querySelector('#scene').getBoundingClientRect(); return r.width <= innerWidth + 1 && r.height <= innerHeight + 1; })()")])
    sg.screenshot(path=SHOTS + '/r9115-stage.png'); sg.close(); pg.wait_for_timeout(300)
    pg.evaluate("window.open = () => null; document.querySelector('[data-lc150-pop]').click()"); pg.wait_for_timeout(300)
    out('B6 a blocked pop-up [the message with the link]', [pg.evaluate("!document.querySelector('[data-lc150-popnote]').hidden"), pg.evaluate("(document.querySelector('[data-lc150-stagelink]') || {}).getAttribute && document.querySelector('[data-lc150-stagelink]').getAttribute('href')")])
    s2 = c.new_page(); s2.goto(BASE + '/stage.html?obs=1'); s2.wait_for_selector('#scene .lc150-scene', timeout=15000)
    out('B7 opened by hand with ?obs=1 [the scene arrives, no buttons]', [s2.evaluate("!!document.querySelector('#scene .lc150-scene')"), s2.evaluate("getComputedStyle(document.getElementById('bar')).display")])
    s2.close(); c.close()
    # the fallback: no BroadcastChannel at all
    c, pg = page(br, 'nobc', APP + '#content-studio', OWNER, 1280, 900, init="delete window.BroadcastChannel")
    pg.wait_for_selector('[data-lc150-page]', timeout=30000); pg.wait_for_timeout(2000); pg.evaluate(CLOSE)
    s3 = c.new_page(); s3.goto(BASE + '/stage.html'); s3.wait_for_timeout(300)
    try: s3.wait_for_selector('#scene .lc150-scene', timeout=15000)
    except Exception: pass
    out('B8 without BroadcastChannel [the localStorage fallback carries the scene]', [s3.evaluate("typeof BroadcastChannel"), s3.evaluate("!!document.querySelector('#scene .lc150-scene')")])
    s3.close(); c.close()
    # ---------- C. the Creator Studio menu ----------
    c, pg = page(br, 'studio', APP + '#studio', OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))", 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    pg.evaluate("(async () => { const R = " + _SR + "; const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); })()"); pg.wait_for_timeout(800)
    out('C1 the Studio menu [🎬 Content]', pg.evaluate("(() => { const R = " + _SR + "; const b = R && R.querySelector('[data-lc150-open]'); return b ? b.textContent : ''; })()"))
    pg.evaluate("(() => { const R = " + _SR + "; R.querySelector('[data-lc150-open]').click(); })()"); pg.wait_for_timeout(1500)
    out('C2 in the Studio it opens the content picker (9.116.0)', [pg.evaluate("location.hash"), pg.evaluate(HAS('#lc150-pick'))])
    c.close()
    # ---------- D. the feedback question ----------
    CALLS.clear()
    c, pg = page(br, 'ask', APP + '#home', MEMBER + "; localStorage.setItem('lc150', JSON.stringify({ first: Date.now() - 5 * 864e5 }))", 390, 844)
    pg.wait_for_timeout(4500); pg.evaluate(CLOSE)
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc119-game', { detail: { x: { ana: { bl: 0, mi: 1, acc: 86 } } } }))"); pg.wait_for_timeout(3500)
    out('D1 a clean game -> one short question [the card, two questions, the read-out box UNticked]', [pg.evaluate(HAS('#lc150-ask')), pg.evaluate("document.querySelectorAll('#lc150-ask input[type=text]').length"), pg.evaluate("document.querySelector('#lc150-ask [data-lc150-q]').checked")])
    out('D2 phone [overflow, the card inside the screen]', [pg.evaluate(OVER), pg.evaluate("(() => { const r = document.getElementById('lc150-ask').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()")])
    pg.screenshot(path=SHOTS + '/r9115-ask.png')
    pg.fill('[data-lc150-a1]', 'I kept hanging pieces'); pg.fill('[data-lc150-a2]', 'Fewer blunders, +40 Elo'); pg.check('[data-lc150-q]')
    pg.evaluate("document.querySelector('[data-lc150-send]').click()"); pg.wait_for_timeout(1200)
    a = last('lc150_feedback_add') or {}
    out('D3 sent [problem, result, trigger, read-out yes, the card gone]', [(a.get('p') or {}).get('problem'), (a.get('p') or {}).get('result'), (a.get('p') or {}).get('trigger'), (a.get('p') or {}).get('quote_ok'), pg.evaluate(HAS('#lc150-ask'))])
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc119-game', { detail: { x: { ana: { bl: 0, mi: 0, acc: 91 } } } }))"); pg.wait_for_timeout(3500)
    out('D4 never twice [no second card]', pg.evaluate(HAS('#lc150-ask')))
    out('D5 the rules [first day no, a week apart, once per moment]', pg.evaluate("[LC209._t.askDue({ first: Date.now() - 1e3 }, 'record'), LC209._t.askDue({ first: 1, last: Date.now() - 2 * 864e5 }, 'record'), LC209._t.askDue({ first: 1, asked: { record: 1 } }, 'record'), LC209._t.askDue({ first: 1 }, 'record')]"))
    # ---------- E. a member's schedule into the history ----------
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc138-built', { detail: { est: { est: 1300 }, analysed: 20, wps: [{ k: 'M', elo: 60, share: .4 }], mistakes: [], phases: [] } }))"); pg.wait_for_timeout(1500)
    a = last('lc150_plan_put') or {}
    out('E1 a signed-in member\'s schedule [stored, the snapshot only]', [bool(a.get('p_device')), (a.get('p_plan') or {}).get('analysed'), 'pgn' in _json.dumps(a)])
    c.close()
    # ---------- D6: never for the owner ----------
    CALLS.clear()
    c, pg = page(br, 'askown', APP + '#home', OWNER + "; localStorage.setItem('lc150', JSON.stringify({ first: Date.now() - 5 * 864e5 }))", 1280, 900)
    pg.wait_for_timeout(4000); pg.evaluate(CLOSE)
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc119-game', { detail: { x: { ana: { bl: 0, mi: 0, acc: 95 } } } }))"); pg.wait_for_timeout(3500)
    out('D6 never for the owner', pg.evaluate(HAS('#lc150-ask')))
    # ---------- F. phone ----------
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.goto(APP + '#content-studio'); pg.wait_for_selector('[data-lc150-page]', timeout=30000); pg.wait_for_timeout(2500); pg.evaluate(CLOSE)
    out('F1 phone [overflow, the preview on screen and scaled, the top 3 lists]', [pg.evaluate(OVER), pg.evaluate("(() => { const b = document.querySelector('[data-lc150-preview]'); return b && b.getBoundingClientRect().width > 200 && b.getBoundingClientRect().height > 300; })()"), pg.evaluate("document.querySelectorAll('[data-lc150-list]').length")])
    pg.screenshot(path=SHOTS + '/r9115-phone.png', full_page=True)
    # examples
    STATE['queue'] = {'ok': True, 'schedules': [], 'proof': [], 'feedback': [], 'hidden': {}}
    pg.evaluate("LC150._t.setData({ schedules: [], proof: [], feedback: [], hidden: {} }); location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#content-studio'"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-lc150-list=schedules] [data-lc150-use]').click()"); pg.wait_for_timeout(500)
    out('F2 no data yet [EXAMPLE picks, the ribbon on the scene, no Mark button on examples]', [pg.evaluate(HAS('[data-lc150-list=schedules] .lc150-ex')), 'EXAMPLE · not a real student' in pg.evaluate(PV), pg.evaluate(HAS('[data-lc150-list=schedules] [data-lc150-mark]'))])
    c.close()
    # ---------- G. not the owner ----------
    CALLS.clear()
    c, pg = page(br, 'member', APP + '#content-studio', MEMBER, 1280, 900)
    pg.wait_for_timeout(4000); pg.evaluate(CLOSE)
    out('G1 a member [the lock line, no queue asked]', [('Kyenzo' in pg.evaluate(TXT('.lc150-page'))), len(calls('lc150_queue'))])
    out('H1 build [lc150 inline equal, init + afterRender wired, lc79 / lc123 equal, stage.html, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      const st = await (await fetch('/stage.html')).text();
      return [await one('lc150'), html.indexOf('LC150.init()') > 0 && html.indexOf('LC150.afterRender(route)') > 0, (await one('lc79')) && (await one('lc123')), st.indexOf('lc150-stage') > 0 && st.indexOf('requestFullscreen') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
