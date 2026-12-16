# r9100 (9.100.0): real Chromium, Supabase stubbed.
# LC122 / LC136 "Onboarding & DM Links" in the Automations tab: A. the general link (source picker, Other…, Copy general link, Copy
#        message + link, the stats line), B. the personal link per Instagram / Messenger lead (list without TikTok, Copy message + link,
#        Link only, what comes along), the "App link" button on lead rows (Leads tab) and in the Inbox chat header, the message templates.
# LC136 in the app: the general link through the landing page (redirect, parameters out of the address bar, kept on the device, one DM
#        session, Kyenzo's welcome, one name question instead of the first-run questions, the review starts), kept over a reload and a
#        sign-in (the invite is claimed); the personal link (code checked, the chat imported into the DM, not counted as new, the
#        review starts from the name in the link, the review card with the Pro tour); an expired link falls back to the general flow;
#        the owner's own device is left alone; phone width.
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
WS = '11111111-1111-1111-1111-111111111111'
GEN = 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&source='
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f', 'goal': 'g'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
LEADS = [{'id': 'L-ig', 'handle': 'anna_ig', 'display_name': 'Anna Peeters', 'platform': 'instagram', 'stage': 2, 'source': 'manual', 'tags': [], 'last_text': 'hi', 'last_at': '2026-12-10T08:00:00Z', 'updated_at': '2026-12-10T08:00:00Z'},
         {'id': 'L-fb', 'handle': 'bart.fb', 'display_name': 'Bart', 'platform': 'facebook', 'stage': 1, 'source': 'manual', 'tags': [], 'last_text': 'hi coach', 'last_at': '2026-12-10T07:00:00Z', 'updated_at': '2026-12-10T07:00:00Z'},
         {'id': 'L-tt', 'handle': 'cleo_tt', 'display_name': 'Cleo', 'platform': 'tiktok', 'stage': 1, 'source': 'manual', 'tags': [], 'last_text': '', 'last_at': '2026-12-10T06:00:00Z', 'updated_at': '2026-12-10T06:00:00Z'}]
TOKP = 'tokPERSONAL1'
PURL = 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=' + TOKP + '&platform=instagram&u=anna_b&site=chesscom'
LINKS = {'L-ig': {'ok': True, 'kind': 'personal', 'url': PURL, 'message': 'Here is your personal link, Anna: ' + PURL + ' It opens your last lost game with my review straight away, and our chat comes along into the app.',
                  'platform': 'instagram', 'handle': 'anna_ig', 'token': TOKP, 'username': 'anna_b', 'site': 'chesscom', 'messages': 3, 'expires_at': '2027-02-08T08:00:00Z', 'opened': False, 'claimed': False},
         'L-fb': {'ok': True, 'kind': 'personal', 'url': 'https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=tokMESSENGER&platform=messenger', 'message': 'Here is your personal link, Bart: https://lanckrietchesstrainerhub.vercel.app/?start=dm-onboarding&lead=tokMESSENGER&platform=messenger It opens…',
                  'platform': 'messenger', 'handle': 'bart.fb', 'token': 'tokMESSENGER', 'username': '', 'site': '', 'messages': 1, 'expires_at': '2027-02-08T08:00:00Z', 'opened': False, 'claimed': False}}
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': []},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': LEADS, 'members': []}, 'smm_lead_list': {'ok': True, 'leads': LEADS},
  'smm_lead_get': {'ok': True, 'lead': LEADS[0], 'messages': [{'dir': 'in', 'body': 'hi', 'at': '2026-12-10T08:00:00Z'}], 'drafts': []},
  'smm_onboard_stats': {'ok': True, 'days': 30, 'general': [{'source': 'tiktok', 'sessions': 12, 'named': 8, 'leads': 8, 'tour': 3, 'signed_in': 2}, {'source': 'youtube', 'sessions': 2, 'named': 1, 'leads': 1, 'tour': 0, 'signed_in': 0}],
                        'personal': {'made': 5, 'opened': 4, 'signed_in': 2, 'tour': 1}},
  'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []}, 'smm_abtests_report': {'ok': True, 'tests': []}, 'smm_openers_list': {'ok': True, 'openers': []}}
F1 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
ONB = {'step': 'done', 'user': 'anna_b', 'site': 'chesscom', 'g1': {'pgn': '1. e4 e5', 'color': 'w'},
       'm': {'list': [{'fen': F1, 'no': 4, 'played': {'from': 'h5', 'to': 'e5', 'san': 'Qxe5+'}, 'bestUci': 'h5f7', 'bestSan': 'Qxf7#', 'loss': 9.9, 'oppUci': 'g8f6'}]}}
