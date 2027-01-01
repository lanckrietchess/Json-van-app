# r9116 (9.116.0): real Chromium, Supabase stubbed.
#  A. LC150 in the Creator Studio: 🎬 Content opens the picker IN the Studio, "Put it on the board" draws the scene into the Studio's
#     RECORDING frame (Classic: over the board square; Scene 2: the input block), the strip steers it (mistakes, formats, gain), a tap
#     on the content board plays a move (the Studio's own board does not move), a second window (#content-studio, Screen 2) steers
#     the same scene live, both ways, "✕ Chessboard" brings the board back, an example carries its ribbon.
#  B. LC151 business partners: the owner's list and form (#partners-admin), a partner's dashboard (links, numbers, students, ledger,
#     payouts), the partner's own account (Business menu, Creator Studio, his dashboard, a message to his students, a new link, his
#     Content Studio), a new device arriving through a partner link (joined once, first touch, the note on Home), a member refused.
import json as _json, re as _re, os as _os, base64 as _b64
exec(open(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'suites', 'r9115.py')).read().split('with sync_playwright() as p:')[0].split('import json as _json, re as _re')[1])
_SR = "(() => { const h = [...document.querySelectorAll('*')].find(e => e.shadowRoot && e.shadowRoot.getElementById('stage')); return h ? h.shadowRoot : null; })()"
STUDIO_PRE = OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))"
PARTNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'p', refresh_token: '', exp: Date.now() + 36e5, email: 'coach.pete@x.be' }))"
DASH = {'ok': True, 'admin': False, 'partner': {'slug': 'pete', 'name': 'Coach Pete', 'share_pct': 50, 'products': ['pro', 'vip', 'book'], 'months': None, 'fee_pct': 0, 'fee_cents': 0, 'active': True},
  'totals': {'students': 2, 'signed_in': 1, 'paying': 1, 'revenue_cents': 19950, 'share_cents': 9975, 'paid_out_cents': 5000, 'month_share_cents': 9975, 'balance_cents': 4975, 'clicks': 31},
  'links': [{'code': 'pete', 'label': 'Coach Pete', 'active': True, 'clicks': 31, 'opens': 20, 'students': 2}, {'code': 'pete-yt', 'label': 'YouTube', 'active': True, 'clicks': 4, 'opens': 2, 'students': 0}],
  'months': [{'month': '2026-12', 'revenue_cents': 19950, 'share_cents': 9975}],
  'students': [{'id': 1, 'name': 'Sam', 'signed_in': True, 'chess': {'site': 'chesscom', 'user': 'sam_c', 'rating': 1340, 'start': 1200}, 'plan': 'Pro', 'joined_at': '2026-12-19T10:00:00Z', 'paid_cents': 19950, 'last_seen': '2026-12-19T12:00:00Z'},
               {'id': 2, 'name': 'Guest', 'signed_in': False, 'chess': None, 'plan': 'Free', 'joined_at': '2026-12-19T11:00:00Z', 'paid_cents': 0, 'last_seen': None}],
  'ledger': [{'ref': 'a1b2', 'at': '2026-12-19T10:05:00Z', 'product': 'pro', 'cents': 19950, 'fee_cents': 0, 'share_pct': 50, 'share_cents': 9975, 'status': 'paid', 'student': 'Sam'},
             {'ref': 'c3d4', 'at': '2026-12-19T10:06:00Z', 'product': 'book', 'cents': 999, 'fee_cents': 0, 'share_pct': 50, 'share_cents': 500, 'status': 'refunded', 'student': 'Sam'}],
  'payouts': [{'id': 1, 'cents': 5000, 'paid_at': '2026-12-19', 'note': 'December'}]}
