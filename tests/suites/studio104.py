# studio104 (9.104.0): the Creator Studio batch flow. Real Chromium with a fake camera and microphone, real Stockfish, signed in as the owner;
# master-data comes from tests/fixtures/master (as in lc105).
# 1. Layout: Focus (button and F) hides the app bar, the Studio header, the menu bar, the tool row and the panel tabs; the stage gets the space
#    and still ends above the record bar; ▾ folds the record bar to the Record button and the stage runs past it when it is clear of it.
# 2. ♞ Position in the record bar: a moment from Kyenzo's games on the board, "Make a project about this" makes the project and picks it
#    in the record bar; the take review's "Send & next position" sends the take and looks for the next position.
# 3. Exports: "Export video" puts the project in the background queue (the Edit Studio stays free), the queue waits while a take records,
#    the finished video is in Exports (download), "Next ▸" opens the next project that is not exported.
# 4. Projects: the list with the status per project, delete selected (with the takes only they use), exports stay.
# 5. Captions: a saved scene gets its own caption place (scene key "s:<name>"); a saved scene switches while a take runs; the scene log
#    names it. Take details live in their own store (a reload keeps the captions, the blob is not written again).
import json as _j
APP = 'http://127.0.0.1:8765/app.html'
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
_SR = "(() => { const h = [...document.querySelectorAll('*')].find(e => e.shadowRoot && e.shadowRoot.getElementById('stage')); return h ? h.shadowRoot : null; })()"
def st(pg, js): return pg.evaluate("(async () => { const R = " + _SR + "; if (!R) return 'no studio'; " + js + " })()")
RECT = "(e => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; })"
# 9.127.0: his positions and games come from the database (before, from the public GitHub address); the answers here are the same two real games
from urllib.parse import unquote as _uq
_P = _j.loads(open(FIX + '/master/puzzles-2026-2.json', encoding='utf-8').read()); _G = _j.loads(open(FIX + '/master/games-2026-2.json', encoding='utf-8').read())
def _md(r):
    u = _uq(r.request.url); H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers=H, body='')
    if '/master_puzzles' in u: body = [p for p in _P if p['kind'] in u.split('kind=in.(')[1].split(')')[0].split(',')]
    else: body = [{k: g[k] for k in ('id', 'color', 'pgn')} for g in _G if g['id'] == u.split('id=eq.')[1].split('&')[0]]
    return r.fulfill(status=200, body=_j.dumps(body), content_type='application/json', headers=H)
def _db(pg): pg.route('https://wllljllajadiwjdsageu.supabase.co/rest/v1/master_puzzles**', _md); pg.route('https://wllljllajadiwjdsageu.supabase.co/rest/v1/my_master_games**', _md)
def boot(br, w, h, tag):
    c = mkctx(br, w, h); c.grant_permissions(['camera', 'microphone'], origin='http://127.0.0.1:8765'); pg = c.new_page(); watch(pg, 'studio104-' + tag)
    _db(pg)
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate(OWNER)
    pg.evaluate("localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))")
    pg.goto(APP + '#studio'); pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000)
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())")
    st(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); return 1"); pg.wait_for_timeout(1200)
    st(pg, "R.querySelector('[data-mb-tab=shoot]').click(); return 1"); pg.wait_for_timeout(2200)
    return c, pg
