# r9101 (9.101.0): real Chromium, Supabase stubbed.
# LC137, the Growth dashboard: #growth (KPI cards: reels with the streak and "Log a reel", outreach today vs the goal and the queue,
#        leads, Pro this week / month with pacing, books; the funnel with the biggest drop marked and the general link; A/B per variant
#        with the minimum-sample verdict; where they come from; the Import & Sync log with stopped / failed runs and how each step was
#        measured; goals saved; the period); empty and broken answers (0 leads, no SQL) never crash; the SMM Overview carries it (and
#        the old 16-Pro model, the 9-card KPI row and the goals table are gone); the Data Briefing shows the compact version; the lead
#        card's funnel (measured steps locked, a hand mark, a variant set by hand); Update & Sync All Channels and the queue import
#        write the log; the general link's A/B variant (?v=b) reaches lc137_variant; the admin menu; phone width.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
CALLS = []
WS = '11111111-1111-1111-1111-111111111111'
NOW = '2026-12-10T11:00:00Z'
GROWTH = {'ok': True, 'owner': True, 'days': 30, 'records': 170, 'refreshed_at': NOW,
  'goals': {'reels_day': 1, 'pro_week': 4, 'pro_month': 16, 'outreach_day': 40, 'ab_min_n': 30},
  'rhythm': {'today': 0, 'week': 3, 'week_days': 4, 'streak': 2, 'days': []},
  'outreach': {'today': 12, 'week': 60, 'period': 150, 'leads_period': 160, 'queue_open': 45, 'queue_today': 9},
  'funnel': {'n': 160, 'outreach': 150, 'replied': 48, 'clicked': 11, 'linked': 7, 'tour': 4, 'pro': 1, 'book': 2, 'paid': 3,
    'steps': [{'from': 'Outreach', 'to': 'Replies', 'prev': 150, 'next': 48, 'rate': 32, 'lost': 102, 'few': False}, {'from': 'Replies', 'to': 'Link clicks', 'prev': 48, 'next': 11, 'rate': 22.9, 'lost': 37, 'few': False},
              {'from': 'Link clicks', 'to': 'Account linked', 'prev': 11, 'next': 7, 'rate': 63.6, 'lost': 4, 'few': False}, {'from': 'Account linked', 'to': 'Tour done', 'prev': 7, 'next': 4, 'rate': 57.1, 'lost': 3, 'few': True},
              {'from': 'Tour done', 'to': 'Pro / Book', 'prev': 4, 'next': 3, 'rate': 75, 'lost': 1, 'few': True}],
    'worst': {'from': 'Replies', 'to': 'Link clicks', 'prev': 48, 'next': 11, 'rate': 22.9, 'lost': 37, 'few': False}},
  'general': {'clicked': 14, 'linked': 6, 'tour': 3, 'pro': 1, 'book': 0},
  'by_source': [{'source': 'instagram', 'interaction_type': 'follow', 'n': 90, 'outreach': 90, 'replied': 30, 'clicked': 7, 'linked': 4, 'tour': 2, 'pro': 1, 'book': 1},
                {'source': 'tiktok', 'interaction_type': 'app_link', 'n': 14, 'outreach': 0, 'replied': 0, 'clicked': 14, 'linked': 6, 'tour': 3, 'pro': 1, 'book': 0}],
  'via': {'outreach_sent': {'app': 20, 'api': 40, 'import': 5, 'manual': 85, 'stripe': 0}, 'dm_replied': {'api': 40, 'import': 8}, 'link_clicked': {'app': 11}, 'converted_pro': {'stripe': 1}},
  'sales': {'pro_week': 1, 'pro_month': 3, 'book_week': 1, 'book_month': 2, 'pro_cents_month': 59850, 'book_cents_month': 1998, 'pro_month_funnel': 1, 'book_month_funnel': 2,
            'pace_week': 2.0, 'pace_month': 4.9, 'need_per_day_month': 0.6, 'source': 'stripe'},
  'ab': [{'test': 'Opener: Follow opener', 'need': 30, 'enough': False, 'smallest': 14, 'total': 30, 'z': 2.2, 'metric': 'reply_rate',
          'variants': [{'variant': 'A', 'n': 16, 'outreach': 16, 'replied': 3, 'clicked': 1, 'linked': 0, 'tour': 0, 'pro': 0, 'book': 0, 'reply_rate': 18.8}, {'variant': 'B', 'n': 14, 'outreach': 14, 'replied': 8, 'clicked': 2, 'linked': 1, 'tour': 0, 'pro': 0, 'book': 0, 'reply_rate': 57.1}]},
         {'test': 'Link: tiktok', 'need': 30, 'enough': True, 'smallest': 40, 'total': 81, 'z': 2.5, 'metric': 'click_rate',
          'variants': [{'variant': 'A', 'n': 40, 'clicked': 10, 'click_rate': 25}, {'variant': 'B', 'n': 41, 'clicked': 20, 'click_rate': 48.8, 'manual': True}]}],
  'imports': {'period': {'runs': 5, 'rows': 1240, 'duplicates': 300, 'private': 40, 'unreachable': 12, 'new_leads': 160, 'updated': 4, 'errors': 2, 'last_sync_all': NOW, 'last_import': NOW},
    'runs': [{'id': 'r1', 'source': 'sync_all', 'platform': 'all', 'kind': 'api', 'label': 'Update & Sync All Channels', 'status': 'error', 'rows': 41, 'new_leads': 3, 'duplicates': 300, 'error': 'TikTok: not connected', 'started_at': NOW, 'detail': []},
             {'id': 'r2', 'source': 'queue_import', 'platform': 'instagram', 'kind': 'import', 'label': 'followers_1.json', 'status': 'done', 'rows': 900, 'new_leads': 150, 'duplicates': 0, 'private': 40, 'unreachable': 2, 'started_at': NOW},
             {'id': 'r3', 'source': 'sync_dms', 'platform': 'instagram', 'kind': 'api', 'label': 'DM sync', 'status': 'stopped', 'rows': 30, 'messages': 400, 'started_at': NOW}]}}