IMPORTED = [{'id': 10, 'owner': True, 'kind': 'import', 'body': 'Instagram · Hey Anna, thanks for the follow.', 'at': '2026-12-07T10:00:00Z'},
            {'id': 11, 'owner': False, 'kind': 'import', 'body': 'Instagram · pretty good, 1200', 'at': '2026-12-08T10:00:00Z'},
            {'id': 12, 'owner': True, 'kind': 'import', 'body': 'Instagram · Nice. What is holding you back?', 'at': '2026-12-08T11:00:00Z'},
            {'id': 13, 'owner': True, 'kind': 'welcome', 'body': 'Great, you made it.', 'at': '2026-12-10T09:00:00Z'}]
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'Great, you made it.', 'at': '2026-12-10T09:00:00Z'}]
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'smm_onboard_link': return J(r, LINKS.get(args.get('p_lead'), {'ok': False, 'error': 'no_lead'}))
        if fn == 'smm_onboard_msg_save': return J(r, {'ok': True})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn == 'lc136_open':
            t = args.get('p_token')
            if t == TOKP: return J(r, {'ok': True, 'kind': 'personal', 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'platform': 'instagram', 'lead': True, 'imported': 3, 'history': 3, 'claimed': False})
            return J(r, {'ok': False, 'error': 'expired'})
        if fn == 'lc136_session':
            return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': not args.get('p_token'), 'source': args.get('p_source'), 'platform': 'tiktok' if args.get('p_source') == 'tiktok' else args.get('p_source'),
                         'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': bool(args.get('p_username')), 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'):
            t = args.get('p_token'); msgs = IMPORTED if t == TOKP else WELCOME
            return J(r, {'ok': True, 'first': False, 'name': 'Anna', 'claimed': False, 'feedback': False, 'card': False, 'messages': msgs})
        if fn == 'lc126_invite_open': return J(r, {'ok': True, 'name': 'Anna', 'username': 'anna_b', 'site': 'chesscom', 'claimed': False, 'messages': 3})
        if fn == 'lc126_invite_claim': return J(r, {'ok': True, 'imported': 3, 'sent': False})
        if fn == 'lc135_event': return J(r, {'ok': True, 'sent': False, 'state': {}, 'messages': []})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900, wait=2800):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9100-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    pg.evaluate("window.__clip = []; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); } catch (e) {}")
    return c, pg
