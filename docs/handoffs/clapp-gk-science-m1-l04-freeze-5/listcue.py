"""Text-pattern rules on L04 c-best (which child's list is true), both tie directions. python3 listcue.py candidate"""
import json, re, sys
d = sys.argv[1] + '/content/lessons/grade-k/science/m1-l04/v1/'
L = json.load(open(d + 'lesson.json')); K = json.load(open(d + 'key.json'))['entries']
qs = []
def walk(o):
    if isinstance(o, dict):
        if str(o.get('id', '')).startswith('c-best'): qs.append(o)
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(L)
RULES = [('most words', lambda v: v[0]), ('fewest words', lambda v: -v[0]), ('most commas', lambda v: v[1]), ('fewest commas', lambda v: -v[1]),
         ('fewest commas, lists with a comma only', lambda v: -v[1] if v[1] else -99), ('most letters', lambda v: v[2]), ('fewest letters', lambda v: -v[2]),
         ('most parts repeated in another list', lambda v: v[3]), ('fewest parts repeated in another list', lambda v: -v[3]),
         ('most parts told only once', lambda v: v[4]), ('fewest parts told only once', lambda v: -v[4]),
         ('most last words matched in the same place', lambda v: v[5]), ('fewest last words matched in the same place', lambda v: -v[5]),
         ('most last words matched anywhere', lambda v: v[6]), ('fewest last words matched anywhere', lambda v: -v[6])]
res = {}
for q in qs:
    sents = re.findall(r"(Kai|Lulu|Ben)'s [a-z]+ has ([^.]*)\.", q['prompt'])
    assert len(sents) == 3, q['id']
    ans = [o['label'] for o in q['data']['options'] if o['id'] == K[q['id']]['answer']][0]
    parts = {n: [p.strip() for p in re.split(r', | and ', t)] for n, t in sents}
    rep = {n: sum(any(p in parts[m] for m in parts if m != n) for p in parts[n]) for n in parts}
    once = {n: 4 - rep[n] for n in parts}
    # Chad #3731: last word of each part against the same place in another list, not counted when the part starts with "no".
    last = {n: sum((not p.startswith('no ')) and any(len(parts[m]) > i and parts[m][i].split()[-1] == p.split()[-1] for m in parts if m != n)
                   for i, p in enumerate(parts[n])) for n in parts}
    lastany = {n: sum(any(p.split()[-1] in [q.split()[-1] for q in parts[m]] for m in parts if m != n) for p in parts[n]) for n in parts}
    feats = {n: (len(t.split()), t.count(','), len(t), rep[n], once[n], last[n], lastany[n]) for n, t in sents}
    names = [n for n, _ in sents]
    for rule, f in RULES:
        top = max(f(feats[n]) for n in names); tied = [n for n in names if f(feats[n]) == top]
        r = res.setdefault(rule, [0, 0]); r[0] += tied[0] == ans; r[1] += tied[-1] == ans
    for pos in range(3):
        r = res.setdefault(f'child told #{pos + 1}', [0, 0]); r[0] += names[pos] == ans; r[1] += names[pos] == ans
print(f"c-best questions: {len(qs)}")
for k, v in res.items(): print(f"{k}: first on ties {v[0]}/{len(qs)}, last on ties {v[1]}/{len(qs)}")
