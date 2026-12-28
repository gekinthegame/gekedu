"""Reads evidence/gemma-lNN.json and reports the blind probe per pool: python3 gemmaread.py <map number>.

The resident sometimes answers with a choice's words, not its id, and the tool then calls the sample invalid. This
script maps such an answer back to its choice by exact label, and says how many it mapped.
"""
import glob
import json
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
m = sys.argv[1]
for f in sorted(glob.glob(f'{here}/evidence/gemma-l*.json')):
    n = f[-7:-5]
    d = json.load(open(f))
    lesson = json.load(open(f'{here}/candidate/content/lessons/grade-k/computer-science/m{m}-l{n}/v1/lesson.json'))
    labels = {}

    def walk(o):
        if isinstance(o, dict):
            if 'id' in o and 'options' in o.get('data', {}):
                labels[o['id']] = {x['label']: x['id'] for x in o['data']['options']}
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(lesson)
    pools, mapped, lost, hits, total = {}, 0, 0, 0, 0
    for x in d['blind']['details']:
        got = x['got']
        gid = got if got in labels.get(x['qid'], {}).values() else labels.get(x['qid'], {}).get(got)
        if gid is not None and gid != got:
            mapped += 1
        p = pools.setdefault(x['pool'], [0, 0])
        p[1] += 1
        total += 1
        if gid is None:
            lost += 1
        elif gid == x['expected']:
            p[0] += 1
            hits += 1
    r = d.get('rubric', {})
    print(f"m{m}-l{n}: tool says: {d['blind']['summary']}")
    print(f"  read here: {hits} of {total} right; " + ', '.join(f"{k} {a}/{b}" for k, (a, b) in pools.items()) + f"; answers given as words and mapped: {mapped}; not mapped: {lost}")
    print(f"  rubric ok: {r.get('rubric_ok')}; flags: {json.dumps(r.get('flags'))}")
