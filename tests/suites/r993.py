# r993 (9.93.0): real Chromium, Supabase and the social / stripe functions stubbed.
# LC123: the Admin pill opens a dropdown with direct links (groups, search, Esc, a link opens its page).
# LC124: the 3 free chapters per opening (up to Advanced, not Master), the free line of the day (the same all day, never a free chapter,
#        at most Advanced, at most 24 half-moves), Levels.open lets a free player in, the card on Theory > Openings opens the line.
# LC125: Kids mode (#kids): the full-screen layer over the top bar, four parts, the free limits (3 rules, 10 puzzles, the 100 bot),
#        a lesson task on the board, a bot game move, the grown-ups gate and panel, ?paid=kids opens it all, "Kids mode" pill, leaving.
# kids.html: the pay button waits for an e-mail and the ticked box; the checkout call sends the exact words; Stripe opens; no sideways scroll.
# LC122e: the CRM inbox (VIP / Pro / E-book / Trial / Direct views, members without a lead, the profile card with level, rating,
#        plan, trainings), openers per trigger with Generate B, Content concepts (Publish now, Schedule, TikTok draft), the 16-Pro model.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
WS = '11111111-1111-1111-1111-111111111111'
CALLS = []
def J(r, o): return r.fulfill(status=200, content_type='application/json', body=_json.dumps(o))
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's' + str(i), 'followup': 'f' + str(i)} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal / gap', 'Roadmap shared', 'Offer', 'Won / stalled'], 1)]
BOOT = {'ok': True, 'admin': True, 'business': False, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]}
STATE = {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}},
  'accounts': [{'id': 'a1', 'platform': 'instagram', 'username': 'lanckrietchess', 'status': 'connected', 'stats': {}, 'last_sync_at': '2026-12-07T08:00:00Z'}],
  'ai': {'has_key': False}, 'automations': {'dm_opener': {'enabled': True, 'live': False, 'config': {'template': 'Hey!'}}}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}}
KPI = {'ok': True, 'kpi': {'leads': 4, 'leads_by_source': {}, 'openers': 3, 'first_replies': 1, 'reply_rate': 33.3, 'active_by_stage': {}, 'goals': []}}
KM = {'ok': True, 'owner': True, 'month': '2026-12', 'days': 31, 'days_gone': 7,
  'model': {'target_pro': 16, 'close_rate': 35, 'offer_rate': 50, 'qual_rate': 50, 'reply_rate': 35, 'lead_per_1000_views': 2.5},
  'target': {'pro': 16, 'offers': 46, 'qualified': 92, 'conversations': 184, 'leads': 526, 'views': 210400},
  'actual': {'pro': 2, 'offers': 9, 'qualified': 30, 'conversations': 30, 'leads': 140, 'views': 61000, 'pro_app': 1, 'pro_trial': 0, 'pro_links': 1, 'trials': 3, 'checkout_clicks': 12, 'openers': 90}}
INBOX = {'ok': True, 'app': True, 'counts': {'all': 2, 'new': 1, 'vip': 1, 'pro': 1, 'ebook': 0, 'trial': 0, 'direct': 1},
  'leads': [{'id': 'l1', 'handle': 'anna', 'platform': 'instagram', 'last_text': 'roadmap', 'last_dir': 'in', 'last_at': '2026-12-07T09:00:00Z', 'unread': True, 'stage': 1, 'tags': ['new_lead'], 'app_tier': 'pro', 'trigger': 'comment'},
            {'id': 'l2', 'handle': 'bob', 'platform': 'tiktok', 'last_text': 'hi', 'last_dir': 'in', 'last_at': '2026-12-06T09:00:00Z', 'stage': 2, 'tags': []}],
  'members': [{'email': 'vip@x.be', 'app': {'tier': 'vip', 'member': {'name': 'Vera'}}}]}
LEAD = {'ok': True, 'lead': {'id': 'l1', 'handle': 'anna', 'platform': 'instagram', 'stage': 1, 'tags': ['new_lead'], 'trigger': 'comment', 'source': 'comment', 'ref_comment': 'c1', 'ref_comment_at': '2026-12-07T08:00:00Z'},
  'messages': [{'id': 'm1', 'dir': 'in', 'body': 'roadmap', 'at': '2026-12-07T08:00:00Z', 'origin': 'live'}], 'drafts': [{'id': 'd1', 'kind': 'opener', 'body': 'Hey anna! Here is the roadmap', 'status': 'pending'}]}