FUNNEL = {'ok': True, 'funnel': {'key': 'lead:L-ig', 'source': 'instagram', 'interaction_type': 'follow', 'outreach_sent_at': '2026-12-07T10:00:00Z', 'outreach_sent_via': 'manual',
  'dm_replied_at': '2026-12-08T10:00:00Z', 'dm_replied_via': 'api', 'link_clicked_at': '2026-12-09T10:00:00Z', 'link_clicked_via': 'app', 'ab_test': 'Opener: Follow opener', 'ab_variant': 'B', 'ab_manual': False, 'pro_cents': 0, 'book_cents': 0}}
STAGES = [{'n': i, 'name': n, 'timer_minutes': 1440, 'script': 's', 'followup': 'f', 'goal': 'g'} for i, n in enumerate(['Opener sent', 'Elo asked', 'Goal', 'Roadmap', 'Offer', 'Won'], 1)]
LEADS = [{'id': 'L-ig', 'handle': 'anna_ig', 'display_name': 'Anna', 'platform': 'instagram', 'stage': 2, 'source': 'manual', 'tags': [], 'last_text': 'hi', 'last_at': NOW, 'updated_at': NOW}]
SMM = {'smm_bootstrap': {'ok': True, 'admin': True, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]},
  'smm_state': {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': [{'platform': 'instagram', 'status': 'connected', 'has_token': True, 'stats': {}}], 'ai': {'has_key': False}, 'automations': {}, 'stages': STAGES, 'abtests': []},
  'smm_inbox': {'ok': True, 'app': True, 'counts': {}, 'leads': LEADS, 'members': []}, 'smm_lead_list': {'ok': True, 'leads': LEADS},
  'smm_lead_get': {'ok': True, 'lead': dict(LEADS[0], created_at=NOW, notes='', intents=[], followups=0), 'messages': [{'dir': 'in', 'body': 'hi', 'at': NOW}], 'drafts': []},
  'smm_kpis': {'ok': True, 'kpi': {'followups_pending': 3, 'followups_sent': 9, 'pinned': 2, 'response_minutes': 42, 'velocity_days': 6, 'stalled': 5, 'active_by_stage': {'1': 4, '2': 2}}},
  'smm_log_list': {'ok': True, 'digest': {'sent': 3}, 'log': []}, 'smm_analysis': {'ok': True, 'funnel': []}, 'smm_abtests_report': {'ok': True, 'tests': []}, 'smm_openers_list': {'ok': True, 'openers': []},
  'smm_onboard_stats': {'ok': True, 'general': [], 'personal': {}}, 'smm_queue': {'ok': True, 'items': [], 'counts': {}, 'totals': {'open': 0}, 'today': 0, 'limit': 40}, 'smm_funnel_get': FUNNEL}
