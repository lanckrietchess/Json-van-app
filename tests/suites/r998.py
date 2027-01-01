# r998 (9.98.0): real Chromium, Supabase and the social function stubbed.
# LC122 / LC134: "Update & Sync All Channels" at the top of the Social Media Manager (every tab) and in the Outbound queue tab: it syncs
#        Instagram (profile, comments, DMs), the Facebook Page (comments, Messenger) and TikTok, then cleans the queue; the Outbound queue:
#        channel chips and kind chips with counts ("Instagram Follows (2)"), the source badge, the full comment text, the opener per
#        source, Copy @username, Copy opener, Open profile / DM (ig.me / tiktok / the Facebook comment), Sent (smm_queue_sent with the
#        edited text), Trash, Trash selected, Clear this list (confirm), the Not reachable view, the daily counter + limit; the export
#        drop / file input (Instagram followers_1.json, TikTok user_data.json, CSV with private / can_message) -> smm_queue_import;
#        the pure parsers; phone width.
import json as _json, os as _os, tempfile as _tf
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true })); localStorage.setItem('lc42-onb', JSON.stringify({ step: 'done' }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
GONE = set()
WS = '11111111-1111-1111-1111-111111111111'
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f', 'goal': 'g'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
IG = {'id': 'a1', 'platform': 'instagram', 'username': 'lanckrietchess', 'status': 'connected', 'has_token': True, 'scopes': 'x', 'last_sync_at': '2026-12-09T14:00:00Z', 'stats': {'page_id': '1246', 'page_name': 'Lanckriet Chess', 'messenger': True}}
TT = {'id': 'a2', 'platform': 'tiktok', 'username': 'lanckrietchess', 'status': 'connected', 'has_token': True, 'stats': {}}
NOW = '2026-12-09T15:30:00Z'
ITEMS = [{'id': 'Q1', 'handle': 'anna.chess', 'display_name': 'Anna', 'platform': 'instagram', 'kind': 'follow', 'at': NOW, 'opener': 'hey, thanks for the follow. How is your chess going?', 'state': 'open', 'comment': None, 'post': '', 'permalink': '', 'ext_user_id': ''},
         {'id': 'Q2', 'handle': 'bob_1200', 'display_name': '', 'platform': 'instagram', 'kind': 'follow', 'at': NOW, 'opener': 'hey, thanks for the follow.', 'state': 'open', 'comment': None, 'post': '', 'permalink': '', 'ext_user_id': ''},
         {'id': 'Q3', 'handle': 'eva.plays', 'display_name': '', 'platform': 'instagram', 'kind': 'comment', 'at': NOW, 'opener': 'hey, saw your comment “How do I stop hanging pieces?”. Good question', 'state': 'open',
          'comment': 'How do I stop hanging pieces? I lose every blitz game because of it and I really want to fix it before my club tournament next month.', 'post': 'Stop blundering in 3 steps', 'permalink': 'https://instagram.com/p/m1', 'ext_user_id': 'u1'},
         {'id': 'Q4', 'handle': '', 'display_name': 'Jan Peeters', 'platform': 'facebook', 'kind': 'comment', 'at': NOW, 'opener': 'hey, saw your comment', 'state': 'open', 'comment': 'Which line against the Advance?', 'post': 'New Caro-Kann video', 'permalink': 'https://facebook.com/p1?comment=fc1', 'ext_user_id': '9876543210'}]
QUEUE = {'ok': True, 'view': 'open', 'counts': {'instagram:follow': 2, 'instagram:comment': 1, 'facebook:comment': 1, 'tiktok:like': 5}, 'totals': {'open': 9, 'unreachable': 3, 'trashed': 1, 'sent': 4}, 'today': 4, 'limit': 40, 'items': ITEMS}
UNREACH = {'ok': True, 'view': 'unreachable', 'counts': QUEUE['counts'], 'totals': QUEUE['totals'], 'today': 4, 'limit': 40,
           'items': [{'id': 'Q9', 'handle': 'secret_one', 'display_name': '', 'platform': 'instagram', 'kind': 'follow', 'at': NOW, 'opener': 'hey', 'state': 'unreachable', 'is_private': True, 'comment': None, 'post': '', 'permalink': '', 'ext_user_id': ''}]}
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [IG, TT], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': [], 'goals': [], 'counts': {}},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': [], 'members': []}, 'smm_kpis': {'ok': True, 'kpi': {}}, 'smm_kpi_model': {'ok': False, 'error': 'x'}, 'smm_log_list': {'ok': True, 'log': []},
  'smm_abtests_report': {'ok': True, 'tests': []}, 'smm_openers_list': {'ok': True, 'openers': []}, 'smm_sync_list': {'ok': True, 'jobs': []},
  'smm_queue_sent': {'ok': True, 'today': 5}, 'smm_queue_trash': {'ok': True, 'trashed': 1}, 'smm_queue_clear': {'ok': True, 'trashed': 2}, 'smm_queue_refresh': {'ok': True, 'checked': 40},
  'smm_queue_import': {'ok': True, 'added': 3, 'duplicates': 1, 'invalid': 0, 'unreachable': 1, 'in_dm': 0}, 'smm_queue_opener_save': {'ok': True}, 'smm_queue_settings_save': {'ok': True, 'queue_daily_limit': 60}}
