# r9147 (9.141.0, LC206): the student behind a video in the Creator Studio. Real Chromium with a fake camera; Supabase is a stand-in (the one of r9114).
#  A. a student's game on the board: their Elo and what they won stand in the picture, gone with another game; a real take, nothing is asked after it, the take knows whose game it was.
#  B. the export: one tick, the video itself goes into their chat (never a link), the list says so; without the tick there is a button. C. a move of a student: the card, the project. D. a reel.
import re
SRC = open(REPO + '/tests/suites/r9114.py', encoding='utf-8').read(); exec(SRC[:SRC.index('\nwith sync_playwright() as p:')].replace("'r9114-'", "'r9147-'"))
_sb47 = sb; RES = {'from': 1303, 'to': 1388, 'gain': 85, 'days': 36, 'cls': 'rapid', 'site': 'chesscom'}; UP = []
def sb(r):
    u = r.request.url
    if '/storage/v1/object/' in u and (r.request.headers.get('content-type') or '').startswith('video/'): UP.append([u.split('/object/')[1], r.request.headers.get('content-type'), len(r.request.post_data_buffer or b'')]); return J(r, {'Key': 'x'})
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        if fn in ('lc149_student_game', 'lc147_pick'):
            a = _json.loads(r.request.post_data or '{}'); CALLS.append([fn, a])
            if fn == 'lc149_student_game': return J(r, {'ok': True, 'id': 41, 'pgn': STUDENT_PGN, 'color': 'b', 'rating': 1388, 'res': RES, 'opening': 'Caro-Kann', 'buyer': 'Pro', 'name': None, 'key_plies': [37, 39], 'waiting': 3})
            return J(r, {'ok': True, 'id': 501, 'kind': 'good', 'cls': '', 'ply': 39, 'fen': FEN, 'san': 'Nxd4', 'best': 'Nxd4', 'pgn': STUDENT_PGN, 'color': 'b', 'rating': 1388, 'res': RES, 'opening': 'Caro-Kann', 'name': None, 'name_ok': False, 'name_allowed': True, 'buyer': None})
    try: r.request.post_data
    except Exception: print('binary to', r.request.method, u[:120], r.request.headers.get('content-type')); return J(r, {'ok': False})
    return _sb47(r)
