#!/usr/bin/env python3
"""Puts a copy of the "backup" function (LC168) back into a database.
  python3 tools/restore_backup.py lanckriet-chess-2026-12-25.tar --db postgresql://... [--only public.lc126_invites,public.lc72_msgs] [--dry]
The tables have to exist (run the files of sql/ first in a new project). Rows that are there already stay as they are; triggers and foreign keys wait
until everything is in; the counters of the automatic numbers are set right afterwards. --dry only says what is in the file. Needs: pip install psycopg2-binary."""
import argparse, gzip, io, json, sys, tarfile

def files(path):
    with tarfile.open(path) as t:
        for m in t:
            if m.isfile(): yield m.name.split('/')[-1], t.extractfile(m).read()

def main():
    a = argparse.ArgumentParser(); a.add_argument('file'); a.add_argument('--db'); a.add_argument('--only', default=''); a.add_argument('--dry', action='store_true'); o = a.parse_args()
    only = set(x.strip() for x in o.only.split(',') if x.strip()); man = {}; T = {}
    for n, b in files(o.file):
        if n == 'manifest.json': man = json.loads(b)
        elif n.endswith('.jsonl.gz'): T[n[:-len('.jsonl.gz')]] = b
    print('copy of', man.get('day'), '·', len(T), 'tables ·', sum(x['rows'] for x in man.get('tables', [])), 'rows')
    if o.dry or not o.db:
        for x in man.get('tables', []): print('  %-46s %8d' % (x['table'], x['rows']))
        return 0
    import psycopg2
    c = psycopg2.connect(o.db); q = c.cursor(); q.execute("set session_replication_role = replica"); bad = 0
    for t in sorted(T):
        if only and t not in only: continue
        sch, tbl = t.split('.', 1); rows = [json.loads(l) for l in gzip.open(io.BytesIO(T[t]), 'rt', encoding='utf-8') if l.strip()]
        if not rows: continue
        q.execute("select column_name from information_schema.columns where table_schema = %s and table_name = %s and is_generated = 'NEVER' order by ordinal_position", (sch, tbl)); have = [r[0] for r in q.fetchall()]
        cols = [x for x in have if x in rows[0]]
        if not cols: print('  %s: no such table here, skipped' % t); bad += 1; continue
        L = ', '.join('"%s"' % x.replace('"', '""') for x in cols); N = '"%s"."%s"' % (sch, tbl); n = 0
        q.execute('savepoint s')
        try:
            for i in range(0, len(rows), 500):
                q.execute('insert into ' + N + ' (' + L + ') overriding system value select ' + L + ' from jsonb_populate_recordset(null::' + N + ', %s::jsonb) on conflict do nothing', (json.dumps(rows[i:i + 500]),)); n += q.rowcount
            print('  %-46s %8d of %d' % (t, n, len(rows)))
        except Exception as e: q.execute('rollback to savepoint s'); bad += 1; print('  %s: %s' % (t, str(e).split('\n')[0]))
    q.execute("""do $$ declare r record; begin for r in select quote_ident(n.nspname) || '.' || quote_ident(c.relname) as t, a.attname as c, pg_get_serial_sequence(quote_ident(n.nspname) || '.' || quote_ident(c.relname), a.attname) as s
        from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public', 'arena') and a.attnum > 0 and not a.attisdropped loop
        if r.s is not null then execute format('select setval(%L, greatest((select max(%I) from %s), 1))', r.s, r.c, r.t); end if; end loop; end $$""")
    c.commit(); print('done' if not bad else 'done, %d table(s) with a problem' % bad); return 1 if bad else 0
if __name__ == '__main__': sys.exit(main())
