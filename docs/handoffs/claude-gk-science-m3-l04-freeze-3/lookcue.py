"""Cue test for M3-L04: can c-look be answered from the story's verb, or c-belong from the article or length of a choice?
python3 lookcue.py candidate"""
import json, sys, re
d = f"{sys.argv[1]}/content/lessons/grade-k/science/m3-l04/v1"
L = json.load(open(f"{d}/lesson.json")); K = json.load(open(f"{d}/key.json"))['entries']
qs = {q['id']: q for q in L['questions']}
def score(pool, pick):
    ids = [i for i in qs if i.startswith(pool)]
    return f"{sum(pick(qs[i])['id'] == K[i]['answer'] for i in ids)}/{len(ids)}"
LABEL = {'big': 'It looks big', 'small': 'It looks small', 'too small': 'It is too small to see'}
def by(q, word): return next(o for o in q['data']['options'] if o['label'] == LABEL[word])
import itertools
verbs = ['Cosmo stands', 'for one', 'looks up', 'looks at']
best = 0
for combo in itertools.product(['big', 'small', 'too small'], repeat=len(verbs) + 1):
    def pick(q, combo=combo):
        for v, a in zip(verbs, combo):
            if v in q['prompt']: return by(q, a)
        return by(q, combo[-1])
    n = int(score('c-look', pick).split('/')[0]); best = max(best, n)
print("c-look: best rule that maps the story's verb phrase to an answer:", f"{best}/12")
grp = lambda q: 'big' if 'look big' in q['prompt'] else 'small' if 'look small' in q['prompt'] else 'none'
best = 0
for combo in itertools.product(['short', 'mid', 'long'], repeat=3):
    def pick(q, combo=combo):
        o = sorted(q['data']['options'], key=lambda x: len(x['label']))
        return o[['short', 'mid', 'long'].index(combo[['big', 'small', 'none'].index(grp(q))])]
    best = max(best, int(score('c-belong', pick).split('/')[0]))
print("c-belong: best rule that maps the group to the shortest, middle or longest choice:", f"{best}/12")
arts = sorted({o['label'].split()[0] for i in qs if i.startswith('c-belong') for o in qs[i]['data']['options']})
print("c-belong: first words of choices:", arts)
