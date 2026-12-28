#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-g1-ss-m3-batch-2
ROOT=/Users/quinonesfam/Desktop/gekeducation
cd "$HERE"
for n in 05 06 07 08; do
  python3 "l$n.py" "$HERE" >/dev/null
  node "$ROOT/content/worksheets/_tools/lesson-print.mjs" \
    "$HERE/candidate/content/lessons/grade-1/social-studies/m3-l$n/v1" \
    --notes "$HERE/candidate/content/lessons/grade-1/social-studies/m3-l$n/parent-notes.json" >/dev/null
done
node "$HERE/check.mjs" "$HERE" m3-l05 m3-l06 m3-l07 m3-l08
python3 "$HERE/probe.py" "$HERE" m3-l05 m3-l06 m3-l07 m3-l08
