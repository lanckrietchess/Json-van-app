# r9109 (9.109.0): real Chromium, Supabase stubbed. The DM road checked end to end:
#  Q. a brand-new device (a real fresh install, not an admin) never sees LC30's two-step questionnaire ("Step 2 of 2 · Connect"):
#     the DM opens with the welcome and the two boxes; the DM box fills the screen (phone) / is centred (computer). Control: ?lc140=0
#     still shows the old questionnaire, so the check can see it at all.
#  S. "Simulate first login" (owner): the device restarts as a new visitor on the DM road, stays out of the data (lc94-excluded kept,
#     tester flag, lc143_tester_device), no questionnaire.
#  T. testers: a test account signed in marks the device (lc143_tester_me); ?test=1 on a link (app and landing) marks it before any
#     sign-in and no funnel step is sent.
#  F. the training schedule: framework() imports the first 10 games, then 100 (LC119 rush on); the schedule card is locked while the
#     first 10 are analysed ("Analysing your first games: a / 10", "Make puzzles meanwhile" opens engine-free puzzles), then unlocks
#     with a "ready" sheet; opening it goes to #system (no level lock), asks for the Pro offer (plan_open), shows "Back to my messages"
#     and the install wall (no close button).
#  R. the tour ring follows its element when the page scrolls.
#  C. signed in, the DM is the coach chat.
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
    c = mkctx(br, w, h, w < 700); pg = c.new_page(); watch(pg, 'r9109-' + tag)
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
    # ---------- Q: a real fresh install ----------
    CALLS.clear()
    c, pg = fresh(br, 'fresh', APP + '?src=ig_bio', NEW)
    out('Q1 fresh install, phone [no questionnaire, no "How did you find", DM with the two boxes, level-0 answered by the DM road]', [
        pg.evaluate(HAS('.lc30-ask')), 'How did you find' in pg.evaluate("document.body.innerText"), pg.evaluate(HAS('.lc129-sheet [data-lc140-claim]')),
        pg.evaluate("(() => { try { const s = LC30.level0.s(); return s.choice + ':' + !!s.dm } catch (e) { return 'x' } })()")])
    b = pg.evaluate(BOX)
    out('Q2 the DM page on a phone [fills most of the screen, ends on the screen]', [bool(b) and b[3] >= 0.7 * b[2], bool(b) and b[1] <= b[2]])
    out('Q3 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    c, pg = fresh(br, 'fresh-pc', APP + '?src=ig_bio', NEW, 1280, 900)
    b = pg.evaluate(BOX)
    out('Q4 the DM box on a computer [no questionnaire, centred, tall]', [pg.evaluate(HAS('.lc30-ask')), bool(b) and b[0] > 0 and b[1] < b[2], bool(b) and b[3] >= 700])
    c.close()
    c, pg = fresh(br, 'fresh-off', APP + '?lc140=0', NEW, 390, 844, 4500)
    out('Q5 control: ?lc140=0 still shows the old questionnaire', pg.evaluate(HAS('.lc30-ask')))
    c.close()

    # ---------- S: Simulate first login ----------
    CALLS.clear()
    c, pg = fresh(br, 'sim', APP + '?src=dm1', OWNER + ";localStorage.setItem('lc94-excluded', JSON.stringify(Date.now()));", 390, 844, 9000)
    out('S1 owner before [owner, no DM]', [pg.evaluate("(() => { try { return LC49.owner() } catch (e) { return 'x' } })()"), pg.evaluate(HAS('.lc129-sheet'))])
    # the harness seeds an onboarded state when lc-hub-v2 is missing; a real wiped device has none, so the reload writes the real fresh state
    try: pg.evaluate("window.__lc67Reload = () => { localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } })); location.hash = ''; location.reload(); }")
    except Exception as e: print('sim hook', str(e)[:80])
    for k in range(3):
        try: pg.evaluate("window.__lc67Reload = () => { localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } })); location.hash = ''; location.reload(); }; setTimeout(() => LC67.sim.start(), 50)"); break
        except Exception as e: print('sim start', str(e)[:60]); pg.wait_for_timeout(3000)
    pg.wait_for_timeout(7000)
    out('S2 simulating [sim on, signed out, kept out of the data, tester flag]', [pg.evaluate("LC67.sim.on()"), pg.evaluate("!LC26.sync.session()"),
        bool(pg.evaluate(LS('lc94-excluded'))), pg.evaluate(LS('lc143-tester'))])
    out('S3 the DM road [no questionnaire, DM with the two boxes, tester device reported, no funnel step]', [pg.evaluate(HAS('.lc30-ask')),
        pg.evaluate(HAS('.lc129-sheet [data-lc140-claim]')), bool(calls('lc143_tester_device')), len(calls('lc94_step'))])
    try: pg.evaluate("setTimeout(() => LC67.sim.stop(), 50)")
    except Exception as e: print('sim stop', str(e)[:80])
    pg.wait_for_timeout(5000)
    out('S4 stop [the owner session is back]', [pg.evaluate("!LC67.sim.on()"), pg.evaluate("(() => { const s = LC26.sync.session(); return s ? s.email : '' })()")])
    c.close()

    # ---------- T: testers ----------
    CALLS.clear()
    c, pg = fresh(br, 'tester', APP + '#home', TESTER, 390, 844, 5000)
    out('T1 a test account signed in [lc143_tester_me asked, device kept out of the data]', [bool(calls('lc143_tester_me')), bool(pg.evaluate(LS('lc94-excluded'))), pg.evaluate(LS('lc143-tester'))])
    pg.evaluate("localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL09', u: 'anna_b', site: 'chesscom' }))")
    pg.evaluate("LC129.open()"); pg.wait_for_timeout(900)
    out('C1 signed in, the DM is the coach chat', [pg.evaluate("location.hash"), pg.evaluate(HAS('.lc129-sheet'))])
    c.close()
    CALLS.clear()
    c, pg = fresh(br, 'testlink', APP + '?src=ig_bio&test=1', NEW, 390, 844, 5000)
    out('T2 ?test=1 in the app [device marked, tester device reported, no funnel step, the DM road still runs]', [bool(pg.evaluate(LS('lc94-excluded'))),
        bool(calls('lc143_tester_device')), len(calls('lc94_step')), pg.evaluate(HAS('.lc129-sheet [data-lc140-claim]'))])
    c.close()
    CALLS.clear()
    c, pg = fresh(br, 'testland', BASE + '/?test=1&land=1', '', 390, 844, 3000)
    out('T3 ?test=1 on the landing page [marked, no funnel step]', [bool(pg.evaluate(LS('lc94-excluded'))), len(calls('lc94_step'))])
    c.close()

    # ---------- F: the training schedule ----------
    CALLS.clear()
    c, pg = fresh(br, 'plan', APP + '?src=ig_bio', NEW, 390, 844, 4500)
    pg.evaluate("(window.LC159 && LC159.close(), undefined)")                    # 9.132.0: the first screen waits for a name; this part starts after it
    pg.evaluate("""(() => {
      window.__mf = [];
      LC126.makeFramework = (u, s, n) => { window.__mf.push(n); return Promise.resolve({ ok: true, games: n }); };
      window.__games = Array.from({ length: 10 }, (_, i) => ({ id: 'g' + i, t: Date.now() - i * 6e4, ana: i < 3 ? { v: 1 } : null }));
      LC119._t.all = async () => window.__games;
      LC140.framework('anna_b', 'chesscom');
    })()""")
    pg.wait_for_timeout(600)
    out('F1 framework [the first 10, then 100; the analysis does not wait for the tour]', [pg.evaluate("window.__mf"), pg.evaluate("LC140._t.st().fb.st"), pg.evaluate("!!window.__lc119Rush")])
    pg.evaluate("document.querySelectorAll('.lc129-sheet').forEach(x => x.remove())")
    pg.evaluate("(() => { const d = document.createElement('div'); d.id = 't-card'; d.innerHTML = '<a class=\"lc138-card\" href=\"#my-plan\" data-lc138-open>Your personal training schedule</a>'; document.body.appendChild(d); })()")
    pg.wait_for_timeout(2600)
    out('F2 the schedule card while analysing [locked, the count, puzzles offered]', [pg.evaluate(HAS('[data-lc138-open][data-lc140-lock]')),
        pg.evaluate(TXT('#t-card [data-lc140-wait]')).strip()[:60], pg.evaluate(HAS('#t-card [data-lc140-puz]'))])
    click(pg, '[data-lc138-open]', 1500)
    out('F3 a tap on the locked card [puzzles, not the schedule]', [pg.evaluate(HAS('.lc140-puzsheet [data-lc140-pb] .lc126-b')), pg.evaluate("location.hash") != '#system'])
    pg.evaluate("document.querySelectorAll('.sheet-wrap').forEach(x => x.remove())")
    pg.evaluate("window.__games.forEach(g => g.ana = { v: 1 })"); pg.wait_for_timeout(3200)
    out('F4 the first 10 analysed [unlocked, the ready sheet, rush off]', [pg.evaluate(HAS('[data-lc138-open][data-lc140-lock]')), pg.evaluate("LC140._t.st().fb.st"),
        pg.evaluate(HAS('.sheet-wrap a[href=\"#my-plan\"]')), pg.evaluate("!window.__lc119Rush")])
    click(pg, '.sheet-wrap a[href="#my-plan"]', 2500)
    gate_txt = pg.evaluate(TXT('.lc140-sgate'))
    pg.click('.lc140-sgate [data-lc140-install]'); pg.wait_for_timeout(1200)
    pg.click('[data-lc140-done]'); pg.wait_for_timeout(3500)
    out('F5 opening it [9.110.0: "download the app first" before the schedule, then #system, no level lock, the Pro offer asked, Back to my messages]', [
        'download the app first' in gate_txt, pg.evaluate("location.hash"),
        not pg.evaluate(HAS('#view .lc26-locked, #view [data-lc26-lock]')), any(a.get('p_event') == 'plan_open' for a in calls('lc138_step')),
        pg.evaluate(HAS('[data-lc140-back] [data-lc140-todm]'))])
    out('F6 debug [installed, a sheet open, locked, invite, signed in]', [pg.evaluate("LC140._t.installed()"), pg.evaluate(HAS('.sheet-wrap')), pg.evaluate("LC140.planLocked()"), pg.evaluate("!!localStorage.getItem('lc126-inv')"), pg.evaluate("!!LC26.sync.session()")])
    c.close()

    # ---------- R: the tour ring ----------
    c, pg = fresh(br, 'ring', APP + '#home', '', 1280, 900, 3500)
    pg.evaluate("(() => { try { LC132.start('dm', 'manual', 'app') } catch (e) {} })()"); pg.wait_for_timeout(1600)
    # room to scroll (the first stop's page fits on one screen), then the ring must stand on its element before and after
    pg.evaluate("(() => { const d = document.createElement('div'); d.style.cssText = 'height:1400px'; document.body.appendChild(d); })()"); pg.wait_for_timeout(150)
    ON = "(() => { const r = document.querySelector('.lc132-ring'), t = document.querySelector('[data-lc96-intro]') || document.querySelector('.lc96'); if (!r || !t) return null; const b = t.getBoundingClientRect(); return [r.style.cssText, Math.abs(parseFloat(r.style.top) + 6 - Math.max(b.top, 6)) <= 1, parseFloat(r.style.height) > 200] })()"
    r1 = pg.evaluate(ON); pg.evaluate("scrollBy(0, 60)"); pg.wait_for_timeout(250); r2 = pg.evaluate(ON)
    out('R1 the tour ring [follows the page without a lag]', [bool(r1), 'transition: none' in (r1 or [''])[0], bool(r1 and r2) and r1[0] != r2[0] and r1[1:] == [True, True] and r2[1:] == [True, True]])
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
