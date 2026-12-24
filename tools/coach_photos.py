"""9.125.0: small versions of the coach photos. The app shows Coach Lanckriet at 40 to 56 pixels, but every photo was a PNG of about 340 KB, and
four of the six moods pointed at files that do not exist (happy/10.png, neutral/5.png, serious/8.png, tough_love/7.png), so the knight icon showed.
This writes assets/images/coach/small/<mood>/<intensity>.webp (192 x 192, about 6 KB) and assets/images/coach/index.json (what exists).
A photo is <mood>/<intensity>.png or <mood>/<mood>_<n>.png; the originals are never changed. After adding a photo: python3 tools/coach_photos.py"""
import json, os, re
from PIL import Image
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'images', 'coach')
MOODS = {'happy': 10, 'neutral': 5, 'thinking': 5, 'serious': 8, 'tough_love': 8, 'skeptical': 5}   # the strength a photo named <mood>_1 stands for
idx, total = {}, 0
for mood, base in MOODS.items():
    found = {}
    d = os.path.join(B, mood)
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        m = re.fullmatch(r'(\d+)\.png', f) or re.fullmatch(mood + r'_(\d+)\.png', f)
        if not m: continue
        n = int(m[1]); n = base if f.startswith(mood) and n == 1 else n
        if 1 <= n <= 10: found[n] = f
    for n, f in found.items():
        os.makedirs(os.path.join(B, 'small', mood), exist_ok=True)
        out = os.path.join(B, 'small', mood, f'{n}.webp')
        im = Image.open(os.path.join(d, f)).convert('RGB'); w, h = im.size
        im.crop((round(w * .22), round(h * .01), round(w * .84), round(h * .63))).resize((192, 192), Image.LANCZOS).save(out, quality=82, method=6)   # head and shoulders: at 40 pixels the whole photo is too small to recognise him
        total += os.path.getsize(out)
    if found: idx[mood] = sorted(found)
idx['_small'] = 'webp'
json.dump(idx, open(os.path.join(B, 'index.json'), 'w'), indent=1); open(os.path.join(B, 'index.json'), 'a').write('\n')
print(idx, total // 1024, 'KB in all')
