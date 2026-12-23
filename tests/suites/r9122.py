# r9122 (9.122.0): real Chromium, Supabase and Stripe stubbed. LC155: the New Year / entry offer (#new-year: prices, countdown, status
# per account, dates, unticked box, checkout), the giveaway, "Everything included" with real counts, the small cards, and the All
# Links & Checkout Hub in the Social Media Manager.
import json as _json, os as _os, datetime as _dt
_src = open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9118.py')).read()
exec(_src.split('\nwith sync_playwright() as p:')[0])
_iso = lambda d: (_dt.datetime.now(_dt.timezone.utc) + _dt.timedelta(days=d)).isoformat()
ST = {'why': None, 'trial': True, 'ny': True, 'buy': None}
OFFER = {'on': True, 'gw_on': True, 'std_cents': 1999, 'ny_cents': 999, 'ny_ends': _iso(3), 'gw_ends': _iso(20), 'extra': []}
HUB = {'ok': True, 'now': _iso(0), 'offer': OFFER, 'links': [{'label': 'Christmas offer', 'url': '', 'group': 'campaign'}], 'partners': [{'slug': 'pete', 'name': 'Coach Pete', 'active': True}],
  'dm': [{'tier': 'pro', 'label': 'Pro', 'url': 'https://buy.stripe.com/abc', 'cents': 19950, 'active': True}, {'tier': 'vip', 'label': 'VIP', 'url': '', 'cents': 29950, 'active': True}, {'tier': 'ebook', 'label': 'Book', 'url': 'https://buy.stripe.com/def', 'cents': 999, 'active': True}],
  'claims': {'paid': 2, 'newyear': 1, 'open': 0}, 'entries': [{'email': 'a@b.be', 'mail': True, 'via': 'link', 'promo': '<img src=x onerror=alert(1)>', 'url': '', 'at': _iso(0), 'team': False}]}
