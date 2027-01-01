# r9149 (9.142.0, LC208): the Skills tab of the Creator Studio, the skill check on a real take, and the shared library through the account. Real Chromium, a fake camera, Supabase is a stand-in (the one of r9114).
#  A. Skills: twelve skills, this week's first, the playbook is a real PDF, practised today. B. a take with captions: the line in "Keep this take?", the table, a video after the cuts.
#  C. the shared hooks: their kind, why they work, one kind at a time, flop / fine / viral goes to the server; the Content Bot never opens with a last sentence. D. a partner gets the same. E. on a phone.
import re
SRC = open(REPO + '/tests/suites/r9114.py', encoding='utf-8').read(); exec(SRC[:SRC.index('\nwith sync_playwright() as p:')].replace("'r9114-'", "'r9149-'"))
_sb49 = sb; LIB = _json.load(open(REPO + '/data/studio-library.json', encoding='utf-8')); WHO = {'partner': None}
ITEMS = [{'id': '00000000-0000-0000-0000-%012d' % (i + 1000 * k), 'lib': lib, 'sort': i + 1, 'data': x, 'updated_at': '2027-01-01T20:00:00Z', 'stats': {'used': 0, 'flop': 0, 'fine': 0, 'viral': 0, 'pending': 0}, 'notes': [], 'mine_open': []}
         for k, lib in enumerate(('hooks', 'titles', 'scripts', 'ideas', 'challenges')) for i, x in enumerate(LIB[lib])]
def sb(r):
    u = r.request.url
    if '/rest/v1/rpc/' in u:
        fn = u.split('/rest/v1/rpc/')[1].split('?')[0]
        if fn in ('lc208_library', 'lc208_report', 'lc208_outcome'):
            a = _json.loads(r.request.post_data or '{}'); CALLS.append([fn, a, (r.request.headers.get('authorization') or '')[:7]])
            return J(r, {'ok': True, 'items': ITEMS} if fn == 'lc208_library' else {'ok': True, 'report_id': 'r1'})
        if fn == 'lc151_me' and WHO['partner']: return J(r, {'ok': True, 'partner': WHO['partner'], 'student_of': None})
    return _sb49(r)
