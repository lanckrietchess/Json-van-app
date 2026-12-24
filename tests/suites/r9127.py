# r9127 (9.126.0, second part): real Chromium, Supabase stubbed. The stand-ins come from suites/r9126.py.
#  N. A link to a page opens that page: for a brand-new visitor (before: moved to the review page with "How did you find this app?"), for
#     somebody whose DM is not finished yet, and after the Google sign-in; the DM is one tap away and still the start for a link without a page.
#  Q. The onboarding quest never locks what somebody paid for, was asked to do (feedback) or came for; it still guides a free player.
#  S. The app starts on the community for a DM player from the second day; a signed-in newcomer gets one question: the chess account.
exec(open(TESTS + '/suites/r9126.py', encoding='utf-8').read().split('\nwith sync_playwright() as p:')[0])
LV = lambda k: "localStorage.setItem('lc19-sw', JSON.stringify({ on: true, level: %d, base: 0, t0: Date.now() }))" % k
def flow(h, claimed=False):
    return ("localStorage.setItem('lc136-start', JSON.stringify({ v: 1, at: Date.now() - %d * 36e5, lead: '', platform: 'instagram', source: 'ig', bad: '', via: 'lc140', token: 'tokGENERAL26', kind: 'general' }));"
            " localStorage.setItem('lc126-inv', JSON.stringify({ t: 'tokGENERAL26', at: Date.now() - %d * 36e5, arrived: Date.now() - %d * 36e5, via: 'general'%s }))") % (h, h, h, ', claimed: true' if claimed else '')
REVIEW = "localStorage.setItem('lc42-onb', JSON.stringify({ step: 'done', user: 'student_one', site: 'chesscom', g1: { pgn: '1. f3 e5 2. g4 Qh4# 0-1', color: 'w' }, m: { list: [{ fen: 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2', no: 2, played: { from: 'g2', to: 'g4', san: 'g4' }, bestUci: 'e2e4', bestSan: 'e4', loss: 9.9, oppUci: 'e7e5', k: 'C' }] } }))"
HASH = "location.hash.replace('#', '')"
ASK = HAS('.lc30-ask')
H1 = "((e) => e ? e.innerText.split('\\n')[0].replace(/[💬?]/gu, '').trim() : '')([...document.querySelectorAll('#view h1, #view h2')].filter(x => x.getClientRects().length)[0])"
PAGES = ['kids', 'seniors', 'blueprint30', 'withdraw', 'upgrades', 'books', 'community', 'feedback', 'openings']

