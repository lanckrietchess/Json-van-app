#!/usr/bin/env python3
"""LC208 (9.142.0): the Skills playbook as a PDF (A4), from data/studio-library.json. Called by tools/studio_library.py --pdf. Needs Playwright with Chromium.
Light pages, so it can be printed; the same words as the Skills tab of the Creator Studio."""
import base64, html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def fonts():
    # the letters of the site (npm i @fontsource/schibsted-grotesk @fontsource/newsreader, folder in LC_FONTS or tests/); without them the computer's own
    out = []
    for d in (os.environ.get('LC_FONTS', ''), os.path.join(ROOT, 'tests')):
        for fam, pkg, ws in (('Schibsted Grotesk', 'schibsted-grotesk', (400, 600, 700, 800)), ('Newsreader', 'newsreader', (400, 500))):
            for w in ws:
                f = os.path.join(d, 'node_modules/@fontsource', pkg, 'files', '%s-latin-%d-normal.woff2' % (pkg, w))
                if d and os.path.exists(f): out.append("@font-face{font-family:'%s';font-weight:%d;src:url(data:font/woff2;base64,%s)}" % (fam, w, base64.b64encode(open(f, 'rb').read()).decode()))
        if out: break
    return ''.join(out)
E = lambda s: html.escape(str(s), quote=False)
CSS = """@page{size:A4;margin:15mm 16mm 15mm}*{box-sizing:border-box}html{-webkit-print-color-adjust:exact}body{margin:0;font:10.6pt/1.48 'Schibsted Grotesk',Inter,system-ui,sans-serif;color:#1e293b}
h1{font:500 31pt/1.08 Newsreader,Georgia,serif;letter-spacing:-.015em;margin:0 0 10pt;color:#f8fafc}h2{font:500 20pt/1.15 Newsreader,Georgia,serif;letter-spacing:-.01em;margin:0 0 5pt;color:#0f172a}h3{font-size:12.4pt;margin:0 0 3pt;color:#0f172a;line-height:1.3}p{margin:0 0 6pt}ol{margin:0;padding-left:15pt}li{margin:0 0 2pt}
.top{background:#0f172a;color:#cbd5e1;border-radius:12pt;padding:26pt 24pt 20pt;margin:0 0 15pt}.top p{font-size:12pt;max-width:38em}.top .by{display:flex;gap:10pt;align-items:center;margin-top:13pt;color:#e2e8f0;font-size:10.4pt}.top img{width:38pt;height:38pt;border-radius:50%;object-fit:cover}.top .by b{display:block;color:#fff}
table{width:100%;border-collapse:collapse;margin:4pt 0 8pt;font-size:10pt}th,td{text-align:left;padding:4.6pt 7pt;border-bottom:.6pt solid #cbd5e1;vertical-align:top}th{font-weight:600;color:#475569;font-size:9pt}td b{color:#0f172a}.n td:not(:first-child),.n th:not(:first-child){text-align:right;white-space:nowrap}.n th:not(:first-child){white-space:normal;width:21%}.n td:last-child{color:#b45309;font-weight:700}
.sk{break-inside:avoid;border:.8pt solid #cbd5e1;border-radius:9pt;padding:11pt 13pt 9pt;margin:0 0 9pt}.sk .hd{display:flex;gap:9pt;align-items:baseline}.sk .no{font-weight:800;color:#0284c7;font-size:12.4pt;min-width:15pt}.sk .what{font-size:11pt;color:#0f172a;margin:0 0 6pt}.sk .g{display:grid;grid-template-columns:1.05fr 1.12fr .95fr;gap:0 14pt;font-size:9.7pt;line-height:1.46}.sk .l{display:block;font-size:8.8pt;font-weight:700;color:#0369a1;margin:0 0 1pt}.sk .g>div{margin:0 0 5pt}.sk .ok{border-top:.6pt solid #e2e8f0;padding-top:5pt;margin:1pt 0 0;color:#0f172a;font-size:10pt}.sk .ok b{color:#15803d}
.wk{margin:0 0 13pt}.wk.first{break-before:page}.wk>h2,.wk>p{break-after:avoid}.wk>p{color:#475569;margin-bottom:8pt}.br{break-before:page}.sm{font-size:9pt;color:#64748b;line-height:1.45}.kind{margin:0 0 7pt}.kind tr{break-inside:avoid}.kind h3{break-after:avoid}.kind h3{margin:5pt 0 0}.kind td:first-child{width:50%;color:#0f172a;font-weight:600}.out{columns:2;column-gap:16pt}.out>div{break-inside:avoid;margin:0 0 10pt}.out p{margin:0 0 1pt;font-size:9.4pt}.out p b{color:#0f172a}
.box li{list-style:none;margin:0 0 4pt;padding-left:0}.box ol{padding:0}.box li:before{content:"";display:inline-block;width:9pt;height:9pt;border:1pt solid #64748b;border-radius:2.5pt;margin:0 8pt -1pt 0}"""

