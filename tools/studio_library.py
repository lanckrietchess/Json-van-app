#!/usr/bin/env python3
"""LC208 (9.142.0): everything about the shared library of the Creator Studio from ONE file, data/studio-library.json.
  python3 tools/studio_library.py --sql   writes the rows into sql/20270110100000_lc208_studio_library.sql (between the two markers)
  python3 tools/studio_library.py --pdf   writes assets/studio/skills-playbook.pdf (needs Playwright with Chromium)
  python3 tools/studio_library.py --check says whether both still belong to the JSON (the PDF by the fingerprint in its keywords)
A row has a fixed id (from its library and its text), so the SQL can run again: what is there stays, also when Kyenzo changed it in the Studio."""
import hashlib, json, os, sys, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data/studio-library.json'); SQL = os.path.join(ROOT, 'sql/20270110100000_lc208_studio_library.sql'); PDF = os.path.join(ROOT, 'assets/studio/skills-playbook.pdf')
A, B = '-- rows:start', '-- rows:end'
LIBS = [('hooks', 'text'), ('titles', 'text'), ('scripts', 'name'), ('ideas', 'title'), ('challenges', 'title')]

def data(): return json.load(open(SRC, encoding='utf-8'))
def mark(d): return hashlib.sha1(json.dumps([d['skills'], d['weeks'], d['bench'], d['hooks'], d['scripts'], d['source']], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]

def rows(d):
    out = []
    for lib, key in LIBS:
        for i, x in enumerate(d[lib]):
            assert x.get(key), (lib, i)
            out.append({'id': str(uuid.uuid5(uuid.NAMESPACE_URL, 'https://lanckrietchess.com/studio/%s/%s' % (lib, x[key]))), 'lib': lib, 'sort': i + 1, 'data': x})
    assert len({r['id'] for r in out}) == len(out), 'the same item twice'
    return out

def sql(d):
    js = json.dumps(rows(d), ensure_ascii=False, separators=(',', ':')); assert '$lib$' not in js
    return ('insert into public.lc15_studio_items (id, lib, data, sort)\nselect (r ->> \'id\')::uuid, r ->> \'lib\', r -> \'data\', (r ->> \'sort\')::int\n'
            '  from jsonb_array_elements($lib$' + js + '$lib$::jsonb) r\n    on conflict (id) do nothing;')

def put(d):
    s = open(SQL, encoding='utf-8').read(); i, j = s.index(A) + len(A), s.index(B)
    return s, s[:i] + '\n' + sql(d) + '\n' + s[j:]

if __name__ == '__main__':
    d = data(); a = sys.argv[1:]
    if '--sql' in a:
        new = put(d)[1]; open(SQL, 'w', encoding='utf-8').write(new); print('sql', len(rows(d)), 'rows')
    if '--pdf' in a:
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import studio_pdf; studio_pdf.build(d, PDF, mark(d)); print('pdf', os.path.getsize(PDF))
    if '--check' in a:
        old, new = put(d); ok = old == new; pdf = os.path.exists(PDF) and mark(d).encode() in open(PDF, 'rb').read()
        print('sql', 'same' if ok else 'OLD: run --sql', '| pdf', 'same' if pdf else 'OLD: run --pdf'); sys.exit(0 if ok and pdf else 1)
