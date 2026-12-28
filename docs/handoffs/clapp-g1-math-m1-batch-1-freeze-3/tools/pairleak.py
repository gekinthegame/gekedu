"""Neighbour-pair separation for Grade 1 Map 1 counting lessons: python3 pairleak.py <candidate root> <practice dir> <slug>...
A check's fact is the pair {last number shown or start number, answer}. A worksheet or practice item reveals every pair of
neighbouring numbers in its sequence and answer. It prints any check fact, in either direction, that another item reveals,
and any which-number check answer that a practice sequence shows."""
import json, re, sys
def nums(t): return [int(x) for x in re.findall(r'\d+', t)]
def facts(q, ans):
    p = q['prompt']
    if p.startswith(('Count on', 'Count back', 'Count by')):
        seq = nums(p.split(':', 1)[1])
        return {frozenset((a, b)) for a, b in zip(seq, seq[1:] + [ans])}
    m = re.match(r'What number is (ten|one) (more|less) than (\d+)\?', p)
    if m:
        return {frozenset((int(m.group(3)), ans))}
    m = re.match(r'Bramble is on (\d+) and moves to (\d+)', p)
    if m:
        return {frozenset((int(m.group(1)), int(m.group(2))))}
    return set()
def answer(q, e):
    a = e['answer']
    if isinstance(a, dict): return a['is']
    lab = [o['label'] for o in q['data']['options'] if o['id'] == a][0]
    return int(lab) if lab.isdigit() else None
root, pp = sys.argv[1], sys.argv[2]
bad = 0
for slug in sys.argv[3:]:
    r = f'{root}/content/lessons/grade-1/math/{slug}/v1/'
    d = json.load(open(r + 'lesson.json')); k = json.load(open(r + 'key.json'))['entries']
    p = json.load(open(f'{pp}/{slug}.json'))
    qs = {q['id']: q for q in d['questions']}
    checks = [i for v in d['pools'].values() for i in v]
    cf = {}
    for i in checks:
        q = qs[i]; a = answer(q, k[i])
        f = facts(q, a)
        if p and q['prompt'].startswith(('Count on', 'Count back', 'Count by')):
            f = {frozenset((nums(q['prompt'].split(':', 1)[1])[-1], a))}
        for x in f: cf.setdefault(x, []).append(i)
    said = {}
    for i in d['pools'].get('which-number', []):
        said.setdefault(re.search(r'by (\d)s', qs[i]['prompt']).group(1), set()).add(answer(qs[i], k[i]))
    others = [(i, qs[i], k[i]) for i in sum(d['worksheet'].values(), []) if qs[i]['type'] != 'written'] + [(q['id'], q, p['entries'][q['id']]) for q in p['questions']]
    for i, q, e in others:
        a = answer(q, e)
        for x in facts(q, a):
            if x in cf: bad += 1; print(slug, i, sorted(x), 'reveals', cf[x])
        if i.startswith('play') and q['prompt'].startswith('Count by'):
            shown = set(nums(q['prompt'].split(':', 1)[1]) + [a]) & said.get(re.search(r'by (\d)s', q['prompt']).group(1), set())
            if shown: bad += 1; print(slug, i, 'shows which-number answer', sorted(shown))
print('pair leaks:', bad)