def page(d, mark):
    img = base64.b64encode(open(os.path.join(ROOT, PHOTO), 'rb').read()).decode()
    h = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><title>The skills behind a reel people follow</title><meta name="keywords" content="%s"><style>%s</style></head><body>' % (mark, fonts() + CSS)]
    h.append('<div class="top"><h1>The skills behind a reel people follow</h1><p>Not scripts. Twelve things you can practise, ten minutes a day, for four weeks. Every one comes from videos that worked and videos that did not, also my own.</p>'
             '<div class="by"><img alt="" src="data:image/webp;base64,%s"><div><b>Kyenzo Lanckriet</b>Lanckriet Chess · for me and my partners in the Creator Studio</div></div></div>' % img)
    b = d['bench']
    h.append('<h2>Where the difference is</h2><table class="n"><thead><tr><th></th>%s</tr></thead><tbody>%s</tbody></table>' % (''.join('<th>%s</th>' % E(c) for c in b['cols']), ''.join('<tr><td>%s</td>%s</tr>' % (E(r[0]), ''.join('<td>%s</td>' % E(x) for x in r[1:])) for r in b['rows'])))
    h.append('<p>The last column is mine. My best reel of December got <b>19.7 times</b> my normal views, the weakest 0.4 times. They were made by the same person with the same camera. The difference was in the first sentence, in the side it took, and in where it stopped.</p>'
             '<h2 style="margin-top:12pt">How to use this</h2><ol><li>One week, one group of skills. Ten minutes a day, without posting.</li><li>On day six you make one video.</li><li>Open <b>Skills</b> in the Creator Studio and choose the video. The skill check reads your captions and tells you the facts.</li><li>After three days you mark the hook you used: flop, fine or viral. All partners learn from it.</li></ol><p class="sm" style="margin-top:10pt">%s %s</p>' % (E(b['note']), E(d['source'])))
    n = 0
    for w in d['weeks']:
        h.append('<section class="wk' + (' first' if w['n'] == 1 else '') + '"><h2>Week %d · %s</h2><p>%s</p>' % (w['n'], E(w['title']), E(w['text'])))
        for s in [x for x in d['skills'] if x['week'] == w['n']]:
            n += 1
            h.append('<div class="sk"><div class="hd"><span class="no">%d</span><h3>%s</h3></div><p class="what">%s</p><div class="g"><div><span class="l">Why</span>%s</div><div><span class="l">Do this</span><ol>%s</ol></div><div><span class="l">Ten minutes</span>%s</div></div><p class="ok"><b>You have it when:</b> %s</p></div>'
                     % (n, E(s['name']), E(s['what']), E(s['why']), ''.join('<li>%s</li>' % E(x) for x in s['do']), E(s['drill']), E(s['check'])))
        h.append('</section>')
    h.append('<section class="br"><h2>Openings and endings that worked</h2><p>The words between brackets are yours. Use one only when it is true for you, and never copy the sentence of somebody else.</p>')
    for k in dict.fromkeys(x['kind'] for x in d['hooks']):
        h.append('<div class="kind"><h3>%s</h3><table><tbody>%s</tbody></table></div>' % (E(k), ''.join('<tr><td>%s</td><td>%s</td></tr>' % (E(x['text'].replace('{next}', '[rating]')), E(x['why'])) for x in d['hooks'] if x['kind'] == k)))
    h.append('</section><section class="br"><h2>Outlines</h2><p>The order and the seconds, without the words. In the Studio you load them from Scripts.</p><div class="out">')
    for s in d['scripts']:
        t = s['body']; lead = t.split('## ')[0].strip(); parts = [x.strip() for x in t.split('## ')[1:]]
        h.append('<div><h3>%s</h3>%s%s</div>' % (E(s['name']), ('<p>%s</p>' % E(lead)) if lead else '', ''.join('<p><b>%s</b> %s</p>' % (E(re.sub(r'\s*·\s*', ' · ', x.split('\n')[0]).capitalize()), E(' '.join(l for l in x.split('\n')[1:] if l.strip() and '{hook}' not in l))) for x in parts)))
    h.append('</div></section><section class="br box"><h2>Before you post</h2><p>Print this page.</p><ol>%s</ol><h2 style="margin-top:16pt">Your numbers</h2><table><thead><tr><th>Video</th><th>First sentence</th><th>Finished after</th><th>Length</th><th>Words a minute</th><th>Views, 3 days</th></tr></thead><tbody>%s</tbody></table></section></body></html>'
             % (''.join('<li>%s</li>' % E(x) for x in CHECK), ''.join('<tr>' + '<td>&nbsp;</td>' * 6 + '</tr>' for _ in range(12))))
    return ''.join(h)

CHECK = ['My first sentence is the advice or the loss, not an introduction.', 'It has 12 words or fewer and is finished within 4 seconds.', 'The text on the screen says the same thing in 7 words.', 'The position or the proof is on the screen from the first second.',
         'A good coach could disagree with me.', 'I name a rule, not a person.', 'I say for which rating or which moment it is.', 'There is one idea in it.', 'There is a rule that starts with When, and I say when it is not true.', 'The pauses are cut.', 'I ask for one thing, and I say why.', 'Everything in it is true and I can show it.']

PHOTO = 'assets/images/coach/small/happy/10.webp'

def build(d, out, mark):
    from playwright.sync_api import sync_playwright
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.set_content(page(d, mark)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(500)
        pg.pdf(path=out, format='A4', print_background=True, prefer_css_page_size=True, display_header_footer=True, header_template='<span></span>', tagged=True, outline=True,
               footer_template='<div style="font:7.5pt Inter,sans-serif;color:#64748b;width:100%;padding:0 17mm;display:flex;justify-content:space-between"><span>lanckrietchess.com</span><span class="pageNumber"></span></div>')
        b.close()
    from pypdf import PdfReader, PdfWriter
    r = PdfReader(out); w = PdfWriter(clone_from=r); w.add_metadata({'/Title': 'The skills behind a reel people follow', '/Author': 'Kyenzo Lanckriet', '/Keywords': mark}); w.write(out)
