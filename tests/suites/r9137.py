# r9137 (9.134.0, LC187): the free lessons per struggle, and what the app does with them. Real Chromium with real taps; Supabase and the chess sites are stand-ins.
#  L. the lessons (learn.html): every lesson from the first screen to the result with the right answers, the hints and what a wrong answer says, a reload goes on
#     where they were, their first name from a personal link, the choice page, the username (wrong, right) and the way into the app: their own game.
#  A. in the app: the lesson he did goes along into his chat once; "Automatic" under the messages of the app; after his own message the app asks once if it may ring.
#  O. the owner: #lesson-links (message + link per struggle, the numbers, the four messages after a review), the links in the hub, "Free lesson" in a chat puts
#     the message with that person's own link in the box. A partner gets the same page with his own code in the links.
#  F. private messages are for friends: no Message button for a stranger, a refusal offers the friend request.
SRC7 = open(REPO + '/tests/suites/r9135.py', encoding='utf-8').read(); exec(SRC7.split('with sync_playwright() as p:')[0].replace("'r9135-'", "'r9137-'"))
_s8 = open(REPO + '/tests/suites/r9128.py', encoding='utf-8').read(); exec(_s8[_s8.index('FAKE = '):_s8.index('IOS = ')])   # a phone that can ring
_sbx0 = sbx; LES = {'name': '', 'runs': 0, 'partner': False}
STATS = {'ok': True, 'days': 30, 'ws': '11111111-1111-1111-1111-111111111111', 'msgs': {'plans': 'My own words: {link}'}, 'site': 'https://lanckrietchess.com', 'push': 0, 'push_players': 2,
  'kinds': {'think': {'opened': 12, 'started': 11, 'finished': 7, 'named': 5, 'review': 4, 'plan': 2, 'paid': 1, 'mins': 5.4}}, 'follow': [{'n': 1, 'sent': 4, 'app': 4, 'drafts': 2, 'back': 1}],
  'cfg': {'on': True, 'draft_on': True, 'a1': 'Hey {name}, this is the position', 'm1': 'm one', 'a2': 'a two', 'm2': 'm two', 'a3': 'a three', 'm3': 'm three', 'a4': 'a four', 'm4': 'm four'},
  'last': [{'who': 'Priya', 'lead': None, 'kind': 'think', 'at': '2026-12-26T10:00:00Z', 'step': 11, 'steps': 12, 'done': True, 'after': '3 of 3, first try', 'named': True}, {'who': 'Somebody', 'lead': None, 'kind': 'plans', 'at': '2026-12-26T09:00:00Z', 'step': 4, 'steps': 11, 'done': False, 'after': None, 'named': False}]}
def sbx(r):
    u = r.request.url.split('?')[0]; fn = u.split('/')[-1]
    if r.request.method != 'OPTIONS' and '/rest/v1/rpc/' in u and (fn.startswith('lc187_') or fn in ('smm_learn_link', 'smm_learn_msgs_save', 'lc151_me', 'lc166_pub')):
        try: a = _json.loads(r.request.post_data or '{}')
        except Exception: a = {}
        CALLS.append([fn, a])
        if fn == 'lc187_open': LES['runs'] += 1; return Q(r, {'ok': True, 'run': 'run-%d' % LES['runs'], 'token': a.get('p_token') or None, 'name': LES['name'], 'platform': 'instagram' if LES['name'] else '', 'u': '', 'site': ''})
        if fn == 'lc166_pub': return Q(r, {'ok': True, 'key': 'B' + 'P' * 86})
        if fn == 'lc187_attach': return Q(r, {'ok': True, 'lines': 1})
        if fn == 'lc187_stats': return Q(r, STATS)
        if fn == 'lc187_cfg_save': return Q(r, {'ok': True, 'cfg': dict(STATS['cfg'], **a.get('p', {}))})
        if fn == 'smm_learn_link': return Q(r, {'ok': True, 'url': 'https://lanckrietchess.com/learn/%s/Ab12Cd34Ef56' % a.get('p_kind'), 'message': 'Look at this first: https://lanckrietchess.com/learn/%s/Ab12Cd34Ef56' % a.get('p_kind')})
        if fn == 'lc151_me': return Q(r, {'ok': True, 'partner': {'slug': 'pete', 'name': 'Coach Pete', 'share_pct': 50} if LES['partner'] else None, 'student_of': None})
        return Q(r, {'ok': True})
    return _sbx0(r)
