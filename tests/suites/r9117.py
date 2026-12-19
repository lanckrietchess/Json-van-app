# r9117 (9.117.0): real Chromium, Supabase stubbed.
#  A. Drawing in the Creator Studio: the strip is there without content too; a right-drag on the frame draws a free arrow that is in the
#     RECORDING frame (over everything); a click with ✏️ Draw makes a ring; on the content board an arrow / ring snaps to squares and
#     is in the board picture; undo / clear; a tap on the content board through the Studio's board layer (what a real mouse hits in
#     Classic) plays the move; Screen 2 sees the drawings and can draw on its board too.
#  B. Where they lose and How I help, in the frame and on Screen 2.
#  C. The app: 🎥 Film the app puts a shared window where the board is; 📱 App on Screen 2 opens a phone-sized window that shows the app
#     as a Free player without the owner buttons; "Go to in the app…" navigates it; back to the content.
#  D. The reel goes to the person: the send step after a take, upload, lc152_reel_send with the person's ref, Mark as recorded,
#     "reel sent" in the picker.
import json as _json, re as _re, os as _os, base64 as _b64
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9116.py')).read().split('\nwith sync_playwright() as p:')[0].split('import json as _json, re as _re, os as _os, base64 as _b64')[1])
def sb3(r):
    u = r.request.url
    if '/storage/v1/object/lc147-videos/' in u:
        CALLS.append(['upload', {'path': u.split('/lc147-videos/')[1]}]); return J(r, {'Key': 'lc147-videos/x'})
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        try: args = _json.loads(r.request.post_data or '{}')
        except Exception: args = {}
        if fn == 'lc152_reel_send': CALLS.append([fn, args]); return J(r, {'ok': True, 'to': 'dm'})
        if fn == 'lc152_reel_list': CALLS.append([fn, args]); return J(r, {'ok': True, 'sent': {}})
        if fn == 'lc150_mark': CALLS.append([fn, args]); return J(r, {'ok': True, 'formats': ['schedule']})
    return sb2(r)
# a schedule snapshot of 9.117.0: where the games were lost and the split over the MSPC steps
_CI = [i for i, x in enumerate(QUEUE['schedules']) if x['ref'] == 'p:t:tokCARLA0001'][0]
QUEUE['schedules'][_CI]['plan'] = dict(QUEUE['schedules'][_CI]['plan'], phases=[{'k': 'opening', 'label': 'Opening', 'verdict': 'Okay', 'perGame': 0.7}, {'k': 'middlegame', 'label': 'Middlegame', 'verdict': 'Leak', 'perGame': 2.1, 'worst': True}, {'k': 'endgame', 'label': 'Endgame', 'verdict': 'Strong', 'perGame': 0.4}],
    lost={'games': 40, 'lost': 17, 'won': 20, 'drawn': 3, 'by': {'opening': 3, 'middlegame': 11, 'endgame': 3}, 'most': 'middlegame'}, letters={'M': 0.18, 'S': 0.22, 'P': 0.08, 'C': 0.48, 'T': 0.04})
GDM = """navigator.mediaDevices && (navigator.mediaDevices.getDisplayMedia = async () => { const c = document.createElement('canvas'); c.width = 430; c.height = 932; const g = c.getContext('2d');
  const paint = () => { g.fillStyle = '#d01c1c'; g.fillRect(0, 0, 430, 932); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('APP ' + (Date.now() % 1000), 20, 100); }; paint(); setInterval(paint, 100);
  document.body.appendChild(c); c.style.cssText = 'position:fixed;left:-2000px;top:0'; return c.captureStream(15); });"""
def page3(br, tag, url, pre, w=1280, h=900, studio=False, init=None):
    c = mkctx(br, w, h) if studio else mkctx(br, w, h, True)
    if studio: c.grant_permissions(['camera', 'microphone'], origin=BASE)
    if init: c.add_init_script(init)
    c.route(SB + '/**', sb3)
    pg = c.new_page(); watch(pg, 'r9117-' + tag)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url)
    return c, pg