def tab(pg, name, ms=1400):
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=%s]'); if (t) t.click(); })()" % name); pg.wait_for_timeout(ms)
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
CLIP = "window.__clip[window.__clip.length - 1] || ''"
STASH = "JSON.parse(localStorage.getItem('lc136-start') || 'null')"
INV = "JSON.parse(localStorage.getItem('lc126-inv') || 'null')"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- the owner: Automations > Onboarding & DM Links ----------
    c, pg = fresh(br, 'owner', APP + '#smm', OWNER)
    pg.evaluate(CLOSE); tab(pg, 'automations', 1800)
    out('A1 the module [title, A, B, first card of Automations]', [pg.evaluate(TXT('[data-lc122-onbcard] h3')), pg.evaluate("Array.from(document.querySelectorAll('[data-lc122-onbcard] h4')).map(h => h.innerText)"),
        pg.evaluate("document.querySelector('[data-lc122-page] .lc122-onb') === document.querySelector('[data-lc122-page] .lc122-card')")])
    out('A2 the general link [box, TikTok by default]', pg.evaluate("document.querySelector('[data-lc122-onburl]').value"))
    click(pg, '[data-lc122-onbcopy="link"]', 500)
    out('A3 Copy general link [clipboard]', pg.evaluate(CLIP))
    click(pg, '[data-lc122-onbcopy="msg"]', 500)
    out('A4 Copy message + link [the message holds the link once]', [pg.evaluate(CLIP).startswith('Here you go: ' + GEN + 'tiktok'), pg.evaluate(CLIP).count(GEN)])
    out('A5 the stats line [TikTok numbers, every source]', pg.evaluate(TXT('[data-lc122-onbcard] .lc122-onbpart p.small.muted:last-of-type')))
    pg.evaluate("(() => { const s = document.querySelector('[data-lc122-onbsrc]'); s.value = 'messenger'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(500)
    out('A6 another source [Messenger]', pg.evaluate("document.querySelector('[data-lc122-onburl]').value"))
    pg.evaluate("(() => { const s = document.querySelector('[data-lc122-onbsrc]'); s.value = 'other'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(400)
    pg.evaluate("(() => { const i = document.querySelector('[data-lc122-onbother]'); i.value = 'YT Shorts!'; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(400)
    out('A7 Other… [cleaned to a slug]', pg.evaluate("document.querySelector('[data-lc122-onburl]').value"))
    out('B1 the personal list [Instagram + Messenger, no TikTok, two buttons each]', [pg.evaluate("Array.from(document.querySelectorAll('[data-lc122-onbli] b')).map(b => b.innerText)"),
        pg.evaluate("document.querySelectorAll('[data-lc122-onbli] [data-lc122-onblead]').length")])
    click(pg, '[data-lc122-onbli="L-ig"] [data-mode="msg"]', 900)
    out('B2 Instagram: Copy message + link [the call, the clipboard, what comes along]', [(last('smm_onboard_link') or {}).get('p_lead'), pg.evaluate(CLIP) == LINKS['L-ig']['message'],
        pg.evaluate(TXT('[data-lc122-onbli="L-ig"] .lc122-onbmade')), pg.evaluate("document.querySelector('[data-lc122-onbli=\"L-ig\"] .lc122-onbmade input').value") == PURL])
    click(pg, '[data-lc122-onbli="L-fb"] [data-mode="link"]', 900)
    out('B3 Messenger: Link only [the clipboard holds the link alone, platform=messenger]', pg.evaluate(CLIP))
    pg.evaluate("document.querySelector('[data-lc122-onbtpl] [name=p]').value = 'Yo {first_name}: {link}'"); click(pg, '[data-lc122-onbtpl] button[type=submit]', 700)
    out('B4 the templates [saved]', [(last('smm_onboard_msg_save') or {}).get('p_personal'), (last('smm_onboard_msg_save') or {}).get('p_general', '')[:10]])
    tab(pg, 'leads', 1500)
    out('B5 Leads tab [App link on Instagram + Messenger rows, not TikTok]', pg.evaluate("Array.from(document.querySelectorAll('.lc122-onbwrap [data-lc122-onblead]')).map(b => b.getAttribute('data-lc122-onblead'))"))
    click(pg, '.lc122-onbwrap [data-lc122-onblead="L-fb"]', 900)
    out('B6 one click on a lead row [message + link copied]', pg.evaluate(CLIP).startswith('Here is your personal link, Bart: '))
    tab(pg, 'inbox', 1500); click(pg, '[data-lc122-ibopen="L-ig"]', 1500)
    click(pg, '.lc122-chathead [data-lc122-onblead]', 900)
    out('B7 Inbox chat [App link in the header, the message in the reply box, copied]', [pg.evaluate(HAS('.lc122-chathead [data-lc122-onblead]')), pg.evaluate("document.querySelector('[data-lc122-compose] textarea').value") == LINKS['L-ig']['message'], pg.evaluate(CLIP) == LINKS['L-ig']['message']])
    c.close()
    c, pg = fresh(br, 'owner-phone', APP + '#smm', OWNER, 390, 844)
    pg.evaluate(CLOSE); tab(pg, 'automations', 1800)
    out('B8 phone [overflow-x, the link box fits]', [pg.evaluate(OVER), pg.evaluate("document.querySelector('[data-lc122-onburl]').getBoundingClientRect().right <= innerWidth")])
    c.close()
    # ---------- the general link, opened by a new player (TikTok) ----------
    CALLS.clear()
    c, pg = fresh(br, 'general', BASE + '/?start=dm-onboarding&source=tiktok', '', 390, 844, 4500)
    out('G1 the landing passes it to the app [path, parameters out of the address bar]', [pg.evaluate("location.pathname"), pg.evaluate("location.search")])
    out('G2 kept on the device [source, platform]', pg.evaluate("(s => [s.source, s.platform, !!s.token])(" + STASH + ")"))
    out('G3 one DM session [lc136_session with TikTok, the invite set, Kyenzo\'s DM arrived]', [(calls('lc136_session')[0] or {}).get('p_source'), pg.evaluate(INV + ".t"), len(calls('lc129_arrive')) >= 1])
    out('G4 one question instead of the first-run sheet [9.105.0: the two boxes in Kyenzo\'s DM, no LC80 welcome]', [pg.evaluate(HAS('.lc129-sheet [data-lc140-claim]')), pg.evaluate("!Array.from(document.querySelectorAll('.sheet-wrap h2, .sheet-wrap .sheet-title')).some(h => /Welcome/.test(h.innerText))")])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'bad name!'; f.requestSubmit(); })()"); pg.wait_for_timeout(300)
    out('G5 a bad name is refused [error line, the DM stays]', [pg.evaluate(TXT('[data-lc140-err]')) != '', pg.evaluate(HAS('[data-lc140-claim]'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc140-claim]'); f.elements.cc.value = 'https://www.chess.com/member/Anna_B'; f.requestSubmit(); })()"); pg.wait_for_timeout(2500)
    s = last('lc136_session') or {}
    out('G6 the name [profile link read, the session gets it (a lead), the review starts]', [s.get('p_username'), s.get('p_token'), pg.evaluate("!document.querySelector('[data-lc140-claim]')"),
        pg.evaluate("(typeof LC42 !== 'undefined' && LC42.owns()) || ((App.profile || {}).chess_com_username === 'Anna_B')")])
    n0 = len(calls('lc136_session'))
    pg.goto(APP); pg.wait_for_timeout(3500)
    out('G7 a reload (back from sign-up) [the flow is kept, same session, no second name question]', [pg.evaluate("(s => [s.source, s.token, s.u])(" + STASH + ")"), pg.evaluate("!document.querySelector('[data-lc136-name]')"), len(calls('lc136_session')) == n0])
    pg.evaluate("localStorage.setItem('lc42-onb', JSON.stringify(%s))" % _json.dumps(ONB)); pg.evaluate(MEMBER)
    pg.evaluate("window.dispatchEvent(new Event('lc39-signed-in'))"); pg.wait_for_timeout(3500)
    out('G8 signing in [the session is claimed into the account]', [(last('lc126_invite_claim') or {}).get('p_token'), pg.evaluate(INV + ".t")])
    c.close()
    # ---------- the personal link (Instagram), opened by the lead ----------
    CALLS.clear()
    c, pg = fresh(br, 'personal', BASE + '/?start=dm-onboarding&lead=' + TOKP + '&platform=instagram&u=anna_b&site=chesscom', '', 390, 844, 4500)
    out('P1 the code is checked and kept [lc136_open, the invite, no general session]', [(calls('lc136_open')[0] or {}).get('p_token'), pg.evaluate(INV + ".t"), pg.evaluate(INV + ".via"), len(calls('lc136_session'))])
    out('P2 the review starts from the name in the link [no name question]', [pg.evaluate("!document.querySelector('[data-lc136-name]')"), pg.evaluate("(typeof LC42 !== 'undefined' && LC42.owns()) || ((App.profile || {}).chess_com_username === 'anna_b')")])
    pg.evaluate("localStorage.setItem('lc42-onb', JSON.stringify(%s)); LC42 && LC42._t && LC42._t.put && 0" % _json.dumps(ONB))
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(s => s.remove()); LC129.open()"); pg.wait_for_timeout(900)
    out('P3 the Instagram chat in the DM [3 imported lines first, kept as written, then the welcome]', [pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m')).map(m => m.classList.contains('is-import') ? 'import' : 'msg')"),
        pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m.is-import p')).every(p => p.hasAttribute('data-lc117-keep'))")])
    out('P4 the old chat is not "new" [the chip counts the welcome only]', pg.evaluate("LC129._t.th() && LC129._t.th().messages.filter(m => m.owner && m.kind !== 'import').length"))
    out('P5 the complete review card, ready for the next step (9.102.0)', [pg.evaluate(HAS('.lc129-sheet [data-lc135-rev]')), pg.evaluate(HAS('.lc129-sheet [data-lc135-after]')), pg.evaluate("!document.querySelector('.lc129-sheet .lc135-chip.is-locked')")])
    out('P6 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    # ---------- an expired personal link: the general flow ----------
    CALLS.clear()
    c, pg = fresh(br, 'expired', BASE + '/?start=dm-onboarding&lead=tokEXPIRED01&platform=messenger', '', 390, 844, 4500)
    out('X1 expired [refused, a general session for Messenger, the name question]', [(calls('lc136_open')[0] or {}).get('p_token'), (calls('lc136_session')[0] or {}).get('p_source'), pg.evaluate(INV + ".t"), pg.evaluate(HAS('[data-lc140-claim]')), pg.evaluate("(" + STASH + ").fallback")])
    c.close()
    # ---------- a broken code ----------
    CALLS.clear()
    c, pg = fresh(br, 'broken', APP + '?start=dm-onboarding&lead=%3Cscript%3E&platform=instagram', '', 1280, 900, 4000)
    out('X2 a broken code [never sent, the general flow]', [len(calls('lc136_open')), (calls('lc136_session')[0] or {}).get('p_source'), pg.evaluate("(" + STASH + ").fallback")])
    c.close()
    # ---------- the owner's own device ----------
    CALLS.clear()
    c, pg = fresh(br, 'self', BASE + '/?start=dm-onboarding&source=tiktok', OWNER, 1280, 900, 4000)
    out('X3 the owner opening his own link [no session, no name question]', [len(calls('lc136_session')), pg.evaluate("!document.querySelector('[data-lc136-name]')")])
    out('E1 embedded copies [lc136, lc122, lc129] + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd(); return html.indexOf(f) >= 0; }; return [await one('lc136'), await one('lc122'), await one('lc129'), LC136.version, CONFIG.version]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