def lesson(br, tag, kind, w=390, h=664, code='', ls=None, slow=False):
    c, pg = page(br, tag, w=w, h=h, ls=ls or {'x': '1'})
    if not slow: c.add_init_script('window.__lcFast=true')
    pg.goto(BASE + '/learn.html?k=%s%s' % (kind, '&t=' + code if code else ''), wait_until='commit'); return c, pg
def tap(pg, s, flip):
    x = pg.evaluate("""([s, f]) => { const b = [...document.querySelectorAll('.st:last-child .bd')].pop(), r = b.getBoundingClientRect(), x = 'abcdefgh'.indexOf(s[0]), y = +s[1] - 1;
      if (r.top < 0 || r.bottom > innerHeight) b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); return [q.left + ((f ? 7 - x : x) + .5) * q.width / 8, q.top + ((f ? y : 7 - y) + .5) * q.height / 8] }""", [s, flip])
    (pg.touchscreen.tap if pg.viewport_size['width'] < 600 else pg.mouse.click)(x[0], x[1]); pg.wait_for_timeout(35)
GO = '#act .go:not([disabled])'
def walk(pg, kind, upto=99, wrong=False, log=None):
    """from the step where the page stands, with real taps; log = what a wrong answer said"""
    L = _json.load(open(REPO + '/data/learn/%s.json' % kind, encoding='utf-8'))['steps']; log = log if log is not None else []
    said = lambda: pg.evaluate("(document.querySelector('#act') || {}).innerText || ''").strip()
    for i in range(pg.evaluate("window.__lc187.i || 0"), min(upto, len(L))):
        s = L[i]; k = s['k']; flip = s.get('o') == 'b'; pg.wait_for_function('() => window.__lc187.i === %d' % i, timeout=12000)
        cont = lambda: (pg.wait_for_selector(GO, timeout=12000), pg.locator(GO).last.click(), pg.wait_for_timeout(40))
        if k in ('say', 'show', 'result'): cont(); continue
        if k == 'tap':
            pg.wait_for_selector('.st:last-child .bd', timeout=9000); pg.wait_for_timeout(60)
            if wrong: tap(pg, next(q for q in ('a8', 'h1', 'a1', 'h8', 'd5') if q not in s['ok']), flip); log.append(said())
            for q in s['ok'][:s.get('need') or 99]: tap(pg, q, flip)
            cont(); continue
        if k == 'pick':
            pg.wait_for_selector('.st:last-child .opt button', timeout=9000); j = next((j for j, o in enumerate(s['q']) if o.get('ok')), 0)
            if wrong and not s.get('free') and not s.get('once'): pg.locator('.st:last-child .opt button').nth(0 if j else 1).click(); log.append(said())
            pg.locator('.st:last-child .opt button').nth(j).click(); cont(); continue
        if k == 'play':
            pg.wait_for_selector('.st:last-child .bd.go', timeout=9000); pg.wait_for_timeout(60)
            if s.get('once'):
                u = [x for x in s['re'] if x != 'd'][0] if wrong else s['line'][0]; tap(pg, u[:2], flip); tap(pg, u[2:4], flip); cont(); continue
            if wrong and s.get('h'):
                b = pg.locator('#act [data-h]')
                for z in range(b.count()): b.nth(z).click(); pg.wait_for_timeout(30); log.append(said())
            for j, u in enumerate(s['line']):
                if j % 2: continue
                pg.wait_for_selector('.st:last-child .bd.go', timeout=9000); tap(pg, u[:2], flip); tap(pg, u[2:4], flip); pg.wait_for_timeout(60)
            cont(); continue
        if k == 'build':
            pg.wait_for_selector('.st:last-child .bd.go', timeout=9000)
            if wrong: u = 'h7h6' if flip else 'h2h3'; tap(pg, u[:2], flip); tap(pg, u[2:4], flip); pg.wait_for_timeout(150); log.append(said())
            for u in s['mine']: pg.wait_for_selector('.st:last-child .bd.go', timeout=9000); pg.wait_for_timeout(50); tap(pg, u[:2], flip); tap(pg, u[2:4], flip)
            cont(); continue
        if k == 'fast':
            cont()
            for q in s['q']: pg.wait_for_selector('#act .opt.two button:not([disabled])', timeout=9000); pg.locator('#act .opt.two button').nth(1 - q['ok'] if wrong and q is s['q'][0] else q['ok']).click(); pg.wait_for_timeout(40)
            cont(); continue
        if k == 'game':
            pg.wait_for_selector('.st:last-child .nav', timeout=9000)
            for z in range(s['ok'][0]): pg.locator('.st:last-child .nav [data-g="1"]').click()
            cont(); cont(); continue
        if k == 'bridge': return i
    return i
