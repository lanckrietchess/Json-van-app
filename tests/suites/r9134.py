# r9134 (9.131.0, LC185): their name in the link. Real Chromium and real Stockfish; Supabase and the chess sites are stand-ins.
# R: #review-link for the owner: ask, paste the answer, the site / rating / last lost game, the message, the move and the picture, copy, last links, the numbers.
# P: a partner makes links with his own code. V: a visitor. S: the conversation script in the Social Media Manager. L: /r/<name> and a plain link with a name.
# N: a new person opens a link with a name in it (and one that does not say which site). F: phone.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
LHTML = open(REPO + '/l.html', encoding='utf-8').read()
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
NEW = "localStorage.clear(); localStorage.setItem('lc-hub-v2', JSON.stringify({ onboarded: false }))"
AS = lambda m: "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: '%s' }))" % m
CLIP = "window.__clip = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip.push(t); return Promise.resolve() }, readText: () => Promise.resolve(window.__paste || '') } })"
WS = '11111111-1111-1111-1111-111111111111'
CALLS = []; WHO = {'admin': True, 'partner': None}; SCRIPT = {'on': True, 'ask_on': True, 'tried': 'And what have you already tried?', 'ask': 'What is your username?', 'named': 'Here it is: {app_link}', 'noname': 'No problem: {app_link}'}
NOW = int(time.time())
LOST = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1'
def pgn(w, b, res, moves): return '[Event "Live Chess"]\n[Site "Chess.com"]\n[White "%s"]\n[Black "%s"]\n[Result "%s"]\n\n%s' % (w, b, res, moves)
CC = [{'pgn': pgn('annab', 'opp1', '1-0', '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0'), 'white': {'username': 'annab', 'rating': 1240, 'result': 'win'}, 'black': {'username': 'opp1', 'rating': 1190, 'result': 'checkmated'}, 'time_class': 'rapid', 'end_time': NOW - 3600, 'rules': 'chess'},
      {'pgn': pgn('annab', 'opp2', '0-1', LOST), 'white': {'username': 'annab', 'rating': 1236, 'result': 'checkmated'}, 'black': {'username': 'opp2', 'rating': 1310, 'result': 'win'}, 'time_class': 'rapid', 'end_time': NOW - 86400 * 2, 'rules': 'chess'}]
def J(r, o, s=200): return r.fulfill(status=s, content_type='application/json', body=_json.dumps(o), headers={'Access-Control-Allow-Origin': '*'})
def chesscom(r):
    u = r.request.url.split('?')[0].lower()
    name = u.split('/player/')[1].split('/')[0] if '/player/' in u else ''
    if name not in ('annab', 'both_ann'): return J(r, {'code': 0, 'message': 'not found'}, 404)
    if u.endswith('/games/archives'): return J(r, {'archives': ['https://api.chess.com/pub/player/%s/games/2026/12' % name]})
    if '/games/2026/12' in u: return J(r, {'games': [dict(g, **{'white': dict(g['white'], username=name)}) for g in reversed(CC)]})      # the API lists the oldest first
    if u.endswith('/stats'): return J(r, {'chess_rapid': {'last': {'rating': 1240}}})
    return J(r, {'username': name, 'status': 'basic', 'last_online': NOW})
def lichess(r):
    u = r.request.url
    name = u.split('/user/')[1].split('?')[0].lower()
    if name not in ('lee_li', 'both_ann'): return J(r, {'error': 'Not found'}, 404)
    if '/api/games/user/' in u:
        t = (NOW - 600 if name == 'both_ann' else NOW - 7200) * 1000
        return r.fulfill(status=200, content_type='application/x-ndjson', headers={'Access-Control-Allow-Origin': '*'}, body=_json.dumps({'id': 'x', 'variant': 'standard', 'speed': 'blitz', 'createdAt': t, 'winner': 'black', 'pgn': pgn('Lee_Li', 'z', '0-1', LOST), 'players': {'white': {'user': {'name': name}, 'rating': 1500}, 'black': {'user': {'name': 'zed'}, 'rating': 1488}}}))
    return J(r, {'username': 'Lee_Li' if name == 'lee_li' else name, 'perfs': {'blitz': {'games': 90, 'rating': 1501}}})
