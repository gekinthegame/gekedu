"""Cue test for M2-L04: can the support and why pools be answered from where a choice's noun is heard in the story?
python3 holdcue.py candidate"""
import json, sys, re
d = f"{sys.argv[1]}/content/lessons/grade-k/science/m2-l04/v1"
L = json.load(open(f"{d}/lesson.json")); K = json.load(open(f"{d}/key.json"))['entries']
qs = []
def walk(o):
    if isinstance(o, dict):
        if o.get('type') == 'choose-one' and re.match(r'c-(holds|which)-', o.get('id', '')): qs.append(o)
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(L)
NOUNS = ['shelf', 'hook', 'string', 'table', 'chain', 'hand', 'fence', 'wire', 'roof', 'chair', 'bed', 'rug', 'branch', 'tower']
def noun(label):
    for w in NOUNS:
        if w in label.lower(): return w
    return None
def run(pool, order, falls_rule, tie):
    hit = n = 0
    for q in qs:
        if not q['id'].startswith(pool): continue
        n += 1; opts = q['data']['options']; p = q['prompt'].lower(); pick = None
        if falls_rule:
            no = [o for o in opts if o['label'].startswith('Nothing')]
            if no and ' falls. why' in p: pick = no[0]['id']
        if pick is None:
            pos = [((p.find(noun(o['label'])) if order == 'first' else p.rfind(noun(o['label']))), o['id']) for o in opts if noun(o['label']) and noun(o['label']) in p]
            if pos: pick = (min(pos) if order == 'first' else max(pos))[1]
        if pick is None: pick = opts[0 if tie == 'first' else -1]['id']
        hit += pick == K[q['id']]['answer']
    return f"{hit}/{n}"
for pool in ['c-holds', 'c-which']:
    for order in ['first', 'last']:
        for fr in [False, True]:
            print(pool, f"{order}-heard noun", "with falls->Nothing" if fr else "", run(pool, order, fr, 'first'), run(pool, order, fr, 'last'))
