#!/usr/bin/env python3
"""Anti-shortcut, alpha-balance, shared-set, hint-leak, and formatting probe for K Spanish batches."""
import json
import os
import sys
from collections import Counter

batch_dir = os.path.abspath(sys.argv[1])
slugs = sys.argv[2:]
assert slugs, 'Usage: python3 probe.py <batch_dir> m1-l02 ...'


def pick_rule(rule, opts, rights, texts):
    labels = [o['label'] for o in opts]
    if rule == 'first':
        return opts[0]['id']
    if rule == 'second':
        return opts[1]['id']
    if rule == 'last':
        return opts[-1]['id']
    if rule == 'chars-min-first':
        return opts[min(range(len(opts)), key=lambda i: (len(labels[i]), i))]['id']
    if rule == 'chars-min-last':
        return opts[min(range(len(opts)), key=lambda i: (len(labels[i]), -i))]['id']
    if rule == 'chars-max-first':
        return opts[max(range(len(opts)), key=lambda i: (len(labels[i]), -i))]['id']
    if rule == 'chars-max-last':
        return opts[max(range(len(opts)), key=lambda i: (len(labels[i]), i))]['id']
    if rule == 'words-min-first':
        return opts[min(range(len(opts)), key=lambda i: (len(labels[i].split()), i))]['id']
    if rule == 'words-min-last':
        return opts[min(range(len(opts)), key=lambda i: (len(labels[i].split()), -i))]['id']
    if rule == 'words-max-first':
        return opts[max(range(len(opts)), key=lambda i: (len(labels[i].split()), -i))]['id']
    if rule == 'words-max-last':
        return opts[max(range(len(opts)), key=lambda i: (len(labels[i].split()), i))]['id']
    if rule == 'most-often-right-label':
        return opts[max(range(len(opts)), key=lambda i: (rights[labels[i]] if texts[labels[i]] > 1 else 0, -i))]['id']
    raise ValueError(rule)


def byset_lookup_max(qs, entries):
    by_set = {}
    for q in qs:
        sig = tuple(sorted(o['label'] for o in q['data']['options']))
        rl = next(o['label'] for o in q['data']['options'] if o['id'] == entries[q['id']]['answer'])
        by_set.setdefault(sig, Counter())[rl] += 1
    return sum(max(c.values()) for c in by_set.values())


RULES = [
    'first', 'second', 'last',
    'chars-min-first', 'chars-min-last', 'chars-max-first', 'chars-max-last',
    'words-min-first', 'words-min-last', 'words-max-first', 'words-max-last',
    'most-often-right-label',
]

failures = []
for slug in slugs:
    v1 = os.path.join(batch_dir, 'candidate/content/lessons/grade-k/spanish', slug, 'v1')
    lesson = json.load(open(os.path.join(v1, 'lesson.json'), encoding='utf-8'))
    key = json.load(open(os.path.join(v1, 'key.json'), encoding='utf-8'))['entries']
    practice = json.load(open(os.path.join(batch_dir, 'private-practice', f'{slug}.json'), encoding='utf-8'))

    qmap = {q['id']: q for q in lesson['questions']}
    pmap = {q['id']: q for q in practice['questions']}
    assert set(qmap).isdisjoint(set(pmap))

    all_prompts = [q['prompt'].strip().lower() for q in lesson['questions'] + practice['questions']]
    if len(all_prompts) != len(set(all_prompts)):
        failures.append(f'{slug}: duplicate prompt detected across worksheet/checks/practice')

    for qid in lesson['worksheet']['guided']:
        q = qmap[qid]
        hint = q.get('hint', '').lower()
        rl = next(o['label'] for o in q['data']['options'] if o['id'] == key[qid]['answer']).lower()
        if rl in hint:
            failures.append(f'{slug} {qid}: right label {rl!r} leaked in hint {hint!r}')

    all_groups = [(pname, [qmap[i] for i in ids], key) for pname, ids in lesson['pools'].items()]
    all_groups.append(('practice-all-12', practice['questions'], practice['entries']))

    for pname, ids in practice['pools'].items():
        slots = Counter(practice['entries'][i]['answer'] for i in ids)
        if dict(slots) != {'o1': 2, 'o2': 2, 'o3': 2}:
            failures.append(f'{slug} practice half {pname}: {dict(slots)} != 2/2/2')

    print(f'=== {lesson["lessonId"]} ===')
    for gname, qs, entries in all_groups:
        assert len(qs) == 12
        slots = Counter(entries[q['id']]['answer'] for q in qs)
        if dict(slots) != {'o1': 4, 'o2': 4, 'o3': 4}:
            failures.append(f'{slug} {gname}: {dict(slots)} != 4/4/4')
        seq = [entries[q['id']]['answer'] for q in qs]
        if seq == [f'o{(i % 3) + 1}' for i in range(len(qs))]:
            failures.append(f'{slug} {gname}: cycling answer order')

        texts = Counter(o['label'] for q in qs for o in q['data']['options'])
        rights = Counter(next(o['label'] for o in q['data']['options'] if o['id'] == entries[q['id']]['answer']) for q in qs)
        max_len_hits = 0
        for r in RULES:
            hits = sum(pick_rule(r, q['data']['options'], rights, texts) == entries[q['id']]['answer'] for q in qs)
            if r.startswith(('chars-', 'words-')) and hits > 5:
                failures.append(f'{slug} {gname}: {r} scored {hits}/12 (> 5)')
            if r in ('first', 'second', 'last') and hits != 4:
                failures.append(f'{slug} {gname}: {r} scored {hits}/12 (!= 4)')
            if r == 'most-often-right-label' and hits > 5:
                failures.append(f'{slug} {gname}: {r} scored {hits}/12 (> 5)')
            if r.startswith(('chars-', 'words-')):
                max_len_hits = max(max_len_hits, hits)
        af = sum(sorted(o['label'].lower() for o in q['data']['options'])[0] == next(o['label'].lower() for o in q['data']['options'] if o['id'] == entries[q['id']]['answer']) for q in qs)
        al = sum(sorted(o['label'].lower() for o in q['data']['options'])[-1] == next(o['label'].lower() for o in q['data']['options'] if o['id'] == entries[q['id']]['answer']) for q in qs)
        if af > 5:
            failures.append(f'{slug} {gname}: alphaFirst scored {af}/12 (> 5)')
        if al > 5:
            failures.append(f'{slug} {gname}: alphaLast scored {al}/12 (> 5)')
        byset = byset_lookup_max(qs, entries)
        sigs = Counter(tuple(sorted(o['label'] for o in q['data']['options'])) for q in qs)
        if any(c > 1 for c in sigs.values()):
            shared = sum(
                max(Counter(next(o['label'] for o in q['data']['options'] if o['id'] == entries[q['id']]['answer'])
                            for q in qs if tuple(sorted(o['label'] for o in q['data']['options'])) == sig).values())
                for sig, cnt in sigs.items() if cnt > 1
            )
            if shared > 4:
                failures.append(f'{slug} {gname}: shared-set lookup scored {shared}/12 (> 4)')
        print(f'  {gname:24s}: slots={dict(sorted(slots.items()))} maxLen={max_len_hits}/12 alphaF={af}/12 alphaL={al}/12 bySet={byset}/12')

if failures:
    print('FAILURES:')
    for f in failures:
        print(' -', f)
    sys.exit(1)
print('ALL PROBE CHECKS PASSED')
