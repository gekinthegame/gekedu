#!/bin/sh
set -e
HERE=/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/ag-gk-g1-spanish-audio-scripts
cd "$HERE"
python3 build_audio_scripts.py
node validate.mjs
