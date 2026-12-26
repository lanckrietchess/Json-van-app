#!/bin/bash
# one.sh <port> <suites…>: browser suites of this working copy in an own copy of the repository, on an own port, so two batches can run side by side
# (tests/run.py always takes port 8765). Prints per suite how many expected lines are missing, and which. Logs: $LC_ONE/one<port>/log/<suite>.log
P=$1; shift; HERE=$(cd "$(dirname "$0")/.." && pwd); D=${LC_ONE:-/tmp/lc-one}/one$P; R=$D/repo; L=$D/log
[ -n "$P" ] && [ $# -gt 0 ] || { echo "bash tests/one.sh 8801 r9135 r9122"; exit 1; }
rm -rf "$R" "$L"; mkdir -p "$R" "$L"
tar -C "$HERE" --exclude=./.git --exclude=node_modules --exclude=./tests/shots -cf - . | tar -xf - -C "$R"
[ -d "$HERE/tests/node_modules" ] && ln -s "$HERE/tests/node_modules" "$R/tests/node_modules"
grep -rl 8765 "$R/tests" --include=*.py | xargs -r sed -i "s/8765/$P/g"; cd "$R" || exit 1
for s in "$@"; do t=$(date +%s)
  LC_TESTS=$R/tests timeout "${LC_MAX:-900}" python3 -c "
src=open('$R/tests/harness.py',encoding='utf-8').read()+'\n'+open('$R/tests/suites/$s.py',encoding='utf-8').read()
exec(compile(src,'$R/tests/suites/$s.py','exec'),{'__name__':'__main__','__file__':'$R/tests/suites/$s.py'})" > "$L/$s.log" 2>&1
  rc=$?; python3 - "$R/tests/run.py" "$L/$s.log" "$s" $rc $(( $(date +%s) - t )) <<'PY'
import re, sys
run, log, name, rc, sec = sys.argv[1:6]; g = {'__name__': 'x', '__file__': run}
exec(compile(open(run, encoding='utf-8').read(), run, 'exec'), g)
t = open(log, encoding='utf-8', errors='replace').read(); want = g['EXPECT'].get(name, []); miss = [p for p in want if not re.search(p, t)]
er = re.search(r'^ERRORS (\d+)', t, re.M)
print('%s: %d of %d lines right, errors %s, exit %s, %s s' % (name, len(want) - len(miss), len(want), er.group(1) if er else 'none', rc, sec))
for m in miss: print('   missing: ' + m[:300])
PY
done