T_ = "LanckrietStudio._t.Takes"
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    c, pg = page(br, 'studio', APP + '#studio', OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))", 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    st(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); return 1"); pg.wait_for_timeout(1000); st(pg, "R.querySelector('[data-mb-tab=shoot]').click(); return 1"); pg.wait_for_timeout(1500)
    # ================= A. a student's game =================
    st(pg, "R.querySelector('[data-lc148-studgame]').click(); return 1")
    try: pg.wait_for_function("Array.from(document.querySelectorAll('.toast, [role=status]')).map(t => t.textContent).join(' ').indexOf('+85 Elo in 5 weeks since the first day here') >= 0", timeout=12000); a = True
    except Exception: a = False
    pg.wait_for_timeout(900)
    out('A1 their result is in the message, and their Elo and gain stand in the picture [the words, drawn, inside the frame]', [a,
        pg.evaluate("LC206.line(LC206.now())"), pg.evaluate("(() => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; LC206.draw.last = null; LC206.draw(c.getContext('2d'), 1080, 1920); const r = LC206.draw.last; return !!r && r.x >= 0 && r.y >= 0 && r.x + r.w <= 1080 && r.y + r.h <= 1920 })()")])
    pg.screenshot(path=SHOTS + '/r9147-stage.png')
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(5000); st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(3000)
    out('A2 after the take nothing is asked about the student, and the take knows whose game it is [no sheet, the game, what they won]', [pg.locator('.sheet-wrap').count(), pg.evaluate(T_ + ".list[0].stu.game"), pg.evaluate(T_ + ".list[0].stu.res.gain"), pg.evaluate(T_ + ".meta(" + T_ + ".list[0]).stu.mode")])
    st(pg, "const b = R.querySelector('#lc79-rv [data-rv=send]'); if (b) b.click(); return 1"); pg.wait_for_timeout(1200)
    a = pg.evaluate("(() => { const B = LanckrietStudio.board, was = !!LC206.now(); B.loadPGN('1. d4 d5 2. c4 e6 3. Nc3 Nf6'); const gone = !LC206.now(); return [was, gone] })()"); out('A3 another game on the board: the Elo is gone from the picture', a)
    # ================= B. the export =================
    st(pg, "R.querySelector('[data-mb=projects]').click(); return 1"); pg.wait_for_selector('#lc79-ed [data-a=export]', timeout=15000); pg.wait_for_timeout(1200)
    out('B1 the export has one tick for it, off by itself [the words, off]', [pg.evaluate("(document.querySelector('#lc79-ed [data-stuslot]') || {}).innerText"), pg.evaluate("document.querySelector('#lc79-ed [data-stu]').checked")]); pg.screenshot(path=SHOTS + '/r9147-export.png')
    pg.evaluate("document.querySelector('#lc79-ed [data-stu]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('#lc79-ed [data-a=export]').click()")
    for i in range(60):
        pg.wait_for_timeout(1000)
        if last('lc149_review_send'): break
    pg.wait_for_timeout(800); s = last('lc149_review_send') or {}
    out('B2 the video itself goes into their chat, not a link [uploaded as a video, the game, our own address]', [len(UP), (UP or [['', '', 0]])[0][1].split(';')[0].startswith('video/'), (UP or [['', '', 0]])[0][2] > 2000, s.get('p_game'), s.get('p_form'), bool(re.match(r'https://[a-z]+\.supabase\.co/storage/v1/object/public/lc147-videos/reviews/', s.get('p_url') or ''))])
    pg.evaluate("document.querySelector('#lc79-ed [data-a=exps]').click()"); pg.wait_for_selector('#lc79-exp .lc79-exr', timeout=9000); pg.wait_for_timeout(300); pg.screenshot(path=SHOTS + '/r9147-exports.png')
    out('B3 the list says so, and the button is gone', ['in the student’s chat' in pg.inner_text('#lc79-exp'), pg.locator('#lc79-exp [data-x=stu]').count()])
    pg.evaluate("(() => { const l = JSON.parse(localStorage.getItem('lc79-exports')); l[0].stuAt = 0; localStorage.setItem('lc79-exports', JSON.stringify(l)); document.querySelector('#lc79-exp')._paint() })()"); CALLS.clear(); pg.evaluate("document.querySelector('#lc79-exp [data-x=stu]').click()"); pg.wait_for_timeout(1500)
    out('B4 later from the list: one tap', [(last('lc149_review_send') or {}).get('p_game'), 'in the student’s chat' in pg.inner_text('#lc79-exp')])
    # ================= C. a move of a student =================
    pg.evaluate("document.querySelector('#lc79-exp [data-x=close]').click()"); pg.wait_for_timeout(300); pg.evaluate("(() => { const b = document.querySelector('#lc79-ed [data-a=close], #lc79-ed [data-autofocus]'); if (b) b.click() })()"); pg.wait_for_timeout(700)
    st(pg, "R.querySelector('[data-lc148-studmom]').click(); return 1"); pg.wait_for_timeout(500); st(pg, "R.querySelector('#lc79-pos [data-ps=kind][data-v=good]').click(); return 1"); pg.wait_for_timeout(300)
    try: pg.wait_for_function("LC79.pos().open && !LC79.pos().busy", timeout=120000)
    except Exception: print('position card still busy')
    t = st(pg, "return R.getElementById('lc79-pos').innerText"); pg.screenshot(path=SHOTS + '/r9147-card.png')
    out('C1 the card says what this student won, and the picture shows it [the words, in the picture, the switch is on]', ['1388 · +85 Elo in 5 weeks' in t, pg.evaluate("LC206.line(LC206.now())"), st(pg, "return R.querySelector('#lc79-pos [data-ps=elo]').getAttribute('aria-pressed')")])
    st(pg, "R.querySelector('#lc79-pos [data-ps=elo]').click(); return 1"); pg.wait_for_timeout(200); a = pg.evaluate("(() => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; LC206.draw.last = null; LC206.draw(c.getContext('2d'), 1080, 1920); return !LC206.draw.last })()"); st(pg, "R.querySelector('#lc79-pos [data-ps=elo]').click(); return 1")
    st(pg, "R.querySelector('#lc79-pos [data-ps=make]').click(); return 1"); pg.wait_for_timeout(800); out('C2 the switch takes it out of the picture, and the project knows the move', [a, pg.evaluate("(() => { const p = LC79.db().list.slice(-1)[0] || {}; const q = LC79.db().list.find(x => x.stu) || {}; return [(q.stu || {}).moment, (q.stu || {}).mode] })()")])
    # ================= D. a reel about a person =================
    a = pg.evaluate("(() => { const t = { id: 'tx', name: 'Take 9', saved: false }; LC206.onTake(t, { mode: 'reel', ref: 'p:t:TOKanna00001', kind: 'schedules', label: 'Anna' }); const e = { id: 'ty', name: 'Reel (export)' }; LC206.onTake(e, { mode: 'reel', ref: 'p:t:TOKanna00001' }); return [t.stu.ref, t.stu.kind, e.stu === undefined] })()")
    CALLS.clear(); pg.evaluate("LC206.send({ stu: { mode: 'reel', ref: 'p:t:TOKanna00001' }, blob: new Blob(['x'.repeat(4000)], { type: 'video/mp4' }) }).catch(() => 0)"); pg.wait_for_timeout(900); s = last('lc152_reel_send') or {}
    out('D1 a reel remembers the person, an export never counts as a take, and it goes to that person [the note asks for the name]', a + [s.get('p_ref'), 'Use my chess username' in (s.get('p_note') or '')]); c.close(); br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
