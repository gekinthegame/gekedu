#!/bin/sh
# Rebuilds, prints and checks one lesson: sh run.sh 01  (run from this folder, inside the gekeducation repository)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
cd "$HERE" && python3 "l$1.py" candidate >/dev/null
node "$ROOT/content/worksheets/_tools/lesson-print.mjs" "$HERE/candidate/content/lessons/grade-1/math/m4-l$1/v1" >/dev/null
cd "$HERE" && node check.mjs "candidate/content/lessons/grade-1/math/m4-l$1/v1" ../clapp-g1-math-scope-freeze-2/candidate/inputs/standards/grade-1/math-standards.json