def sb(r):
    u = r.request.url
    try: args = _json.loads(r.request.post_data or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': WHO['admin'], 'email': 'x', 'name': 'K'})
        if fn == 'lc151_me': return J(r, {'ok': True, 'partner': WHO['partner'], 'student_of': None})
        if fn == 'lc151_dashboard': return J(r, {'ok': True, 'partner': dict(WHO['partner'], share_pct=50, products=['pro'], active=True), 'totals': {}, 'links': [], 'students': [], 'ledger': [], 'payouts': [], 'months': []})
        if fn == 'lc109_people': return J(r, {'ok': True, 'code': args.get('p_code'), 'rows': [{'name': 'AnnaB', 'site': 'chesscom', 'clicks': 2, 'last': '2026-12-25 12:10'}]})
        if fn == 'lc185_report': return J(r, {'ok': True, 'days': 30, 'link': {'n': 8, 'seen': 6, 'plan': 3}, 'ask': {'n': 40, 'named': 12, 'seen': 10, 'plan': 1}})
        if fn == 'smm_bootstrap': return J(r, {'ok': True, 'admin': True, 'business': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}], 'private': 0})
        if fn == 'smm_state': return J(r, {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner', 'settings': {}}, 'accounts': [], 'ai': {'has_key': False}, 'automations': {}, 'stages': [{'n': i, 'name': 's%d' % i, 'timer_minutes': 1440} for i in range(1, 7)], 'abtests': [], 'goals': [], 'counts': {}})
        if fn == 'smm_script_get': return J(r, {'ok': True, 'script': SCRIPT, 'custom': {}, 'offer': 'x {app_link}', 'methods': []})
        if fn == 'smm_script_save':
            if 'named' in args['p'] and '{app_link}' not in args['p']['named']: return J(r, {'ok': False, 'error': 'needs_link'})
            return J(r, {'ok': True, 'script': SCRIPT})
        if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off'})
        if fn == 'lc136_session': return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': True, 'source': args.get('p_source'), 'platform': '', 'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': True, 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': True, 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it!', 'at': '2026-12-25T09:00:00Z'}]})
        if fn.startswith('smm_'): return J(r, {'ok': True, 'leads': [], 'counts': {}, 'members': [], 'openers': [], 'tests': []})
        return J(r, {'ok': True} if fn == 'lc94_step' else {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre, w=1280, h=900, wait=3500, until='load'):
    c = mkctx(br, w, h, w < 700); pg = c.new_page(); watch(pg, 'r9134-' + tag); pg.route(SB + '/**', sb); pg.route('https://api.chess.com/**', chesscom); pg.route('https://lichess.org/**', lichess)
    c.add_init_script(CLIP); pg.goto(BASE + '/version.json'); pg.evaluate(pre); pg.goto(url, wait_until=until); pg.wait_for_timeout(wait); return c, pg
steps = lambda: [c[1].get('p_step') for c in CALLS if c[0] == 'lc94_step']
OWN = OLD + ';' + AS('lanckrietchess@gmail.com') + "; localStorage.setItem('lc185', JSON.stringify({ tab: 'talk' }))"      # 9.132.0: the page opens on "The app does it all"; this suite tests the other way
FOUND = "(document.querySelector('[data-lc185-found]') || {}).innerText || ''"
MSG = "(document.querySelector('[data-lc185-msg]') || {}).value || ''"
def put(pg, v, sel='[data-lc185-who]', u=None): pg.fill('[data-lc185-form] input', v); pg.wait_for_function("(LC185._t.state().prof || {}).user && LC185._t.state().u.toLowerCase() === '%s'" % (u or v).lower(), timeout=20000); pg.wait_for_selector(sel, timeout=20000); pg.wait_for_timeout(300)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- R: the owner makes a link ----------
    c, pg = fresh(br, 'own', APP + '#review-link', OWN); pg.wait_for_selector('[data-lc185-form]', timeout=20000); pg.wait_for_timeout(1500)
    out('R1 the page [one title, the question, no message yet, no chat button, no quest banner, no sideways scroll]', pg.evaluate("[document.querySelector('.lc185-page h1').textContent, /Chess.com or Lichess username/.test(document.querySelector('.lc185-ask').textContent), document.querySelectorAll('[data-lc185-send]').length, document.querySelectorAll('#lc129-chip').length, !!(document.querySelector('.lc88:not([hidden])')), %s]" % OVER))
    pg.click('[data-lc185-copy=ask]'); pg.wait_for_timeout(200); out('R2 the question is copied', pg.evaluate("__clip.pop() === LC185._t.ASK"))
    out('R3 the numbers and who opened', pg.evaluate("document.querySelector('[data-lc185-rep]').innerText"))
    put(pg, 'sure! my username is annab', u='annab')
    out('R4 the whole sentence is fine [who, the last lost game]', pg.evaluate("[document.querySelector('[data-lc185-who]').innerText.trim(), document.querySelector('[data-lc185-game]').innerText.replace(/: .*?,/, ': <day>,')]"))
    a = pg.evaluate(MSG); out('R5 a message at once [their game, the short link]', [a.startswith('Got it! I see you lost to a 1310 on ') or 'I looked at your last lost game' in a, a.endswith('https://lanckrietchess.com/r/annab')])
    pg.wait_for_selector('.lc185-pic img', timeout=90000); a = pg.evaluate(MSG); b = pg.evaluate("LC185._t.state().m")
    out('R6 Stockfish finds the move [in the message, a losing move of that game, the better move is not given away]', [('On move %d you played %s, and that is where it went wrong. Do you see the better move?' % (b['no'], b['san'])) in a, b['san'] in ('Nxe5', 'Nxf7', 'Rf1', 'Be2'), pg.evaluate("(() => { const s = LC185._t.state(); return !/better: |bestSan/.test(document.querySelector('.lc185-page').innerHTML) })()")])
    out('R7 the picture of the position [a PNG, wide enough, save]', pg.evaluate("(() => { const i = document.querySelector('.lc185-pic img'); return [i.src.slice(0, 22), i.naturalWidth, i.naturalHeight, document.querySelector('.lc185-pic a[download]').getAttribute('download').replace(/\\d+/, 'N')] })()"))
    pg.click('[data-lc185-copy=msg]'); pg.wait_for_timeout(300)
    out('R8 copied and kept [the message, the list with opened, on this device only]', [pg.evaluate("__clip.pop()") == a, pg.evaluate("[...document.querySelectorAll('.lc185-log li')].map(x => [x.querySelector('b').textContent, x.querySelector('em').innerText.trim()])"), len([x for x in CALLS if 'annab' in _json.dumps(x[1])])])
    pg.fill('[data-lc185-msg]', 'My own words'); pg.click('[data-lc185-copy=msg]'); pg.wait_for_timeout(200); out('R9 his own words win', pg.evaluate("__clip.pop()"))
    put(pg, 'lee_li'); out('R10 only on Lichess [who, the link]', [pg.evaluate("document.querySelector('[data-lc185-who]').innerText.trim()"), pg.evaluate(MSG).split(' ')[-1][-13:]])
    put(pg, 'both_ann', '[data-lc185-alt]'); a = pg.evaluate("[document.querySelector('[data-lc185-who]').innerText.trim(), document.querySelector('[data-lc185-alt]').innerText]"); pg.click('[data-lc185-alt]'); pg.wait_for_function("/Chess.com/.test((document.querySelector('[data-lc185-who]') || {}).innerText || '')", timeout=20000)
    out('R11 on both sites [the account that played last, and the other one with a tap]', [a, pg.evaluate("document.querySelector('[data-lc185-who]').innerText.trim()")])
    pg.fill('[data-lc185-form] input', 'nobody_here_99'); pg.wait_for_selector('.lc185-err', timeout=15000); a = pg.evaluate("document.querySelector('.lc185-err').innerText"); pg.fill('[data-lc185-form] input', 'why do you need it?'); pg.wait_for_function("/read a username/.test((document.querySelector('.lc185-err') || {}).innerText || '')", timeout=8000)
    out('R12 a typo and a question [said plainly, no message to send]', [a, pg.evaluate("document.querySelectorAll('[data-lc185-send]').length")])
    pg.evaluate("window.__paste = 'https://www.chess.com/member/annab'"); pg.click('[data-lc185-paste]'); pg.wait_for_selector('[data-lc185-who]', timeout=15000); out('R13 Paste takes the link of their profile', pg.evaluate("document.querySelector('[data-lc185-form] input').value + ' > ' + document.querySelector('[data-lc185-who] b').textContent"))
    # ---------- S: the script in the Social Media Manager ----------
    pg.evaluate("localStorage.setItem('lc122-tab', 'playbook'); location.hash = '#smm'"); pg.wait_for_selector('[data-lc122-script]', timeout=20000); pg.wait_for_timeout(600)
    out('S1 the script asks for the name [the switch, three texts]', pg.evaluate("[document.querySelector('[data-lc122-script] [name=ask_on]:checked').value === '1' && !document.querySelector('[data-lc122-askbox]').hidden, ['ask', 'named', 'noname'].map(n => document.querySelector('[data-lc122-script] [name=' + n + ']').value)]"))
    pg.evaluate("(() => { const f = document.querySelector('[data-lc122-script]'); f.querySelector('[name=ask_on]:not([value=\"1\"])').click(); f.elements.ask.value = 'Which name on Chess.com?'; f.requestSubmit() })()"); pg.wait_for_timeout(600)
    out('S2 saved [the switch and only the text that changed]', [c_[1]['p'] for c_ in CALLS if c_[0] == 'smm_script_save'][-1])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc122-script]'); f.elements.named.value = 'Here you go'; f.requestSubmit() })()"); pg.wait_for_timeout(500)
    out('S3 a message without the link is refused in plain words', pg.evaluate("[...document.querySelectorAll('.toast')].map(t => t.innerText).join(' | ').indexOf('Keep {app_link}') >= 0"))
    pg.evaluate("localStorage.setItem('lc122-tab', 'automations'); location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#smm'"); pg.wait_for_selector('[data-lc122-onbcard] .lc185-hub', timeout=15000)
    out('S4 the hub starts with the one link, then this one, and the menus have it', pg.evaluate("[[...document.querySelectorAll('.lc185-hub')].slice(0, 2).map(h => h.querySelector('a').getAttribute('href')), LC123._t.items('review link').length ? LC123._t.items('review link')[0][2][0][1] : '', Nav5._t.BIZ.sections[0].items.filter(x => x.href === '#review-link').map(x => x.when())]")); c.close()
    # ---------- P: a partner, V: a visitor ----------
    WHO.update(admin=False, partner={'slug': 'anna-club', 'name': 'Anna'})
    c, pg = fresh(br, 'part', APP + '#review-link', OLD + ';' + AS('anna@club.be') + "; localStorage.setItem('lc185', JSON.stringify({ tab: 'talk' })); localStorage.setItem('lc151-me', JSON.stringify({ at: Date.now(), uid: 'anna@club.be', partner: { slug: 'anna-club', name: 'Anna' }, student_of: null }))"); pg.wait_for_selector('[data-lc185-form]', timeout=20000)
    put(pg, 'annab'); out('P1 a partner: his own code in the link, no numbers of Kyenzo', [pg.evaluate(MSG).split(' ')[-1][-18:], pg.evaluate("document.querySelectorAll('[data-lc185-rep]').length"), [x[1]['p_code'] for x in CALLS if x[0] == 'lc109_people'][-1]])
    pg.evaluate("location.hash = '#partner-hub'"); pg.wait_for_selector('.lc151-page .lc185-hub', timeout=15000); out('P2 on his dashboard', pg.evaluate("document.querySelectorAll('.lc185-hub a[href=\"#review-link\"]').length")); c.close()
    WHO.update(partner=None)
    c, pg = fresh(br, 'vis', APP + '#review-link', OLD); out('V1 a visitor sees no tool', pg.evaluate("[document.querySelectorAll('[data-lc185-form]').length, /business partners/.test(document.querySelector('#view').innerText)]")); c.close()
    # ---------- L: the short link ----------
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9134-parse'); pg.add_init_script('window.__lcLinkTest = true'); pg.route(BASE + '/r/**', lambda r: r.fulfill(status=200, content_type='text/html', body=LHTML)); pg.goto(BASE + '/r/annab')
    out('L1 /r/<name> [code, name, site]', pg.evaluate("['/r/annab', '/r/lc/Lee_Li', '/r/c/annab', '/r/', '/r/%7B%7Busername%7D%7D', '/l/igb/annab'].map(x => { const r = __lcLinkParse(x, ''); return [r.code, r.name, r.site] })")); c.close()
    def go(path, cfg):
        c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9134-l'); got = []; box = []
        for k in ('/l/**', '/r/**'): pg.route(BASE + k, lambda r: r.fulfill(status=200, content_type='text/html', body=LHTML))
        pg.route(SB + '/rest/v1/rpc/lc73_link_open', lambda r: (got.append(_json.loads(r.request.post_data)), J(r, cfg))); pg.route('https://api.chess.com/**', chesscom); pg.route('https://lichess.org/**', lichess)
        pg.route(BASE + '/app.html*', lambda r: (box.append(r.request.url.replace(BASE, '')), r.fulfill(status=200, content_type='text/html', body='<p>x</p>')))
        pg.goto(BASE + path)
        for _ in range(30):
            if box: break
            pg.wait_for_timeout(150)
        c.close(); return [box[0] if box else None, [[g['p_code'], g['p_name'], g['p_site']] for g in got]]
    ANY = {'ok': True, 'dest': '/', 'code': 'dm1', 'platform': 'direct', 'fill': 'any', 'fill_elo': False, 'fill_dest': 'review'}
    out('L2 it opens the review of that name [Chess.com, only on Lichess, a plain bio link with a name]', [go('/r/annab', ANY), go('/r/lee_li', ANY), go('/l/igb/annab', dict(ANY, code='igb'))[0]])
    # ---------- N: a new person ----------
    CALLS.clear(); WHO.update(admin=False, partner=None)
    c, pg = fresh(br, 'new', APP + '?u=annab&site=chesscom&src=dm1', NEW, 390, 844, 250, 'commit')
    a = pg.evaluate("(document.querySelector('#lc159') || {}).innerText || ''"); pg.wait_for_selector('.lc42-sheet', timeout=60000); pg.wait_for_timeout(500)
    out('N1 a name in the link [no question first, the review starts, counted as such]', ['Reading the games of annab on Chess.com' in a, pg.evaluate("document.querySelectorAll('[data-lc140-claim]').length"), 'link_name' in steps(), 'dm_claim' in steps(), [x[1]['p_username'] + '|' + x[1]['p_site'] for x in CALLS if x[0] == 'lc136_session'][0]]); c.close(); CALLS.clear()
    c, pg = fresh(br, 'guess', APP + '?u=lee_li&src=inv&inv=tokPERSONAL1', NEW, 390, 844, 250, 'commit')
    a = pg.evaluate("(document.querySelector('#lc159') || {}).innerText || ''"); pg.wait_for_selector('.lc42-sheet', timeout=60000)
    out('N2 nobody said which site [no site named on the first screen, then found: Lichess]', ['Reading the games of lee_li…' in a, pg.evaluate("[JSON.parse(localStorage.getItem('lc136-start')).site, !!JSON.parse(localStorage.getItem('lc136-start')).wait, (App.profile || {}).lichess_username]"), 'link_name' in steps()]); c.close(); CALLS.clear()
    c, pg = fresh(br, 'typed', APP + '?src=dm1', NEW, 390, 844, 0, 'commit'); pg.wait_for_selector('#lc159 input', timeout=8000)
    pg.evaluate("(() => { const i = document.querySelector('#lc159 input'); i.focus(); i.value = 'annab'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#lc159 form').requestSubmit() })()"); pg.wait_for_selector('.lc42-sheet', timeout=60000); pg.wait_for_timeout(500)
    out('N3 a name typed on the first screen is not a name in the link', ['link_name' in steps(), 'dm_claim' in steps()]); c.close()
    # ---------- F: phone ----------
    WHO.update(admin=True)
    c, pg = fresh(br, 'phone', APP + '#review-link', OWN, 390, 844); pg.wait_for_selector('[data-lc185-form]', timeout=20000); put(pg, 'annab'); pg.wait_for_selector('.lc185-pic img', timeout=90000)
    out('F1 phone [no sideways scroll, buttons high enough]', pg.evaluate("[%s, [...document.querySelectorAll('.lc185-page .btn:not(.btn-sm)')].every(b => b.getBoundingClientRect().height >= 40)]" % OVER)); pg.screenshot(path=SHOTS + '/r9134-phone.png', full_page=True); c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
