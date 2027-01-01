# r9103 (9.103.0): real Chromium, Supabase stubbed, Chess.com / Lichess stubbed.
# The first-run sheet: the username first, ONE field, the site found by the lookup (Lichess here), "How did you find us?" after it and
#   optional, "No account?" -> Kyenzo's games, leaving the sheet without a name = one reason line (LC139).
# The landing quick start finds the site itself. The first review: no games / the site down / Stockfish down each leave their reason.
# #upgrades starts with the price ladder (the next step, at most two buttons). #growth (owner) gets the leak section (return per source,
#   reasons, Kids / Calm, digest, clubs, sales ledger, the reminder settings). Home: today's session first. The Social Media Manager:
#   6 groups with their sub-tabs, the A/B planned end. Kids mode counts kids_start. The one-week message (progress7) sends two numbers.
#   The remote content path is content.json. Embedded copies, build, phone width.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
MEMBER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'anna@x.be' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
src = open(__file__.replace('r9103.py', 'r9101.py')).read()
pre = src[src.index('WS = '):src.index('MODE = ')]
exec(pre)
EXTRA = {'ok': True, 'days': 30, 'retention': [{'src': 'ig', 'opened': 10, 'd2_base': 8, 'd2': 4, 'd7_base': 5, 'd7': 1, 'd30_base': 0, 'd30': 0}],
  'reasons': [{'kind': 'review', 'code': 'no_games', 'n': 3}, {'kind': 'onboard', 'code': 'left_step_1', 'n': 5}], 'kids': {'visit': 4, 'start': 2, 'active3': 1, 'paid': 0, 'calm_start': 1, 'calm_active3': 0},
  'book': {'buyers': 2, 'pro': 1, 'trial_offered': 2}, 'nudges': {'pro': 1, 'book': 0},
  'clubs': [{'id': 7, 'name': 'Jan', 'club': 'KSK Brugge', 'email': 'jan@club.be', 'seats': 24, 'msg': 'youth', 'at': '2026-12-11T09:00:00Z', 'handled': False}],
  'weekly': [{'week': '2026-11-30', 'data': {'reels': 5, 'new_leads': 9, 'funnel': {'outreach': 40, 'replied': 10, 'link': 3}, 'pro_sales': 1, 'books': 1, 'worst': 'dm_replied -> link_clicked', 'worst_rate': 30}}],
  'this_week': {}, 'cfg': {'nudge_on': True, 'nudge_minutes': 60, 'book_trial_on': True, 'book_trial_days': 3, 'nudge_pro_body': 'Hi {name}', 'nudge_book_body': 'Book'}}
AB = {'ok': True, 'settings': {'ab_min_n': 30, 'ab_min_lift': 5, 'ab_loop': True}, 'tests': [{'id': 't1', 'target': 'opener', 'stage': 1, 'status': 'running', 'a_text': 'Hey', 'b_text': 'Hi there',
  'kind': 'challenger', 'min_n': 30, 'min_n_eff': 30, 'need_n': 30, 'ends_at': '2027-02-09T10:00:00Z', 'numbers': {'A': {'sent': 4, 'replied': 1}, 'B': {'sent': 3, 'replied': 1}}, 'hypothesis': {}}]}
