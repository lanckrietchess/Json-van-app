# r9132 (9.130.0): one video, every channel (LC179 on the Content tab of the Social Media Manager). Real Chromium; Supabase, the social function and the storage are stand-ins.
# A: nothing connected: every channel asks to connect, nothing can be sent. B: the video: a wrong file, too big, WebM (not for Instagram), lying down, the preview.
# C: TikTok's own rules: the account's name, nobody chosen beforehand, comment / duet / stitch off, a forbidden one greyed, advertising with its label, the music sentence.
# D: posting on three channels: the file goes to the signed address, the post is kept, each channel gets its own choices, one refusal shows why. E: at a time. F: the list. G: accounts. H: phone.
import json as _json, os as _os, re as _re
BASE = 'http://127.0.0.1:8765'
APP = BASE + '/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
FIX = _os.path.join(_os.environ.get('LC_TESTS', ''), 'fixtures')
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 5, done: Date.now() }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' })); localStorage.setItem('lc122-tab', 'content')"
CLOSE = "document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"
WS = '11111111-1111-1111-1111-111111111111'
CALLS = []; ACC = []; ITEMS = []; TT = {}; YTBAD = {}
def J(r, o): return r.fulfill(status=200, content_type='application/json', body=_json.dumps(o))
BOOT = {'ok': True, 'admin': True, 'business': False, 'workspaces': [{'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'role': 'owner'}]}
def state(): return {'ok': True, 'role': 'owner', 'workspace': {'id': WS, 'name': 'Lanckriet Chess', 'kind': 'owner', 'settings': {}}, 'accounts': ACC, 'ai': {'has_key': False}, 'automations': {}, 'stages': [{'n': i, 'name': 's%d' % i, 'timer_minutes': 1440} for i in range(1, 7)], 'abtests': [], 'goals': [], 'counts': {}}
IGA = {'id': 'a1', 'platform': 'instagram', 'username': 'lanckrietchess', 'status': 'connected', 'stats': {}, 'last_sync_at': '2026-12-25T08:00:00Z'}
YTA = {'id': 'a2', 'platform': 'youtube', 'username': 'lanckrietchess', 'status': 'connected', 'stats': {'channel_title': 'Lanckriet Chess', 'followers': 1200, 'video_count': 44, 'public': True}, 'last_sync_at': '2026-12-25T08:00:00Z'}
TTA = {'id': 'a3', 'platform': 'tiktok', 'username': 'lanckrietchess', 'status': 'connected', 'stats': {}, 'last_sync_at': '2026-12-25T08:00:00Z'}
TTDIRECT = {'ok': True, 'connected': True, 'direct': True, 'draft': True, 'name': 'Kyenzo', 'user': 'lanckrietchess', 'avatar': '', 'privacy': ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], 'comment_off': False, 'duet_off': True, 'stitch_off': False, 'max': 600}
def sb(r):
    u = r.request.url; raw = r.request.post_data_buffer if r.request.method == 'PUT' else None
    if r.request.method == 'PUT':
        CALLS.append(['put', {'path': u.split('.co')[1], 'bytes': len(raw or b''), 'type': r.request.headers.get('content-type')}]); return r.fulfill(status=200, content_type='application/json', body='{"Key":"x"}')
    try: args = _json.loads(r.request.post_data or '{}')
    except Exception: args = {}
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]; CALLS.append([fn, args])
        if fn == 'smm_bootstrap': return J(r, BOOT)
        if fn == 'smm_state': return J(r, state())
        if fn == 'smm_content_list': return J(r, {'ok': True, 'items': ITEMS})
        if fn == 'smm_content_save':
            p = args['p_item']; ITEMS.insert(0, {'id': 'n%d' % (len(ITEMS) + 1), 'title': p.get('title'), 'caption': p.get('caption'), 'video_path': p.get('video_path'), 'video_url': p.get('video_url') or '', 'created_at': '2026-12-25T08:00:00Z', 'ig': {}, 'tt': {}, 'yt': {}}); return J(r, {'ok': True, 'id': ITEMS[0]['id']})
        if fn == 'smm_content_mark':
            for c in ITEMS:
                if c['id'] == args['p_id']: c[args['p_channel']] = {'status': args['p_status']}
            return J(r, {'ok': True})
        if fn == 'lc30_whoami': return J(r, {'ok': True, 'is_admin': True, 'email': 'lanckrietchess@gmail.com', 'name': 'Kyenzo'})
        if fn.startswith('smm_'): return J(r, {'ok': True})
        return J(r, {'ok': False, 'error': 'stub'})
    if '/functions/v1/social/smm/' in u:
        path = u.split('/functions/v1/social/smm')[1].split('?')[0]; CALLS.append(['fn:' + path, args]); it = next((c for c in ITEMS if c['id'] == args.get('id')), None)
        if path == '/content/upload': return J(r, {'ok': True, 'url': SB + '/storage/v1/object/upload/sign/creator-content/ws/%s/a.mp4?token=t' % WS, 'path': 'ws/%s/a.mp4' % WS})
        if path == '/content/ttinfo': return J(r, TT or {'ok': True, 'connected': True, 'direct': False, 'draft': True, 'name': 'Kyenzo', 'privacy': []})
        if path in ('/content/ig', '/content/yt', '/content/tt'):
            k = path[-2:]; at = args.get('at')
            if k == 'yt' and YTBAD: it['yt'] = {'status': 'error', 'error': YTBAD['error']}; return J(r, {'ok': False, 'manual': True, 'error': YTBAD['error']})
            it[k] = {'status': 'scheduled' if at else 'processing' if k == 'tt' else 'published', 'at': at or '2026-12-25T09:00:00Z', 'permalink': '' if at or k == 'tt' else 'https://example.com/' + k}
            return J(r, {'ok': True, 'status': it[k]['status'], 'at': it[k]['at'], 'permalink': it[k]['permalink']})
        if path == '/connect': return J(r, {'ok': False, 'error': 'YouTube is not switched on yet: YT_CLIENT_ID and YT_CLIENT_SECRET are missing in the Supabase secrets.'})
        return J(r, {'ok': True})
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, w=390, h=844):
    c = mkctx(br, w, h, True); pg = c.new_page(); watch(pg, 'r9132-' + tag); pg.route(SB + '/**', sb)
    pg.goto(BASE + '/version.json'); pg.evaluate(OLD); pg.evaluate(OWNER); pg.goto(APP + '#smm'); pg.wait_for_selector('[data-lc179]', timeout=20000); pg.wait_for_timeout(700); pg.evaluate(CLOSE); return c, pg