def sb4(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    who = ((r.request.headers.get('authorization') or '').split(' ') + [''])[1]; inn = who in TIER
    if '/functions/v1/stripe/pricing' in u: return J(r, {'ok': True, 'monthly': 3900})
    if '/functions/v1/stripe/newyear' in u:
        CALLS.append(['newyear', args]); return J(r, ST['buy'] or {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/x'})
    fn = u.split('/rest/v1/rpc/')[1].split('?')[0] if '/rest/v1/rpc/' in u else ''
    if fn.startswith('lc155_'):
        CALLS.append([fn, args])
        if fn == 'lc155_state': return J(r, {'ok': True, 'now': _iso(0), 'signed_in': inn, 'extra': [{'label': 'live streams', 'value': '12'}], 'counts': {'games': 6208, 'positions': 24998, 'mg_games': 5078, 'eg_games': 575, 'op_games': 2992},
            'offer': {'why': ST['why'] or ('ok' if inn else 'sign_in'), 'newyear': ST['ny'], 'std_cents': 1999, 'first_cents': 999 if ST['ny'] else 1999, 'ends_at': OFFER['ny_ends'], 'trial_ok': inn and ST['trial'], 'trial_days': 7},
            'gw': {'on': True, 'ends_at': OFFER['gw_ends'], 'mail': False, 'promo': '', 'promo_url': ''}})
        if fn == 'lc155_admin': return J(r, HUB)
        if fn == 'lc155_save':
            if 'links' in args['p']: HUB['links'] = args['p']['links']
            return J(r, {'ok': True})
        return J(r, {'ok': True})
    if fn == 'smm_bootstrap': return J(r, {'ok': True, 'admin': True, 'business': False, 'workspaces': [{'id': WS9, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]})
    if fn == 'smm_state': return J(r, {'ok': True, 'role': 'owner', 'workspace': {'id': WS9, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [], 'ai': None, 'automations': {}, 'stages': [], 'goals': [], 'counts': {}, 'tests': [], 'openers': []})
    return sb3(r)
_js = lambda pg, s: pg.evaluate(s)
WS9 = '11111111-1111-1111-1111-111111111111'
with sync_playwright() as p:
    br = p.chromium.launch()
    def pageX(tag, hash_, pre, w=1280, h=900, wait=2500):
        c = mkctx(br, w, h, w < 600); pg = c.new_page(); watch(pg, 'r9122-' + tag); pg.route(SB + '/**', sb4)
        pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, body='stripe'))
        pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
        if pre: pg.evaluate(pre)
        pg.goto(APP + hash_ if not hash_.startswith('?') else APP + ('&' + hash_[1:] if '?' in APP else hash_)); pg.wait_for_timeout(wait); pg.evaluate(CLOSE); pg.wait_for_timeout(400); return c, pg
    TXT = "document.querySelector('#view').innerText"
    c, pg = pageX('member', '#new-year', FREE)
    out('A1 the prices [struck, entry, now]', _js(pg, "[document.querySelector('.lc155-was s').innerText, document.querySelector('.lc155-std b').innerText, document.querySelector('.lc155-now b').innerText]"))
    a = _js(pg, "document.querySelector('[data-lc155-offer] [data-lc155-cd]').innerText"); pg.wait_for_timeout(2100); b = _js(pg, "document.querySelector('[data-lc155-offer] [data-lc155-cd]').innerText")
    out('A2 the countdown runs', [a.startswith('2d 23h'), a != b])
    out('A3 the status of this account [trial not used, the dates: 0 today, 9.99, 19.99]', [_js(pg, "/free trial not used yet/i.test(document.querySelector('.lc155-status').innerText)"), _js(pg, "[...document.querySelectorAll('.lc155-bill td b')].map(x => x.innerText)")])
    out('A4 the box is not ticked, the button is off', _js(pg, "[document.querySelector('[data-lc155-ok]').checked, document.querySelector('[data-lc155-buy]').disabled]"))
    out('A5 the counts come from the app [opening, middlegame, endgame chapters, games; extra card]', _js(pg, "(() => { const c = LC155._t.counts(); return [c.op === new Set(CONTENT.openings.filter(o => !/model games/i.test(o.group)).map(o => o.tree)).size && c.op > 50 && c.op < 200, c.mg === CONTENT.courses.middlegame.length, c.eg === CONTENT.courses.endgame.length, c.games, /12\\s*live streams/.test(document.querySelector('.lc155-stats').innerText)]; })()"))
    out('A0 build [inline equal, wired, version]', [open(_os.path.join(REPO, 'lc155.js')).read().strip() in open(_os.path.join(REPO, 'app.html')).read(), 'LC155.afterRender(route)' in open(_os.path.join(REPO, 'app.html')).read(), _js(pg, 'CONFIG.version')])
    print('counts', _js(pg, "JSON.stringify(LC155._t.counts())"))
    out('A6 every system is named', _js(pg, "['MSPC System','Triple-T Method','How to Analyze Your Game Like a Pro','Complete Opening Repertoire','Try new','Middlegame Strategy','Endgames'].every(t => document.querySelector('.lc155-inc').innerText.includes(t))"))
    pg.screenshot(path='/tmp/r9122_desktop.png', full_page=True)
    ST['buy'] = {'ok': False, 'reason': 'changed'}; pg.click('[data-lc155-ok]'); pg.click('[data-lc155-buy]'); pg.wait_for_timeout(1200)
    out('A7 a changed price is said, no checkout', [_js(pg, "/just changed/.test(document.querySelector('[data-lc155-offer]').innerText)"), 'app.html' in pg.url])
    ST['buy'] = None; CALLS.clear(); pg.click('[data-lc155-ok]'); pg.click('[data-lc155-buy]'); pg.wait_for_timeout(1500); x = [k[1] for k in CALLS if k[0] == 'newyear'][0]
    out('A8 the checkout [consent, prices shown, free days, Stripe]', [x['consent'], x['first_cents'], x['std_cents'], x['trial_days'], 'After 7 free days I pay €9.99 for my first month, then €19.99 a month' in x['consent_text'], 'checkout.stripe.com' in pg.url]); c.close()
    ST['trial'] = False; c, pg = pageX('used', '#new-year', FREE); out('A9 trial already used: pay today', _js(pg, "[/already used/.test(document.querySelector('.lc155-status').innerText), document.querySelector('.lc155-bill td b').innerText]")); c.close()
    ST['ny'] = False; c, pg = pageX('entry', '#new-year', FREE); out('A10 after 10 January [now 19.99, no countdown on the offer]', _js(pg, "[document.querySelector('.lc155-now b').innerText, !document.querySelector('[data-lc155-offer] [data-lc155-cd]')]")); c.close(); ST['ny'] = True; ST['trial'] = True
    ST['why'] = 'used'; c, pg = pageX('claimed', '#new-year', FREE); out('A11 claimed before: said, no button', _js(pg, "[/once per account/.test(document.querySelector('.lc155-status').innerText), !document.querySelector('[data-lc155-buy]')]")); c.close()
    ST['why'] = 'off'; c, pg = pageX('off', '#new-year', FREE); out('A12 off: no prices for a player', _js(pg, "[!document.querySelector('.lc155-price'), !document.querySelector('[data-lc155-buy]')]")); c.close(); ST['why'] = None
    # the giveaway
    c, pg = pageX('mail', '?gw=mail#new-year', FREE); out('B1 the link from the e-mail [remembered, gone from the address, nothing ticked]', [_js(pg, "JSON.parse(localStorage.getItem('lc155')).mailLink"), 'gw=' not in pg.url, _js(pg, "!document.querySelector('[data-lc155-gwform] [name=mail]').checked")])
    CALLS.clear(); pg.check('[data-lc155-gwform] [name=mail]'); pg.fill('[data-lc155-gwform] [name=promo]', 'My reel'); pg.click('[data-lc155-gwform] button'); pg.wait_for_timeout(900)
    x = [k[1] for k in CALLS if k[0] == 'lc155_gw_join'][0]; out('B2 join [read, via the link, promo]', [x['p_mail'], x['p_via'], x['p_promo']]); c.close()
    # the cards
    c, pg = pageX('cards', '#upgrades', FREE, wait=4000); out('C1 the small cards on Upgrades [offer, giveaway]', _js(pg, "[...document.querySelectorAll('[data-lc155-cards] .lc155-mini')].map(a => a.getAttribute('href'))"))
    _js(pg, "location.hash = '#home'"); pg.wait_for_timeout(2000); n = _js(pg, "document.querySelectorAll('[data-lc155-cards] .lc155-mini').length"); _js(pg, "document.querySelector('[data-lc155-hide]').click()"); pg.wait_for_timeout(300)
    out('C2 Home shows them, × hides them', [n, _js(pg, "!document.querySelector('[data-lc155-cards]')")]); c.close()
    ST['why'] = 'already_member'; c, pg = pageX('pro', '#upgrades', PRO, wait=4000); out('C3 a Pro member only sees the giveaway', _js(pg, "document.querySelectorAll('[data-lc155-cards] .lc155-mini').length")); c.close(); ST['why'] = None
    # the hub
    c, pg = pageX('owner', '#smm', OWNER + "; localStorage.setItem('lc122-tab', 'automations')", wait=5000)
    if not _js(pg, "!!document.querySelector('[data-lc155-hub]')"): _js(pg, "(() => { const d = document.createElement('div'); d.id = 'hubtest'; d.innerHTML = LC155.hubHTML(); document.querySelector('#view').prepend(d); })()"); print('note: hub drawn outside lc122 (workspace stub)')
    pg.wait_for_timeout(1500)
    out('D1 the links [New Year, entry, founding, VIP, book, mail, partner]', _js(pg, "['src=newyear#new-year','src=pro#new-year','/buy/pro','/buy/vip','/buy/ebook','gw=mail#new-year','/l/pete'].every(u => [...document.querySelectorAll('[data-lc155-hub] [data-lc155-copy]')].some(b => b.dataset.lc155Copy.endsWith(u)))"))
    out('D2 the status [VIP and Christmas missing]', _js(pg, "[...document.querySelectorAll('[data-lc155-hub] .lc155-l')].filter(l => /Missing/.test(l.innerText)).map(l => l.querySelector('b').innerText)"))
    out('D3 an entry is shown as text, never as HTML', _js(pg, "[!document.querySelector('[data-lc155-hub] .lc155-en img'), /onerror/.test(document.querySelector('[data-lc155-hub] .lc155-en').textContent)]"))
    _js(pg, "document.querySelector('[data-lc155-linkform] details').open = true"); pg.fill('[data-lc155-linkform] [name=url] >> nth=0', 'https://buy.stripe.com/xmas'); pg.click('[data-lc155-linkform] button[type=submit]'); pg.wait_for_timeout(1200)
    out('D4 fill in a missing link', _js(pg, "[...document.querySelectorAll('[data-lc155-hub] [data-lc155-copy]')].some(b => b.dataset.lc155Copy === 'https://buy.stripe.com/xmas')"))
    out('D5 the onboarding links are still there', _js(pg, "[!!document.querySelector('[data-lc122-onbcard] [data-lc122-onbcopy=link]'), !!document.querySelector('[data-lc122-onbcard] [data-lc155-hub]')]")); pg.screenshot(path='/tmp/r9122_hub.png', full_page=True); c.close()
    # a guest and a phone
    c, pg = pageX('phone', '#new-year', '', 390, 800); out('E1 a guest on a phone [sign in button, e-mail field, overflow-x]', _js(pg, "[!!document.querySelector('[data-lc155-signin]'), !!document.querySelector('[data-lc155-gwform] [name=email]'), document.documentElement.scrollWidth - innerWidth]")); pg.screenshot(path='/tmp/r9122_phone.png', full_page=True)
    out('E2 the month after 31 January', _js(pg, "new Date(LC155._t.addMonth(Date.UTC(2027, 0, 31, 12))).toISOString().slice(0, 10)")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs[:12]: print('  ', e)
