#!/bin/sh
# Makes a folder outside the repository where the patched print tool can run without touching main:
#   sh make-shadow.sh <repository root> <empty folder to make>
# The folder gets a copy of content/worksheets/_tools with the patched lesson-print.mjs, and links to the
# repository's tools, assets and inputs. Run: node <folder>/content/worksheets/_tools/lesson-print.mjs <lesson v1 folder>
set -e
R="$1"; S="$2"
mkdir -p "$S/content/worksheets/_tools"
cp "$R"/content/worksheets/_tools/* "$S/content/worksheets/_tools/"
cp "$R/docs/handoffs/claude-gk-print-heading/after/content/worksheets/_tools/lesson-print.mjs" "$S/content/worksheets/_tools/lesson-print.mjs"
for d in tools assets inputs; do [ -e "$S/$d" ] || ln -s "$R/$d" "$S/$d"; done
