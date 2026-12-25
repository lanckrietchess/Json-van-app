# r9110 (9.110.0): real Chromium, Supabase stubbed. Kyenzo's rebuilt DM road (16 Dec 2026):
#  A. the DM is a real page (#dm), never a pop-up; LC129.open() goes there; Feedback in its header.
#  S. "Simulate first login" while Google signs the owner in again: owner tools and admin off, the Game done step skips Google,
#     the DM stays the guest DM page and is never claimed into the owner account (the cause of "nothing happened" on 16 Dec).
#  M. a signed-in member is sent to the coach chat.
#  P. after the tour: "Continue to my training schedule"; not installed = "To easily access your training schedule, download the app
#     first" (iPhone guest: Google first); installed = straight to #system and the Pro offer; then a bar brings them back to the DM.
#  V. the tour plays Coach Lanckriet's recording only for exactly the text it was made from.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
NEW = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'owner-token', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
TESTER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'tester-token', refresh_token: '', exp: Date.now() + 36e5, email: 'tester@example.com' }))"
CALLS = []
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.', 'at': '2026-12-16T09:00:00Z'}]
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''; auth = r.request.headers.get('authorization', '')
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args, auth])
        if fn == 'lc30_whoami':
            if 'owner-token' in auth: return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
            return J(r, {'ok': True, 'is_admin': False})
        if fn == 'lc140_cfg_public': return J(r, {'ok': True, 'on': True, 'entry': 'app', 'gate': 'off', 'road': 'tour'})
        if fn == 'lc143_tester_me': return J(r, {'ok': True, 'tester': 'tester-token' in auth})
        if fn == 'lc136_session':
            return J(r, {'ok': True, 'token': 'tokGENERAL09', 'made': True, 'source': args.get('p_source'), 'platform': args.get('p_platform') or '',
                         'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': False, 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': WELCOME})
        if fn == 'lc138_step': return J(r, {'ok': True, 'posted': args.get('p_event'), 'state': {'now': '2026-12-16T09:30:00Z'}, 'messages': WELCOME})
        if fn == 'lc138_state': return J(r, {'ok': True, 'state': {'now': '2026-12-16T09:30:00Z'}})
        if fn in ('lc129_card', 'lc135_event', 'lc94_step', 'lc139_reason', 'lc137_variant', 'lc143_tester_device', 'lc141_consent_set'): return J(r, {'ok': True})
        if fn == 'lc141_consent_get': return J(r, {'ok': True, 'saved': False})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def ctx(br, tag, w=390, h=844):
    c = mkctx(br, w, h, w < 700); pg = c.new_page(); watch(pg, 'r9110-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    return c, pg
def fresh(br, tag, url, pre='', w=390, h=844, wait=5000):
    c, pg = ctx(br, tag, w, h)
    pg.goto(BASE + '/version.json')
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
LS = lambda k: "localStorage.getItem(%s)" % _json.dumps(k)
BOX = "(() => { const b = document.querySelector('.lc129-box'); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight, Math.round(r.height)]; })()"

with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- A: the DM is a page ----------
    CALLS.clear()
    c, pg = fresh(br, 'page', APP + '?src=ig_bio', NEW)
    out('A1 a new player lands in the DM page [#dm, a page not a pop-up, Feedback in its header, the two boxes]', [pg.evaluate("location.hash"),
        pg.evaluate(HAS('#view .lc129-sheet.lc129-page')), pg.evaluate(HAS('.lc129-sheet[role=dialog]')), pg.evaluate(HAS('.lc129-page [data-lc129-fb][href="#feedback"]')),
        pg.evaluate(HAS('.lc129-page [data-lc140-claim]'))])
    out('A2 phone [overflow-x, no Kyenzo chip on the DM page]', [pg.evaluate(OVER), pg.evaluate(HAS('#lc129-chip'))])
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(900)
    pg.evaluate("LC129.open()"); pg.wait_for_timeout(1200)
    out('A3 LC129.open() goes to the page [#dm, the page is there]', [pg.evaluate("location.hash"), pg.evaluate(HAS('.lc129-page'))])
    pg.evaluate("document.querySelector('.lc129-page').remove()"); pg.evaluate("LC129.open()"); pg.wait_for_timeout(500)
    out('A4 a page taken away while on #dm is drawn again', pg.evaluate(HAS('#view .lc129-page')))
    c.close()

    # ---------- S: a simulation where Google signs the owner in again ----------
    CALLS.clear()
    c, pg = fresh(br, 'sim-owner', APP + '#home', NEW + ";" + OWNER + ";localStorage.setItem('lc67-sim','1');localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL09', u: 'anna_b', site: 'chesscom', arrived: Date.now() }))", 390, 844, 6000)
    out('S1 owner session inside the simulation [owner tools off, admin off, sim flag]', [pg.evaluate("LC49.owner()"), pg.evaluate("Admin.active"), pg.evaluate("!!window.__lcSim")])
    out('S2 the Game done step skips Google in a simulation', 'Simulation: the Google step is skipped' in pg.evaluate("LC140.oneStep()"))
    pg.evaluate("LC129.open()"); pg.wait_for_timeout(1500)
    pg.evaluate("window.dispatchEvent(new CustomEvent('lc39-signed-in'))"); pg.wait_for_timeout(3000)
    out('S3 the DM stays the guest DM page [#dm, not the coach chat, never claimed into the owner account]', [pg.evaluate("location.hash"), pg.evaluate(HAS('.lc129-page')), len(calls('lc126_invite_claim'))])
    c.close()

    # ---------- M: a signed-in member ----------
    c, pg = fresh(br, 'member', APP + '#home', TESTER, 390, 844, 4000)
    pg.evaluate("location.hash = '#dm'"); pg.wait_for_timeout(1500)
    out('M1 a signed-in member without an open guest DM goes to the coach chat', pg.evaluate("location.hash"))
    c.close()

    # ---------- P: after the tour, the schedule, back to the DM ----------
    c, pg = fresh(br, 'plan', APP + '#home', NEW + ";localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL09', u: 'anna_b', site: 'chesscom', arrived: Date.now() }))", 390, 844, 4000)
    card = pg.evaluate("LC138.ctaHTML({ cta: { lc138: 'plan' } })")
    out('P1 the card after the tour [Continue to my training schedule]', ['Continue to my training schedule' in card, 'data-lc138-open' in card])
    pg.evaluate("LC140._t.put({ fb: { at: Date.now(), user: 'anna_b', site: 'chesscom', st: 'ready', n: 10, a: 10 } })")
    out('P2 not installed: the app first [needApp]', pg.evaluate("LC140._t.needApp()"))
    pg.evaluate("LC140._t.schedGate()"); pg.wait_for_timeout(800)
    out('P3 the sheet [title, the words, one button: Download the app]', [pg.evaluate(TXT('.lc140-sgate .sheet-head h2')) if False else pg.evaluate("(() => { const s = document.querySelector('.lc140-sgate'); return s ? s.getAttribute('aria-label') : '' })()"),
        'To easily access your training schedule, download the app first.' in pg.evaluate(TXT('.lc140-sgate')), pg.evaluate("document.querySelectorAll('.lc140-sgate .btn-row .btn').length"), pg.evaluate(HAS('.lc140-sgate [data-lc140-install]'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())")
    pg.evaluate("(() => { try { Object.defineProperty(LC87, 'ios', { configurable: true, get: () => true }) } catch (e) { LC87.ios = true } })()")
    pg.evaluate("LC140._t.schedGate()"); pg.wait_for_timeout(800)
    out('P4 iPhone guest: save the progress with Google first (one step)', [pg.evaluate(HAS('.lc140-sgate [data-lc39-google]')), pg.evaluate(HAS('.lc140-sgate [data-lc140-install]'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())")
    pg.evaluate("(() => { try { Object.defineProperty(LC87, 'ios', { configurable: true, get: () => false }) } catch (e) { LC87.ios = false } })()")
    pg.evaluate("window.__lc140Speed = 0.05; LC140._t.markInstalled('told')"); pg.wait_for_timeout(2500)
    out('P5 installed while the schedule was wanted: straight to the schedule [#system, the Pro offer asked]', [pg.evaluate("location.hash"), any(a.get('p_event') == 'plan_open' for a in calls('lc138_step'))])
    pg.wait_for_timeout(2500)
    sheet_open = pg.evaluate(HAS('.sheet-wrap'))
    out('P6 one thing at a time: no bar while a sheet is open', [sheet_open, sheet_open and pg.evaluate(HAS('.lc140-backfix.is-on'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())"); pg.wait_for_timeout(2000)
    out('P7 after looking around, a bar brings them back to the DM [bar shown, Back to my messages]', [pg.evaluate(HAS('.lc140-backfix.is-on')), pg.evaluate(HAS('.lc140-backfix [data-lc140-todm]'))])
    # 9.130.0: nothing slides over the schedule somebody just opened
    pg.evaluate("LC135._t.note('kyenzo', 'New message from Kyenzo')")
    out('P7b a new message while they read their schedule [no note on top: the bar says it]', pg.evaluate("!document.querySelector('#lc135-note')"))
    pg.evaluate("LC34.tokens.info = () => ({ on: false, left: 0 }); LC34.tokens.first = () => Date.now() - 9 * 864e5; localStorage.removeItem('lc90-seen'); LC90._t.reset(); LC90.check('test')"); pg.wait_for_timeout(2200)
    n1 = pg.evaluate(HAS('.sheet-wrap'))
    pg.evaluate("(() => { const a = JSON.parse(localStorage.getItem('lc140') || '{}'); a.planOpen = Date.now() - 2 * 864e5; localStorage.setItem('lc140', JSON.stringify(a)); const o = JSON.parse(localStorage.getItem('lc42-onb') || '{}'); o.at = o.doneAt = Date.now() - 2 * 864e5; localStorage.setItem('lc42-onb', JSON.stringify(o)); localStorage.removeItem('lc90-seen'); LC90._t.reset(); LC90.check('test') })()"); pg.wait_for_timeout(2600)
    out('P7c the first-week offer [waits on the day of the road, comes later]', [not n1, pg.evaluate(HAS('.sheet-wrap'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())"); pg.wait_for_timeout(300)
    pg.click('.lc140-backfix [data-lc140-todm]'); pg.wait_for_timeout(1500)
    out('P8 back in the DM page', [pg.evaluate("location.hash"), pg.evaluate(HAS('.lc129-page'))])
    # 9.130.0: the schedule is the next step: opening it ends the first review by itself, and its other two pages open
    pg.evaluate("""(() => { localStorage.setItem('lc42-onb', JSON.stringify({ v: 1, step: 'tease', at: Date.now() - 5000, since: Date.now() - 5000, m: { list: [{ k: 'M', fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1', played: { from: 'e2', to: 'e7', san: 'Qe7+' }, bestSan: 'Qe4+', loss: 300 }], idx: 0, fin: true } }));
        localStorage.setItem('lc19-sw', JSON.stringify({ on: 1, level: 1, base: 0 })); const a = JSON.parse(localStorage.getItem('lc140') || '{}'); a.planOpen = Date.now(); localStorage.setItem('lc140', JSON.stringify(a)); location.hash = '#system' })()"""); pg.wait_for_timeout(2600)
    out('P9 the schedule is open [the first review counts as done, quest level 2, no old step or quest above it, its panel on the page]', [pg.evaluate("LC42._t.st().step"), pg.evaluate("+LC19.quest.level()"),
        pg.evaluate("(b => !b || b.hidden || !/mistake by mistake|Quest level|Claim Level/i.test(b.innerText))(document.querySelector('#lc88'))"), pg.evaluate(HAS('#view [data-lc140-sched] .lc140-sch'))])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())")
    pg.evaluate("document.querySelector('[data-lc145-snav] a[href=\"#my-plan\"]').click()"); pg.wait_for_timeout(2600)
    out('P10 "Full plan" opens the full plan [address, its page]', [pg.evaluate("location.hash"), pg.evaluate(HAS('[data-lc138-page]'))])
    pg.evaluate("location.hash = '#schedule'"); pg.wait_for_timeout(1500)
    out('P11 "This week" too', [pg.evaluate("location.hash"), pg.evaluate("document.querySelector('[data-lc145-snav] a.is-on').textContent")])
    c.close()

    # ---------- V: Coach Lanckriet's voice in the tour ----------
    c, pg = fresh(br, 'voice', APP + '#home', '', 1280, 900, 3500)
    out('V1 FNV-1a as the build script [empty, "a"]', [pg.evaluate("LC132._t.fnv('')"), pg.evaluate("LC132._t.fnv('a')")])
    pg.evaluate("LC132._t.setClips({ 'app-think': { h: LC132._t.fnv('Hello there'), file: 'app-think.mp3' } })")
    out('V2 a clip plays only for exactly its text [match, edited text, unknown step]', [pg.evaluate("LC132._t.clipOf('app-think', 'Hello there')"), pg.evaluate("LC132._t.clipOf('app-think', 'Hello there!')"), pg.evaluate("LC132._t.clipOf('app-x', 'Hello there')")])
    pg.evaluate("LC132._t.setClips(null)"); pg.wait_for_timeout(200)
    v3 = pg.evaluate("""(async () => {
      const j = await (await fetch('assets/audio/tour/index.json', { cache: 'no-cache' })).json(); LC132._t.setClips(j.clips);
      const st = LC132._t.TOURS.app.find(x => x.id === 'think'), url = LC132._t.clipOf('app-think', LC132._t.spoken(st));
      const d = await new Promise(r => { const a = new Audio(url); a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(-1); setTimeout(() => r(-2), 8000); });
      const all = LC132._t.TOURS.app.concat(LC132._t.TOURS.pro).filter(x => x.id !== 'mode').every(x => !!LC132._t.clipOf((LC132._t.TOURS.pro.includes(x) ? 'pro-' : 'app-') + x.id, LC132._t.spoken(x)));
      return [!!url, d > 5, all];
    })()""")
    out('V3 the real clips [a clip for the step, it loads (seconds > 5), every step of both tours has its clip]', v3)
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
