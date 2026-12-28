"""Fact-family separation for Grade 1 Map 2: python3 famcheck.py <candidate root> <private-practice dir> <lesson slug>...
For every question it finds each a + b or a − b (also a + b + c) in the prompt and choices, and takes the family as the set
{a, b, result}. It prints any family that a check question shares with a worksheet or a practice question."""
import json, re, sys
OP = re.compile(r'(\d+)\s*([+−-])\s*(\d+)(?:\s*\+\s*(\d+))?')
def fams(text):
    out = set()
    for a, op, b, c in OP.findall(text):
        a, b = int(a), int(b)
        if c:
            out.add(('three', tuple(sorted((a, b, int(c))))))
            continue
        r = a + b if op == '+' else a - b
        if r >= 0:
            out.add(frozenset((a, b, r)) if op == '+' else frozenset((b, r, a)))
    return out
def qfams(q):
    t = q.get('prompt', '') + ' ' + ' '.join(o['label'] for o in q.get('data', {}).get('options', []))
    return fams(t)
root, pp = sys.argv[1], sys.argv[2]
bad = 0
for slug in sys.argv[3:]:
    d = json.load(open(f'{root}/content/lessons/grade-1/math/{slug}/v1/lesson.json'))
    ws = set(sum(d['worksheet'].values(), []))
    checks = {i for p in d['pools'].values() for i in p}
    qs = {q['id']: q for q in d['questions']}
    try:
        pr = json.load(open(f'{pp}/{slug}.json'))['questions']
    except FileNotFoundError:
        pr = []
    cf = {}
    for i in checks:
        for f in qfams(qs[i]):
            cf.setdefault(f, []).append(i)
    teach = [{'id': b['id'], 'prompt': ' '.join([b.get('text', '')] + b.get('items', []))} for sec in d['teaching'].values() for b in sec]
    for part, items in (('worksheet', [qs[i] for i in ws]), ('practice', pr), ('teaching', teach)):
        for q in items:
            for f in qfams(q) & set(cf):
                bad += 1
                print(f'{slug}: {part} {q["id"]} shares {sorted(f) if not isinstance(f, tuple) else f} with {cf[f][:3]}')
print('shared families:', bad)