LIST = {'ok': True, 'partners': [dict(DASH['partner'], email='coach.pete@x.be', note='', created_at='2026-12-19T09:00:00Z', totals=DASH['totals'])]}
WHO = {'x': 'owner', 'y': 'member', 'p': 'partner'}
HOLD = {'on': False, 'r': []}
def sb2(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    who = WHO.get(((r.request.headers.get('authorization') or '').split(' ') + [''])[1], 'guest')
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        if fn == 'lc150_queue' and HOLD['on']: CALLS.append([fn, args]); HOLD['r'].append(r); return   # 9.134.0: a slow server
        if fn == 'lc30_whoami':
            CALLS.append([fn, args]); return J(r, {'ok': True, 'is_admin': who == 'owner', 'email': {'owner': 'lanckrietchess@gmail.com', 'partner': 'coach.pete@x.be', 'member': 'anna@x.be'}.get(who, '')})
        if fn.startswith('lc151_') or fn == 'lc73_link_save':
            CALLS.append([fn, dict(args, _who=who)])
            if fn == 'lc151_me': return J(r, {'ok': True, 'partner': {'slug': 'pete', 'name': 'Coach Pete', 'share_pct': 50} if who == 'partner' else None,
                                              'student_of': {'slug': 'pete', 'name': 'Coach Pete'} if who == 'member' and STATE.get('student') else None})
            if fn == 'lc151_join': return J(r, {'ok': True, 'joined': True, 'partner': 'Coach Pete'})
            if fn == 'lc151_partners_list': return J(r, LIST if who == 'owner' else {'_err': 1})
            if fn == 'lc151_dashboard':
                if who == 'owner': return J(r, dict(DASH, admin=True, partner=dict(DASH['partner'], email='coach.pete@x.be'), students=[dict(s, email='sam@x.be') for s in DASH['students']]))
                if who == 'partner': return J(r, DASH)
                return J(r, {'message': 'forbidden'}, 400)
            if fn == 'lc151_message': return J(r, {'ok': True, 'sent': 1, 'guests': 1})
            if fn == 'lc73_link_save': return J(r, {'ok': True, 'code': args.get('p', {}).get('code')})
            return J(r, {'ok': True, 'created': True, 'slug': (args.get('p') or {}).get('slug'), 'totals': DASH['totals']})
    return sb(r)
def page2(br, tag, url, pre, w=1280, h=900, studio=False, init=None):
    c = mkctx(br, w, h, True) if not studio else mkctx(br, w, h)
    if studio: c.grant_permissions(['camera', 'microphone'], origin=BASE)
    if init: c.add_init_script(init)
    pg = c.new_page(); watch(pg, 'r9116-' + tag)
    pg.route(SB + '/**', sb2)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now() + 864e5, v: { on: false, entry: 'app', gate: 'off' } }))")
    if pre: pg.evaluate(pre)
    pg.goto(url)
    return c, pg
