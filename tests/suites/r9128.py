# r9128 (9.127.0, LC166): messages on the phone, also when the app is closed. Real Chromium and real Stockfish; the browser's push service, Supabase
# and Chess.com are stand-ins (the encryption and the texts: node tests/push.test.mjs; the database: python3 tests/lc166_sql.test.py).
#  A. The question comes under the first finished review: one tap, the browser asks once, the server gets the address, a first message goes out.
#  B. "Not now" waits a week and stops after three times; a refusal in the browser is the end of it.
#  C. As long as the server has no key pair nothing shows.
#  D. Account: two switches that say what is on; both off = the address is gone from the server too. The owner has one switch.
#  E. An iPhone in Safari: first the Home Screen app. In the installed app the question is on Home; the older local note stays quiet.
#  F. A changed chess name reaches the server by itself; nothing is sent twice a day.
import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9125.py')).read().split('\nwith sync_playwright() as p:')[0])
KEY = 'B' + 'P' * 86
P6 = {'pub': {'ok': True, 'key': KEY}, 'calls': [], 'own': False}
def sb6(r):
    u = r.request.url
    try: a = _json.loads(r.request.post_data or '{}')
    except Exception: a = {}
    H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
    J6 = lambda o: r.fulfill(status=200, content_type='application/json', headers=H, body=_json.dumps(o))
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers=H, body='')
    if '/functions/v1/push/hello' in u: P6['calls'].append(['hello', a]); return J6({'ok': True, 'sent': True})
    if '/rest/v1/rpc/lc166_' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; P6['calls'].append([fn, a]); q = a.get('p') or {}
        if fn == 'lc166_pub': return J6(P6['pub'])
        if fn == 'lc166_sub': return J6({'ok': True, 'owner': P6['own'], 'username': q.get('username', ''), 'games': bool(q.get('games')), 'messages': bool(q.get('messages'))})
        return J6({'ok': True})
    return sb4(r)
FAKE = """(() => {
  const L = () => JSON.parse(localStorage.getItem('t-push') || '{"perm":"default","answer":"granted","asked":0,"made":0,"sub":null,"shown":[]}'), S = o => localStorage.setItem('t-push', JSON.stringify(o));
  class Sub { constructor(o) { this.endpoint = o.ep; this.options = { applicationServerKey: new Uint8Array(o.key).buffer }; }
    toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'BKey', auth: 'secret' } }; }
    unsubscribe() { const o = L(); o.sub = null; S(o); return Promise.resolve(true); } }
  const pm = { getSubscription: () => Promise.resolve(L().sub ? new Sub(L().sub) : null),
    subscribe: x => { const o = L(), k = x.applicationServerKey; if (!x.userVisibleOnly || !(k instanceof Uint8Array) || k.length !== 65) return Promise.reject(new Error('bad options'));
      o.made++; o.sub = { ep: 'https://fcm.googleapis.com/fcm/send/t' + o.made, key: [...k] }; S(o); return Promise.resolve(new Sub(o.sub)); } };
  const reg = { pushManager: pm, showNotification: (t, o) => { const l = L(); l.shown.push(t); S(l); return Promise.resolve(); }, update: () => Promise.resolve(), addEventListener() {}, active: {} };
  Object.defineProperty(navigator.serviceWorker, 'ready', { configurable: true, get: () => Promise.resolve(reg) });
  Object.defineProperty(Notification, 'permission', { configurable: true, get: () => L().perm });
  Notification.requestPermission = () => { const o = L(); o.asked++; o.perm = o.answer; S(o); return Promise.resolve(o.perm); };
  window.__push = L; })();"""
IOS = "delete window.PushManager; delete window.Notification;"
UA_IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
ALONE = "(() => { const m = window.matchMedia.bind(window); window.matchMedia = q => /standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m(q) })();"
names = lambda: [x[0] for x in P6['calls']]
last = lambda fn: ([x[1] for x in P6['calls'] if x[0] == fn] or [None])[-1]
PANEL = "const v = document.querySelector('#view'), s = document.createElement('section'); s.className = 'panel pad lc162'; s.setAttribute('data-lc162', ''); s.innerHTML = '<p>Your review is ready</p><h2>One move decided this game</h2>'; document.querySelectorAll('[data-lc162]').forEach(x => x.remove()); v.appendChild(s);"
ASK = "document.querySelector('[data-lc166-ask]')"

