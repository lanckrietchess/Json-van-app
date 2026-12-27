# r9141 (9.136.0, asked by Kyenzo on 27 Dec 2026): film a browser in the Creator Studio, the student moments that never came, and the black preview.
#  A. LC202: the menu button and its card; a filmed browser (tests/fixtures/fake_tab.js stands in for the tab with his live game): the board is found and cut out, the Studio
#     goes to the big stage, the camera beside it; drag, a corner, a side, cut out a piece, the pen, Full, 9:16, the camera off; the ready layout comes back.
#  B. A take: picture, camera and the sound of the browser (880 Hz) are in the file, the scene log says "web"; the board stays while he moves it; the format is locked.
#  C. The browser window closes: the last picture stays; Stop: back to the chessboard. A device that cannot share its screen says so.
#  D. The preview is drawn again when the Studio is opened a second time (it stayed black for good).
#  E. A student moment while the app analyses games in the background: it is found, and it is never put away because the engine was busy or failed.
import json, base64, subprocess, tempfile, os as _o
exec(open(TESTS + '/suites/studio104.py', encoding='utf-8').read().split('with sync_playwright() as p:')[0])
FAKE = open(FIX + '/fake_tab.js', encoding='utf-8').read()
BOX = lambda pg, k: st(pg, "const b = R.querySelector('#lc202-ui [data-k=%s]'); return b && !b.hidden ? (r => [r.left, r.top, r.width, r.height])(b.getBoundingClientRect()) : null" % k)
STG = lambda pg: st(pg, "return (r => [r.left, r.top, r.width, r.height])(R.getElementById('stage-cv').getBoundingClientRect())")
TAP = lambda pg, k, v='': st(pg, "const b = [...R.querySelectorAll('#lc202-bar [data-w=%s]')].find(b => !'%s' || b.dataset.v === '%s'); if (!b) return 'no %s'; b.click(); return 1" % (k, v, v, k))
S = lambda pg: pg.evaluate("JSON.parse(JSON.stringify(LC202._t.st()))")
PIX = lambda pg, x, y: st(pg, "const cv = R.getElementById('stage-cv'), g = cv.getContext('2d'), d = g.getImageData(Math.round(cv.width * %f), Math.round(cv.height * %f), 1, 1).data; return [d[0], d[1], d[2]]" % (x, y))
_mk = mkctx
def mkctx(*a, **k):   # a small, short take: the picture, the camera and the encoder all run on the processor here
    c = _mk(*a, **k); c.add_init_script("try { localStorage.setItem('lcs2-cfg', JSON.stringify({ res: '720p', fps: 30, countdown: 0 })); } catch (e) {}"); return c
def pull(pg, a, b):
    pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move(*b, steps=6); pg.mouse.up(); pg.wait_for_timeout(350)
