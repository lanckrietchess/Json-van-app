"""Shared test harness: serves the repo root at http://127.0.0.1:8765, mocks the CDNs
with tests/vendor and GitHub with tests/fixtures, and gives each suite mkctx(),
watch(), out() and errs. Run suites through tests/run.py."""
import json, os, sys, time, threading, functools, http.server
from playwright.sync_api import sync_playwright
# a slow or busy computer: LC_SLOW=1.7 python tests/run.py ... makes every fixed wait that much longer (a cold start of the app can take more than 3 s)
import os as _oslow
_SLOW = float(_oslow.environ.get('LC_SLOW') or 1)
if _SLOW != 1:
    from playwright.sync_api import Page as _PgS
    _wft = _PgS.wait_for_timeout
    _PgS.wait_for_timeout = lambda self, ms: _wft(self, ms * _SLOW)
TESTS = os.environ.get('LC_TESTS') or os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(TESTS)
SITE = REPO; VENDOR = TESTS + '/vendor'; FIX = TESTS + '/fixtures'; SHOTS = TESTS + '/shots'
os.makedirs(SHOTS, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store'); super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8765), functools.partial(H, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
FILES = {'jquery.min.js': VENDOR + '/jquery.min.js', 'chess.min.js': VENDOR + '/chess.js', 'chessboard-1.0.0.min.js': VENDOR + '/chessboard-1.0.0.min.js', 'chessboard-1.0.0.min.css': VENDOR + '/chessboard-1.0.0.min.css'}
PUB = open(FIX + '/published.json', encoding='utf-8').read()
def route(r):
    u=r.request.url
    if u.startswith('http://127.0.0.1:8765'): return r.continue_()
    base=u.split('?')[0]
    for k,p in FILES.items():
        if base.endswith(k): return r.fulfill(path=p, content_type='text/css' if p.endswith('.css') else 'application/javascript')
    if 'cdn.tailwindcss.com' in u: return r.fulfill(body='window.tailwind={};', content_type='application/javascript')
    if 'fonts.googleapis.com' in u or 'font-awesome' in u: return r.fulfill(body='', content_type='text/css')
    if 'raw.githubusercontent.com' in u: return r.fulfill(body=PUB, content_type='application/json')
    if 'api.github.com' in u: return r.fulfill(status=404, body='')
    return r.abort()
INIT="""
window.__lcGhNow = 1;   /* 9.125.0: the fixture content comes from the (mocked) GitHub pass, at once as before */
try { if (!localStorage.getItem('lc-hub-v2')) localStorage.setItem('lc-hub-v2', JSON.stringify({ v: 2, onboarded: true, settings: { sound: false, board: false, autoVault: true }, profile: {}, access: { tier: 'free' } })); } catch (e) {}
window.__cls = 0; window.__shifts = [];
try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push([Math.round(performance.now()), +e.value.toFixed(4)]); } } }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
"""
# 9.143.0 (LC209): the tools of Kyenzo and his partners are in owner.js, which a player's device never loads. A suite that speaks to them starts on a device that is
# known to be theirs; who gets the file, and when, is the work of the suite r9150 (it says no to this).
import re as _reh
try: _me = open(__file__, encoding='utf-8').read()
except Exception: _me = ''
OWNDEV = bool(_reh.search('(?<![A-Za-z])(?:LC' + r'(?:79|122|150|202|206|208)(?!T)\b|Lanckriet' + 'Studio)', _me)) and 'OWN' + 'DEV = False' not in _me
if OWNDEV: INIT += "try { localStorage.setItem('lc-own', String(Date.now())); } catch (e) {}\n"
# 9.135.0 (LC188, LC189): the suites see the calm pages, as a player does. A row that a test needs open: unfold(pg). A suite about the older arrangement itself
# (the banner of LC88 on every page) starts with INIT += INIT_OLD.
INIT_OLD="try { localStorage.setItem('lc189-off', '1'); localStorage.setItem('lc188-off', '1'); } catch (e) {}\n"
def unfold(pg, sel='#view'): pg.evaluate("s => { document.querySelectorAll(s + ' details.lc189-f').forEach((d) => { d.open = true; }); }", sel); pg.wait_for_timeout(120)
errs=[]
def mkctx(browser, w, h, mobile=False, **kw):   # service_workers='block' for a suite that answers /data/ files itself: the app's offline copy (9.138.0) fetches them past pg.route
    c=browser.new_context(viewport={'width':w,'height':h}, is_mobile=mobile, has_touch=mobile, device_scale_factor=1, **kw)
    c.route('**/*', route); c.add_init_script(script=INIT); return c
def watch(page, tag):
    page.on('console', lambda m: errs.append(tag+' console: '+m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: errs.append(tag+' PAGEERROR: '+str(e)+' | '+' '.join(str(getattr(e,'stack','') or '').split('\n')[1:4])[:400]))
def out(k,v): print(k+':', v, flush=True)
# 9.129.0 (LC173): the first-month offer as the server gives it, and the payment route behind it. In a suite's stub: x = month_api(u, args); then answer with it
MONTH = {'why': 'ok', 'trial_ok': False, 'paid': []}
def month_api(u, args=None):
    if '/rest/v1/rpc/lc155_state' in u:
        return {'ok': True, 'now': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'signed_in': MONTH['why'] != 'sign_in', 'after': None, 'founding_left': 97, 'extra': [], 'counts': {'games': 6208, 'positions': 24998}, 'gw': {'on': False},
                'offer': {'why': MONTH['why'], 'newyear': True, 'std_cents': 3900, 'month_cents': 1999, 'first_cents': 999, 'ends_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 9 * 86400)), 'trial_ok': MONTH['trial_ok'], 'trial_days': 7}}
    if u.split('?')[0].endswith('/functions/v1/stripe/newyear'):
        MONTH['paid'].append(args or {}); return {'ok': True, 'url': 'https://checkout.stripe.com/c/pay/x'}
    return None
LAST_BOT="(() => { const m = [...document.querySelectorAll('#coach-chat .msg-bot:not(.typing)')]; return m.length ? m[m.length-1].innerText.slice(0,420) : ''; })()"