# a pointer stroke on the stage at frame fractions, on whatever element a real mouse would hit there (the board layer in Classic)
STROKE = """(a) => { const R = %s; const cv = R.getElementById('stage-cv'); const r = cv.getBoundingClientRect();
  const pts = a.pts.map(p => [r.left + p[0] * r.width, r.top + p[1] * r.height]); const el = R.elementFromPoint(pts[0][0], pts[0][1]) || cv;
  const ev = (t, p) => el.dispatchEvent(new PointerEvent(t, { clientX: p[0], clientY: p[1], button: t === 'pointermove' ? -1 : a.btn, buttons: t === 'pointerup' ? 0 : (a.btn === 2 ? 2 : 1), bubbles: true, composed: true, cancelable: true, pointerId: 7, shiftKey: !!a.shift }));
  ev('pointerdown', pts[0]); for (let i = 1; i < pts.length; i++) ev('pointermove', pts[i]); ev('pointerup', pts[pts.length - 1]);
  if (a.btn === 0) el.dispatchEvent(new MouseEvent('click', { clientX: pts[pts.length - 1][0], clientY: pts[pts.length - 1][1], bubbles: true, composed: true, cancelable: true }));
  return (el.className && el.className.baseVal === undefined ? String(el.className) : '') || el.id || el.tagName; }""" % _SR
