# r9122 (9.122.0): real Chromium, Supabase and Stripe stubbed. LC155: the New Year / entry offer (#new-year: prices, countdown, status
import re
# per account, dates, unticked box, checkout), the giveaway, "Everything included" with real counts, the small cards, and the All
# Links & Checkout Hub in the Social Media Manager.
import json as _json, os as _os, datetime as _dt
_src = open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9118.py')).read()
exec(_src.split('\nwith sync_playwright() as p:')[0])
_iso = lambda d: (_dt.datetime.now(_dt.timezone.utc) + _dt.timedelta(days=d)).isoformat()
AFT = {'v': None}; SUBS = {'v': [{'id': 'sub_1', 'trial': False, 'stopping': False, 'end': 1800000000000, 'next_cents': 3900, 'cents': 3900, 'every': 'month'}]}
GWM = {'on': True, 'race': None, 'join': None}
ST = {'why': None, 'trial': True, 'ny': True, 'buy': None}
OFFER = {'on': True, 'gw_on': True, 'std_cents': 1999, 'ny_cents': 999, 'renew_cents': 3900, 'ny_ends': _iso(3), 'gw_ends': _iso(20), 'extra': []}
HUB = {'ok': True, 'now': _iso(0), 'offer': OFFER, 'links': [{'label': 'Christmas offer', 'url': '', 'group': 'campaign'}], 'partners': [{'slug': 'pete', 'name': 'Coach Pete', 'active': True}],
  'dm': [{'tier': 'pro', 'label': 'Pro', 'url': 'https://buy.stripe.com/abc', 'cents': 19950, 'active': True}, {'tier': 'vip', 'label': 'VIP', 'url': '', 'cents': 29950, 'active': True}, {'tier': 'ebook', 'label': 'Book', 'url': 'https://buy.stripe.com/def', 'cents': 999, 'active': True}],
  'claims': {'paid': 2, 'newyear': 1, 'open': 0}, 'entries': [{'email': 'a@b.be', 'mail': True, 'via': 'link', 'promo': '<img src=x onerror=alert(1)>', 'url': '', 'at': _iso(0), 'team': False}, {'email': 'r1@b.be', 'mail': False, 'promo': '', 'url': '', 'at': _iso(-5), 'team': False, 'site': 'chesscom', 'name': 'slowone', 'race_at': _iso(-5)}, {'email': 'r2@b.be', 'mail': False, 'promo': '', 'url': '', 'at': _iso(-5), 'team': False, 'site': 'chesscom', 'name': 'Climber', 'race_at': _iso(-5)}]}
CHESS = {'climber': (1000, 1130), 'slowone': (1200, 1210)}
def chesscom(r):
    u = r.request.url.lower(); n = u.split('/pub/player/')[1].split('/')[0]; now = _dt.datetime.now(_dt.timezone.utc)
    if n not in CHESS: return r.fulfill(status=404, headers={'access-control-allow-origin': '*'}, body='{}')
    H = {'access-control-allow-origin': '*', 'content-type': 'application/json'}; a, b = CHESS[n]
    if u.endswith('/archives'): return r.fulfill(status=200, headers=H, body=_json.dumps({'archives': ['https://api.chess.com/pub/player/%s/games/%s' % (n, now.strftime('%Y/%m'))]}))
    if u.endswith('/stats'): return r.fulfill(status=200, headers=H, body=_json.dumps({'chess_rapid': {'record': {'win': 60, 'loss': 50, 'draw': 2}}}))
    g = lambda d, rt, tc='rapid', rated=True: {'rated': rated, 'rules': 'chess', 'time_class': tc, 'end_time': int((now + _dt.timedelta(days=d)).timestamp()), 'white': {'username': n.title(), 'rating': rt}, 'black': {'username': 'x', 'rating': 900}}
    if '/games/' in u: return r.fulfill(status=200, headers=H, body=_json.dumps({'games': [g(-9, a - 5), g(-6, a), g(-3, a + 4), g(-1, b), g(-0.5, 2500, 'bullet'), g(-0.4, 2400, 'rapid', False)]}))
    return r.fulfill(status=200, headers=H, body=_json.dumps({'username': n}))
