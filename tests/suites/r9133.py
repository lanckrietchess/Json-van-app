# r9133 (9.130.0, LC184): the log-in of a workspace, who gets the tool, who may look in, and Google's way back on the own domain. Real Chromium; Supabase is a stand-in.
# A: a new visitor from /creators: the log-in card, nothing over it, a wrong and a right password, the workspace, the menu, the password is kept nowhere.
# B: a player without a workspace. C: the owner gives access, copies the invite, stops it. D: a partner lets Lanckriet Chess in. E: /connect/<platform>. F: phone.
import json as _json, os as _os, re as _re
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
AS = lambda m: "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: '%s' }))" % m
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
NEW = "localStorage.clear(); localStorage.setItem('lc-hub-v2', JSON.stringify({ onboarded: false }))"
WS, W2 = '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'
CALLS = []; WHO = {'admin': False, 'ws': []}; SET = {}; PEOPLE = []
def J(r, o, s=200): return r.fulfill(status=s, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url
    try: args = _json.loads(r.request.post_data or '{}')
    except Exception: args = {}
    if '/auth/v1/token' in u:
        CALLS.append(['password', args])
        if args.get('password') == 'good-one': return J(r, {'access_token': 'tok', 'refresh_token': 'ref', 'expires_in': 3600, 'user': {'email': args['email']}})
        return J(r, {'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'}, 400)
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'smm_bootstrap': return J(r, {'ok': True, 'admin': WHO['admin'], 'business': bool(WHO['ws']), 'workspaces': WHO['ws'], 'private': 1 if WHO['admin'] else 0})
        if fn == 'smm_state': return J(r, {'ok': True, 'role': 'owner', 'workspace': dict(WHO['ws'][0], settings=SET), 'accounts': [], 'ai': {'has_key': False}, 'automations': {}, 'stages': [{'n': i, 'name': 's%d' % i, 'timer_minutes': 1440} for i in range(1, 7)], 'abtests': [], 'goals': [], 'counts': {}})
        if fn == 'smm_access_list': return J(r, {'ok': True, 'people': PEOPLE})
        if fn == 'smm_access_set':
            e = args['p_email'].strip().lower()
            if '@' not in e: return J(r, {'ok': False, 'error': 'email'})
            x = next((q for q in PEOPLE if q['email'] == e), None)
            if not x: x = {'email': e, 'name': args['p_name'], 'how': 'given', 'signed_up': False, 'workspace': False, 'open': False, 'accounts': []}; PEOPLE.append(x)
            x['active'] = args['p_on']; return J(r, {'ok': True, 'email': e, 'on': args['p_on']})
        if fn == 'smm_support_access': SET['support_access'] = args['p_on']; return J(r, {'ok': True, 'on': args['p_on']})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': WHO['admin'], 'email': 'x', 'name': 'K'})
        if fn.startswith('smm_'): return J(r, {'ok': True, 'leads': [], 'counts': {}, 'members': []})
        return J(r, {'ok': False, 'error': 'stub'})
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre, w=1280, h=900, wait=3500):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9133-' + tag); pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(pre); pg.goto(url); pg.wait_for_timeout(wait); return c, pg
def last(n):
    x = [c[1] for c in CALLS if c[0] == n]; return x[-1] if x else None
