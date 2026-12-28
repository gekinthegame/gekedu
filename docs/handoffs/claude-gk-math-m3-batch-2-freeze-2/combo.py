"""python3 combo.py <candidate folder>
The combined shortcuts from Chad's Map 3 review (#3606), applied to every check question without using the story or drawing:
  typed answers: the one numeral written exactly once in the question, else one fixed guess (every guess 0 to 10 is tried, the best is kept);
  equation choices: the addition a + b = c when another choice is its partner subtraction; else the subtraction with the largest
    first number (the first such choice on a tie); else the choice sharing its first number with one choice and its result with another;
  "a and b" choices: the choice whose two numbers each repeat in another choice, else a double;
  anything else, or no rule fits: the first choice.
Prints, per lesson, how many of each pool the shortcuts get right and the exact share of mastery and review draws they pass."""
import glob, json, math, re, sys
from itertools import product

EQ = re.compile(r'^(\d+) ([+-]) (\d+) = (\d+)$|^(\d+) = (\d+) ([+-]) (\d+)$')

def parse(label):
    m = EQ.match(label)
    if not m:
        return None
    if m.group(1) is not None:
        return int(m.group(1)), m.group(2), int(m.group(3)), int(m.group(4))
    return int(m.group(6)), m.group(7), int(m.group(8)), int(m.group(5))

def choose(labels):
    eqs = [parse(l) for l in labels]
    if all(eqs):
        for i, (a, op, b, c) in enumerate(eqs):
            if op == '+' and any(e[1] == '-' and e[0] == c and {e[2], e[3]} == {a, b} for e in eqs):
                return i
        subs = [(e[0], i) for i, e in enumerate(eqs) if e[1] == '-']
        if subs:
            top = max(v for v, _ in subs)
            return next(i for v, i in subs if v == top)
        for i, e in enumerate(eqs):
            first = {j for j, o in enumerate(eqs) if j != i and o[0] == e[0]}
            result = {j for j, o in enumerate(eqs) if j != i and o[3] == e[3]}
            if first and result and first != result:
                return i
        return 0
    pairs = [re.match(r'^(\d+) and (\d+)$', l) for l in labels]
    if all(pairs):
        rows = [(int(m.group(1)), int(m.group(2))) for m in pairs]
        for i, (a, b) in enumerate(rows):
            if any(o[0] == a for j, o in enumerate(rows) if j != i) and any(o[1] == b for j, o in enumerate(rows) if j != i):
                return i
        for i, (a, b) in enumerate(rows):
            if a == b:
                return i
    return 0

def right(q, key, fixed):
    want = key[q['id']]['answer']
    if q['type'] == 'number-entry':
        seen = re.findall(r'\d+', q['prompt'])
        once = [n for n in dict.fromkeys(seen) if seen.count(n) == 1]
        guess = int(once[0]) if len(once) == 1 else fixed
        return guess == (want['is'] if isinstance(want, dict) else want)
    labels = [o['label'] for o in q['data']['options']]
    return q['data']['options'][choose(labels)]['id'] == want

def share(draws, hits, need):
    ways = total = 0
    for got in product(*[range(0, d['count'] + 1) for d in draws]):
        n = 1
        for d, g in zip(draws, got):
            n *= math.comb(hits[d['pool']], g) * math.comb(d['size'] - hits[d['pool']], d['count'] - g)
        total += n
        ways += n if sum(got) >= need else 0
    return ways / total

for f in sorted(glob.glob(sys.argv[1] + '/content/lessons/grade-k/math/*/v1/lesson.json')):
    lesson = json.load(open(f)); key = json.load(open(f.replace('lesson.json', 'key.json')))['entries']
    by = {q['id']: q for q in lesson['questions']}
    best = None
    for fixed in range(0, 11):
        hits = {pool: sum(right(by[i], key, fixed) for i in ids) for pool, ids in lesson['pools'].items()}
        out = {}
        for name in ('mastery', 'review'):
            check = lesson['checks'][name]
            draws = [{**d, 'size': len(lesson['pools'][d['pool']])} for d in check['draws']]
            asked = sum(d['count'] for d in draws)
            out[name] = share(draws, hits, math.ceil(asked * check['passPercent'] / 100))
        if best is None or out['mastery'] > best[2]['mastery']:
            best = (fixed, hits, out)
    fixed, hits, out = best
    print(lesson['lessonId'], f'best fixed guess {fixed} |', ', '.join(f'{p} {h}/{len(lesson["pools"][p])}' for p, h in hits.items()), f"| mastery {out['mastery']:.1%}, review {out['review']:.1%}")