def close(a, b, e=6): return abs(a - b) <= e
GREEN = lambda c: abs(c[0] - 115) < 40 and abs(c[1] - 149) < 40 and abs(c[2] - 82) < 40; LIGHT = lambda c: min(c) > 190
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    c, pg = boot(br, 1440, 900, 'web'); pg.evaluate(FAKE); st(pg, "const b = [...R.querySelectorAll('.seg [data-a]')].find(b => b.dataset.a === '16:9'); if (b) b.click(); return 1"); pg.wait_for_timeout(900)
    # ---------- A ----------
    st(pg, "R.querySelector('[data-mb=web]').click(); return 1"); pg.wait_for_timeout(400)
    out('A1 the card [Chess.com, Lichess, another address, pick what to film]', st(pg, "const e = R.getElementById('lc202-card'); return [...e.querySelectorAll('[data-c=site]')].map(b => b.textContent).concat([!!e.querySelector('input[name=u]'), !!e.querySelector('[data-c=film]')])"))
    st(pg, "R.querySelector('#lc202-card [data-c=film]').click(); return 1"); pg.wait_for_function("LC202.live() && LC202._t.st().mode === 'names'", timeout=20000); pg.wait_for_timeout(2500)
    cr = S(pg)['crop']; T0 = {'l': 120 / 1440, 'r': 1 - 760 / 1440, 't': (90 - 80 * .86) / 820, 'b': (90 - 80 * .86) / 820}
    out('A2 filming [asked for the sound too, the scene, the board with its clocks cut out to 3 pixels, the big stage, the camera on]', [pg.evaluate("!!__asked.audio"), pg.evaluate("LC79.scene().scene"), all(abs(cr[k] - T0[k]) < .0045 for k in 'lrtb'), pg.evaluate("LC79.focusOn()"), pg.evaluate("LanckrietStudio._t.Cam.active")])
    b, s, k = BOX(pg, 'web'), STG(pg), BOX(pg, 'cam'); pg.screenshot(path=SHOTS + '/r9141-browser.png')
    out('A3 beside each other, inside the video, the tools in one row', [b[0] >= s[0] and b[1] >= s[1] and b[1] + b[3] <= s[1] + s[3] + 1, b[0] + b[2] <= k[0] + 1, k[0] + k[2] <= s[0] + s[2] + 1, st(pg, "return R.getElementById('lc202-bar').offsetHeight < 60"), s[2] * s[3] > 450000])
    at = lambda f, r: [(b[0] - s[0] + b[2] * (f + .12) / 8) / s[2], (b[1] - s[1] + b[3] * ((r + .12) / 8 * (640 / (640 + 2 * 68.8)) + 68.8 / (640 + 2 * 68.8))) / s[3]]
    out('A4 his board is in the picture [a8 light, b8 green, a1 green, h1 light]', [LIGHT(PIX(pg, *at(0, 0))), GREEN(PIX(pg, *at(1, 0))), GREEN(PIX(pg, *at(0, 7))), LIGHT(PIX(pg, *at(7, 7)))])
    pull(pg, (b[0] + b[2] / 2, b[1] + b[3] / 2), (b[0] + b[2] / 2 + 70, b[1] + b[3] / 2 + 34)); m = BOX(pg, 'web')
    pull(pg, (m[0] + 200, m[1] + 200), (m[0] + 200, m[1] + 166)); m2 = BOX(pg, 'web')
    out('A5 drag: it moves, same width', [close(m[0] - b[0], 70), close(m2[2], b[2], 2), close(m2[1], b[1], 3)])
    pull(pg, (m2[0] + m2[2] - 4, m2[1] + m2[3] - 4), (m2[0] + m2[2] - 84, m2[1] + m2[3] - 100)); r = BOX(pg, 'web')
    out('A6 a corner: smaller, the other corner stays, the page keeps its proportions', [r[2] < m2[2] - 60, close(r[0], m2[0], 2) and close(r[1], m2[1], 2), close(r[2] / r[3], m2[2] / m2[3], .02)])
    pull(pg, (r[0] + r[2] - 3, r[1] + r[3] / 2), (r[0] + r[2] - 63, r[1] + r[3] / 2)); e = BOX(pg, 'web'); o = S(pg)
    out('A7 a side: that side is cut off, the board is not squeezed', [close(e[2], r[2] - 60, 3), close(e[3], r[3], 2), o['mode'], o['crop']['r'] > cr['r'] + .02, abs(o['crop']['l'] - cr['l']) < 1e-6])
    TAP(pg, 'mode', 'cut'); pg.wait_for_timeout(700); w = st(pg, "return (r => [r.left, r.top, r.width, r.height])(R.querySelector('#lc202-ui .wp').getBoundingClientRect())")
    say_ = st(pg, "return R.getElementById('lc202-bar').innerText.indexOf('Drag over the part you want') >= 0"); pull(pg, (w[0] + w[2] * .1, w[1] + w[3] * .1), (w[0] + w[2] * .6, w[1] + w[3] * .9)); o = S(pg)['crop']
    out('A8 ✂ Cut out [the whole page to choose from, a sentence says what to do, the cut is what he dragged]', [close(w[2] / w[3], 1440 / 820, .02), say_, all(abs(o[k] - v) < .012 for k, v in (('l', .1), ('t', .1), ('r', .4), ('b', .1)))])
    TAP(pg, 'mode', 'cut'); pg.wait_for_timeout(500); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); out('A9 Esc leaves it as it was', S(pg)['crop'] == o and not pg.evaluate("LC202._t.N.cutting"))
    TAP(pg, 'draw'); pg.wait_for_timeout(300); s = STG(pg); was = BOX(pg, 'web'); pull(pg, (s[0] + 200, s[1] + 300), (s[0] + 340, s[1] + 180)); n1 = pg.evaluate("LC150.pen.n()"); pg.wait_for_timeout(1500); same = BOX(pg, 'web') == was; TAP(pg, 'clear'); pg.wait_for_timeout(300); TAP(pg, 'draw'); out('A10 ✏️ Draw [an arrow, the browser stays where it is, cleared]', [n1, same, pg.evaluate("LC150.pen.n()"), pg.evaluate("LC150.pen.on()")])
    TAP(pg, 'mode', 'board'); pg.wait_for_timeout(900); TAP(pg, 'lay', 'full'); pg.wait_for_timeout(700); b, s, k = BOX(pg, 'web'), STG(pg), BOX(pg, 'cam')
    out('A11 only the board, Full [the whole board, as high as the video, the camera beside it]', [close(b[2], b[3], 4), close(b[3], s[3], 3), k[0] >= b[0] + b[2] - 2])
    TAP(pg, 'asp'); pg.wait_for_timeout(1300); TAP(pg, 'lay', 'side'); pg.wait_for_timeout(700); b, s, k = BOX(pg, 'web'), STG(pg), BOX(pg, 'cam'); pg.screenshot(path=SHOTS + '/r9141-short.png')
    out('A12 9:16 [the format, the board as wide as the video, the camera under it]', [pg.evaluate("LanckrietStudio.layout().aspect"), close(b[2], s[2], 3), k[1] >= b[1] + b[3] - 2]); TAP(pg, 'asp'); pg.wait_for_timeout(1200)
    TAP(pg, 'cam'); pg.wait_for_timeout(500); off = BOX(pg, 'cam'); TAP(pg, 'cam'); pg.wait_for_timeout(700); out('A13 the camera off and on', [off, BOX(pg, 'cam') is not None])
    pg.evaluate("__tab.off = [90, 30]"); pg.wait_for_function("Math.abs(LC202._t.st().crop.l - 210 / 1440) < .006", timeout=25000); out('A14 the page moves its board: the cut goes with it', True)
    # ---------- B ----------
    TAP(pg, 'mode', 'names'); pg.wait_for_timeout(700)
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(2600); b = BOX(pg, 'web'); pull(pg, (b[0] + b[2] / 2, b[1] + b[3] / 2), (b[0] + b[2] / 2 + 40, b[1] + b[3] / 2)); TAP(pg, 'asp'); pg.wait_for_timeout(500)
    asp = pg.evaluate("[LanckrietStudio.rec.state, LanckrietStudio.layout().aspect]"); st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(3000); st(pg, "const b = R.querySelector('.rv-send'); if (b) b.click(); return 1"); pg.wait_for_timeout(1200)
    t = pg.evaluate("(() => { const t = LanckrietStudio.takes.list[0]; return t ? [t.w, t.h, (t.scenes || []).map(x => x.scene)] : null })()")
    d = pg.evaluate("(async () => { const t = LanckrietStudio.takes.list[0]; const b = t.blob || await (await fetch(t.url)).blob(); const f = new FileReader(); return await new Promise(r => { f.onload = () => r(f.result); f.readAsDataURL(b) }) })()")
    fd, F = tempfile.mkstemp(suffix='.webm'); _o.write(fd, base64.b64decode(d.split(',', 1)[1])); _o.close(fd); hz = 'no ffmpeg'; img = None
    try:
        import array
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', F, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout; a = array.array('h', raw)[8000:12000]
        import math
        E_ = lambda f: math.hypot(sum(v * math.cos(2 * math.pi * f * i / 8000) for i, v in enumerate(a)), sum(v * math.sin(2 * math.pi * f * i / 8000) for i, v in enumerate(a))) / max(1, len(a)); hz = E_(880) > 5 * max(E_(700), E_(1100), 1)
        img = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '1', '-i', F, '-frames:v', '1', '-vf', 'scale=192:108', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
    except Exception as x: hz = str(x)
    cols = [tuple(img[i:i + 3]) for i in range(0, len(img or b''), 3)]; _o.remove(F)
    out('B1 the take [16:9, the scene, the format is locked while recording]', [t and t[0] > t[1], t and t[2], asp])
    out('B2 in the file [the board (light and green squares), the camera, the sound of the browser]', [sum(1 for q in cols if LIGHT(q)) > 900 and sum(1 for q in cols if GREEN(q)) > 900, sum(1 for q in cols if q[1] > 90 and q[0] < 60 and q[2] < 60) > 900, hz])
    # ---------- C ----------
    st(pg, "const b = R.querySelector('#lc79-rv [data-close], .rv-x'); if (b) b.click(); return 1"); pg.evaluate("__st.getVideoTracks()[0].stop(); __st.getVideoTracks()[0].dispatchEvent(new Event('ended'))"); pg.wait_for_timeout(900); b, s = BOX(pg, 'web'), STG(pg)
    out('C1 the browser window closes [not filming, the last picture stays]', [pg.evaluate("LC202.live()"), b is not None and sum(PIX(pg, (b[0] - s[0] + b[2] / 2) / s[2], (b[1] - s[1] + b[3] / 2) / s[3])) > 60])
    st(pg, "R.querySelector('[data-mb=web]').click(); return 1"); pg.wait_for_timeout(300); pg.evaluate("Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices), enumerateDevices: async () => [], addEventListener() {}, removeEventListener() {} }, configurable: true })")
    st(pg, "R.querySelector('[data-mb=web]').click(); return 1"); pg.wait_for_timeout(300); out('C2 a device that cannot share its screen', st(pg, "return (R.getElementById('lc202-card') || {}).innerText.indexOf('works in Chrome or Edge on a computer') >= 0"))
    c.close()
    # ---------- D ----------
    c, pg = boot(br, 1440, 900, 'again'); LUM = "const cv = R.getElementById('stage-cv'), g = cv.getContext('2d'); let k = 0, n = 0; const d = g.getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < d.length; i += 4 * 97) { n++; if (d[i] + d[i + 1] + d[i + 2] > 330) k++; } return k > n * .12"
    one = st(pg, LUM); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(2500); pg.evaluate("location.hash = '#studio'"); pg.wait_for_function("!!(" + _SR + ")", timeout=20000); pg.wait_for_timeout(2500); st(pg, "R.querySelector('[data-mb-tab=shoot]').click(); return 1"); pg.wait_for_timeout(1500)
    two = st(pg, LUM); pg.evaluate("LanckrietStudio.board.tryMove('e2','e4')"); pg.wait_for_timeout(900); h0 = st(pg, "return R.getElementById('stage-cv').toDataURL('image/jpeg', .5).length"); pg.evaluate("LanckrietStudio.board.flip && LanckrietStudio.board.flip()"); pg.wait_for_timeout(900)
    out('D1 the preview [the first time, after leaving the Studio and coming back]', [one, two]); c.close()
    # ---------- E ----------
    STU = open(TESTS + '/suites/r9114.py', encoding='utf-8').read().split('with sync_playwright() as p:')[0]; exec(STU); CALLS.clear()
    c, pg = page(br, 'moment', APP + '#studio', OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))", 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    st(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); return 1"); pg.wait_for_timeout(1000)
    # his own games are read again in the background (after the move to the new address: all of them)
    pg.evaluate("window.__bg = 0; (async () => { const F = ['r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5']; for (let i = 0; !window.__bgStop; i++) { try { await Engine.analyse(F[i % 2], { movetime: 300, multipv: 1, low: true }); window.__bg++; } catch (e) { await new Promise(r => setTimeout(r, 200)); } } })(); 1"); pg.wait_for_timeout(2500); n0 = pg.evaluate("__bg")
    st(pg, "R.querySelector('[data-lc148-studmom]').click(); return 1"); pg.wait_for_timeout(500); st(pg, "R.querySelector('#lc79-pos [data-ps=kind][data-v=good]').click(); return 1"); pg.wait_for_timeout(300)
    try: pg.wait_for_function("LC79.pos().open && !LC79.pos().busy", timeout=150000)
    except Exception: pass
    pz = pg.evaluate("LC79.posState().pz || {}"); put = [q for q in calls('lc149_moment_set')]
    out('E1 a student moment with the engine busy in the background [the background ran, found, its class stored, nothing put away]', [n0 > 0, pz.get('cls') in ('great', 'brilliant', 'good'), bool(put) and all(q.get('p_cls') for q in put), any(q.get('p_hide') for q in put)])
    pg.evaluate("window.__bgStop = 1; Engine.analyse = async () => { throw new Error('The engine could not load'); }; 1"); CALLS.clear()
    st(pg, "const b = R.querySelector('#lc79-pos [data-ps=kind][data-v=good]') || R.querySelector('[data-lc148-studmom]'); b.click(); return 1"); pg.wait_for_timeout(700); st(pg, "const b = R.querySelector('#lc79-pos [data-ps=kind][data-v=good]'); if (b && !LC79.pos().busy && !%d) b.click(); return 1" % len(calls('lc147_pick')))
    try: pg.wait_for_function("!LC79.pos().busy", timeout=60000)
    except Exception: pass
    out('E2 the engine fails [said in plain words, no moment put away, not the next one and the next one]', ['engine' in st(pg, "return (R.getElementById('lc79-pos') || {}).innerText || ''").lower(), len(calls('lc149_moment_set')), len(calls('lc147_pick')) <= 1]); c.close(); br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_FAILED' not in e and 'The engine could not load' not in e]
print('ERRORS', len(errs))
for e in errs: print(e[:600])
