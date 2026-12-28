#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-gk-g1-pe-guidance-freeze-2
cd "$HERE"
python3 build_data.py
node validate.mjs
