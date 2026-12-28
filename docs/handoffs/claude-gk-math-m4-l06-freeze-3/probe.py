"""What share of mastery and review draws would a child pass who answers by a rule and not by the mathematics?
   python3 probe.py <candidate root>
Rules tried on every check question: always the first, second, third or last choice; the middle-sized and the largest and
smallest numeric choice; the smallest and the largest choice ending in 0; the choice whose sum or difference is least, middle or greatest; among lists, the one that shares a first, middle or last entry with the most other choices, the first list that ends with its greatest number, and the first that starts with its least; for a typed number, the first, the last, the largest and the smallest number said in the question.
Each rule's hits in a pool give, exactly, the share of draws that reach the pass mark (hypergeometric, pools independent)."""
import glob, json, math, re, sys
from itertools import product


def answer(rule, q):
    if q['type'] == 'choose-one':
        labels = [o['label'] for o in q['data']['options']]
        if rule in ('first', 'second', 'third', 'last'):
            i = {'first': 0, 'second': 1, 'third': 2, 'last': len(labels) - 1}[rule]
            return f'o{i + 1}' if i < len(labels) else None
        if rule == 'shared-columns':
            # Blind to the question and to the values: among lists of the same length, the one choice that shares a first,
            # middle or last entry with the most other choices.
            rows = [[x.strip() for x in l.split(',')] for l in labels]
            if len({len(r) for r in rows}) != 1 or len(rows[0]) < 2:
                return None
            score = [sum(any(a == b for a, b in zip(r, o)) for o in rows if o is not r) for r in rows]
            return f'o{score.index(max(score)) + 1}' if score.count(max(score)) == 1 else None
        if rule in ('greatest-last', 'least-first'):
            rows = [[int(x) for x in re.findall(r'\d+', l)] for l in labels]
            if not all(len(r) >= 3 for r in rows) or any(not re.fullmatch(r'[\d, ]+', l) for l in labels):
                return None
            fits = [i for i, r in enumerate(rows) if (r[-1] == max(r) if rule == 'greatest-last' else r[0] == min(r))]
            return f'o{fits[0] + 1}' if fits else None
        if rule.endswith('-round'):
            # Blind to the question: the smallest or largest choice that is a plain number ending in 0.
            round_ = [(int(l), i) for i, l in enumerate(labels) if re.fullmatch(r'\d*0', l)]
            return f"o{(min(round_) if rule == 'smallest-round' else max(round_))[1] + 1}" if round_ else None
        if rule.endswith('-value'):
            # Blind to the question: work out each choice's first sum or difference and take the least or greatest.
            found = [re.search(r'(\d+) ([+-]) (\d+)', l) for l in labels]
            if not all(found):
                return None
            vals = [int(m[1]) + int(m[3]) if m[2] == '+' else int(m[1]) - int(m[3]) for m in found]
            want = {'least-value': min(vals), 'greatest-value': max(vals), 'middle-value': sorted(vals)[len(vals) // 2]}[rule]
            return f'o{vals.index(want) + 1}' if vals.count(want) == 1 else None
        nums = [[int(x) for x in re.findall(r'\d+', l)] or [l.count('●')] for l in labels]
        cols = [c for c in range(min(map(len, nums))) if len({v[c] for v in nums}) == len(nums)]
        if not cols:
            return None
        vals = [v[cols[0]] for v in nums]
        want = {'middle': sorted(vals)[len(vals) // 2], 'largest': max(vals), 'smallest': min(vals)}.get(rule)
        return None if want is None else f'o{vals.index(want) + 1}'
    said = [int(x) for x in re.findall(r'\d+', q['prompt'])]
    if not said:
        return None
    return {'first': said[0], 'last': said[-1], 'largest': max(said), 'smallest': min(said)}.get(rule)


def right(q, key, given):
    a = key[q['id']]['answer']
    return given is not None and (a == given if isinstance(a, str) else a.get('is') == given)


def share(draws, hits, need):
    """Exact share of draws with at least `need` right, when hits[pool] of the pool's questions are answered right."""
    ways = total = 0
    spans = [range(0, d['count'] + 1) for d in draws]
    for got in product(*spans):
        n = 1
        for d, g in zip(draws, got):
            size, h = d['size'], hits[d['pool']]
            n *= math.comb(h, g) * math.comb(size - h, d['count'] - g)
        total += n
        ways += n if sum(got) >= need else 0
    return ways / total


RULES = ['first', 'second', 'third', 'last', 'middle', 'largest', 'smallest', 'smallest-round', 'largest-round', 'least-value', 'middle-value', 'greatest-value', 'shared-columns', 'greatest-last', 'least-first']
for f in sorted(glob.glob(sys.argv[1] + '/content/lessons/grade-k/math/*/v1/lesson.json')):
    lesson = json.load(open(f))
    key = json.load(open(f.replace('lesson.json', 'key.json')))['entries']
    by = {q['id']: q for q in lesson['questions']}
    print(lesson['lessonId'])
    for rule in RULES:
        hits = {pool: sum(right(by[i], key, answer(rule, by[i])) for i in ids) for pool, ids in lesson['pools'].items()}
        line = []
        for name in ('mastery', 'review'):
            check = lesson['checks'][name]
            draws = [{**d, 'size': len(lesson['pools'][d['pool']])} for d in check['draws']]
            asked = sum(d['count'] for d in draws)
            need = math.ceil(asked * check['passPercent'] / 100)
            line.append(f"{name} {share(draws, hits, need):.1%}")
        print(f"  {rule:9}", ', '.join(f'{p} {h}/{len(lesson["pools"][p])}' for p, h in hits.items()), '|', ', '.join(line))
