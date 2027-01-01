# r995 (9.95.0): real Chromium, Supabase / Chess.com stubbed.
# LC129: arrival through the invite (welcome in the guest thread, the chip, the sheet), the card + the Trimbot draft sent after the
#        first review, a guest message (trigger answered), #dm-funnel for the owner (drafts, flow, words, test).
# LC122: the TikTok Setup check panel (key check, mode, redirects, fixes, "Connect with basic permissions").
# LC125 / LC130: reward time (earned for a lesson, the strip on Kids home, the parent's rules, Give minutes, the honest how-to), the
#        reports switches, step 5 "Play real people".
# LC131: #modes (Kids behind the sum, Calm mode), Calm mode (big type, a lesson, the movement break, the calm computer with take back,
#        two players, the family update text, settings), seniors.html and kids.html (science with sources, the language picker, nl).
# LC117: 19 languages, a core dictionary (nl, he right to left with the board left to right), the language page.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
MIST = {'ply': 6, 'no': 4, 'loss': 600, 'fen': FEN, 'played': {'san': 'Qxf7+', 'from': 'h5', 'to': 'f7', 'promotion': ''}, 'bestUci': 'd2d3', 'bestSan': 'd3', 'replyUci': 'e8f7', 'replySan': 'Kxf7', 'k': 'M', 'prevFen': ''}
ONB = "Store.set('lc42-onb', { step: 'sys', g1: { result: 'lost', opening: 'Italian Game', site: 'chesscom' }, m: { list: [%s], idx: 0 } })" % _json.dumps(MIST)
CALLS = []
TH = {'msgs': [{'id': 1, 'owner': True, 'kind': 'welcome', 'body': "Great, you made it. I'll have a look at your game with my AI and send you over the feedback.", 'cta': None, 'at': '2026-12-09T09:00:00Z'}]}
CHECK = {'ready': True, 'mode': 'sandbox', 'key_hint': 'sbaw… (18 characters)', 'key_cleaned': True, 'secret_set': True, 'scopes': 'user.info.basic,video.list', 'credentials_ok': False,
         'error': 'Key check: Client key or secret is incorrect. · TikTok does not accept this client key for this login. 1) Copy the Client key and Client secret again from developers.tiktok.com > your app > Credentials …',
         'redirects': ['https://x/functions/v1/social/smm/callback/tiktok', 'https://x/functions/v1/social/callback/tiktok'], 'fix': ['Sandbox key: log in with a TikTok account that is listed under Sandbox > Target users, and add the scopes to the sandbox too.']}