def last(n):
    x = [c[1] for c in CALLS if c[0] == n]; return x[-1] if x else None
miss = lambda pg: pg.evaluate("(document.querySelector('[data-lc179-miss]') || {}).textContent || ''")
note = lambda pg, c: pg.evaluate("[...document.querySelectorAll('.lc179-ch[data-c=\"%s\"] > .lc179-note:not(.is-calm)')].map(n => n.textContent).join(' ')" % c)
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------- A: nothing connected ----------
    c, pg = fresh(br, 'none')
    out('A1 nothing connected [three channels, all off, three Connect buttons, the button waits]', pg.evaluate("[document.querySelectorAll('.lc179-ch').length, document.querySelectorAll('.lc179-ch.is-off').length, document.querySelectorAll('[data-lc179-go]').length, document.querySelector('[data-lc179-send]').disabled]"))
    out('A2 first thing to do', miss(pg))
    pg.click('[data-lc179-go]'); pg.wait_for_timeout(900)
    out('A3 Connect opens the accounts [YouTube with its terms, Google privacy, how to stop]', pg.evaluate("[!!document.querySelector('[data-lc122-connect=youtube]'), ...['youtube.com/t/terms', 'policies.google.com/privacy', 'myaccount.google.com/permissions'].map(x => !!document.querySelector('.lc122-acc a[href*=\"' + x + '\"]'))]"))
    pg.click('[data-lc122-connect=youtube]'); pg.wait_for_timeout(900)
    out('A4 not switched on yet: it says why', pg.evaluate("/YT_CLIENT_ID/.test((document.querySelector('.toast, #toast, [data-toast]') || document.body).textContent)"))
    c.close()
    # ---------- B: the video ----------
    ACC[:] = [IGA, YTA, TTA]; TT.update(TTDIRECT)
    c, pg = fresh(br, 'video'); pg.wait_for_timeout(600)
    pg.set_input_files('#lc179-file', files=[{'name': 'a.txt', 'mimeType': 'text/plain', 'buffer': b'x'}]); pg.wait_for_timeout(300)
    out('B1 a text file is refused [still nothing chosen]', pg.evaluate("!!document.querySelector('.lc179-drop')"))
    pg.evaluate("LC179._t.take(new File([new ArrayBuffer(51 * 1048576)], 'big.mp4', { type: 'video/mp4' }))"); pg.wait_for_timeout(300)
    out('B2 over 50 MB is refused', pg.evaluate("!!document.querySelector('.lc179-drop')"))
    with pg.expect_file_chooser() as fc: pg.click('.lc179-drop')
    pg.evaluate("LC179._t.set(null, LC179._t.info())"); pg.wait_for_timeout(200); fc.value.set_files(FIX + '/reel.webm'); pg.wait_for_timeout(900)
    out('B2b the page is drawn again while the phone shows its own picker: the video still arrives', pg.evaluate("!!document.querySelector('.lc179-vid video')"))
    pg.set_input_files('#lc179-file', FIX + '/reel.webm'); pg.wait_for_timeout(1200)
    out('B3 a standing WebM [preview, size on screen]', pg.evaluate("[!!document.querySelector('.lc179-vid video[controls]'), /WebM/.test(document.querySelector('.lc179-vid small').textContent), /180 × 320/.test(document.querySelector('.lc179-vid small').textContent)]"))
    pg.fill('[data-lc179-in=caption]', 'Stop taking on f7.\nWhy? Comment SHIELD.'); pg.wait_for_timeout(150)
    out('B4 WebM and Instagram [the note, the button waits for it]', [note(pg, 'ig'), miss(pg)])
    pg.set_input_files('#lc179-file', FIX + '/wide.webm'); pg.wait_for_timeout(1200)
    out('B5 lying down [YouTube says it is no Short]', note(pg, 'yt'))
    # ---------- C: TikTok's rules ----------
    pg.set_input_files('#lc179-file', FIX + '/reel.mp4'); pg.wait_for_timeout(1200)
    if not pg.evaluate("document.querySelector('[data-lc179-ch=tt]').checked"): pg.click('.lc179-ch[data-c=tt] .lc179-sw'); pg.wait_for_timeout(300)
    out('C1 TikTok [the account name, nobody chosen, comment / duet / stitch off, duet greyed]', pg.evaluate("[/Posting to\\s*Kyenzo/.test(document.querySelector('.lc179-to').textContent), document.querySelector('[data-lc179-ttp]').value, ['comment', 'duet', 'stitch'].map(k => document.querySelector('[data-lc179-tt=' + k + ']').checked), document.querySelector('[data-lc179-tt=duet]').disabled]"))
    out('C2 it waits for who can see it', miss(pg))
    pg.select_option('[data-lc179-ttp]', 'SELF_ONLY'); pg.wait_for_timeout(100)
    out('C3 then for the music sentence', miss(pg))
    pg.click('[data-lc179-tt=promo]'); pg.wait_for_timeout(200)
    out('C4 advertising asks which kind', [miss(pg), pg.evaluate("/Choose at least one/.test(document.querySelector('.lc179-promo').textContent)")])
    pg.click('[data-lc179-tt=paid]'); pg.wait_for_timeout(250)
    out('C5 a paid partnership [the label, "Only me" gone and closed, the second policy in the sentence]', pg.evaluate("[/Paid partnership/.test(document.querySelector('.lc179-promo').textContent), document.querySelector('[data-lc179-ttp]').value, document.querySelector('[data-lc179-ttp] option[value=SELF_ONLY]').disabled, !!document.querySelector('.lc179-tt a[href*=bc-policy]')]"))
    pg.click('[data-lc179-tt=paid]'); pg.wait_for_timeout(200); pg.click('[data-lc179-tt=own]'); pg.wait_for_timeout(200)
    out('C6 your own brand [its label]', pg.evaluate("/Promotional content/.test(document.querySelector('.lc179-promo').textContent)"))
    pg.select_option('[data-lc179-ttp]', 'PUBLIC_TO_EVERYONE'); pg.click('[data-lc179-tt=comment]'); pg.click('[data-lc179-tt=music]'); pg.wait_for_timeout(200)
    out('C7 everything answered [nothing left, the button]', [miss(pg), pg.evaluate("document.querySelector('[data-lc179-send]').disabled"), pg.evaluate("document.querySelector('[data-lc179-send]').textContent")])
    # ---------- D: posting, YouTube says no ----------
    YTBAD['error'] = 'The daily limit of YouTube is reached: try again tomorrow.'; del CALLS[:]
    pg.evaluate("(() => { const s = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (b) { if (b && b.size) window.__put = b.size; return s.apply(this, arguments); }; })()")
    pg.fill('[data-lc179-in=title]', 'Stop taking on f7'); pg.click('[data-lc179-send]'); pg.wait_for_selector('.lc179-res', timeout=15000); pg.wait_for_timeout(400)
    up = last('put') or {}; sv = (last('smm_content_save') or {}).get('p_item') or {}
    out('D1 the video went to the signed place [address, all bytes, type]', [up.get('path', '').startswith('/storage/v1/object/upload/sign/creator-content/ws/'), pg.evaluate("window.__put") == _os.path.getsize(FIX + '/reel.mp4'), up.get('type')])
    out('D2 the post is kept [title, text, the file]', [sv.get('title'), 'SHIELD' in (sv.get('caption') or ''), (sv.get('video_path') or '').endswith('/a.mp4')])
    yb, tb = last('fn:/content/yt') or {}, last('fn:/content/tt') or {}
    out('D3 each channel its own choices [Instagram id, YouTube title / who / children, TikTok direct + choices]', [bool((last('fn:/content/ig') or {}).get('id')), yb.get('title'), yb.get('privacy'), yb.get('kids'), tb.get('mode'), (tb.get('opts') or {}).get('privacy'), (tb.get('opts') or {}).get('comment'), (tb.get('opts') or {}).get('duet'), (tb.get('opts') or {}).get('own')])
    out('D4 the result [two worked, one says why, with the way by hand]', pg.evaluate("[document.querySelectorAll('.lc179-res .is-ok').length, [...document.querySelectorAll('.lc179-res .is-bad')].map(x => /daily limit/.test(x.textContent)), !!document.querySelector('.lc179-res [data-lc179-copy=yt]'), document.querySelector('.lc179-c h2').textContent]"))
    out('D5 in the list [under Coming up, the refused channel with its reason]', pg.evaluate("[document.querySelector('.lc179-h').textContent.trim(), /daily limit/.test(document.querySelector('[data-lc179-i]').textContent)]"))
    # ---------- E: again, on the one that failed, at a time ----------
    YTBAD.clear(); del CALLS[:]
    pg.click('[data-lc179-new]'); pg.wait_for_timeout(200); pg.click('[data-lc179-again]'); pg.wait_for_timeout(500)
    out('E1 only what is left can be switched on [ig, yt, tt]', pg.evaluate("['ig', 'yt', 'tt'].map(k => { const i = document.querySelector('[data-lc179-ch=' + k + ']'); return [i.checked, i.disabled]; })"))
    pg.click('[data-lc179-when][value=at]'); pg.wait_for_timeout(200)
    out('E2 YouTube keeps the time itself [no choice of who, the line]', pg.evaluate("[!document.querySelector('[data-lc179-ytp]'), /at your time, by itself/.test(document.querySelector('.lc179-ch[data-c=yt]').textContent)]"))
    pg.evaluate("(() => { const i = document.querySelector('[data-lc179-at]'); i.value = '2020-01-01T10:00'; i.dispatchEvent(new Event('input', { bubbles: true })); })()"); pg.wait_for_timeout(100)
    out('E3 a time that is gone is refused', miss(pg))
    pg.evaluate("(() => { const i = document.querySelector('[data-lc179-at]'), d = new Date(Date.now() + 864e5), z = n => String(n).padStart(2, '0'); i.value = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T18:00'; i.dispatchEvent(new Event('input', { bubbles: true })); })()"); pg.wait_for_timeout(100)
    pg.click('[data-lc179-send]'); pg.wait_for_selector('.lc179-res', timeout=15000)
    yb = last('fn:/content/yt') or {}
    out('E4 planned on YouTube only [no second upload, no second save, a time in the world clock, the words]', [last('put') is None, last('smm_content_save') is None, bool(_re.match(r'^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$', yb.get('at') or '')), last('fn:/content/ig') is None, pg.evaluate("[document.querySelector('.lc179-c h2').textContent, /Planned for/.test(document.querySelector('.lc179-res').textContent)]")])
    # ---------- F: the list ----------
    ITEMS[:] = [{'id': 'q1', 'title': 'Vienna trap', 'caption': 'The trap every 1200 falls for', 'video_url': 'https://x.test/v.mp4', 'created_at': '2026-12-20T08:00:00Z', 'ig': {'status': 'scheduled', 'at': '2030-01-01T10:00:00Z'}, 'tt': {}, 'yt': {'status': 'scheduled', 'video_id': 'abc', 'at': '2030-01-01T10:00:00Z'}},
                {'id': 'q2', 'title': 'Old one', 'caption': '', 'created_at': '2026-12-10T08:00:00Z', 'ig': {'status': 'published', 'permalink': 'https://example.com/p'}, 'tt': {'status': 'manual'}, 'yt': {'status': 'manual'}}, {'id': 'q3', 'title': 'An idea', 'caption': 'text', 'created_at': '2026-12-09T08:00:00Z', 'ig': {}, 'tt': {}, 'yt': {}}]
    pg.evaluate("document.querySelector('[data-lc122-tab=leads]').click()"); pg.wait_for_timeout(400); pg.evaluate("document.querySelector('[data-lc122-tab=content]').click()"); pg.wait_for_timeout(900)
    out('F1 the list in three parts', pg.evaluate("[...document.querySelectorAll('.lc179-h')].map(h => h.textContent.trim())"))
    out('F2 a planned one [Cancel on Instagram, YouTube Studio for YouTube]', pg.evaluate("[!!document.querySelector('[data-lc179-i=q1] [data-lc179-mark=\"ig|idle\"]'), !!document.querySelector('[data-lc179-i=q1] a[href=\"https://studio.youtube.com/video/abc/edit\"]')]"))
    pg.click('[data-lc179-i=q1] [data-lc179-mark="ig|idle"]'); pg.wait_for_timeout(600)
    out('F3 cancelled [the server knows]', [(last('smm_content_mark') or {}).get('p_channel'), (last('smm_content_mark') or {}).get('p_status')])
    pg.click('[data-lc179-i=q3] [data-lc179-mark="tt|manual"]'); pg.wait_for_timeout(600)
    out('F4 "I posted it" moves it to Posted', pg.evaluate("[...document.querySelectorAll('.lc179-h')].map(h => h.textContent.trim())"))
    out('F5 no sideways scroll on a phone', pg.evaluate(OVER))
    pg.screenshot(path=SHOTS + '/r9132-content.png', full_page=True)
    c.close()
    # ---------- Y: before Google has checked the app, YouTube keeps every video private: said beforehand, off by itself, no planning ----------
    ITEMS[:] = [{'id': 'p1', 'title': 'Up as private', 'caption': 't', 'created_at': '2026-12-20T08:00:00Z', 'ig': {}, 'tt': {}, 'yt': {'status': 'private', 'at': '2026-12-20T10:00:00Z', 'note': 'YouTube keeps it private until Google has checked this app, also afterwards.'}}]
    ACC[:] = [IGA, dict(YTA, stats=dict(YTA['stats'], public=False))]
    c, pg = fresh(br, 'unaudited'); pg.set_input_files('#lc179-file', FIX + '/reel.mp4'); pg.wait_for_timeout(900); pg.fill('[data-lc179-in=caption]', 'Text'); pg.wait_for_timeout(100)
    a = pg.evaluate("document.querySelector('[data-lc179-ch=yt]').checked"); pg.click('.lc179-ch[data-c=yt] .lc179-sw'); pg.wait_for_timeout(300)
    out('Y1 YouTube before the check [off by itself, the reason when you switch it on, no choice of who]', [a, 'keeps every video from it private' in note(pg, 'yt'), pg.evaluate("!document.querySelector('[data-lc179-ytp]')")])
    pg.click('[data-lc179-when][value=at]'); pg.wait_for_timeout(200)
    out('Y2 planning waits', miss(pg))
    out('Y3 in the list [private, why, the way by hand]', pg.evaluate("(() => { const t = document.querySelector('[data-lc179-i=p1]'); return [/On YouTube, private/.test(t.textContent), /until Google has checked/.test(t.textContent), !!t.querySelector('[data-lc179-copy=yt]')]; })()"))
    c.close(); ACC[:] = [IGA, YTA, TTA]
    # ---------- G: only TikTok drafts, and a video that comes from the Creator Studio ----------
    TT.clear(); ITEMS[:] = []
    c, pg = fresh(br, 'studio', 1280, 860); pg.wait_for_timeout(500)
    pg.evaluate("LC179.withBlob(new Blob([new Uint8Array(2000)], { type: 'video/mp4;codecs=avc1' }), { title: 'From the Studio', done: (p, at) => { window.__done = p } })"); pg.wait_for_timeout(700)
    out('G1 straight from the Studio [the tab, title, the file type]', pg.evaluate("[location.hash, LC179._t.draft().title, LC179._t.draft().file.type, /From the Studio/.test(document.querySelector('.lc179-vid').textContent)]"))
    out('G2 TikTok not approved for posting yet: the inbox [the words, no choices asked]', pg.evaluate("(() => { const i = document.querySelector('[data-lc179-ch=tt]'); if (!i.checked) i.click(); const t = document.querySelector('.lc179-ch[data-c=tt]').textContent; return [/TikTok inbox/.test(t), !document.querySelector('[data-lc179-ttp]')]; })()"))
    pg.click('[data-lc179-send]'); pg.wait_for_selector('.lc179-res', timeout=15000)
    out('G3 the Studio hears it [channels, TikTok as a draft]', [pg.evaluate("window.__done"), (last('fn:/content/tt') or {}).get('mode')])
    pg.evaluate("document.querySelector('[data-lc122-tab=accounts]').click()"); pg.wait_for_timeout(700)
    out('G4 YouTube on the accounts page [name, numbers, Sync, Disconnect, no form by hand]', pg.evaluate("(() => { const b = [...document.querySelectorAll('.lc122-acc')].find(x => /Lanckriet Chess/.test(x.textContent) && /subscribers/.test(x.textContent)); return [!!b, !!b.querySelector('[data-lc122-sync=youtube]'), !!b.querySelector('[data-lc122-disc=youtube]'), !document.querySelector('[data-lc122-manual=youtube]')]; })()"))
    out('Z1 one count of the opening lines [the plans page and the offer page agree, more than 1,000]', pg.evaluate("[LC145.inside().lines === LC155._t.counts().lines, LC145.inside().lines > 1000]"))
    c.close()
    # ---------- P: the page for coaches and creators (the reviewers of Meta, TikTok and Google read it too) ----------
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'r9132-creators'); pg.route(SB + '/**', lambda r: (CALLS.append([r.request.url.split('/rpc/')[-1], _json.loads(r.request.post_data or '{}')]), J(r, {'ok': True}))[1]); del CALLS[:]
    pg.goto(BASE + '/creators.html'); pg.wait_for_timeout(700)
    out('P1 the page [headline, both pictures load, privacy + terms + how to stop, no sideways scroll]', [pg.evaluate("document.querySelector('h1').textContent"), pg.evaluate("[...document.images].map(i => (i.loading = 'eager', i.naturalWidth > 0))"), pg.evaluate("['/privacy.html', '/terms.html', 'https://www.youtube.com/t/terms', 'https://policies.google.com/privacy', 'https://myaccount.google.com/permissions'].every(h => !!document.querySelector('a[href=\"' + h + '\"]'))"), pg.evaluate(OVER)])
    pg.click('form button'); pg.wait_for_timeout(150); a = pg.evaluate("document.querySelector('[data-msg]').textContent")
    pg.fill('[name=name]', 'Tom'); pg.fill('[name=email]', 'tom@example.com'); pg.fill('[name=channel]', '@tomchess'); pg.fill('[name=msg]', 'Shorts for my club'); pg.click('form button'); pg.wait_for_timeout(600)
    out('P2 a request [an empty name is asked for, what is sent, thank you]', [a, (last('lc139_club_request') or {}).get('p_club'), (last('lc139_club_request') or {}).get('p_email'), pg.evaluate("document.querySelector('[data-msg]').textContent")])
    c.close()
    br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
