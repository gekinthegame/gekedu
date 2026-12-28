#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-gk-spanish-m1-pilot-freeze-2
ROOT=/Users/quinonesfam/Desktop/gekeducation
cd "$HERE"
python3 m1_l01.py "$HERE" >/dev/null
node "$ROOT/content/worksheets/_tools/lesson-print.mjs" \
  "$HERE/candidate/content/lessons/grade-k/spanish/m1-l01/v1" \
  --notes "$HERE/candidate/content/lessons/grade-k/spanish/m1-l01/parent-notes.json" >/dev/null
node "$HERE/check.mjs" "$HERE" m1-l01
python3 "$HERE/probe.py" "$HERE" m1-l01