ADMIN = {'ok': True, 'drafts': 1, 'cfg': {'welcome_on': True, 'welcome_body': "Great, you made it.", 'feedback_on': True, 'feedback_delay_min': 3, 'feedback_mode': 'draft', 'feedback_body': 'Here is the feedback, {name}.\n{review}', 'pro_on': True, 'pro_delay_min': 10, 'pro_mode': 'draft', 'pro_body': 'Send PRO.', 'triggers_on': True, 'list_intro': 'Send one word:'},
         'triggers': [{'id': 't1', 'word': 'PRO', 'kind': 'product', 'title': 'Pro membership', 'body': 'Pro opens every course level.', 'video_url': '', 'link_href': '#upgrades', 'link_label': 'See Pro', 'enabled': True, 'sort': 10, 'hits': 3}],
         'threads': [{'token': 'tok12345abc', 'name': 'Anna Peeters', 'username': 'anna_b', 'site': 'chesscom', 'platform': 'instagram', 'created_at': '2026-12-09T08:00:00Z', 'arrived_at': '2026-12-09T09:00:00Z', 'feedback_at': '2026-12-09T09:03:00Z', 'pro_at': None, 'claimed': False,
                      'card': {'fen': FEN, 'from': 'h5', 'to': 'f7', 'bfrom': 'd2', 'bto': 'd3', 'san': 'Qxf7+', 'best': 'd3', 'no': 4, 'side': 'w', 'title': 'Move 4', 'text': 'x'}, 'review': 'Move 4: Qxf7+.\nThe better move was d3.', 'game': {'lost': True}, 'unread': 1,
                      'messages': [{'id': 1, 'owner': True, 'kind': 'welcome', 'status': 'sent', 'body': 'Great, you made it.', 'at': '2026-12-09T09:00:00Z'}, {'id': 2, 'owner': True, 'kind': 'feedback', 'status': 'draft', 'body': 'Here is the feedback, Anna.', 'at': '2026-12-09T09:03:00Z'}]}]}
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
WS = '11111111-1111-1111-1111-111111111111'
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [{'platform': 'tiktok', 'status': 'error', 'username': '', 'last_error': 'x'}], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': [], 'members': []}, 'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []}, 'smm_abtests_report': {'ok': True, 'tests': []}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 4})
        if fn == 'lc129_arrive': return J(r, {'ok': True, 'first': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'feedback': False, 'card': False, 'messages': TH['msgs']})
        if fn == 'lc129_thread': return J(r, {'ok': True, 'claimed': False, 'name': 'Anna', 'messages': TH['msgs']})
        if fn == 'lc129_card': return J(r, {'ok': True})
        if fn == 'lc129_say':
            TH['msgs'] = TH['msgs'] + [{'id': 2, 'owner': False, 'kind': 'chat', 'body': args.get('p_text'), 'cta': None, 'at': '2026-12-09T09:05:00Z'},
                                       {'id': 3, 'owner': True, 'kind': 'trigger', 'body': 'Pro opens every course level.\n\nSend one word:\n• PRO: Pro membership', 'cta': {'label': 'See Pro', 'href': '#upgrades'}, 'at': '2026-12-09T09:05:01Z'}]
            return J(r, {'ok': True, 'answered': True, 'messages': TH['msgs']})
        if fn == 'lc129_admin': return J(r, ADMIN)
        if fn == 'lc129_trigger_test': return J(r, {'ok': True, 'word': 'PRO', 'body': 'Pro opens every course level.'})
        if fn in ('lc129_draft', 'lc129_cfg_save', 'lc129_trigger_save', 'lc129_owner_say'): return J(r, {'ok': True, 'to': 'guest', 'trigger': {'word': 'SPARRING'}, 'cfg': ADMIN['cfg']})
        if fn == 'kids_state': return J(r, {'ok': True, 'licensed': True, 'email': 'anna@x.be', 'progress': {'kid_name': 'Lou', 'parent_email': 'anna@x.be', 'parent_opt': True}})
        if fn == 'kids_rew_state': return J(r, {'ok': True, 'given': 0, 'report': {'daily': False, 'weekly': True, 'monthly': True}, 'rew': {'on': True, 'cap': 60, 'per_lesson': 15, 'per_puzzle': 3, 'apps': ['TikTok'], 'earned': {}}})
        if fn == 'kids_save': return J(r, {'ok': True, 'given': 0})
        if fn == 'kids_parent_cfg': return J(r, {'ok': True, 'report': args.get('p', {}).get('report'), 'rew': {}})
        if fn == 'kids_reward_give': return J(r, {'ok': True, 'left': 0})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/connect' in u:
        CALLS.append(['connect', args])
        if args.get('platform') == 'tiktok_check' or args.get('platform') == 'tiktok': return J(r, {'ok': False, 'error': CHECK['error'], 'check': CHECK})
        return J(r, {'ok': False, 'error': 'x'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=390, h=844, close=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r995-' + tag)
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    if close: pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    return c, pg
def go(pg, h, ms=1300):
    pg.evaluate("location.hash = '%s'" % h); pg.wait_for_timeout(ms)
def last(name):
    x = [c[1] for c in CALLS if c[0] == name]; return x[-1] if x else None
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- LC129: arrival, card, guest chat ----------
    c, pg = fresh(br, 'arrive', APP + '?u=anna_b&site=chesscom&src=inv&inv=tok12345abc#home', close=False)
    try: pg.wait_for_function("!!document.querySelector('.lc129-sheet')", timeout=9000)
    except Exception: pass
    out('A1 arrival [arrive called with the token, the welcome in the DM, 9.110.0: no chip on the DM page itself]', [(last('lc129_arrive') or {}).get('p_token'), pg.evaluate("!!document.querySelector('.lc129-sheet') && /Great, you made it/.test(document.querySelector('.lc129-sheet').innerText)"), pg.evaluate("!document.querySelector('#lc129-chip')")])
    pg.evaluate(ONB); pg.wait_for_timeout(6500)
    a = last('lc129_card') or {}
    out('A2 the card + the Trimbot draft [token, from, better square, draft names the move and the better move, the game lost]', [a.get('p_token'), (a.get('p_card') or {}).get('from'), (a.get('p_card') or {}).get('bto'), 'move 4.Qxf7+' in (a.get('p_review') or ''), 'The better move was d3' in (a.get('p_review') or ''), (a.get('p_game') or {}).get('lost')])
    pg.evaluate("document.querySelector('[data-lc129-say] input').value = 'pro'"); pg.evaluate("document.querySelector('[data-lc129-say]').requestSubmit()"); pg.wait_for_timeout(1200)
    out('A3 a guest sends pro [sent, the answer with its button shown]', [(last('lc129_say') or {}).get('p_text'), pg.evaluate("/Pro opens every course level/.test(document.querySelector('.lc129-sheet').innerText) && !!document.querySelector('.lc129-sheet a[href=\"#upgrades\"]')")])
    out('A4 phone [overflow-x, the sheet fits]', [pg.evaluate(OVER), pg.evaluate("document.querySelector('.lc129-box').getBoundingClientRect().width <= innerWidth")])
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(900)   # 9.110.0: the DM is a page; leaving it is going elsewhere
    out('A5 left the DM [no DM on screen, the chip stays]', [pg.evaluate("!document.querySelector('.lc129-sheet')"), pg.evaluate("!!document.querySelector('#lc129-chip')")])
    c.close()
    # ---------- #dm-funnel (owner) ----------
    c, pg = fresh(br, 'funnel', APP + '#dm-funnel', OWNER, 1280, 900)
    pg.wait_for_timeout(1500)
    out('D1 owner page [title, the thread with its draft to send, the Trimbot draft, the flow form, the words, the test box]', pg.evaluate("""(() => { const v = document.querySelector('[data-lc129-page]'); if (!v) return null; return [/DM funnel/.test(v.querySelector('h1').innerText), !!v.querySelector('[data-lc129-draft="2"]'), /Trimbot draft/.test(v.innerText), !!v.querySelector('[data-lc129-cfg] [name=feedback_delay_min]'), v.querySelectorAll('[data-lc129-word]').length, !!v.querySelector('[data-lc129-test]')]; })()"""))
    pg.evaluate("document.querySelector('[data-lc129-draft=\"2\"]').requestSubmit()"); pg.wait_for_timeout(700)
    out('D2 send the draft [lc129_draft send with its text]', [(last('lc129_draft') or {}).get('p_action'), (last('lc129_draft') or {}).get('p_id')])
    pg.evaluate("document.querySelector('[data-lc129-test] input').value = 'PRO please'"); pg.evaluate("document.querySelector('[data-lc129-test]').requestSubmit()"); pg.wait_for_timeout(700)
    out('D3 test box [the word shown]', pg.evaluate("document.querySelector('[data-lc129-testout]').innerText.indexOf('PRO') === 0"))
    pg.evaluate("document.querySelector('[data-lc129-cfg] [name=feedback_mode]').value = 'auto'"); pg.evaluate("document.querySelector('[data-lc129-cfg]').requestSubmit()"); pg.wait_for_timeout(700)
    s = (last('lc129_cfg_save') or {}).get('p') or {}
    out('D4 save the flow [mode auto, delay 3, welcome on]', [s.get('feedback_mode'), s.get('feedback_delay_min'), s.get('welcome_on')])
    # ---------- LC122: TikTok Setup check ----------
    go(pg, '#smm', 2500)
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=accounts]'); if (t) t.click(); })()"); pg.wait_for_timeout(1200)
    pg.evaluate("(() => { const b = document.querySelector('[data-lc122-ttcheck]'); if (b) b.click(); })()"); pg.wait_for_timeout(1500)
    out('T1 TikTok setup check [panel, key refused shown, Sandbox named, two redirects, basic-permissions button]', pg.evaluate("""(() => { const p = document.querySelector('[data-lc122-ttchk]'); if (!p) return null; const t = p.innerText; return [/incorrect/.test(t), /Sandbox/.test(t), (t.match(/Redirect URI to register/g) || []).length, !!p.querySelector('[data-basic="1"]')]; })()"""))
    c.close()
    # ---------- Kids: reward time, step 5, reports ----------
    c, pg = fresh(br, 'kids', APP + '#kids', MEMBER + "; localStorage.setItem('lc125', JSON.stringify({ v: 1, done: [], puzzles: 0, puzzle_ids: [], bot: { level: 300, games: [], total: 0 }, mins: {}, name: 'Lou', rew: { on: true, cap: 60, per_lesson: 15, per_puzzle: 3, apps: ['TikTok'], earned: {} } }))")
    pg.wait_for_timeout(1500)
    out('K1 Kids home [five steps, the reward strip with the app]', pg.evaluate("[document.querySelectorAll('.k-tile').length, !!document.querySelector('[data-krew]') && /TikTok/.test(document.querySelector('[data-krew]').innerText)]"))
    out('K2 earning [15 for a lesson, the daily cap]', pg.evaluate("(() => { const t = LC125._t; return [t.earnFor({ per_lesson: 15, cap: 60, earned: {} }, 'lesson', 'd'), t.earnFor({ per_lesson: 15, cap: 60, earned: { d: 55 } }, 'lesson', 'd'), t.earnFor({ on: false, per_lesson: 15, cap: 60 }, 'lesson', 'd')]; })()"))
    pg.evaluate("LC125._t.earn('lesson')"); pg.wait_for_timeout(300)
    out('K3 a finished lesson [15 minutes on today]', pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('lc125')); return Object.values(s.rew.earned).reduce((a, b) => a + b, 0); })()"))
    pg.evaluate("document.querySelector('[data-kgo=people]').click()"); pg.wait_for_timeout(500)
    out('K4 step 5 [ChessKid link, full app, Pro]', pg.evaluate("[!!document.querySelector('a[href=\"https://www.chesskid.com\"]'), !!document.querySelector('[data-kfull2]'), !!document.querySelector('.lc125 a[href=\"#upgrades\"]')]"))
    pg.evaluate("document.querySelector('[data-kgu]').click()"); pg.wait_for_timeout(400)
    pg.evaluate("(() => { const q = document.querySelector('.k-lesson .k-text').innerText.match(/(\\d+) × (\\d+)/); document.querySelector('[data-kans]').value = String(q[1] * q[2]); document.querySelector('[data-kgate]').click(); })()"); pg.wait_for_timeout(900)
    out('K5 grown-ups [reward card, the honest how-to (Family Link, Screen Time, no web app can block), Give minutes, reports]', pg.evaluate("(() => { const r = document.querySelector('[data-krewcard]'); if (!r) return null; const t = r.innerText; return [/Family Link/.test(t), /Screen Time/.test(t), /No web app can open, block or unlock/.test(r.innerHTML), !!r.querySelector('[data-kgive]'), document.querySelectorAll('[data-krep]').length]; })()"))
    pg.evaluate("document.querySelector('[data-kgive-m]').value = '15'; document.querySelector('[data-kgive]').click()"); pg.wait_for_timeout(700)
    out('K6 give 15 minutes [rpc with the way]', [(last('kids_reward_give') or {}).get('p_mins'), (last('kids_reward_give') or {}).get('p_how')])
    pg.evaluate("document.querySelector('[data-krep=daily]').checked = true; document.querySelector('[data-krep-save]').click()"); pg.wait_for_timeout(700)
    out('K7 reports [daily on, weekly, monthly]', ((last('kids_parent_cfg') or {}).get('p') or {}).get('report'))
    out('K8 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- #modes + Calm mode ----------
    c, pg = fresh(br, 'calm', APP + '#modes')
    pg.wait_for_timeout(800)
    out('M1 modes [Kids behind a sum, Calm mode link, in the Account menu]', pg.evaluate("[!!document.querySelector('[data-cmgate]'), !!document.querySelector('a[href=\"#seniors\"]'), PM_ITEMS.some(x => x[0] === '#modes')]"))
    pg.evaluate("document.querySelector('[data-cmgate]').value = '1'; document.querySelector('[data-cmkids]').click()"); pg.wait_for_timeout(400)
    out('M2 a wrong sum [stays on #modes]', pg.evaluate("location.hash"))
    go(pg, '#seniors', 1500)
    out('S1 Calm home [layer on, app bar hidden, 4 steps, today, big type]', pg.evaluate("[document.documentElement.classList.contains('lc-calm'), getComputedStyle(document.querySelector('#topbar') || document.body).display === 'none' || !document.querySelector('#topbar'), document.querySelectorAll('.c-road li').length, !!document.querySelector('.c-card.is-today'), parseFloat(getComputedStyle(document.querySelector('.lc131')).fontSize) >= 20]"))
    out('S2 repetition [learned after 2 days, repeat today]', pg.evaluate("(() => { const t = LC131._t, s = { done: { a: ['2026-12-07'], b: ['2026-12-07', '2026-12-08'], c: ['2026-12-09'] } }; return [t.learned(s, 'b'), t.learned(s, 'a'), t.toRepeat(s, ['a', 'b', 'c', 'd'], '2026-12-09')]; })()"))
    pg.evaluate("document.querySelector('[data-cgo=bot]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-cbot=\"100\"]').click()"); pg.wait_for_timeout(600)
    pg.click('[data-ksq="e2"]'); pg.wait_for_timeout(150); pg.click('[data-ksq="e4"]'); pg.wait_for_timeout(1800)
    out('S3 calm computer [the computer answered, take back returns to the start]', [pg.evaluate("document.querySelectorAll('.lc131 [data-ksq] img').length"), pg.evaluate("(() => { document.querySelector('[data-cundo]').click(); return document.querySelector('[data-ksq=e2] img') !== null; })()")])
    pg.evaluate("document.querySelector('[data-cend]').click()"); pg.wait_for_timeout(600)
    out('S4 movement break after the game [card, 2 minutes, seated version, recommended = Not now]', pg.evaluate("(() => { const m = document.querySelector('[data-cmove]'); return m ? [/2 minutes/.test(m.innerText), !!m.querySelector('[data-cseat]'), !!m.querySelector('[data-cmskip]'), m.querySelector('[data-cmdone]').disabled] : null; })()"))
    pg.evaluate("document.querySelector('[data-cmdone]').click()"); pg.wait_for_timeout(500)
    out('S5 the break counted', pg.evaluate("Object.values(JSON.parse(localStorage.getItem('lc131')).breaks).reduce((a, b) => a + b, 0)"))
    pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('lc131')); s.breakMode = 'required'; localStorage.setItem('lc131', JSON.stringify(s)); })()")
    pg.evaluate("document.querySelector('[data-cgo=home]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-cgo=people]').click()"); pg.wait_for_timeout(400); pg.evaluate("document.querySelector('[data-ctwo]').click()"); pg.wait_for_timeout(400)
    pg.click('[data-ksq="e2"]'); pg.wait_for_timeout(150); pg.click('[data-ksq="e4"]'); pg.wait_for_timeout(300)
    out('S6 two players [Black to move after e4, no computer]', pg.evaluate("/Black to move/.test(document.querySelector('[data-cfb]').innerText)"))
    pg.evaluate("document.querySelector('[data-cend]').click()"); pg.wait_for_timeout(400)
    out('S7 required break [Done waits for the timer, no Not now]', pg.evaluate("(() => { const m = document.querySelector('[data-cmove]'); return m ? [m.querySelector('[data-cmdone]').disabled, !m.querySelector('[data-cmskip]')] : null; })()"))
    out('S8 family update text', pg.evaluate("LC131._t.shareText({ name: 'Rita', done: {}, games: [], breaks: {}, level: 200 })"))
    out('S9 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- languages ----------
    c, pg = fresh(br, 'lang', APP + '?lang=nl#home')
    pg.wait_for_timeout(1500)
    out('L1 Dutch [html lang, Trainen in the menu]', [pg.evaluate("document.documentElement.lang"), pg.evaluate("/Trainen/.test(document.body.innerText)")])
    go(pg, '#language', 1000)
    out('L2 language page [19 choices, Nederlands on]', pg.evaluate("[document.querySelectorAll('[data-lc117-set]').length, !!document.querySelector('[data-lc117-set=nl].is-on')]"))
    pg.evaluate("document.querySelector('[data-lc117-set=he]').click()"); pg.wait_for_timeout(1500)
    out('L3 Hebrew [lang, right to left]', [pg.evaluate("document.documentElement.lang"), pg.evaluate("document.documentElement.dir")])
    pg.evaluate("document.querySelector('[data-lc117-set=en]').click()"); pg.wait_for_timeout(1000)
    out('L4 back to English [lang, left to right]', [pg.evaluate("document.documentElement.lang"), pg.evaluate("document.documentElement.dir")])
    out('L5 every dictionary [17 core files load, PRO-free placeholders]', pg.evaluate("(async () => { const ls = ['nl','fr','de','es','pl','hu','hr','nb','ru','uk','ka','hy','kk','az','he','hi','fil']; let n = 0; for (const l of ls) { const d = await (await fetch('/data/i18n/' + l + '.json')).json(); if (d['Train'] && d['#. Learn the rules'] && d['#. Learn the rules'].indexOf('#') >= 0) n++; } return n; })()"))
    c.close()
    # ---------- landing pages ----------
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r995-seniors')
    pg.goto(BASE + '/seniors.html'); pg.wait_for_timeout(1200)
    out('P1 seniors.html [science cards, 5 sources, the no-claims card, the 4 steps, the language picker, font >= 20px]', pg.evaluate("[document.querySelectorAll('#src li').length, /What we do not promise/.test(document.body.innerText), document.querySelectorAll('.steps li').length, !!document.querySelector('select.lang'), parseFloat(getComputedStyle(document.body).fontSize) >= 20]"))
    pg.evaluate("(() => { const s = document.querySelector('select.lang'); s.value = 'nl'; s.dispatchEvent(new Event('change')); })()"); pg.wait_for_timeout(600)
    out('P2 seniors.html in Dutch [hero, the science heading]', pg.evaluate("[/Wat je niet gebruikt, verlies je/.test(document.querySelector('[data-i18n=\"hero.h\"]').innerText), document.querySelector('[data-i18n=\"sci.h\"]').innerText]"))
    out('P3 seniors phone [overflow-x]', pg.evaluate(OVER))
    pg.goto(BASE + '/kids.html'); pg.wait_for_timeout(1200)
    pg.evaluate("localStorage.removeItem('lc117-lang')")
    out('P4 kids.html [science section, 3 sources, five steps, reward card, reports card]', pg.evaluate("[!!document.querySelector('#science'), document.querySelectorAll('#src li').length, /Five steps/.test(document.body.innerText) || /Vijf stappen/.test(document.body.innerText), !!document.querySelector('[data-i18n=\"par.4h\"]'), !!document.querySelector('[data-i18n=\"par.1h\"]')]"))
    out('P5 kids phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    c = mkctx(br, 390, 844, True); pg = c.new_page()
    pg.goto(BASE + '/version.json')
    out('E2 embedded copies', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0 }; return [await one('lc129'), await one('lc131'), await one('lc117'), await one('lc125'), await one('lc126'), await one('lc122')] })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
