# lc113 (9.85.0): DM sales and the owner's Instagram / TikTok. (1) LC113: what a buyer does not see (Pro / VIP: no Sprint, upgrade
# or book offers; e-book: no book offer), the return from a DM checkout (?paid=dm&tier=…: welcome sheet, address cleaned, LC88 step
# "Finish your Pro: sign in"), the owner page #dm-sales (links with the tracked /buy/ address, sales per tier, recent buyers with
# "signed in"). (2) buy.html: logs the click (lc113_dm_open) and opens the Stripe link the database gives, or the fallback.
# (3) LC114: #my-socials (accounts, posts with views, the queue form -> social_queue_add, a winner rule waiting for the OK,
# Connect -> the social function's exact error). Real Chromium, 390x844; Supabase and Stripe stubbed.
import json as _json
APP = 'http://127.0.0.1:8765/app.html'
SB = 'https://wllljllajadiwjdsageu.supabase.co'
OVER = "Math.max(0, document.documentElement.scrollWidth - innerWidth)"
OLD = "localStorage.setItem('lc90-seen', JSON.stringify(Date.now())); localStorage.setItem('lc34-first', JSON.stringify(Date.now() - 20 * 864e5)); localStorage.setItem('lc19-sw', JSON.stringify({ on: false, level: 3, done: Date.now() }))"
OWNER = "localStorage.setItem('lc26-auth', JSON.stringify({ access_token: 'x', refresh_token: '', exp: Date.now() + 36e5, email: 'lanckrietchess@gmail.com' }))"
REPORT = {'ok': True, 'days': 90,
  'links': [{'tier': 'pro', 'label': 'Pro yearly', 'url': 'https://buy.stripe.com/eVqcN54TD6DW2kMaTB28809', 'price_cents': 19950, 'active': True, 'clicks': 12, 'people': 9},
            {'tier': 'vip', 'label': 'VIP yearly', 'url': 'https://buy.stripe.com/14AeVd85Pfas2kMaTB2880a', 'price_cents': 29950, 'active': True, 'clicks': 4, 'people': 3},
            {'tier': 'ebook', 'label': 'The 2000+ Blueprint', 'url': 'https://buy.stripe.com/9B66oH2LvfasaRid1J2880b', 'price_cents': 999, 'active': True, 'clicks': 7, 'people': 7}],
  'tiers': {'pro': {'sales': 2, 'dm': 2, 'revenue_cents': 39900}, 'vip': {'sales': 0, 'dm': 0, 'revenue_cents': 0}, 'ebook': {'sales': 1, 'dm': 1, 'revenue_cents': 999}},
  'recent': [{'session': 'cs_1', 'email': 'a@gmail.com', 'tier': 'pro', 'amount_cents': 19950, 'status': 'done', 'source': 'dm', 'at': '2026-11-28T10:00:00Z', 'signed_in': True},
             {'session': 'cs_2', 'email': 'b@gmail.com', 'tier': 'ebook', 'amount_cents': 999, 'status': 'done', 'source': 'dm', 'at': '2026-11-28T11:00:00Z', 'signed_in': False}]}
STATE = {'ok': True,
  'accounts': [{'platform': 'tiktok', 'username': 'lanckrietchess', 'expires_at': '2026-11-29T10:00:00Z', 'error': None}],
  'posts': [{'platform': 'tiktok', 'post_id': 'v1', 'caption': 'The fork nobody sees', 'permalink': 'https://www.tiktok.com/@x/video/v1', 'posted_at': '2026-11-27T18:00:00Z', 'views': 15300, 'likes': 900, 'comments': 40, 'shares': 12, 'content_id': None},
            {'platform': 'tiktok', 'post_id': 'v2', 'caption': 'Hope chess', 'permalink': '', 'posted_at': '2026-11-27T19:00:00Z', 'views': 2100, 'likes': 80, 'comments': 3, 'shares': 1, 'content_id': 'clip-2'}],
  'queue': [{'id': 'q1', 'platform': 'instagram', 'content_id': 'clip-2', 'caption': 'x', 'scheduled_at': '2026-11-29T09:00:00Z', 'batch': 'Dec 1', 'status': 'failed', 'result': {'error': 'Instagram is not connected'}}],
  'rules': [{'id': 'r1', 'name': '', 'source': 'tiktok', 'source_day': '2026-11-27', 'evaluate_at': '2026-11-28T10:00:00Z', 'target': 'instagram', 'mode': 'semi', 'status': 'needs_approval', 'winner': {'post_id': 'v1', 'views': 15300, 'caption': 'The fork nobody sees', 'content_id': None}}],
  'library': [{'id': 'clip-1', 'title': 'Fork reel', 'fmt': 'reel'}, {'id': 'clip-2', 'title': 'Hope chess reel', 'fmt': 'reel'}]}
