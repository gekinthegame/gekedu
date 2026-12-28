"""Chad's KS4-01 shortcut: pick the pair whose two names are both in other choices. python3 namecue.py candidate"""
import json, re, sys
d = sys.argv[1] + '/content/lessons/grade-k/science/m4-l01/v1/'
L = json.load(open(d + 'lesson.json')); K = json.load(open(d + 'key.json'))['entries']
qs = []
def walk(o):
    if isinstance(o, dict):
        if re.match(r'c-(looks|does)', str(o.get('id', ''))): qs.append(o)
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(L)
hit = picked = 0
for q in qs:
    opts = q['data']['options']
    names = [re.sub(r'^An? ', '', o['label']).split(' and an ') if ' and an ' in o['label'] else re.sub(r'^An? ', '', o['label']).split(' and a ') for o in opts]
    cnt = {}
    for ns in names:
        for x in ns: cnt[x] = cnt.get(x, 0) + 1
    pick = [o['id'] for o, ns in zip(opts, names) if all(cnt[x] > 1 for x in ns)]
    if len(pick) == 1:
        picked += 1; hit += pick[0] == K[q['id']]['answer']
print(f"questions: {len(qs)}; rule picks one pair in {picked}; right in {hit}")
