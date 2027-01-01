# smm988 (9.88.0): the Social Media Manager (LC122, #smm), real Chromium at 390x844, Supabase and the social function stubbed.
# The Business menu has the row; the owner sees the Overview's DM Sales KPIs (leads by source, reply rate, steps, goals, drop-off step,
# 24 h digest), the Test-mode banner; Leads (pinned first, filter -> smm_lead_list with the filter, the lead card with the thread and a
# draft); a draft's Send that Instagram refuses falls back to Copy & open; "I sent it" -> smm_draft_update sent; Automations save with
# Live asked first; Scripts & A/B (side by side, sample counter, declare a winner); Analysis (the drop-off step marked); Accounts & AI
# (the key field is a password field, the saved key is only a hint, the key goes to smm_ai_save and then Test); Import parses usernames
# and profile links; the Data Briefing's "Paying share" card is gone and the DM Sales card fills in; a member without business access
# gets no menu row; pure helpers (A/B verdict, ranges, import parsing); no sideways scroll.
# 9.91.0 (LC122d): the Inbox opens first (people newest first with unread / needs a reply / drafts counts, the chat with who sent
# each message, the reply window, the composer with the pending draft -> /send; a TikTok chat goes through a new reply draft +
# Copy & open; on a phone the list hides while a chat is open and Back returns), a lead row opens its chat (Details = the card),
# the Playbook (own steps; per step champion + challenger, editable; add / remove a step), the TikTok card, the Human Agent switch.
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
HYP = {'bottleneck': 'Only 25% of 12 openers get a reply.', 'why': 'Short openers with one question get 80% in your DMs', 'principle': 'one clear question; say their name', 'expected': 'Reply rate from 25% toward 70%.', 'metric': 'reply', 'evidence': [{'text': 'Hey {first_name}, what is your rating?', 'reply': 80, 'n': 5}]}
AB = {'ok': True, 'settings': {'ab_min_n': 30, 'ab_min_lift': 5, 'ab_loop': True}, 'tests': [
  {'id': 't1', 'name': 'Opener: question vs offer', 'kind': 'manual', 'target': 'opener', 'stage': None, 'a_text': 'What is your rating?', 'b_text': 'Want my free roadmap?', 'split': 0.5, 'status': 'running', 'winner': None, 'min_n_eff': 30, 'hypothesis': {},
   'numbers': {'A': {'sent': 12, 'replied': 6, 'progressed': 3, 'stalled': 1, 'won': 0}, 'B': {'sent': 10, 'replied': 2, 'progressed': 1, 'stalled': 2, 'won': 0}}},
  {'id': 't2', 'name': 'Challenger: Opener', 'kind': 'challenger', 'target': 'opener', 'stage': None, 'a_text': 'Hey {first_name}, thanks for reaching out! What is your rating right now?', 'b_text': 'Hey {first_name}! Quick one: what is your rating?', 'split': 0.5, 'status': 'running', 'winner': None, 'min_n_eff': 10,
   'hypothesis': HYP, 'proposed_by': 'ai', 'numbers': {'A': {'sent': 12, 'replied': 3, 'progressed': 1, 'stalled': 4, 'won': 0}, 'B': {'sent': 11, 'replied': 9, 'progressed': 5, 'stalled': 1, 'won': 1}}},
  {'id': 't3', 'name': 'Challenger: Step 2', 'kind': 'challenger', 'target': 'stage', 'stage': 2, 'a_text': 's2', 'b_text': 'Hey {first_name}! Where do you want to be in 3 months?', 'split': 0.5, 'status': 'proposed', 'winner': None, 'min_n_eff': 30, 'min_n': None,
   'champion_now': 'Nice. And where do you want to be in 3 months? What is holding you back?', 'hypothesis': {'bottleneck': 'Step 2 loses 75% of 16 leads.', 'why': 'one question instead of 2', 'principle': 'one clear question', 'metric': 'progress'}, 'proposed_by': 'rules', 'numbers': {'A': {'sent': 0}, 'B': {'sent': 0}}},
  {'id': 't4', 'name': 'Challenger: Opener', 'kind': 'challenger', 'target': 'opener', 'stage': None, 'a_text': 'old', 'b_text': 'older', 'status': 'done', 'winner': 'A', 'ended_at': '2026-11-20T10:00:00Z', 'min_n_eff': 30, 'hypothesis': {'metric': 'reply'},
   'numbers': {'A': {'sent': 30, 'replied': 12}, 'B': {'sent': 31, 'replied': 9}}}]}
SNAPM = {'totals': {'threads': 120, 'messages': 980, 'in': 500, 'out': 480, 'leads': 120, 'openers': 110, 'reply_rate': 41.8, 'won': 9, 'inbound_first': 70, 'median_first_reply_hours': 2.5},
  'openers': [{'text': 'Hey {first_name}, what is your rating?', 'n': 40, 'reply': 62.5, 'progress': 30, 'won': 5, 'score': 50}, {'text': 'Hello! I am a coach with a program...', 'n': 30, 'reply': 20, 'progress': 5, 'won': 0, 'score': 10}],
  'questions': [{'text': 'What is your rating right now?', 'n': 50, 'reply': 60, 'progress': 30, 'won': 4}], 'ctas': [], 'transitions': [{'stage': 2, 'text': 'Where do you want to be in 3 months?', 'n': 20, 'reply': 50, 'progress': 40, 'won': 2}],
  'dead_ends': [], 'stall_phrases': [{'phrase': 'let me know', 'in_these': 12, 'in_others': 2, 'lift': 3.4}], 'reply_phrases': [{'phrase': 'your rating', 'in_these': 30, 'in_others': 5, 'lift': 2.1}],
  'funnel': [{'stage': n, 'name': 'Step %d' % n, 'reached': 100 - 20 * n, 'advanced': 80 - 20 * n if n < 5 else 2, 'cold': 10, 'drop': [27.3, 50.0, 33.3, 50.0, 90.0][n - 1], 'reply': 40, 'median_hours': 5, 'dead_ends': [{'text': 'Let me know what you think', 'n': 6}] if n == 2 else [], 'objections': [{'objection': 'price', 'n': 4}] if n == 3 else []} for n in range(1, 6)],
  'objections': [{'objection': 'price', 'leads': 9, 'stage': 3, 'recovered': 33.3}], 'response_time': [{'label': 'under 15 min', 'n': 40, 'answered': 70, 'progressed': 40}, {'label': 'over 24 h', 'n': 20, 'answered': 20, 'progressed': 5}],
  'length': [{'label': 'up to 60 characters', 'n': 60, 'reply': 55}], 'question': {'with_question': {'n': 300, 'reply': 50}, 'without': {'n': 180, 'reply': 20}}, 'personal': {'with_name': {'n': 200, 'reply': 52}, 'without': {'n': 280, 'reply': 30}}}
