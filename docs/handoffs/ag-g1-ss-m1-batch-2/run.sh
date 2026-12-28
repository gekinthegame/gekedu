#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-g1-ss-m1-batch-2
ROOT=/Users/quinonesfam/Desktop/gekeducation
cd "$HERE"
for n in 05 06 07 08; do
  python3 "l$n.py" "$HERE" >/dev/null
  node "$ROOT/content/worksheets/_tools/lesson-print.mjs" \
    "$HERE/candidate/content/lessons/grade-1/social-studies/m1-l$n/v1" \
    --notes "$HERE/candidate/content/lessons/grade-1/social-studies/m1-l$n/parent-notes.json" >/dev/null
done
node "$HERE/check.mjs" "$HERE" m1-l05 m1-l06 m1-l07 m1-l08
python3 "$HERE/probe.py" "$HERE" m1-l05 m1-l06 m1-l07 m1-l08
