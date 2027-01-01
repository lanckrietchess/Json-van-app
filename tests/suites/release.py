# release (9.32.0, then 9.31.0, 9.30.0, 9.29.0 and 9.28.0 before): the cache fix, the landing page install, the live address, the owner switch and the Studio additions.
# Runs against app.html (the app) and index.html (the landing page), the way they are deployed.
import re as _re
APP = 'http://127.0.0.1:8765/app.html'
LAND = 'http://127.0.0.1:8765/index.html'
_src = open(REPO + '/app.html', encoding='utf-8').read()
_land = open(REPO + '/index.html', encoding='utf-8').read()
_man = open(REPO + '/manifest.webmanifest', encoding='utf-8').read()
_reset = open(REPO + '/reset.html', encoding='utf-8').read()
# static checks: one version, the live address, no v17
out('versions [CONFIG.version, assetVersion, sw, version.json]', [_re.search(r'const CONFIG=\{version:"([^"]+)"', _src).group(1), _re.search(r'assetVersion:"([^"]+)"', _src).group(1), _re.search(r'serviceWorker:"(sw\.js\?v=[^"]+)"', _src).group(1), open(REPO + '/version.json').read().strip()])
out('old address left in app/landing/stripe defaults', [_src.count('https://lanckrietchess-app.vercel.app'), _land.count('lanckrietchess-app.vercel.app'), open(REPO + '/functions/stripe/stripe.js').read().count("DEFAULT_ORIGIN = 'https://lanckrietchesstrainerhub.vercel.app'")])
out('landing [launch links, manifest link, install buttons]', [_land.count('Launch the app'), bool(_re.search(r'<link rel="manifest" href="/manifest\.webmanifest\?v=9\.\d+\.\d+">', _land)), _land.count('data-install href="/app.html?install=1"')])
out('manifest [id, start_url, scope]', [_re.search(r'"id": "([^"]+)"', _man).group(1), _re.search(r'"start_url": "([^"]+)"', _man).group(1), _re.search(r'"scope": "([^"]+)"', _man).group(1)])
_t = _re.search(r'var TARGET = (.+);', _reset).group(1)   # 9.129.0: the address the page was opened on, ours or the Vercel one
out('reset target', [x in _t for x in ('"https://lanckrietchess.com"', '"https://lanckrietchesstrainerhub.vercel.app"', '"/app.html?fresh=')])
import json as _json, subprocess as _sp
_al = _json.load(open(REPO + '/.well-known/assetlinks.json', encoding='utf-8'))
out('assetlinks [relation, package]', [_al[0]['relation'][0], _al[0]['target']['package_name']])
for _t in ['tests/sw.test.js', 'tests/sw.test.mjs', 'tests/stripe.test.mjs']:
    _r = _sp.run(['node', _t], cwd=REPO, capture_output=True, text=True, timeout=120)
    out('node ' + _t, (_r.stdout.strip().splitlines() or ['no output'])[-1] + ('' if _r.returncode == 0 else ' (exit ' + str(_r.returncode) + ')'))
