# r9126 (9.126.0): real Chromium, Supabase, Google and the Arena stubbed.
#  G. Google from Instagram / TikTok / Facebook: the button is there, says which browser it opens, and opens this page in Safari / Chrome with
#     ?signin=1 (New Year offer, DM road); nothing happened = the screen with the link; in the real browser Google opens by itself, the DM
#     thread, the name and the source are kept, the review waits for the sign-in and goes on after it (also when Google does not open).
#  M. The sign-in mail is refused (no own mail server): the message points to Google, the reason goes to the owner without the address.
#  D. "Delete my account": the word, what is kept, success (server, then everything on the device), a failing step, an older server, a guest,
#     the owner.
#  O. The owner: deletion requests on #consents (two taps), the reminder names withdrawals, deletions and club requests.
#  L. The live-stream bar goes away when the server does not know it; the carousel maker offers no voice-over.
#  E. Nothing is promised or sold that is not there: an empty Review Vault is not for sale, the Kids page and the grown-ups corner do not
#     promise an e-mail report while no mail service is connected.
import json as _json
from urllib.parse import urlparse as _up, parse_qs as _pq
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
UA_IG_I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21F90 Instagram 334.0.0.42.95 (iPhone15,2; iOS 17_5; nl_BE; nl; scale=3.00; 1179x2556; 607841734)'
UA_TT_A = 'Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.6422.165 Mobile Safari/537.36 trill_350003 musical_ly_35 BytedanceWebview'
UA_FB_16 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/20G75 [FBAN/FBIOS;FBAV/467.0.0.42.105;FBDV/iPhone12,1;FBSV/16.6]'
NAV = "window.__navs = []; window.__lcNav = (u) => window.__navs.push(u);"
NEW = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"
OLD = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: true, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"
SESS = lambda tok, em: "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: '%s', refresh_token: '', exp: Date.now() + 36e5, email: '%s' }))" % (tok, em)
CFG140 = lambda on: "localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: %s, entry: 'app', gate: 'off' } }))" % ('true' if on else 'false')
CALLS = []
S = {'google': 'ok', 'otp': None, 'arena': True, 'del': {'ok': True}, 'login': {'ok': True}, 'req': [], 'clubs': []}
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.', 'at': '2026-12-24T09:00:00Z'}]
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''; tok = ((r.request.headers.get('authorization') or '').split(' ') + [''])[1]
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/auth/v1/authorize' in u:
        q = _pq(_up(u).query); CALLS.append(['authorize', q.get('redirect_to', [''])[0], q.get('provider', [''])[0]])
        if S['google'] != 'ok': return r.fulfill(status=204, body='')
        return r.fulfill(status=200, content_type='text/html', body='<title>Google</title><script>setTimeout(function(){location.replace(%s)},300)</script>' % _json.dumps(q['redirect_to'][0] + '#access_token=newtok&refresh_token=rt&expires_in=3600&token_type=bearer'))
    if '/auth/v1/user' in u: return J(r, {'email': 'player@example.com', 'id': 'u1'})
    if '/auth/v1/otp' in u:
        CALLS.append(['otp', args]); return J(r, *(S['otp'] or [{}, 200]))
    if '/functions/v1/arena' in u:
        a = args.get('action'); CALLS.append(['arena:' + str(a), args])
        if a == 'account_delete': return J(r, {'ok': True, 'deleted': 3} if S['arena'] else {'ok': False, 'httpStatus': 400, 'reason': 'unknown_action'})
        if a in ('watch_ping', 'pred_list', 'ce_board'): return J(r, {'ok': False, 'httpStatus': 400, 'reason': 'unknown_action'})
        return J(r, {'ok': False, 'reason': 'stub'})
    if '/functions/v1/stripe/pricing' in u: return J(r, {'ok': True, 'monthly': 3900, 'tranche': 1, 'yearly': [19950, 29925, 35910, 39900], 'base': 39900, 'left': [100, 100, 100]})
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, dict(args, _tok=tok)])
        own = tok == 'owner-token'
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': own, 'email': 'owner@example.com' if own else 'player@example.com'})
        if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off'})
        if fn == 'lc155_state': return J(r, {'ok': True, 'now': '2026-12-24T09:30:00Z', 'signed_in': tok == 'newtok', 'after': None, 'founding_left': 100, 'extra': [], 'counts': {},
            'offer': {'why': 'ok' if tok == 'newtok' else 'sign_in', 'newyear': True, 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 999, 'ends_at': '2027-01-10T23:00:00Z', 'trial_ok': True, 'trial_days': 7}, 'gw': {'on': False}})
        if fn == 'lc136_session': return J(r, {'ok': True, 'token': args.get('p_token') or 'tokGENERAL26', 'made': True, 'source': args.get('p_source'), 'platform': '', 'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': False, 'claimed': False})
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Student', 'username': 'student_one', 'msgs': 4})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': WELCOME})
        if fn in ('lc94_step', 'lc139_reason', 'lc129_card', 'lc135_event', 'lc141_consent_set'): return J(r, {'ok': True})
        if fn == 'lc141_consent_get': return J(r, {'ok': True, 'saved': False})
        if fn == 'lc164_delete_me': return J(r, S['del'], 404 if S['del'].get('code') == 'PGRST202' else 200)
        if fn == 'lc36_delete_login': return J(r, S['login'])
        if fn == 'lc36_delete_member': return J(r, {'ok': True})
        if fn == 'lc36_admin_deletion_requests': return J(r, {'ok': True, 'rows': S['req']} if own else {'ok': False, 'error': 'forbidden'})
        if fn == 'lc36_admin_delete_by_email':
            S['req'] = [x for x in S['req'] if x['email'] != args.get('p_email')]; return J(r, {'ok': True})
        if fn == 'lc100_admin_withdrawals': return J(r, {'ok': True, 'rows': []})
        if fn == 'lc99_admin_consents': return J(r, {'ok': True, 'rows': []})
        if fn == 'rv_list': return J(r, {'ok': True, 'access': False, 'items': S.get('rv', [])})
        if fn == 'lc139_growth_extra': return J(r, {'ok': True, 'clubs': S['clubs']} if own else {'ok': False})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def chesscom(r):
    CALLS.append(['chesscom', r.request.url]); return r.fulfill(status=404, headers={'access-control-allow-origin': '*'}, content_type='application/json', body='{}')