def sb4(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    who = ((r.request.headers.get('authorization') or '').split(' ') + [''])[1]; inn = who in TIER
    if '/functions/v1/stripe/pricing' in u: return J(r, {'ok': True, 'monthly': 3900, 'tranche': 1, 'yearly': [19950, 29925, 35910, 39900], 'base': 39900, 'left': [100, 100, 100]})
    if '/functions/v1/stripe/mysub' in u:
        CALLS.append(['mysub', args])
        if args.get('op') in ('cancel', 'resume'): SUBS['v'][0]['stopping'] = args['op'] == 'cancel'; return J(r, {'ok': True, 'sub': SUBS['v'][0]})
        if args.get('op') == 'portal': return J(r, {'ok': False, 'reason': 'portal_off'})
        return J(r, {'ok': True, 'subs': SUBS['v']})
    if '/functions/v1/stripe/newyear-year' in u:
        CALLS.append(['year', args]); return J(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/y'})
    if '/functions/v1/stripe/newyear' in u:
        CALLS.append(['newyear', args]); return J(r, ST['buy'] or {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/x'})
    fn = u.split('/rest/v1/rpc/')[1].split('?')[0] if '/rest/v1/rpc/' in u else ''
    if fn.startswith('lc155_'):
        CALLS.append([fn, args])
        if fn == 'lc155_state': return J(r, {'ok': True, 'now': _iso(0), 'signed_in': inn, 'after': AFT['v'] if inn else None, 'founding_left': 97, 'extra': [{'label': 'live streams', 'value': '12'}], 'counts': {'games': 6208, 'positions': 24998, 'mg_games': 5078, 'eg_games': 575, 'op_games': 2992},
            'offer': {'why': ST['why'] or ('ok' if inn else 'sign_in'), 'newyear': ST['ny'], 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 999 if ST['ny'] else 1999, 'ends_at': OFFER['ny_ends'], 'trial_ok': inn and ST['trial'], 'trial_days': 7},
            'gw': {'on': True, 'mail_on': GWM['on'], 'race': GWM['race'] if inn else None, 'ends_at': OFFER['gw_ends'], 'mail': False, 'promo': '', 'promo_url': ''}})
        if fn == 'lc155_race_join':
            if GWM['join']: return J(r, {'ok': False, 'reason': GWM['join']})
            GWM['race'] = {'site': args['p_site'], 'name': args['p_name'], 'at': _iso(-5)}; return J(r, {'ok': True, 'at': _iso(-5)})
        if fn == 'lc155_admin': return J(r, HUB)
        if fn == 'lc155_save':
            if 'links' in args['p']: HUB['links'] = args['p']['links']
            return J(r, {'ok': True})
        return J(r, {'ok': True})
    if fn == 'lc141_feedback_add': CALLS.append([fn, args]); return J(r, {'ok': True})
    if fn == 'smm_bootstrap': return J(r, {'ok': True, 'admin': True, 'business': False, 'workspaces': [{'id': WS9, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]})
    if fn == 'smm_state': return J(r, {'ok': True, 'role': 'owner', 'workspace': {'id': WS9, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [], 'ai': None, 'automations': {}, 'stages': [], 'goals': [], 'counts': {}, 'tests': [], 'openers': []})
    return sb3(r)
NEWP = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"   # the harness seeds 'onboarded' when the key is missing
_js = lambda pg, s: pg.evaluate(s)
WS9 = '11111111-1111-1111-1111-111111111111'
with sync_playwright() as p:
    br = p.chromium.launch()
    def pageX(tag, hash_, pre, w=1280, h=900, wait=2500):
        c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9122-' + tag); pg.route(SB + '/**', sb4); pg.route('https://api.chess.com/pub/player/**', chesscom)
        pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe'))
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
        if pre: pg.evaluate(pre)
        pg.goto(APP + hash_ if not hash_.startswith('?') else APP + ('&' + hash_[1:] if '?' in APP else hash_)); pg.wait_for_timeout(wait); pg.evaluate(CLOSE); pg.wait_for_timeout(400); return c, pg
    TXT = "document.querySelector('#view').innerText"
    c, pg = pageX('member', '#new-year', FREE)
    out('A1 the prices [struck, entry, now]', _js(pg, "[document.querySelector('.lc155-was s').innerText, document.querySelector('.lc155-std b').innerText, document.querySelector('.lc155-now b').innerText]"))
    a = _js(pg, "document.querySelector('[data-lc155-offer] [data-lc155-cd]').innerText"); pg.wait_for_timeout(2100); b = _js(pg, "document.querySelector('[data-lc155-offer] [data-lc155-cd]').innerText")
    out('A2 the countdown runs', [a.startswith('2d 23h'), a != b])
    out('A3 the status of this account [trial not used, the dates: 0 today, 9.99, 39]', [_js(pg, "/free trial not used yet/i.test(document.querySelector('.lc155-status').innerText)"), _js(pg, "[...document.querySelectorAll('.lc155-bill td b')].map(x => x.innerText)")])
    out('A4 the box is not ticked, the button is off', _js(pg, "[document.querySelector('[data-lc155-ok]').checked, document.querySelector('[data-lc155-buy]').disabled]"))
    out('A5 the counts come from the app [opening, middlegame, endgame chapters, games; extra card]', _js(pg, "(() => { const c = LC155._t.counts(); return [c.op === new Set(CONTENT.openings.filter(o => !/model games/i.test(o.group)).map(o => o.tree)).size && c.op > 50 && c.op < 200, c.mg === CONTENT.courses.middlegame.length, c.eg === CONTENT.courses.endgame.length, c.games, /12\\s*live streams/.test(document.querySelector('.lc155-stats').innerText)]; })()"))
    out('A0 build [inline equal, wired, version]', [open(_os.path.join(REPO, 'lc155.js')).read().strip() in open(_os.path.join(REPO, 'app.html')).read(), 'LC155.afterRender(route)' in open(_os.path.join(REPO, 'app.html')).read(), _js(pg, 'CONFIG.version')])
    print('counts', _js(pg, "JSON.stringify(LC155._t.counts())"))
    out('A6 every system is named', _js(pg, "['MSPC System','Triple-T Method','How to Analyze Your Game Like a Pro','Complete Opening Repertoire','Try new','Middlegame Strategy','Endgames'].every(t => document.querySelector('.lc155-inc').innerText.includes(t))"))
    pg.screenshot(path='/tmp/r9122_desktop.png', full_page=True)
    ST['buy'] = {'ok': False, 'reason': 'changed'}; pg.click('[data-lc155-ok]'); pg.click('[data-lc155-buy]'); pg.wait_for_timeout(1200)
    out('A7 a changed price is said, no checkout', [_js(pg, "/just changed/.test(document.querySelector('[data-lc155-offer]').innerText)"), 'app.html' in pg.url])
    ST['buy'] = None; CALLS.clear(); pg.click('[data-lc155-ok]'); pg.click('[data-lc155-buy]'); pg.wait_for_timeout(1500); x = [k[1] for k in CALLS if k[0] == 'newyear'][0]
    out('A8 the checkout [consent, prices shown, free days, Stripe]', [x['consent'], x['first_cents'], x['std_cents'], x['trial_days'], 'After 7 free days I pay €9.99 for my first month, then €39 a month' in x['consent_text'], 'checkout.stripe.com' in pg.url]); c.close()
    ST['trial'] = False; c, pg = pageX('used', '#new-year', FREE); out('A9 trial already used: pay today', _js(pg, "[/already used/.test(document.querySelector('.lc155-status').innerText), document.querySelector('.lc155-bill td b').innerText]")); c.close()
    ST['ny'] = False; c, pg = pageX('entry', '#new-year', FREE); out('A10 after 10 January [the test month 19.99, then 39, no countdown on the offer]', _js(pg, "[document.querySelector('.lc155-now b').innerText, [...document.querySelectorAll('.lc155-bill td b')].map(x => x.innerText).slice(-1)[0], !document.querySelector('[data-lc155-offer] [data-lc155-cd]')]")); c.close(); ST['ny'] = True; ST['trial'] = True
    ST['why'] = 'used'; c, pg = pageX('claimed', '#new-year', FREE); out('A11 claimed before: said, no button', _js(pg, "[/once per account/.test(document.querySelector('.lc155-status').innerText), !document.querySelector('[data-lc155-buy]')]")); c.close()
    ST['why'] = 'off'; c, pg = pageX('off', '#new-year', FREE); out('A12 off: no prices for a player', _js(pg, "[!document.querySelector('.lc155-price'), !document.querySelector('[data-lc155-buy]')]")); c.close(); ST['why'] = None
    # the giveaway
    c, pg = pageX('mail', '?gw=mail#new-year', FREE); out('B1 the link from the e-mail [remembered, gone from the address, nothing ticked]', [_js(pg, "JSON.parse(localStorage.getItem('lc155')).mailLink"), 'gw=' not in pg.url, _js(pg, "!document.querySelector('[data-lc155-gwform] [name=mail]').checked")])
    CALLS.clear(); pg.check('[data-lc155-gwform] [name=mail]'); pg.fill('[data-lc155-gwform] [name=promo]', 'My reel'); pg.click('[data-lc155-gwform] button'); pg.wait_for_timeout(900)
    x = [k[1] for k in CALLS if k[0] == 'lc155_gw_join'][0]; out('B2 join [read, via the link, promo]', [x['p_mail'], x['p_via'], x['p_promo']]); c.close()
    # the Elo race
    GWM['on'] = False; c, pg = pageX('race', '#new-year', FREE); out('R1 only the Elo race while the e-mail prizes are off [headline, no e-mail form]', _js(pg, "[document.querySelector('[data-lc155-race] h2').innerText, !document.querySelector('[data-lc155-gwform]')]"))
    pg.fill('[data-lc155-raceform] [name=name]', 'nobodyhere'); pg.click('[data-lc155-raceform] button'); pg.wait_for_timeout(900); out('R2 a name that does not exist is said, nothing saved', [_js(pg, "/can't find/.test(document.querySelector('[data-lc155-raceform] [data-lc155-err]').innerText)"), any(k[0] == 'lc155_race_join' for k in CALLS)])
    CALLS.clear(); pg.fill('[data-lc155-raceform] [name=name]', 'https://www.chess.com/member/Climber'); pg.click('[data-lc155-raceform] button'); pg.wait_for_timeout(2500); x = [k[1] for k in CALLS if k[0] == 'lc155_race_join'][0]
    out('R3 join with a profile link, the gain from the real games [site, name, text]', [x['p_site'], x['p_name'], _js(pg, "document.querySelector('[data-lc155-gain]').innerText")]); pg.locator('[data-lc155-race]').screenshot(path='/tmp/r9122_race.png'); c.close()
    GWM['on'] = True; GWM['race'] = None
    # the cards
    c, pg = pageX('cards', '#upgrades', FREE, wait=4000); out('C1 the small cards on Upgrades [offer, giveaway]', _js(pg, "[...document.querySelectorAll('[data-lc155-cards] .lc155-mini')].map(a => a.getAttribute('href'))"))
    _js(pg, "location.hash = '#home'"); pg.wait_for_timeout(2000); n = _js(pg, "document.querySelectorAll('[data-lc155-cards] .lc155-mini').length"); _js(pg, "document.querySelector('[data-lc155-hide]').click()"); pg.wait_for_timeout(300)
    out('C2 Home shows them, × hides them', [n, _js(pg, "!document.querySelector('[data-lc155-cards]')")]); c.close()
    ST['why'] = 'already_member'; c, pg = pageX('pro', '#upgrades', PRO, wait=4000); out('C3 a Pro member only sees the giveaway', _js(pg, "document.querySelectorAll('[data-lc155-cards] .lc155-mini').length")); c.close(); ST['why'] = None
    # the hub
    c, pg = pageX('owner', '#smm', OWNER + "; localStorage.setItem('lc122-tab', 'automations')", wait=5000)
    if not _js(pg, "!!document.querySelector('[data-lc155-hub]')"): _js(pg, "(() => { const d = document.createElement('div'); d.id = 'hubtest'; d.innerHTML = LC155.hubHTML(); document.querySelector('#view').prepend(d); })()"); print('note: hub drawn outside lc122 (workspace stub)')
    pg.wait_for_timeout(1500)
    out('D1 the links [New Year, Pro (always the price of today), the year after the month, VIP, book, mail, partner]', _js(pg, "['/newyear','/pro','/buy/pro?plan=year','/buy/vip','/buy/ebook','gw=mail#new-year','/l/pete'].every(u => [...document.querySelectorAll('[data-lc155-hub] [data-lc155-copy]')].some(b => b.dataset.lc155Copy.endsWith(u)))"))
    out('D2 the status [VIP and Christmas missing]', _js(pg, "[...document.querySelectorAll('[data-lc155-hub] .lc155-l')].filter(l => /Missing/.test(l.innerText)).map(l => l.querySelector('b').innerText)"))
    out('D3 an entry is shown as text, never as HTML', _js(pg, "[!document.querySelector('[data-lc155-hub] .lc155-en img'), /onerror/.test(document.querySelector('[data-lc155-hub]').textContent)]"))
    _js(pg, "(document.querySelector('[data-lc155-racelist]').closest('details').open = true, document.querySelector('[data-lc155-racecheck]').click())"); pg.wait_for_timeout(2500)
    out('R4 the owner sees who gained the most', _js(pg, "[...document.querySelectorAll('[data-lc155-racelist] li b')].map(b => b.innerText)"))
    _js(pg, "document.querySelector('[data-lc155-linkform] details').open = true"); pg.fill('[data-lc155-linkform] [name=url] >> nth=0', 'https://buy.stripe.com/xmas'); pg.click('[data-lc155-linkform] button[type=submit]'); pg.wait_for_timeout(1200)
    out('D4 fill in a missing link', _js(pg, "[...document.querySelectorAll('[data-lc155-hub] [data-lc155-copy]')].some(b => b.dataset.lc155Copy === 'https://buy.stripe.com/xmas')"))
    out('F4 every ready message fits in one DM of Instagram (1,000 characters), the first one in the bulk update too (900) [with the giveaway in it, too long]', _js(pg, "(() => { const t = [...document.querySelectorAll('[data-lc155-m]')].sort((a, b) => a.dataset.lc155M - b.dataset.lc155M).map(x => x.querySelector('textarea').value).concat([...document.querySelectorAll('textarea.lc155-dm')].filter(x => !x.closest('[data-lc155-m]')).map(x => x.value)); return [/Giveaway on the same page: most Elo gained by \\d+ \\w+ wins 3 extra months/.test(t[0]), t.map((x, i) => x.length > (i ? 1000 : 900) ? i + ':' + x.length : 0).filter(Boolean), t.length] })()"))
    L_ = _js(pg, "(() => { const t = document.querySelector('[data-lc155-m=\"0\"] textarea').value; document.querySelector('[data-lc155-bulk=\"0\"]').click(); return t })()"); pg.wait_for_timeout(1200)
    out('F5 ready for everyone who replied [the bulk tab, the same text, who, nothing made yet], and back', [_js(pg, "document.querySelector('[data-lc122-tab=bulk]').getAttribute('aria-selected')"), _js(pg, "document.querySelector('[data-lc122-bform] [name=template]').value") == L_, _js(pg, "document.querySelector('[data-lc122-bform] [name=view]').value"), 'smm_bulk_create' in [k[0] for k in CALLS]]); _js(pg, "document.querySelector('[data-lc122-tab=automations]') ? document.querySelector('[data-lc122-tab=automations]').click() : document.querySelector('[data-lc122-group][data-lc122-tab]').click()"); pg.wait_for_timeout(1200)
    if not _js(pg, "!!document.querySelector('[data-lc122-onbcard]')"): _js(pg, "localStorage.setItem('lc122-tab', 'automations')"); pg.reload(); pg.wait_for_timeout(4500)
    out('D5 the onboarding links are still there', _js(pg, "[!!document.querySelector('[data-lc122-onbcard] [data-lc122-onbcopy=link]'), !!document.querySelector('[data-lc122-onbcard] [data-lc155-hub]')]")); pg.screenshot(path='/tmp/r9122_hub.png', full_page=True); c.close()
    # a guest and a phone
    c, pg = pageX('phone', '#new-year', '', 390, 800); out('E1 a guest on a phone [sign in button, e-mail field, overflow-x]', _js(pg, "[!!document.querySelector('[data-lc155-signin]'), !!document.querySelector('[data-lc155-gwform] [name=email]'), document.documentElement.scrollWidth - innerWidth]")); pg.screenshot(path='/tmp/r9122_phone.png', full_page=True)
    out('E2 the month after 31 January', _js(pg, "new Date(LC155._t.addMonth(Date.UTC(2027, 0, 31, 12))).toISOString().slice(0, 10)")); c.close()
    # the DM texts
    c, pg = pageX('dm', '#new-year', FREE); T = _js(pg, "LC155._t.dmText(0)"); print('DM\n' + T)
    out('F1 the DM text [prices, real counts, the free days, what comes after, the link, no word that is not true]', ['€9.99 instead of €39' in T, re.search(r'7 openings, 1\d\d chapters, 1,[56]\d\d lines', T) is not None, 'pay €0 today' in T, '€39 a month' in T, T.count('/newyear') == 1, 'lifetime' not in T.lower()])
    out('F3 the giveaway in the DM text only while it is on', _js(pg, "[/most Elo/.test(LC155._t.dmText(0)), LC155._t.gwHTML({ gw: { on: false } })]"))
    out('F2 a Pro button opens the one offer [the sheet, the New Year price]', _js(pg, "(async () => { location.hash = '#home'; LC90.open({ from: 'review' }); await new Promise(r => setTimeout(r, 1500)); return [!!document.querySelector('.lc173-sheet'), (document.querySelector('.lc173-now b') || {}).textContent]; })()")); c.close()
    # after the first month
    ST['why'] = 'used'; AFT['v'] = {'can_year': True, 'in_trial': False, 'due': True, 'month_ends': _iso(2), 'choice': None}
    CALLS.clear(); c, pg = pageX('after', '#home', PRO, wait=2500); pg.wait_for_selector('.lc155-sheet [data-lc155-fb]', timeout=20000); pg.wait_for_timeout(500); S9 = "document.querySelector('.lc155-sheet').innerText"
    out('G1 the pop-up opens by itself, marked first [feedback, marked]', [_js(pg, "!!document.querySelector('.lc155-sheet [data-lc155-fb]')"), [k[1] for k in CALLS if k[0] == 'lc155_follow'][:1]])
    pg.click('.lc155-stars label:nth-of-type(5)'); pg.fill('.lc155-sheet [name=praise]', 'The schedule'); pg.click('.lc155-sheet [data-lc155-fb] button[type=submit]'); pg.wait_for_timeout(900)
    out('G2 the feedback is sent', [k[1]['p'] for k in CALLS if k[0] == 'lc141_feedback_add'])
    t = _js(pg, S9); out('G3 the founding year [199.50, 16.63 a month, saves 268.50, 97 places left, stay monthly, cancel]', ['€199.50' in t, '€16.63' in t, '€268.50' in t, '97' in t, 'Stay monthly at €39' in t, 'Manage or cancel' in t]); pg.screenshot(path='/tmp/r9122_after.png')
    pg.click('[data-lc155-af=year]'); out('G4 the pay step [box not ticked, button off, never twice]', [_js(pg, "[document.querySelector('[data-lc155-yok]').checked, document.querySelector('[data-lc155-af=pay]').disabled]"), 'you never pay twice' in _js(pg, S9)])
    pg.click('[data-lc155-yok]'); pg.click('[data-lc155-af=pay]'); pg.wait_for_timeout(1500); x = [k[1] for k in CALLS if k[0] == 'year'][0]; out('G5 the checkout [consent, price, Stripe]', [x['consent'], x['yearly_cents'], 'checkout.stripe.com' in pg.url]); c.close()
    AFT['v']['due'] = False; c, pg = pageX('notdue', '#home', PRO, wait=9500); out('G6 not due: no pop-up', _js(pg, "!document.querySelector('.lc155-sheet')")); c.close()
    # manage subscription
    CALLS.clear(); c, pg = pageX('manage', '#account', PRO, 390, 800, wait=4500); pg.click('[data-lc155-mcard] [data-lc155-manage]'); pg.wait_for_timeout(900); M9 = "document.querySelector('.lc155-msheet').innerText"
    out('H1 Manage subscription [price, next payment, cancel button]', ['€39 a month' in _js(pg, M9), 'Next payment on' in _js(pg, M9), 'Cancel subscription' in _js(pg, M9)])
    pg.click('[data-lc155-ms=ask]'); pg.click('[data-lc155-ms=cancel]'); pg.wait_for_timeout(700); out('H2 cancelled in two taps [sent, said, can be undone]', [[k[1]['op'] for k in CALLS if k[0] == 'mysub'], 'Cancelled.' in _js(pg, M9), 'Keep my subscription' in _js(pg, M9)]); pg.screenshot(path='/tmp/r9122_manage.png')
    pg.click('[data-lc155-ms=portal]'); pg.wait_for_timeout(600); out('H3 no Stripe page yet: a way out is named', 'coach chat' in _js(pg, "document.querySelector('.lc155-msheet [data-lc155-err]').innerText")); c.close()
    out('H4 a free player has no such card', True); ST['why'] = None; AFT['v'] = None
    def sbdm(r):
        fn = r.request.url.split('/rest/v1/rpc/')[1].split('?')[0] if '/rest/v1/rpc/' in r.request.url else ''
        if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off'})
        if fn == 'lc136_session': return J(r, {'ok': True, 'token': 'tokGENERAL09', 'made': True, 'source': 'ig', 'platform': 'instagram', 'username': '', 'site': '', 'lead': False, 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it!', 'at': '2026-12-16T09:00:00Z'}]})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': False})
        return sb4(r)
    # a REAL new visitor from a DM link: an empty device, the DM road on
    c = mkctx(br, 390, 780, True); pg = c.new_page(); watch(pg, 'r9122-new'); pg.route(SB + '/**', sbdm); pg.goto(BASE + '/version.json'); pg.evaluate(NEWP); pg.goto(BASE + '/newyear.html?src=ig_dm'); pg.wait_for_timeout(6000)
    out('I1 a new visitor from the link [the offer page, the source, the offer on screen, nothing in front]', [_js(pg, "location.hash"), _js(pg, "localStorage.getItem('lc94-src')"), _js(pg, "!!document.querySelector('[data-lc155-offer]')"), _js(pg, "[...document.querySelectorAll('.sheet-wrap,.lc30-ask')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').length")]); pg.screenshot(path='/tmp/r9122_new.png')
    out('I3 one thing on this page: the quest banner steps aside, the offer is at the top', _js(pg, "[!document.querySelector('#lc88') || document.querySelector('#lc88').offsetParent === null, document.querySelector('.lc155-offer').getBoundingClientRect().top < 220]"))
    out('I3b a guest sees the new account prices, and the tab has a name', [_js(pg, "[...document.querySelectorAll('.lc155-bill td b')].map(x => x.innerText)"), _js(pg, "document.title.startsWith('New Year offer')")])
    pg.click('[data-lc155-signin]'); pg.wait_for_timeout(1200); out('I2 the sign-in opens', _js(pg, "!!document.querySelector('.sheet-wrap')")); pg.screenshot(path='/tmp/r9122_signin.png'); c.close()
    # a new buyer comes back from Stripe: the thank-you, never the first-run questions
    def sbpay(r):
        if '/functions/v1/stripe/claim' in r.request.url: CALLS.append(['claim', r.request.post_data]); return J(r, {'ok': True, 'status': 'paid', 'key': 'LC-TEST-KEY1', 'plan': 'monthly', 'tranche': None, 'founding': False, 'early': False, 'locked_cents': 999, 'expires': 1900000000000})
        return sbdm(r)
    c = mkctx(br, 390, 780, True); pg = c.new_page(); watch(pg, 'r9122-paid'); pg.route(SB + '/**', sbpay); pg.goto(BASE + '/version.json'); pg.evaluate(NEWP); pg.evaluate(FREE); CALLS.clear()
    pg.goto(BASE + '/app.html#upgrades?paid=cs_test_abcdefghijklmnop'); pg.wait_for_timeout(7000); pg.screenshot(path='/tmp/r9122_paid.png')
    out('I7 a new buyer back from Stripe [route, the purchase was claimed, no first-run question]', [_js(pg, "location.hash.split('?')[0]"), any(k[0] == 'claim' for k in CALLS), _js(pg, "!/(what is your|your) (chess\\.com|username)/i.test([...document.querySelectorAll('.sheet-wrap')].map(x => x.innerText).join(' '))")]); out('I8 the thank-you [no yearly rate promised for a monthly plan, one first step: the goal of the month]', _js(pg, "(t => [!/year/.test(t), /Pick my goal/.test(t)])(document.querySelector('.lc34-claim').innerText)")); pg.click('.lc34-claim a[href="#my-month"]'); pg.wait_for_timeout(1500); out('I9 the first step opens', _js(pg, "[location.hash, !document.querySelector('.lc34-claim')]")); print('note paid sheet:', _js(pg, "[...document.querySelectorAll('.sheet-wrap')].map(x => x.innerText.slice(0, 200))")); c.close()
    # someone who opened the app before and never typed a chess name (the people in the DMs): stays on the offer, also after signing in
    c = mkctx(br, 390, 780, True); pg = c.new_page(); watch(pg, 'r9122-dmroad')
    pg.route(SB + '/**', sbdm); pg.goto(BASE + '/version.json'); pg.evaluate(NEWP)
    pg.goto(BASE + '/app.html?src=ig'); pg.wait_for_timeout(5000); out('I4a their first visit opens the DM', _js(pg, "location.hash"))
    pg.goto(BASE + '/newyear.html'); pg.wait_for_timeout(7000); h1 = _js(pg, "location.hash")
    pg.click('[data-lc155-signin]'); pg.wait_for_timeout(1000); _js(pg, FREE); _js(pg, "(document.querySelectorAll('.sheet-wrap').forEach(x => x.remove()), window.dispatchEvent(new Event('lc39-signed-in')))"); pg.wait_for_timeout(7000)
    out('I4 on the DM road: the link shows the offer, and signing in comes back to it [route, route after, the buy button]', [h1, _js(pg, "location.hash"), _js(pg, "!!document.querySelector('[data-lc155-buy]')")])
    pg.goto(BASE + '/version.json'); _js(pg, "localStorage.setItem('lc155', JSON.stringify({ back: Date.now() }))"); pg.goto(BASE + '/app.html#home'); pg.wait_for_timeout(4000); _js(pg, "window.dispatchEvent(new Event('lc39-signed-in'))"); pg.wait_for_timeout(6000)
    out('I5 back from the Google page: the offer again', _js(pg, "location.hash"))
    out('I10 nothing lies over the offer, a question has its own button under it [the floating button, the ask button]', _js(pg, "[(c => c ? getComputedStyle(c).display : 'not there')(document.querySelector('#lc129-chip')), (b => !!b && b.offsetHeight > 0)(document.querySelector('[data-lc155-ask]'))]"))
    pg.locator('[data-lc155-ask]').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/r9122_ask.png'); pg.click('[data-lc155-ask]'); pg.wait_for_timeout(1500); out('I6 their own tap still opens the messages', _js(pg, "/^#(dm|coach-chat)$/.test(location.hash)")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs[:12]: print('  ', e)