_src += open(REPO + '/owner.js', encoding='utf-8').read()   # 9.143.0: the Studio is in owner.js
out('studio [silence default, auto subtitles button]', [_re.search(r'thr:-45,minSil:([.\d]+),', _src).group(1), 'id:"lc33-auto",text:autoState.busy?"Stop writing subtitles":"Write captions"' in _src])
with sync_playwright() as p:
    br = p.chromium.launch()
    # 1. the landing page: one click opens the browser's own install prompt
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'landing')
    pg.goto(LAND); pg.wait_for_timeout(600)
    pg.evaluate("""() => { window.__prompted = 0; const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted++; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }""")
    pg.click('.hero [data-install]'); pg.wait_for_timeout(300)
    out('landing install click [prompted, still on landing, 9.105.0: the "Open the app?" question]', [pg.evaluate('window.__prompted'), pg.url.endswith('/index.html'), pg.evaluate("(document.querySelector('#lc140-ask h3') || {}).textContent || ''")])
    out('landing phone [overflow-x]', pg.evaluate('Math.max(0, document.documentElement.scrollWidth - window.innerWidth)'))
    c.close()
    # 9.47.0: without a prompt (iPhone, or Chrome before it offers one) the button shows the browser's own install steps on the landing page
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'landing2')
    pg.add_init_script("delete window.onbeforeinstallprompt; Object.defineProperty(window, 'onbeforeinstallprompt', { value: undefined, configurable: true }); delete window.onbeforeinstallprompt;")
    docs = []; pg.on('request', lambda r: docs.append(r.url.replace('http://127.0.0.1:8765', '')) if r.resource_type == 'document' else None)
    pg.goto(LAND); pg.wait_for_timeout(400)
    pg.click('.hero [data-install]'); pg.wait_for_timeout(1500)
    out('no prompt available [no new page, steps sheet open, steps, use-in-browser link]', [len(docs), pg.evaluate("(() => { const o = document.getElementById('ins-ov'); return [!!o && !o.hidden, document.querySelectorAll('#ins-body .ins-steps li').length, !!document.querySelector('[data-ins-web]')]; })()")])
    c.close()
    # 2. the app: version, live address, service worker
    c = mkctx(br, 1280, 900); pg = c.new_page(); watch(pg, 'app')
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate("caches.open('lc-shell-9.25.0').then(c => c.put('app.html', new Response('OLD BUILD')))")   # what a 9.25.0 install has on the phone
    pg.goto(APP + '#home'); pg.wait_for_timeout(1500)
    out('app [CONFIG.version, footer shows, SiteURL production]', pg.evaluate("[CONFIG.version, (document.body.innerText.match(new RegExp('v' + CONFIG.version.replace(/\\./g, '\\\\.') + '|v17\\\\.0\\\\.0')) || [''])[0], SiteURL.production()]"))
    out('preview check [live, old live, per-commit link, localhost]', pg.evaluate("['lanckrietchesstrainerhub.vercel.app','lanckrietchess-app.vercel.app','json-van-app-git-x-lanckrietchess.vercel.app','127.0.0.1'].map(h => LC52._t.isPreviewHost(h))"))
    pg.wait_for_function("navigator.serviceWorker.controller !== null || navigator.serviceWorker.getRegistration().then(r => r && r.active)", timeout=20000)
    pg.wait_for_timeout(1500)
    pg.reload(); pg.wait_for_timeout(2500)
    out('service worker [script, controls the page, caches]', pg.evaluate("Promise.all([navigator.serviceWorker.getRegistration().then(r => r && r.active ? r.active.scriptURL.replace(location.origin, '') : ''), !!navigator.serviceWorker.controller, caches.keys()]).then(a => [a[0], a[1], a[2].sort()])"))
    out('old 9.25.0 shell cache deleted', pg.evaluate("caches.keys().then(k => k.indexOf('lc-shell-9.25.0') < 0)"))
    out('network-first: the page is the newest build', pg.evaluate("document.documentElement.outerHTML.indexOf('OLD BUILD') < 0 && CONFIG.version"))
    # 3. the owner signs in: admin mode, the mode switcher bottom right
    pg.evaluate("localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))")
    pg.reload(); pg.wait_for_timeout(2500)
    out('owner [owner account, admin on, switcher, label]', pg.evaluate("[LC49.ownerAccount(), LC49.active(), !!document.getElementById('lc49-float'), (document.getElementById('lc49-float') || {}).textContent || '']"))
    c.close()
    br.close()