MODE = {'growth': GROWTH}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'smm_growth': return J(r, MODE['growth'])
        if fn == 'smm_funnel_mark': return J(r, {'ok': True, 'via': 'manual', 'at': NOW})
        if fn == 'smm_growth_goals_save': return J(r, {'ok': True, 'goals': GROWTH['goals']})
        if fn == 'smm_rhythm_set': return J(r, {'ok': True, 'reels': args.get('p_reels')})
        if fn == 'smm_queue_import': return J(r, {'ok': True, 'added': len(args.get('p_rows') or []), 'duplicates': 0, 'unreachable': 1, 'in_dm': 0, 'invalid': 0, 'new_leads': 2, 'private': 1})
        if fn in SMM: return J(r, SMM[fn])
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn == 'lc36_data_briefing': return J(r, {'ok': True, 'kpi': {'total_members': 100, 'paying_members': 2, 'paying_pct': 2}, 'members': {}, 'intake': {}})
        if fn == 'lc136_session': return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': True, 'source': args.get('p_source'), 'platform': 'tiktok', 'username': '', 'site': '', 'lead': False, 'claimed': False})
        if fn == 'lc137_variant': return J(r, {'ok': True, 'set': True})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': False, 'name': '', 'claimed': False, 'messages': []})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/' in u:
        path = u.split('/functions/v1/social/smm')[1].split('?')[0]; CALLS.append(['fn:' + path, args])
        if path == '/sync': return J(r, {'ok': True})
        if path == '/sync_comments': return J(r, {'ok': True, 'added': 4})
        if path == '/sync_dms': return J(r, {'ok': True, 'done': True, 'job': {'id': 'j1', 'threads': 41, 'added': 7, 'duplicates': 300, 'new_leads': 3}})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900, wait=2600):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9101-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
def tab(pg, name, ms=1500):
    pg.evaluate("(() => { const t = document.querySelector('[data-lc122-tab=%s]'); if (t) t.click(); })()" % name); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; })()" % _json.dumps(sel)
