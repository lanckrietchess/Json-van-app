# smm988 (9.88.0): the Social Media Manager (LC122, #smm), real Chromium at 390x844, Supabase and the social function stubbed.
# The Business menu has the row; the owner sees the Overview's DM Sales KPIs (leads by source, reply rate, steps, goals, drop-off step,
# 24 h digest), the Test-mode banner; Leads (pinned first, filter -> smm_lead_list with the filter, the lead card with the thread and a
# draft); a draft's Send that Instagram refuses falls back to Copy & open; "I sent it" -> smm_draft_update sent; Automations save with
# Live asked first; Scripts & A/B (side by side, sample counter, declare a winner); Analysis (the drop-off step marked); Accounts & AI
# (the key field is a password field, the saved key is only a hint, the key goes to smm_ai_save and then Test); Import parses usernames
# and profile links; the Data Briefing's "Paying share" card is gone and the DM Sales card fills in; a member without business access
# gets no menu row; pure helpers (A/B verdict, ranges, import parsing); no sideways scroll.
import json as _json
APP = 'http://127.0.0.1:8765/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
WS = '11111111-1111-1111-1111-111111111111'
BOOT = {'ok': True, 'admin': True, 'business': False, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}, {'id': '22222222-2222-2222-2222-222222222222', 'name': 'Club Brugge', 'kind': 'partner', 'role': 'owner'}]}
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's' + str(i), 'followup': 'f' + str(i)} for i, n in enumerate(['Opener sent', 'Current Elo / state asked', 'Goal / gap identified', 'Roadmap shared', 'Offer / next step sent', 'Won / booked or stalled'], 1)]
STATE = {'ok': True, 'role': 'owner',
  'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {'roadmap_link': 'https://x/roadmap'}, 'capture_url': SB + '/functions/v1/social/smm/capture', 'capture_key': 'cap0123456789abcdef0123'},
  'accounts': [{'id': 'a1', 'platform': 'instagram', 'username': 'lanckrietchess', 'status': 'connected', 'stats': {'followers_count': 12400, 'media_count': 310}, 'last_sync_at': '2026-12-04T08:00:00Z', 'last_error': None, 'scopes': 'instagram_business_basic,instagram_business_manage_comments', 'has_token': True}],
  'ai': {'provider': 'anthropic', 'model': 'claude-sonnet-4-5', 'key_hint': '••••6789', 'validated_at': '2026-12-04T08:00:00Z', 'last_error': None, 'has_key': True},
  'automations': {'comment_reply': {'enabled': True, 'live': False, 'config': {'keywords': ['roadmap', 'RM'], 'public_reply': True, 'public_templates': ['Check your DMs!'], 'dm_template': 'Hey {first_name}! {roadmap_link}', 'cooldown_hours': 72, 'daily_cap': 60}},
                  'dm_opener': {'enabled': True, 'live': True, 'config': {'template': 'Hey!', 'only_new_threads': True}},
                  'follow_draft': {'enabled': True, 'live': False, 'config': {'template': 'Thanks for the follow'}}, 'like_draft': {'enabled': True, 'live': False, 'config': {'template': 'Saw your like'}},
                  'intent_tag': {'enabled': True, 'live': True, 'config': {'rules': {'roadmap': ['roadmap', 'rm']}}}, 'stall_followup': {'enabled': True, 'live': False, 'config': {'max_followups': 2}}},
  'stages': STAGES, 'abtests': [], 'goals': [{'period': 'week', 'metric': 'leads', 'target': 50}, {'period': 'month', 'metric': 'won', 'target': 10}],
  'counts': {'drafts': 3, 'pinned': 2, 'leads': 40}}