FRAME = "(a) => { const c = document.createElement('canvas'); c.width = a[0]; c.height = a[1]; const g = c.getContext('2d', { alpha: false }); LanckrietStudio._t.drawScene(g, a[0], a[1]); return c.toDataURL('image/png'); }"
# the share of the content panel's dark-blue look inside a rect (fractions of the frame)
SHARE = "(a) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d', { alpha: false }); LanckrietStudio._t.drawScene(g, 1080, 1920); const x = Math.round(a[0] * 1080), y = Math.round(a[1] * 1920), w = Math.round(a[2] * 1080), h = Math.round(a[3] * 1920); const d = g.getImageData(x, y, w, h).data; let n = 0, blue = 0; for (let i = 0; i < d.length; i += 64) { n++; const r = d[i], b = d[i + 2]; if (b > r + 12 && b > 25 && r < 45) blue++; } return Math.round(blue / n * 100); }"
def frame(pg, name, W=1080, H=1920):
    d = pg.evaluate(FRAME, [W, H]); open(SHOTS + '/r9116-frame-' + name + '.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
def sr(pg, js): return pg.evaluate("(() => { const R = " + _SR + "; " + js + " })()")
def sclick(pg, sel): pg.evaluate("document.querySelector(%s).click()" % _json.dumps(sel)); pg.wait_for_timeout(450)
TAP = """(sqs) => { const R = %s; const cv = R.getElementById('stage-cv'); const r = cv.getBoundingClientRect(); const B = LC150._t.boardRect(); if (!B) return 'no board';
  sqs.forEach(sq => { const f = 'abcdefgh'.indexOf(sq[0]), rk = +sq[1]; const col = B.flip ? 7 - f : f, row = B.flip ? rk - 1 : 8 - rk;
    const x = r.left + (B.x + (col + .5) / 8 * B.w) * r.width, y = r.top + (B.y + (row + .5) / 8 * B.h) * r.height;
    ['pointerdown', 'pointerup'].forEach(t => cv.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, composed: true, cancelable: true, pointerId: 1 }))); });
  return 'ok'; }""" % _SR
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    # ================= A. the content in the Creator Studio =================
    # 0 (9.134.0): the Content button while the list of players still comes in. Before, the picker asked again and again and the page stood still
    HOLD['on'] = True; c, pg = page2(br, 'slow', APP + '#studio', STUDIO_PRE, 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    n0 = len(calls('lc150_queue')); pg.evaluate("window.__tick = 0; setInterval(() => window.__tick++, 50)")
    sr(pg, "R.querySelector('[data-lc150-open]').click();"); pg.wait_for_timeout(2500)
    out('A0 the players still come in [the picker says so, the page lives, asked once at most]', ['Loading your players' in pg.evaluate(TXT('#lc150-pick')), pg.evaluate("window.__tick") > 25, len(calls('lc150_queue')) - n0 <= 1])
    HOLD['on'] = False
    for z in HOLD['r']: J(z, STATE['queue'])
    pg.wait_for_timeout(1500)
    out('A0b then the real players stand there, no example [items, example, still one picker]', [pg.evaluate("document.querySelectorAll('#lc150-pick [data-lc150-air]').length") >= 3, 'EXAMPLE' in pg.evaluate(TXT('#lc150-pick')).upper(), pg.evaluate("document.querySelectorAll('#lc150-pick').length")]); c.close()
    c, pg = page2(br, 'studio', APP + '#studio', STUDIO_PRE, 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    sr(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click();"); pg.wait_for_timeout(800)
    sr(pg, "const t = R.querySelector('[data-mb-tab=shoot]'); if (t) t.click();"); pg.wait_for_timeout(1500)
    b = pg.evaluate("(() => { const b = LanckrietStudio.layout().layers.board; return [b.x, b.y, b.w, b.h, b.on]; })()")
    inner = [b[0] + b[2] * .08, b[1] + b[3] * .08, b[2] * .84, min(b[2] * 1080, b[3] * 1920) / 1920 * .84]
    before = pg.evaluate(SHARE, inner)
    sr(pg, "R.querySelector('[data-lc150-open]').click();"); pg.wait_for_timeout(1500)
    out('A1 🎬 Content opens the picker IN the Studio [the layer, three lists, still on #studio, nothing on air yet]', [pg.evaluate(HAS('#lc150-pick')), pg.evaluate("document.querySelectorAll('#lc150-pick .col').length"), pg.evaluate("location.hash"), pg.evaluate("LC150.onAir()")])
    sclick(pg, '#lc150-pick [data-lc150-air=schedules][data-ref="p:t:tokCARLA0001"]'); pg.wait_for_timeout(800)
    after = pg.evaluate(SHARE, inner)
    out('A2 "Put it on the board" [picker closed, the on-air strip, on air, the board square of the RECORDING frame is now the schedule]', [pg.evaluate(HAS('#lc150-pick')), pg.evaluate(HAS('#lc150-strip')), pg.evaluate("LC150.onAir()"), before < 30, after > 60])
    frame(pg, 'overview')
    out('A3 the strip is page UI [outside the Studio shadow root, never in the frame]', [pg.evaluate("!!document.body.querySelector(':scope > #lc150-strip')"), sr(pg, "return !R.querySelector('#lc150-strip');")])
    sclick(pg, '#lc150-strip [data-lc150-skey=ArrowRight]'); pg.wait_for_timeout(400)
    m = pg.evaluate("(() => { const m = LC150._t.model(); return [m.mode, m.mi]; })()")
    pg.evaluate(FRAME, [1080, 1920]); pg.wait_for_timeout(900)
    frame(pg, 'mistake')
    BOARDVAR = "(() => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d', { alpha: false }); LanckrietStudio._t.drawScene(g, 1080, 1920); const B = LC150._t.boardRect(); const d = g.getImageData(Math.round(B.x * 1080), Math.round(B.y * 1920), Math.round(B.w * 1080), Math.round(B.h * 1920)).data; const s = new Set(); for (let i = 0; i < d.length; i += 400) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4); return s.size; })()"
    out('A4b the position is drawn on that board [many colours: squares and pieces, not an empty box]', pg.evaluate(BOARDVAR) > 6)
    out('A4 ▶ in the strip opens mistake 1 on the board [schedule, 0, the board drawn in the frame]', m + [pg.evaluate("!!LC150._t.boardRect()")])
    fen0 = pg.evaluate("LanckrietStudio.board.fen")
    out('A5 tap g7 then g6 on the content board in the Studio stage [move played on the content board]', [pg.evaluate(TAP, ['g7', 'g6']), pg.evaluate("(LC150._t.board() || {}).sans")])
    out('A6 the Studio’s own board did not move', pg.evaluate("LanckrietStudio.board.fen") == fen0)
    frame(pg, 'mistake-played')
    for mode, name in [('diff', 'diff'), ('proof', 'proof'), ('feedback', 'feedback')]:
        sclick(pg, '#lc150-strip [data-lc150-smode=%s]' % mode); frame(pg, name)
    sclick(pg, '#lc150-strip [data-lc150-smode=proof]'); sclick(pg, '#lc150-strip [data-lc150-ssub]'); frame(pg, 'future')
    out('A7 formats from the strip [proof + what comes next; gain +10]', [pg.evaluate("LC150._t.model().mode"), pg.evaluate("LC150._t.model().sub")])
    g0 = pg.evaluate("LC150._t.model().gain"); sclick(pg, '#lc150-strip [data-lc150-sgain="10"]')
    out('A8 the gain from the strip [+10]', pg.evaluate("LC150._t.model().gain") - g0)
    # the wide layout (a 16:9 input block) straight on a canvas
    d = pg.evaluate("(() => { LC150._t.ui().mode = 'schedule'; LC150._t.select(0); const c = document.createElement('canvas'); c.width = 1230; c.height = 1080; const g = c.getContext('2d'); LC150.drawIn(g, 0, 0, 1230, 1080); return c.toDataURL('image/png'); })()")
    open(SHOTS + '/r9116-frame-wide.png', 'wb').write(_b64.b64decode(d.split(',')[1]))
    # Scene 2 (split): the input block
    pg.evaluate("LC79.applyScene({ scene: 'split' })"); pg.wait_for_timeout(800)
    out('A9 Scene 2 (split) [the content fills the input block of the frame (top 60 %)]', pg.evaluate(SHARE, [.05, .05, .9, .5]) > 60)
    frame(pg, 'split')
    pg.evaluate("LC79.applyScene({ scene: 'classic' })"); pg.wait_for_timeout(600)
    # Screen 2: the controls in a second window
    c2 = c.new_page(); watch(c2, 'r9116-ctl'); c2.route(SB + '/**', sb2); c2.goto(APP + '#content-studio'); c2.wait_for_selector('[data-lc150-page]', timeout=30000); c2.wait_for_timeout(3500); c2.evaluate(CLOSE)
    out('A10 Screen 2 [the controls see the Studio, the scene follows: on air, the same item]', [c2.evaluate(TXT('[data-lc150-recst]')), c2.evaluate("LC150.onAir()"), c2.evaluate("LC150._t.ui().sel.schedules")])
    c2.evaluate("document.querySelector('[data-lc150-mode=schedule]').click()"); c2.wait_for_timeout(300)
    c2.evaluate("document.querySelector('[data-lc150-mi=\"1\"]').click()"); pg.wait_for_timeout(1500)
    out('A11 a click on Screen 2 changes the Studio [mistake 2 in the Studio]', pg.evaluate("[LC150._t.model().mode, LC150._t.model().mi]"))
    sclick(pg, '#lc150-strip [data-lc150-skey=ArrowRight]'); c2.wait_for_timeout(1500)
    out('A12 and back: ▶ in the Studio moves Screen 2 [mistake 3 on Screen 2]', c2.evaluate("LC150._t.ui().mi"))
    out('A13 the strip says Screen 2 is connected', pg.evaluate(TXT('#lc150-strip .st')))
    sclick(pg, '#lc150-strip [data-lc150-off]'); pg.wait_for_timeout(1200)
    out('A14 ✕ Chessboard [off air here and on Screen 2, the board is back in the frame]', [pg.evaluate("LC150.onAir()"), c2.evaluate("LC150.onAir()"), pg.evaluate(SHARE, inner) < 30, pg.evaluate(HAS('#lc150-strip:not(.idle)'))])
    c2.close()
    pg.evaluate("LC150._t.setData({ schedules: [], proof: [], feedback: [], hidden: {} }); LC150.putOn('schedules', 'x:sched')"); pg.wait_for_timeout(500)
    frame(pg, 'example')
    out('A15 an example on the board [the example flag, so the ribbon is drawn]', pg.evaluate("LC150._t.model().example"))
    pg.evaluate("LC150.offAir()"); c.close()
    # ================= B. business partners =================
    CALLS.clear()
    c, pg = page2(br, 'owner', APP + '#partners-admin', OWNER, 1280, 900)
    pg.wait_for_selector('[data-lc151-page]', timeout=30000); pg.wait_for_timeout(1500); pg.evaluate(CLOSE)
    out('B1 the owner’s list [a row per partner with the balance, the form]', [pg.evaluate("document.querySelectorAll('[data-lc151-open]').length"), '€49.75' in pg.evaluate(TXT('[data-lc151-page]')), pg.evaluate(HAS('[data-lc151-formbox]'))])
    pg.fill('[data-f=name]', 'Coach Max'); pg.fill('[data-f=email]', 'Max@X.be'); pg.fill('[data-f=slug]', 'Max Chess!'); pg.fill('[data-f=fee_pct]', '3'); pg.fill('[data-f=fee_eur]', '0.25')
    pg.uncheck('[data-prod=kids]'); sclick(pg, '[data-lc151-save]'); pg.wait_for_timeout(600)
    a = (last('lc151_partner_save') or {}).get('p') or {}
    out('B2 save a partner [cleaned code, share, fee in cents, products without Kids]', [a.get('slug'), a.get('share_pct'), a.get('fee_pct'), a.get('fee_cents'), 'kids' in (a.get('products') or []), a.get('months')])
    sclick(pg, '[data-lc151-open="pete"]'); pg.wait_for_selector('[data-lc151-page][data-slug]', timeout=15000); pg.wait_for_timeout(500)
    t = pg.evaluate(TXT('[data-lc151-page]'))
    out('B3 the owner opens a partner [his dashboard, his rule in words, the bio link, the students with e-mail]', [pg.evaluate("location.hash"), 'Coach Pete gets 50 % of every payment' in t, 'https://lanckrietchess.com/l/pete' in t, 'sam@x.be' in t, (last('lc151_dashboard') or {}).get('p_slug')])
    pg.fill('[data-lc151-pamount]', '49.75'); pg.fill('[data-lc151-pnote]', 'December'); sclick(pg, '[data-lc151-payout]'); pg.wait_for_timeout(400)
    a = last('lc151_payout_add') or {}
    out('B4 book a payout [cents, note]', [a.get('p_slug'), a.get('p_cents'), a.get('p_note')])
    out('B5 the Admin dropdown has the row', pg.evaluate("(() => { try { return JSON.stringify(LC123 && LC123._t ? LC123._t : {}).indexOf('partners-admin') >= 0 || document.documentElement.innerHTML.indexOf('#partners-admin') >= 0; } catch (e) { return false; } })()"))
    c.close()
    CALLS.clear()
    c, pg = page2(br, 'partner', APP + '#home', PARTNER, 1280, 900)
    pg.wait_for_timeout(5000); pg.evaluate(CLOSE)
    out('B6 the partner signs in [lc151_me: partner, the Business access (Creator Studio), the Partner dashboard in the Business menu]', [pg.evaluate("LC151.isPartner()"), pg.evaluate("V71.studio().business"), pg.evaluate("Nav5._t.BIZ.sections[0].items.filter(i => i.href === '#partner-hub' && i.when()).length")])
    pg.evaluate("location.hash = '#partner-hub'"); pg.wait_for_selector('[data-lc151-page][data-slug]', timeout=15000); pg.wait_for_timeout(500)
    t = pg.evaluate(TXT('[data-lc151-page]'))
    out('B7 his dashboard [his own (no slug asked), numbers, links, no e-mail addresses, a refunded row struck]', [(last('lc151_dashboard') or {}).get('p_slug'), '€49.75' in t and '€99.75' in t, 'l/pete/c/{{username}}' in t, '@' not in t.replace('{{', ''), pg.evaluate(HAS('tr.lc151-ref'))])
    pg.fill('[data-lc151-msg]', 'New lesson is up!'); sclick(pg, '[data-lc151-send]'); pg.wait_for_timeout(400)
    a = last('lc151_message') or {}
    out('B8 a message to all his students', [a.get('p_body'), a.get('p_ids'), a.get('_who')])
    pg.fill('[data-lc151-newcode]', 'Pete-YT2'); pg.fill('[data-lc151-newlabel]', 'YouTube'); sclick(pg, '[data-lc151-newlink]'); pg.wait_for_timeout(400)
    a = (last('lc73_link_save') or {}).get('p') or {}
    out('B9 a new link of his own [the cleaned code, platform partner]', [a.get('code'), a.get('platform'), a.get('label')])
    pg.evaluate("location.hash = '#content-studio'"); pg.wait_for_timeout(2000)
    out('B10 his Content Studio opens (his students only, the server scopes it)', [pg.evaluate(HAS('[data-lc150-page]')), pg.evaluate("LC150.canUse()")])
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.evaluate("location.hash = '#partner-hub'"); pg.wait_for_timeout(1500)
    out('B11 phone [no sideways scroll on his dashboard]', pg.evaluate(OVER))
    pg.screenshot(path=SHOTS + '/r9116-partner-phone.png', full_page=True)
    c.close()
    CALLS.clear(); STATE['student'] = True
    c, pg = page2(br, 'arrive', APP + '?src=pete#home', None, 390, 844)
    pg.wait_for_timeout(5500); pg.evaluate(CLOSE)
    a = last('lc151_join') or {}
    out('B12 a new device through /l/pete [joined once: the code, first touch, its device]', [a.get('p_code'), a.get('p_first'), bool(a.get('p_device')), a.get('_who'), len(calls('lc151_join'))])
    pg.evaluate("location.hash = '#quests'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1500)
    out('B13 the note on Home [whose link, what the coach sees]', ['You came through Coach Pete’s link' in pg.evaluate(TXT('[data-lc151-note]')), 'sees your name, your rating' in pg.evaluate(TXT('[data-lc151-note]'))])
    sclick(pg, '[data-lc151-noted]'); pg.evaluate("location.hash = '#quests'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(1200)
    out('B14 once [gone after OK]', pg.evaluate(HAS('[data-lc151-note]')))
    c.close()
    c, pg = page2(br, 'member', APP + '#partner-hub', MEMBER, 1280, 900)
    pg.wait_for_timeout(4500); pg.evaluate(CLOSE)
    out('B15 a member [not a partner, the dashboard says it is for partners, no Studio access]', [pg.evaluate("LC151.isPartner()"), 'business partners' in pg.evaluate(TXT('[data-lc151-page]')), pg.evaluate("!!V71.studio().business")])
    out('C1 build [lc150 / lc151 / lc79 / lc123 inline equal, init + afterRender wired, version]', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; };
      return [await one('lc150'), await one('lc151'), (await one('lc79')) && (await one('lc123')), html.indexOf('LC151.init()') > 0 && html.indexOf('LC151.afterRender(route)') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