T_ = "LanckrietStudio._t.Takes"
CAPS = "[{s:.3,e:2.9,t:'You can sacrifice a piece without calculating.'},{s:3.1,e:7,t:'Count the pieces that are still sleeping on his side of the board.'},{s:7.2,e:12,t:'Here all of them are at home and mine are all in the game so I give the rook.'},{s:12.5,e:16,t:'Follow if you would rather understand one move than memorise ten.'}]"
def tab(pg, id): st(pg, "const b = Array.from(R.querySelectorAll('button')).filter(x => x.getAttribute('data-lib') === '%s')[0]; b.click(); return 1" % id); pg.wait_for_timeout(700)
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    c, pg = page(br, 'studio', APP + '#studio', OWNER + "; localStorage.setItem('lc79-nle', JSON.stringify({autoCaps: false, autoSil: false, silMin: 4, cutMin: 4}))", 1440, 900, True)
    pg.wait_for_function("!!(" + _SR + ")", timeout=40000); pg.wait_for_timeout(3000); pg.evaluate(CLOSE)
    # ================= A. the Skills tab =================
    print('tabs', st(pg, "return Array.from(R.querySelectorAll('button[data-lib]')).map(b => b.getAttribute('data-lib') + ':' + b.textContent.trim()).join(', ')"))
    tab(pg, 'skills'); pg.wait_for_timeout(900)
    out('A1 twelve skills, the ones of this week first, and nothing to check yet [skills, the first three, the words]', [st(pg, "return R.querySelectorAll('[data-k8-id]').length"), st(pg, "return Array.from(R.querySelectorAll('[data-k8-id] summary span:first-child')).slice(0, 3).map(x => x.textContent).join(' / ')"), 'Record a take first' in st(pg, "return R.querySelector('[data-lc208]').innerText")])
    st(pg, "const d = R.querySelector('[data-k8-id=first]'); d.open = true; return 1"); pg.wait_for_timeout(200); t = st(pg, "return R.querySelector('[data-k8-id=first]').innerText")
    out('A2 a skill says what, why, what to do, ten minutes and when you have it', [all(x in t for x in ('Why', 'Do this', 'Ten minutes', 'You have it when', '19.7x')), st(pg, "return R.querySelectorAll('[data-k8-id=first] li').length")])
    st(pg, "R.querySelector('[data-k8-did=first]').click(); return 1"); pg.wait_for_timeout(300); a = st(pg, "return R.querySelector('[data-k8-id=first] summary .pill').textContent + ' | ' + R.querySelector('[data-k8-did=first]').textContent + ' | ' + R.querySelector('[data-k8-did=first]').disabled")
    st(pg, "R.querySelector('[data-k8-week=\"1\"]').click(); return 1"); pg.wait_for_timeout(300); out('A3 practised today, once; and the next week brings its own skills up', [a, st(pg, "return R.querySelector('[data-k8=week] .t').textContent"), st(pg, "return R.querySelector('[data-k8-id] summary span').textContent")]); st(pg, "R.querySelector('[data-k8-week=\"-1\"]').click(); return 1")
    h = st(pg, "return R.querySelector('[data-lc208-pdf]').getAttribute('href')"); r = pg.evaluate("h => fetch(h).then(async r => [r.status, (await r.text()).slice(0, 5)])", h); out('A4 the playbook is a real PDF', [h, r]); pg.screenshot(path=SHOTS + '/r9149-skills.png')
    # ================= B. the check =================
    st(pg, "const f = R.querySelector('.lc31-fmt[data-fmt]') || document.querySelector('.lc31-fmt[data-fmt]'); if (f) f.click(); return 1"); pg.wait_for_timeout(600); st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(4500); st(pg, "R.getElementById('lc54-rec').click(); return 1"); pg.wait_for_timeout(2500)
    out('B1 a take without captions: no line, nothing invented', [st(pg, "return !!R.querySelector('#lc79-rv')"), st(pg, "return R.querySelectorAll('[data-lc208-line]').length")])
    pg.evaluate("(() => { const t = " + T_ + ".list[0]; t.captions = " + CAPS + "; t.durationMs = 16500; t.trimIn = 0; t.trimOut = 16.5; t.cuts = []; })()"); l = pg.evaluate("LC208.reviewLine(" + T_ + ".list[0])")
    out('B2 with captions the card says the facts in one line', re.sub('<[^>]+>', ' ', l)[:150]); st(pg, "R.querySelector('#lc79-rv [data-rv=send]').click(); return 1"); pg.wait_for_timeout(1000)
    tab(pg, 'hooks'); tab(pg, 'skills'); pg.wait_for_timeout(500); t = st(pg, "return R.querySelector('[data-lc208-table]').innerText"); a = st(pg, "return Array.from(R.querySelectorAll('[data-k8-src] option')).map(o => o.textContent).join(' | ')")
    out('B3 the table in the tab: the video first, then the take [5 rows, all good, the sentence]', [a[:60], st(pg, "return R.querySelectorAll('[data-lc208-table] tr').length"), st(pg, "return R.querySelectorAll('[data-lc208-table] tr[data-g=\"1\"]').length"), '7 words' in t and 'one ask (follow)' in t, 'You can sacrifice' in st(pg, "return R.querySelector('[data-k8-out]').innerText")])
    pg.evaluate("(() => { const t = " + T_ + ".list[0], p = LC79.db().list[0]; p.clips = [Object.assign({}, p.clips[0], {in: 3.05, out: 16.5})]; })()"); tab(pg, 'hooks'); tab(pg, 'skills'); pg.wait_for_timeout(500)
    out('B4 after a cut the check reads the video, not the take [the new first sentence]', st(pg, "return R.querySelector('[data-k8-out] .t').textContent")); pg.screenshot(path=SHOTS + '/r9149-check.png')
    out('B6 the tools on the left step aside while a library is open [hidden now, back after]', [pg.evaluate("getComputedStyle(document.getElementById('lc150-strip')).display"), (st(pg, "R.querySelector('.pop-head button').click(); return 1"), pg.wait_for_timeout(300), pg.evaluate("getComputedStyle(document.getElementById('lc150-strip')).display !== 'none'"))[2]]); tab(pg, 'skills'); pg.wait_for_timeout(500)
    st(pg, "const a = R.querySelector('[data-k8-skill]'); if (a) a.click(); return 1"); pg.wait_for_timeout(500); out('B5 Train it opens the skill', [st(pg, "return (R.querySelector('[data-k8-id][open] summary span') || {}).textContent")])
    # ================= C. the shared hooks =================
    tab(pg, 'hooks'); pg.wait_for_timeout(600)
    out('C1 the shared hooks are there through the account, with their kind and why [cards, the first one, signed in]', [st(pg, "return Array.from(R.querySelectorAll('.pop .lib-item .pill')).filter(x => x.textContent === 'Shared').length"), st(pg, "const i = R.querySelector('.pop .lib-item'); return Array.from(i.querySelectorAll('.t, .pill, .m')).map(x => x.textContent).join(' | ')"), [x[2] for x in CALLS if x[0] == 'lc208_library'][:1]]); pg.screenshot(path=SHOTS + '/r9149-hooks.png')
    st(pg, "const s = R.querySelector('.pop select[aria-label=Kind]'); s.value = 'Last sentence'; s.dispatchEvent(new Event('change')); return 1"); pg.wait_for_timeout(300)
    out('C2 one kind at a time', [st(pg, "return R.querySelectorAll('.pop .lib-item').length"), len([x for x in LIB['hooks'] if x['kind'] == 'Last sentence'])])
    a = st(pg, "const b = Array.from(R.querySelectorAll('.pop .lib-item button')).map(x => x.textContent.trim()); return Array.from(new Set(b)).join(' / ')"); print('buttons', a)
    st(pg, "const b = Array.from(R.querySelectorAll('.pop .lib-item button')).filter(x => /Viral/.test(x.textContent))[0]; if (b) b.click(); return 1"); pg.wait_for_timeout(400); st(pg, "const b = Array.from(R.querySelectorAll('.pop .lib-item button')).filter(x => /^(Save|Send|Done)/.test(x.textContent.trim()))[0]; if (b) b.click(); return 1"); pg.wait_for_timeout(700); print('calls', [x for x in CALLS if x[0] != 'lc208_library' and x[0].startswith('lc208')])
    out('C3 what it did goes to everybody', [(last('lc208_report') or {}).get('p_outcome')])
    r = pg.evaluate("(() => { const L = LanckrietStudio._t, bad = " + _json.dumps([x['text'] for x in LIB['hooks'] if x['kind'] in ('Last sentence', 'Second hook')]) + "; let n = 0; for (let i = 0; i < 40; i++) L.botGenerate({topic: 'x', elo: '800–1200', format: ''}).hooks.forEach(h => { if (bad.indexOf(h) >= 0) n++ }); return n })()"); out('C4 the Content Bot never opens with a last sentence', r)
    tab(pg, 'scripts'); pg.wait_for_timeout(300); out('C5 the outlines too', [st(pg, "return Array.from(R.querySelectorAll('.pop .lib-item .t')).slice(0, 2).map(x => x.textContent).join(' / ')")]); c.close()
    # ================= D. a partner =================
    WHO['partner'] = {'slug': 'pete', 'name': 'Pete', 'share_pct': 50}; CALLS[:] = []
    c, pg = page(br, 'partner', APP + '#home', MEMBER.replace('anna@x.be', 'coach.pete@x.be'), 390, 844, True); pg.wait_for_timeout(5000); pg.evaluate("location.hash = '#studio'")
    try: pg.wait_for_function("!!(" + _SR + ")", timeout=25000)
    except Exception: print('partner: no studio', pg.evaluate('location.hash'), pg.inner_text('#view')[:200])
    pg.wait_for_timeout(2500); pg.evaluate(CLOSE); pg.wait_for_timeout(700); print('partner', pg.evaluate("[LC26.sync.session() && LC26.sync.session().user && LC26.sync.session().user.email, typeof LC151 !== 'undefined' && LC151.partner ? LC151.partner() : '', location.hash]"))
    n = st(pg, "return R.querySelectorAll('button[data-lib]').length"); print('tabs on a phone', n); tab(pg, 'skills'); pg.wait_for_timeout(900); pg.screenshot(path=SHOTS + '/r9149-phone.png')
    out('D1 a partner has the Skills tab on his phone, nothing sideways [skills, wider than the screen]', [st(pg, "return R.querySelectorAll('[data-k8-id]').length"), st(pg, "const b = R.querySelector('[data-lc208]'); return b.scrollWidth > b.clientWidth + 1")])
    tab(pg, 'hooks'); pg.wait_for_timeout(600); out('D2 and the shared hooks, to copy, not to change [shared, a copy button, no edit]', [st(pg, "return Array.from(R.querySelectorAll('.pop .lib-item .pill')).filter(x => x.textContent === 'Shared').length"), st(pg, "return Array.from(R.querySelectorAll('.pop .lib-item button')).some(x => x.textContent === 'Copy to mine')"), st(pg, "return Array.from(R.querySelectorAll('.pop .lib-item button')).filter(x => x.textContent === 'Edit').length")])
    pg.screenshot(path=SHOTS + '/r9149-partner.png'); c.close(); br.close()
errs = [e for e in errs if 'Failed to load resource' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(errs))
for e in errs: print(e)
