"""Helpers for writing one Kindergarten math lesson's lesson.json, key.json and parent-notes.json together,
so a question and its key entry cannot drift apart. Adapted from the Grade 3 helper (claude-g3-math-*/g3math.py)."""
import json
import os

SUBJECT = 'math'
THEMES = {
    1: {"themeId": "animals", "version": 1, "manifestSha256": "6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071"},
    2: {"themeId": "space-adventures", "version": 1, "manifestSha256": "61db44e1380c7df315ed40cbe9bb86de9d333a00091efc0d7b046d154c9fe356"},
    3: {"themeId": "robots-and-inventors", "version": 1, "manifestSha256": "2b1a01fa9e86ffde457fdd99f8d8ee7aae53827337a2150c23313d1fd0aaf5d2"},
    4: {"themeId": "dinosaurs", "version": 1, "manifestSha256": "64b88a2474b47fe4f4ab954149252aaf941a94ed2fa845581d2da29051c6a2d4"},
}
WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
         'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
ORDER = ['First', 'Second', 'Third', 'Fourth']
HOW_MANY = ['', 'One ten-frame', 'Two ten-frames', 'Three ten-frames', 'Four ten-frames']


def frames(*filled):
    """A ten-frames figure: one frame per number given, that many dots filled in."""
    def said(n):
        return 'empty' if n == 0 else f'{n} filled'
    if len(filled) == 1:
        words = f'One ten-frame, {said(filled[0])}.' if filled[0] else 'One ten-frame, empty.'
    else:
        words = f'{HOW_MANY[len(filled)]}. ' + ' '.join(f'{ORDER[i]} frame: {said(n)}.' for i, n in enumerate(filled))
    return {"kind": "ten-frames", "frames": [{"filled": n, "ringed": 0} for n in filled], "description": words}


def count_frames(n):
    """The ten-frames that show n from 0 to 20: full frames first."""
    return frames(n) if n <= 10 else frames(10, n - 10)


def line(low, high, point=None):
    """A number line marked in ones, every mark labelled. point: (letter, at)."""
    figure = {"kind": "number-line", "min": low, "max": high, "step": 1, "labels": list(range(low, high + 1)),
              "description": f'A number line from {low} to {high}, with a mark at every number.'}
    if point:
        figure['point'] = {"name": point[0], "at": point[1]}
        jumps = point[1] - low
        figure['description'] += f' Point {point[0]} is {jumps} jump{"" if jumps == 1 else "s"} right of {low}.'
    return figure


def _options(labels):
    return [{"id": f'o{n + 1}', "label": str(label)} for n, label in enumerate(labels)]