# 4. Auto English subtitles: the REAL autoSubs code from app.html, a real recorded clip with sound, and a stand-in speech service
#    that only accepts an audio TRACK (never the microphone) and answers with two sentences while the clip plays.
_i = _src.index('  const autoState={busy:false,stop:null};'); _j = _src.index('  /* ---------- timing helpers: captions on the edited timeline')
_auto = _src[_i:_j]
_k = _src.index('  function chunk(lines,maxWords){'); _chunk = _src[_k:_src.index('  /* ---------- captions from the script', _k)]
with sync_playwright() as p:
    br = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    c = mkctx(br, 800, 600); pg = c.new_page(); watch(pg, 'subs')
    pg.goto('http://127.0.0.1:8765/version.json')
    res = pg.evaluate("""async ([auto, chunkSrc]) => {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d');
      const ac = new AudioContext(); const osc = ac.createOscillator(); const d = ac.createMediaStreamDestination(); osc.connect(d); osc.start();
      const st = new MediaStream(cv.captureStream(15).getVideoTracks().concat(d.stream.getAudioTracks()));
      const mr = new MediaRecorder(st); const parts = []; mr.ondataavailable = e => parts.push(e.data);
      const iv = setInterval(() => { g.fillStyle = '#' + Math.floor(Math.random() * 4095).toString(16).padStart(3, '0'); g.fillRect(0, 0, 64, 64); }, 60);
      mr.start(); await new Promise(r => setTimeout(r, 3200)); mr.stop(); await new Promise(r => mr.onstop = r); clearInterval(iv); osc.stop();
      const blob = new Blob(parts, { type: 'video/webm' });
      const log = { gotTrack: false, mic: false, local: null };
      class FakeSR { static async available(o) { return 'available'; } static async install() { return true; }
        start(track) { if (!(track instanceof MediaStreamTrack)) { log.mic = true; throw new Error('mic'); } log.gotTrack = track.kind; log.local = this.processLocally === true;
          const say = (i, txt, at) => setTimeout(() => { const r = [{ transcript: txt }]; r.isFinal = false; this.onresult({ resultIndex: i, results: Object.assign([], { [i]: r, length: i + 1 }) });
            setTimeout(() => { const f = [{ transcript: txt }]; f.isFinal = true; this.onresult({ resultIndex: i, results: Object.assign([], { [i]: f, length: i + 1 }) }); }, 600); }, at);
          say(0, 'Every move starts with the opponent', 300); say(1, 'what did their last move change on the board today', 1500); }
        stop() { setTimeout(() => this.onend && this.onend(), 50); } }
      const SRC = () => FakeSR, clean = t => String(t || '').split(' ').filter(Boolean).join(' ').trim();
      const h = (tag, props) => { const e = document.createElement(tag); Object.keys(props || {}).forEach(k => { if (k === 'style') Object.assign(e.style, props.style); else e[k] = props[k]; }); return e; };
      const mod = new Function('SRC', 'clean', 'h', 'S', 'biasChess', chunkSrc + auto + '; return { autoSubs, trackSupport, autoState };')(SRC, clean, h, () => ({ capWords: 8 }), () => {});
      const t = { id: 1, url: URL.createObjectURL(blob), durationMs: 3200 };
      const ticks = []; const r = await mod.autoSubs(t, (cur, dur) => ticks.push(cur), 'sr', { noWhisper: true });   /* 9.92: exact and Whisper come first; this check is the speech-service path */
      return { ok: r.ok, local: r.local, n: r.lines && r.lines.length, lines: r.lines, log, ticks: ticks.length, busyAfter: mod.autoState.busy, videosLeft: document.querySelectorAll('video').length, support: mod.trackSupport() };
    }""", [_auto, _chunk])
    out('auto subtitles [ok, on device, captions, track not mic, busy after, players left]', [res['ok'], res['local'], res['n'], [res['log']['gotTrack'], res['log']['mic']], res['busyAfter'], res['videosLeft']])
    out('auto subtitles [first two lines, max 8 words, inside the clip]', [[l['t'] for l in res['lines']][:2], max(len(l['t'].split()) for l in res['lines']), all(0 <= l['s'] < l['e'] <= 4.5 for l in res['lines'])])
    c.close(); br.close()

# 5. (9.28.0) value first: connect -> review -> email -> MSPC -> Library; Library buttons; review badges; LC80 without the leak question; owner tiers
import json as _json2
_FX = _json2.load(open(FIX + '/chesscom.json', encoding='utf-8'))
def _cc(route):
    u = route.request.url.split('?')[0]
    b = _FX['archives'] if '/kyenzotest/games/archives' in u else _FX['month'] if '/kyenzotest/games/2026/11' in u else _FX['stats'] if u.endswith('/kyenzotest/stats') else _FX['profile'] if u.endswith('/player/kyenzotest') else None
    if b is None: return route.fulfill(status=404, body='{}', content_type='application/json')
    route.fulfill(status=200, body=_json2.dumps(b), content_type='application/json', headers={'access-control-allow-origin': '*'})
