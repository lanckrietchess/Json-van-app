# r9136 (9.133.0): a finger can always scroll, and nobody waits for the analysis. Real touch gestures in a phone-sized Chromium, real Stockfish.
SRC6 = open(REPO + '/tests/suites/r9135.py', encoding='utf-8').read(); exec(SRC6.split('with sync_playwright() as p:')[0].replace("'r9135-'", "'r9136-'"))
READY = "localStorage.getItem('x')===null && typeof openSheet==='function' && document.querySelector('#view') && document.querySelector('#view').children.length>0"
MEMBER = {'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Anna'}})}
def swipe(pg, y0=430, dy=260, x=370):
    """one real finger, up; returns how far the page moved"""
    s = pg.context.new_cdp_session(pg); a = pg.evaluate('window.scrollY')
    s.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
    for i in range(1, 11):
        s.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 - dy * i / 10}]}); pg.wait_for_timeout(16)
    s.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(500)
    return round(pg.evaluate('window.scrollY') - a)
def top(pg): pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(150)
def openapp(br, tag, hash_='#upgrades'):
    c, pg = page(br, tag, ls=MEMBER); pg.goto(APP + '?lc140=0' + hash_, wait_until='commit'); pg.wait_for_function("typeof openSheet==='function' && document.body && document.body.scrollHeight>1500", timeout=30000); pg.wait_for_timeout(3500)
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b=>b.click())"); pg.wait_for_timeout(600); return c, pg
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = openapp(br, 'S')
    top(pg); out('S1 a finger scrolls the page', swipe(pg) > 100)
    pg.evaluate("(() => { window.A = openSheet({title:'A',html:'a'}); window.B = openSheet({title:'B',html:'b'}) })()"); pg.wait_for_timeout(400)
    out('S2 under two sheets the page stands still', abs(swipe(pg)) < 3)
    pg.evaluate("A.close()"); pg.wait_for_timeout(300); mid = pg.evaluate("getComputedStyle(document.body).overflowY"); pg.evaluate("B.close()"); pg.wait_for_timeout(500); top(pg)
    out('S3 the first sheet closed before the second [still locked under B, the page scrolls after both]', [mid == 'hidden', swipe(pg) > 100])
    pg.evaluate("openSheet({title:'C',html:'c'}); document.querySelector('.sheet-wrap').remove()"); pg.wait_for_timeout(700); top(pg)
    out('S4 a sheet that another part of the app took away', swipe(pg) > 100)
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<img class=\"piece-417db\" id=\"ghost\" style=\"display:block;position:absolute;left:4px;top:4px;width:20px;height:20px\">')"); top(pg); swipe(pg)
    top(pg); out('S5 a piece that stayed in the air after its board was drawn again [the page scrolls, the piece is gone]', [swipe(pg) > 100, pg.evaluate("!document.querySelector('#ghost') || getComputedStyle(document.querySelector('#ghost')).display==='none'")])
    c.close()
    # ---------- W: a new player on a slow phone, right after the first review, while the other games are read ----------
    c, pg = page(br, 'W'); s4 = c.new_cdp_session(pg); pg.goto(APP + '?src=dm1', wait_until='commit'); pg.wait_for_selector('#lc159 input', timeout=12000); pg.wait_for_timeout(1500); pg.fill('#lc159 input', 'anna_b'); pg.click('#lc159 .go')
    pg.wait_for_selector('[data-lc186-go]', timeout=120000); t0 = time.time(); pg.click('[data-lc186-go]'); pg.wait_for_function(SHOWN, timeout=20000); took = time.time() - t0
    s4.send('Emulation.setCPUThrottlingRate', {'rate': 4}); pg.wait_for_timeout(2500)
    out('W1 the schedule is there at once [within 8 s, says there is no need to wait, two things to do, no lock]', [took < 8, 'have to wait' in pg.inner_text('[data-lc145-wait]').replace('\u2019', "'").replace("don't ", ''), pg.eval_on_selector_all('[data-lc145-wait] a', 'x=>x.map(a=>a.getAttribute("href"))'), pg.evaluate("document.querySelectorAll('.lc140-locked').length")])
    pg.screenshot(path=SHOTS + '/r9136-wait.png'); top(pg); out('W2 a finger scrolls the schedule while the games are read', swipe(pg) > 100)
    pg.evaluate("window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']})"); pg.wait_for_timeout(8000); print('longtasks', pg.evaluate("[__lt.length,Math.max(0,...__lt),(document.querySelector('[data-lc145-wait]')||{}).innerText]"))
    pg.evaluate("location.hash='#system'"); pg.wait_for_timeout(500)
    pg.evaluate("""(() => { const o = Engine.analyse; window.__an = 0; Engine.analyse = function () { window.__an++; return o.apply(this, arguments) } })()"""); pg.wait_for_timeout(3000); rest = pg.evaluate("__an")
    pg.evaluate("window.__iv=setInterval(()=>document.dispatchEvent(new Event('touchmove')),100)"); pg.wait_for_timeout(1500); b0 = pg.evaluate("__an"); pg.wait_for_timeout(3000); held = pg.evaluate("__an") - b0; pg.evaluate("clearInterval(__iv)"); pg.wait_for_timeout(3500); after = pg.evaluate("__an") - b0 - held
    print('positions', rest, held, after); out('W5 the analysis rests while a finger moves, and goes on after it [before, during, after]', [rest > 0, held <= 1, after > 0])
    for h, n in (('#openings', 'W3 the opening course'), ('#themes', 'W4 the puzzles')):
        pg.evaluate("location.hash='#system'"); pg.wait_for_timeout(2500)
        if not pg.query_selector('[data-lc145-wait] a[href="%s"]' % h): out(n + ' (box gone: all games read)', pg.evaluate("location.hash='%s';1" % h))
        else: pg.evaluate("document.querySelector('[data-lc145-wait] a[href=\"%s\"]').click()" % h)
        pg.wait_for_timeout(5000); top(pg); y = swipe(pg); print(n, pg.evaluate("[location.hash, document.body.scrollHeight, !!document.querySelector('[data-lc186-bar]'), document.querySelectorAll('.board-b72b1').length, document.querySelector('#view').innerText.slice(0,500)]"))
        out(n + ' [opens, a finger scrolls it, the way back to the schedule on top]', [pg.evaluate("location.hash") == h, y > 100, pg.evaluate("!!document.querySelector('[data-lc186-bar] a[href=\"#system\"]')")]); pg.screenshot(path='/tmp/r9136-%s.png' % h[1:])
    c.close()
    br.close()
