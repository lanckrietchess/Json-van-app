# r9118 (9.118.0): real Chromium, Supabase stubbed. LC153, the community with four channels, rights per plan and moderation.
#  A. Free: the app opens on #community (General), the Community tab first in the top bar, four channels + People in order, the
#     read-only banner, no composer, likes off, reply form replaced, the owner switch for replies in General, a report, the channel
#     empty state, "just getting started", the way in from a Trim report, People (filter, Add friend).
#  B. Book: post and reply, the book banner, no polls, a milestone prefilled.  C. Pro: the blue banner, a post with a poll, a vote,
#     the Trim report's ready post in Blunders & Questions.  D. VIP: the gold banner, gold posts, "VIP first".  E. Restricted: the
#     pause banner.  F. The owner: counts, the Mod Queue page and its three actions, the settings.  G. Signed out.  H. Home, #upgrades.
#  I. Phone.  J. Build and the pure helpers.
import json as _json, re as _re, os as _os, time as _time
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9115.py')).read().split('\nwith sync_playwright() as p:')[0].split('import json as _json, re as _re')[1])
NOW = int(_time.time() * 1000)
SESS = lambda tok, em: "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: '%s', refresh_token: '', exp: Date.now() + 36e5, email: '%s' }))" % (tok, em)
FREE, BOOK, PRO, VIPS, LOCKED = SESS('y', 'anna@x.be'), SESS('b', 'bert@x.be'), SESS('p', 'petra@x.be'), SESS('v', 'vic@x.be'), SESS('l', 'lou@x.be')
TIER = {'x': 'admin', 'y': 'free', 'b': 'book', 'p': 'pro', 'v': 'vip', 'l': 'book'}
BADGE = {'x': 'coach', 'y': None, 'b': 'book', 'p': 'pro', 'v': 'vip', 'l': 'book'}
CFG = {'start_screen': 'community', 'allow_free_replies_general': False, 'book_channels': ['general', 'milestones', 'blunders', 'brilliant'], 'report_threshold': 3, 'report_threshold_paid': None, 'report_hours': 24, 'lock_hours': 24, 'keep_days': 7}
STATS = {'members': 12, 'posts_7d': 9, 'answered_7d': 5, 'answer_hours': 3.2}
def MEOBJ(tok, cfg=None):
    return {'tier': TIER[tok], 'badge': BADGE[tok], 'cfg': dict(CFG, **(cfg or {})), 'stats': STATS, 'latest': NOW - 6e4,
            'until': NOW + 36e5 if tok == 'l' else None, 'unanswered': 2 if tok == 'x' else None, 'modqueue': 1 if tok == 'x' else None}
ME = lambda tok, cfg=None: "localStorage.setItem('lc153-me', JSON.stringify(%s))" % _json.dumps(dict(MEOBJ(tok, cfg), uid='', at=NOW + 36e5))
P = lambda i, name, title, badge, ky, cat, mine=False, poll=None: {'id': i, 'name': name, 'level': 3, 'created': NOW - i * 60000, 'category': cat, 'pinned': False, 'title': title,
    'preview': title + ' (preview)', 'likes': 2, 'liked': False, 'comments': 1, 'mine': mine, 'score': 2, 'myvote': 0, 'badge': badge, 'kyenzo': ky, 'poll': poll}
POSTS = [P(11, 'Kyenzo', 'Welcome, ask me anything', 'coach', True, 'general'), P(12, 'Petra', 'Which opening next?', 'pro', False, 'general', poll={'options': ['Caro', 'Colle'], 'counts': [3, 1], 'my': None}),
         P(13, 'Fred', 'Hello everyone', None, False, 'general'), P(14, 'Vic', 'Big VIP news', 'vip', False, 'general'),
         P(21, 'Petra', 'Why did I lose?', 'pro', True, 'blunders'), P(22, 'Vic', 'My game vs a 1500', 'vip', False, 'blunders'), P(31, 'Bert', 'New peak: 1500', 'book', False, 'milestones')]
