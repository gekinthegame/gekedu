"""Wordless shortcut rules on a staged lesson's check pools: python3 sciprobe.py <candidate root> [subject]
For each rule: hits per pool, and the exact share of mastery and review sets (drawn without replacement) that the
rule alone would pass at 75%. Rules use only the choices, never the words of the question."""
import glob, json, math, sys
from collections import Counter
from itertools import product


def share(pools, draws, hits, need):
    """Exact chance of at least `need` right when each pool gives `count` questions and the rule is right on hits[pool]."""
    dist = {0: 1.0}
    for d in draws:
        n, k, h = len(pools[d['pool']]), d['count'], hits[d['pool']]
        nxt = Counter()
        for got, p in dist.items():
            for x in range(0, min(k, h) + 1):
                if k - x <= n - h:
                    nxt[got + x] += p * math.comb(h, x) * math.comb(n - h, k - x) / math.comb(n, k)
        dist = nxt
    return sum(p for got, p in dist.items() if got >= need)


subject = sys.argv[2] if len(sys.argv) > 2 else 'science'
for f in sorted(glob.glob(f'{sys.argv[1]}/content/lessons/grade-k/{subject}/*/v1/lesson.json')):
    lesson = json.load(open(f)); key = json.load(open(f.replace('lesson.json', 'key.json')))['entries']
    q = {x['id']: x for x in lesson['questions']}
    pools = {d['pool']: lesson['pools'][d['pool']] for d in lesson['checks']['mastery']['draws']}
    texts = Counter(o['label'] for p in pools.values() for i in p if q[i]['type'] == 'choose-one' for o in q[i]['data']['options'])
    # the label that is most often right across the pools, for "pick this label whenever it is offered"; a label offered
    # in only one question is left out, since knowing it is right there is knowing the key
    rights = Counter(next(o['label'] for o in q[i]['data']['options'] if o['id'] == key[i]['answer'])
                     for p in pools.values() for i in p if q[i]['type'] == 'choose-one')
    def pick(rule, opts):
        labels = [o['label'] for o in opts]
        if rule == 'first': return opts[0]['id']
        if rule == 'second': return opts[1]['id']
        if rule == 'last': return opts[-1]['id']
        if rule == 'longest': return opts[max(range(len(opts)), key=lambda i: (len(labels[i]), -i))]['id']
        if rule == 'shortest': return opts[min(range(len(opts)), key=lambda i: (len(labels[i]), i))]['id']
        if rule == 'most-often-right label': return opts[max(range(len(opts)), key=lambda i: (rights[labels[i]] if texts[labels[i]] > 1 else 0, -i))]['id']
        if rule == 'least-offered label': return opts[min(range(len(opts)), key=lambda i: (texts[labels[i]], i))]['id']
        if rule == 'most-offered label': return opts[max(range(len(opts)), key=lambda i: (texts[labels[i]], -i))]['id']
    print(lesson['lessonId'])
    for rule in ['first', 'second', 'last', 'longest', 'shortest', 'most-often-right label', 'least-offered label', 'most-offered label']:
        hits = {name: sum(q[i]['type'] == 'choose-one' and pick(rule, q[i]['data']['options']) == key[i]['answer'] for i in ids) for name, ids in pools.items()}
        out = []
        for kind in ('mastery', 'review'):
            draws = lesson['checks'][kind]['draws']; total = sum(d['count'] for d in draws)
            out.append(f"{kind} {100 * share(pools, draws, hits, math.ceil(total * lesson['checks'][kind]['passPercent'] / 100)):.1f}%")
        print(f"  {rule:24s}", ', '.join(f'{n} {hits[n]}/{len(pools[n])}' for n in pools), '|', ', '.join(out))
    for name, ids in pools.items():
        place = Counter(key[i]['answer'] for i in ids if q[i]['type'] == 'choose-one')
        print(f"  places {name}: {dict(sorted(place.items()))}")
