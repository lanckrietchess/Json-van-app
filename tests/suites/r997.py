# r997 (9.97.0): real Chromium, Supabase and the social function stubbed.
# LC122 / LC133: Accounts shows the Facebook Page and Instagram account of the Meta login, Messenger, the missing permissions and a
#        refused token, "Check connection" (/smm/meta_check) and "Sync Messenger" (/smm/sync_dms platform facebook); the Inbox has the
#        Messenger filter, the phase chip and the Messenger badge, "Analyze & tag all leads" (/smm/tag_all, then the AI rounds) and,
#        in a chat, the tag line (phase, ELO, struggles, budget) with the struggle summary and Messenger's reply window; the Bulk
#        update tab has "AI drafts for an app update" (/smm/ai_drafts with confirm, then the same job until done); phone width.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc42-onb', JSON.stringify({ step: 'done' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
WS = '11111111-1111-1111-1111-111111111111'
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f', 'goal': 'g'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
IG = {'id': 'a1', 'platform': 'instagram', 'username': 'lanckrietchess', 'status': 'error', 'last_error': 'Meta no longer accepts the Page token (the Page was not ticked in the last Meta login, or the app was removed from the Page). Press Reconnect, tick your Facebook Page AND your Instagram account.',
      'last_sync_at': '2026-12-09T14:00:00Z', 'scopes': 'pages_show_list,pages_messaging,instagram_basic,instagram_manage_messages,pages_manage_metadata', 'has_token': True,
      'stats': {'page_id': '1246488718553173', 'page_name': 'Lanckriet Chess', 'messenger': True, 'perm_missing': ['pages_read_engagement'], 'perm_nice': ['instagram_content_publish', 'instagram_manage_insights', 'business_management'], 'perm_extra': ['ads_management', 'ads_read'], 'needs_reconnect': True, 'followers_count': 5200, 'media_count': 310}}
NOW = '2026-12-09T15:30:00Z'
LEADS = [{'id': 'L1', 'handle': '', 'display_name': 'Frank Smith', 'platform': 'facebook', 'stage': 2, 'outcome': None, 'pinned': False, 'tags': ['Fase 2: Vraag/Pijn', 'ELO 800-1200', 'Struggle: Blunders', 'dm_fb'], 'can_api': True,
          'last_in_at': None, 'last_out_at': None, 'last_at': NOW, 'unread': True, 'needs_reply': True, 'last_text': 'I blunder my queen', 'last_dir': 'in', 'drafts': 0},
         {'id': 'L2', 'handle': 'anna_b', 'display_name': 'Anna', 'platform': 'instagram', 'stage': 3, 'outcome': None, 'pinned': False, 'tags': ['Fase 3: Review Link Gestuurd', 'dm_ig'], 'can_api': True,
          'last_in_at': None, 'last_out_at': None, 'last_at': NOW, 'unread': False, 'needs_reply': False, 'last_text': 'thanks', 'last_dir': 'in', 'drafts': 0}]
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [IG], 'ai': {'has_key': True, 'provider': 'anthropic', 'key_hint': '••••abcd', 'model': 'claude-sonnet-4-5'},
                'automations': {}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {'all': 2}, 'leads': LEADS, 'members': []}, 'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []},
  'smm_abtests_report': {'ok': True, 'tests': []}, 'smm_openers_list': {'ok': True, 'openers': []}, 'smm_sync_list': {'ok': True, 'jobs': []},
  'smm_lead_get': {'ok': True, 'lead': {'id': 'L1', 'handle': '', 'display_name': 'Frank Smith', 'platform': 'facebook', 'ext_user_id': 'psid-1', 'stage': 2, 'source': 'inbound_dm', 'tags': LEADS[0]['tags'], 'elo': 950,
                    'struggle_summary': 'Blunders: “Hi! I blunder my queen every game”', 'last_in_at': None},
                   'messages': [{'id': 1, 'dir': 'in', 'body': 'Hi! I blunder my queen every game', 'at': NOW}], 'drafts': [], 'hist': []},
  'smm_bulk_list': {'ok': True, 'jobs': []}, 'smm_style': {'ok': True, 'style': {'n': 10}, 'sample': 'Hey', 'bridge': 'x', 'bridge_on': True, 'auto_open_drafts': True}}
FN = {'/meta_check': {'ok': True, 'login': 'facebook', 'alive': True, 'healed': True, 'page': {'id': '1246488718553173', 'name': 'Lanckriet Chess'}, 'instagram': {'id': '1784', 'username': 'lanckrietchess'}, 'missing': ['pages_read_engagement'], 'messenger': True},
      '/sync_dms': {'ok': True, 'done': True, 'job': {'id': 'j1', 'threads': 4, 'added': 9, 'duplicates': 0}},
      '/tag_all': {'ok': True, 'tagged': 170, 'counts': {'Fase 1: Opener': 90, 'Fase 2: Vraag/Pijn': 60, 'Fase 3: Review Link Gestuurd': 20}, 'ai': {'tagged': 15, 'calls': 1, 'left': 0}}}
DRAFTS = [{'ok': True, 'bulk': 'b1', 'drafted': 6, 'api': 2, 'skipped': 0, 'calls': 1, 'left': 4, 'done': False}, {'ok': True, 'bulk': 'b1', 'drafted': 4, 'api': 1, 'skipped': 0, 'calls': 1, 'left': 0, 'done': True}]
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc72_me': return J(r, {'ok': True, 'code': '', 'title': '', 'tier': 0, 'owner': True, 'unread': 0, 'coach': 'Kyenzo'})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/' in u:
        path = '/' + u.split('/functions/v1/social/smm/')[1].split('?')[0]; CALLS.append([path, args])
        if path == '/ai_drafts': return J(r, DRAFTS[0] if not args.get('bulk') else DRAFTS[1])
        if path in FN: return J(r, FN[path])
        return J(r, {'ok': True})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r997-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    return c, pg