def end(pg, now=4, goal=7):
    """9.139.0: the end behind every lesson: their number, where they want to be, not right now, and then the username. 9.140.0: first "Did you get something out of this?" """
    pg.wait_for_selector('.opt [data-v=yes]', timeout=12000); pg.wait_for_timeout(40); pg.click('.opt [data-v=yes]'); pg.wait_for_selector('.frm [data-skip]', timeout=12000); pg.click('.frm [data-skip]')
    for v in (now, goal): pg.wait_for_selector('.st:last-child .num [data-n="%d"]' % v, timeout=12000); pg.wait_for_timeout(40); pg.locator('.st:last-child .num [data-n="%d"]' % v).click()
    pg.wait_for_selector('#act .go.alt', timeout=12000); pg.wait_for_timeout(60); t = pg.inner_text('.st:last-child'); pg.click('#act .go.alt'); pg.wait_for_selector('.frm input#u', timeout=9000); return t
names = lambda f: [c[1] for c in CALLS if c[0] == f]
KINDS = ['think', 'openings', 'plans', 'endgames', 'review', 'time']
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= L. the lessons =================
    for k in KINDS:
        CALLS.clear(); c, pg = lesson(br, 'L-' + k, k); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); n = pg.evaluate('window.__lc187.X.steps.length'); i = walk(pg, k); q = end(pg); d = names('lc187_done'); S_ = pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('lc187')).r['%s']; return [!!s.done, s.sum] })()" % k)
        out('L1 ' + k + ' [the result, the question, a no, and then the username; the result is kept and sent once, how far, no sideways scroll]', [i == n - 5 and 'Could you put 10 to 20 euros into your chess' in q and 'last lost game' in pg.inner_text('.st:last-child'), S_[0] and len(d) == 1 and d[0]['p_result']['after'] == S_[1], len(names('lc187_step')) >= 2, pg.evaluate(OVER)])
        print('   ', k, n, 'steps ·', S_[1]); pg.screenshot(path=SHOTS + '/r9137-%s.png' % k); c.close()
    for k in KINDS:
        LOG = []; c, pg = lesson(br, 'W-' + k, k, w=360, h=640); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); walk(pg, k, wrong=True, log=LOG); end(pg)
        out('L2 ' + k + ' with wrong answers [every one is answered with words, and the lesson still ends]', [len(LOG) > 1 and all(len(x) > 12 for x in LOG), pg.evaluate("!!JSON.parse(localStorage.getItem('lc187')).r['%s'].done" % k)]); c.close()
    # a personal link, a reload, and the username
    LES['name'] = 'Priya Sharma'; CALLS.clear(); c, pg = lesson(br, 'N', 'think', code='Ab12Cd34Ef56'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_timeout(500)
    a = [names('lc187_open')[0]['p_token'], 'Priya' in pg.inner_text('#th')]; walk(pg, 'think', upto=4); pg.wait_for_function('window.__lc187.i === 4'); pg.reload(wait_until='commit'); pg.wait_for_function('window.__lc187 && window.__lc187.X', timeout=9000); pg.wait_for_timeout(400)
    out('L3 a personal link [the code goes along, her first name, a reload goes on at the same step, with a word]', a + [pg.evaluate('window.__lc187.i'), 'Welcome back Priya' in pg.inner_text('#th')])
    walk(pg, 'think'); end(pg); pg.fill('.frm input', 'nobody_here'); pg.click('.frm .go'); pg.wait_for_timeout(700)
    out('L4 a username that does not exist [said on the spot, still there]', ["can't find" in pg.inner_text('.frm .er').replace('\u2019', "'"), pg.locator('.frm input').count()])
    NAV = []; pg.on('request', lambda r: NAV.append(r.url) if r.is_navigation_request() else None)
    CALLS.clear(); pg.fill('.frm input', 'anna_b'); pg.click('.frm .go'); pg.wait_for_url('**/app.html**', timeout=9000); url = NAV[-1] if NAV else ''; nm = names('lc187_name')
    out('L5 her username [saved with the lesson, the app gets the name, the site, the code and where she comes from]', [nm and [nm[0]['p_u'], nm[0]['p_site'], nm[0]['p_token']], [x in url for x in ('u=anna_b', 'site=chesscom', 'lead=Ab12Cd34Ef56', 'source=learn-think')]])
    pg.wait_for_function("/Your last game|biggest|Step \\d of|lost/i.test(document.body.innerText) && !document.querySelector('#lc159 input')", timeout=60000)
    out('L6 no second question: the app reads her own game', pg.evaluate("[!document.querySelector('#lc159 input'), !document.querySelector('[data-lc140-claim] input:not([type=hidden])') || getComputedStyle(document.querySelector('[data-lc140-claim]')).display === 'none' || !!document.querySelector('.sheet-wrap')]")); c.close(); LES['name'] = ''
    c, pg = page(br, 'C', ls={'x': '1'}); pg.goto(BASE + '/learn.html', wait_until='commit'); pg.wait_for_selector('.ls a', timeout=9000)
    out('L7 the choice [six lessons and "I don\'t know", which goes to the free review]', [pg.locator('.ls a').count(), pg.evaluate("[...document.querySelectorAll('.ls a')].slice(0, 6).map(a => a.getAttribute('href')).join()"), pg.evaluate("[...document.querySelectorAll('.ls a')].pop().getAttribute('href')"), pg.evaluate(OVER)]); c.close()
    # ================= A. in the app =================
    DONE = _json.dumps({'v': 1, 'r': {'think': {'i': 11, 'run': 'run-9', 'done': 1, 'sum': '3 of 3', 'res': {}}}})
    CALLS.clear(); STATE['messages'] = list(WELCOME) + [{'id': 30, 'owner': True, 'kind': 'owner', 'body': 'Hi, Kyenzo himself here.', 'at': '2026-12-13T09:10:00Z'}, {'id': 31, 'owner': False, 'kind': 'chat', 'body': 'Thanks, I have a question', 'at': '2026-12-13T09:12:00Z'}]
    c, pg = page(br, 'A', ls={'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Anna'}}), 'lc126-inv': _json.dumps({'t': 'tokGENERAL01', 'at': int(time.time() * 1000)}), 'lc187': DONE, 'lc90-seen': '1', 'lc19-sw': _json.dumps({'on': False, 'level': 5, 'done': True})})
    c.add_init_script(FAKE); pg.goto(APP + '#dm', wait_until='commit'); pg.wait_for_selector('#view .lc129-m', timeout=30000); pg.wait_for_timeout(9000)
    at = names('lc187_attach'); out('A1 the lesson goes along into his chat, once', [len(at), at and at[0]['p_token'], pg.evaluate("JSON.parse(localStorage.getItem('lc187')).att")])
    out('A2 "Automatic" under what the app wrote, not under what Kyenzo wrote himself', pg.evaluate("[...document.querySelectorAll('#view .lc129-m')].map(m => /Automatic/.test(m.innerText))"))
    out('A3 after his own message the app asks if it may ring [one card, in the chat]', [pg.locator('#view [data-lc166-ask]').count(), 'phone' in (pg.inner_text('#view [data-lc166-ask]') if pg.locator('#view [data-lc166-ask]').count() else '').lower()])
    pg.screenshot(path=SHOTS + '/r9137-dm.png'); c.close()
    # ================= O. the owner and a partner =================
    CALLS.clear(); FLIP['owner'] = True; c, pg = page(br, 'O', pre="localStorage.clear();" + OLD + OWNER); pg.goto(APP + '?lc140=0#lesson-links', wait_until='commit'); pg.wait_for_selector('[data-lc187-c]', timeout=30000); pg.wait_for_timeout(5000)
    out('O1 the page [six lessons and the free review, the message with the link in it, his own words where he changed them]', [pg.locator('[data-lc187-c]').count(), pg.input_value('[data-lc187-m=think]').endswith('https://lanckrietchess.com/learn/think'), pg.input_value('[data-lc187-m=plans]')])
    out('O2 the numbers and who did one [finished, bought, Priya with her result, the one who stopped]', [x in pg.inner_text('.lc187-page') for x in ('7 finished', '1 bought', '3 of 3, first try', 'Step 5 of 11')])
    out('O3 the four messages after a review [four, how often, open form]', [pg.locator('.lc187-f li').count(), '4 in the app, 2 drafts, 1 wrote back' in pg.inner_text('.lc187-f'), pg.locator('[data-lc187-cfg] textarea').count()])
    pg.evaluate("navigator.clipboard.writeText = t => { window.__cp = t; return Promise.resolve() }"); pg.fill('[data-lc187-m=openings]', 'New words: https://lanckrietchess.com/learn/openings'); pg.click('[data-lc187-copy=openings]'); pg.wait_for_timeout(500); sv = names('smm_learn_msgs_save')
    out('O4 changed words are copied and kept', [pg.evaluate('window.__cp'), sv and sv[-1]['p'].get('openings'), sv and sv[-1]['p'].get('plans')])
    out('O5 his phone does not ring yet, and the page says how', [pg.locator('[data-lc187-ring]').count() >= 1, pg.evaluate(OVER)]); pg.screenshot(path=SHOTS + '/r9137-links.png', full_page=True)
    out('O6 the hub and the menu [a copy per lesson, a chat gets the choice]', pg.evaluate("(() => { const d = document.createElement('div'); d.innerHTML = LC187.hubHTML() + LC187.chatHTML({ id: 'lead-1' }, 'ws-1'); return [d.querySelectorAll('[data-lc187-copy]').length, d.querySelectorAll('select option').length, Nav5._t.BIZ.sections[0].items.some(x => x.href === '#lesson-links')] })()"))
    pg.evaluate("""(() => { const v = document.querySelector('#view'); v.insertAdjacentHTML('afterbegin', '<div data-lc122-compose id="tc"><textarea>Hey Anna.</textarea>' + LC187.chatHTML({ id: 'lead-1' }, 'ws-1') + '</div>') })()""")
    pg.select_option('#tc select', 'endgames'); pg.wait_for_timeout(700); lk = names('smm_learn_link')
    out('O7 "Free lesson" in a chat [asked for that person, the message under what was typed]', [lk and [lk[-1]['p_lead'], lk[-1]['p_kind']], pg.input_value('#tc textarea')]); c.close(); FLIP['owner'] = False
    LES['partner'] = True; c, pg = page(br, 'P', pre="localStorage.clear();" + OLD + "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'p', refresh_token: '', exp: Date.now() + 36e5, email: 'coach.pete@x.be' }))"); pg.goto(APP + '?lc140=0', wait_until='commit'); pg.wait_for_function("typeof LC151 !== 'undefined' && LC151.isPartner()", timeout=30000); pg.evaluate("location.hash = '#lesson-links'"); pg.wait_for_selector('[data-lc187-c]', timeout=15000); pg.wait_for_timeout(600)
    out('O8 a partner [the same messages with his own code, no numbers of Kyenzo]', [pg.input_value('[data-lc187-m=think]').endswith('/learn/think?src=pete'), 'finished' in pg.inner_text('.lc187-page')]); LES['partner'] = False; c.close()
    # ================= F. friends first =================
    c, pg = page(br, 'F', ls={'lc-hub-v2': _json.dumps({'v': 2, 'onboarded': True, 'profile': {'name': 'Anna'}})}); pg.goto(APP + '?lc140=0#home', wait_until='commit'); pg.wait_for_function("typeof LC153 !== 'undefined' && typeof LC46 !== 'undefined'", timeout=30000); pg.wait_for_timeout(2500)
    rows = pg.evaluate("[['friends',''],['sent',''],['','coach'],['','pro']].map(x => /data-lc153-msg/.test(LC153._t.peopleRow({ uid: 'u1', name: 'Bob', friend: x[0] || null, badge: x[1], allow: true, active: Date.now() })))")
    out('F1 Message stands next to a friend and Kyenzo, not next to a stranger [friend, request sent, Kyenzo, a stranger]', rows)
    pg.evaluate("Quota.call = async (n, a) => n === 'c46_dm_get' ? { ok: true, status: 200, name: 'Bob', msgs: [] } : n === 'c46_dm_send' ? { ok: false, status: 200, reason: 'friends_first' } : { ok: false }"); pg.evaluate("LC46._t.showThread('u1', 'Bob')"); pg.wait_for_timeout(700)
    pg.fill('[data-lc46-text]', 'Hi'); pg.click('[data-lc46-dsend]'); pg.wait_for_timeout(500)
    out('F2 refused in plain words, with the way to do it [the words, the button]', ['friends' in pg.inner_text('.lc46-compose [data-lc46-msg]'), pg.locator('.lc46-compose [data-lc153-add="u1"]').count()]); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