with sync_playwright() as p:
    br = p.chromium.launch()
    def app(tag, hash_, pre='', w=390, h=844, wait=3000, ua=None, init=FAKE, name='tester', chess=games9):
        kw = dict(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700)
        if ua: kw['user_agent'] = ua
        c = br.new_context(**kw); c.route('**/*', route); c.add_init_script(script=INIT); c.add_init_script(script=init); c.add_init_script(script=SHUT)
        pg = c.new_page(); watch(pg, 'r9128-' + tag); pg.route(SB + '/**', sb6); pg.route('https://api.chess.com/**', chess)
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate(SEED9.replace("'tester'", "'%s'" % name)); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
        if pre: pg.evaluate(pre)
        pg.goto(BASE + '/app.html?lc153=0' + hash_); pg.wait_for_timeout(wait); return c, pg
    none = lambda r: r.fulfill(status=404, headers={'access-control-allow-origin': '*'}, body='{}')

    # ---------- A. a real review, then the question ----------
    c, pg = app('ask', '#trim', FREE, wait=2500)
    try: pg.wait_for_function(ASK + " && LC162._t.state().mode === 'done'", timeout=90000)
    except Exception: print('no question', _js(pg, "[LC162._t.state().mode, LC166._t.due()]"))
    out('A1 the question comes right after the result, not before [its place, two buttons, the browser is not asked yet, overflow]', _js(pg, "[document.querySelector('[data-lc162]').nextElementSibling === " + ASK + ", " + ASK + ".querySelectorAll('.btn').length, window.__push().asked, document.documentElement.scrollWidth - innerWidth]"))
    pg.evaluate(ASK + ".scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/r9128_ask.png')
    pg.locator('[data-lc166=on]').click(); pg.wait_for_timeout(1500); s = last('lc166_sub') or {}
    out('A2 one tap [the browser asked once, the address with its keys, whose games, both on, a first message]', [pg.evaluate("window.__push().asked"), (s.get('p') or {}).get('endpoint'), [bool((s.get('p') or {}).get(k)) for k in ('p256dh', 'auth', 'tz')], [(s.get('p') or {}).get(k) for k in ('site', 'username', 'games', 'messages')], bool(s.get('p_device')), names().count('hello')])
    out('A3 what the person sees', pg.evaluate("document.querySelector('.lc166-done').innerText.trim()")); c.close()

    # ---------- B. no is no ----------
    c, pg = app('no', '#trim', FREE, wait=2500, name='nobody', chess=none); pg.evaluate(PANEL)
    pg.wait_for_function(ASK, timeout=9000); pg.locator('[data-lc166=no]').click(); pg.wait_for_timeout(300); r = [pg.evaluate("!" + ASK)]
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(700); pg.evaluate(PANEL); pg.wait_for_timeout(2500); r.append(pg.evaluate("!" + ASK))
    pg.evaluate("localStorage.setItem('lc166', JSON.stringify({ no: 1, noAt: Date.now() - 8 * 864e5 })); location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(700); pg.evaluate(PANEL); pg.wait_for_timeout(2500); r.append(pg.evaluate("!!" + ASK))
    pg.evaluate("localStorage.setItem('lc166', JSON.stringify({ no: 3, noAt: Date.now() - 80 * 864e5 }))"); r.append(pg.evaluate("LC166._t.due()"))
    out('B1 "Not now" [gone, not again today, again after a week, never after three times]', r)
    pg.evaluate("localStorage.removeItem('lc166'); localStorage.setItem('t-push', JSON.stringify({ perm: 'default', answer: 'denied', asked: 0, made: 0, sub: null, shown: [] })); location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#trim'"); pg.wait_for_timeout(700); pg.evaluate(PANEL)
    pg.wait_for_function(ASK, timeout=9000); k = names().count('lc166_sub'); pg.locator('[data-lc166=on]').click(); pg.wait_for_timeout(900)
    out('B2 the browser says no [the card goes, nothing is sent, no more question]', [pg.evaluate("!" + ASK), names().count('lc166_sub') - k, pg.evaluate("LC166._t.due()")]); c.close()

    # ---------- C. not ready on the server ----------
    P6['pub'] = {'ok': False, 'error': 'not_ready'}
    c, pg = app('notready', '#trim', FREE, wait=2500, name='nobody', chess=none); pg.evaluate(PANEL); pg.wait_for_timeout(2500); a = pg.evaluate("!!" + ASK); pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(1500)
    out('C1 no key pair yet: nothing shows [question, account]', [a, pg.evaluate("!!document.querySelector('[data-lc166-acc]')")]); c.close(); P6['pub'] = {'ok': True, 'key': KEY}

    # ---------- D. Account ----------
    del P6['calls'][:]
    c, pg = app('acc', '#account', FREE, name='nobody', chess=none); SW = "[...document.querySelectorAll('[data-lc166-k]')].map(x => x.getAttribute('data-lc166-k') + ':' + x.checked)"
    pg.wait_for_selector('.lc166-sw', timeout=15000, state='attached'); unfold(pg); a = pg.evaluate(SW); pg.locator('.lc166-sw').nth(1).click(); pg.wait_for_timeout(1500); s = last('lc166_sub') or {'p': {}}
    out('D1 the switches [off at first; one tap on "Messages from Kyenzo" asks the browser and switches only that one on]', [a, pg.evaluate("window.__push().asked"), [s['p'].get('games'), s['p'].get('messages')], pg.evaluate(SW)])
    pg.evaluate("document.querySelector('[data-lc166-acc]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/r9128_account.png')
    pg.locator('.lc166-sw').nth(0).click(); pg.wait_for_timeout(900); s = last('lc166_sub'); b = [[s['p'].get('games'), s['p'].get('messages')], pg.evaluate("window.__push().asked")]
    pg.locator('.lc166-sw').nth(0).click(); pg.wait_for_timeout(700); pg.locator('.lc166-sw').nth(1).click(); pg.wait_for_timeout(900)
    out('D2 the games on too [the server knows, no second question of the browser], then both off [the address is gone here and there]', [b, last('lc166_off') and (last('lc166_off') or {}).get('p_endpoint'), pg.evaluate("window.__push().sub"), pg.evaluate("LC166.on()"), pg.evaluate(SW)]); c.close()
    P6['own'] = True
    c, pg = app('owner', '#home', FREE, name='nobody', chess=none); pg.evaluate("LC49.owner = () => true; location.hash = '#account'"); pg.wait_for_timeout(1500); unfold(pg)
    out('D3 the owner [one switch: when a player writes; no question under a review]', [pg.evaluate(SW), pg.evaluate("document.querySelector('.lc166-sw b').innerText"), pg.evaluate("LC166._t.due()")]); c.close(); P6['own'] = False

    # ---------- E. iPhone and the installed app ----------
    c, pg = app('iphone', '#trim', FREE, wait=2500, ua=UA_IP, init=IOS, name='nobody', chess=none); pg.evaluate(PANEL); pg.wait_for_function(ASK, timeout=9000); a = pg.evaluate(ASK + ".querySelector('.btn').innerText"); 
    # the suite's own SHUT closes every sheet again, so an observer notes that the two steps came
    pg.evaluate("(() => { window.__two = false; new MutationObserver(() => { const s = document.querySelector('.lc107-steps'); if (s && /Add to Home Screen/.test(s.textContent)) window.__two = true; }).observe(document.body, { childList: true, subtree: true }); })()")
    pg.locator('[data-lc166=install]').click()
    try: pg.wait_for_function("window.__two", timeout=4000)
    except Exception: pass
    b = pg.evaluate("window.__two"); pg.evaluate("location.hash = '#account'"); pg.wait_for_timeout(1500)
    out('E1 an iPhone in Safari [the button, the two steps, Account says it too]', [a, b, pg.evaluate("!!document.querySelector('[data-lc166-acc]')")]); c.close()
    c, pg = app('home', '#home', FREE + "; localStorage.setItem('lc119-t', '1')", init=FAKE + ALONE)
    # Home may still draw itself again on a slow computer (LC148 asks again after every paint, so does this)
    ASKH = "(() => { let b = document.querySelector('[data-lc148-home]'); if (!b) { b = document.createElement('div'); b.setAttribute('data-lc148-home', ''); document.querySelector('#view').prepend(b) } LC166.askHome(b) })()"
    for _ in range(20):
        pg.evaluate(ASKH); pg.wait_for_timeout(350); n2 = pg.evaluate("document.querySelectorAll('[data-lc148-home] [data-lc166-ask]').length")
        if n2: break
    pg.evaluate(ASKH); pg.wait_for_timeout(500)
    out('E2 the installed app asks on Home, once', max(n2, pg.evaluate("document.querySelectorAll('[data-lc166-ask]').length")))
    pg.evaluate("(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); const o = JSON.parse(localStorage.getItem('t-push') || '{}'); localStorage.setItem('t-push', JSON.stringify(Object.assign({ asked: 0, made: 0, sub: null, shown: [], answer: 'granted' }, o, { perm: 'granted' }))) })()")
    pg.evaluate("LC148.notify('You lost', 'why')"); pg.wait_for_timeout(300); a = pg.evaluate("window.__push().shown.length"); pg.evaluate("localStorage.setItem('lc166', JSON.stringify({ on: true })); LC148.notify('You lost', 'why')"); pg.wait_for_timeout(300)
    out('E3 the older local note [without the server messages: shown; with them: quiet]', [a, pg.evaluate("window.__push().shown.length")]); c.close()

    # ---------- F. the server follows the person ----------
    c, pg = app('sync', '#home', FREE + "; localStorage.setItem('lc166', JSON.stringify({ on: true, at: Date.now(), ep: 'https://fcm.googleapis.com/fcm/send/t1', name: 'tester', uid: ((JSON.parse(localStorage.getItem('lc26-auth') || '{}')).email || '') })); localStorage.setItem('t-push', JSON.stringify({ perm: 'granted', answer: 'granted', asked: 0, made: 1, shown: [], sub: { ep: 'https://fcm.googleapis.com/fcm/send/t1', key: [1] } }))")
    del P6['calls'][:]; pg.evaluate("LC166.sync()"); pg.wait_for_timeout(500); a = names().count('lc166_sub')
    pg.evaluate("Elo.acct = s => s === 'chesscom' ? { user: 'student_two' } : null; LC166.sync()"); pg.wait_for_timeout(700)
    out('F1 nothing changed: nothing sent; another chess name: the server hears it [0, the name]', [a, ((last('lc166_sub') or {}).get('p') or {}).get('username')]); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_ABORTED' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