SNAPS = {'ok': True, 'snapshots': [{'id': 's2', 'created_at': '2026-12-04T15:00:00Z', 'days': 365, 'totals': SNAPM['totals'], 'insights': 3, 'ai': True}, {'id': 's1', 'created_at': '2026-11-20T15:00:00Z', 'days': 365, 'totals': dict(SNAPM['totals'], reply_rate=30.0, won=4), 'insights': 2, 'ai': False}]}
SNAP2 = {'ok': True, 'snapshot': {'id': 's2', 'created_at': '2026-12-04T15:00:00Z', 'days': 365, 'metrics': SNAPM, 'insights': [{'kind': 'drop', 'severity': 3, 'stage': 2, 'text': 'Step 2 loses 50% of the 60 leads that reach it.'}, {'kind': 'speed', 'severity': 2, 'stage': None, 'text': 'When you answer under 15 min they write back 70% of the time.'}], 'ai_text': 'Shorter openers win.', 'ai_model': 'claude-sonnet-4-5'}}
SNAP1 = {'ok': True, 'snapshot': {'id': 's1', 'created_at': '2026-11-20T15:00:00Z', 'days': 365, 'metrics': dict(SNAPM, totals=dict(SNAPM['totals'], reply_rate=30.0, won=4), funnel=[dict(f, drop=f['drop'] + 10) for f in SNAPM['funnel']]), 'insights': [], 'ai_text': None}}
SYNC = {'ok': True, 'jobs': [{'id': 'j1', 'kind': 'api', 'status': 'done', 'threads': 40, 'added': 300, 'duplicates': 12, 'started_at': '2026-12-04T10:00:00Z', 'finished_at': '2026-12-04T10:01:00Z'}], 'stored': {'threads': 120, 'messages': 980, 'first': '2026-01-03T10:00:00Z', 'last': '2026-12-04T09:00:00Z'}}
IGJSON = _json.dumps({'participants': [{'name': 'Anna Bell'}, {'name': 'Kyenzo Lanckriet'}], 'title': 'Anna Bell', 'thread_path': 'inbox/annabell_1234567', 'messages': [
  {'sender_name': 'Kyenzo Lanckriet', 'timestamp_ms': 1730541900000, 'content': 'Hey Anna! What is your rating?'}, {'sender_name': 'Anna Bell', 'timestamp_ms': 1730541600000, 'content': 'Merci coach \u00c3\u00a9chec'}, {'sender_name': 'Anna Bell', 'timestamp_ms': 1730541650000, 'photos': [{'uri': 'x'}]}]})
IGJSON2 = _json.dumps({'participants': [{'name': 'Bob'}, {'name': 'Kyenzo Lanckriet'}], 'title': 'Bob', 'thread_path': 'inbox/bob_99', 'messages': [{'sender_name': 'Bob', 'timestamp_ms': 1730600000000, 'content': 'hi'}]})
IGGROUP = _json.dumps({'participants': [{'name': 'A'}, {'name': 'B'}, {'name': 'Kyenzo Lanckriet'}], 'title': 'Club', 'thread_path': 'inbox/club_1', 'messages': [{'sender_name': 'A', 'timestamp_ms': 1730600000000, 'content': 'yo'}]})
TTJSON = _json.dumps({'Direct Messages': {'Chat History': {'ChatHistory': {'Chat History with carl.chess:': [{'Date': '2026-10-01 10:00:00', 'From': 'carl.chess', 'Content': 'hey'}, {'Date': '2026-10-01 10:05:00', 'From': 'lanckriet', 'Content': 'Hey Carl! Rating?'}]}}}})
LEADS = {'ok': True, 'leads': [{'id': 'l1', 'platform': 'instagram', 'handle': 'anna', 'display_name': 'Anna', 'source': 'comment_keyword', 'source_ref': 'roadmap', 'source_topic': 'The Vienna trap', 'intents': ['roadmap'], 'tags': ['no_reply'], 'stage': 2, 'outcome': None, 'pinned': True, 'pinned_reason': 'No reply after step 2', 'followups': 1, 'last_text': 'I am 1200', 'last_dir': 'in', 'drafts': 1, 'updated_at': '2026-12-04T08:00:00Z'},
  {'id': 'l2', 'platform': 'instagram', 'handle': 'bob', 'display_name': '', 'source': 'inbound_dm', 'source_topic': '', 'intents': [], 'tags': [], 'stage': 1, 'outcome': None, 'pinned': False, 'pinned_reason': '', 'followups': 0, 'last_text': 'hi', 'last_dir': 'in', 'drafts': 0, 'updated_at': '2026-12-04T07:00:00Z'}]}