KPI = {'ok': True, 'kpi': {'leads': 40, 'leads_by_source': {'comment_keyword': 25, 'inbound_dm': 15}, 'openers': 30, 'first_replies': 18, 'reply_rate': 60.0, 'active_by_stage': {'1': 10, '2': 6, '3': 4, '4': 2},
  'followups_pending': 3, 'followups_sent': 7, 'pinned': 2, 'roadmaps': 9, 'qualified': 8, 'won': 3, 'stalled': 4, 'response_minutes': 42, 'velocity_days': 5.5, 'purchases': 2,
  'top_topics': [{'topic': 'The Vienna trap', 'leads': 12, 'replied': 8, 'won': 2}], 'goals': []}}
AN = {'ok': True, 'days': 60, 'funnel': [{'stage': 1, 'name': 'Opener sent', 'reached': 30, 'next': 18, 'mature': 28, 'stalled_here': 2, 'reply_minutes': 30},
  {'stage': 2, 'name': 'Current Elo / state asked', 'reached': 18, 'next': 4, 'mature': 16, 'stalled_here': 5, 'reply_minutes': 120}, {'stage': 3, 'name': 'Goal / gap identified', 'reached': 4, 'next': 3, 'mature': 4, 'stalled_here': 0, 'reply_minutes': None}],
  'objections': {'price': 5, 'time': 2}, 'objection_stage': {'price': 5}, 'by_source': [{'source': 'comment_keyword', 'leads': 25, 'replied': 17, 'qualified': 6, 'won': 2}, {'source': 'inbound_dm', 'leads': 15, 'replied': 3, 'qualified': 2, 'won': 1}],
  'reply_hours': {'19': 6, '20': 9, '8': 1}, 'samples': []}
LOG = {'ok': True, 'digest': {'trigger': 12, 'sent': 5, 'would_send': 4, 'error': 1}, 'log': [{'at': '2026-12-04T09:00:00Z', 'kind': 'error', 'detail': 'comment_reply DM failed: rate limit', 'lead': 'l1', 'handle': 'anna', 'meta': {}}]}
AB = {'ok': True, 'tests': [{'id': 't1', 'name': 'Opener: question vs offer', 'target': 'opener', 'stage': None, 'a_text': 'What is your rating?', 'b_text': 'Want my free roadmap?', 'split': 0.5, 'status': 'running', 'winner': None,
  'numbers': {'A': {'sent': 12, 'replied': 6, 'progressed': 3, 'stalled': 1, 'won': 0}, 'B': {'sent': 10, 'replied': 2, 'progressed': 1, 'stalled': 2, 'won': 0}}}]}
LEADS = {'ok': True, 'leads': [{'id': 'l1', 'platform': 'instagram', 'handle': 'anna', 'display_name': 'Anna', 'source': 'comment_keyword', 'source_ref': 'roadmap', 'source_topic': 'The Vienna trap', 'intents': ['roadmap'], 'tags': ['no_reply'], 'stage': 2, 'outcome': None, 'pinned': True, 'pinned_reason': 'No reply after step 2', 'followups': 1, 'last_text': 'I am 1200', 'last_dir': 'in', 'drafts': 1, 'updated_at': '2026-12-04T08:00:00Z'},
  {'id': 'l2', 'platform': 'instagram', 'handle': 'bob', 'display_name': '', 'source': 'inbound_dm', 'source_topic': '', 'intents': [], 'tags': [], 'stage': 1, 'outcome': None, 'pinned': False, 'pinned_reason': '', 'followups': 0, 'last_text': 'hi', 'last_dir': 'in', 'drafts': 0, 'updated_at': '2026-12-04T07:00:00Z'}]}
LEAD = {'ok': True, 'lead': dict(LEADS['leads'][0], created_at='2026-12-01T08:00:00Z', notes=''), 'messages': [{'dir': 'out', 'body': 'Hey Anna! Here is the roadmap', 'at': '2026-12-02T08:00:00Z', 'automated': True, 'stage': 1, 'variant': 'A'}, {'dir': 'in', 'body': 'I am 1200', 'at': '2026-12-02T09:00:00Z', 'automated': False, 'stage': 1, 'variant': None}],
  'drafts': [{'id': 'd1', 'kind': 'follow_up', 'body': 'Still keen to work out what is holding your rating back?', 'status': 'pending', 'reason': 'No reply after step 2', 'stage': 2, 'variant': None, 'created_at': '2026-12-04T08:00:00Z'}], 'history': []}