STATE2 = {'cfg': {}}
def sb3(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    tok = ((r.request.headers.get('authorization') or '').split(' ') + [''])[1]
    who = tok if tok in TIER else 'guest'; t = TIER.get(who, 'none')
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; a = args.get('p_a') or {}
        CALLS.append([fn, dict(args, _who=who)])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': who == 'x', 'email': {'x': 'lanckrietchess@gmail.com'}.get(who, who + '@x.be')})
        if fn == 'lc153_me':
            if who == 'guest': return J(r, {'ok': False, 'error': 'auth'})
            return J(r, dict(MEOBJ(who, STATE2['cfg'].get(who)), ok=True))
        if fn == 'lc153_teaser': return J(r, {'ok': True, 'stats': STATS, 'kyenzo': [{'title': 'Welcome, ask me anything', 'category': 'general', 'created': NOW - 864e5}]})
        if fn == 'lc68_cats': return J(r, {'ok': True, 'cats': [{'slug': 'general', 'name': 'General Discussion & Polls'}, {'slug': 'milestones', 'name': 'Wins & Milestones'},
                                                                   {'slug': 'blunders', 'name': 'Blunders & Questions'}, {'slug': 'brilliant', 'name': 'Brilliant Moves'}], 'cfg': {'min_level': 1, 'min_hours': 0, 'hide_at': -5}})
        if fn == 'lc65_c39_list': return J(r, {'ok': True, 'status': 200, 'communities': [{'code': 'main', 'name': 'Lanckriet Chess Community'}]})
        if fn == 'lc65_c39_feed':
            cat = a.get('category') or ''
            return J(r, {'ok': True, 'status': 200, 'posts': [p for p in POSTS if not cat or p['category'] == cat], 'more': False, 'tier': t})
        if fn == 'lc65_c39_post_get':
            pid = int(a.get('id') or 0); po = [x for x in POSTS if x['id'] == pid]
            if not po: return J(r, {'ok': False, 'status': 200, 'reason': 'not_found'})
            return J(r, {'ok': True, 'status': 200, 'post': dict(po[0], body='The full text.'), 'comments': [{'id': 91, 'name': 'Kyenzo', 'level': 9, 'created': NOW, 'body': 'Play c5.', 'likes': 1, 'liked': False, 'mine': False, 'badge': 'coach', 'coach': True},
                                                                                                         {'id': 92, 'name': 'Fred', 'level': 1, 'created': NOW, 'body': 'Same here', 'likes': 0, 'liked': False, 'mine': False, 'badge': None, 'coach': False}]})
        if fn == 'lc65_c39_post':
            if t == 'free': return J(r, {'ok': False, 'status': 200, 'reason': 'read_only', 'tier': t})
            return J(r, {'ok': True, 'status': 200, 'id': 99})
        if fn == 'lc65_c46_me': return J(r, {'ok': True, 'status': 200, 'notices': []})
        if fn == 'lc153_members': return J(r, {'ok': True, 'members': ([] if args.get('p_paid') else [{'uid': 'cccccccc-3333-4333-8333-333333333333', 'name': 'Fred', 'badge': None, 'rating': 1180, 'active': NOW - 36e5, 'friend': None, 'allow': True}])
                                                       + [{'uid': 'aaaaaaaa-1111-4111-8111-111111111111', 'name': 'Vic', 'badge': 'vip', 'rating': 1510, 'active': NOW - 36e5, 'friend': None, 'allow': True}]})
        if fn in ('lc149_friend_request',): return J(r, {'ok': True, 'status': 'pending'})
        if fn == 'lc153_report': return J(r, {'ok': True, 'locked': False})
        if fn == 'lc153_poll_set': return J(r, {'ok': True})
        if fn == 'lc153_poll_vote': return J(r, {'ok': True, 'poll': {'options': ['Caro', 'Colle'], 'counts': [3, 2], 'my': args.get('p_opt')}})
        if fn == 'lc153_unanswered': return J(r, {'ok': True, 'posts': [{'id': 22, 'title': 'My game vs a 1500', 'preview': '1.e4 e5', 'category': 'blunders', 'name': 'Vic', 'badge': 'vip', 'created': NOW - 72e5, 'comments': 0}]} if who == 'x' else {'message': 'not_admin'})
        if fn == 'lc153_modqueue': return J(r, {'ok': True, 'locks': 1, 'items': [{'kind': 'p', 'ref': 13, 'target': 'u1', 'reports': 3, 'reporters': 3, 'reasons': {'spam': 2, 'toxic': 1}, 'last_at': NOW - 6e4,
            'notes': ['link spam'], 'author': 'Fred', 'badge': None, 'body': 'Hello everyone\nBuy followers here', 'channel': 'general', 'post_id': 13, 'locked': True, 'until': NOW + 36e5}]} if who == 'x' else {'message': 'not_admin'})
        if fn == 'lc153_mod_action': return J(r, {'ok': True, 'status': {'approve': 'approved', 'keep': 'kept', 'dismiss': 'dismissed'}[args.get('p_action')], 'locked': args.get('p_action') == 'keep'})
        if fn == 'lc153_cfg_save': return J(r, {'ok': True})
    return sb(r)
def page3(br, tag, url, pre, w=1280, h=900):
    c = mkctx(br, w, h, w < 600)
    pg = c.new_page(); watch(pg, 'r9118-' + tag)
    pg.route(SB + '/**', sb3)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2400); pg.evaluate(CLOSE)
    return c, pg
