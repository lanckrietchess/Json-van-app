#!/usr/bin/env python3
"""A release has ONE version number, everywhere: python3 tools/bump.py 9.132.2 9.133.0
version.json, the ?v= of the manifest and of both pages, CONFIG.version, assetVersion, the service worker address and the line in tests/run.py.
A module's own VERSION and a label like "(9.102.0)" stay what they are. --dry only counts."""
import os, re, sys
a = [x for x in sys.argv[1:] if not x.startswith('--')]; dry = '--dry' in sys.argv
if len(a) != 2 or not all(re.fullmatch(r'\d+\.\d+\.\d+', x) for x in a): sys.exit(__doc__)
old, new = a; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); total = 0
def sub(path, pats):
    global total
    p = os.path.join(ROOT, path); s = open(p, encoding='utf-8', newline='').read(); n = 0
    for pat, least in pats:
        s, k = re.subn(pat.replace('OLD', re.escape(old)), lambda m: m[0].replace(old, new), s); n += k
        if k < least: sys.exit('%s: %s was found %d times, at least %d expected. Nothing is written for this file.' % (path, pat, k, least))
    if not dry: open(p, 'w', encoding='utf-8', newline='').write(s)
    total += n; print('%-24s %d' % (path, n))
sub('version.json', [(r'"build":"OLD"', 1)])
sub('manifest.webmanifest', [(r'\?v=OLD"', 1)])
sub('index.html', [(r'\?v=OLD"', 1), (r'Site build OLD</p>', 1)])
sub('owner.js', [(r'__lcOwnerV="OLD"', 1)])
sub('app.html', [(r'\?v=OLD(?=["\'])', 3), (r'const CONFIG=\{version:"OLD"(?=,)', 1), (r'assetVersion:"OLD"', 1)])
sub('tests/run.py', [(r"version\]: \[True, True, 'OLD'\]", 0)])
print('%s -> %s: %d places%s' % (old, new, total, ' (only counted)' if dry else ''))