def take(pg, ms=4500):
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(ms); st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(2500)
GEO = "return {stage: %s(R.getElementById('stage')), dock: %s(R.getElementById('lc54-dock')), menu: !!R.getElementById('lc79-menu').offsetHeight, bar: !!R.getElementById('lc54-bar').offsetHeight, app: !!document.getElementById('topbar').offsetHeight}" % (RECT, RECT)
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # 1. layout
    c, pg = boot(br, 1280, 720, 'layout')
    g0 = st(pg, GEO)
    st(pg, "R.querySelector('[data-dk=focus]').click(); return 1"); pg.wait_for_timeout(1500)
    g1 = st(pg, GEO)
    out('focus [bars hidden: app, menu, tool row; stage area x4 or more; stage ends above the record bar]', [g1['app'], g1['menu'], g1['bar'], g1['stage'][2] * g1['stage'][3] >= 4 * g0['stage'][2] * g0['stage'][3], g1['stage'][1] + g1['stage'][3] <= g1['dock'][1]])
    st(pg, "R.querySelector('[data-dk=min]').click(); return 1"); pg.wait_for_timeout(1500)
    g2 = st(pg, GEO); pg.screenshot(path=SHOTS + '/studio104-focus-folded.png')
    out('folded record bar [small, stage taller, stage clear of it]', [g2['dock'][2] < 300, g2['stage'][3] > g1['stage'][3], g2['stage'][0] > g2['dock'][0] + g2['dock'][2]])
    pg.keyboard.press('f'); pg.wait_for_timeout(1200)
    g3 = st(pg, GEO)
    out('F brings the bars back [app, menu, saved off]', [g3['app'], g3['menu'], pg.evaluate("JSON.parse(localStorage.getItem('lc79-focus'))")])
    st(pg, "R.querySelector('[data-dk=min]').click(); return 1"); pg.wait_for_timeout(500)
    c.close()
    # 2. position -> project -> takes -> send & next
    c, pg = boot(br, 1440, 900, 'batch')
    pg.evaluate("(() => { const B = LanckrietStudio.board, o = B.loadPGN.bind(B); window.__loads = 0; B.loadPGN = x => { window.__loads++; return o(x); }; })()")
    st(pg, "R.querySelector('[data-dk=pos]').click(); return 1"); pg.wait_for_timeout(400)
    # 9.134.0: first the question, a good move or a mistake; nothing is searched before the answer
    out('position asks first [card open, not searching, two choices, no board yet]', [pg.evaluate("[LC79.pos().open, LC79.pos().busy]"), st(pg, "return Array.from(R.querySelectorAll('#lc79-pos [data-ps=kind]')).map(b => b.textContent.trim())"), st(pg, "return !!R.querySelector('#lc79-pos .ps-bd svg')")])
    st(pg, "R.querySelector('#lc79-pos [data-ps=kind][data-v=good]').click(); return 1")
    pg.wait_for_timeout(300); pg.wait_for_function("LC79.pos().open && !LC79.pos().busy", timeout=90000)
    out('position card [move shown, board svg, make button, board loaded]', (lambda a, b: a if all(a) else [a, b])(st(pg, "const e = R.getElementById('lc79-pos'); return [!!e.querySelector('.ps-tx b'), !!e.querySelector('.ps-bd svg'), !!e.querySelector('[data-ps=make]'), window.__loads > 0]"), st(pg, "return R.getElementById('lc79-pos').textContent.slice(-200)")))
    pg.screenshot(path=SHOTS + '/studio104-position.png')
    st(pg, "R.querySelector('#lc79-pos [data-ps=make]').click(); return 1"); pg.wait_for_timeout(800)
    out('make a project [one project with the game, picked in the record bar, card closed]', pg.evaluate("(() => { const d = LC79.db(); const p = d.list[0]; return [d.list.length, !!(p && p.src && p.src.pgn), JSON.parse(localStorage.getItem('lc79-recto')) === p.id, LC79._ed && true]; })()") + [st(pg, "return R.getElementById('lc79-pos').hidden")])
    take(pg)
    out('take review [Send & next position button]', st(pg, "const b = R.querySelector('#lc79-rv [data-rv=next]'); return b ? b.textContent : 'none'"))
    st(pg, "R.querySelector('#lc79-rv [data-rv=next]').click(); return 1"); pg.wait_for_timeout(500)
    pg.wait_for_function("LC79.pos().open && !LC79.pos().busy && LC79.pos().ok", timeout=90000)
    out('send & next [take on the timeline, the card is open again]', [pg.evaluate("LC79.db().list[0].clips.length > 0"), st(pg, "return !R.getElementById('lc79-pos').hidden")])
    st(pg, "R.querySelector('#lc79-pos [data-ps=kind][data-v=bad]').click(); return 1")
    pg.wait_for_timeout(300); pg.wait_for_function("LC79.pos().open && !LC79.pos().busy", timeout=90000)
    st(pg, "const b = R.querySelector('#lc79-pos [data-ps=make]'); if (b) b.click(); return 1"); pg.wait_for_timeout(800)
    take(pg); st(pg, "R.querySelector('#lc79-rv [data-rv=send]').click(); return 1"); pg.wait_for_timeout(800)
    out('two projects, each with its take', pg.evaluate("LC79.db().list.map(p => p.clips.length > 0)"))
    # 3. exports in the background
    st(pg, "R.querySelector('[data-mb=projects]').click(); return 1"); pg.wait_for_timeout(1500)
    pg.evaluate("(() => { const L = LC79.db().list.slice().sort((a, b) => a.created - b.created); LC79.db().cur = L[0].id; LC79._ed.paint(); })()"); pg.wait_for_timeout(500)
    pg.screenshot(path=SHOTS + '/studio104-edit.png')
    out('Edit Studio top [Projects, Export, Next, Exports]', pg.evaluate("['pm', 'export', 'nextp', 'exps'].map(a => !!document.querySelector('#lc79-ed [data-a=' + a + ']'))"))
    pg.evaluate("document.querySelector('#lc79-ed [data-a=export]').click()"); pg.wait_for_timeout(600)
    out('export queued [Edit Studio not busy, a job in the queue]', pg.evaluate("[LC79._ed.busy, LC79.jobs().filter(j => j.state === 'wait' || j.state === 'run').length]"))
    pg.evaluate("document.querySelector('#lc79-ed [data-a=nextp]').click()"); pg.wait_for_timeout(600)
    out('Next ▸ [the other project]', pg.evaluate("(() => { const L = LC79.db().list.slice().sort((a, b) => a.created - b.created); return LC79.db().cur === L[1].id; })()"))
    pg.wait_for_function("LC79.exports().length >= 1", timeout=90000)
    out('export ready [in Exports, a take (export), project marked]', pg.evaluate("(() => { const e = LC79.exports()[0]; return [!!e, !!LanckrietStudio.takes.list.find(t => t.id === e.take), LC79.db().list.some(p => p.exportedAt)]; })()"))
    pg.evaluate("document.querySelector('#lc79-ed [data-a=exps]').click()"); pg.wait_for_timeout(800)
    pg.screenshot(path=SHOTS + '/studio104-exports.png')
    out('Exports page [one ready, download, one post button]', pg.evaluate("[document.querySelectorAll('#lc79-exp .lc79-exr').length, !!document.querySelector('#lc79-exp [data-x=dl]'), document.querySelectorAll('#lc79-exp [data-x=post]').length]"))
    with pg.expect_download(timeout=15000) as dl:
        pg.evaluate("document.querySelector('#lc79-exp [data-x=dl]').click()")
    out('download [file name]', dl.value.suggested_filename.endswith('.webm') or dl.value.suggested_filename.endswith('.mp4'))
    # 9.130.0: "Post it" hands the video to the Content tab (LC179: Instagram, YouTube, TikTok); what was posted is marked on the export
    pg.evaluate("window.__wb = LC179.withBlob; LC179.withBlob = (b, o) => { window.__got = [b.size > 1000, /video/.test(b.type), !!o.title]; o.done(['instagram', 'youtube'], new Date().toISOString()); return true }; 0")
    pg.evaluate("document.querySelector('#lc79-exp [data-x=post]').click()"); pg.wait_for_timeout(700)
    out('Post it [the video and its name handed over, the layer closed, marked on the export]', pg.evaluate("[window.__got, !document.querySelector('#lc79-exp'), Object.keys(LC79.exports()[0].posted || {}).sort()]"))
    pg.evaluate("LC179.withBlob = window.__wb; 0")
    # the queue waits while a take records
    pg.evaluate("document.querySelector('#lc79-ed [data-a=export]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#lc79-ed [data-a=close]').click()"); pg.wait_for_timeout(800)
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(5000)
    out('while recording [the export waits or starts again]', pg.evaluate("LC79.jobs().filter(j => j.state === 'wait' || j.state === 'run').map(j => [j.state, j.msg])"))
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(2000)
    st(pg, "const d = R.querySelector('#lc79-rv [data-rv=del]'); if (d) d.click(); return 1"); pg.wait_for_timeout(600)
    for _ in range(30):
        if pg.evaluate("LC79.exports().length >= 2"): break
        pg.wait_for_timeout(2000)
    out('after the take [the second export finished]', pg.evaluate("LC79.exports().length"))
    # 4. projects: delete selected
    st(pg, "R.querySelector('[data-mb=projects]').click(); return 1"); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('#lc79-ed [data-a=pm]').click()"); pg.wait_for_timeout(600)
    pg.screenshot(path=SHOTS + '/studio104-projects.png')
    out('Projects page [two rows, status words]', pg.evaluate("[document.querySelectorAll('#lc79-pm [data-m=pick]').length, /exported/.test(document.querySelector('#lc79-pm').textContent)]"))
    n0 = pg.evaluate("LanckrietStudio.takes.list.length")
    pg.evaluate("window.confirm = () => true; document.querySelector('#lc79-pm [data-m=pick]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#lc79-pm [data-m=delsel]').click()"); pg.wait_for_timeout(1200)
    out('delete selected [one project left, a take gone, exports kept]', [pg.evaluate("LC79.db().list.length"), pg.evaluate("LanckrietStudio.takes.list.length") < n0, pg.evaluate("LC79.exports().every(e => LanckrietStudio.takes.list.some(t => t.id === e.take))")])
    pg.evaluate("document.querySelector('#lc79-pm [data-m=close]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#lc79-ed [data-a=close]').click()"); pg.wait_for_timeout(500)
    # 5. saved scene with its own caption place, switched while recording
    pg.evaluate("window.prompt = () => 'Board big'")
    pg.evaluate("LanckrietStudio.lc54.save('Board big'); LanckrietStudio.lc54.save('Camera big')")
    out('saved scene key', pg.evaluate("[LC79.sceneKey(), LC79.zoneFor('s:Camera big', 9 / 16)]"))
    pg.evaluate("LanckrietStudio.lc54.load('Board big')")
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(4500)
    sw = pg.evaluate("LanckrietStudio.lc54.load('Camera big')"); pg.wait_for_timeout(1500)
    st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(2000)
    tk = pg.evaluate("(() => { const t = LanckrietStudio.takes.list[0]; return t.scenes.map(x => x.scene); })()")
    out('scene switch while recording [loaded, take scene log]', [sw, tk])
    pg.evaluate("(() => { const p = LC79.db().list[0]; p.capSc = {'s:Camera big': {x: .5, y: .2, scale: 1, w: .8}}; const t = LanckrietStudio.takes.list[0]; const a = LC79.capStyleAt(p, 1080, 1920, t, 0.2, {s: .1, e: .3, t: 'a'}), at = (t.scenes[1] ? t.scenes[1].t : 2) + .4, b = LC79.capStyleAt(p, 1080, 1920, t, at, {s: at - .1, e: at + .1, t: 'b'}); window.__cs = [a._src, a.y, b._src, b.y]; })()")
    out('captions per saved scene [first scene project look, second scene its own place]', pg.evaluate("window.__cs"))
    st(pg, "const d = R.querySelector('#lc79-rv [data-rv=del]'); if (d) d.click(); return 1"); pg.wait_for_timeout(500)
    # take details in their own store: a caption edit survives a reload
    pg.evaluate("(() => { const t = LanckrietStudio.takes.list.find(x => !/export/.test(x.name)) || LanckrietStudio.takes.list[0]; window.__tid = t.id; t.captions = [{s: 0, e: 1, t: 'the pawn on e5'}]; LanckrietStudio._t.Takes.persistMeta(t); })()"); pg.wait_for_timeout(1500)
    tid = pg.evaluate("window.__tid")
    pg.reload(); pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3500)
    out('take details after a reload [captions kept]', pg.evaluate("(() => { const t = LanckrietStudio.takes.list.find(x => x.id === '%s'); return t ? (t.captions || []).map(c => c.t) : 'gone'; })()" % tid))
    out('meta store [exists]', pg.evaluate("new Promise(r => { const q = indexedDB.open('lcs2'); q.onsuccess = () => r([q.result.version, [...q.result.objectStoreNames]]); })"))
    c.close()
    br.close()
bad = [e for e in errs if ('PAGEERROR' in e or 'console' in e) and 'Failed to load' not in e]
print('ERRORS', len(bad)); [print(' ', e[:300]) for e in bad][:8]