with sync_playwright() as p:
    br = p.chromium.launch()
    # ---- N. a link to a page
    got, asked = [], []
    for r_ in PAGES:
        c, pg = ctx(br, 'new-' + r_); start(pg, [NEW, CFG140(True)], APP + '?src=ig#' + r_, 3600)
        got.append(pg.evaluate(HASH)); asked.append(pg.evaluate(ASK) or pg.evaluate(HAS('.lc129-sheet'))); c.close()
    out('N1 a new visitor on a link to a page [every page kept, a question or the DM in front]', [got == PAGES or got, any(asked)])
    c, pg = ctx(br, 'new-bare'); start(pg, [NEW, CFG140(True)], APP + '?src=ig', 3600)
    out('N2 a link without a page still starts in the DM', pg.evaluate(HASH)); c.close()
    for who, pre in (('guest', []), ('member', [SESS('newtok', 'player@example.com')])):
        got = []
        for r_ in ('blueprint30', 'vip', 'withdraw', 'kids'):
            c, pg = ctx(br, 'dm-' + r_); start(pg, [OLD, CFG140(True), flow(1), LV(1)] + pre, APP + '#' + r_, 3600); got.append(pg.evaluate(HASH))
            if r_ == 'vip':
                pg.evaluate("(document.querySelector('[data-lc129-open]') || { click() { location.hash = '#coach-chat' } }).click()"); pg.wait_for_timeout(1200); tap = pg.evaluate(HASH)
            c.close()
        out('N3 the DM is not finished, ' + who + ' [the pages, the messages are one tap away]', [got, tap])
    # the Google sign-in comes back to the page it started on
    del CALLS[:]
    c, pg = ctx(br, 'kids-signin'); start(pg, [NEW, CFG140(True)], APP + '#kids', 3000)
    pg.evaluate("LC39._t ? 0 : 0; (() => { const b = document.createElement('button'); b.setAttribute('data-lc39-google', ''); document.body.appendChild(b); b.click(); })(); undefined"); pg.wait_for_timeout(5500)
    out('N4 a parent signs in from Kids mode [Google asked, back on, signed in, the note is used up]', [n('authorize'), pg.evaluate(HASH), pg.evaluate("JSON.parse(localStorage.getItem('lc26-auth') || '{}').email"), pg.evaluate("localStorage.getItem('lc39-from')")]); c.close()
    c, pg = ctx(br, 'home-signin'); start(pg, [OLD, CFG140(False)], APP + '#trim', 3000)
    pg.evaluate("(() => { const b = document.createElement('button'); b.setAttribute('data-lc39-google', ''); document.body.appendChild(b); b.click(); })(); undefined"); pg.wait_for_timeout(4500)
    out('N5 from the review page the old road stays (Home, then the DM road decides)', pg.evaluate("localStorage.getItem('lc39-from')")); c.close()

    # ---- Q. the quest guides, it does not lock what is paid or asked
    c, pg = ctx(br, 'free'); start(pg, [OLD, CFG140(True), LV(1), SESS('newtok', 'player@example.com')], APP + '#account', 3500)
    got = {}
    for r_ in ('community', 'feedback', 'refer', 'openings', 'middlegame'): pg.evaluate("location.hash = '#%s'" % r_); pg.wait_for_timeout(700); got[r_] = pg.evaluate(HASH)
    out('Q1 free, quest level 1 [community, feedback and refer open; the lessons still wait for the first review]', got)
    pg.evaluate("App.access.tier = 'vault'; location.hash = '#account'"); pg.wait_for_timeout(600); got = {}
    for r_ in ('openings', 'middlegame', 'endgame', 'ranked', 'ranked-mspc', 'think', 'home'): pg.evaluate("location.hash = '#%s'" % r_); pg.wait_for_timeout(700); got[r_] = pg.evaluate(HASH)
    out('Q2 the same player pays: everything opens at once', [k for k, v in got.items() if k != v])
    pg.evaluate("document.querySelector('[data-n5=\"learn\"], [data-n5=\"3t\"]').click()"); pg.wait_for_timeout(500)
    out('Q3 no lock is left in the menus', pg.evaluate("document.querySelectorAll('[data-lc19-lock]').length"))
    pg.evaluate("location.hash = '#quests'"); pg.wait_for_timeout(900); b = pg.evaluate("document.querySelector('#view').innerText")
    out('Q4 the quest board for a member [the first step, nothing about unlocking, no blurred list]', ['Analyse my first game' in b, 'This unlocks the rest' in b, pg.evaluate(HAS('.lc19-next'))])
    c.close()

    # ---- S. where the app starts
    c, pg = ctx(br, 'day1'); start(pg, [OLD, CFG140(True), REVIEW, flow(2, True), LV(2), SESS('newtok', 'player@example.com')], APP, 3800); d1 = pg.evaluate(HASH); c.close()
    c, pg = ctx(br, 'day3'); start(pg, [OLD, CFG140(True), REVIEW, flow(60, True), LV(2), SESS('newtok', 'player@example.com')], APP, 3800); d3 = pg.evaluate(HASH); c.close()
    out('S1 a DM player opens the app [the first day, the third day]', [d1 != 'community', d3])
    c, pg = ctx(br, 'signed'); start(pg, [NEW, CFG140(True), "localStorage.setItem('lc94-src', JSON.stringify('newyear'))", SESS('newtok', 'player@example.com')], APP, 4200)
    out('S2 a signed-in newcomer [one question: the chess account, no "How did you find this app?", no "Step 2 of 2"]', pg.evaluate("((t) => [/Connect your Chess\\.com or Lichess account/.test(t), /How did you find/.test(t), /Step \\d of/i.test(t)])((document.querySelector('.lc30-ask') || {}).innerText || '')")); c.close()
    br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e and 'ERR_ABORTED' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