def _fresh(br):   # a brand-new device: no saved state at all
    c = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    c.route('**/*', route); c.route('https://api.chess.com/**', _cc)
    # 9.109.0: these checks cover the older first-run road (LC30 / LC80 / LC53); Kyenzo's DM road (LC140) has its own suites (r9105, r9109)
    c.add_init_script(script="try { localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } })) } catch (e) {}")
    return c
def _sheets(pg): return pg.evaluate("[...document.querySelectorAll('.sheet-wrap')].map(s => s.innerText.split('\\n').filter(Boolean)[0] || '')")
def _close(pg, keep=''):
    pg.evaluate("(k) => { [...document.querySelectorAll('.sheet-wrap')].forEach(w => { if (k && w.querySelector(k)) return; const b = w.querySelector('[data-close]:not([data-lc53-later])'); if (b) b.click(); else w.remove(); }); }", keep); pg.wait_for_timeout(400)
_LEAK = 'What costs you the most games?'
out('static [leak question in the first-run steps, rating box is the fallback]', [_src.count('<h3>What costs you the most games?</h3>'), '<summary class="small muted">No Chess.com or Lichess account?</summary>' in _src])
with sync_playwright() as p:
    br = p.chromium.launch()
    # A. connect Chess.com on the first-run screen: rating found by itself, no email ask before the first review
    c = _fresh(br); pg = c.new_page(); watch(pg, 'connect'); seen = []
    pg.goto(APP); pg.wait_for_selector('.lc30-ask-box', timeout=20000)
    pg.click('.lc30-ask-box button:has-text("YouTube")'); pg.click('.lc30-ask-box button:has-text("Continue")'); pg.wait_for_timeout(800)
    pg.fill('#lc30-u-chesscom', 'kyenzotest'); pg.locator('form[data-conn="chesscom"] button[type=submit]').click(); pg.wait_for_timeout(4500)
    seen.append(pg.evaluate("document.body.innerText"))
    out('connect [username, rating fetched, email asked before review, save box on the first card]', pg.evaluate("[App.profile.chess_com_username, App.profile.elo, !!document.querySelector('.lc53-ask'), !!document.querySelector('.lc42-save')]"))
    _close(pg); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(600); pg.evaluate("location.hash = '#trim'")
    # 9.125.0: the newest game loads and reviews itself (a placeholder text in the move list had switched this off); the list folds away
    pg.wait_for_selector('#lc39-lib [data-lc53-act]', state='attached', timeout=20000)
    pg.wait_for_function("(Store.get('lc53', {}) || {}).reviews >= 1", timeout=90000); pg.wait_for_timeout(2000)
    out('newest game [reviewed by itself, onboarded, the report right under the moves, before the coach]', pg.evaluate("[(Store.get('lc53', {}) || {}).reviews, App.onboarded, (r => !!r && r.getBoundingClientRect().top < document.getElementById('coach').getBoundingClientRect().top)(document.getElementById('an-report'))]"))
    _close(pg); pg.evaluate("(() => { const l = document.querySelector('#lc39-lib'); if (l.classList.contains('lc71-col')) l.querySelector('[data-lc71-lib]').click(); })()"); pg.wait_for_timeout(400)
    out('library rows [count, buttons]', pg.evaluate("(() => { const r = [...document.querySelectorAll('#lc39-lib [data-lc39-game]')]; return [r.length, [...r[0].querySelectorAll('[data-lc53-act]')].map(b => b.textContent).join(' / ') + (r[0].querySelector('.lc39-gt') ? ' + old label' : '')]; })()"))
    out('library phone [overflow-x]', pg.evaluate('Math.max(0, document.documentElement.scrollWidth - window.innerWidth)'))
    pg.locator('#lc39-lib .lc53-row .lc53-info').nth(1).click(); pg.wait_for_timeout(4000)
    out('a tap on the row [game on the board, a review started]', pg.evaluate("[document.querySelectorAll('#an-moves .mv').length > 5, (Store.get('lc53', {}) || {}).reviews || 0]"))
    _close(pg)
    pg.evaluate("(() => { const l = document.querySelector('#lc39-lib'); if (l && l.classList.contains('lc71-col')) l.querySelector('[data-lc71-lib]').click(); })()"); pg.wait_for_timeout(400)
    pg.locator('#lc39-lib [data-lc53-act="trim"]').first.click()
    pg.wait_for_function("(Store.get('lc53', {}) || {}).reviews >= 2", timeout=90000); pg.wait_for_timeout(2000)
    seen.append(pg.evaluate("document.body.innerText"))
    out('Review this game [reviewed without a click, onboarded, result scrolled into view]', pg.evaluate("[(Store.get('lc53', {}) || {}).reviews, App.onboarded, (r => !!r && r.getBoundingClientRect().top < window.innerHeight)(document.querySelector('section[data-lc162] h2'))]"))   # 9.125.0: the result stands right under the board (LC162)
    _close(pg)
    pg.evaluate("(() => { const m = [...document.querySelectorAll('#an-moves .mv')].filter(x => x.querySelector('.v6-k'))[3]; window.__mv = m ? m.textContent : ''; if (m) m.click(); })()"); pg.wait_for_timeout(700)
    out('review badge [one badge on the board, its kind matches the move]', pg.evaluate("(() => { const b = [...document.querySelectorAll('#an-board .lc53-badge')]; const now = document.querySelector('#an-moves .mv.is-now .v6-k'); return [b.length, !!(b[0] && now && b[0].className.indexOf((now.className.match(/v6-k-([a-z]+)/) || [])[1]) > 0)]; })()"))
    out('first-run questions seen on this road [rating box, leak question]', [any('Your chess right now' in t for t in seen), any(_LEAK in t for t in seen)])
    c.close()
    # B. a guest without an account: review -> email (after the lesson) -> signed in -> MSPC and the ? -> Library
    c = _fresh(br); pg = c.new_page(); watch(pg, 'guest')
    pg.goto(APP); pg.wait_for_selector('.lc30-ask-box', timeout=20000)
    pg.click('.lc30-ask-box button:has-text("YouTube")'); pg.click('.lc30-ask-box button:has-text("Continue")'); pg.wait_for_timeout(800)
    pg.locator('.lc30-ask-box button').filter(has_text='have a Chess.com').click(); pg.wait_for_timeout(2000)
    out('guest before the first review [email ask, sign-in hint]', pg.evaluate("[!!document.querySelector('.lc53-ask'), !!document.getElementById('lc40-nudge')]"))
    _close(pg); pg.evaluate("document.querySelector('[data-act=\"sample\"]').click()"); pg.wait_for_timeout(1200); pg.evaluate("document.querySelector('[data-act=\"review\"]').click()")
    pg.wait_for_function("(Store.get('lc53', {}) || {}).reviews >= 1", timeout=60000); pg.wait_for_timeout(2500)
    out('guest right after the review, on the lesson [email ask]', pg.evaluate("!!document.querySelector('.lc53-ask')"))
    _close(pg); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500); _close(pg, '.lc53-ask')
    for _i in range(20):   # a level-up or quest pop-up goes first: the person closes it, then the question comes
        if pg.query_selector('.lc53-ask'): break
        pg.wait_for_timeout(1500); _close(pg, '.lc53-ask')
    pg.wait_for_selector('.lc53-ask', timeout=30000)
    out('guest left the lesson [sheets open, ask text, Google, email form]', [len(_sheets(pg)), pg.evaluate("(document.querySelector('.lc53-ask .lc53-p') || {}).textContent"), pg.evaluate("!!document.querySelector('.lc53-ask [data-lc39-google]')"), pg.evaluate("!!document.querySelector('.lc53-ask form[data-lc39-mail]')")])
    pg.evaluate("Store.set('lc26-auth', { access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'newplayer@example.com' }); window.dispatchEvent(new Event('lc39-signed-in'))")
    pg.wait_for_timeout(1500); _close(pg, '.lc53-saved'); pg.wait_for_selector('[data-lc53-mspc]', timeout=40000)
    out('signed in [ask closed, message]', [not pg.evaluate("!!document.querySelector('.lc53-ask')"), pg.evaluate("document.querySelector('.lc53-saved .lc53-h').textContent + ' ' + document.querySelector('.lc53-saved .lc53-p').textContent")])
    pg.click('[data-lc53-mspc]'); pg.wait_for_timeout(2500)
    out('MSPC guide [route, the ? pulses]', pg.evaluate("[location.hash, !!document.querySelector('#view .lc29-q.lc53-pulse')]"))
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc29-listened', { detail: 'system' }))"); pg.wait_for_timeout(3500)
    out('after the ? [route, Game Library on the page]', pg.evaluate("[location.hash, !!document.getElementById('lc39-lib')]"))
    c.close()
    # C. the first-run questions (LC80), as an unfinished device sees them: accounts first, no leak question
    c = _fresh(br); pg = c.new_page(); watch(pg, 'lc80')
    pg.goto(APP); pg.wait_for_selector('.lc30-ask-box', timeout=20000)
    pg.click('.lc30-ask-box button:has-text("YouTube")'); pg.click('.lc30-ask-box button:has-text("Continue")'); pg.wait_for_timeout(600)
    pg.evaluate("document.querySelectorAll('.lc30-ask-box, .lc30-ask').forEach(x => x.remove()); App.onboarded = false; LC80.firstRun()"); pg.wait_for_timeout(800)
    welcome = pg.evaluate("(document.querySelector('.sheet-wrap') || {innerText: ''}).innerText.split('\\n').filter(Boolean)[0] || ''")
    pg.locator('.sheet-wrap button').filter(has_text='go').first.click(); pg.wait_for_selector('.lc80-onb [data-cc]', timeout=10000)
    first = pg.evaluate("[document.querySelector('.lc80-onb h3').textContent, document.querySelectorAll('.lc80-onb .lc80-dots span').length]")
    pg.fill('.lc80-onb [data-cc]', 'kyenzotest'); pg.wait_for_function("/1234/.test((document.querySelector('.lc80-onb [data-found]') || {}).textContent || '')", timeout=15000)
    found = pg.evaluate("document.querySelector('.lc80-onb [data-found]').textContent")
    pg.click('.lc80-onb [data-next]'); pg.wait_for_timeout(400)
    second = pg.evaluate("document.querySelector('.lc80-onb h3').textContent")
    pg.click('.lc80-onb [data-k="yes"]'); pg.click('.lc80-onb [data-next]'); pg.wait_for_timeout(800)
    out('LC80 [welcome, first step, steps, rating found, next step, done, elo, leak asked]', [welcome, first[0], first[1], found, second, pg.evaluate('App.onboarded'), pg.evaluate('App.profile.elo'), _LEAK in pg.evaluate('document.body.innerText')])
    c.close()
    # D. the owner: Test as Owner / Pro / Free, remembered on this device
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'owner')
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate("localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))")
    pg.goto(APP + '#home'); pg.wait_for_selector('#lc49-float', timeout=20000); _close(pg)
    pg.click('#lc49-float'); pg.wait_for_selector('#lc49-menu .lc53-tiers', timeout=5000)
    tiers = pg.evaluate("[...document.querySelectorAll('#lc49-menu [data-lc53-tier]')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : ''))")
    pg.click('#lc49-menu [data-lc53-tier="pro"]'); pg.wait_for_timeout(800)
    pro = pg.evaluate("[LC49.cur(), !!document.getElementById('lc49-float')]")
    pg2 = c.new_page(); watch(pg2, 'owner2'); pg2.goto(APP + '#home'); pg2.wait_for_timeout(6000)
    kept = pg2.evaluate("[LC49.cur(), !!document.getElementById('lc49-float')]")
    _close(pg2); pg2.click('#lc49-float'); pg2.wait_for_selector('#lc49-menu .lc53-tiers', timeout=5000); pg2.click('#lc49-menu [data-lc53-tier="free"]'); pg2.wait_for_timeout(600)
    free = pg2.evaluate("LC49.cur()")
    pg2.click('#lc49-float'); pg2.wait_for_selector('#lc49-menu .lc53-tiers', timeout=5000); pg2.click('#lc49-menu [data-lc53-tier="owner"]'); pg2.wait_for_timeout(600)
    out('owner tiers [buttons, Pro, kept on a new tab, Free, Owner again]', [tiers, pro, kept, free, pg2.evaluate("LC49.cur()")])
    pg2.click('#lc49-float'); pg2.wait_for_selector('#lc49-menu .lc53-tiers', timeout=5000); pg2.click('#lc49-menu [data-lc53-tier="pro"]'); pg2.wait_for_timeout(800)
    out('owner switcher in a POV view [reachable, not covered]', pg2.evaluate("(() => { const f = document.getElementById('lc49-float'); if (!f) return [false, false]; const r = f.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [true, !!(top && (top === f || f.contains(top)))]; })()"))
    c.close()
    br.close()

