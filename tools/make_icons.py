#!/usr/bin/env python3
"""tools/make_icons.py: the app icons, drawn from the knight of the board (9.130.0). Needs Playwright + Chromium.

Before 9.130.0 the four files in icons/ were pictures with a white strip along the right and the bottom edge and white corners: on a home
screen that is a white line around the icon. Now each file is what the phone expects:
  icon-512, icon-192      purpose "any": a rounded square with transparent corners
  icon-maskable-512       purpose "maskable": the colour to every edge, the knight inside the safe circle (Android cuts its own shape)
  apple-touch-icon        180 px, the colour to every edge, no transparency (iPhone rounds the corners itself)
  assets/brand/app-icon-1024.png, logo-120.png   for the app reviews of Meta, TikTok (1024 x 1024) and Google (120 x 120)
Run: python3 tools/make_icons.py            (writes the files)      python3 tools/make_icons.py --check   (reads them back)
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLUE = '#38bdf8'
KNIGHT = ('<g fill="none" fill-rule="evenodd" stroke="#0b1220" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'
  '<path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.500 8-21" fill="#0b1220"/>'
  '<path d="M24 18c.38 2.910-5.550 7.370-8 9-3 2-2.820 4.340-5 4-1.042-.940 1.410-3.040 0-3-1 0 .190 1.230-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.890-1.900 2-3.500c-.730-.994-.500-2-.500-3 1-1 3 2.500 3 2.500h2s.780-1.992 2.500-3c1 0 1 3 1 3" fill="#0b1220"/>'
  '<path d="M9.500 25.500a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="#f8fafc" stroke="#f8fafc"/>'
  '<path d="M15 15.500a.5 1.500 0 1 1-1 0 .5 1.500 0 1 1 1 0z" transform="matrix(.866 .5 -.5 .866 9.693 -5.173)" fill="#f8fafc" stroke="#f8fafc"/>'
  '<path d="M24.550 10.400l-.450 1.450.500.150c3.150 1 5.650 2.490 7.900 6.750S35.750 29.060 35.250 39l-.050.500h2.250l.050-.500c.500-10.060-.880-16.850-3.250-21.340-2.370-4.490-5.790-6.640-9.190-7.160l-.510-.100z" fill="#f8fafc" stroke="none"/></g>')
# the knight with its outline fills 5.25 to 38.8 by 6.25 to 39.75 of its 45 x 45 field
BOX = (5.25, 6.25, 38.80, 39.75)

def svg(size, share, round_):
    s = size * share / (BOX[2] - BOX[0]); cx = (BOX[0] + BOX[2]) / 2; cy = (BOX[1] + BOX[3]) / 2
    r = size * .225 if round_ else 0
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}"><rect width="{size}" height="{size}" rx="{r}" fill="{BLUE}"/>'
            f'<g transform="translate({size/2 - cx*s:.3f} {size/2 - cy*s:.3f}) scale({s:.4f})">{KNIGHT}</g></svg>')

FILES = [('icons/icon-512.png', 512, .60, True), ('icons/icon-192.png', 192, .60, True), ('icons/icon-maskable-512.png', 512, .50, False),
         ('icons/apple-touch-icon.png', 180, .60, False), ('assets/brand/app-icon-1024.png', 1024, .60, False), ('assets/brand/logo-120.png', 120, .60, False)]

def make():
    from playwright.sync_api import sync_playwright
    os.makedirs(os.path.join(ROOT, 'assets/brand'), exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for path, size, share, rnd in FILES:
            pg = b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
            pg.set_content('<style>*{margin:0;padding:0}svg{display:block}</style>' + svg(size, share, rnd))
            pg.screenshot(path=os.path.join(ROOT, path), omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size}); pg.close()
        b.close()

def check():
    from PIL import Image
    bad = []
    for path, size, share, rnd in FILES:
        im = Image.open(os.path.join(ROOT, path)).convert('RGBA'); w, h = im.size
        if (w, h) != (size, size): bad.append((path, 'size', im.size))
        blue = (56, 189, 248, 255)
        for x, y in ((w // 2, 0), (w - 1, h // 2), (w // 2, h - 1), (0, h // 2)):
            if im.getpixel((x, y)) != blue: bad.append((path, 'edge', (x, y), im.getpixel((x, y))))
        for x, y in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
            c = im.getpixel((x, y))
            if (c[3] != 0) if rnd else (c != blue): bad.append((path, 'corner', (x, y), c))
        dark = Image.eval(im.convert('L'), lambda v: 255 if v < 60 else 0); dark.putalpha(255) if False else None
        px = [(x, y) for y in range(0, h, max(1, h // 128)) for x in range(0, w, max(1, w // 128)) if im.getpixel((x, y))[3] > 200 and sum(im.getpixel((x, y))[:3]) < 120]
        l, r = min(x for x, _ in px), max(x for x, _ in px); t, b = min(y for _, y in px), max(y for _, y in px)
        if abs((l + r) / 2 - w / 2) > w * .02 or abs((t + b) / 2 - h / 2) > h * .02: bad.append((path, 'not centred', (l, t, r, b)))
    print('icons: %d files, %d problems' % (len(FILES), len(bad)));  [print('  ', x) for x in bad]
    return not bad

if __name__ == '__main__':
    if '--check' not in sys.argv: make()
    sys.exit(0 if check() else 1)