FN = {'/sync': {'ok': True, 'posts': 25}, '/sync_comments': {'ok': True, 'added': 4, 'comments': 6, 'posts': 2}, '/sync_dms': {'ok': True, 'done': True, 'job': {'id': 'j1', 'threads': 3, 'added': 2, 'duplicates': 1}}}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'smm_queue_sent': GONE.add(args.get('p_lead'))
        if fn == 'smm_queue_trash' and len(args.get('p_leads') or []) == 1: GONE.update(args.get('p_leads'))
        if fn == 'smm_queue': return J(r, UNREACH if (args.get('p') or {}).get('view') == 'unreachable' else dict(QUEUE, items=[x for x in ITEMS if x['id'] not in GONE]))
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/' in u:
        path = '/' + u.split('/functions/v1/social/smm/')[1].split('?')[0]; CALLS.append([path, args])
        return J(r, FN.get(path, {'ok': True}))
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r998-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    pg.evaluate(CLOSE); pg.wait_for_timeout(200)
    pg.evaluate("window.__clip = []; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } }, configurable: true }); } catch (e) {}")
    return c, pg
def tab(pg, name, ms=1400):
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=%s]'); if (t) t.click(); })()" % name); pg.wait_for_timeout(ms)
def last(name):
    x = [c[1] for c in CALLS if c[0] == name]; return x[-1] if x else None
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TMP = _tf.mkdtemp()
F_IG = _os.path.join(TMP, 'followers_1.json'); open(F_IG, 'w').write(_json.dumps([{'title': '', 'media_list_data': [], 'string_list_data': [{'href': 'https://www.instagram.com/ig_one', 'value': 'ig_one', 'timestamp': 1765000000}]},
    {'title': '', 'string_list_data': [{'href': 'https://www.instagram.com/ig_two', 'value': 'ig_two', 'timestamp': 1765000100}]}]))