# 6. (9.28.0) Creator Studio: the record button is always on screen and records; settings fold away; scenes; subtitle placement
_SR = "(() => { const h = [...document.querySelectorAll('*')].find(e => e.shadowRoot && e.shadowRoot.getElementById('stage')); return h ? h.shadowRoot : null; })()"
def _st(pg, js): return pg.evaluate("(() => { const R = " + _SR + "; if (!R) return 'no studio'; " + js + " })()")
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    for w, hh, mob, tag in [(390, 844, True, 'phone'), (1280, 800, False, 'desktop')]:
        c = mkctx(br, w, hh, mob); c.grant_permissions(['camera', 'microphone'], origin='http://127.0.0.1:8765'); pg = c.new_page(); watch(pg, 'studio-' + tag)
        pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate("localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))")
        pg.goto(APP + '#studio'); pg.wait_for_function("!!(" + _SR + ")", timeout=30000); pg.wait_for_timeout(2500)
        pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())")
        _st(pg, "const b = [...R.querySelectorAll('*')].find(x => x.textContent.trim().startsWith('Short / Reel') && x.closest('button,[role=button]')); if (b) b.closest('button,[role=button]').click(); return 1"); pg.wait_for_timeout(1200)
        pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(400)   # the page scrolled: the Studio header is out of sight, the button is not
        pg.evaluate("document.querySelectorAll('.toast').forEach(t => t.remove())")
        out('studio ' + tag + ' record button [label, height, inside the screen, nothing on top]', _st(pg, "const b = R.getElementById('lc54-rec'); if (!b) return 'none'; const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [b.textContent, Math.round(r.height), r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, !!top && top.shadowRoot === R]"))
        out('studio ' + tag + ' settings [folded by default, opens, folds again]', [_st(pg, "return R.getElementById('stage').parentNode.parentNode.classList.contains('lc54-min')"),
            (_st(pg, "R.getElementById('lc54-set').click(); return 1") and _st(pg, "const c = R.getElementById('stage').parentNode.parentNode; return !c.classList.contains('lc54-min') && R.querySelector('.stage-tools').getClientRects().length > 0 && R.getElementById('lc54-subs').getClientRects().length > 0")),
            (_st(pg, "R.getElementById('lc54-set').click(); return 1") and _st(pg, "return R.querySelector('.stage-tools').getClientRects().length === 0"))])
        if tag == 'phone':
            _st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(6000)
            rec = _st(pg, "return [R.getElementById('lc54-rec').textContent, R.getElementById('lc54-time').textContent !== '00:00', R.getElementById('lc54-pause').hidden]")
            _st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(4000)
            out('studio recording [while recording: Stop, timer runs, pause shown], [after: Record, Export shown, takes]', [rec, _st(pg, "return [R.getElementById('lc54-rec').textContent, !R.getElementById('lc54-export').hidden]")])
            out('studio scenes [saved, board off, loaded back]', pg.evaluate("(() => { const S = window.LanckrietStudio.lc54; S.save('Board and camera'); const before = S.scenes().map(s => s.name); const R = " + _SR + "; const cb = R.getElementById('lt-board'); cb.click(); const off = !cb.checked; S.load('Board and camera'); return [before, off, R.getElementById('lt-board').checked]; })()"))
            out('studio subtitles [position, size saved for Render edit]', _st(pg, "const r = R.getElementById('lc54-capy'); r.value = '30'; r.dispatchEvent(new Event('input')); const s = R.getElementById('lc54-caps'); s.value = 'l'; s.dispatchEvent(new Event('change')); const c = window.LanckrietStudio.lc33.settings(); return [c.capY, c.capSize]"))
            pg.screenshot(path=SHOTS + '/studio-phone.png')
        c.close()
    br.close()
bad = [e for e in errs if 'PAGEERROR' in e]
print('ERRORS', len(bad)); [print(' ', e[:300]) for e in bad][:8]
