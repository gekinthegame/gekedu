#!/bin/sh
# Rebuilds and checks one lesson: sh run.sh 02
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/claude-gk-cs-m1-l01-l03-freeze-2
cd "$HERE" && python3 "l$1.py" candidate >/dev/null
node "${SHADOW:-/private/tmp/claude-501/s/779754782090/scratchpad/shadow}/content/worksheets/_tools/lesson-print.mjs" "$HERE/candidate/content/lessons/grade-k/computer-science/m1-l$1/v1" >/dev/null
cd "$HERE" && node check.mjs "candidate/content/lessons/grade-k/computer-science/m1-l$1/v1" ../claude-gk-cs-scope-freeze-2/candidate/inputs/standards/grade-k/computer-science-standards.json
