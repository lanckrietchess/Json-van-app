# r9106 (9.106.0): real Chromium, Supabase stubbed. LC141: the content permission bar in Kyenzo's DM (one switch on by default,
#  five parts: username off, DM name off, games / conversation / feedback on), the thank-you message, #feedback, the owner card.
import json as _json
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = ("localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5));"
       " localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: true }));")
NEW = "localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: false, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } }))"   # a new person (the harness seeds 'onboarded' when the key is missing)
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
CALLS = []
WELCOME = [{'id': 20, 'owner': True, 'kind': 'welcome', 'body': 'So happy that you made it! To claim your free game review, I will need your Chess.com or Lichess account, so I can have a look at your games.', 'at': '2026-12-13T09:00:00Z'}]
WAIT = {'id': 21, 'owner': True, 'kind': 'chat', 'body': 'To make your personalized training schedule, I will take the time to analyse your last 100 games.', 'at': '2026-12-13T09:05:00Z', 'cta': {'lc138': 'tour'}}
OFFER = {'id': 22, 'owner': True, 'kind': 'chat', 'body': 'Knowing everything about you, I would highly recommend you to upgrade to Pro. For less than €4 a week, billed yearly, you will get the best results.', 'at': '2026-12-13T09:30:00Z', 'cta': {'lc138': 'offer'}}
F1 = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
F2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2'
F3 = 'rnbqkb1r/pppp1ppp/5n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3'
ONB = {'step': 'done', 'user': 'anna_b', 'site': 'chesscom', 'g1': {'pgn': '1. e4 e5', 'color': 'w'},
       'm': {'list': [{'fen': F1, 'no': 4, 'played': {'from': 'h5', 'to': 'e5', 'san': 'Qxe5+'}, 'bestUci': 'h5f7', 'bestSan': 'Qxf7#', 'loss': 9.9, 'oppUci': 'g8f6'},
                      {'fen': F2, 'no': 2, 'played': {'from': 'f7', 'to': 'f6', 'san': 'f6'}, 'bestUci': 'b8c6', 'bestSan': 'Nc6', 'loss': 2.1},
                      {'fen': F3, 'no': 3, 'played': {'from': 'd1', 'to': 'e2', 'san': 'Qe2'}, 'bestUci': 'd2d3', 'bestSan': 'd3', 'loss': 0.8}]}}