VT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; })()" % _json.dumps(sel)
def feed(pg, ch=None):
    try: pg.wait_for_function("(c) => { const h = document.querySelector('[data-lc153-feed]'); return !!h && !!h.querySelector('[data-c-feed]') && (!c || !!h.querySelector('[data-c-cat=\"' + c + '\"].on')); }", arg=ch, timeout=10000)
    except Exception: pass
    pg.wait_for_timeout(500)
def tab(pg, t):
    pg.evaluate("document.querySelector('[data-lc153-tab=%s]').click()" % t); pg.wait_for_timeout(600)
    if t != 'people': feed(pg, t)
    else: pg.wait_for_timeout(900)
FEEDTITLES = "[...document.querySelectorAll('[data-lc153-feed] .lc39-post h3')].map(h => h.innerText)"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ================= A. free =================
    CALLS.clear()
    c, pg = page3(br, 'free', APP, FREE + ';' + ME('y')); feed(pg, 'general')
    out('A1 the app opens on the community [hash, General, Social first in the top bar, no separate Community tab]', [pg.evaluate("location.hash"), pg.evaluate("(document.querySelector('.lc153-t.on') || {}).dataset.lc153Tab"),
        pg.evaluate("(() => { const a = document.querySelector('#tabs [data-n5]'); return [a.dataset.n5, a.innerText.trim(), !document.querySelector('[data-lc153-nav]')]; })()")])
    # ---- 9.119.0: the Social menu holds Community first; the Today block on top of the community ----
    pg.evaluate("document.querySelector('#tabs [data-n5=social]').click()"); pg.wait_for_timeout(400)
    out('K1 the Social menu [Community first, then Sparring / Friends]', pg.evaluate("[...document.querySelectorAll('#n5-panel .n5-item')].slice(0, 2).map(a => a.getAttribute('href'))")[:1])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    try: pg.wait_for_function("(() => { const t = document.querySelector('[data-lc153-today]'); return !!t && !t.hidden; })()", timeout=6000)
    except Exception: pass
    out('K2 Today on top of the community [shown, above the channels, today\'s session card, an empty box hidden]', [pg.evaluate("(() => { const t = document.querySelector('[data-lc153-today]'); return !!t && !t.hidden; })()"),
        pg.evaluate("(() => { const t = document.querySelector('[data-lc153-today]'), c = document.querySelector('.lc153-tabs'); return !!(t && c && (t.compareDocumentPosition(c) & 4)); })()"),
        pg.evaluate("!!document.querySelector('[data-lc153-today] [data-lc126-homecard]')"),
        pg.evaluate("[...document.querySelectorAll('[data-lc153-todayb] > *')].filter(x => !x.children.length).every(x => getComputedStyle(x).display === 'none')")])
    pg.evaluate("(() => { if (document.querySelector('[data-lc153-today]').classList.contains('is-min')) document.querySelector('[data-lc153-todaymin]').click(); })()"); pg.wait_for_timeout(200)   # 9.135.0: it starts folded under today's session
    pg.evaluate("document.querySelector('[data-lc153-todaymin]').click()"); pg.wait_for_timeout(300)
    k3a = pg.evaluate("getComputedStyle(document.querySelector('[data-lc153-todayb]')).display")
    pg.evaluate("location.hash = '#openings'"); pg.wait_for_timeout(800); pg.evaluate("location.hash = '#community'"); pg.wait_for_timeout(1500)
    k3b = pg.evaluate("(() => { const b = document.querySelector('[data-lc153-todayb]'); return b ? getComputedStyle(b).display : 'gone'; })()")
    pg.evaluate("document.querySelector('[data-lc153-todaymin]').click()"); pg.wait_for_timeout(300)
    out('K3 Hide folds Today and it stays folded [folded, after leaving and coming back, Show opens it]', [k3a, k3b, pg.evaluate("getComputedStyle(document.querySelector('[data-lc153-todayb]')).display")])
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500)
    out('K4 Home keeps its daily cards [today\'s session on Home, not in a Today block]', [pg.evaluate("!!document.querySelector('#view [data-lc126-homecard]')"), pg.evaluate("!document.querySelector('[data-lc153-today]')")])
    pg.evaluate("location.hash = '#community'"); pg.wait_for_timeout(1200); feed(pg, 'general')
    out('A2 four channels and People, in this order', pg.evaluate("[...document.querySelectorAll('.lc153-t')].map(b => b.innerText.trim())"))
    out('A3 free reads [the banner, General only, no composer, likes off, flags on others]', [pg.evaluate("!!document.querySelector('.lc153-ban.b-free')"), pg.evaluate(FEEDTITLES),
        pg.evaluate("(() => { const c = document.querySelector('[data-lc153-feed] .lc39-comp'); return !c || c.hidden; })()"), pg.evaluate("[...document.querySelectorAll('[data-lc153-feed] [data-like]')].every(b => b.disabled)"),
        pg.evaluate("document.querySelectorAll('[data-lc153-feed] [data-lc153-report]').length")])
    out('A4 badges and banners on posts [coach, pro, vip; Pro blue, VIP gold; a poll for everyone to see, voting off for Free]', [pg.evaluate("[...document.querySelectorAll('[data-lc153-feed] .lc153-bdg')].map(b => b.innerText.toLowerCase())"),
        pg.evaluate("[!!document.querySelector('.lc153-p-pro'), !!document.querySelector('.lc153-p-vip')]"), pg.evaluate("[document.querySelectorAll('[data-lc153-poll] .lc153-opt').length, [...document.querySelectorAll('[data-lc153-poll] .lc153-opt')].every(b => b.disabled)]")])
    pg.evaluate("document.querySelector('[data-lc153-report][data-ref=\"13\"]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("(() => { const b = document.querySelector('.lc153-rep'); b.querySelector('input[value=toxic]').checked = true; b.querySelector('[data-lc153-rnote]').value = 'insults'; b.querySelector('[data-lc153-rsend]').click(); })()"); pg.wait_for_timeout(800)
    out('A5 a report [the reasons, sent with kind, ref, reason, note, thanks]', [[[x.get('p_kind'), x.get('p_ref'), x.get('p_reason'), x.get('p_note')] for x in calls('lc153_report')], 'Thank you' in pg.evaluate(VT('[data-lc153-rmsg]'))])
    pg.evaluate(CLOSE); pg.wait_for_timeout(400)
    tab(pg, 'blunders')
    out('A6 Blunders & Questions [its posts, Kyenzo answered, Review a game first]', [pg.evaluate(FEEDTITLES), pg.evaluate("document.querySelectorAll('[data-lc153-feed] .lc153-ans').length"), pg.evaluate("!!document.querySelector('.lc153-ch a[href=\"#trim\"]')")])
    pg.evaluate("document.querySelector('[data-lc153-feed] [data-open=\"21\"]').click()"); pg.wait_for_timeout(1200)
    out('A7 a thread [Kyenzo marked coach, the reply form replaced for Free]', [pg.evaluate("!!document.querySelector('.lc39-cmt.lc153-coach')"), 'Members reply here' in pg.evaluate(VT('.lc39-cform'))])
    tab(pg, 'brilliant')
    out('A8 an empty channel [its own text, no fake posts]', pg.evaluate(VT('[data-lc153-feed] .lc39-empty')))
    tab(pg, 'milestones')
    out('A9 a channel with one post [just getting started]', 'just getting started' in pg.evaluate(VT('[data-lc153-feed]')))
    html = pg.evaluate("V34.reportExtra({ A: { headers: { White: 'SecretW', Black: 'SecretB', WhiteElo: '1450', BlackElo: '1510', Result: '0-1' }, user: 'w', moves: [{ san: 'e4' }, { san: 'e5' }] } })")
    pg.evaluate("(h) => { const d = document.createElement('div'); d.innerHTML = h; document.querySelector('#view').appendChild(d); d.querySelector('[data-lc153-ask]').click(); }", html); pg.wait_for_timeout(800)
    out('A10 Free under a Trim report [the card, the way in instead of a post]', ['Questions about this game?' in html, pg.evaluate("[...document.querySelectorAll('.sheet-wrap')].some(s => s.innerText.includes('Free members read every channel'))")])
    pg.evaluate(CLOSE); pg.wait_for_timeout(300)
    tab(pg, 'people')
    pg.evaluate("document.querySelector('[data-lc153-add]').click()"); pg.wait_for_timeout(600)
    pg.evaluate("(() => { const c = document.querySelector('[data-lc153-ppl-paid]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1200)
    out('A11 People [Add friend sent, the paid filter asked the server, only Vic then]', [len(calls('lc149_friend_request')), [x.get('p_paid') for x in calls('lc153_members')][-1:], 'Fred' not in pg.evaluate(VT('[data-lc153-ppl]')) and 'Vic' in pg.evaluate(VT('[data-lc153-ppl]'))])
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500)
    out('H1 Home [the community card with the four channels]', pg.evaluate("[...document.querySelectorAll('[data-lc153-home] [data-lc153-tab-go]')].map(a => a.getAttribute('data-lc153-tab-go'))"))
    pg.evaluate("location.hash = '#upgrades'"); pg.wait_for_timeout(1500)
    out('H2 #upgrades [what each plan may do in the community]', pg.evaluate("[...document.querySelectorAll('[data-lc153-upcard] li b')].map(b => b.innerText)"))
    c.close()
    c, pg = page3(br, 'freerep', APP + '#community', FREE + ';' + ME('y', {'allow_free_replies_general': True}) + ";localStorage.setItem('lc153-tab', JSON.stringify('general'))"); feed(pg, 'general')
    pg.evaluate("document.querySelector('[data-lc153-feed] [data-open=\"13\"]').click()"); pg.wait_for_timeout(1200)
    out('A12 the owner switch [Free replies in General: the reply form stays, still no new thread]', [pg.evaluate("!!document.querySelector('[data-lc153-feed] [data-c-csend]')"), 'and reply in General' in pg.evaluate(VT('.lc153-ban'))])
    c.close()
    c, pg = page3(br, 'nostart', APP + '#openings', FREE + ';' + ME('y')); h1 = pg.evaluate("location.hash"); c.close()
    c, pg = page3(br, 'nostart2', APP, FREE); h2 = pg.evaluate("location.hash"); c.close()
    c, pg = page3(br, 'nostart3', APP, FREE + ';' + ME('y', {'start_screen': 'home'})); h3 = pg.evaluate("location.hash"); c.close()
    out('A13 start screen [an address given: stays, no server answer yet: the community anyway, the owner chose Home]', [h1, h2, h3 != '#community'])
    # ================= B. book =================
    CALLS.clear()
    c, pg = page3(br, 'book', APP + '#community', BOOK + ';' + ME('b') + ";localStorage.setItem('lc153-tab', JSON.stringify('general'))"); feed(pg, 'general')
    out('B1 book [the book banner, the composer, likes on, no poll button]', [pg.evaluate("!!document.querySelector('.lc153-ban.b-book')"), pg.evaluate("!document.querySelector('[data-lc153-feed] .lc39-comp').hidden"),
        pg.evaluate("[...document.querySelectorAll('[data-lc153-feed] [data-like]')].some(b => !b.disabled)"), pg.evaluate("!!document.querySelector('[data-lc153-polltoggle]')")])
    tab(pg, 'milestones')
    pg.evaluate("document.querySelector('[data-lc153-ms=peak]').click()"); pg.wait_for_timeout(600)
    out('B2 Wins & Milestones [a rating peak prefilled, posted in milestones]', [pg.evaluate("document.querySelector('[data-lc153-feed] [data-c-title]').value"), pg.evaluate("document.querySelector('[data-lc153-feed] [data-c-cat-sel]').value")])
    pg.evaluate("document.querySelector('[data-lc153-feed] [data-c-send]').click()"); pg.wait_for_timeout(1000)
    out('B3 the post [category milestones]', [x['p_a'].get('category') for x in calls('lc65_c39_post')])
    c.close()
    # ================= C. pro =================
    CALLS.clear()
    c, pg = page3(br, 'pro', APP + '#community', PRO + ';' + ME('p') + ";localStorage.setItem('lc153-tab', JSON.stringify('general'))"); feed(pg, 'general')
    out('C1 Pro [the blue banner, a poll button in General]', [pg.evaluate("!!document.querySelector('.lc153-ban.b-pro')"), pg.evaluate("!!document.querySelector('[data-lc153-polltoggle]')")])
    pg.evaluate("(() => { document.querySelector('[data-lc153-feed] [data-c-open]').click(); const f = document.querySelector('[data-lc153-feed] [data-c-form]'); f.querySelector('[data-c-title]').value = 'Best opening?'; f.querySelector('[data-c-text]').value = 'Vote'; document.querySelector('[data-lc153-polltoggle]').click(); const o = f.querySelectorAll('[data-lc153-po]'); o[0].value = 'Caro'; o[1].value = 'Slav'; f.querySelector('[data-c-send]').click(); })()"); pg.wait_for_timeout(1500)
    out('C2 a post with a poll [the post in General, then the poll on post 99]', [[x['p_a'].get('category') for x in calls('lc65_c39_post')], [[x.get('p_post'), x.get('p_options')] for x in calls('lc153_poll_set')]])
    feed(pg, 'general')
    pg.evaluate("document.querySelector('[data-lc153-vote=\"12\"][data-opt=\"1\"]').click()"); pg.wait_for_timeout(800)
    out('C3 a vote [sent, my choice marked]', [[[x.get('p_post'), x.get('p_opt')] for x in calls('lc153_poll_vote')], pg.evaluate("(document.querySelector('[data-lc153-poll=\"12\"] .lc153-opt.is-my') || {}).innerText || ''")])
    html = pg.evaluate("V34.reportExtra({ A: { headers: { White: 'SecretW', Black: 'SecretB', WhiteElo: '1450', BlackElo: '1510', Result: '0-1' }, user: 'w', moves: [{ san: 'e4' }, { san: 'e5' }, { san: 'Qh5' }, { san: 'Nc6' }] } })")
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1200)
    pg.evaluate("(h) => { const d = document.createElement('div'); d.innerHTML = h; document.querySelector('#view').appendChild(d); d.querySelector('[data-lc153-ask=blunders]').click(); }", html); feed(pg, 'blunders'); pg.wait_for_timeout(900)
    out('C4 the Trim report post [#community, Blunders & Questions, the title, the moves, no names]', [pg.evaluate("location.hash"), pg.evaluate("(document.querySelector('.lc153-t.on') || {}).dataset.lc153Tab"),
        pg.evaluate("document.querySelector('[data-lc153-feed] [data-c-title]').value"),
        pg.evaluate("(() => { const t = document.querySelector('[data-lc153-feed] [data-c-text]').value; return [t.startsWith('My question:'), t.includes('1.e4 e5 2.Qh5 Nc6'), t.includes('lost'), t.includes('Secret')]; })()")])
    c.close()
    # ================= D. VIP =================
    c, pg = page3(br, 'vip', APP + '#community', VIPS + ';' + ME('v') + ";localStorage.setItem('lc153-tab', JSON.stringify('general'))"); feed(pg, 'general')
    before = pg.evaluate(FEEDTITLES)
    pg.evaluate("(() => { const c = document.querySelector('[data-lc153-vipfirst]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); })()"); feed(pg, 'general'); pg.wait_for_timeout(500)
    out('D1 VIP [the gold banner, VIP first puts the VIP post on top]', [pg.evaluate("!!document.querySelector('.lc153-ban.b-vip')"), before[:1], pg.evaluate(FEEDTITLES)[:1]])
    c.close()
    # ================= E. restricted =================
    c, pg = page3(br, 'locked', APP + '#community', LOCKED + ';' + ME('l')); feed(pg)
    out('E1 a paused member [the pause banner with the time]', [pg.evaluate("!!document.querySelector('.lc153-ban.b-locked')"), 'paused until' in pg.evaluate(VT('.lc153-ban'))])
    c.close()
    # ================= F. the owner =================
    CALLS.clear()
    c, pg = page3(br, 'owner', APP + '#community', OWNER + ';' + ME('x')); feed(pg)
    pg.evaluate("document.querySelector('#tabs [data-n5=social]').click()"); pg.wait_for_timeout(400)
    out('K5 the owner\'s number on Community in the Social menu', pg.evaluate("(document.querySelector('#n5-panel a[href=\"#community\"] .lc153-num') || {}).innerText"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    out('F1 the owner [3 waiting on the Social button, the coach banner, questions and the Mod Queue in the header]', [pg.evaluate("(document.querySelector('#tabs [data-n5=social] .lc153-num') || {}).innerText"), pg.evaluate("!!document.querySelector('.lc153-ban.b-coach')"),
        '2 questions' in pg.evaluate(VT('[data-lc153-queue]')), pg.evaluate("!!document.querySelector('.lc153-hd a[href=\"#mod-queue\"]')")])
    pg.evaluate("location.hash = '#mod-queue'"); pg.wait_for_timeout(1500)
    Qt = pg.evaluate(VT('[data-lc153-mq]'))
    out('F2 the Mod Queue [the item, paused, who and why, the three actions]', ['Fred' in Qt, 'paused until' in Qt.lower(), 'Spam ×2, Toxic' in Qt, 'Buy followers' in Qt,
        pg.evaluate("[...document.querySelectorAll('[data-lc153-mod]')].map(b => b.innerText)")])
    for act in ('approve', 'keep', 'dismiss'):
        pg.evaluate("document.querySelector('[data-lc153-mod=%s]').click()" % act); pg.wait_for_timeout(900)
    out('F3 the three actions reach the server', [[x.get('p_kind'), x.get('p_ref'), x.get('p_action')] for x in calls('lc153_mod_action')])
    pg.evaluate("document.querySelector('[data-lc153-settings]').click()"); pg.wait_for_timeout(600)
    pg.evaluate("""(() => { const b = document.querySelector('.lc153-set'); b.querySelector('[data-lc153-c=start_screen]').value = 'home'; b.querySelector('[data-lc153-c=allow_free_replies_general]').checked = true;
      b.querySelector('[data-lc153-bc=brilliant]').checked = false; b.querySelector('[data-lc153-c=report_threshold]').value = '4'; b.querySelector('[data-lc153-c=report_threshold_paid]').value = '6'; b.querySelector('[data-lc153-csave]').click(); })()"""); pg.wait_for_timeout(800)
    s = (calls('lc153_cfg_save') or [{}])[-1].get('p', {})
    out('F4 the settings [start Home, free replies in General, book channels, thresholds]', [s.get('start_screen'), s.get('allow_free_replies_general'), s.get('book_channels'), s.get('report_threshold'), s.get('report_threshold_paid')])
    out('F5 the admin menu has the Mod Queue', 'Community Mod Queue' in open(_os.path.join(_os.path.dirname(SHOTS), '..', 'app.html')).read())
    c.close()
    # ================= G. signed out =================
    c, pg = page3(br, 'guest', APP + '#community', '')
    try: pg.wait_for_function("!!document.querySelector('.lc153-lock h2')", timeout=10000)
    except Exception: pass
    out('G1 signed out [the four channels explained, the numbers, the sign-in]', ['Where serious improvers train together' in pg.evaluate(VT('.lc153')), '5 questions answered by Kyenzo this week' in pg.evaluate(VT('.lc153')), pg.evaluate("!!document.querySelector('.lc153 .lc39-gate')")])
    c.close()
    # ================= I. phone =================
    c, pg = page3(br, 'phone', APP + '#community', FREE + ';' + ME('y'), 390, 844); feed(pg)
    out('I1 phone 390 [no sideways scroll, the channel row scrolls on its own, Social first in the top bar, buttons 44 px]', [pg.evaluate(OVER), pg.evaluate("(() => { const t = document.querySelector('.lc153-tabs'); return t.scrollWidth > t.clientWidth; })()"),
        pg.evaluate("(document.querySelector('#tabs [data-n5]') || {}).dataset.n5"), pg.evaluate("Math.min(...[...document.querySelectorAll('.lc153-ban .btn, .lc153-t')].map(b => b.getBoundingClientRect().height)) >= 44")])
    pg.screenshot(path=SHOTS + '/r9118-phone-free.png')
    # ================= J. build and pure helpers =================
    root = open(_os.path.join(_os.path.dirname(SHOTS), '..', 'lc153.js')).read().strip()
    app = open(_os.path.join(_os.path.dirname(SHOTS), '..', 'app.html')).read()
    out('J1 build [lc153 inline equal, init + afterRender wired, version]', [root in app, 'LC153.init()' in app and 'LC153.afterRender(route)' in app, pg.evaluate("CONFIG.version")])
    out('J2 rights [post reply like poll: free / free+switch / free+switch elsewhere / book / book in a closed channel / pro / vip]', pg.evaluate("""(() => { const r = LC153._t.rights, c = { book_channels: ['general', 'milestones'] };
      const k = x => [x.post, x.reply, x.like, x.poll].map(Number).join('');
      return [k(r('free', 'general', {})), k(r('free', 'general', { allow_free_replies_general: true })), k(r('free', 'blunders', { allow_free_replies_general: true })), k(r('book', 'general', c)), k(r('book', 'brilliant', c)), k(r('pro', 'general', {})), k(r('vip', 'blunders', {}))]; })()"""))
    out('J3 startOk [bare open, #home given, ?u=, the DM road, start = home, pwa source]', pg.evaluate("""(() => { const s = LC153._t.startOk, b = { signed: true, onboarded: true, hash: '', search: '', cfgStart: 'community' };
      return [s(b), s(Object.assign({}, b, { hash: '#home' })), s(Object.assign({}, b, { search: '?u=x&site=chesscom' })), s(Object.assign({}, b, { dm: true })), s(Object.assign({}, b, { cfgStart: 'home' })), s(Object.assign({}, b, { search: '?source=pwa' }))]; })()"""))
    out('J4 the numbers worth showing [small numbers stay hidden]', pg.evaluate("[LC153._t.statLines({ answered_7d: 2, members: 4 }).length, LC153._t.statLines({ answered_7d: 7, answer_hours: 0.4, members: 30 })]"))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs[:12]: print('  ', e)