CALLS = []
def sb(r):
    u = r.request.url
    body = r.request.post_data or ''
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        CALLS.append([fn, _json.loads(body or '{}')])
        if fn == 'lc113_dm_report': return r.fulfill(status=200, content_type='application/json', body=_json.dumps(REPORT))
        if fn == 'social_state': return r.fulfill(status=200, content_type='application/json', body=_json.dumps(STATE))
        if fn == 'social_queue_add': return r.fulfill(status=200, content_type='application/json', body='{"ok":true,"id":"q2"}')
        if fn == 'social_rule_approve': return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"pick_a_clip"}')
        if fn == 'lc113_dm_open': return r.fulfill(status=200, content_type='application/json', body='{"ok":true,"url":"https://buy.stripe.com/test123"}')
    if '/functions/v1/social/' in u:
        CALLS.append(['fn:' + u.split('/functions/v1/social')[1], _json.loads(body or '{}')])
        return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"IG_APP_ID is not set (Supabase > Edge Functions > Secrets)"}')
    return r.fulfill(status=200, content_type='application/json', body='{"ok":false,"error":"stub"}')
def fresh(br, tag, url, pre=''):
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'lc113-' + tag)
    pg.route(SB + '/**', sb)
    pg.goto('http://127.0.0.1:8765/version.json')
    pg.evaluate(OLD)
    if pre: pg.evaluate(pre)
    pg.goto(url); pg.wait_for_timeout(2800)
    return c, pg
