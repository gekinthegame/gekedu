"""Shared builder for Kindergarten Spanish batches (grade-k/spanish, Maps 1-4)."""
import json
import os
import random

THEMES = {
    1: {
        'themeId': 'culture-mexico',
        'version': 1,
        'manifestSha256': '5332a0f8033dc920b8c21ba7f9ed89019de831073f92b8f53027060a51e9763b',
    },
    2: {
        'themeId': 'culture-spain',
        'version': 1,
        'manifestSha256': 'a56353b895937d911e8367a50a74a176a3f58c5ac763ac5186fde58f5285f5cd',
    },
    3: {
        'themeId': 'animals',
        'version': 1,
        'manifestSha256': '6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071',
    },
    4: {
        'themeId': 'culture-peru',
        'version': 1,
        'manifestSha256': '7d3be6164c73d1f4fb5380571ae9f6cc216fb75196b8ff10ffb82885cd65e226',
    },
}


def places(count, choices, seed):
    assert count % choices == 0
    out = [(i % choices) + 1 for i in range(count)]
    rng = random.Random(seed)
    rng.shuffle(out)
    if out == [(i % choices) + 1 for i in range(count)]:
        out[0], out[1] = out[1], out[0]
    return out


def put(right, wrongs, place):
    assert len(wrongs) == 2 and 1 <= place <= 3
    out = list(wrongs)
    out.insert(place - 1, right)
    assert len(set(out)) == 3, out
    return out


def _options(labels):
    return [{'id': f'o{i + 1}', 'label': label} for i, label in enumerate(labels)]


class Lesson:
    def __init__(self, map_num, position, title, skill_id, standard_code, prerequisites):
        self.map_num = map_num
        self.slug = f'm{map_num}-l{position:02d}'
        self.id = f'grade-k/spanish/{self.slug}'
        self.head = {
            'format': 1,
            'lessonId': self.id,
            'version': 1,
            'grade': 0,
            'subject': 'spanish',
            'map': map_num,
            'position': position,
            'title': title,
            'skillId': skill_id,
            'standard': f'spanish/{standard_code}',
            'prerequisites': [f'spanish/{p}' for p in prerequisites],
            'theme': THEMES[map_num],
            'game': None,
            'video': None,
        }
        self.teaching = {'goal': [], 'teach': [], 'worked': []}
        self.questions = []
        self.key = {}
        self.worksheet = {'guided': [], 'independent': [], 'apply': [], 'extension': []}
        self.pools = {}
        self.checks = None
        self.practice_questions = []
        self.practice_entries = {}
        self.practice_pools = {}

    def text(self, section, bid, text):
        self.teaching[section].append({'id': bid, 'kind': 'text', 'text': text})

    def step(self, bid, text):
        self.teaching['worked'].append({'id': bid, 'kind': 'step', 'text': text})

    def items(self, section, bid, items):
        self.teaching[section].append({'id': bid, 'kind': 'list', 'items': items})

    def word(self, bid, term, meaning):
        self.teaching['goal'].append({'id': bid, 'kind': 'vocabulary', 'term': term, 'meaning': meaning})

    def one(self, qid, prompt, options, right_place, why, where, hint=None):
        assert len(options) == 3 and 1 <= right_place <= 3, (qid, options, right_place)
        assert len(prompt) <= 600, qid
        for label in options:
            assert 1 <= len(label) <= 60, (qid, label)
        q = {'id': qid, 'type': 'choose-one', 'prompt': prompt, 'data': {'options': _options(options)}}
        if hint is not None:
            assert where == 'guided', qid
            q['hint'] = hint
        entry = {'answer': f'o{right_place}', 'explanation': why}
        if where.startswith('practice:'):
            pname = where.split(':', 1)[1]
            assert len(prompt) <= 280, (qid, len(prompt))
            for label in options:
                assert len(label) <= 45, (qid, label, len(label))
            assert qid not in self.practice_entries and qid not in self.key, qid
            self.practice_questions.append(q)
            self.practice_entries[qid] = entry
            self.practice_pools.setdefault(pname, []).append(qid)
            return
        assert qid not in self.key and qid not in self.practice_entries, qid
        self.questions.append(q)
        self.key[qid] = entry
        if where in self.worksheet:
            self.worksheet[where].append(qid)
        elif where.startswith('pool:'):
            assert hint is None, qid
            pname = where.split(':', 1)[1]
            self.pools.setdefault(pname, []).append(qid)
        else:
            raise AssertionError(f'Unknown where: {where}')

    def written(self, qid, prompt, guide, sample, where):
        assert where in ('apply', 'extension'), where
        assert qid not in self.key and qid not in self.practice_entries, qid
        self.questions.append({'id': qid, 'type': 'written', 'prompt': prompt, 'data': {}})
        self.key[qid] = {'guide': list(guide) if isinstance(guide, (list, tuple)) else [guide], 'sample': sample}
        self.worksheet[where].append(qid)

    def set_checks(self, pool_a, pool_b):
        assert len(self.pools[pool_a]) == 12 and len(self.pools[pool_b]) == 12
        assert len(self.practice_pools[pool_a]) == 6 and len(self.practice_pools[pool_b]) == 6
        self.checks = {
            'mastery': {
                'passPercent': 75,
                'draws': [{'pool': pool_a, 'count': 4}, {'pool': pool_b, 'count': 4}],
            },
            'review': {
                'passPercent': 80,
                'draws': [{'pool': pool_a, 'count': 2}, {'pool': pool_b, 'count': 3}],
            },
        }

    def write(self, batch_dir, notes):
        assert len(self.worksheet['guided']) == 3
        assert len(self.worksheet['independent']) == 6
        assert len(self.worksheet['apply']) == 1
        assert len(self.worksheet['extension']) == 1
        assert len(self.questions) == 35
        assert len(self.practice_questions) == 12
        assert self.checks is not None

        lesson = {
            **self.head,
            'teaching': self.teaching,
            'questions': self.questions,
            'families': [],
            'pools': self.pools,
            'worksheet': self.worksheet,
            'stages': [],
            'checks': self.checks,
            'print': {'student': ['print/student.html'], 'guide': 'print/parent-guide.html'},
        }
        lesson_dir = os.path.join(batch_dir, 'candidate', 'content', 'lessons', 'grade-k', 'spanish', self.slug)
        v1_dir = os.path.join(lesson_dir, 'v1')
        os.makedirs(v1_dir, exist_ok=True)
        practice_dir = os.path.join(batch_dir, 'private-practice')
        os.makedirs(practice_dir, exist_ok=True)

        def dump(path, obj):
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(obj, f, ensure_ascii=False, indent=2)
                f.write('\n')

        dump(os.path.join(v1_dir, 'lesson.json'), lesson)
        dump(os.path.join(v1_dir, 'key.json'), {'format': 1, 'lessonId': self.id, 'version': 1, 'entries': self.key})
        dump(os.path.join(lesson_dir, 'parent-notes.json'), {'format': 1, 'lessonId': self.id, **notes})
        dump(os.path.join(practice_dir, f'{self.slug}.json'), {
            'status': 'Unapplied private practice for independent review. Keep keys outside the player.',
            'lessonId': self.id,
            'questions': self.practice_questions,
            'entries': self.practice_entries,
            'pools': self.practice_pools,
        })
        return v1_dir