CFG = {'v': {'on': True, 'entry': 'app', 'gate': 'smart'}}
STATE = {'messages': list(WELCOME)}
def J(r, o, status=200): return r.fulfill(status=status, content_type='application/json', body=_json.dumps(o))
def sb(r):
    u = r.request.url; body = r.request.post_data or ''
    try: args = _json.loads(body or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com'})
        if fn == 'lc140_cfg_public': v = CFG['v']; return J(r, {'ok': True, 'on': v['on'], 'entry': v['entry'], 'gate': v['gate']})
        if fn == 'lc140_cfg_save': return J(r, {'ok': True, 'cfg': dict(CFG['v'], **(args.get('p') or {}))})
        if fn == 'lc129_admin': return J(r, {'ok': True, 'cfg': {'feedback_delay_min': 3, 'feedback_mode': 'draft', 'pro_mode': 'draft'}, 'threads': [], 'triggers': [], 'drafts': 0})
        if fn == 'lc140_entry_report': return J(r, {'ok': True, 'days': 30, 'arms': {'app': 40, 'landing': 38}, 'steps': {'app': {'dm_open': 40, 'dm_claim': 22, 'gate_install': 9}, 'landing': {'dm_open': 12, 'dm_claim': 7, 'install': 10}}})
        if fn == 'lc136_session':
            return J(r, {'ok': True, 'token': 'tokGENERAL01', 'made': not args.get('p_token'), 'source': args.get('p_source'), 'platform': args.get('p_platform') or '',
                         'username': args.get('p_username') or '', 'site': args.get('p_site') or '', 'lead': bool(args.get('p_username')), 'claimed': False})
        if fn in ('lc129_arrive', 'lc129_thread'): return J(r, {'ok': True, 'first': fn == 'lc129_arrive', 'name': '', 'claimed': False, 'feedback': False, 'card': False, 'messages': STATE['messages']})
        if fn == 'lc138_step':
            e = args.get('p_event')
            if e == 'review_done': STATE['messages'] = STATE['messages'] + [WAIT]
            if e == 'plan_open': STATE['messages'] = STATE['messages'] + [OFFER]
            return J(r, {'ok': True, 'posted': e, 'state': {'now': '2026-12-13T09:30:00Z'}, 'messages': STATE['messages']})
        if fn == 'lc138_state': return J(r, {'ok': True, 'state': {'now': '2026-12-13T09:30:00Z'}})
        if fn in ('lc129_card', 'lc135_event', 'lc94_step', 'lc139_reason', 'lc137_variant'): return J(r, {'ok': True})
        if fn == 'lc141_consent_get': return J(r, {'ok': True, 'saved': False})
        if fn in ('lc141_consent_set', 'lc141_feedback_add', 'lc141_cfg_save'): return J(r, {'ok': True})
        if fn == 'lc141_admin': return J(r, {'ok': True, 'cfg': {'on': True, 'thanks_body': 'Thank you for being here, {name}.', 'thanks_label': 'Give my feedback', 'thanks_href': '#feedback'},
            'totals': {'people': 4, 'master': 3, 'game': 3, 'conversation': 2, 'feedback': 3, 'username': 1, 'dm_name': 0}, 'thanks_sent': 2,
            'people': [{'who': 'Anna', 'chess': 'anna_b', 'master': True, 'username': False, 'dm_name': False, 'game': True, 'conversation': True, 'feedback': True, 'at': '2026-12-13T10:00:00Z'}],
            'feedback': [{'id': 1, 'at': '2026-12-13T10:00:00Z', 'who': 'Anna', 'rating': 5, 'praise': 'The review card is great', 'praise_ok': True}]})
        return J(r, {'ok': False, 'error': 'stub'})
    return J(r, {'ok': False, 'error': 'stub'})
def fresh(br, tag, url, pre='', w=1280, h=900, wait=3500, cfg=None):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9106-' + tag)
    pg.on('dialog', lambda d: d.accept())
    pg.route(SB + '/**', sb)
    pg.route('https://api.chess.com/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.route('https://lichess.org/**', lambda r: r.fulfill(status=404, content_type='application/json', body='{}'))
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD)
    if cfg: pg.evaluate("localStorage.setItem('lc140-cfg', JSON.stringify({ at: Date.now(), v: %s }))" % _json.dumps(cfg))
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(wait)
    return c, pg
def calls(name): return [c[1] for c in CALLS if c[0] == name]
def last(name):
    x = calls(name); return x[-1] if x else None
def steps(): return sorted(set(a.get('p_step') for a in calls('lc94_step')))
def click(pg, sel, ms=900):
    pg.evaluate("(() => { const b = document.querySelector(%s); if (b) b.click(); })()" % _json.dumps(sel)); pg.wait_for_timeout(ms)
TXT = lambda sel: "(() => { const e = document.querySelector(%s); return e ? e.innerText : ''; })()" % _json.dumps(sel)
HAS = lambda sel: "!!document.querySelector(%s)" % _json.dumps(sel)
THANKS = {'id': 30, 'owner': True, 'kind': 'thanks', 'body': 'Thank you for being here, Anna. One of my students gained 630 Elo in 2 months.', 'at': '2026-12-13T10:00:00Z', 'cta': {'href': '#feedback', 'label': 'Give my feedback'}}
with sync_playwright() as p:
    br = p.chromium.launch()
    CALLS.clear(); STATE['messages'] = list(WELCOME) + [THANKS]
    c, pg = fresh(br, 'dm', APP + '?src=ig_bio', NEW, 390, 844, 5000)
    out('C1 the DM [consent bar on top, switch on by default, label]', [pg.evaluate(HAS('.lc129-sheet [data-lc141]')), pg.evaluate("document.querySelector('[data-lc141] [data-lc141-k=master]').checked"),
        pg.evaluate(TXT('[data-lc141] .lc141-sw b'))])
    out('C2 the defaults reach the server once [stored, not changed by the person]', [bool(calls('lc141_consent_set')), (last('lc141_consent_set') or {}).get('p', {}).get('changed')])
    click(pg, '[data-lc141-more]', 500)
    out('C3 Settings [five parts and their defaults]', pg.evaluate("Array.from(document.querySelectorAll('[data-lc141] .lc141-parts [data-lc141-k]')).map(i => [i.getAttribute('data-lc141-k'), i.checked])"))
    pg.evaluate("(() => { const i = document.querySelector('[data-lc141] [data-lc141-k=username]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(600)
    a = last('lc141_consent_set') or {}
    out('C4 username switched on [saved with the device, changed]', [a.get('p', {}).get('username'), a.get('p', {}).get('changed'), bool(a.get('p_device'))])
    pg.evaluate("(() => { const i = document.querySelector('[data-lc141] [data-lc141-k=master]'); i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(600)
    out('C5 the main switch off [saved, parts shown off, settings stay open]', [(last('lc141_consent_set') or {}).get('p', {}).get('master'),
        pg.evaluate("Array.from(document.querySelectorAll('[data-lc141] .lc141-parts [data-lc141-k]')).every(i => !i.checked)"), pg.evaluate(HAS('[data-lc141] .lc141-parts'))])
    out('C6 the thank-you message [text, Give my feedback -> #feedback]', [pg.evaluate("Array.from(document.querySelectorAll('.lc129-sheet .lc129-m p')).some(p => p.innerText.startsWith('Thank you for being here'))"),
        pg.evaluate("(document.querySelector('.lc129-sheet [data-lc129-cta][href=\\'#feedback\\']') || {}).innerText || ''")])
    out('C7 phone [overflow-x]', pg.evaluate(OVER))
    c.close()
    c, pg = fresh(br, 'fb', APP + '#feedback', '', 390, 844, 3500)
    out('F1 #feedback [the form, four questions, a rating, the settings below]', [pg.evaluate(HAS('[data-lc141-form]')), pg.evaluate("document.querySelectorAll('[data-lc141-form] textarea').length"),
        pg.evaluate("document.querySelectorAll('[data-lc141-form] input[name=rating]').length"), pg.evaluate(HAS('.lc141-set [data-lc141]'))])
    pg.evaluate("(() => { const f = document.querySelector('[data-lc141-form]'); f.requestSubmit(); })()"); pg.wait_for_timeout(500)
    out('F2 empty [not sent]', bool(calls('lc141_feedback_add')))
    pg.evaluate("(() => { const f = document.querySelector('[data-lc141-form]'); f.elements.praise.value = 'The review card is great'; f.elements.content.value = 'Rook endgames'; f.querySelector('input[name=rating][value=\\'5\\']').checked = true; f.requestSubmit(); })()"); pg.wait_for_timeout(1200)
    a = last('lc141_feedback_add') or {}
    out('F3 sent [answers, rating, thank you]', [a.get('p', {}).get('praise'), a.get('p', {}).get('content'), a.get('p', {}).get('rating'), pg.evaluate(HAS('.lc141-done'))])
    out('F5 one question after the feedback [the card, three answers, nothing sent before a tap]', [pg.evaluate(TXT('[data-lc141-ask] h3')), pg.evaluate("Array.from(document.querySelectorAll('[data-lc141-ask] [data-lc141-yes]')).map(b => b.innerText)"), 'feedback' in ((last('lc141_consent_set') or {}).get('p', {}).get('said') or {})])
    out('F4 phone [overflow-x]', pg.evaluate(OVER)); pg.locator('.lc141-page').screenshot(path='/tmp/r9106_ask.png')
    click(pg, '[data-lc141-ask] [data-lc141-yes=anon]', 700); a = (last('lc141_consent_set') or {}).get('p', {})
    out('F6 yes without the name [sent, the name stays off, the card says so]', [a.get('said'), a.get('feedback'), a.get('dm_name'), pg.evaluate(TXT('.lc141-askd')).strip()])
    click(pg, '[data-lc141-more]', 400); out('F7 Settings tells what they said', [x for x in pg.evaluate("Array.from(document.querySelectorAll('.lc141-set .lc141-parts .lc141-sw')).map(l => l.innerText.replace(/\\n/g, ' | ').trim())") if 'conversation' in x or 'feedback' in x])
    pg.evaluate("(() => { const i = document.querySelector('.lc141-set [data-lc141-k=feedback]'); i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); })()"); pg.wait_for_timeout(500)
    a = (last('lc141_consent_set') or {}).get('p', {}); out('F8 taken back [said, switch]', [a.get('said'), a.get('feedback')])
    c.close()
    # the chat: once, from the second day, only when they wrote something themselves
    for tag, h, mine in (('first', 2, True), ('silent', 40, False), ('second', 40, True)):
        CALLS.clear(); STATE['messages'] = list(WELCOME) + ([{'id': 31, 'owner': False, 'kind': 'chat', 'body': 'How do I stop hanging pieces?', 'at': '2026-12-13T10:05:00Z'}] if mine else [])
        c, pg = fresh(br, 'chat-' + tag, APP + '#dm', "localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL06', at: Date.now() - %d * 36e5, arrived: Date.now() - %d * 36e5, via: 'general' }))" % (h, h), 390, 844, 5000)
        if tag != 'second': out('A1 no question about the chat yet (%s)' % tag, not pg.evaluate(HAS('[data-lc141-ask]')))
        else:
            out('A2 the second day, after they wrote [the question]', pg.evaluate(TXT('[data-lc141-ask] h3'))); pg.screenshot(path='/tmp/r9106_chat.png')
            click(pg, '[data-lc141-ask] [data-lc141-yes=no]', 700); a = (last('lc141_consent_set') or {}).get('p', {})
            out('A3 keep it private [sent, the card is gone, never asked again]', [a.get('said'), a.get('conversation'), pg.evaluate(HAS('[data-lc141-ask]'))])
        c.close()
    STATE['messages'] = list(WELCOME) + [THANKS]
    c, pg = fresh(br, 'owner', APP + '#dm-funnel', OWNER, 1280, 900, 5000)
    out('W1 owner #dm-funnel [the card, totals, feedback, who allows what, no consent bar for the owner]', [pg.evaluate(HAS('[data-lc141-own][data-loaded]')),
        '4 people' in pg.evaluate(TXT('[data-lc141-own]')), pg.evaluate("document.querySelectorAll('[data-lc141-own] .lc141-fbl li').length"), pg.evaluate("document.querySelectorAll('[data-lc141-own] table tr').length"),
        pg.evaluate(HAS('[data-lc141]'))])
    pg.evaluate("document.querySelectorAll('[data-lc141-own] details').forEach(d => d.open = true)")
    click(pg, '[data-lc141-ownsave]', 800)
    out('W2 owner save [cfg sent]', sorted(((last('lc141_cfg_save') or {}).get('p') or {}).keys()))
    c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