with sync_playwright() as p:
    br = p.chromium.launch()
    c, pg = fresh(br, 'buyer', APP + '?paid=dm&tier=pro&session_id=cs_test_1#home')
    out('pure [skips: free, Pro member, pending Pro, pending VIP, pending e-book, e-book owner]', pg.evaluate("""(() => { const s = LC113._t.skips;
      return [s({ tier: 'free' }), s({ tier: 'pro' }), s({ tier: 'free', pending: { tier: 'pro' } }), s({ tier: 'free', pending: { tier: 'vip' } }), s({ tier: 'free', pending: { tier: 'ebook' } }), s({ tier: 'free', ebook: true })]; })()"""))
    out('DM return [sheet title, sign-in button, address cleaned, kept on the device]', pg.evaluate("""[(document.querySelector('.sheet-wrap h2, .sheet-wrap .sheet-title') || {}).textContent || '', !!document.querySelector('[data-lc113-signin]'), location.search, (JSON.parse(localStorage.getItem('lc113-paid') || '{}')).tier]"""))
    pg.evaluate("document.querySelectorAll('.sheet-wrap [data-close]').forEach(b => b.click())"); pg.wait_for_timeout(400)
    out('buyer onboarding [no Sprint, no upgrade, no book, guide step]', pg.evaluate("""[window.__lcSkip('sprint'), window.__lcSkip('upgrade'), window.__lcSkip('book'), (LC113.guide() || {}).sig, /Finish your Pro: sign in/.test((LC113.guide() || {}).html || '')]"""))
    c.close()
    c, pg = fresh(br, 'ebook', APP + '?paid=dm&tier=ebook&session_id=cs_test_2#home')
    out('e-book buyer [sheet title, book step hidden, Sprint stays]', pg.evaluate("""[(document.querySelector('.sheet-wrap h2, .sheet-wrap .sheet-title') || {}).textContent || '', window.__lcSkip('book'), window.__lcSkip('sprint')]"""))
    c.close()
    c, pg = fresh(br, 'owner', APP + '#dm-sales', OWNER); pg.wait_for_timeout(800)
    out('owner DM page [links, DM link, Stripe address, sales rows, buyers, signed in / not yet, overflow]', pg.evaluate("""[document.querySelectorAll('.lc113-link').length, (document.querySelector('[data-lc113-copy]') || {}).getAttribute && document.querySelector('[data-lc113-copy]').getAttribute('data-lc113-copy'),
      document.querySelectorAll('[data-lc113-copy]')[1].getAttribute('data-lc113-copy'), document.querySelectorAll('.lc113-card')[2].querySelectorAll('tbody tr').length, document.querySelectorAll('[data-lc113-move]').length,
      [...document.querySelectorAll('.lc113-yes, .lc113-no')].map(x => x.textContent.trim()), %s]""" % OVER))
    pg.evaluate("location.hash = '#my-socials'"); pg.wait_for_timeout(1500)
    out('owner socials [accounts, connected, posts, views, queue error, rule waiting, clip picker, overflow]', pg.evaluate("""[document.querySelectorAll('.lc114-acc').length, (document.querySelector('.lc114-ok') || {}).textContent || '', document.querySelectorAll('.lc114-tbl')[0].querySelectorAll('tbody tr').length,
      document.querySelectorAll('.lc114-tbl')[0].querySelector('tbody tr td:nth-child(4)').textContent, (document.querySelector('.lc114-tbl .lc114-err') || {}).textContent || '', !!document.querySelector('[data-lc114-approve="r1"]'), !!document.querySelector('[data-lc114-aclip="r1"]'), %s]""" % OVER))
    del CALLS[:]
    pg.evaluate("""(() => { const f = document.querySelector('[data-lc114-qform]'); f.platform.value = 'tiktok'; f.content.value = 'clip-1'; f.caption.value = 'Fork reel'; f.batch.value = 'Dec 1'; f.at.value = '2026-12-01T18:00'; f.querySelector('button[type=submit]').click(); })()"""); pg.wait_for_timeout(900)
    q = [x for x in CALLS if x[0] == 'social_queue_add']
    out('queue form [rpc, platform, clip, caption, batch, iso time]', [len(q)] + ([q[0][1]['p_platform'], q[0][1]['p_content'], q[0][1]['p_caption'], q[0][1]['p_batch'], q[0][1]['p_at'].endswith('Z')] if q else []))
    del CALLS[:]
    pg.click('[data-lc114-approve="r1"]'); pg.wait_for_timeout(900)
    out('winner OK without a clip [rpc, toast]', [[x[0] for x in CALLS if x[0].startswith('social_rule')], pg.evaluate("/pick which clip the winner is/.test(document.body.innerText)")])
    del CALLS[:]
    pg.click('[data-lc114-connect="instagram"]'); pg.wait_for_timeout(900)
    out('Connect [function route, platform, exact error shown]', [[x[0] for x in CALLS if x[0].startswith('fn:')], [x[1].get('platform') for x in CALLS if x[0].startswith('fn:')], pg.evaluate("/IG_APP_ID is not set/.test(document.body.innerText)")])
    out('embedded [lc113 / lc114 / lc88 / lc106 equal their files, init + afterRender wired, build]', pg.evaluate("""(async () => { const html = await (await fetch('app.html')).text(); const same = async n => { const src = (await (await fetch(n + '.js')).text()).trim(), a = html.indexOf('/*@@module ' + n + '*/'), b = html.indexOf('/*@@end ' + n + '*/') + ('/*@@end ' + n + '*/').length; return html.slice(a, b) === src };
      return [await same('lc113'), await same('lc114'), await same('lc88'), await same('lc106'), /LC114\\.init\\(\\)/.test(html) && /LC114\\.afterRender\\(route\\)/.test(html), (html.match(/CONFIG=\\{version:"([^"]+)"/) || [])[1]]; })()"""))
    c.close()
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'lc113-buy'); pg.route(SB + '/**', sb)
    pg.route('https://buy.stripe.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<p>stripe</p>'))
    del CALLS[:]
    pg.goto('http://127.0.0.1:8765/buy.html?tier=pro&src=ig&email=Kyenzo@Gmail.com'); pg.wait_for_timeout(1500)
    out('the Pro link (9.129.0) [logged, the page with the first month, the source kept]', [CALLS[0][0], CALLS[0][1].get('p_tier'), CALLS[0][1].get('p_src'), pg.evaluate("[location.pathname, location.hash]"), pg.evaluate("localStorage.getItem('lc94-src')")])
    del CALLS[:]
    pg.goto('http://127.0.0.1:8765/buy.html?tier=pro&plan=year&src=ig&email=Kyenzo@Gmail.com'); pg.wait_for_timeout(1500)
    out('buy page [logged click, tier, src, went to Stripe with the e-mail]', [[x[0] for x in CALLS], [x[1].get('p_tier') for x in CALLS], [x[1].get('p_src') for x in CALLS], pg.url])
    c.close(); br.close()
print('ERRORS', len([e for e in errs if 'Failed to load resource' not in e]))
for e in errs:
    if 'Failed to load resource' not in e: print(e)