import datetime as _dt
RECENT = (_dt.datetime.now(_dt.timezone.utc) - _dt.timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M:%SZ')
LEAD = {'ok': True, 'lead': dict(LEADS['leads'][0], created_at='2026-12-01T08:00:00Z', notes='', ext_user_id='u-anna', last_in_at=RECENT), 'messages': [{'dir': 'out', 'body': 'Hey Anna! Here is the roadmap', 'at': '2026-12-02T08:00:00Z', 'automated': True, 'stage': 1, 'variant': 'A'}, {'dir': 'in', 'body': 'I am 1200', 'at': '2026-12-02T09:00:00Z', 'automated': False, 'stage': 1, 'variant': None}],
  'drafts': [{'id': 'd1', 'kind': 'follow_up', 'body': 'Still keen to work out what is holding your rating back?', 'status': 'pending', 'reason': 'No reply after step 2', 'stage': 2, 'variant': None, 'created_at': '2026-12-04T08:00:00Z'}], 'history': []}
DRAFTS = {'ok': True, 'drafts': [{'id': 'd1', 'kind': 'follow_up', 'body': 'Still keen?', 'status': 'pending', 'reason': 'No reply', 'stage': 2, 'variant': None, 'created_at': '2026-12-04T08:00:00Z', 'lead': {'id': 'l1', 'handle': 'anna', 'platform': 'instagram', 'stage': 2}},
  {'id': 'd2', 'kind': 'opener', 'body': 'Thanks for the follow', 'status': 'pending', 'reason': 'New follow', 'stage': 0, 'variant': 'B', 'created_at': '2026-12-04T08:00:00Z', 'lead': {'id': 'l3', 'handle': 'eve.chess', 'platform': 'instagram', 'stage': 0}}]}
INBOX = {'ok': True, 'counts': {'all': 3, 'unread': 1, 'reply': 2, 'drafts': 1, 'pinned': 1}, 'leads': [
  {'id': 'l1', 'handle': 'anna', 'display_name': 'Anna', 'platform': 'instagram', 'stage': 2, 'outcome': None, 'pinned': True, 'last_at': RECENT, 'unread': True, 'needs_reply': True, 'last_text': 'How much is it?', 'last_dir': 'in', 'drafts': 1, 'draft_text': 'Still keen?', 'can_api': True, 'last_in_at': RECENT},
  {'id': 'l2', 'handle': 'bob', 'display_name': '', 'platform': 'instagram', 'stage': 1, 'outcome': None, 'pinned': False, 'last_at': '2026-12-05T08:00:00Z', 'unread': False, 'needs_reply': False, 'last_text': 'Hey! What is your rating?', 'last_dir': 'out', 'last_auto': True, 'drafts': 0},
  {'id': 'l5', 'handle': 'carl.chess', 'display_name': '', 'platform': 'tiktok', 'stage': 1, 'outcome': None, 'pinned': False, 'last_at': '2026-12-04T08:00:00Z', 'unread': False, 'needs_reply': True, 'last_text': 'hey', 'last_dir': 'in', 'drafts': 0}]}
TTLEAD = {'ok': True, 'lead': {'id': 'l5', 'handle': 'carl.chess', 'platform': 'tiktok', 'stage': 1, 'source': 'dm_import', 'created_at': '2026-10-01T10:00:00Z', 'notes': '', 'tags': [], 'intents': [], 'ext_user_id': ''},
  'messages': [{'id': 1, 'dir': 'in', 'body': 'hey', 'at': '2026-10-01T10:00:00Z', 'origin': 'import'}, {'id': 2, 'dir': 'out', 'body': 'Hey Carl! Rating?', 'at': '2026-10-01T10:05:00Z', 'origin': 'import', 'sent_by': None}], 'drafts': [], 'history': []}
CALLS = []
J = lambda r, o: r.fulfill(status=200, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        try: args = _json.loads(body or '{}')
        except Exception: args = {}
        CALLS.append([fn, args])
        m = {'smm_bootstrap': BOOT, 'smm_state': STATE, 'smm_kpis': KPI, 'smm_log_list': LOG, 'smm_abtests_report': AB, 'smm_analysis': AN, 'smm_lead_list': LEADS, 'smm_lead_get': LEAD, 'smm_draft_list': DRAFTS, 'smm_snapshot_list': SNAPS, 'smm_sync_list': SYNC}
        if fn == 'smm_inbox': return J(r, INBOX)
        if fn == 'smm_lead_get': return J(r, TTLEAD if args.get('p_lead') == 'l5' else LEAD)
        if fn in m: return J(r, m[fn])
        if fn == 'smm_reply_draft': return J(r, {'ok': True, 'draft': 'dnew'})
        if fn == 'smm_champion_save': return J(r, {'ok': False, 'error': 'test_running', 'test': 't2'} if args.get('p_target') == 'opener' and not args.get('p_restart') else {'ok': True, 'restarted': 't2b' if args.get('p_restart') else None})
        if fn == 'smm_challenger_new': return J(r, {'ok': True, 'test': 't7'})
        if fn == 'smm_stage_add': return J(r, {'ok': True, 'n': 3})
        if fn == 'smm_stage_remove': return J(r, {'ok': True, 'moved': 2})
        if fn == 'smm_snapshot_get': return J(r, SNAP1 if args.get('p_id') == 's1' else SNAP2)
        if fn == 'smm_import_dms': return J(r, {'ok': True, 'job': 'jj', 'threads': len(args.get('p_threads') or []), 'added': sum(len(t['messages']) for t in args.get('p_threads') or []), 'duplicates': 0, 'new_leads': len(args.get('p_threads') or [])})
        if fn == 'smm_import': return J(r, {'ok': True, 'added': len(args.get('p_rows') or []), 'skipped_duplicates': 0})
        if fn.startswith('smm_'): return J(r, {'ok': True})
        if fn == 'lc36_data_briefing': return J(r, {'ok': True, 'kpi': {'total_members': 100, 'paying_members': 2, 'paying_pct': 2}, 'members': {}, 'intake': {}})
    if '/functions/v1/social/smm/' in u:
        path = u.split('/functions/v1/social/smm')[1].split('?')[0]
        try: args = _json.loads(body or '{}')
        except Exception: args = {}
        CALLS.append(['fn:' + path, args])
        if path == '/send': return J(r, {'ok': False, 'manual': True, 'error': 'This person has not messaged you yet', 'open': 'https://ig.me/m/anna'})
        if path == '/corpus': return J(r, {'ok': True, 'snapshot': SNAP2['snapshot'], 'challenger': dict(AB['tests'][2], id='t9'), 'note': None})
        if path == '/sync_dms': return J(r, {'ok': True, 'done': True, 'job': {'id': 'j2', 'threads': 41, 'added': 7, 'duplicates': 300}})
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
    out('inbox opens first [tab, people, unread count on the tab, view chips with counts, previews say who wrote, TikTok marked]', pg.evaluate("""[document.querySelector('[data-lc122-tab=inbox]').getAttribute('aria-selected'), document.querySelectorAll('.lc122-ibrow').length, (document.querySelector('[data-lc122-tab=inbox] em') || {}).textContent,
      document.querySelectorAll('[data-lc122-ibview]').length, /Needs a reply 2/.test(document.querySelector('.lc122-ibviews').innerText), /Auto: Hey!/.test(document.querySelectorAll('.lc122-ibrow')[1].innerText), document.querySelectorAll('.lc122-ibrow')[0].classList.contains('is-unread'), /TikTok/.test(document.querySelectorAll('.lc122-ibrow')[2].innerText)]"""))
    out('inbox asked [workspace, view]', [x[1].get('p_filter', {}).get('view', 'all') for x in CALLS if x[0] == 'smm_inbox'][-1:])
    pg.evaluate("document.querySelector('[data-lc122-ibopen=l1]').click()"); pg.wait_for_timeout(1300)
    out('chat [read mark sent, who sent each message, reply window open, draft in the composer, list hidden on a phone]', pg.evaluate("""(() => { const ch = document.querySelector('[data-lc122-chat]'); return [!!ch && /@anna/.test(ch.querySelector('.lc122-chathead').innerText), [...ch.querySelectorAll('.lc122-by')].map(b => b.textContent.split(' · ')[0]).join('|'),
      /Reply window open/.test(ch.querySelector('.lc122-win').innerText), ch.querySelector('[data-lc122-compose] textarea').value, getComputedStyle(document.querySelector('.lc122-iblist')).display, document.querySelector('[data-lc122-compose]').getAttribute('data-lc122-draft')]; })()"""))
    out('chat opened marks it read', [x[1].get('p_lead') for x in CALLS if x[0] == 'smm_lead_seen'])
    pg.evaluate("const ta = document.querySelector('[data-lc122-compose] textarea'); ta.value = 'Still keen, Anna?'; document.querySelector('[data-lc122-ibsend]').click()"); pg.wait_for_timeout(1500)
    sd = [x[1] for x in CALLS if x[0] == 'fn:/send'][-1]
    out('send from the chat [the draft, the edited text, refused -> copied + Instagram opened]', [sd.get('draft'), sd.get('text'), pg.evaluate("[window.__opened || '', window.__copied || '']")])
    pg.evaluate("document.querySelector('[data-lc122-ibback]').click()"); pg.wait_for_timeout(600)
    out('back on a phone [list shown, chat hidden]', pg.evaluate("[getComputedStyle(document.querySelector('.lc122-iblist')).display !== 'none', getComputedStyle(document.querySelector('.lc122-chat')).display]"))
    pg.evaluate("document.querySelector('[data-lc122-ibopen=l5]').click()"); pg.wait_for_timeout(1300)
    out('TikTok chat [window says TikTok has no API, the button is Copy & open, imported messages labelled]', pg.evaluate("""[/TikTok has no message API/.test(document.querySelector('.lc122-win').innerText), /Copy & open/.test(document.querySelector('[data-lc122-ibsend]').innerText), [...document.querySelectorAll('.lc122-by')].map(b => b.textContent).join('|')]"""))
    pg.evaluate("window.__opened = ''; const ta = document.querySelector('[data-lc122-compose] textarea'); ta.value = 'Hey Carl, what is your rating?'; document.querySelector('[data-lc122-ibsend]').click()"); pg.wait_for_timeout(1500)
    rd = [x[1] for x in CALLS if x[0] == 'smm_reply_draft'][-1]
    out('a typed TikTok reply [becomes a draft, copied, TikTok opened, never /send]', [rd.get('p_lead'), rd.get('p_body'), pg.evaluate("[window.__copied, window.__opened]"), len([x for x in CALLS if x[0] == 'fn:/send'])])
    out('no sideways scroll in the inbox', pg.evaluate(OVER))
    out('pure [who sent it, the reply window]', pg.evaluate("""(() => { const t = LC122._t, now = Date.parse('2026-12-06T12:00:00Z');
      return [t.whoOf({dir: 'out', automated: true}), t.whoOf({dir: 'out', sent_by: 'app'}), t.whoOf({dir: 'out', sent_by: 'instagram'}), t.whoOf({dir: 'in'}, 'anna'), t.whoOf({dir: 'out', origin: 'import'}),
        t.windowOf({platform: 'instagram', can_api: true, last_in_at: '2026-12-06T02:00:00Z'}, false, now).k, t.windowOf({platform: 'instagram', can_api: true, last_in_at: '2026-12-04T12:00:00Z'}, false, now).k,
        t.windowOf({platform: 'instagram', can_api: true, last_in_at: '2026-12-04T12:00:00Z'}, true, now).k, t.windowOf({platform: 'instagram', can_api: false}, true, now).k, t.windowOf({platform: 'tiktok'}, true, now).k]; })()"""))
    tab(pg, 'overview')
    out('overview [title, tabs, 4 DM-operation cards, the Growth dashboard slot, test banner, steps table]', pg.evaluate("""[!!document.querySelector('.lc122 h1'), document.querySelectorAll('.lc122-tabs [data-lc122-tab]').length, document.querySelectorAll('.lc122-kpis .lc122-kc').length,
      !!document.querySelector('[data-lc122-page] [data-lc137="full"]'), /Test mode: Comment/.test(document.querySelector('.lc122-note').innerText), document.querySelectorAll('.lc122-st').length > 2]"""))
    out('overview [drop-off step named, steps bars, digest, workspace picker, overflow]', pg.evaluate("""[/Step 2 \\(Current Elo/.test(document.querySelector('.lc122-rules').innerText), document.querySelectorAll('.lc122-st').length, document.querySelectorAll('.lc122-chip').length, document.querySelectorAll('[data-lc122-ws] option').length, %s]""" % OVER))
    out('overview [no champion panel (A/B tab and the Growth dashboard have it), compact analyze button]', pg.evaluate("[!document.querySelector('.lc122-ov-cc'), !!document.querySelector('[data-lc122-analyze=\"gen\"]')]"))
    out('kpis asked [one range, the Growth dashboard asked for the workspace]', [len([x for x in CALLS if x[0] == 'smm_kpis']) >= 1, all(x[1].get('p_ws') == WS for x in CALLS if x[0] == 'smm_kpis'), any(x[1].get('p_ws') == WS for x in CALLS if x[0] == 'smm_growth')])
    tab(pg, 'leads')
    out('leads [rows, pinned first, pinned reason, drafts count, overflow]', pg.evaluate("""[document.querySelectorAll('.lc122-lead').length, document.querySelector('.lc122-lead').classList.contains('is-pin'), /No reply after step 2/.test(document.querySelector('.lc122-lead').innerText), /1 draft/.test(document.querySelector('.lc122-lead').innerText), %s]""" % OVER))
    pg.evaluate("const f = document.querySelector('[data-lc122-filter]'); f.elements.stage.value = '2'; f.elements.pinned.checked = true; f.requestSubmit()"); pg.wait_for_timeout(900)
    lf = [x[1] for x in CALLS if x[0] == 'smm_lead_list'][-1]
    out('filter [sent to the server]', [lf.get('p_filter', {}).get('stage'), lf.get('p_filter', {}).get('pinned')])
    pg.evaluate("document.querySelector('.lc122-lead').click()"); pg.wait_for_timeout(1200)
    out('a lead row opens its chat in the Inbox', pg.evaluate("[document.querySelector('[data-lc122-tab=inbox]').getAttribute('aria-selected'), /@anna/.test((document.querySelector('.lc122-chathead') || {}).innerText || '')]"))
    pg.evaluate("document.querySelector('[data-lc122-details]').click()"); pg.wait_for_timeout(1200)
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
    # 9.130.0 (LC183): a message they took back, one that was removed, one they changed; "Remove" and "Remove this person" ask first, then the server
    KEEPM = LEAD['messages']
    LEAD['messages'] = [dict(KEEPM[0], id=11), dict(KEEPM[1], id=12, edited=True), {'id': 13, 'dir': 'in', 'body': '', 'at': '2026-12-02T09:05:00Z', 'unsent': True}, {'id': 14, 'dir': 'out', 'body': '', 'at': '2026-12-02T09:06:00Z', 'removed': True}]
    tab(pg, 'leads'); pg.evaluate("document.querySelector('.lc122-lead').click()"); pg.wait_for_timeout(1200)
    out('chat [taken back, removed, changed by them, Remove only where there are words]', pg.evaluate("""(() => { const t = document.querySelector('[data-lc122-thread]'), g = [...t.querySelectorAll('.lc122-gone')].map(x => x.textContent);
      return [g[0], g[1], /changed by them/.test(t.innerText), [...t.querySelectorAll('[data-lc122-rmmsg]')].map(b => b.getAttribute('data-lc122-rmmsg')).join()] })()"""))
    pg.evaluate("window.__ask = []; window.confirm = m => { window.__ask.push(m); return true }; document.querySelector('[data-lc122-rmmsg=\"12\"]').click()"); pg.wait_for_timeout(900)
    out('Remove a message [asked first, its id to the server]', [pg.evaluate("window.__ask.length"), [x[1].get('p_id') for x in CALLS if x[0] == 'smm_message_remove']])
    pg.evaluate("document.querySelector('[data-lc122-details]').click()"); pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelector('[data-lc122-forget]').click()"); pg.wait_for_timeout(1200)
    fg = [x[1] for x in CALLS if x[0] == 'smm_lead_forget']
    out('Remove this person [asked first, confirmed to the server, the card and the chat closed]', [pg.evaluate("window.__ask.length"), [(x.get('p_lead'), x.get('p_confirm')) for x in fg], pg.evaluate("!document.querySelector('.lc122-sh') && !document.querySelector('.lc122-chathead')")])
    LEAD['messages'] = KEEPM; pg.evaluate("delete window.confirm")
    tab(pg, 'drafts')
    out('drafts [two, variant shown, buttons per draft]', pg.evaluate("[document.querySelectorAll('.lc122-draft').length, /variant B/.test(document.querySelectorAll('.lc122-draft')[1].innerText), document.querySelectorAll('.lc122-draft')[0].querySelectorAll('button').length]"))
    pg.evaluate("document.querySelectorAll('.lc122-draft')[1].querySelector('[data-lc122-rephrase]').click()"); pg.wait_for_timeout(900)
    out('rephrase [through the server, text replaced]', [any(x[0] == 'fn:/ai' and x[1].get('action') == 'rephrase' for x in CALLS), pg.evaluate("document.querySelectorAll('.lc122-draft')[1].querySelector('textarea').value.indexOf('What works') >= 0")])
    tab(pg, 'automations')
    out('automations [six cards, a test-mode select, settings form]', pg.evaluate("[document.querySelectorAll('[data-lc122-auto]').length, document.querySelector('[data-lc122-auto=comment_reply] [name=live]').value, !!document.querySelector('[data-lc122-settings]')]"))
    pg.evaluate("window.confirm = () => { window.__asked = 1; return true }; const f = document.querySelector('[data-lc122-auto=comment_reply]'); f.elements.live.value = '1'; f.elements.keywords.value = 'roadmap, rm, review'; f.requestSubmit()"); pg.wait_for_timeout(900)
    au = [x[1] for x in CALLS if x[0] == 'smm_automation_save'][-1]
    out('save automation [asked before Live, kind, live, keywords, caps kept]', [pg.evaluate("window.__asked || 0"), au.get('p_kind'), au.get('p_live'), au.get('p_config', {}).get('keywords'), au.get('p_config', {}).get('daily_cap')])
    out('workspace [Human Agent switch off by default]', pg.evaluate("[!!document.querySelector('[data-lc122-settings] [name=human_agent]'), document.querySelector('[data-lc122-settings] [name=human_agent]').checked]"))
    tab(pg, 'playbook')
    out('playbook [six steps, closing step last without messages, step 1: opener + answer + follow-up, champion texts loaded, timer in hours]', pg.evaluate("""(() => { const st = document.querySelectorAll('[data-lc122-pstep]'), last = st[st.length - 1];
      return [st.length, last.classList.contains('is-final') && !last.querySelector('[data-lc122-msg]'), st[0].querySelectorAll('[data-lc122-msg]').length, st[0].querySelector('[data-lc122-msg="opener|0"] [data-lc122-champ]').value, st[1].querySelector('[data-lc122-msg="stage|2"] [data-lc122-champ]').value, st[1].querySelector('[name=timer]').value]; })()"""))
    out('playbook tests on their message [opener: running challenger with bars + promote, step 2: proposed challenger with Approve & Launch]', pg.evaluate("""(() => { const o = document.querySelector('[data-lc122-msg="opener|0"]'), s2 = document.querySelector('[data-lc122-msg="stage|2"]');
      return [o.getAttribute('data-lc122-cc'), o.querySelectorAll('.lc122-pb').length, !!o.querySelector('[data-lc122-win]'), s2.getAttribute('data-lc122-cc'), !!s2.querySelector('[data-lc122-launch="t3"]'), /waits for your OK/.test(s2.innerText)]; })()"""))
    pg.evaluate("window.confirm = () => { window.__asked2 = (window.__asked2 || 0) + 1; return true }; const o = document.querySelector('[data-lc122-msg=\"opener|0\"]'); o.querySelector('[data-lc122-champ]').value = 'Hey {first_name}! Rating?'; o.querySelector('[data-lc122-champsave]').click()"); pg.wait_for_timeout(1200)
    cs = [x[1] for x in CALLS if x[0] == 'smm_champion_save']
    out('edit the opener champion while its test runs [asked first, then restart]', [pg.evaluate("window.__asked2 || 0"), [[x.get('p_target'), x.get('p_text'), x.get('p_restart')] for x in cs]])
    pg.evaluate("const b = document.querySelector('[data-lc122-msg=\"stage|3\"]'); b.querySelector('[data-lc122-champ]').value = 'Where do you lose most games?'; b.querySelector('[data-lc122-champsave]').click()"); pg.wait_for_timeout(1200)
    cs = [x[1] for x in CALLS if x[0] == 'smm_champion_save'][-1]
    out('edit a step champion [target, step, text]', [cs.get('p_target'), cs.get('p_stage'), cs.get('p_text')])
    pg.evaluate("const b = document.querySelector('[data-lc122-msg=\"followup|3\"]'); b.querySelector('[data-lc122-chal]').value = 'Still thinking about your goal, {first_name}?'; b.querySelector('[data-lc122-why]').value = 'shorter'; b.querySelector('[data-lc122-chalnew]').click()"); pg.wait_for_timeout(1200)
    cn = [x[1] for x in CALLS if x[0] == 'smm_challenger_new'][-1]
    out('propose a challenger by hand [target, step, text, why]', [cn.get('p_target'), cn.get('p_stage'), cn.get('p_b_text'), cn.get('p_why')])
    pg.evaluate("const f = document.querySelector('[data-lc122-stepform=\"3\"]'); f.elements.goal.value = 'Find what holds them back'; f.elements.timer.value = '12'; f.elements.words.value = 'goal, stuck'; f.requestSubmit()"); pg.wait_for_timeout(1000)
    sv3 = [x[1] for x in CALLS if x[0] == 'smm_step_save'][-1]
    out('save a step [what we do, minutes, step words]', [sv3.get('p_n'), sv3['p_step'].get('goal'), sv3['p_step'].get('timer_minutes'), sv3['p_step'].get('words')])
    pg.evaluate("window.prompt = () => 'Book a call'; document.querySelector('[data-lc122-addstep=\"2\"]').click()"); pg.wait_for_timeout(1200)
    pg.evaluate("window.confirm = () => true; document.querySelector('[data-lc122-rmstep=\"4\"]').click()"); pg.wait_for_timeout(1200)
    out('own steps [add after step 2 with its name, remove step 4, the opener and closing step have no Remove]', [[[x[1].get('p_after'), x[1].get('p_name')] for x in CALLS if x[0] == 'smm_stage_add'], [x[1].get('p_n') for x in CALLS if x[0] == 'smm_stage_remove'], pg.evaluate("[!!document.querySelector('[data-lc122-rmstep=\"1\"]'), !!document.querySelector('[data-lc122-rmstep=\"6\"]')]")])
    out('no sideways scroll in the playbook', pg.evaluate(OVER))
    tab(pg, 'ab')
    out('A/B [two versions side by side, sample counter, leader]', pg.evaluate("[document.querySelectorAll('.lc122-abv').length, /more before the numbers say anything/.test(document.querySelector('.lc122-body').innerText), /A leads so far/.test(document.querySelector('.lc122-body').innerText)]"))
    out('manual test under the sample [declare buttons off]', pg.evaluate("[document.querySelector('[data-lc122-win=\"t1|A\"]').disabled, document.querySelector('[data-lc122-win=\"t1|B\"]').disabled]"))
    out('champion vs challenger [running card, locked A, progress bars, verdict, hypothesis, promote on]', pg.evaluate("""(() => { const c = document.querySelector('[data-lc122-cc="t2"]'); return [!!c, /Champion/.test(c.querySelector('.lc122-abv b').innerText), c.querySelectorAll('.lc122-pb').length, /challenger wins/i.test(c.innerText) && /81\\.8% vs 25% replied/.test(c.innerText),
      /Short openers with one question/.test(c.textContent) && /AI on your key/.test(c.textContent), !c.querySelector('[data-lc122-win="t2|B"]').disabled, (c.querySelector('[data-lc122-win="t2|B"]') || {}).innerText.trim()]; })()"""))
    out('proposed challenger [needs your OK, locked champion text, editable B, approve + reject]', pg.evaluate("""(() => { const c = document.querySelector('[data-lc122-cc="t3"]'); return [/needs your OK/.test(c.innerText), /holding you back/.test(c.querySelector('.lc122-abv p').innerText), !!c.querySelector('textarea[name=b_text]'), !!c.querySelector('[data-lc122-launch="t3"]') && !!c.querySelector('[data-lc122-reject="t3"]')]; })()"""))
    pg.evaluate("window.confirm = () => true; const c = document.querySelector('[data-lc122-cc=\"t3\"]'); c.querySelector('textarea[name=b_text]').value = 'Hey {first_name}! Where do you want to be by summer?'; c.querySelector('[name=min_n]').value = '40'; c.querySelector('[data-lc122-launch=\"t3\"]').click()"); pg.wait_for_timeout(1000)
    sv = [x[1] for x in CALLS if x[0] == 'smm_abtest_save'][-1]; la = [x[1] for x in CALLS if x[0] == 'smm_challenger_launch'][-1]
    out('approve & launch [sample saved first, the edited B launched]', [sv['p_test'], la['p_test'], la['p_b_text']])
    pg.evaluate("document.querySelector('[data-lc122-abstop=\"t2\"]').click()"); pg.wait_for_timeout(700)
    out('stop keeps the champion', [x[1].get('p_test') for x in CALLS if x[0] == 'smm_abtest_stop'])
    out('history [finished test, champion held, rates]', pg.evaluate("""(() => { const s = [...document.querySelectorAll('.lc122-card')].find(x => /A\\/B history/.test(x.innerText)); return [s.querySelectorAll('tr').length, /Champion held/.test(s.innerText), /40% .*29% /.test(s.innerText.replace(/\\s+/g, ' '))]; })()"""))
    pg.evaluate("const f = document.querySelector('[data-lc122-abset]'); f.elements.min_n.value = '50'; f.elements.loop.checked = false; f.requestSubmit()"); pg.wait_for_timeout(700)
    ab = [x[1] for x in CALLS if x[0] == 'smm_ab_settings_save'][-1]
    out('A/B settings [min sample, lift, loop]', [ab.get('p_min_n'), ab.get('p_min_lift'), ab.get('p_loop')])
    pg.evaluate("document.querySelector('[data-lc122-win=\"t2|B\"]').click()"); pg.wait_for_timeout(1500)
    out('promote the challenger, then the next one is analysed', [[x[1].get('p_winner') for x in CALLS if x[0] == 'smm_abtest_winner'], [x[1].get('generate') for x in CALLS if x[0] == 'fn:/corpus']])
    tab(pg, 'corpus')
    out('DM corpus [snapshot picker, totals, insights, AI text, funnel rows, ranked openers, phrases, response time]', pg.evaluate("""(() => { const b = document.querySelector('.lc122-body'); return [document.querySelectorAll('[data-lc122-snap] option').length, /41\\.8%/.test(b.innerText), b.querySelectorAll('.lc122-rules li').length,
      /Shorter openers win/.test(b.innerText), [...b.querySelectorAll('.lc122-card')].find(x => /where leads go cold/.test(x.innerText)).querySelectorAll('tr').length, /what is your rating/i.test(b.innerText) && /62\\.5%/.test(b.innerText), /let me know/.test(b.innerText), /70%/.test(b.innerText)]; })()"""))
    pg.evaluate("const s = document.querySelector('[data-lc122-cmp]'); s.value = 's1'; s.dispatchEvent(new Event('change', {bubbles: true}))"); pg.wait_for_timeout(1200)
    out('compare with an older snapshot [reply rate delta, a lower drop is green]', pg.evaluate("""[/\\+11\\.8 pts/.test(document.querySelector('.lc122-kpis').innerText), document.querySelectorAll('.lc122-body td small.lc122-ok').length >= 5]"""))
    pg.evaluate("document.querySelector('[data-lc122-analyze=\"only\"]').click()"); pg.wait_for_timeout(1500)
    co = [x[1] for x in CALLS if x[0] == 'fn:/corpus'][-1]
    out('analyze only [no challenger asked, the AI key used, one year]', [co.get('generate'), co.get('ai'), co.get('days')])
    out('no sideways scroll on the corpus', pg.evaluate(OVER))
    tab(pg, 'analysis')
    out('analysis [funnel rows, worst step marked, objections, hours bars, by source]', pg.evaluate("[document.querySelectorAll('.lc122-body .lc122-tbl')[0].querySelectorAll('tr').length, (document.querySelector('tr.is-worst') || {}).innerText.indexOf('2.') === 0, /price/.test(document.querySelector('.lc122-body').innerText), document.querySelectorAll('.lc122-hours i').length, /Inbound DM/.test(document.querySelector('.lc122-body').innerText)]"))
    pg.evaluate("document.querySelector('[data-lc122-aiana]').click()"); pg.wait_for_timeout(1200)
    out('AI suggestions [server call, text shown]', [any(x[0] == 'fn:/ai' and x[1].get('action') == 'analyze' for x in CALLS), pg.evaluate("/comment keywords reply 68%/.test((document.querySelector('.lc122-ai') || {}).innerText || '')")])
    tab(pg, 'accounts')
    out('accounts [instagram connected, DM permission missing warned, manual platforms, key field is a password, only a hint shown, capture key]', pg.evaluate("""[(document.querySelector('.lc122-ok') || {}).textContent, /without DM permission/.test(document.querySelector('.lc122-body').innerText), document.querySelectorAll('[data-lc122-manual]').length,
      document.querySelector('[data-lc122-ai] [name=key]').type, /••••6789/.test(document.querySelector('.lc122-body').innerText), document.querySelector('[data-lc122-ai] [name=key]').value === '' && !!document.querySelector('.lc122-code')]"""))
    out('TikTok card [connect button, DM limit explained, manual numbers only for YouTube and Facebook]', pg.evaluate("[!!document.querySelector('[data-lc122-connect=tiktok]'), /no message API to apps for accounts in the EU/.test(document.querySelector('.lc122-body').innerText), [...document.querySelectorAll('[data-lc122-manual]')].map(f => f.getAttribute('data-lc122-manual')).join(',')]"))
    pg.evaluate("document.querySelector('[data-lc122-connect=tiktok]').click()"); pg.wait_for_timeout(900)
    out('TikTok connect asks the server', [x[1].get('platform') for x in CALLS if x[0] == 'fn:/connect'])
    out('DM history card [stored, last sync]', pg.evaluate("[/120 conversations · 980 messages stored/.test(document.querySelector('.lc122-body').innerText), /300 added, 12 already known/.test(document.querySelector('.lc122-body').innerText)]"))
    pg.evaluate("document.querySelector('[data-lc122-syncdms]').click()"); pg.wait_for_timeout(1500)
    out('sync all DMs [server call, result shown]', [len([x for x in CALLS if x[0] == 'fn:/sync_dms']), pg.evaluate("/Done: 41 conversations, 7 new messages, 300 already known/.test((document.querySelector('[data-lc122-syncmsg]') || {}).textContent || '')")])
    pg.evaluate("const f = document.querySelector('[data-lc122-ai]'); f.elements.key.value = 'sk-ant-new-key-0123456789'; f.requestSubmit()"); pg.wait_for_timeout(1200)
    ai = [x[1] for x in CALLS if x[0] == 'smm_ai_save'][-1]
    out('save key [to the RPC, field emptied, then tested on the server]', [ai.get('p_provider'), ai.get('p_key'), pg.evaluate("(document.querySelector('[data-lc122-ai] [name=key]') || {value: ''}).value"), any(x[0] == 'fn:/ai' and x[1].get('action') == 'test' for x in CALLS)])
    out('the key is never stored in the page', pg.evaluate("JSON.stringify(localStorage).indexOf('sk-ant-new') < 0"))
    tab(pg, 'import')
    pg.evaluate("const f = document.querySelector('[data-lc122-import]'); f.elements.rows.value = 'anna.chess, like, Vienna\\nhttps://www.instagram.com/bob_1200/\\n'; f.requestSubmit()"); pg.wait_for_timeout(1200)
    im = [x[1] for x in CALLS if x[0] == 'smm_import'][-1]
    out('import [rows, events, message]', [[r['handle'] for r in im['p_rows']], [r['event'] for r in im['p_rows']], pg.evaluate("/2 added/.test(document.querySelector('[data-lc122-impmsg]').innerText)")])
    pg.set_input_files('[data-lc122-dmfiles]', [{'name': 'message_1.json', 'mimeType': 'application/json', 'buffer': IGJSON.encode()}, {'name': 'message_1b.json', 'mimeType': 'application/json', 'buffer': IGJSON2.encode()}, {'name': 'group.json', 'mimeType': 'application/json', 'buffer': IGGROUP.encode()}]); pg.wait_for_timeout(1200)
    out('DM export read [conversations, messages, you found, group skipped, the import button on]', pg.evaluate("""(() => { const p = document.querySelector('[data-lc122-dmprev]').innerText; return [/2 conversations, 4 messages/.test(p), /You = kyenzo lanckriet \\(found by itself\\)/i.test(p), /1 group chats skipped/.test(p), !document.querySelector('[data-lc122-dmimport] button[type=submit]').disabled]; })()"""))
    pg.evaluate("document.querySelector('[data-lc122-dmimport]').requestSubmit()"); pg.wait_for_timeout(1500)
    dm = [x[1] for x in CALLS if x[0] == 'smm_import_dms'][-1]
    th = sorted(dm['p_threads'], key=lambda t: t['handle'])
    out('DM export imported [handles from the export, real times, directions, mojibake fixed, attachment kept, last batch done]', [[t['handle'] for t in th], th[0]['messages'][0]['at'], [m['dir'] for m in th[0]['messages']], th[0]['messages'][0]['body'], th[0]['messages'][1]['body'], dm['p_meta'].get('done'), pg.evaluate("/Done: 4 messages added/.test(document.querySelector('[data-lc122-dmmsg]').innerText)")])
    out('pure DM parsers [TikTok, CSV with and without header, chunks]', pg.evaluate("""(() => { const t = LC122._t; const tt = t.ttThreads(JSON.parse(%s)); const b = t.buildThreads(tt, ['lanckriet'], 'tiktok');
      const c1 = t.csvMsgs('handle;direction;date;text;outcome\\nanna;me;2026-11-02 10:00;Hey, what is your rating?;won'), c2 = t.csvMsgs('@bob, them, 02/11/2026 10:00, hi, coach');
      const ch = t.chunks([{messages: new Array(3000)}, {messages: new Array(3000)}, {messages: [1]}], 100, 5000);
      return [tt.length, b.threads[0].handle, b.threads[0].messages.map(m => m.dir).join(','), b.threads[0].messages[0].at, c1[0].dir + '|' + c1[0].outcome + '|' + c1[0].body, c2[0].handle + '|' + c2[0].body + '|' + new Date(c2[0].at).toISOString(), ch.length]; })()""" % _json.dumps(TTJSON)))
    out('pure abJudge [winner needs sample + real gap + minimum lift]', pg.evaluate("""(() => { const j = LC122._t.abJudge, st = {ab_min_n: 30, ab_min_lift: 5}, T = (a, b, n) => ({min_n_eff: n, numbers: {A: a, B: b}, hypothesis: {metric: 'reply'}});
      return [j(T({sent: 12, replied: 3}, {sent: 11, replied: 9}, 10), st).winner, j(T({sent: 12, replied: 3}, {sent: 11, replied: 9}, 30), st).winner, j(T({sent: 200, replied: 100}, {sent: 200, replied: 108}, 30), st).winner, j(T({sent: 2000, replied: 1000}, {sent: 2000, replied: 1080}, 30), {ab_min_n: 30, ab_min_lift: 5}).practical]; })()"""))
    tab(pg, 'log')
    out('activity [digest chips, error row]', pg.evaluate("[document.querySelectorAll('.lc122-chip').length, document.querySelectorAll('.lc122-log.k-error').length]"))
    out('no sideways scroll', pg.evaluate(OVER))
    out('data briefing [no Paying share card, the compact Growth dashboard, no old DM Sales card]', pg.evaluate("""(async () => { const d = document.createElement('div'); d.innerHTML = LC36.brief.adminHTML({kpi: {paying_pct: 2, total_members: 100}, members: {}, intake: {}}); document.getElementById('view').appendChild(d);
      await new Promise(r => setTimeout(r, 1800)); return [d.innerText.indexOf('Paying share') < 0, !!d.querySelector('[data-lc137="compact"] .lc137-kpis'), /Open the Growth dashboard/.test(d.innerText), /DM Sales, last 30 days/.test(d.innerText)]; })()"""))
    out('embedded [lc122 equals its file, init + afterRender wired, build]', pg.evaluate("""(async () => { const f = await (await fetch('/lc122.js')).text(); const h = await (await fetch('/app.html')).text() + await (await fetch('/owner.js')).text();
      const a = h.indexOf('/*@@module lc122*/'), b = h.indexOf('/*@@end lc122*/'); return [h.slice(a, b + 15) === f.trim(), h.indexOf('LC122.init()') > 0, h.indexOf('LC122.afterRender(route)') > 0, CONFIG.version]; })()"""))
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