def tab(pg, name, ms=1200):
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=%s]'); if (t) t.click(); })()" % name); pg.wait_for_timeout(ms)
def last(name):
    x = [c[1] for c in CALLS if c[0] == name]; return x[-1] if x else None
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = fresh(br, 'acc', APP + '#smm', OWNER)
    tab(pg, 'accounts')
    body = pg.evaluate("(document.querySelector('[data-lc122-body]') || document.body).innerText")
    out('A1 accounts [Page name, Instagram, Messenger row, missing permission, refused token, when messages come in]', ['Facebook Page: Lanckriet Chess' in body, '@lanckrietchess' in body, 'Facebook Page · Messenger' in body,
        'pages_read_engagement' in body, 'tick your Facebook Page AND your Instagram account' in body, 'within 15 minutes' in body])
    out('A1b the Meta login [what is not possible yet, which rights must go before the review]', ['Not possible yet: post reels, see reel views' in body, 'also asks for ads_management, ads_read' in body])
    out('A2 no "manual: no DM API" for Facebook any more', 'Facebook manual' not in body and not pg.evaluate("!!document.querySelector('[data-lc122-manual=facebook]')"))
    pg.evaluate("document.querySelector('[data-lc122-metachk]').click()"); pg.wait_for_timeout(1200)
    out('A3 Check connection [meta_check called, result shown]', [last('/meta_check') == {'ws': WS}, 'the Page token works (renewed just now)' in pg.evaluate("document.querySelector('[data-lc122-body]').innerText")])
    SMM['smm_state']['accounts'][0] = dict(IG, status='connected', last_error=None, stats=dict(IG['stats'], needs_reconnect=False))
    pg.evaluate("location.hash = '#home'"); pg.wait_for_timeout(500); pg.evaluate("location.hash = '#smm'"); pg.wait_for_timeout(1800); tab(pg, 'accounts')
    pg.evaluate("document.querySelector('[data-lc122-syncfb]').click()"); pg.wait_for_timeout(1500)
    out('A4 Sync Messenger [platform facebook]', (last('/sync_dms') or {}).get('platform'))
    tab(pg, 'inbox', 1500)
    out('I1 inbox [Messenger filter, Messenger badge, phase chip F2 / F3]', [pg.evaluate("!!document.querySelector('[data-lc122-ibq] option[value=facebook]')"), pg.evaluate("[...document.querySelectorAll('.lc122-ibp')].some(x => x.textContent === 'Messenger')"),
        pg.evaluate("[...document.querySelectorAll('.lc122-tag.is-phase')].map(x => x.textContent).join(',')")])
    pg.evaluate("document.querySelector('[data-lc122-tagall]').click()"); pg.wait_for_timeout(1500)
    out('I2 Analyze & tag all leads [tag_all called, result line]', [last('/tag_all') == {'ws': WS}, pg.evaluate("(() => { const m = document.querySelector('[data-lc122-tagmsg]'); return m ? /Tagged 170 leads by the rules, 15 read by the AI/.test(m.textContent) : false; })()")])
    pg.evaluate("document.querySelector('[data-lc122-ibopen=L1]').click()"); pg.wait_for_timeout(1500)
    head = pg.evaluate("(() => { const h = document.querySelector('.lc122-chathead'); return h ? h.innerText : ''; })()")
    out('I3 chat [phase, ELO 950, Blunders, the struggle line, Messenger]', ['Fase 2: Vraag/Pijn' in head, 'ELO 950' in head, 'Struggle: Blunders' in head, 'I blunder my queen every game' in head, 'Messenger' in head])
    out('I4 reply window names Messenger', pg.evaluate("(() => { const w = document.querySelector('.lc122-win'); return w ? /Messenger/.test(w.textContent) : false; })()"))
    tab(pg, 'bulk', 1500)
    pg.evaluate("(() => { const f = document.querySelector('[data-lc122-baform]'); f.elements.note.value = 'The app now reviews your last game for free.'; f.requestSubmit(); })()"); pg.wait_for_timeout(2500)
    a = [x for x in CALLS if x[0] == '/ai_drafts']
    out('B1 AI drafts [first call with confirm + the note, then the same job, done]', [len(a), a[0][1].get('confirm') if a else None, (a[0][1].get('note') if a else '') == 'The app now reviews your last game for free.', a[-1][1].get('bulk') if a else None,
        pg.evaluate("(() => { const m = document.querySelector('[data-lc122-bamsg]'); return m ? /Ready: 10 drafts \\(3 by API now/.test(m.textContent) : false; })()")])
    c.close()
    c, pg = fresh(br, 'phone', APP + '#smm', OWNER, 390, 844)
    tab(pg, 'accounts'); out('P1 phone accounts [overflow-x]', pg.evaluate(OVER))
    tab(pg, 'bulk'); out('P2 phone bulk [overflow-x]', pg.evaluate(OVER))
    out('E1 embedded copy of lc122 + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const f = (await (await fetch('/lc122.js')).text()).trimEnd(); return [html.indexOf(f) >= 0, LC122.version]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
