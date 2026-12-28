"""Story-problem family separation: python3 storyfam.py <candidate root> <practice dir> <slug>. Family = numbers in the
prompt plus the typed answer (choose-one: numbers in the prompt and the right label)."""
import json, re, sys
root, pp, slug = sys.argv[1:4]
r = f'{root}/content/lessons/grade-1/math/{slug}/v1/'
d = json.load(open(r + 'lesson.json')); k = json.load(open(r + 'key.json'))['entries']
try:
    p = json.load(open(f'{pp}/{slug}.json'))
except FileNotFoundError:
    p = {'questions': [], 'entries': {}}
def fam(q, e):
    nums = [int(x) for x in re.findall(r'\d+', q['prompt'])]
    a = e.get('answer')
    if isinstance(a, dict):
        nums.append(a['is'])
    elif isinstance(a, str):
        lab = [o['label'] for o in q['data']['options'] if o['id'] == a][0]
        nums += [int(x) for x in re.findall(r'\d+', lab)]
    return frozenset(nums)
qs = {q['id']: q for q in d['questions']}
checks = {i for v in d['pools'].values() for i in v}
cf = {}
for i in checks:
    cf.setdefault(fam(qs[i], k[i]), []).append(i)
bad = 0
for i in sum(d['worksheet'].values(), []):
    if qs[i]['type'] == 'written':
        continue
    f = fam(qs[i], k[i])
    if f in cf: bad += 1; print('worksheet', i, sorted(f), cf[f])
for q in p['questions']:
    f = fam(q, p['entries'][q['id']])
    if f in cf: bad += 1; print('practice', q['id'], sorted(f), cf[f])
print(slug, 'shared:', bad)