PROFILE = {'ok': True, 'app': True, 'email': 'vip@x.be', 'lead': {},
  'account': {'tier': 'vip', 'licence': {'plan': 'VIP yearly', 'expires_at': '2027-12-01T00:00:00Z'}, 'member': {'name': 'Vera', 'created_at': '2026-11-01T00:00:00Z'}, 'trial': {}, 'payments': {'count': 1, 'total_cents': 29950}},
  'data': {'progress': {'xp': 21660, 'chapters': 12, 'trims': 7}, 'chess': [{'site': 'chesscom', 'uname': 'vera_c', 'rating': 1234, 'peak': 1300}], 'games': 40}}
OPENERS = {'ok': True, 'openers': [{'id': 'o1', 'trigger': 'comment', 'name': 'Reel CTA', 'keywords': ['roadmap'], 'a_text': 'Hey {first_name}! Here is the roadmap: {roadmap_link}', 'b_text': '', 'b_on': False, 'enabled': True,
  'followups': [{'when': 'rating', 'text': 'Nice, {rating}!'}], 'numbers': {'A': {'sent': 20, 'replied': 9, 'won': 1}, 'B': {}}}]}
CONTENT = {'ok': True, 'items': [{'id': 'c1', 'title': 'Vienna trap', 'caption': 'The trap every 1200 falls for. Comment ROADMAP', 'video_url': 'https://x.test/v.mp4', 'created_at': '2026-12-07T08:00:00Z', 'ig': {}, 'tt': {}}]}
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        m = {'smm_bootstrap': BOOT, 'smm_state': STATE, 'smm_kpis': KPI, 'smm_kpi_model': KM, 'smm_inbox': INBOX, 'smm_lead_get': LEAD, 'smm_profile': PROFILE, 'smm_openers_list': OPENERS,
             'smm_content_list': CONTENT, 'smm_abtests_report': {'ok': True, 'tests': []}, 'smm_log_list': {'ok': True, 'digest': {}, 'log': []}, 'smm_analysis': {'ok': True, 'funnel': []}}
        if fn in m: return J(r, m[fn])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com', 'name': 'Kyenzo'})
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn == 'kids_state': return J(r, {'ok': False, 'error': 'sign_in'})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/' in u:
        path = u.split('/functions/v1/social/smm')[1].split('?')[0]; CALLS.append(['fn:' + path, args])
        if path == '/challenger': return J(r, {'ok': True, 'text': 'Hey {first_name}, what is your rating now?', 'by': 'rules', 'why': 'one question'})
        if path == '/content/ig': return J(r, {'ok': True, 'note': 'Scheduled.' if args.get('at') else 'Published on Instagram.'})
        if path == '/content/tt': return J(r, {'ok': True})
        return J(r, {'ok': True})
    if '/functions/v1/stripe/' in u:
        path = u.split('/functions/v1/stripe/')[1].split('?')[0]; CALLS.append(['stripe:' + path, args])
        if path == 'kids': return J(r, {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/cs_test_kids', 'plan': args.get('plan'), 'amount_cents': 7900})
        return J(r, {'ok': False})
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre='', w=390, h=844, close=True):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r993-' + tag)
    pg.route(SB + '/**', sb)
    pg.route('https://checkout.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<h1>Stripe test</h1>'))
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
    # ---------- LC123: the Admin dropdown ----------
    c, pg = fresh(br, 'admin', APP + '#home', OWNER, 1280, 860)
    pg.wait_for_timeout(1500); pg.evaluate("try { LC30 && LC30.top && LC30.top.paint && LC30.top.paint() } catch (e) {}"); pg.wait_for_timeout(400)
    out('A1 admin pill [exists, menu role]', pg.evaluate("(() => { const a = document.querySelector('.lc30-admin-pill'); return [!!a, a ? a.getAttribute('aria-haspopup') : null]; })()"))
    pg.click('.lc30-admin-pill'); pg.wait_for_timeout(300)
    out('A2 dropdown [open, groups, has Data Manager / Link Manager / Walkthrough / Users & Tiers / Kids, expanded]', pg.evaluate("""(() => { const m = document.querySelector('#lc123-menu'); const g = [...document.querySelectorAll('#lc123-menu .lc123-h')].map(x => x.textContent.trim());
      return [!!m, g.length, ['Data Manager', 'Link Manager', 'Walkthrough & landing', 'Users & Tiers', 'Kids / Funnel'].every(x => g.includes(x)), document.querySelector('.lc30-admin-pill').getAttribute('aria-expanded')]; })()"""))
    pg.fill('[data-lc123-q]', 'kids'); pg.wait_for_timeout(150)
    out('A3 search "kids" [items]', pg.evaluate("[...document.querySelectorAll('#lc123-menu [data-lc123-go]')].filter(b => b.closest('.lc123-list')).map(b => b.getAttribute('data-lc123-go'))"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    out('A4 Esc closes', pg.evaluate("!document.querySelector('#lc123-menu')"))
    pg.click('.lc30-admin-pill'); pg.wait_for_timeout(250)
    pg.click('#lc123-menu [data-lc123-go="#smm"]'); pg.wait_for_timeout(1500)
    out('A5 a link opens its page [hash, menu closed]', pg.evaluate("[location.hash, !document.querySelector('#lc123-menu')]"))
    c.close()
    # ---------- LC124: free openings ----------
    c, pg = fresh(br, 'free', APP + '#openings')
    pg.wait_for_timeout(1500)
    out('F1 free chapters [groups, 3 each, from the data file]', pg.evaluate("""(async () => { const d = await (await fetch('/data/freemium.json')).json(); const f = LC124._t.freeTrees(d, Trees.all());
      const have = new Set(Trees.all().map(t => t.id)); return [Object.keys(f).sort(), Object.values(f).every(x => x.length === 3), Object.keys(d.groups).every(g => JSON.stringify(f[g]) === JSON.stringify(d.groups[g].filter(id => have.has(id)).slice(0, 3))), Object.values(f).flat().every(id => have.has(id))]; })()"""))
    out('F2 Levels.open for a free player [free chapter Advanced, free chapter Master, other chapter Beginner+, other chapter Level 1]', pg.evaluate("""(() => { const f = LC124._t.freeTrees(LC124._t.data(), Trees.all()); const free = new Set(Object.values(f).flat());
      const ls = Trees.lines().filter(l => !/model games/i.test(l.group || '')); const a = ls.find(l => free.has(l.tree) && +l.lvl === 4), m = ls.find(l => free.has(l.tree) && +l.lvl === 5), o = ls.find(l => !free.has(l.tree) && +l.lvl === 3 && l.id !== LC124.today()?.id), o1 = ls.find(l => !free.has(l.tree) && +l.lvl === 1);
      return [!!a && Levels.open(a), !!m && Levels.open(m), !!o && Levels.open(o), !!o1 && Levels.open(o1)]; })()"""))
    out('F3 line of the day [exists, not a free chapter, Beginner..Advanced, 6..24 half-moves, same all day, Levels.open]', pg.evaluate("""(() => { const t = LC124.today(), f = LC124._t.freeTrees(LC124._t.data(), Trees.all()); const free = new Set(Object.values(f).flat());
      const n = LC124._t.plies(t.pgn); return [!!t, !free.has(t.tree), +t.lvl >= 2 && +t.lvl <= 4, n >= 6 && n <= 24, LC124.today().id === t.id, Levels.open(t)]; })()"""))
    out('F4 dailyPick pure [changes by day, never a free tree, never Master]', pg.evaluate("""(() => { const L = []; for (let i = 0; i < 30; i++) L.push({ id: 'x' + i, tree: i < 3 ? 'free' : 't' + (i % 5), lvl: 2 + (i % 4), group: 'G', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 ' + (i % 3 ? '4. Bxf7+' : '') });
      const s = new Set(); let bad = 0; for (let d = 0; d < 20; d++) { const x = LC124._t.dailyPick(L, { free: 1 }, 4, d); s.add(x.id); if (x.tree === 'free' || +x.lvl > 4) bad++; } return [s.size > 3, bad]; })()"""))
    out('F5 card on Theory > Openings [card, line button, chapter links]', pg.evaluate("[!!document.querySelector('[data-lc124-card]'), !!document.querySelector('[data-lc124-line]'), document.querySelectorAll('[data-lc124-ch]').length >= 3]"))
    tid = pg.evaluate("LC124.today().id")
    pg.click('[data-lc124-line]'); pg.wait_for_timeout(1800)
    out('F6 the line opens [trainer line, mode]', pg.evaluate("[App.ui.op.lineId === %s, App.ui.op.screen, App.ui.op.mode]" % _json.dumps(tid)))
    out('F7 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- LC125: Kids mode ----------
    c, pg = fresh(br, 'kids', APP + '#kids')
    pg.wait_for_timeout(800)
    out('K1 layer [shown, its home button on top (app bar hidden), four tiles, html class]', pg.evaluate("""(() => { const k = document.querySelector('[data-lc125]'); const z = +getComputedStyle(k).zIndex, tb = document.querySelector('header, .topbar, #topbar');
      return [!!k, z > 40 && z < 60, document.querySelectorAll('[data-kgo].k-tile').length, document.documentElement.classList.contains('lc-kids')]; })()"""))
    pg.click('[data-kgo="rules"]'); pg.wait_for_timeout(500)
    out('K2 rules free [items, open, locked]', pg.evaluate("[document.querySelectorAll('[data-klesson]').length, document.querySelectorAll('[data-klesson]:not(.is-lock)').length, document.querySelectorAll('[data-klesson].is-lock').length]"))
    pg.click('[data-klesson]:not(.is-lock)'); pg.wait_for_timeout(400); pg.click('[data-kstart]'); pg.wait_for_timeout(400)
    out('K3 lesson task [board 64 squares, task text]', pg.evaluate("[document.querySelectorAll('[data-kbhost] [data-ksq]').length, document.querySelector('.k-say').innerText.length > 5]"))
    pg.click('[data-kgo="home"]'); pg.wait_for_timeout(300); pg.click('[data-kgo="bot"]'); pg.wait_for_timeout(300)
    out('K4 bot levels free [open, locked]', pg.evaluate("[[...document.querySelectorAll('[data-kbot]:not(.is-lock)')].map(b => +b.getAttribute('data-kbot')), document.querySelectorAll('[data-kbot].is-lock').length]"))
    out('K5 bot pure [legal move at every level, mate in one taken at 500]', pg.evaluate("""(() => { const T = LC125._t, f = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; const ok = [100, 200, 300, 400, 500].every(lv => { const g = new Chess(f), m = T.botMove(f, lv); return !!m && !!g.move(m); });
      const mf = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', mm = T.botMove(mf, 500); const g = new Chess(mf); g.move(mm); return [ok, g.in_checkmate()]; })()"""))
    pg.click('[data-kgu]'); pg.wait_for_timeout(300)
    out('K6 grown-ups gate [question shown, wrong answer stays]', pg.evaluate("""(() => { const q = document.querySelector('.k-text').innerText; const i = document.querySelector('[data-kans]'); i.value = '1'; document.querySelector('[data-kgate]').click();
      return [/What is \\d+ × \\d+\\?/.test(q), !document.querySelector('.k-parent')]; })()"""))
    pg.evaluate("""(() => { const q = document.querySelector('.k-text').innerText.match(/(\\d+) × (\\d+)/); const i = document.querySelector('[data-kans]'); i.value = String(q[1] * q[2]); document.querySelector('[data-kgate]').click(); })()"""); pg.wait_for_timeout(400)
    out('K7 parent panel [shown, week line, start-screen switch, full app button]', pg.evaluate("[!!document.querySelector('.k-parent'), /This week/.test(document.body.innerText), !!document.querySelector('[data-kstartchk]'), !!document.querySelector('[data-kfull]')]"))
    out('K8 phone [overflow-x]', pg.evaluate(OVER))
    pg.click('[data-kfull]'); pg.wait_for_timeout(1200)
    out('K9 full app [hash, class gone]', pg.evaluate("[location.hash, document.documentElement.classList.contains('lc-kids')]"))
    c.close()
    c, pg = fresh(br, 'kidspaid', APP + '?paid=kids&kplan=year&session_id=cs_x#kids', close=False)
    out('K10 paid return [welcome sheet, licence on the device, address cleaned]', pg.evaluate("[/Welcome to Kids mode/.test(document.body.innerText), JSON.parse(localStorage.getItem('lc125-lic') || 'false'), location.search]"))
    pg.evaluate("[...document.querySelectorAll('.sheet-wrap [data-close]')].filter(b => !b.hasAttribute('data-ksign')).forEach(b => b.click())"); pg.wait_for_timeout(300); pg.click('[data-kgo="bot"]'); pg.wait_for_timeout(300)
    out('K11 paid [bot 100 open, 200 waits for a win (not a lock to buy)]', pg.evaluate("[!document.querySelector('[data-kbot=\"100\"]').classList.contains('is-lock'), /beat 100 first/.test(document.querySelector('[data-kbot=\"200\"]').innerText)]"))
    pg.click('[data-kgo="home"]'); pg.wait_for_timeout(300); pg.click('[data-kgo="rules"]'); pg.wait_for_timeout(300)
    out('K12 paid rules [all open]', pg.evaluate("document.querySelectorAll('[data-klesson].is-lock').length"))
    go(pg, '#home', 1200)
    out('K13 Kids mode pill on other pages', pg.evaluate("(() => { const p = document.querySelector('#lc125-pill'); return !!p && getComputedStyle(p).display !== 'none'; })()"))
    c.close()
    # ---------- kids.html ----------
    c, pg = fresh(br, 'kidspage', BASE + '/kids.html?src=ig')
    out('P1 page [title, four parts, two plans, Pro link, pay off]', pg.evaluate("[/screen time that trains thinking/i.test(document.querySelector('h1').innerText), document.querySelectorAll('.card .n').length, document.querySelectorAll('[data-plan]').length, !!document.querySelector('a[href=\"/app.html#upgrades\"]'), document.querySelector('#pay').disabled]"))
    pg.fill('#em', 'parent@x.be'); pg.wait_for_timeout(100)
    out('P2 e-mail only [pay off]', pg.evaluate("document.querySelector('#pay').disabled"))
    pg.check('#ok'); pg.click('[data-plan="month"]')
    out('P3 ticked [pay on, month picked]', pg.evaluate("[document.querySelector('#pay').disabled, document.querySelector('[data-plan=\"month\"]').classList.contains('on')]"))
    pg.click('#pay'); pg.wait_for_timeout(1500)
    a = last('stripe:kids') or {}
    out('P4 checkout call [plan, e-mail, consent, version, exact words, src]', [a.get('plan'), a.get('email'), a.get('consent'), a.get('consent_v'), (a.get('consent_text') or '').startswith('I ask for Lanckriet Chess Kids to start right away'), a.get('src')])
    out('P5 opened Stripe', pg.url.split('/c/')[0])
    c.close()
    c, pg = fresh(br, 'kidsphone', BASE + '/kids.html', '', 360, 780)
    out('P6 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- LC122e: the Social Media Manager ----------
    c, pg = fresh(br, 'smm', APP + '#smm', OWNER, 1280, 860)
    pg.wait_for_timeout(1500)
    out('S1 inbox CRM [views incl. VIP / Pro / E-book / Trial / Direct, member row, New tag, Pro tag]', pg.evaluate("""[[...document.querySelectorAll('[data-lc122-ibview]')].map(b => b.getAttribute('data-lc122-ibview')).join(','), document.querySelectorAll('[data-lc122-member]').length,
      !!document.querySelector('.lc122-tag.is-new'), [...document.querySelectorAll('.lc122-tag.is-ok')].some(e => e.innerText === 'Pro')]"""))
    pg.click('[data-lc122-ibview="vip"]'); pg.wait_for_timeout(700)
    out('S2 VIP view asked', (last('smm_inbox') or {}).get('p_filter', {}).get('view'))
    pg.click('[data-lc122-member="vip@x.be"]'); pg.wait_for_timeout(800)
    out('S3 profile card [asked by e-mail, level 20, VIP, rating, trainings]', [(last('smm_profile') or {}).get('p_email'), pg.evaluate("""(() => { const t = (document.querySelector('[data-lc122-pfbox]') || {}).innerText || ''; return [/Lv 20/.test(t), /VIP/.test(t), /vera_c · 1,234 Elo/.test(t), /12 chapters · 7 games reviewed/.test(t)]; })()""")])
    pg.click('[data-lc122-ibview="all"]'); pg.wait_for_timeout(700)
    pg.click('[data-lc122-ibopen="l1"]'); pg.wait_for_timeout(900)
    out('S4 a comment lead [private-reply window line, profile beside the chat]', pg.evaluate("[/ONE private reply/.test(document.body.innerText), !!document.querySelector('.lc122-ib.has-pf')]"))
    pg.evaluate("document.querySelector('[data-lc122-tab=overview]').click()"); pg.wait_for_timeout(1200)
    out('S5 16-Pro model [card, goal line, rows, behind pace, the gap named]', pg.evaluate("""(() => { const k = document.querySelector('[data-lc122-km]'); const t = k ? k.innerText : ''; return [!!k, /Goal: 16 new Pro a month/.test(t), k ? k.querySelectorAll('tr').length - 1 : 0, /behind pace/.test(t), /The gap is at/.test(t)]; })()"""))
    out('S6 model pure [pace and per day]', pg.evaluate("(() => { const r = LC122._t.kpiRows(%s); const p = r.find(x => x.k === 'pro'); return [p.target, p.pace, p.onPace, p.perDay]; })()" % _json.dumps(KM)))
    pg.evaluate("document.querySelector('[data-lc122-tab=playbook]').click()"); pg.wait_for_timeout(1200)
    out('S7 openers [five triggers, the comment opener with numbers, goal line per step]', pg.evaluate("""[document.querySelectorAll('.lc122-optr').length, !!document.querySelector('[data-lc122-opform="o1"]'), /20 sent/.test(document.querySelector('[data-lc122-opform="o1"]').innerText), document.querySelectorAll('.lc122-goal').length >= 5]"""))
    pg.click('[data-lc122-opform="o1"] [data-lc122-genb]'); pg.wait_for_timeout(800)
    gb = last('fn:/challenger') or {}
    out('S8 Generate B [asked with the champion, trigger, B filled]', [gb.get('target'), gb.get('trigger'), (gb.get('champion') or '')[:10], pg.evaluate("document.querySelector('[data-lc122-opform=\"o1\"] [name=b_text]').value")])
    pg.evaluate("document.querySelector('[data-lc122-tab=content]').click()"); pg.wait_for_timeout(1200)
    out('S9 content [concept, Publish now, Schedule, TikTok draft, Copy caption]', pg.evaluate("[!!document.querySelector('[data-lc122-ct=\"c1\"]'), !!document.querySelector('[data-lc122-igpub]'), !!document.querySelector('[data-lc122-igat]'), !!document.querySelector('[data-lc122-ttdraft]'), document.querySelectorAll('[data-lc122-ctcopy]').length]"))
    pg.once('dialog', lambda d: d.accept())
    pg.click('[data-lc122-igpub]'); pg.wait_for_timeout(1000)
    out('S10 Publish now [sent to the function]', (last('fn:/content/ig') or {}).get('id'))
    pg.click('[data-lc122-ttdraft]'); pg.wait_for_timeout(1000)
    out('S11 TikTok draft [sent]', (last('fn:/content/tt') or {}).get('id'))
    out('S12 no sideways scroll', pg.evaluate(OVER))
    c.close()
    c, pg = fresh(br, 'smmphone', APP + '#smm', OWNER)
    pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-lc122-tab=content]').click()"); pg.wait_for_timeout(900)
    out('S13 phone content [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- the build ----------
    c, pg = fresh(br, 'build', APP + '#home')
    out('B1 build [lc123, lc124, lc125 inline equal, inits, /kids rewrite, version]', pg.evaluate("""(async () => { const h = await (await fetch('/app.html')).text(); const eq = async n => { const f = await (await fetch('/' + n + '.js')).text(); const a = h.indexOf('/*@@module ' + n + '*/'), b = h.indexOf('/*@@end ' + n + '*/'); return a > 0 && h.slice(a, b + 10 + n.length) === f.trim(); };
      const v = await (await fetch('/vercel.json')).json(); return [await eq('lc123'), await eq('lc124'), await eq('lc125'), ['LC123.init()', 'LC124.init()', 'LC125.init()'].every(x => h.indexOf(x) > 0), v.rewrites.some(r => r.source === '/kids' && r.destination === '/kids.html'), CONFIG.version]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