CARDS = "Array.from(document.querySelectorAll('[data-lc137] .lc137-kc')).map(k => k.innerText.replace(/\\s+/g, ' ').trim())"
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- #growth ----------
    c, pg = fresh(br, 'page', APP + '#growth', OWNER)
    pg.evaluate(CLOSE); pg.wait_for_timeout(600)
    out('G1 the page [title, asked for the owner workspace, 30 days]', [pg.evaluate(TXT('.lc137-top h1')), (last('smm_growth') or {}).get('p_ws') == WS, (last('smm_growth') or {}).get('p_days')])
    out('G2 the KPI cards', pg.evaluate(CARDS))
    out('G3 the funnel [six steps, the worst marked once, its sentence]', [pg.evaluate("document.querySelectorAll('.lc137-fs').length"), pg.evaluate("document.querySelectorAll('.lc137-fs.is-worst').length"),
        pg.evaluate(TXT('.lc137-fs.is-worst .lc137-fn')), pg.evaluate(TXT('.lc137-drop'))])
    out('G4 few people at a step are flagged, the general link line', [pg.evaluate("document.querySelectorAll('.lc137-fs em small').length"), pg.evaluate(TXT('.lc137-gen'))])
    out('G5 A/B [two tests, verdicts]', pg.evaluate("Array.from(document.querySelectorAll('.lc137-ab')).map(a => [a.querySelector('b').innerText, a.querySelector('.lc137-chip').innerText, a.querySelectorAll('tr').length - 1])"))
    out('G6 where they come from [rows]', pg.evaluate("Array.from(document.querySelectorAll('.lc137-card')).filter(c => /Where they come from/.test(c.innerText)).map(c => c.querySelectorAll('tr').length - 1)"))
    out('G7 import log [chips, runs, a failed and a stopped run]', [pg.evaluate("Array.from(document.querySelectorAll('.lc137-chips span')).map(s => s.innerText)"), pg.evaluate("document.querySelectorAll('.lc137-card:last-child .lc137-tbl tr').length - 1"),
        pg.evaluate("Array.from(document.querySelectorAll('.lc137-card:last-child .lc137-chip')).map(s => s.innerText)")])
    out('G8 how each step was measured [rows, the note names the leaning steps]', [pg.evaluate("document.querySelectorAll('.lc137-relr').length"), pg.evaluate(TXT('.lc137-note'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc137-goals]'); f.elements.pro_week.value = 5; f.requestSubmit(); })()"); pg.wait_for_timeout(1200)
    out('G9 goals saved [the call]', [(last('smm_growth_goals_save') or {}).get('p_ws') == WS, (last('smm_growth_goals_save') or {}).get('p')])
    click(pg, '[data-lc137-reel]', 1200)
    out('G10 Log a reel [today + 1]', [(last('smm_rhythm_set') or {}).get('p_reels'), (last('smm_rhythm_set') or {}).get('p_day')])
    pg.evaluate("(() => { const s = document.querySelector('[data-lc137-days]'); s.value = '7'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1200)
    out('G11 the period [7 days asked]', (last('smm_growth') or {}).get('p_days'))
    # empty and broken answers
    MODE['growth'] = {'ok': True}
    click(pg, '[data-lc137-refresh]', 1500)
    out('Z1 an empty answer [no crash, empty states, 0 / goal]', [pg.evaluate("!!document.querySelector('.lc137-kpis')"), pg.evaluate("document.querySelectorAll('.lc137-empty').length"), pg.evaluate("/NaN|undefined/.test(document.querySelector('[data-lc137]').innerText)")])
    MODE['growth'] = {'ok': False, 'error': 'sql'}
    click(pg, '[data-lc137-refresh]', 1500)
    out('Z2 no SQL yet [one plain line]', pg.evaluate(TXT('[data-lc137] .lc137-err')))
    MODE['growth'] = GROWTH
    c.close()
    # ---------- the SMM overview, the lead card, sync-all, the queue import, the onboarding variant ----------
    CALLS.clear()
    c, pg = fresh(br, 'smm', APP + '#smm', OWNER)
    pg.evaluate(CLOSE); tab(pg, 'overview', 2200)
    out('S1 the overview carries the Growth dashboard [slot, no second header, cards]', [pg.evaluate("!!document.querySelector('[data-lc122-page] [data-lc137=\"full\"]')"), pg.evaluate("!document.querySelector('[data-lc122-page] .lc137-top')"), len(pg.evaluate(CARDS))])
    out('S2 leaner [no 16-Pro model, no goals table, no champion panel, 4 DM-operation cards]', [pg.evaluate("!document.querySelector('[data-lc122-km]')"), pg.evaluate("!document.querySelector('[data-lc122-goals]')"), pg.evaluate("!document.querySelector('.lc122-ov-cc')"),
        pg.evaluate("Array.from(document.querySelectorAll('.lc122-kpis .lc122-kc')).map(k => k.querySelector('small, h3, b').innerText)")])
    out('S3 one smm_kpis call (not three), the overview\'s time frame', [len(calls('smm_kpis')), (last('smm_growth') or {}).get('p_days')])
    pg.evaluate("(() => { const s = document.querySelector('[data-lc122-tf]'); s.value = '90'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1800)
    out('S4 the time frame follows [90 days asked]', (last('smm_growth') or {}).get('p_days'))
    tab(pg, 'inbox', 1500)
    click(pg, '[data-lc122-ibopen="L-ig"]', 1200)
    click(pg, '[data-lc122-details]', 1800)
    out('L1 the lead card funnel [7 steps, measured ones locked, how measured, the variant]', [pg.evaluate("document.querySelectorAll('[data-lc137-leadhost] [data-lc137-mark]').length"),
        pg.evaluate("Array.from(document.querySelectorAll('[data-lc137-leadhost] [data-lc137-mark]')).filter(x => x.disabled).map(x => x.getAttribute('data-lc137-mark'))"),
        pg.evaluate("Array.from(document.querySelectorAll('[data-lc137-leadhost] .lc137-via')).map(x => x.innerText)"), pg.evaluate("/variant B/.test(document.querySelector('[data-lc137-leadhost]').innerText)")])
    pg.evaluate("(() => { const x = document.querySelector('[data-lc137-mark=\"account_linked\"]'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(1200)
    out('L2 a hand mark [the call]', [(last('smm_funnel_mark') or {}).get('p_step'), (last('smm_funnel_mark') or {}).get('p_on'), (last('smm_funnel_mark') or {}).get('p_lead')])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc137-var]'); f.elements.test.value = 'Offer message'; f.elements.variant.value = 'A'; f.requestSubmit(); })()"); pg.wait_for_timeout(1200)
    out('L3 a variant set by hand [the call]', [(last('smm_funnel_variant') or {}).get('p_leads'), (last('smm_funnel_variant') or {}).get('p_test'), (last('smm_funnel_variant') or {}).get('p_variant')])
    pg.evaluate(CLOSE); pg.wait_for_timeout(500)
    tab(pg, 'queue', 1500)
    click(pg, '[data-lc122-syncall]', 3500)
    lg = last('smm_import_log_add') or {}
    out('I1 Update & Sync All Channels writes the log [label, rows, new leads, duplicates, failed, steps]', [(lg.get('p') or {}).get('label'), (lg.get('p') or {}).get('rows'), (lg.get('p') or {}).get('new_leads'), (lg.get('p') or {}).get('duplicates'), (lg.get('p') or {}).get('failed'),
        [x.get('name') for x in (lg.get('p') or {}).get('steps', [])]])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc122-qimp]'); if (!f) return; f.elements.paste.value = '@anna_b\\n@bob_c'; f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); })()"); pg.wait_for_timeout(1500)
    qi = last('smm_queue_import') or {}
    out('I2 the queue import sends its label and shows new leads', [(qi.get('p_meta') or {}).get('label'), len(qi.get('p_rows') or []), pg.evaluate("(document.querySelector('[data-lc122-qimpmsg]') || {}).innerText || ''")])
    tab(pg, 'automations', 1800)
    pg.evaluate("(() => { const s = document.querySelector('[data-lc122-onbv]'); s.value = 'b'; s.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(600)
    out('V1 the general link with a variant', pg.evaluate("document.querySelector('[data-lc122-onburl]').value"))
    pg.evaluate("try { LC30 && LC30.top && LC30.top.paint && LC30.top.paint() } catch (e) {}"); pg.wait_for_timeout(300); click(pg, '.lc30-admin-pill', 400)
    out('M1 the admin menu [Overview first, no old KPI-model row]', pg.evaluate("(() => { const l = document.querySelector('#lc123-menu'); if (!l) return ['no menu']; const g = [...l.querySelectorAll('.lc123-list [data-lc123-go]')].map(b => b.getAttribute('data-lc123-go')); return [g[0], /Monthly KPI model/.test(l.innerText), g.indexOf('fn:kpi')]; })()"))
    c.close()
    # ---------- the Data Briefing ----------
    CALLS.clear()
    c, pg = fresh(br, 'brief', APP + '#smm', OWNER)
    pg.evaluate(CLOSE)
    out('B1 data briefing [compact growth: cards, funnel, link; no old DM Sales card]', pg.evaluate("""(async () => { const d = document.createElement('div'); d.innerHTML = LC36.brief.adminHTML({kpi: {paying_pct: 2, total_members: 100}, members: {}, intake: {}}); document.getElementById('view').appendChild(d);
      await new Promise(r => setTimeout(r, 2000)); const t = d.innerText; return [!!d.querySelector('[data-lc137="compact"]'), d.querySelectorAll('.lc137-kc').length, d.querySelectorAll('.lc137-fs').length, /Open the Growth dashboard/.test(t), /DM Sales, last 30 days/.test(t), /Paying share/.test(t), !d.querySelector('.lc137-ab')]; })()"""))
    c.close()
    # ---------- the general link with ?v=b ----------
    CALLS.clear()
    c, pg = fresh(br, 'variant', BASE + '/?start=dm-onboarding&source=tiktok&v=b', '', 1280, 900, 5000)
    out('V2 the link\'s variant reaches the session [lc137_variant, B, address bar clean]', [(last('lc137_variant') or {}).get('p_token'), (last('lc137_variant') or {}).get('p_variant'), pg.evaluate("location.search.indexOf('v=') < 0")])
    c.close()
    # ---------- phone ----------
    c, pg = fresh(br, 'phone', APP + '#growth', OWNER, 390, 844)
    pg.evaluate(CLOSE); pg.wait_for_timeout(800)
    out('P1 phone [cards, funnel, no sideways scroll]', [len(pg.evaluate(CARDS)), pg.evaluate("document.querySelectorAll('.lc137-fs').length"), pg.evaluate(OVER)])
    out('E1 embedded copies [lc137, lc122, lc123, lc136] + init + build', pg.evaluate("""(async () => { const html = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text(); const one = async n => { const f = (await (await fetch('/' + n + '.js')).text()).trimEnd();
      return html.indexOf(f) >= 0; }; return [await one('lc137'), await one('lc122'), await one('lc123'), await one('lc136'), html.indexOf('LC137.init()') > 0, html.indexOf('LC137.afterRender(route)') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
errs = [e for e in errs if 'navigator.vibrate' not in e]   # a toast vibrates before the first tap
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