SQ = "(sq) => { const B = LC150._t.boardRect(); const f = 'abcdefgh'.indexOf(sq[0]), rk = +sq[1]; const col = B.flip ? 7 - f : f, row = B.flip ? rk - 1 : 8 - rk; return [B.x + (col + .5) / 8 * B.w, B.y + (row + .5) / 8 * B.h]; }"
PIX = "(a) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d', { alpha: false }); LanckrietStudio._t.drawScene(g, 1080, 1920); const d = g.getImageData(Math.round(a[0] * 1080), Math.round(a[1] * 1920), 1, 1).data; return [d[0], d[1], d[2]]; }"
RED = "(a) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d', { alpha: false }); LanckrietStudio._t.drawScene(g, 1080, 1920); const x = Math.round(a[0] * 1080), y = Math.round(a[1] * 1920), w = Math.round(a[2] * 1080), h = Math.round(a[3] * 1920); const d = g.getImageData(x, y, w, h).data; let n = 0, red = 0; for (let i = 0; i < d.length; i += 64) { n++; if (d[i] > 150 && d[i + 1] < 80 && d[i + 2] < 80) red++; } return Math.round(red / n * 100); }"
CNT = "LC150._t.ann().f.length + Object.keys(LC150._t.ann().b).reduce((n, k) => n + LC150._t.ann().b[k].length, 0)"
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # ================= A. drawing =================
    c, pg = page3(br, 'studio', APP + '#studio', STUDIO_PRE, 1440, 900, True, GDM)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    sr(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click();"); pg.wait_for_timeout(800)
    sr(pg, "const t = R.querySelector('[data-mb-tab=shoot]'); if (t) t.click();"); pg.wait_for_timeout(1500)
    t = pg.evaluate(TXT('#lc150-strip'))
    out('A1 the strip without content [idle, Content, Draw, App on Screen 2, Film the app]', [pg.evaluate("document.getElementById('lc150-strip').classList.contains('idle')"), '🎬 Content' in t, '✏️ Draw' in t, 'App on Screen 2' in t, 'Film the app' in t])
    pg.evaluate(STROKE, {'pts': [[.12, .08], [.2, .08], [.3, .08], [.38, .08]], 'btn': 2})
    pg.wait_for_timeout(300)
    px = pg.evaluate(PIX, [.25, .08])
    out('A2 a right-drag draws a free arrow, in the recording frame (green over everything)', [pg.evaluate("LC150._t.ann().f.length"), px[1] > 150 and px[0] < 120])
    sclick(pg, '#lc150-strip [data-lc150-draw]')
    pg.evaluate(STROKE, {'pts': [[.7, .08]], 'btn': 0})
    pg.wait_for_timeout(300)
    out('A3 ✏️ Draw + a click = a ring [rings, draw mode]', [pg.evaluate("LC150._t.ann().f.filter(a => a.p).length"), pg.evaluate("LC150._t.ui().draw")])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    out('A4 Escape leaves draw mode', pg.evaluate("LC150._t.ui().draw"))
    sclick(pg, '#lc150-strip [data-lc150-undo]')
    out('A5 undo takes the last drawing back [free items]', pg.evaluate("LC150._t.ann().f.length"))
    # content on air, a mistake on the board
    sr(pg, "R.querySelector('[data-lc150-open]').click();"); pg.wait_for_timeout(1500)
    sclick(pg, '#lc150-pick [data-lc150-air=schedules][data-ref="p:t:tokCARLA0001"]'); pg.wait_for_timeout(800)
    out('A6 a new person on the board starts with a clean frame [free drawings]', pg.evaluate("LC150._t.ann().f.length"))
    sclick(pg, '#lc150-strip [data-lc150-skey=ArrowRight]'); pg.evaluate(FRAME, [1080, 1920]); pg.wait_for_timeout(900); pg.evaluate(FRAME, [1080, 1920])
    a, b = pg.evaluate(SQ, 'e7'), pg.evaluate(SQ, 'e5')
    hit = pg.evaluate(STROKE, {'pts': [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], 'btn': 2})
    ann = pg.evaluate("LC150._t.annOf(LC150._t.board())")
    out('A7 a right-drag on the content board snaps to squares [what the mouse hit, the arrow]', ['board-hit' in hit, [[x.get('f'), x.get('t')] for x in ann]])
    pg.evaluate(STROKE, {'pts': [pg.evaluate(SQ, 'd4')], 'btn': 2})
    out('A8 a right-click on a square = a ring on that square', [x.get('s') for x in pg.evaluate("LC150._t.annOf(LC150._t.board())") if x.get('s')])
    pg.evaluate(FRAME, [1080, 1920]); pg.wait_for_timeout(900)
    frame(pg, 'r9117-board-arrows') if False else None
    d = pg.evaluate(FRAME, [1080, 1920]); open(SHOTS + '/r9117-frame-board-arrows.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
    fen0 = pg.evaluate("LanckrietStudio.board.fen")
    pg.evaluate(STROKE, {'pts': [pg.evaluate(SQ, 'g7')], 'btn': 0}); pg.wait_for_timeout(150)
    pg.evaluate(STROKE, {'pts': [pg.evaluate(SQ, 'g6')], 'btn': 0}); pg.wait_for_timeout(300)
    out('A9 a tap through the Studio’s board layer plays on the content board (the fix) [moves, Studio board unchanged]', [pg.evaluate("(LC150._t.board() || {}).sans"), pg.evaluate("LanckrietStudio.board.fen") == fen0])
    out('A10 the drawings stay with their position [none on the new one]', pg.evaluate("LC150._t.annOf(LC150._t.board()).length"))
    pg.evaluate(STROKE, {'pts': [pg.evaluate(SQ, 'e8')], 'btn': 2})
    # Screen 2
    c2 = c.new_page(); watch(c2, 'r9117-ctl'); c2.goto(APP + '#content-studio'); c2.wait_for_selector('[data-lc150-page]', timeout=30000); c2.wait_for_timeout(3500); c2.evaluate(CLOSE)
    out('A11 Screen 2 has the drawings and draws the ring in its board [count, a circle in the preview, the tools]', [c2.evaluate(CNT) >= 3, '<circle' in c2.evaluate("document.querySelector('[data-lc150-preview]').innerHTML"), c2.evaluate(HAS('[data-lc150-tools] [data-lc150-draw]'))])
    n0 = pg.evaluate(CNT)
    c2.evaluate("""(() => { const g = document.querySelector('[data-lc150-preview] .s-grid'); const a = g.querySelector('i[data-sq=a7]'), b = g.querySelector('i[data-sq=a5]'); const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      a.dispatchEvent(new PointerEvent('pointerdown', { clientX: ra.left + ra.width / 2, clientY: ra.top + ra.height / 2, button: 2, buttons: 2, bubbles: true, cancelable: true, pointerId: 3 }));
      b.dispatchEvent(new PointerEvent('pointerup', { clientX: rb.left + rb.width / 2, clientY: rb.top + rb.height / 2, button: 2, buttons: 0, bubbles: true, cancelable: true, pointerId: 3 })); })()""")
    pg.wait_for_timeout(1500)
    out('A12 a right-drag on Screen 2’s board draws in the recording too [+1 in the Studio, a7-a5]', [pg.evaluate(CNT) - n0, any(x.get('f') == 'a7' and x.get('t') == 'a5' for x in pg.evaluate("LC150._t.annOf(LC150._t.board())"))])
    sclick(pg, '#lc150-strip [data-lc150-clear]'); pg.wait_for_timeout(1200)
    out('A13 clear [Studio, Screen 2]', [pg.evaluate(CNT), c2.evaluate(CNT)])
    # ================= B. where they lose / how I help =================
    sclick(pg, '#lc150-strip [data-lc150-smode=where]'); d = pg.evaluate(FRAME, [1080, 1920]); open(SHOTS + '/r9117-frame-where.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
    out('B1 Where they lose [mode, the line, Screen 2 follows]', [pg.evaluate("LC150._t.model().mode"), pg.evaluate("LC150._t.whereOf(LC150._t.model().plan).line"), (c2.wait_for_timeout(1200) or c2.evaluate("LC150._t.model().mode"))])
    t2 = c2.evaluate(TXT('[data-lc150-preview]')).lower()
    out('B2 Screen 2 shows it [phase bars, MSPC steps, the trainer]', ['lost games by phase' in t2, 'mspc step' in t2, 'in the app' in t2])
    sclick(pg, '#lc150-strip [data-lc150-smode=help]'); d = pg.evaluate(FRAME, [1080, 1920]); open(SHOTS + '/r9117-frame-help.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
    h = pg.evaluate("LC150._t.helpOf(LC150._t.model())")
    out('B3 How I help [free list, Pro list, a target with the estimate line]', [len(h['free']), len(h['pro']) >= 2, h['target'] >= h['est'] > 0, 'not a promise' in c2.evaluate(TXT('[data-lc150-preview]')) if c2.wait_for_timeout(1200) is None else ''])
    # ================= C. the app =================
    sclick(pg, '#lc150-strip [data-lc150-appfilm]'); pg.wait_for_timeout(1500)
    br_ = pg.evaluate("(() => { const b = LanckrietStudio.layout().layers.board; return [b.x + b.w * .2, b.y + b.h * .2, b.w * .6, b.h * .3]; })()")
    out('C1 🎥 Film the app: the shared window is where the board is [on, the label, red in the frame]', [pg.evaluate("LC150.appOn()"), 'THE APP' in pg.evaluate(TXT('#lc150-strip')), pg.evaluate(RED, br_) > 40])
    d = pg.evaluate(FRAME, [1080, 1920]); open(SHOTS + '/r9117-frame-app.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
    with c.expect_page() as pi:
        sclick(pg, '#lc150-strip [data-lc150-appopen]')
    app = pi.value; watch(app, 'r9117-app'); app.wait_for_load_state(); app.wait_for_timeout(6000)
    out('C2 📱 App on Screen 2 [the film address, the film look, owner buttons hidden]', ['film=free' in app.url and app.url.endswith('#system'), app.evaluate("document.documentElement.classList.contains('lc150-film')"),
        app.evaluate("(() => { const f = document.getElementById('lc49-float'); return !f || getComputedStyle(f).display === 'none'; })()")])
    out('C3 it shows the app as a Free player [admin, viewing as]', app.evaluate("[!!(Admin.real && Admin.real()), Admin.viewingAs()]"))
    pg.evaluate("(() => { const s = document.querySelector('#lc150-strip [data-lc150-nav]'); s.value = 'think'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1500)
    out('C4 “Go to in the app…” moves the app window [hash]', app.evaluate("location.hash"))
    c2.evaluate("(() => { const s = document.querySelector('[data-lc150-tools] [data-lc150-nav]'); s.value = 'eg-lab'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1500)
    out('C5 Screen 2 moves it too [hash]', app.evaluate("location.hash"))
    sclick(pg, '#lc150-strip [data-lc150-appview]'); pg.wait_for_timeout(500)
    out('C6 ↩ Show the content [app off, the content back in the frame]', [pg.evaluate("LC150.appOn()"), pg.evaluate("LC150.onAir()"), pg.evaluate(RED, br_) < 10])
    # ================= D. the reel =================
    sclick(pg, '#lc150-strip [data-lc150-smode=schedule]'); pg.wait_for_timeout(300)
    out('D1 the take hook is in place and knows who was on the board', [pg.evaluate("!!LC79.afterTake.__lc150"), pg.evaluate("(LC150._t.lastAir() || {}).ref")])
    pg.evaluate("LC150._t.reelPanel({ blob: new Blob([new Uint8Array(4096)], { type: 'video/webm' }), name: 'Take 7' }, LC150._t.lastAir())"); pg.wait_for_timeout(800)
    t = pg.evaluate(TXT('[data-lc150-reel]'))
    out('D2 the send step [the person, the note with the name question, Mark as recorded ticked]', [pg.evaluate("document.querySelector('.sheet-wrap h2, .sheet-wrap .sheet-title') ? document.querySelector('.sheet-wrap h2, .sheet-wrap .sheet-title').textContent : ''").startswith('Send this reel to'),
        'Use my chess username' in pg.evaluate("document.querySelector('[data-lc150-rnote]').value"), pg.evaluate("document.querySelector('[data-lc150-rmark]').checked")])
    sclick(pg, '[data-lc150-rgo]'); pg.wait_for_timeout(1500)
    a = last('lc152_reel_send') or {}
    out('D3 sent [uploaded to the reviews folder, the person’s ref, our address, marked, the message]', [bool(last('upload')), a.get('p_ref'), '/storage/v1/object/public/lc147-videos/reviews/' in (a.get('p_url') or ''), (last('lc150_mark') or {}).get('p_ref'), pg.evaluate(TXT('[data-lc150-rmsg]'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"); pg.wait_for_timeout(300)
    pg.evaluate("LC150._t.ui().recorded = true"); sclick(pg, '#lc150-strip [data-lc150-pickopen]'); pg.wait_for_timeout(1500)
    out('D4 the picker shows who got a reel', '✓ reel sent' in pg.evaluate(TXT('#lc150-pick')))
    pg.evaluate("document.querySelector('[data-lc150-pclose]').click()")
    pg.evaluate("LC150._t.reelPanel({ blob: new Blob([1]), name: 'Take 8' }, { kind: 'schedules', ref: 'x:sched', at: Date.now() })"); pg.wait_for_timeout(700)
    out('D5 the example is never sent', 'EXAMPLE' in pg.evaluate("document.querySelector('.sheet-wrap') ? document.querySelector('.sheet-wrap').innerText : ''"))
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())")
    out('D6 phone [the strip fits]', (pg.set_viewport_size({'width': 390, 'height': 844}) or pg.wait_for_timeout(800) or pg.evaluate("(() => { const s = document.getElementById('lc150-strip'); return s ? s.getBoundingClientRect().right <= 391 : false; })()")))
    pg.screenshot(path=SHOTS + '/r9117-studio-phone.png')
    out('E1 build [lc150 / lc126 / lc138 / lc147 / lc148 inline equal, the frame hook, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [(await one('lc150')) && (await one('lc126')) && (await one('lc138')) && (await one('lc147')) && (await one('lc148')), html.indexOf('LC150.drawOver(ctx,W,H)') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