def ctx(br, tag, ua=None, w=390, h=844, nav=False):
    kw = dict(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700, device_scale_factor=1)
    if ua: kw['user_agent'] = ua
    c = br.new_context(**kw); c.route('**/*', route); c.route(SB + '/**', sb); c.route('https://api.chess.com/**', chesscom); c.route('https://lichess.org/**', lambda r: r.fulfill(status=404, headers={'access-control-allow-origin': '*'}, body='{}'))
    if nav: c.add_init_script(script=NAV)
    c.add_init_script(script=INIT); pg = c.new_page(); watch(pg, 'r9126-' + tag); pg.on('dialog', lambda d: d.accept())
    return c, pg
def start(pg, pre, url, wait=3500, until='load'):
    pg.goto(BASE + '/version.json')
    for x in pre: pg.evaluate(x)
    pg.goto(url, wait_until=until); pg.wait_for_timeout(wait)
n = lambda name: len([x for x in CALLS if x[0] == name])
args_of = lambda name: [x[1] for x in CALLS if x[0] == name]
def click(pg, sel, ms=500): pg.evaluate("(s => { const b = document.querySelector(s); if (b) b.click(); })(%s)" % _json.dumps(sel)); pg.wait_for_timeout(ms)
def wait(pg, js, ms=20000):   # a busy computer needs longer than a fixed pause
    try: pg.wait_for_function(js, timeout=ms)
    except Exception: pass
GOOGLE = "document.querySelector('#view [data-lc39-google]')"
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
TXT = lambda sel: "((e) => e ? e.innerText.replace(/\\s+/g, ' ').trim() : '')(document.querySelector(%s))" % _json.dumps(sel)
GB = "(() => { const g = [...document.querySelectorAll('[data-lc39-google]')].filter(x => x.getClientRects().length)[0]; if (!g) return null; const s = getComputedStyle(g, '::after'); return [getComputedStyle(g).display !== 'none', s.content.replace(/\" \"/g, ''), g.scrollWidth <= g.clientWidth + 1, document.documentElement.scrollWidth <= innerWidth]; })()"
LAST = "(window.__navs.filter(u => /signin=1/.test(u)).pop() || '')"
CLEAN = "[...document.querySelectorAll('.sheet-wrap')].forEach(w => w.remove()); undefined"