class Lesson:
    def __init__(self, map, position, title, aims):
        """aims: skill, standard, prerequisites and habits, as the scope file gives them."""
        self.id = f'grade-k/{SUBJECT}/m{map}-l{position:02d}'
        self.head = {"format": 1, "lessonId": self.id, "version": 1, "grade": 0, "subject": SUBJECT, "map": map, "position": position,
                     "title": title, "skillId": aims['skill'], "standard": f'{SUBJECT}/{aims["standard"]}',
                     "prerequisites": [f'{SUBJECT}/{p}' for p in aims['prerequisites']],
                     "habits": [f'{SUBJECT}/{h}' for h in aims['habits']],
                     "theme": THEMES[map], "game": None, "video": None}
        self.teaching = {"goal": [], "teach": [], "worked": []}
        self.questions, self.key = [], {}
        self.worksheet = {"guided": [], "independent": [], "apply": [], "extension": []}
        self.pools, self.checks, self.stages = {}, None, []

    def _block(self, section, block, figure):
        if figure:
            block['figure'] = figure
        self.teaching[section].append(block)

    def text(self, section, id, text, figure=None):
        self._block(section, {"id": id, "kind": "text", "text": text}, figure)

    def step(self, id, text, figure=None):
        self._block('worked', {"id": id, "kind": "step", "text": text}, figure)

    def items(self, section, id, items):
        self.teaching[section].append({"id": id, "kind": "list", "items": items})

    def word(self, id, term, meaning):
        self.teaching['goal'].append({"id": id, "kind": "vocabulary", "term": term, "meaning": meaning})

    def _place(self, question, entry, where, more):
        """where: a worksheet part, 'pool:<name>' for a check pool, 'game' for a question only a stage names,
        or 'bonus:<name>' for a pool only a stage draws from."""
        if more.get('hint'):
            question['hint'] = more['hint']
        if more.get('figure'):
            question['figure'] = more['figure']
        assert question['id'] not in self.key, question['id']
        self.questions.append(question)
        self.key[question['id']] = entry
        if where in self.worksheet:
            self.worksheet[where].append(question['id'])
        elif where.startswith(('pool:', 'bonus:')):
            assert not more.get('hint'), question['id']
            self.pools.setdefault(where.split(':', 1)[1], []).append(question['id'])
        else:
            assert where == 'game', where

    def number(self, id, prompt, answer, why, where, **more):
        """more: hint, figure."""
        question = {"id": id, "type": "number-entry", "prompt": prompt, "data": {"maxDigits": 2}}
        self._place(question, {"answer": {"is": answer}, "explanation": why}, where, more)

    def one(self, id, prompt, options, right, why, where, **more):
        """right is the 1-based place of the right option. more: hint, figure."""
        question = {"id": id, "type": "choose-one", "prompt": prompt, "data": {"options": _options(options)}}
        self._place(question, {"answer": f'o{right}', "explanation": why}, where, more)

    def written(self, id, prompt, guide, sample, part):
        self._place({"id": id, "type": "written", "prompt": prompt, "data": {}}, {"guide": guide, "sample": sample}, part, {})

    def value_written(self, id, prompt, box, marked, kept, **more):
        data = {"maxDigits": 2, "valueLabel": box['valueLabel'], "writtenLabel": box['writtenLabel']}
        entry = {"answer": {"is": marked['value']}, "explanation": marked['why'], "guide": kept['guide'], "sample": kept['sample']}
        self._place({"id": id, "type": "value-and-written", "prompt": prompt, "data": data}, entry, 'apply', more)

    def check(self, mastery, review, pools):
        """mastery and review give, for each check pool, how many questions that check takes."""
        def draws(counts):
            assert set(counts) == set(pools), (sorted(counts), sorted(pools))
            return [{"pool": pool, "count": counts[pool]} for pool in pools]
        self.checks = {"mastery": {"passPercent": 75, "draws": draws(mastery)}, "review": {"passPercent": 75, "draws": draws(review)}}

    def stage(self, name, segments):
        """segments: (role, [identities]) or (role, (pool, count))."""
        out = []
        for role, draw in segments:
            out.append({"role": role, "draw": {"named": draw} if isinstance(draw, list) else {"pool": draw[0], "count": draw[1]}})
        self.stages.append({"name": name, "segments": out})

    def write(self, root, notes, game=None):
        """game: the bundle pin, or None. Without a pin the stage questions and stages are left out, so the folder is a
        valid lesson with no game."""
        questions, pools, key, stages = self.questions, self.pools, self.key, self.stages
        if game is None:
            used = {i for part in self.worksheet.values() for i in part} | {i for d in self.checks['mastery']['draws'] for i in self.pools[d['pool']]}
            questions = [q for q in questions if q['id'] in used]
            checked = {d['pool'] for d in self.checks['mastery']['draws']}
            pools = {name: members for name, members in pools.items() if name in checked}
            key = {i: e for i, e in key.items() if i in used}
            stages = []
        lesson = {**self.head, "game": game, "teaching": self.teaching, "questions": questions, "families": [], "pools": pools,
                  "worksheet": self.worksheet, "stages": stages, "checks": self.checks,
                  "print": {"student": ["print/student.html"], "guide": "print/parent-guide.html"}}
        folder = os.path.join(root, 'content', 'lessons', *self.id.split('/'))
        os.makedirs(os.path.join(folder, 'v1'), exist_ok=True)

        def dump(name, value):
            with open(os.path.join(folder, name), 'w', encoding='utf-8') as out:
                out.write(json.dumps(value, indent=2, ensure_ascii=False) + '\n')
        dump('v1/lesson.json', lesson)
        dump('v1/key.json', {"format": 1, "lessonId": self.id, "version": 1, "entries": key})
        dump('parent-notes.json', {"format": 1, "lessonId": self.id, **notes})
        return os.path.join(folder, 'v1')


def dots(n):
    """n dots as text, in fives, for a game prompt or a choice, which cannot carry a figure."""
    if n == 0:
        return '(no dots)'
    groups = ['●' * 5] * (n // 5) + (['●' * (n % 5)] if n % 5 else [])
    return '  '.join(' '.join(g) for g in groups)
