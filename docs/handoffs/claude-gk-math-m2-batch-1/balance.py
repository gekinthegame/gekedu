"""For each check pool of a lesson: where the right choice sits, and its rank among numeric choices."""
import json, sys, re, collections, glob
for f in sorted(glob.glob(sys.argv[1] + '/candidate/content/lessons/grade-k/math/*/v1/lesson.json')):
    d = json.load(open(f)); k = json.load(open(f.replace('lesson.json', 'key.json')))['entries']
    for pool, ids in d['pools'].items():
        pos, rank, n = collections.Counter(), collections.Counter(), 0
        for q in d['questions']:
            if q['id'] not in ids or q['type'] != 'choose-one': continue
            n += 1; a = k[q['id']]['answer']; pos[a] += 1
            labels = [o['label'] for o in q['data']['options']]
            nums = [[int(x) for x in re.findall(r'\d+', l)] or [l.count('●')] for l in labels]
            # the number that differs between choices
            cols = [c for c in range(min(map(len, nums))) if len({v[c] for v in nums}) == len(nums)]
            if cols:
                vals = [v[cols[0]] for v in nums]; r = sorted(vals).index(vals[int(a[1:]) - 1])
                rank[['least', 'middle', 'greatest'][r] if len(vals) == 3 else r] += 1
        if n: print(d['lessonId'][-6:], pool, n, 'place', dict(sorted(pos.items())), 'rank', dict(rank))
