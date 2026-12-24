# course957 (9.57.0, new examples 9.77.0, checked texts 9.125.0): the texts of the ~500 middlegame and endgame drills.
# - tools/course_truth.mjs writes them from the board and Stockfish with the app's own coach (LC83); tests/course_text.test.py checks EVERY sentence on the
#   board with python-chess (an independent rule book). A false or unknown sentence fails here.
# - what a student reads after a drill: what the key move does, why the next best move is not it, M / S / P / C, the alarm signal, the action step.
# (The case player on lists.think is gone from the app since 9.61.0: r9125 and lc95 cover the MSPC trainer.)
import json, subprocess, re, collections, sys
APP = 'http://127.0.0.1:8765/app.html'
ROOT = os.path.dirname(TESTS)
L = json.load(open(os.path.join(ROOT, 'content.json'), encoding='utf-8'))['lists']
drills = [x for x in L['endgame'] + L['middlegame'] if re.match(r'^(kg|mg-kg|ldb|mg-ldb)-', x['id'])]
item = {x['id']: x for x in drills}
blob = json.dumps(drills, ensure_ascii=False)
out('course957 drills [how many, every one has M S P C, no template, no double full stop, no empty "the key move is"]', [len(drills) >= 480, all(set(d['ms_pc_breakdown']) >= {'M', 'S', 'P', 'C'} for d in drills),
    'RED FLAG' not in blob and 'One forcing sequence wins material' not in blob, '..' not in blob.replace('...', ''), not any(d['explanation'].startswith('The key move is') for d in drills)])
d = item['mg-kg-119899792473-50']
out('course957 why not [the next best move is explained by what it allows]', ['Why not Rd5? Your knight on c3 was already under attack. Rd5 does nothing about it, and Rxc3+ takes it.' in d['explanation'], 'The next best move, Rd5, is 4.8 pawns worse.' in d['ms_pc_breakdown']['C']])
out('course957 a middlegame never gets endgame advice', not any('Ahead in the endgame' in json.dumps(x) or 'holds the draw' in x['title'] for x in L['middlegame'] if x['id'] in item))
t = collections.Counter(x['title'] for x in drills)
out('course957 titles [more than 150 different ones]', len(t) > 150)
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tests/course_text.test.py')], capture_output=True, text=True, timeout=300, env=dict(os.environ, SHOW='3'))
out('course957 every sentence checked on the board [result, more than 8,000 sentences]', [r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[-200:], int((re.search(r'sentences (\d+)', r.stdout) or [0, 0])[1]) > 8000])
with sync_playwright() as p:
    br = p.chromium.launch()
    c = mkctx(br, 390, 844, True); pg = c.new_page(); watch(pg, 'course957')
    pg.goto(APP + '#middlegame'); pg.wait_for_timeout(5000)
    ins = pg.evaluate("""(async () => { const c = await (await fetch('/content.json')).json(); const it = c.lists.middlegame.find(x => x.id === 'mg-kg-119899792473-50'); const h = document.createElement('div'); h.innerHTML = insightHTML(it); return h.innerText; })()""")
    out('course957 what the student reads after the drill [key move, why not, their last move, alarm signal, action step]', ['After Kf1 your knight on c3 is safe' in ins, 'Why not Rd5?' in ins, 'just played' in ins, 'Alarm Signal' in ins, 'Action Step' in ins])
    out('course957 nothing scrolls sideways at 390', pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
    c.close(); br.close()
bad = [e for e in errs if ('PAGEERROR' in e or 'console' in e) and 'Failed to load' not in e and 'navigator.vibrate' not in e]
print('ERRORS', len(bad)); [print(' ', e[:300]) for e in bad][:8]