DRAFTS = {'ok': True, 'drafts': [{'id': 'd1', 'kind': 'follow_up', 'body': 'Still keen?', 'status': 'pending', 'reason': 'No reply', 'stage': 2, 'variant': None, 'created_at': '2026-12-04T08:00:00Z', 'lead': {'id': 'l1', 'handle': 'anna', 'platform': 'instagram', 'stage': 2}},
  {'id': 'd2', 'kind': 'opener', 'body': 'Thanks for the follow', 'status': 'pending', 'reason': 'New follow', 'stage': 0, 'variant': 'B', 'created_at': '2026-12-04T08:00:00Z', 'lead': {'id': 'l3', 'handle': 'eve.chess', 'platform': 'instagram', 'stage': 0}}]}
CALLS = []
J = lambda r, o: r.fulfill(status=200, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        try: args = _json.loads(body or '{}')
        except Exception: args = {}
        CALLS.append([fn, args])
        m = {'smm_bootstrap': BOOT, 'smm_state': STATE, 'smm_kpis': KPI, 'smm_log_list': LOG, 'smm_abtests_report': AB, 'smm_analysis': AN, 'smm_lead_list': LEADS, 'smm_lead_get': LEAD, 'smm_draft_list': DRAFTS}
        if fn in m: return J(r, m[fn])
        if fn == 'smm_import': return J(r, {'ok': True, 'added': len(args.get('p_rows') or []), 'skipped_duplicates': 0})
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn == 'lc36_data_briefing': return J(r, {'ok': True, 'kpi': {'total_members': 100, 'paying_members': 2, 'paying_pct': 2}, 'members': {}, 'intake': {}})
    if '/functions/v1/social/smm/' in u:
        path = u.split('/functions/v1/social/smm')[1].split('?')[0]
        try: args = _json.loads(body or '{}')
        except Exception: args = {}
        CALLS.append(['fn:' + path, args])
        if path == '/send': return J(r, {'ok': False, 'manual': True, 'error': 'This person has not messaged you yet', 'open': 'https://ig.me/m/anna'})
        if path == '/ai': return J(r, {'ok': True, 'model': 'claude-sonnet-4-5', 'text': '1. What works: comment keywords reply 68%.', 'rules': []})
        return J(r, {'ok': False, 'error': 'stub'})
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre=''):
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'smm988-' + tag)
    pg.route(SB + '/**', sb)
    pg.goto('http://127.0.0.1:8765/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(3000)
    pg.evaluate("window.open = (u) => { window.__opened = u; return null }; navigator.clipboard && (navigator.clipboard.writeText = async (t) => { window.__copied = t })")
    return c, pg
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
def tab(pg, t):
    pg.evaluate("document.querySelector('[data-lc122-tab=%s]').click()" % t); pg.wait_for_timeout(900)
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = fresh(br, 'pure', APP + '#home')
    out('pure [A/B too small, A/B real gap, ranges, import]', pg.evaluate("""(() => { const t = LC122._t;
      const v1 = t.abVerdict({sent: 12, replied: 6}, {sent: 10, replied: 2}), v2 = t.abVerdict({sent: 100, replied: 60}, {sent: 100, replied: 30});
      const w = t.range('week', '2026-12-04T12:00:00Z'), r30 = t.range('30', '2026-12-04T12:00:00Z');
      const im = t.parseImport('username\\nhttps://www.instagram.com/anna.chess/\\n@bob_1, like, Vienna trap, Bob\\n<script>, x', 'follow');
      return [[v1.ready, v1.need, v1.lead], [v2.ready, v2.sure, v2.lead], new Date(w.from).getDay(), Math.round((Date.parse(r30.to) - Date.parse(r30.from)) / 864e5), im.map(x => x.handle + '/' + x.event).join(' ')]; })()"""))
    out('business menu row [present, not shown to a plain member]', pg.evaluate("[Nav5._t.BIZ.sections[0].items.some(x => x.href === '#smm'), (Nav5._t.BIZ.sections[0].items.find(x => x.href === '#smm') || {when: () => true}).when()]"))
    c.close()
    c, pg = fresh(br, 'owner', APP + '#smm', OWNER); pg.wait_for_timeout(1500)
    out('overview [title, tabs, KPI cards, reply rate, sources, purchases, test banner, goals rows]', pg.evaluate("""[!!document.querySelector('.lc122 h1'), document.querySelectorAll('[data-lc122-tab]').length, document.querySelectorAll('.lc122-kc').length,
      document.querySelector('.lc122-kpis').innerText.indexOf('first reply 60%') >= 0, document.querySelector('.lc122-kpis').innerText.indexOf('Comment keyword 25') >= 0,
      document.querySelector('.lc122-kpis').innerText.indexOf('DM purchases (Stripe): 2') >= 0, /Test mode: Comment/.test(document.querySelector('.lc122-note').innerText), document.querySelectorAll('.lc122-body .lc122-tbl tr').length > 2]"""))
    out('overview [drop-off step named, steps bars, digest, workspace picker, overflow]', pg.evaluate("""[/Step 2 \\(Current Elo/.test(document.querySelector('.lc122-rules').innerText), document.querySelectorAll('.lc122-st').length, document.querySelectorAll('.lc122-chip').length, document.querySelectorAll('[data-lc122-ws] option').length, %s]""" % OVER))
    out('kpis asked [range, three timeframes]', [len([x for x in CALLS if x[0] == 'smm_kpis']) >= 3, all(x[1].get('p_ws') == WS for x in CALLS if x[0] == 'smm_kpis')])
    tab(pg, 'leads')
    out('leads [rows, pinned first, pinned reason, drafts count, overflow]', pg.evaluate("""[document.querySelectorAll('.lc122-lead').length, document.querySelector('.lc122-lead').classList.contains('is-pin'), /No reply after step 2/.test(document.querySelector('.lc122-lead').innerText), /1 draft/.test(document.querySelector('.lc122-lead').innerText), %s]""" % OVER))
    pg.evaluate("const f = document.querySelector('[data-lc122-filter]'); f.elements.stage.value = '2'; f.elements.pinned.checked = true; f.requestSubmit()"); pg.wait_for_timeout(900)
    lf = [x[1] for x in CALLS if x[0] == 'smm_lead_list'][-1]
    out('filter [sent to the server]', [lf.get('p_filter', {}).get('stage'), lf.get('p_filter', {}).get('pinned')])
    pg.evaluate("document.querySelector('.lc122-lead').click()"); pg.wait_for_timeout(1200)
    out('lead card [sheet, thread in + out, draft, step select at 2]', pg.evaluate("""[!!document.querySelector('.lc122-sh'), document.querySelectorAll('.lc122-sh .lc122-msg.is-in').length, document.querySelectorAll('.lc122-sh .lc122-msg.is-out').length, document.querySelectorAll('.lc122-sh [data-lc122-draft]').length, document.querySelector('.lc122-sh [name=stage]').value]"""))
    pg.evaluate("document.querySelector('.lc122-sh [data-lc122-send]').click()"); pg.wait_for_timeout(1200)
    out('send refused by Instagram [manual: copied, Instagram chat opened]', pg.evaluate("[window.__opened || '', (window.__copied || '').indexOf('Still keen') === 0]"))
    pg.evaluate("document.querySelector('.lc122-sh [data-lc122-sent]').click()"); pg.wait_for_timeout(900)
    du = [x[1] for x in CALLS if x[0] == 'smm_draft_update'][-1]
    out('I sent it [draft, status sent, text kept]', [du.get('p_draft'), du.get('p_status'), du.get('p_body', '').startswith('Still keen')])
    pg.evaluate("const f = document.querySelector('.lc122-sh [data-lc122-leadform]'); f.elements.stage.value = '4'; f.elements.tags.value = 'hot, #b2b'; f.requestSubmit()"); pg.wait_for_timeout(900)
    ls = [x[1] for x in CALLS if x[0] == 'smm_lead_save'][-1]
    out('step override [stage, tags]', [ls['p_lead'].get('stage'), ls['p_lead'].get('tags')])
    pg.evaluate(CLOSE); pg.wait_for_timeout(500)
    tab(pg, 'drafts')
    out('drafts [two, variant shown, buttons per draft]', pg.evaluate("[document.querySelectorAll('.lc122-draft').length, /variant B/.test(document.querySelectorAll('.lc122-draft')[1].innerText), document.querySelectorAll('.lc122-draft')[0].querySelectorAll('button').length]"))
    pg.evaluate("document.querySelectorAll('.lc122-draft')[1].querySelector('[data-lc122-rephrase]').click()"); pg.wait_for_timeout(900)
    out('rephrase [through the server, text replaced]', [any(x[0] == 'fn:/ai' and x[1].get('action') == 'rephrase' for x in CALLS), pg.evaluate("document.querySelectorAll('.lc122-draft')[1].querySelector('textarea').value.indexOf('What works') >= 0")])
    tab(pg, 'automations')
    out('automations [six cards, a test-mode select, settings form]', pg.evaluate("[document.querySelectorAll('[data-lc122-auto]').length, document.querySelector('[data-lc122-auto=comment_reply] [name=live]').value, !!document.querySelector('[data-lc122-settings]')]"))
    pg.evaluate("window.confirm = () => { window.__asked = 1; return true }; const f = document.querySelector('[data-lc122-auto=comment_reply]'); f.elements.live.value = '1'; f.elements.keywords.value = 'roadmap, rm, review'; f.requestSubmit()"); pg.wait_for_timeout(900)
    au = [x[1] for x in CALLS if x[0] == 'smm_automation_save'][-1]
    out('save automation [asked before Live, kind, live, keywords, caps kept]', [pg.evaluate("window.__asked || 0"), au.get('p_kind'), au.get('p_live'), au.get('p_config', {}).get('keywords'), au.get('p_config', {}).get('daily_cap')])
    tab(pg, 'steps')
    out('steps [six, timer in hours]', pg.evaluate("[document.querySelectorAll('.lc122-step').length, document.querySelector('.lc122-step [name=timer]').value]"))
    pg.evaluate("document.querySelector('[data-lc122-steps]').requestSubmit()"); pg.wait_for_timeout(700)
    ss = [x[1] for x in CALLS if x[0] == 'smm_stages_save'][-1]
    out('save steps [six, minutes]', [len(ss.get('p_stages') or []), ss['p_stages'][0].get('timer_minutes')])
    tab(pg, 'ab')
    out('A/B [two versions side by side, sample counter, leader]', pg.evaluate("[document.querySelectorAll('.lc122-abv').length, /more before the numbers say anything/.test(document.querySelector('.lc122-body').innerText), /A leads so far/.test(document.querySelector('.lc122-body').innerText)]"))
    pg.evaluate("document.querySelector('[data-lc122-win=\"t1|A\"]').click()"); pg.wait_for_timeout(800)
    out('declare winner', [x[1].get('p_winner') for x in CALLS if x[0] == 'smm_abtest_winner'])
    tab(pg, 'analysis')
    out('analysis [funnel rows, worst step marked, objections, hours bars, by source]', pg.evaluate("[document.querySelectorAll('.lc122-body .lc122-tbl')[0].querySelectorAll('tr').length, (document.querySelector('tr.is-worst') || {}).innerText.indexOf('2.') === 0, /price/.test(document.querySelector('.lc122-body').innerText), document.querySelectorAll('.lc122-hours i').length, /Inbound DM/.test(document.querySelector('.lc122-body').innerText)]"))
    pg.evaluate("document.querySelector('[data-lc122-aiana]').click()"); pg.wait_for_timeout(1200)
    out('AI suggestions [server call, text shown]', [any(x[0] == 'fn:/ai' and x[1].get('action') == 'analyze' for x in CALLS), pg.evaluate("/comment keywords reply 68%/.test((document.querySelector('.lc122-ai') || {}).innerText || '')")])
    tab(pg, 'accounts')
    out('accounts [instagram connected, DM permission missing warned, manual platforms, key field is a password, only a hint shown, capture key]', pg.evaluate("""[(document.querySelector('.lc122-ok') || {}).textContent, /without DM permission/.test(document.querySelector('.lc122-body').innerText), document.querySelectorAll('[data-lc122-manual]').length,
      document.querySelector('[data-lc122-ai] [name=key]').type, /••••6789/.test(document.querySelector('.lc122-body').innerText), document.querySelector('[data-lc122-ai] [name=key]').value === '' && !!document.querySelector('.lc122-code')]"""))
    pg.evaluate("const f = document.querySelector('[data-lc122-ai]'); f.elements.key.value = 'sk-ant-new-key-0123456789'; f.requestSubmit()"); pg.wait_for_timeout(1200)
    ai = [x[1] for x in CALLS if x[0] == 'smm_ai_save'][-1]
    out('save key [to the RPC, field emptied, then tested on the server]', [ai.get('p_provider'), ai.get('p_key'), pg.evaluate("(document.querySelector('[data-lc122-ai] [name=key]') || {value: ''}).value"), any(x[0] == 'fn:/ai' and x[1].get('action') == 'test' for x in CALLS)])
    out('the key is never stored in the page', pg.evaluate("JSON.stringify(localStorage).indexOf('sk-ant-new') < 0"))
    tab(pg, 'import')
    pg.evaluate("const f = document.querySelector('[data-lc122-import]'); f.elements.rows.value = 'anna.chess, like, Vienna\\nhttps://www.instagram.com/bob_1200/\\n'; f.requestSubmit()"); pg.wait_for_timeout(1200)
    im = [x[1] for x in CALLS if x[0] == 'smm_import'][-1]
    out('import [rows, events, message]', [[r['handle'] for r in im['p_rows']], [r['event'] for r in im['p_rows']], pg.evaluate("/2 added/.test(document.querySelector('[data-lc122-impmsg]').innerText)")])
    tab(pg, 'log')
    out('activity [digest chips, error row]', pg.evaluate("[document.querySelectorAll('.lc122-chip').length, document.querySelectorAll('.lc122-log.k-error').length]"))
    out('no sideways scroll', pg.evaluate(OVER))
    out('data briefing [no Paying share card, DM Sales card filled]', pg.evaluate("""(async () => { const d = document.createElement('div'); d.innerHTML = LC36.brief.adminHTML({kpi: {paying_pct: 2, total_members: 100}, members: {}, intake: {}}); document.getElementById('view').appendChild(d);
      await new Promise(r => setTimeout(r, 1500)); return [d.innerText.indexOf('Paying share') < 0, /DM Sales, last 30 days/.test(d.innerText), /First-reply rate/.test(d.innerText)]; })()"""))
    out('embedded [lc122 equals its file, init + afterRender wired, build]', pg.evaluate("""(async () => { const f = await (await fetch('/lc122.js')).text(); const h = await (await fetch('/app.html')).text();
      const a = h.indexOf('/*@@module lc122*/'), b = h.indexOf('/*@@end lc122*/'); return [h.slice(a, b + 15) === f.trim(), h.indexOf('LC122.init()') > 0, h.indexOf('LC122.afterRender(route)') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