F_TT = _os.path.join(TMP, 'user_data.json'); open(F_TT, 'w').write(_json.dumps({'Activity': {'Follower List': {'FansList': [{'Date': '2026-12-01 10:00:00', 'UserName': 'tt_fan'}]}}}))
F_CSV = _os.path.join(TMP, 'likers.csv'); open(F_CSV, 'w').write('platform,kind,username,comment,private,can_message\ninstagram,like,liker_one,,no,yes\ninstagram,like,hidden_two,,yes,\nfacebook,comment,fb.user,"great, thanks",,\n')
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = fresh(br, 'queue', APP + '#smm', OWNER)
    out('H1 the sync button at the top of the Social Media Manager', pg.evaluate("!!document.querySelector('.lc122-top [data-lc122-syncall]') && /Update & Sync All Channels/.test(document.querySelector('.lc122-top [data-lc122-syncall]').textContent)"))
    tab(pg, 'queue', 1800)
    body = pg.evaluate("document.querySelector('[data-lc122-body]').innerText")
    out('Q1 queue tab [the sync button, the drop zone, channel chips with counts]', [pg.evaluate("!!document.querySelector('.lc122-qtop [data-lc122-syncall]')"), pg.evaluate("!!document.querySelector('[data-lc122-qdrop] input[type=file]')"),
        pg.evaluate("[...document.querySelectorAll('[data-lc122-qpl]')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")])
    out('Q2 the cards [source badges, full comment text, the post, the opener]', [pg.evaluate("[...document.querySelectorAll('.lc122-qsrc')].map(x => x.textContent).join(',')"), 'before my club tournament next month.' in body, 'On: Stop blundering in 3 steps' in body, pg.evaluate("document.querySelector('[data-lc122-qop=Q3]').value.indexOf('How do I stop hanging pieces') > 0")])
    click(pg, '[data-lc122-qpl=instagram]', 1200)
    out('Q3 Instagram selected [kind chips with counts]', pg.evaluate("[...document.querySelectorAll('[data-lc122-qk]')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')"))
    out('Q4 the filter is asked from the server [platform, kind]', [(last('smm_queue') or {}).get('p', {}).get('platform'), (last('smm_queue') or {}).get('p', {}).get('kind')])
    click(pg, '[data-lc122-qk=follow]', 1200)
    out('Q5 Instagram Follows [kind sent]', (last('smm_queue') or {}).get('p', {}).get('kind'))
    click(pg, '[data-lc122-qcu="anna.chess"]', 500); click(pg, '[data-lc122-qco=Q3]', 500)
    out('C1 Copy @username, Copy opener', pg.evaluate("window.__clip"))
    out('C2 Open profile / DM [Instagram DM, Facebook comment]', pg.evaluate("[document.querySelector('[data-lc122-qrow=Q1] a').href, document.querySelector('[data-lc122-qrow=Q4] a').href, document.querySelector('[data-lc122-qrow=Q1] a').target]"))
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-qop=Q1]'); t.value = 'hey Anna, thanks for the follow!'; t.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(600)
    out('S0 an edited opener is saved', (last('smm_queue_opener_save') or {}).get('p_text'))
    click(pg, '[data-lc122-qsent=Q1]', 1200)
    s = last('smm_queue_sent') or {}
    out('S1 Sent [lead, the edited text, the row leaves the list, today counter]', [s.get('p_lead'), s.get('p_text'), pg.evaluate("!document.querySelector('[data-lc122-qrow=Q1]')"), pg.evaluate("/Today: 5|Today: 4/.test(document.querySelector('.lc122-qday').textContent)")])
    click(pg, '[data-lc122-qtrash=Q2]', 1000)
    out('T1 Trash one', (last('smm_queue_trash') or {}).get('p_leads'))
    out('T0 the trashed row is gone', pg.evaluate("!document.querySelector('[data-lc122-qrow=Q2]')"))
    pg.evaluate("document.querySelectorAll('[data-lc122-qsel]').forEach((x, i) => { if (i < 2) x.checked = true; })")
    click(pg, '[data-lc122-qtrashsel]', 1000)
    out('T2 Trash selected [two ids]', len((last('smm_queue_trash') or {}).get('p_leads') or []))
    click(pg, '[data-lc122-qclear]', 1000)
    cl = (last('smm_queue_clear') or {}).get('p') or {}
    out('T3 Clear this list [confirm, the filter]', [cl.get('confirm'), cl.get('platform'), cl.get('view')])
    click(pg, '[data-lc122-qv=unreachable]', 1200)
    out('U1 Not reachable [the private account, no Sent button]', [pg.evaluate("/Private account/.test(document.querySelector('[data-lc122-body]').innerText)"), pg.evaluate("!document.querySelector('[data-lc122-qsent]')")])
    click(pg, '[data-lc122-qv=open]', 1200)
    pg.evaluate("(() => { const i = document.querySelector('[data-lc122-qlimit]'); i.value = '60'; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(700)
    out('L1 the daily limit is saved', (last('smm_queue_settings_save') or {}).get('p'))
    pg.set_input_files('[data-lc122-qfile]', [F_IG, F_TT, F_CSV]); pg.wait_for_timeout(1200)
    out('I1 the files are read [people found]', pg.evaluate("document.querySelector('[data-lc122-qimpmsg]').textContent"))
    pg.evaluate("document.querySelector('[data-lc122-qimp]').requestSubmit()"); pg.wait_for_timeout(1500)
    rows = (last('smm_queue_import') or {}).get('p_rows') or []
    out('I2 import [rows, IG followers, TikTok fan, CSV liker, private flag, comment text]', [len(rows), sorted(r['handle'] for r in rows if r['platform'] == 'instagram' and r['kind'] == 'follow'), [r['handle'] for r in rows if r['platform'] == 'tiktok'],
        next((r.get('can_message') for r in rows if r['handle'] == 'liker_one'), None), next((r.get('is_private') for r in rows if r['handle'] == 'hidden_two'), None), next((r.get('text') for r in rows if r['platform'] == 'facebook'), None)])
    out('I3 the result line', pg.evaluate("document.querySelector('[data-lc122-qimpmsg]').textContent"))
    CALLS.clear()
    click(pg, '.lc122-top [data-lc122-syncall]', 3500)
    seq = [c[0] + ((':' + c[1].get('platform')) if isinstance(c[1], dict) and c[1].get('platform') else '') for c in CALLS if c[0].startswith('/') or c[0] == 'smm_queue_refresh']
    out('Y1 Update & Sync All Channels [the steps in order]', seq)
    out('Y2 the summary', pg.evaluate("(() => { const m = document.querySelector('[data-lc122-syncallmsg]'); return m ? /Instagram: 4 new comments · Facebook: 4 new comments · TikTok: videos synced/.test(m.textContent) : false; })()"))
    tab(pg, 'inbox', 1200)
    out('Y3 the button is there on another tab too', pg.evaluate("!!document.querySelector('.lc122-top [data-lc122-syncall]')"))
    out('P1 pure parsers [IG, TikTok, FB name-only, CSV header, plain lines, dedupe]', pg.evaluate("""(() => { const P = LC122._t.parseQueue;
      const a = P([{ name: 'followers_1.json', text: JSON.stringify({ relationships_followers: [{ string_list_data: [{ value: 'NewIG', timestamp: 1765000000 }] }] }) }], '', 'instagram', 'follow');
      const b = P([{ name: 'fb.json', text: JSON.stringify({ followers_v3: [{ name: 'Jan Peeters', timestamp: 1765000000 }] }) }], '', 'instagram', 'follow');
      const c = P([], '@one\\nhttps://www.instagram.com/two/\\none\\nbad name!', 'tiktok', 'like');
      return [a.rows[0].handle + ':' + a.rows[0].kind, b.rows[0].platform + ':' + b.rows[0].ext_user, c.rows.map(r => r.handle + ':' + r.platform + ':' + r.kind).join(','), c.bad]; })()"""))
    out('P2 qLink [IG DM, TikTok profile, FB id, FB search]', pg.evaluate("""(() => { const L = LC122._t.qLink; return [L({ platform: 'instagram', handle: 'eva' }), L({ platform: 'tiktok', handle: 'tt' }), L({ platform: 'facebook', ext_user_id: '123456789' }), L({ platform: 'facebook', ext_user_id: 'name:jan', display_name: 'Jan P' })]; })()"""))
    c.close()
    c, pg = fresh(br, 'phone', APP + '#smm', OWNER, 390, 844)
    tab(pg, 'queue', 1800); out('M1 phone queue [overflow-x]', pg.evaluate(OVER))
    out('E1 embedded copy of lc122 + build', pg.evaluate("(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const f = (await (await fetch('/lc122.js')).text()).trimEnd(); return [html.indexOf(f) >= 0, LC122.version]; })()"))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
