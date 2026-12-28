"""Helpers for writing one Grade 1 math lesson's lesson.json, key.json and parent-notes.json together,
so a question and its key entry cannot drift apart. Adapted from the Kindergarten helper (claude-gk-math-m1-batch-1-freeze-2/gkmath.py)."""
import json
import os

SUBJECT = 'math'
THEMES = {
    1: {"themeId": "monsters", "version": 1, "manifestSha256": "f1476c35aee95f059fad1508c7460a5e726bef6d06c53d679d841996f260e68e"},
    2: {"themeId": "superheroes", "version": 2, "manifestSha256": "bd74fa8cc244a87fd35d72b806aa16b51e650965e840053e8838f11b803cb9d4"},
    3: {"themeId": "ocean-explorers", "version": 1, "manifestSha256": "71eb5d3c54a4eb0e7a767b0af2aacae714061e3fefe5e141aa8b92e50e413798"},
    4: {"themeId": "medieval-times", "version": 1, "manifestSha256": "7d93be82aa5e5fe20f2b8070c69aebc915435dc4b081de576c55c2b4b72534ee"},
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


def line(low, high, point=None, hide=()):
    """A number line marked in ones. Every mark is labelled except those in hide. point: (letter, at)."""
    figure = {"kind": "number-line", "min": low, "max": high, "step": 1, "labels": [n for n in range(low, high + 1) if n not in hide],
              "description": f'A number line from {low} to {high}, with a mark at every number.'}
    if hide:
        # Says where each gap is without naming the number (Chad, room #3582): the screen shows this sentence.
        figure['description'] = (f'A number line from {low} to {high}, with a mark at every number. The labels are '
                                 + ', '.join('blank' if n in hide else str(n) for n in range(low, high + 1)) + '.')
    if point:
        figure['point'] = {"name": point[0], "at": point[1]}
        near = max(n for n in figure['labels'] if n < point[1]) if any(n < point[1] for n in figure['labels']) else low
        jumps = point[1] - near
        figure['description'] += f' Point {point[0]} is {jumps} jump{"" if jumps == 1 else "s"} right of {near}.'
    return figure


def parts(filled, ringed):
    """One or two ten-frames showing two parts: dark dots first, then ring dots. Up to 20 dots in all."""
    def said(f, r):
        words = [f'{f} filled'] * (f > 0) + [f'{r} ringed'] * (r > 0)
        return ' and '.join(words) if words else 'empty'
    total = filled + ringed
    if total <= 10:
        return {"kind": "ten-frames", "frames": [{"filled": filled, "ringed": ringed}],
                "description": 'One ten-frame, empty.' if total == 0 else f'One ten-frame, {said(filled, ringed)}.'}
    f1 = min(filled, 10)
    r1 = 10 - f1
    f2, r2 = filled - f1, ringed - r1
    return {"kind": "ten-frames", "frames": [{"filled": f1, "ringed": r1}, {"filled": f2, "ringed": r2}],
            "description": f'Two ten-frames. First frame: {said(f1, r1)}. Second frame: {said(f2, r2)}.'}


def _options(labels):
    return [{"id": f'o{n + 1}', "label": str(label)} for n, label in enumerate(labels)]


class Lesson:
    def __init__(self, map, position, title, aims):
        """aims: skill, standard, prerequisites and habits, as the scope file gives them."""
        self.id = f'grade-1/{SUBJECT}/m{map}-l{position:02d}'
        self.head = {"format": 1, "lessonId": self.id, "version": 1, "grade": 1, "subject": SUBJECT, "map": map, "position": position,
                     "title": title, "skillId": aims['skill'], "standard": f'{SUBJECT}/{aims["standard"]}',
                     "prerequisites": [f'{SUBJECT}/{p}' for p in aims['prerequisites']],
                     "habits": [f'{SUBJECT}/{h}' for h in aims['habits']],
                     "theme": THEMES[map], "game": None, "video": None}
        self.teaching = {"goal": [], "teach": [], "worked": []}
        self.questions, self.key = [], {}
        self.worksheet = {"guided": [], "independent": [], "apply": [], "extension": []}
        self.pools, self.checks, self.stages = {}, None, []
        self.practice = {"questions": [], "entries": {}, "pools": {}}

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
        if where.startswith('practice:'):
            # Prospective game practice, kept out of the lesson folder until a game is pinned (room #3856, #3879).
            assert not more.get('hint') and not more.get('figure'), question['id']
            assert question['id'] not in self.key and question['id'] not in self.practice['entries'], question['id']
            self.practice['questions'].append(question)
            self.practice['entries'][question['id']] = entry
            self.practice['pools'].setdefault(where.split(':', 1)[1], []).append(question['id'])
            return
        assert question['id'] not in self.key and question['id'] not in self.practice['entries'], question['id']
        self.questions.append(question)
        self.key[question['id']] = entry
        if where in self.worksheet:
            self.worksheet[where].append(question['id'])
        elif where.startswith(('pool:', 'bonus:')):
            assert not more.get('hint'), question['id']
            self.pools.setdefault(where.split(':', 1)[1], []).append(question['id'])
        else:
            assert where == 'game', where

    def number(self, id, prompt, answer, why, where, digits=2, **more):
        """more: hint, figure. digits: the most digits the answer box takes (3 for numbers past 99)."""
        question = {"id": id, "type": "number-entry", "prompt": prompt, "data": {"maxDigits": digits}}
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

    def check(self, mastery, review, pools, review_pass=80):
        """mastery and review give, for each check pool, how many questions that check takes. Grade 1 review is 4 of 5
        at 80% (room #3879); Map 1 was frozen at 3 of 4, 75% before that ruling."""
        def draws(counts):
            assert set(counts) == set(pools), (sorted(counts), sorted(pools))
            return [{"pool": pool, "count": counts[pool]} for pool in pools]
        self.checks = {"mastery": {"passPercent": 75, "draws": draws(mastery)}, "review": {"passPercent": review_pass, "draws": draws(review)}}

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
        if self.practice['questions']:
            assert len(self.practice['questions']) == 12, (self.id, len(self.practice['questions']))
            out = os.path.join(root, '..', 'private-practice')
            os.makedirs(out, exist_ok=True)
            with open(os.path.join(out, f'{self.id.split("/")[-1]}.json'), 'w', encoding='utf-8') as f:
                f.write(json.dumps({"status": "Unapplied private practice for independent review. Keep keys outside the player.",
                                    "lessonId": self.id, **self.practice}, indent=2, ensure_ascii=False) + '\n')
        return os.path.join(folder, 'v1')


def dots(n, rings=0, group=5):
    """n dark dots then some ring dots as text, with no total stated: for a prompt where the count is the answer (the
    screen shows a figure's description under it, which would state the count), and for a game prompt. Dots come in groups
    of `group`. A group is held together with no-break spaces so it never splits across lines, and two no-break spaces
    keep the gap between groups, which a web page would otherwise close up."""
    if n + rings == 0:
        return '(no dots)'
    marks = ['●'] * n + ['○'] * rings
    return '\u00a0\u00a0 '.join('\u00a0'.join(marks[i:i + group]) for i in range(0, len(marks), group))


def places(count, choices, seed):
    """A balanced list of right-answer places (1..choices), in a fixed mixed order."""
    import random
    out = [(i % choices) + 1 for i in range(count)]
    random.Random(seed).shuffle(out)
    return out


def put(right, wrongs, place):
    """The choices with the right one at the given place (1-based)."""
    out = [w for w in wrongs]
    out.insert(place - 1, right)
    return out


# Rank patterns for three numeric choices: the right answer is the smallest, the middle or the largest choice in turn,
# so no size rule (Chad's probe) picks it more than a third of the time.
RANKS = {0: (1, 2), 1: (-1, 1), 2: (-2, -1)}


def trio(right, n, near=(1, 10), seed=0):
    """Three numeric choices for question n: the right answer and two near misses, with the right answer's size rank
    (smallest, middle, largest) cycling with n. near: the two miss sizes (a one-off slip and a ten-off slip).
    Returns (wrongs, rank)."""
    rank = n % 3
    small, big = near
    signs = RANKS[rank]
    sizes = {0: (small, big), 1: (big, small), 2: (big, small)}[rank]
    wrongs = [right + (s // abs(s)) * m for s, m in zip(signs, sizes)]
    assert all(w >= 0 for w in wrongs) and len(set(wrongs + [right])) == 3, (right, wrongs)
    return wrongs, rank