GAMES = """(() => { const out = []; const bm = [[3,2],[2,2],[3,1],[2,2],[3,3],[1,1],[1,0],[0,1],[1,1],[1,0]];
  bm.forEach((x, i) => out.push({ id: 'g' + i, t: Date.now() - (20 - i) * 864e5, ana: { v: 1, n: 40, bl: x[0], mi: x[1] } })); return out; })()"""
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'smm_growth': return J(r, GROWTH)
        if fn == 'lc139_growth_extra': return J(r, EXTRA)
        if fn == 'lc177_list': return J(r, {'ok': True, 'total': 3, 'devices': 2, 'rows': [{'kind': 'js', 'msg': "TypeError: Cannot read properties of null (reading 'fen')", 'src': 'app.html:812', 'n': 3, 'people': 2, 'mine': False, 'last': '2026-12-25T10:00:00Z', 'builds': ['9.129.0'], 'routes': ['trim'], 'ua': 'Mozilla/5.0 (Linux; Android 14) Instagram 300', 'stack': 'at go'}]})
        if fn == 'lc139_cfg_save': return J(r, {'ok': True, 'cfg': EXTRA['cfg']})
        if fn == 'lc139_club_done': return J(r, {'ok': True})
        if fn == 'lc139_sales': return J(r, {'ok': True, 'rows': [{'at': '2026-12-01', 'kind': 'pro', 'cents': 19950, 'email': 'a@b.c', 'lead': {'platform': 'instagram', 'name': 'anna'}}]})
        if fn == 'lc139_reason': return J(r, {'ok': True, 'kept': True})
        if fn == 'lc126_dm': return J(r, {'ok': True, 'sent': True})
        if fn == 'smm_abtests_report': return J(r, AB)
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': False, 'name': '', 'claimed': False, 'messages': []})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
LI = {'id': 'annali', 'username': 'AnnaLi', 'perfs': {'rapid': {'rating': 1234, 'games': 40}, 'blitz': {'rating': 1200, 'games': 30}}}
def fresh(br, tag, url, pre='', w=390, h=844, wait=2800, old=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9103-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/api/user/**', lambda r: J(r, LI))  # registered last = asked first
    pg.goto(BASE + '/version.json')
    if old: pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- the first-run sheet ----------
    c, pg = fresh(br, 'onb', APP, wait=3500, old=False)
    pg.evaluate("document.querySelectorAll('.lc30-ask-box, .lc30-ask, .sheet-wrap').forEach(x => x.remove()); App.onboarded = false; try { LC30.state().attr = null } catch (e) {} LC80.firstRun()"); pg.wait_for_timeout(900)
    go = pg.evaluate("(() => { const b = [...document.querySelectorAll('.sheet-wrap button')].filter(x => /go/i.test(x.textContent))[0]; if (b) b.click(); return !!b; })()"); pg.wait_for_timeout(700)
    out('O1 the username first, one field [heading, one input, no Lichess field, the example]', [pg.evaluate(TXT('.lc80-onb h3')), pg.evaluate("document.querySelectorAll('.lc80-onb input[data-cc]').length"),
        pg.evaluate("!document.querySelector('.lc80-onb [data-li]')"), pg.evaluate("document.querySelector('.lc80-onb [data-cc]').placeholder")])
    pg.fill('.lc80-onb [data-cc]', 'AnnaLi'); pg.wait_for_function("/1234/.test((document.querySelector('.lc80-onb [data-found]') || {}).textContent || '')", timeout=15000)
    out('O2 the site is found, not asked', pg.evaluate(TXT('.lc80-onb [data-found]')))
    click(pg, '.lc80-onb [data-next]', 600)
    out('O3 then the optional questions [heading, Next works without an answer]', [pg.evaluate(TXT('.lc80-onb h3')), pg.evaluate("!document.querySelector('.lc80-onb [data-next]').disabled")])
    for i in range(3):
        click(pg, '.lc80-onb [data-k="yes"]', 200); click(pg, '.lc80-onb [data-next]', 500)
        if not pg.evaluate(HAS('.lc80-onb')): break
    out('O4 done: the Lichess name saved, the review starts on Lichess', [pg.evaluate("App.profile.lichess_username"), pg.evaluate("App.profile.chess_com_username || ''"), pg.evaluate("LC42._t.st().site || ''")])
    c.close()
    c, pg = fresh(br, 'leave', APP, wait=3500, old=False)
    pg.evaluate("document.querySelectorAll('.lc30-ask-box, .lc30-ask, .sheet-wrap').forEach(x => x.remove()); App.onboarded = false; LC80.firstRun()"); pg.wait_for_timeout(900)
    pg.evaluate("(() => { const b = [...document.querySelectorAll('.sheet-wrap button')].filter(x => /go/i.test(x.textContent))[0]; if (b) b.click(); })()"); pg.wait_for_timeout(600)
    n0 = len(calls('lc139_reason')); pg.evaluate("window.dispatchEvent(new Event('pagehide'))"); pg.wait_for_timeout(800)
    rs = calls('lc139_reason')[n0:]
    out('O5 leaving without a name leaves one reason [kind, code]', [rs[0].get('p_kind') if rs else None, rs[0].get('p_code') if rs else None])
    click(pg, '.lc80-onb [data-onb-kgames]', 1500)
    out('O6 no account: straight to Kyenzo\'s games [route, sheet gone]', [pg.evaluate("location.hash"), pg.evaluate("!document.querySelector('.lc80-onb')")])
    c.close()
    # ---------- the landing quick start finds the site ----------
    c, pg = fresh(br, 'landing', BASE + '/', wait=2500, old=False)
    out('Q1 landing (9.105.0): no username box any more, one Download button [quick start, input, button]', [pg.evaluate("!!document.querySelector('#lc94-qs')"), pg.evaluate("!!document.querySelector('#lc140-dl input')"),
        pg.evaluate("(document.querySelector('#lc140-dl [data-install]') || {}).textContent || ''")])
    out('Q2 landing footer: clubs and kids', pg.evaluate("[...document.querySelectorAll('footer a')].map(a => a.getAttribute('href')).filter(h => /clubs|kids/.test(h)).sort()"))
    c.close()
    # ---------- the first review leaves its reason ----------
    for tag, stub, code in [('nogames', "LC39._t.games = async () => []", 'no_games'), ('down', "LC39._t.games = async () => { throw new Error('net') }", 'site_unreachable'),
                            ('engine', "LC39._t.games = async () => [{ pgn: '[White \"me\"]\\n[Black \"op\"]\\n[Result \"0-1\"]\\n\\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 0-1', color: 'w', res: 'loss' }]; Engine.load = async () => false", 'engine')]:
        c, pg = fresh(br, 'rev-' + tag, APP + '#home')
        pg.evaluate(CLOSE)
        pg.evaluate(stub + "; LC50.pre.wait = async () => null; LC50.pre.ready = () => null; LC50.pre.start = () => {}"); n0 = len(calls('lc139_reason'))
        pg.evaluate("LC42.begin({ cc: 'nobody' })"); pg.wait_for_timeout(3500)
        rs = [x for x in calls('lc139_reason')[n0:] if x.get('p_kind') == 'review']
        out('R ' + tag + ' [the reason, the message on screen]', [rs[0].get('p_code') if rs else None, code, bool(pg.evaluate(HAS('[data-lc42-abort]')))])
        c.close()
    # ---------- #upgrades: the ladder ----------
    c, pg = fresh(br, 'ladder', APP + '#upgrades', wait=4000)
    pg.evaluate(CLOSE); pg.wait_for_timeout(600)
    out('U1 one question on top, the ladder in its fold [under the title only your membership, steps, next step, buttons]', [pg.evaluate("(() => { const b = document.querySelector('[data-lc160-box]'), t = e => e.getBoundingClientRect().top; return !!b && [...document.querySelector('#view').children].filter(e => e.offsetHeight > 0 && !e.contains(b) && !e.matches('.page-head, .lc30-member')).every(e => t(e) >= t(b)) })()"),
        pg.evaluate("document.querySelectorAll('[data-lc139-ladderbox] .lc139-steps li').length"), pg.evaluate(TXT('[data-lc139-ladderbox] li.is-next b')),
        pg.evaluate("document.querySelectorAll('[data-lc139-ladderbox] [data-lc139-ladder]').length")])
    out('U2 phone [no overflow]', pg.evaluate(OVER))
    c.close()
    # ---------- Home: today's session first ----------
    c, pg = fresh(br, 'home', APP + '#home', wait=3500)
    pg.evaluate(CLOSE)
    pg.evaluate("(() => { const v = document.getElementById('view'); const s = document.createElement('section'); s.setAttribute('data-lc126-home', ''); s.textContent = 'today'; v.appendChild(s); })()"); pg.wait_for_timeout(900)
    out('H1 today\'s session moves to the top [first block after the guide]', pg.evaluate("(() => { const v = document.getElementById('view'), k = [...v.children].filter(x => x.id !== 'lc88' && getComputedStyle(x).display !== 'none'); return [k[0] && k[0].hasAttribute('data-lc126-home'), document.querySelectorAll('[data-lc126-home]').length, (k[0] && (k[0].id || k[0].className || k[0].tagName) || '').toString().slice(0, 40)]; })()"))
    c.close()
    # ---------- Kids mode and the one-week message ----------
    c, pg = fresh(br, 'kids', APP + '#kids', wait=3500)
    out('K1 Kids mode counts its start', 'kids_start' in [x.get('p_step') for x in calls('lc94_step')])
    c.close()
    c, pg = fresh(br, 'p7', APP + '#home', MEMBER + "; localStorage.setItem('lc94-first', JSON.stringify(Date.now() - 8 * 864e5)); localStorage.setItem('lc126-elo', JSON.stringify({ '2026-12-01': 1100, '2026-12-09': 1160 }))")
    pg.evaluate(CLOSE); pg.evaluate("LC119._t.all = async () => " + GAMES); n0 = len(calls('lc126_dm'))
    pg.evaluate("LC139.progressCheck()"); pg.wait_for_timeout(1500)
    d = [x for x in calls('lc126_dm')[n0:] if x.get('p_event') == 'progress7']
    out('P1 the one-week message sends two numbers and the gain', d[0].get('p_ctx') if d else None)
    pg.evaluate("LC139.progressCheck()"); pg.wait_for_timeout(800)
    out('P2 once', len([x for x in calls('lc126_dm') if x.get('p_event') == 'progress7']))
    c.close()
    # ---------- owner: #growth and the Social Media Manager ----------
    c, pg = fresh(br, 'growth', APP + '#growth', OWNER, 1280, 900, 4500)
    pg.wait_for_timeout(3000)
    gtxt = pg.evaluate(TXT('[data-lc139-growth]'))
    try: pg.wait_for_function("document.querySelector('[data-lc139-errs]')", timeout=6000)
    except Exception: pass
    out('G0 what broke on the phones of players (9.129.0) [the error, who saw it, a button that copies it]', pg.evaluate("(b => b ? [/reading 'fen'/.test(b.innerText), /2 people · Android in Instagram/.test(b.innerText), !!b.querySelector('[data-lc139-errcopy]')] : null)(document.querySelector('[data-lc139-errs]'))"))
    out('G1 the leak section [return 50%, a reason in words, Kids, digest, club]', ['50%' in gtxt, 'Left the first-run sheet' in gtxt or 'left step 1' in gtxt.lower(), 'Kids started 2' in gtxt, 'week of 2026-11-30' in gtxt, 'KSK Brugge' in gtxt])
    click(pg, '[data-lc139-salesbox] summary', 1200)
    out('G2 the sales ledger loads on open', [len(calls('lc139_sales')), 'EUR 199.50' in pg.evaluate(TXT('[data-lc139-sales]'))])
    click(pg, '[data-lc139-club="7"]', 800)
    out('G3 a club request marked handled', [calls('lc139_club_done')[-1:], pg.evaluate(TXT('[data-lc139-club="7"]'))])
    pg.evaluate("document.querySelector('[data-lc139-cfg] [name=nudge_minutes]').value = '90'"); pg.evaluate("document.querySelector('[data-lc139-cfg]').requestSubmit()"); pg.wait_for_timeout(900)
    out('G4 the reminder settings are saved', (calls('lc139_cfg_save')[-1:] or [{}])[0].get('p', {}).get('nudge_minutes'))
    pg.evaluate("location.hash = '#smm'"); pg.wait_for_timeout(3500)
    out('S1 the Social Media Manager: 6 groups, Inbox with its 2 sub-tabs', [pg.evaluate("[...document.querySelectorAll('[data-lc122-group]')].map(b => b.innerText.replace(/\\s+/g, ' ').trim())"),
        pg.evaluate("[...document.querySelectorAll('.lc122-tabs [data-lc122-tab]:not([hidden])')].map(b => b.getAttribute('data-lc122-tab'))")])
    click(pg, '[data-lc122-group="g-out"]', 1500)
    out('S2 Outreach opens the queue [tab, its sub-tabs]', [pg.evaluate("localStorage.getItem('lc122-tab')"), pg.evaluate("[...document.querySelectorAll('.lc122-tabs [data-lc122-tab]:not([hidden])')].map(b => b.getAttribute('data-lc122-tab'))")])
    click(pg, '.lc122-tabs [data-lc122-tab="leads"]', 1200); click(pg, '[data-lc122-group="g-out"]', 800)
    out('S3 a second tap on the same group stays on its sub-tab', pg.evaluate("localStorage.getItem('lc122-tab')"))
    click(pg, '[data-lc122-group="g-play"]', 800); click(pg, '.lc122-tabs [data-lc122-tab="ab"]', 2000)
    out('S4 the A/B test shows its planned end', 'Planned run' in pg.evaluate(TXT('[data-lc122-abend]')))
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(600)
    out('S5 phone [no overflow]', pg.evaluate(OVER))
    out('E1 embedded copies [lc139, lc42, lc94, lc122, lc132] + content path + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; }; return [await one('lc139'), await one('lc42'), await one('lc94'), await one('lc122'), await one('lc132'), CONFIG.remote.path, CONFIG.remote.paths, LC139.version, CONFIG.version]; })()"))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