GATE = "(document.querySelector('[data-lc122-gate]') || { getAttribute: () => '' }).getAttribute('data-lc122-gate')"
TOP = "(() => { const b = document.querySelector('[data-lc122-login] input[name=email]'); if (!b) return 'none'; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === b ? 'free' : (e && e.className) })()"
PARTNER = [{'id': W2, 'name': 'Chess club Ostend', 'kind': 'partner', 'role': 'owner'}]
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- A: a new visitor logs in ----------
    c, pg = fresh(br, 'login', BASE + '/creators.html', NEW, 390, 844, 1500)
    out('A1 the makers page has a way in', pg.evaluate("[...document.querySelectorAll('header a')].map(a => [a.textContent, a.getAttribute('href')])[1]"))
    pg.click('header a[href="/app.html#smm"]'); pg.wait_for_selector('[data-lc122-login]', timeout=20000); pg.wait_for_timeout(2500)
    out('A2 the log-in card [Google and a password, nothing over it, still on its page, no sideways scroll]', pg.evaluate("[!!document.querySelector('[data-lc122-gate=in] [data-lc39-google]'), %s, location.hash, %s, document.querySelectorAll('.sheet-wrap').length]" % (TOP, OVER)))
    pg.fill('[data-lc122-login] input[name=email]', 'Review@Lanckrietchess.com'); pg.fill('[data-lc122-login] input[name=password]', 'wrong'); pg.click('[data-lc122-login] button[type=submit]'); pg.wait_for_timeout(900)
    out('A3 a wrong password [plain words, the box is empty again, not signed in]', pg.evaluate("[/do not go together/.test(document.querySelector('[data-lc122-loginmsg]').textContent), document.querySelector('[data-lc122-login] input[name=password]').value, !!localStorage.getItem('lc26-auth')]"))
    WHO.update(admin=False, ws=PARTNER)
    pg.fill('[data-lc122-login] input[name=password]', 'good-one'); pg.click('[data-lc122-login] button[type=submit]'); pg.wait_for_selector('.lc122-groups', timeout=20000); pg.wait_for_timeout(2600)
    out('A4 the right one opens the workspace [the address in small letters, the page, the name of this device]', [last('password')['email'], pg.evaluate("[location.hash, localStorage.getItem('lc122-tool'), document.querySelectorAll('.lc122-ws').length]")])
    out('A5 the password is kept nowhere', pg.evaluate("JSON.stringify(Object.assign({}, localStorage)).indexOf('good-one') < 0 && JSON.stringify(Object.assign({}, sessionStorage)).indexOf('good-one') < 0"))
    out('A6 no mail question over the work', pg.evaluate("document.querySelectorAll('.lc39-mailsheet, .sheet-wrap').length"))
    out('A7 the Business menu holds this tool, and only this tool', pg.evaluate("(() => { try { const N = Nav5._t; return [!!document.querySelector('[data-n5=biz]'), N.items(N.BIZ).map(i => i.href).join()] } catch (e) { return String(e) } })()"))
    pg.reload(); pg.wait_for_selector('.lc122-groups', timeout=20000); pg.wait_for_timeout(800)
    out('A8 after a reload still in', pg.evaluate("[location.hash, !!document.querySelector('.lc122-groups'), !document.querySelector('[data-lc122-gate]')]"))
    c.close()
    # ---------- B: a player without a workspace ----------
    CALLS.clear(); WHO.update(admin=False, ws=[])
    c, pg = fresh(br, 'player', APP + '#smm', OLD + ';' + AS('player@x.be'))
    out('B1 a player [no manager, the reason with the address, the way to ask]', pg.evaluate("[%s, /player@x.be/.test(document.querySelector('[data-lc122-gate]').textContent), !!document.querySelector('[data-lc122-gate] a[href=\"/creators\"]'), document.querySelectorAll('.lc122-groups').length]" % GATE))
    c.close()
    # ---------- C: the owner gives the tool ----------
    CALLS.clear(); WHO.update(admin=True, ws=[{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]); PEOPLE[:] = [{'email': 'anna@club.be', 'name': 'Anna’s school', 'how': 'partner', 'active': True, 'signed_up': True, 'workspace': True, 'open': True, 'accounts': ['instagram', 'youtube'], 'lets_you_in': False}]
    c, pg = fresh(br, 'owner', APP + '#smm', OLD + ';' + AS('lanckrietchess@gmail.com') + "; localStorage.setItem('lc122-tab', 'accounts')", 390, 844, 4500); pg.evaluate(CLOSE)
    pg.wait_for_selector('[data-lc122-acl]', timeout=15000); pg.wait_for_timeout(700)
    out('C1 the list [a partner has it by himself, what is connected, no sideways scroll]', pg.evaluate("[document.querySelectorAll('[data-lc122-aclrow]').length, /Anna’s school[\\s\\S]*workspace open · Instagram, YouTube/.test(document.querySelector('[data-lc122-acl]').textContent), %s]" % OVER))
    pg.fill('[data-lc122-aclform] input[name=name]', 'Bob Peters'); pg.fill('[data-lc122-aclform] input[name=email]', 'bob@club.be'); pg.click('[data-lc122-aclform] button'); pg.wait_for_timeout(1200)
    out('C2 given [address and name to the server, in the list]', [last('smm_access_set'), pg.evaluate("/bob@club.be · has not signed in yet/.test(document.querySelector('[data-lc122-acl]').textContent)")])
    pg.evaluate("window.copyText = async t => { window.__c = t; return true }; try { copyText = window.copyText } catch (e) {}; document.querySelector('[data-lc122-aclrow=\"bob@club.be\"] [data-lc122-aclcopy]').click()"); pg.wait_for_timeout(500)
    out('C3 the invite [the first name, the address of the page, the e-mail to use]', pg.evaluate("[/^Hi Bob,/.test(window.__c || ''), /https:\\/\\/[^ ]+\\/app\\.html#smm/.test(window.__c || ''), /bob@club\\.be/.test(window.__c || '')]"))
    pg.evaluate("window.__ask = ''; window.confirm = m => { window.__ask = m; return true }; document.querySelector('[data-lc122-aclstop=\"bob@club.be\"]').click()"); pg.wait_for_timeout(1000)
    out('C4 stop [asked first, off in the list, can be switched on again]', [pg.evaluate("/Nothing in it is lost/.test(window.__ask)"), last('smm_access_set').get('p_on'), pg.evaluate("[/access is off/.test(document.querySelector('[data-lc122-aclrow=\"bob@club.be\"]').textContent), !!document.querySelector('[data-lc122-aclon=\"bob@club.be\"]')]")])
    out('C5 the owner has no switch for himself', pg.evaluate("document.querySelectorAll('[data-lc122-support]').length"))
    c.close()
    # ---------- G: back from the login window of Instagram, YouTube or TikTok ----------
    WHO.update(admin=True, ws=[{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}])
    c, pg = fresh(br, 'back', APP + '#smm?connected=instagram', OLD + ';' + AS('lanckrietchess@gmail.com') + "; localStorage.setItem('lc122-tab', 'inbox')", 390, 844, 4500); pg.wait_for_selector('[data-lc122-conn]', timeout=15000)
    out('G1 connected [the accounts of the manager, not Home; what comes next; a clean address]', pg.evaluate("[!!document.querySelector('.lc122-groups'), document.querySelector('[data-lc122-group=g-set]').getAttribute('aria-selected'), /^Instagram is connected\\. New messages come in/.test(document.querySelector('[data-lc122-conn]').innerText), location.hash]"))
    pg.click('[data-lc122-connx]'); pg.wait_for_timeout(300); a = pg.evaluate("document.querySelectorAll('[data-lc122-conn]').length"); pg.goto(BASE + '/version.json'); pg.goto(APP + '#smm?error=The%20login%20link%20was%20older%20than%2015%20minutes.&p=youtube'); pg.wait_for_selector('[data-lc122-conn]', timeout=20000); pg.wait_for_timeout(5000)
    out('G2 read and gone; refused [YouTube, the reason, it stays on the page]', [a, pg.evaluate("document.querySelector('[data-lc122-conn] span').innerText")])
    c.close()
    WHO.update(admin=False, ws=[])
    c, pg = fresh(br, 'chip', APP + '#smm', OLD + "; localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL01', at: Date.now() }))", 390, 844, 4500)
    a = pg.evaluate("[document.querySelectorAll('#lc129-chip').length, LC88.work('smm'), LC88.work('studio'), LC88.work('trim'), LC88.work('system')]")
    out('G3 no chat button of Kyenzo on a page where somebody works [smm; studio yes, trim and the schedule no]', a); c.close()
    # ---------- D: a partner lets Lanckriet Chess in ----------
    CALLS.clear(); SET.clear(); WHO.update(admin=False, ws=PARTNER)
    c, pg = fresh(br, 'partner', APP + '#smm', OLD + ';' + AS('anna@club.be') + "; localStorage.setItem('lc122-tab', 'accounts')", 390, 844, 4000); pg.wait_for_selector('[data-lc122-support]', timeout=15000)
    out('D1 a partner [only you, switched off at first, no list of others]', pg.evaluate("[/Only you\\./.test(document.querySelector('[data-lc122-support]').textContent), document.querySelector('[data-lc122-supportsw]').checked, document.querySelectorAll('[data-lc122-acl]').length]"))
    pg.click('[data-lc122-supportsw]'); pg.wait_for_timeout(900)
    out('D2 lets him in [to the server, and it says so]', [last('smm_support_access'), pg.evaluate("[document.querySelector('[data-lc122-supportsw]').checked, /You, and Lanckriet Chess/.test(document.querySelector('[data-lc122-support]').textContent)]")])
    c.close()
    # ---------- E: the way back from Google on the own domain ----------
    c = mkctx(br, 390, 844, True); pg = c.new_page(); SEEN = []
    pg.route(SB + '/**', lambda r: (SEEN.append(r.request.url), r.fulfill(status=200, content_type='text/html', body='<p>back</p>'))[1])
    pg.goto(BASE + '/connect.html'); pg.wait_for_timeout(300)
    src = pg.evaluate("fetch('/connect.html').then(r => r.text())") if '/app.html' not in pg.url else c.request.get(BASE + '/connect.html').text()
    def go(path):
        SEEN.clear(); q = c.new_page(); q.route(SB + '/**', lambda r: (SEEN.append(r.request.url), r.fulfill(status=200, content_type='text/html', body='<p>back</p>'))[1])
        q.route(BASE + '/connect/**', lambda r: r.fulfill(status=200, content_type='text/html', body=src)); q.goto(BASE + path); q.wait_for_timeout(700); u = next((x for x in SEEN if '/functions/v1/social/smm/callback/' in x), q.url.replace(BASE, '')); q.close(); return u.replace(SB, '')
    out('E1 /connect/youtube [the answer goes on to the function, as it came]', go('/connect/youtube?state=w.youtube.1.2.ab&code=4%2F0Ab-c_d&scope=a%20b'))
    out('E2 refused at Google, or another platform', [go('/connect/youtube?error=access_denied&state=x'), go('/connect/tiktok?code=1&state=2').split('?')[0]])
    out('E3 without an answer, or an unknown name: the workspace', [go('/connect/youtube'), go('/connect/evil?code=1')])
    out('E4 the page asks nothing from anywhere else', len(_re.findall(r'(?:src|href)="https?://', src)))
    c.close(); br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
