#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-gk-spanish-m1-batch-1-freeze-2
ROOT=/Users/quinonesfam/Desktop/gekeducation
cd "$HERE"
for n in 02 03 04 05; do
  python3 "m1_l$n.py" "$HERE" >/dev/null
  node "$ROOT/content/worksheets/_tools/lesson-print.mjs" \
    "$HERE/candidate/content/lessons/grade-k/spanish/m1-l$n/v1" \
    --notes "$HERE/candidate/content/lessons/grade-k/spanish/m1-l$n/parent-notes.json" >/dev/null
done
node "$HERE/check.mjs" "$HERE" m1-l02 m1-l03 m1-l04 m1-l05
python3 "$HERE/probe.py" "$HERE" m1-l02 m1-l03 m1-l04 m1-l05
