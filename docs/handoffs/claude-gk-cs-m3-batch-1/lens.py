"""Right-answer length rank per pool question: python3 lens.py <candidate root> <lesson, e.g. m3-l03>."""
import json, sys
d = f'{sys.argv[1]}/content/lessons/grade-k/computer-science/{sys.argv[2]}/v1'
k = json.load(open(f'{d}/key.json'))['entries']
for q in json.load(open(f'{d}/lesson.json'))['questions']:
    if not q['id'].startswith('c-'):
        continue
    ans = k[q['id']]['answer']
    opts = {o['id']: len(o['label']) for o in q['data']['options']}
    r = sorted(opts.values()).index(opts[ans])
    print(q['id'], 'SML'[r], opts[ans], sorted(v for i, v in opts.items() if i != ans))