with sync_playwright() as p:
    br = p.chromium.launch()
    # ---- G. Google from inside Instagram
    c, pg = ctx(br, 'ig-ny', UA_IG_I, nav=True)
    start(pg, [NEW, CFG140(True)], APP + '?src=dm_ig#new-year', 5000)
    click(pg, '[data-lc155-signin]', 900)
    out('G1 Instagram, New Year offer, Sign in [the Google button is there, says it opens Safari, fits, no sideways scroll]', pg.evaluate(GB))
    click(pg, '.lc40-auth [data-lc39-google]', 300); url = pg.evaluate(LAST)
    out('G2 it opens Safari on the same page [scheme, source, signin, page]', [url.split('://')[0], 'src=dm_ig' in url, 'signin=1' in url, url.split('#')[-1]])
    pg.wait_for_timeout(2700)
    out('G3 nothing opened: the screen with the link [title, why, button, copy]', pg.evaluate("[document.getElementById('lc87-h').textContent, document.querySelector('#lc87 p b').textContent, document.getElementById('lc87-go').textContent, !!document.querySelector('[data-lc87-copy]')]"))
    click(pg, '#lc87 [data-lc87-x]', 200)
    click(pg, '.lc40-auth [data-lc39-google]', 200)
    pg.evaluate("Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); undefined"); pg.wait_for_timeout(300)
    pg.evaluate("Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); undefined"); pg.wait_for_timeout(2600)
    out('G4 Safari did open: no screen when they come back', pg.evaluate("!document.getElementById('lc87')"))
    c.close()
    real = url.replace('x-safari-', '')
    del CALLS[:]
    c, pg = ctx(br, 'safari-ny')
    start(pg, [NEW, CFG140(True)], real, 5500)
    out('G5 the real browser goes to Google by itself, once [calls, provider, back to the app]', [n('authorize')] + [[x[2], x[1].replace(BASE, '')] for x in CALLS if x[0] == 'authorize'][:1])
    out('G6 and lands on the offer, signed in [page, e-mail, own status, no signin in the address]', [pg.evaluate("location.hash"), pg.evaluate("JSON.parse(localStorage.getItem('lc26-auth') || '{}').email"), pg.evaluate(HAS('[data-lc155-signin]')) is False, 'signin' not in pg.url])
    c.close()

    # the DM road: the first review is done inside Instagram
    del CALLS[:]
    ONB = {'step': 'done', 'user': 'student_one', 'site': 'chesscom', 'g1': {'pgn': '[Event "Live"]\n[White "student_one"]\n[Black "other"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1', 'color': 'w'},
        'm': {'list': [{'fen': 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', 'no': 2, 'played': {'from': 'g2', 'to': 'g4', 'san': 'g4'}, 'bestUci': 'e2e4', 'bestSan': 'e4', 'loss': 9.9, 'oppUci': 'e7e5', 'k': 'C'}]}}
    INVITE = "localStorage.setItem('lc42-onb', JSON.stringify(%s)); " % _json.dumps(ONB) + "localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokSTUDENT26', at: Date.now(), via: 'lead', arrived: 1 })); localStorage.setItem('lc136-start', JSON.stringify({ v: 1, at: Date.now(), source: 'instagram', platform: 'instagram', token: 'tokSTUDENT26', kind: 'personal', ok: true, u: 'student_one', site: 'chesscom' }))"
    c, pg = ctx(br, 'ig-dm', UA_IG_I, nav=True)
    start(pg, [OLD, CFG140(True), INVITE], APP + '?src=inv&lc186=0#dm', 4000)     # 9.132.0: the end of the review without LC186 (the schedule and the first month come first now: r9135)
    pg.evaluate(CLEAN); pg.evaluate("openSheet({ title: 'Game done', html: LC140.oneStep() }); undefined"); pg.wait_for_timeout(500)
    out('G7 Instagram, the review is done [the Google button, the reason, a way on without it, nothing about an e-mail]', [pg.evaluate(GB), 'Google does not work inside Instagram, so this opens your own browser' in pg.evaluate(TXT('.sheet-wrap')), pg.evaluate(TXT('.sheet-wrap [data-lc140-todm]')), 'e-mail' not in pg.evaluate(TXT('.sheet-wrap'))])
    click(pg, '.sheet-wrap [data-lc39-google]', 300); dm = pg.evaluate(LAST).replace('x-safari-', ''); q = _pq(_up(dm).query)
    out('G8 the thread, the name and the source come along [inv, u, site, src, signin, no page]', [q.get(k, [''])[0] for k in ('inv', 'u', 'site', 'src', 'signin')] + [_up(dm).fragment])
    c.close()
    del CALLS[:]
    c, pg = ctx(br, 'safari-dm')
    pg.goto(BASE + '/version.json'); [pg.evaluate(x) for x in (NEW, CFG140(True))]
    pg.goto(dm); pg.wait_for_timeout(200)
    try: pg.wait_for_function("document.title === 'Google'", timeout=15000)
    except Exception: pass
    out('G9 before Google nothing else starts [Google open, no games asked]', [n('authorize'), len([x for x in CALLS[:next((i for i, x in enumerate(CALLS) if x[0] == 'authorize'), len(CALLS))] if x[0] == 'chesscom' and 'student_one' in x[1]])])
    pg.wait_for_url('**/app.html**', timeout=15000); pg.wait_for_timeout(9000)
    out('G10 after Google [signed in, the same thread, the review of this name starts, Google only once]', [pg.evaluate("JSON.parse(localStorage.getItem('lc26-auth') || '{}').email"), pg.evaluate("JSON.parse(localStorage.getItem('lc126-inv') || '{}').t"), any('student_one' in x[1] for x in CALLS if x[0] == 'chesscom'), n('authorize')])
    c.close()
    del CALLS[:]; S['google'] = 'no'
    c, pg = ctx(br, 'safari-nogoogle')
    start(pg, [NEW, CFG140(True)], dm, 14000, 'commit')
    out('G11 Google does not open: the review starts by itself after a few seconds [asked Google once, games asked]', [n('authorize'), any('student_one' in x[1] for x in CALLS if x[0] == 'chesscom')])
    c.close(); S['google'] = 'ok'
    del CALLS[:]
    c, pg = ctx(br, 'signed')
    start(pg, [OLD, CFG140(False), SESS('newtok', 'player@example.com')], APP + '?signin=1#upgrades', 3500)
    out('G12 already signed in: nothing happens [no Google, the page stays, clean address]', [n('authorize'), pg.evaluate("location.hash"), 'signin' not in pg.url])
    c.close()
    c, pg = ctx(br, 'tiktok', UA_TT_A, nav=True)
    start(pg, [OLD, CFG140(False)], APP + '#account', 3500); wait(pg, GOOGLE)
    out('G13 TikTok on Android, #account [the Google button says Chrome]', pg.evaluate(GB))
    click(pg, '#view [data-lc39-google]', 300)
    out('G14 it opens Chrome on the app [intent, package, signin, no page]', pg.evaluate("(u => [u.split('://')[0], /package=com\\.android\\.chrome/.test(u), /[?&]signin=1/.test(u.split('#Intent')[0]), u.split('#Intent')[0].split('#').length === 1])(%s)" % LAST))
    c.close()
    c, pg = ctx(br, 'fb16', UA_FB_16, nav=True)
    start(pg, [OLD, CFG140(False)], APP + '#account', 3500); wait(pg, GOOGLE)
    label = pg.evaluate(GB); click(pg, '#view [data-lc39-google]', 400)
    out('G15 Facebook on iOS 16 (no app link exists) [label, the screen at once, copy is the big button]', [label and label[1], pg.evaluate(TXT('#lc87-h')), pg.evaluate("document.getElementById('lc87-go').hasAttribute('data-lc87-copy')")])
    c.close()
    c, pg = ctx(br, 'chrome')
    start(pg, [OLD, CFG140(False)], APP + '#account', 3500); wait(pg, GOOGLE)
    out('G16 a normal browser [the button, no extra words]', pg.evaluate("(() => { const g = document.querySelector('#view [data-lc39-google]'); return [g.innerText.trim(), getComputedStyle(g, '::after').content]; })()"))

    # ---- M. the sign-in mail is refused
    del CALLS[:]
    pg.evaluate("LC40._t.openAuth(); undefined"); pg.wait_for_timeout(500)
    def mail(answer):
        S['otp'] = answer
        pg.evaluate("(() => { const f = document.querySelector('.lc40-auth form[data-lc39-mail]'); f.elements.email.value = 'player@example.com'; f.requestSubmit(); })(); undefined"); pg.wait_for_timeout(900)
        return pg.evaluate(TXT('.lc40-auth [data-lc39-gmsg]'))
    out('M1 refused, the address is not on the team', mail([{'code': 400, 'error_code': 'email_address_not_authorized', 'msg': 'Email address "player@example.com" cannot be used as it is not authorized'}, 400]))
    out('M2 the reason for the owner, without the address', [[x.get('p_kind'), x.get('p_code'), x.get('p_detail')] for x in args_of('lc139_reason')])
    out('M3 the hourly limit', [mail([{'code': 429, 'error_code': 'over_email_send_rate_limit', 'msg': 'email rate limit exceeded'}, 429])[:43], args_of('lc139_reason')[-1].get('p_code')])
    out('M4 the mail server failed', mail([{'code': 500, 'error_code': 'unexpected_failure', 'msg': 'Error sending magic link email'}, 500])[:43])
    out('M5 too many tries by this person', mail([{'code': 429, 'error_code': 'over_request_rate_limit', 'msg': 'Request rate limit reached'}, 429]))
    out('M6 sent', 'email' in mail([{}, 200]).lower())
    out('M7 words for the owner', pg.evaluate("[LC139._t.codeName('onboard', 'mail_not_sent'), LC139._t.codeName('onboard', 'mail_limit')]"))
    c.close()

    # ---- D. delete my account
    SEED = "localStorage.setItem('lc79-spar', JSON.stringify({ id: 'sp1', secret: 'x' }))"
    def openDel(pg):
        pg.evaluate(CLEAN); pg.evaluate("LC36.account.open(); undefined"); pg.wait_for_timeout(500)
    def goDel(pg, wait=1500):
        pg.evaluate("(() => { const w = document.querySelector('[data-lc36-delword]'); w.value = 'delete'; w.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-lc36-delgo]').click(); })(); undefined"); pg.wait_for_timeout(wait)
    del CALLS[:]
    c, pg = ctx(br, 'del')
    start(pg, [OLD, CFG140(False), SESS('newtok', 'player@example.com'), SEED], APP + '#account', 4000)
    pg.evaluate("LC36.account.reload = () => { window.__reloaded = 1 }; undefined")
    unfold(pg); out('D1 the panel on #account', 'Removes you from our servers and from this device' in pg.evaluate(TXT('[data-lc36-acct]')))
    openDel(pg); t = pg.evaluate(TXT('.sheet-wrap'))
    out('D2 the window [messages and Kids named, payment records kept, a subscription goes on, the way to stop it, the button is off]', ['your messages with Kyenzo in the app' in t, 'your child’s progress' in t, 'records of payments, licences and withdrawals' in t, 'Deleting your account does not stop it' in t, pg.evaluate(HAS('[data-lc36-sub]')), pg.evaluate("document.querySelector('[data-lc36-delgo]').disabled")])
    S['del'] = {'ok': False, 'error': 'server'}; goDel(pg)
    out('D3 one step fails [said so, nothing on the device removed, still signed in]', [pg.evaluate(TXT('[data-lc36-delmsg]')), pg.evaluate("!!localStorage.getItem('lc79-spar')"), pg.evaluate("!!localStorage.getItem('lc26-auth')")])
    S['del'] = {'ok': True}; del CALLS[:]
    pg.evaluate("new Promise(r => { const q = indexedDB.open('lc119-test', 1); q.onupgradeneeded = () => q.result.createObjectStore('x'); q.onsuccess = () => { q.result.close(); r(1) } })")
    goDel(pg, 4000)
    a = args_of('arena:account_delete')
    out('D5 everything [the game server first, then the database with the word and the device, signed in]', [len(a), a and a[0].get('confirm'), [[x.get('p_confirm'), bool(x.get('p_device')), x.get('_tok')] for x in args_of('lc164_delete_me')], n('lc79_sparring_forget'), [x[0] for x in CALLS if x[0] in ('arena:account_delete', 'lc164_delete_me')]])
    out('D6 the device is empty [no session, no game data, no stored games, reload]', [pg.evaluate("localStorage.getItem('lc26-auth')"), pg.evaluate("localStorage.getItem('lc79-spar')"), pg.evaluate("indexedDB.databases().then(l => l.filter(d => d.name === 'lc119-test').length)"), pg.evaluate("window.__reloaded")])
    c.close()
    S['del'] = {'code': 'PGRST202', 'message': 'Could not find the function'}; S['login'] = {'ok': True}; del CALLS[:]
    c, pg = ctx(br, 'del-old')
    start(pg, [OLD, CFG140(False), SESS('newtok', 'player@example.com')], APP + '#account', 3500)
    pg.evaluate("LC36.account.reload = () => { window.__reloaded = 1 }; undefined"); openDel(pg); goDel(pg, 3500)
    out('D4 the database does not have the new function yet [asked, then the older one, done]', [n('lc164_delete_me'), n('lc36_delete_login'), pg.evaluate("window.__reloaded")])
    c.close(); S['del'] = {'ok': True}
    del CALLS[:]
    c, pg = ctx(br, 'del-guest')
    start(pg, [OLD, CFG140(False)], APP + '#account', 3500); wait(pg, GOOGLE)
    pg.evaluate("LC36.account.reload = () => { window.__reloaded = 1 }; undefined"); openDel(pg); goDel(pg, 3500)
    out('D7 a guest [the data of this device, no login step]', [[bool(x.get('p_device')) for x in args_of('lc164_delete_me')], n('lc36_delete_login'), pg.evaluate("window.__reloaded")])
    c.close()
    del CALLS[:]
    c, pg = ctx(br, 'del-owner')
    start(pg, [OLD, CFG140(False), SESS('owner-token', 'owner@example.com')], APP + '#account', 5000)
    pg.evaluate("LC49.owner = () => true; LC36.account.reload = () => { window.__reloaded = 1 }; undefined")      # this page plays the owner (how the app knows his address: release and lc89)
    openDel(pg); goDel(pg)
    out('D8 the owner account [refused before anything is sent]', [pg.evaluate(TXT('[data-lc36-delmsg]')), n('arena:account_delete'), n('lc164_delete_me')])

    # ---- O. what waits for the owner
    pg.evaluate(CLEAN); S['req'] = [{'email': 'first@example.com', 'note': 'please', 'created_at': '2026-12-20T10:00:00Z', 'has_login': True}, {'email': 'second@example.com', 'note': '', 'created_at': '2026-11-01T10:00:00Z', 'has_login': False}]
    S['clubs'] = [{'id': 1, 'name': 'Coach One', 'club': 'Test Club', 'email': 'club@example.com', 'handled': False}, {'id': 2, 'name': 'Coach Two', 'club': 'Other Club', 'email': 'other@example.com', 'handled': True}]
    pg.evaluate("location.hash = '#consents'"); pg.wait_for_timeout(2500)
    out('O1 the requests on #consents [count, the late one is marked, no login said]', [pg.evaluate(TXT('[data-lc99-dl] h2')), pg.evaluate("document.querySelectorAll('[data-lc99-dl] .lc99-late').length"), 'no login with this e-mail' in pg.evaluate(TXT('[data-lc99-dl]'))])
    click(pg, "[data-dmail='first@example.com'] [data-lc99s=del]", 300)
    out('O2 the first tap only asks', [pg.evaluate(TXT("[data-dmail='first@example.com'] [data-lc99s=del]")), n('lc36_admin_delete_by_email')])
    click(pg, "[data-dmail='first@example.com'] [data-lc99s=del]", 1200)
    out('O3 the second tap deletes [who, gone from the list]', [[x.get('p_email') for x in args_of('lc36_admin_delete_by_email')], pg.evaluate("[...document.querySelectorAll('[data-dmail]')].map(x => x.getAttribute('data-dmail'))")])
    pg.evaluate("localStorage.removeItem('lc99-watch'); window.__said = []; const t0 = window.toast; window.toast = function (m) { window.__said.push(String(m)); return t0.apply(this, arguments) }; LC99._t.ownerWatch()"); pg.wait_for_timeout(1500)
    out('O4 the reminder names all of it', pg.evaluate("window.__said"))
    pg.evaluate("window.__said = []; LC99._t.ownerWatch()"); pg.wait_for_timeout(700)
    out('O5 at most twice a day', pg.evaluate("window.__said.length"))
    c.close()

    # ---- L. features without a server are not shown
    del CALLS[:]
    c, pg = ctx(br, 'live')
    start(pg, [OLD, CFG140(False)], APP + '#openings', 3500)
    pg.evaluate("(() => { const d = document.createElement('div'); d.innerHTML = '<div class=\"lc27-chat\" data-lc38-stream=\"st1\"><div class=\"lc27-msgs\"></div></div>'; document.querySelector('#view').appendChild(d); LC38.afterRender && LC38.afterRender('live'); })(); undefined"); pg.wait_for_timeout(1800)
    first = [x[0] for x in CALLS if x[0] in ('arena:watch_ping', 'arena:pred_list')]
    out('L1 the server does not know the live bar [asked, then the bar is gone]', [len(first) > 0, pg.evaluate(HAS('.lc38-bar'))])
    out('L2 the carousel maker [audio choices]', pg.evaluate("(() => { const s = document.documentElement.innerHTML; return [/\\[\"none\",\"No audio\"\\],\\[\"music\",\"Background music\"\\]\\]/.test(s), /\"AI voice-over\"\\]/.test(s)]; })()"))
    c.close()

    # ---- E. nothing is promised or sold that is not there
    c, pg = ctx(br, 'vault')
    start(pg, [OLD, CFG140(False), SESS('newtok', 'player@example.com')], APP + '#review-vault', 4000)
    v = pg.evaluate(TXT('[data-lc128-vault]'))
    out('E1 an empty Vault [no price, no pay button, says so, a way on, fits]', ['€' in v, pg.evaluate(HAS('[data-lc128="vault-buy"]')), 'The first reviews are being recorded' in v, pg.evaluate("(document.querySelector('[data-lc128-soon] a.btn') || {}).hash"), pg.evaluate("Math.max(0, document.documentElement.scrollWidth - innerWidth)")])
    pg.evaluate("location.hash = '#vip'"); pg.wait_for_timeout(1500)
    out('E2 VIP says it too', 'The Review Vault included as soon as it opens' in pg.evaluate(TXT('[data-lc128-vip]')))
    S['rv'] = [{'id': 1, 'category': 'Endgames', 'level': '1200-1600', 'title': 'A won rook ending', 'summary': '', 'has_video': True, 'has_game': True}]
    pg.evaluate("location.hash = '#review-vault'"); pg.wait_for_timeout(1500); v = pg.evaluate(TXT('[data-lc128-vault]'))
    out('E3 with a review in it [the price, the pay button waits for the box]', ['€60 for every review in the Vault' in v, pg.evaluate("document.querySelector('[data-lc128=\"vault-buy\"]').disabled")])
    pg.evaluate("location.hash = '#kids'"); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelector('[data-kgu]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("(() => { const q = document.querySelector('.k-lesson .k-text').innerText.match(/(\\d+) × (\\d+)/); document.querySelector('[data-kans]').value = String(q[1] * q[2]); document.querySelector('[data-kgate]').click(); })()"); pg.wait_for_timeout(900)
    k = pg.evaluate(TXT('.k-parent'))
    out('E4 the grown-ups corner [the week on the page, no promise of a mail every Sunday, says it is not on yet]', ['This week' in k, 'every Sunday' in k, 'not switched on yet' in k or 'numbers are at the top of this page' in k])
    c.close()
    c, pg = ctx(br, 'kidspage')
    pg.goto(BASE + '/kids.html'); pg.wait_for_timeout(1500); en = pg.evaluate("document.body.innerText")
    pg.select_option('select[aria-label="Language"], select', 'nl'); pg.wait_for_timeout(900); nl = pg.evaluate("document.body.innerText")
    out('E5 kids.html [no e-mail report or mailed code promised, the corner named, the same in Dutch, no sideways scroll]', [bool(__import__('re').search(r'An e-mail with|you get a mail', en)), 'Open the grown-ups corner in the app' in en, bool(__import__('re').search(r'Een e-mail met|krijg je een mail', nl)), 'Open het hoekje voor ouders' in nl, pg.evaluate("Math.max(0, document.documentElement.scrollWidth - innerWidth)")])
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_ABORTED' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
