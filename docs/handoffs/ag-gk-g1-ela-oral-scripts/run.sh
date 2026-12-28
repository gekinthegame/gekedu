#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-gk-g1-ela-oral-scripts
cd "$HERE"
python3 build_ela_oral_scripts.py
node validate.mjs
