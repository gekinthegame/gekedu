#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-g1-ss-m3-batch-1
ROOT=/Users/quinonesfam/Desktop/gekeducation
cd "$HERE"
for n in 01 02 03 04; do
  python3 "l$n.py" "$HERE" >/dev/null
  node "$ROOT/content/worksheets/_tools/lesson-print.mjs" \
    "$HERE/candidate/content/lessons/grade-1/social-studies/m3-l$n/v1" \
    --notes "$HERE/candidate/content/lessons/grade-1/social-studies/m3-l$n/parent-notes.json" >/dev/null
done
node "$HERE/check.mjs" "$HERE" m3-l01 m3-l02 m3-l03 m3-l04
python3 "$HERE/probe.py" "$HERE" m3-l01 m3-l02 m3-l03 m3-l04
