"""Chad's choice-only rule on which-word-was-typed (room #3781): take the most common letter in each place across the
three choices, never reading the prompt. Ties are broken toward the first, the second or the last choice in turn.
python3 majority.py <candidate root>"""
import json, sys
from collections import Counter
d = sys.argv[1] + '/content/lessons/grade-k/computer-science/m1-l05/v1/'
lesson = json.load(open(d + 'lesson.json')); key = json.load(open(d + 'key.json'))['entries']
for tie in (0, 1, 2):
    hits = 0
    for q in lesson['questions']:
        if q['id'] in lesson['pools']['which-word-was-typed']:
            words = [o['label'] for o in q['data']['options']]; ids = [o['id'] for o in q['data']['options']]
            score = [sum(Counter(col)[w[i]] for i, col in enumerate(zip(*words))) for w in words]
            best = [i for i, x in enumerate(score) if x == max(score)]
            pick = best[min(tie, len(best) - 1)] if len(best) > 1 else best[0]
            hits += ids[pick] == key[q['id']]['answer']
    print(f"most common letter in each place, ties to choice {['first', 'second', 'last'][tie]} of those tied: {hits}/12")
