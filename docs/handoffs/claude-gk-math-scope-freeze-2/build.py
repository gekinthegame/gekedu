#!/usr/bin/env python3
"""Builds the Kindergarten math candidate: standards rows, kinds and the four-map scope.

Benchmark wording, clarifications and examples are read from the saved CPALMS benchmark pages in
source/cpalms/p<id>.html (https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>, fetched
2026-12-23). Run from this folder: python3 build.py
"""
import html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
IDS = range(15232, 15254)
LABEL = re.compile(r'^(Clarification \d+:|Example:?|:)$')


def page(i):
    t = open(os.path.join(HERE, 'source', 'cpalms', f'p{i}.html'), encoding='utf-8').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    t = html.unescape(re.sub(r'<[^>]+>', '\n', t))
    return [x.strip() for x in t.split('\n') if x.strip()]


def tidy(s):
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+\.$', '.', s)
    return re.sub(r'^: ', '', s)


def sections(lines):
    """Clarifications and examples, each a list of sentences; a labelled item may span several text nodes."""
    out = {'Clarifications': [], 'Examples': []}
    cur, item = None, []

    def close():
        nonlocal item
        if cur and item:
            out[cur].append(tidy(' '.join(item)))
        item = []

    for x in lines:
        if x in out:
            close(); cur = x
        elif cur and LABEL.match(x):
            close()
        elif cur:
            item.append(x)
    close()
    return out


def row(i):
    L = page(i)
    code = L[1]
    text = ' '.join(L[L.index('Share') + 1:L.index('Information')])
    start = L.index('Information')
    end = next((n for n, x in enumerate(L) if x.startswith('Related Access Points')), L.index('General Information'))
    mid = [x for x in L[start + 1:end] if not re.fullmatch(r'\d+|Related Resources|Related Courses', x)]
    sec = sections(mid)
    assert L[L.index('Grade:') + 1] == 'K', code
    assert L[L.index('Date Adopted or Revised:') + 1] == '08/20' and L[L.index('Status:') + 1] == 'State Board Approved', code
    return {
        'key': f'math/{code}', 'subject': 'math', 'subjectName': 'Math', 'grade': 0, 'code': code,
        'text': tidy(text), 'kind': 'auto',
        'strand': L[L.index('Strand:') + 1], 'cluster': tidy(L[L.index('Standard:') + 1]),
        'clarifications': sec['Clarifications'], 'examples': sec['Examples'],
        'cpalmsId': i, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{i}',
    }


def L(code, skill, prereqs, game, worksheet, part=None):
    d = {'code': f'MA.K.{code}', 'skill': f'gk.math.{skill}', 'prereqs': [f'MA.K.{p}' for p in prereqs], 'game': game, 'worksheet': worksheet}
    if part:
        d['part'] = {'n': part[0], 'of': part[1], 'focus': part[2]}
    return d


MAPS = [
    dict(map=1, quarter=1, theme={'id': 'animals', 'version': 1}, guide='Pip',
         focus='Counting and writing numbers to 20, counting out, first to fifth, comparing groups, and naming shapes',
         why='Pip the river otter counts friends at the springs: ducks in a line, turtles in a ring, frogs scattered on lily pads. Real things to touch and count come first, because every later map leans on knowing that the last number said tells how many. Naming flat and solid shapes closes the map so shape words are ready for sorting later.',
         lessons=[
             L('NSO.1.1', 'nso.count_write_to_10', [], 25, 'Pip Counts at the Springs: Counting and Writing Numbers to 10', (1, 2, 'counting up to 10 objects, in a line, an array, a circle or scattered, and writing the numeral')),
             L('NSO.1.1', 'nso.count_write_to_20', [], 13, 'Lily Pad Count: Counting to 20 and Counting a Moved Group', (2, 2, 'counting 11 to 20 objects, writing the numeral, and telling how many after the group is rearranged without recounting')),
             L('NSO.1.2', 'nso.count_out_to_20', ['NSO.1.1'], 12, 'Acorns for Everyone: Counting Out a Number of Objects'),
             L('NSO.1.3', 'nso.positions_first_to_fifth', ['NSO.1.1'], 19, 'Ducks in a Row: First, Second, Third, Fourth and Fifth'),
             L('NSO.1.4', 'nso.compare_groups_to_20', ['NSO.1.1'], 14, 'Which Pond Has More? Less Than, Equal To and Greater Than'),
             L('GR.1.1', 'gr.identify_figures', [], 2, 'Shapes at the Springs: Naming Flat and Solid Shapes'),
         ]),
    dict(map=2, quarter=2, theme={'id': 'space-adventures', 'version': 1}, guide='Cosmo',
         focus='Number names to 100, tens and ones from 10 to 20, the number line, and comparing flat and solid shapes',
         why='Cosmo and the Starhop Explorers count down to launch and count up past the stars. A countdown is counting backward from 20, star paths are number lines, and a full rocket rack of ten plus some extra ones shows the teen numbers. Sorting moon rocks and space cargo by shape practices describing how shapes are alike and different.',
         lessons=[
             L('NSO.2.1', 'nso.count_by_ones', ['NSO.1.1'], 13, 'Starhop Countdown: Counting Forward to 100 and Backward from 20', (1, 2, 'saying the number names by ones, counting forward from a given number within 100 and backward within 20')),
             L('NSO.2.1', 'nso.count_by_tens', ['NSO.1.1'], 23, 'Rocket Jumps: Counting to 100 by Tens', (2, 2, 'saying the number names to 100 by tens')),
             L('NSO.2.2', 'nso.ten_and_ones', ['NSO.1.1', 'NSO.2.1'], 12, 'Ten in the Rocket Rack: Numbers 10 to 20 as One Ten and Some Ones'),
             L('NSO.2.3', 'nso.number_line_to_20', ['NSO.1.4', 'NSO.2.1'], 19, 'The Star Path: Finding, Ordering and Comparing Numbers on a Number Line'),
             L('GR.1.2', 'gr.compare_sort_2d', ['GR.1.1'], 20, 'Moon Rock Sort: Comparing and Sorting Flat Shapes'),
             L('GR.1.3', 'gr.compare_sort_3d', ['GR.1.1'], 16, 'Space Cargo Sort: Comparing and Sorting Solid Shapes'),
         ]),
    dict(map=3, quarter=3, theme={'id': 'robots-and-inventors', 'version': 1}, guide='Beeper',
         focus='Adding and subtracting within 10, ways to make a number, making 10, story problems, and what the equal sign means',
         why='Beeper builds with gears at Sprocket Lab: putting gears together is adding and taking gears off is subtracting. The map moves from exploring with objects and fingers, to breaking a number into two parts, to making 10, and then to adding and subtracting reliably. Story problems are read aloud, and the last lesson uses objects and drawings to show why an equation is true.',
         lessons=[
             L('NSO.3.1', 'nso.explore_add_subtract', ['NSO.1.1', 'NSO.1.2'], 12, 'Gears Together, Gears Apart: Exploring Adding and Taking Away'),
             L('AR.1.2', 'ar.ways_to_make_a_number', ['NSO.3.1'], 15, 'Two Bins of Bolts: Ways to Make a Number up to 10'),
             L('AR.1.1', 'ar.make_ten', ['AR.1.2'], 24, 'Fill the Ten Tray: Finding the Partner That Makes 10'),
             L('NSO.3.2', 'nso.add_within_10', ['NSO.3.1', 'AR.1.2'], 22, 'Beeper Adds It Up: Adding with Sums to 10', (1, 2, 'adding two one-digit numbers with sums from 0 to 10 using a method the child can rely on')),
             L('NSO.3.2', 'nso.subtract_related_facts', ['NSO.3.1', 'AR.1.2'], 21, 'Fact Family Robots: Subtracting with Related Facts', (2, 2, 'subtracting within 10 using the related addition fact')),
             L('AR.1.3', 'ar.story_problems_within_10', ['NSO.3.2'], 14, 'Sprocket Lab Stories: Adding and Subtracting Story Problems'),
             L('AR.2.1', 'ar.true_equations', ['NSO.3.2', 'NSO.2.2'], 25, 'Is It True? Showing Why an Equation Is True'),
         ]),
    dict(map=4, quarter=4, theme={'id': 'dinosaurs', 'version': 1}, guide='Trixie',
         focus='What can be measured, comparing length, volume and weight, measuring with objects, shapes in the real world, building shapes, and sorting and counting',
         why='Trixie digs at Dino Discovery Valley, where fossils are long or short, heavy or light, and buckets hold more or less. Measuring a bone with blocks laid end to end uses counting to 20. Finding shapes in real things, building a bigger shape from smaller ones, and sorting a tray of finds into groups to count and compare bring the year together.',
         lessons=[
             L('M.1.1', 'm.measurable_attributes', [], 2, 'What Can We Measure? Length, Volume and Weight'),
             L('M.1.2', 'm.compare_directly', ['M.1.1'], 14, 'Longer, Heavier, Holds More: Comparing Two Objects'),
             L('M.1.3', 'm.length_nonstandard_units', ['NSO.1.1', 'M.1.2'], 12, 'How Many Blocks Long? Measuring a Fossil End to End'),
             L('GR.1.4', 'gr.figures_in_real_world', ['GR.1.1'], 16, 'Shape Hunt in the Valley: Real Things Shaped Like Figures'),
             L('GR.1.5', 'gr.compose_figures', ['GR.1.2'], 18, 'Build It from Pieces: Putting Shapes Together'),
             L('DP.1.1', 'dp.sort_count_compare', ['NSO.1.4', 'GR.1.2'], 17, 'Sort the Dig Tray: Sorting, Counting and Comparing Groups'),
         ]),
]

INTRO = [
    "This assigns each of the 22 Kindergarten B.E.S.T. math benchmarks (MA.K.*) to lessons in four maps: 25 lessons, 6, 6, 7 and 6 per map. Three benchmarks that hold two distinct pieces of work are taught in two parts each: MA.K.NSO.1.1 (counting to 10, then to 20 and a rearranged group), MA.K.NSO.2.1 (counting by ones, then by tens) and MA.K.NSO.3.2 (adding, then subtracting with related facts). The benchmark wording, clarifications and examples were fetched from CPALMS on 2026-12-23 (benchmark pages 15232 to 15253, all 08/20, State Board Approved); the saved pages are in this handoff's source/cpalms folder and the rows are in candidate/inputs/standards/grade-k/math-standards.json. The count by strand is NSO 9, AR 4, M 3, GR 5, DP 1.",
    "The 7 K-12 Mathematical Thinking and Reasoning habits (MA.K12.MTR.*) are shared across grades and already live in inputs/standards/standards.json as parent-rated habits. They are not repeated here and stay outside lesson counts.",
    "Order: counting real things and comparing groups first; then number names to 100, tens and ones, and the number line; then adding and subtracting within 10; then measurement, shapes in the world and sorting. Kindergarten is the first grade, so every prerequisite is a Kindergarten benchmark. Children this age are not expected to read on their own: lessons are read aloud by the guide or the parent, numbers stay within 20 except for saying number names to 100, and the relational symbols <, > and = for comparing are not used (MA.K.NSO.1.4 and MA.K.NSO.2.3 say so). Game style numbers are placeholders from the calm and board styles of the catalog (2, 12, 13 and 14 to 25), chosen so no style repeats within a map. They are not what a child will play: under GK-GAME-CONTROL-V1 (room #3561) every Kindergarten math version 1 lesson will pin only to one of the six Kindergarten automated-movement bundles (k-*), with one-tap choose-one and number-entry questions and no timers, once Chad has passed those bundles and AG's GRADE_K_GAME_MAP.json names the pairing.",
]

QUESTIONS = [
    "Worlds: animals (Pip), space-adventures (Cosmo), robots-and-inventors (Beeper) and dinosaurs (Trixie). None needs an accuracy review. The parent or AG may prefer other pairings.",
    "Every benchmark is classed as a game lesson, as in Grades 2 and 3, because the goal is lessons connected to games. Six benchmarks ask for work with real objects that a game alone cannot see: counting out objects (MA.K.NSO.1.2), comparing two real objects (MA.K.M.1.2), laying objects end to end (MA.K.M.1.3), finding real-world objects (MA.K.GR.1.4), collecting and sorting objects (MA.K.DP.1.1) and explaining with objects or drawings (MA.K.AR.2.1). The plan is for the game to cover the on-screen version and for the worksheet's hands-on part to ask for the real objects, checked by the parent with the guide. The parent may prefer some of these to be hands-on missions instead.",
    "MA.K.NSO.2.1 asks a child to recite number names aloud. A game can check choosing the next number; saying the numbers aloud is checked by the parent with the guide.",
    "MA.K.NSO.3.2 asks for procedural reliability. Two lessons give first evidence; ongoing practice in later lessons (story problems, true equations, measuring) is a later design decision.",
    "The catalog style numbers only keep the scope tool's check valid. No Grade 2 bundle in content/games is to be pinned by a Kindergarten lesson (GK-GAME-CONTROL-V1, room #3561). The six k-* bundles do not exist yet; which of them each lesson pins is for AG's GRADE_K_GAME_MAP.json after Chad passes them. A k-* bundle offers choose-one and number-entry only, so each lesson's game questions must fit those two types.",
]


def main():
    rows = [row(i) for i in IDS]
    assert len(rows) == 22 and len({r['code'] for r in rows}) == 22
    kinds = {r['key']: r['kind'] for r in rows}
    for m in MAPS:
        for n, l in enumerate(m['lessons'], 1):
            l['id'] = f"M{m['map']}-L{n:02d}"
        m['lessons'] = [{'id': l['id'], **{k: v for k, v in l.items() if k != 'id'}} for l in m['lessons']]
    scope = {'schema': 1, 'subject': 'math', 'subjectName': 'Math', 'grade': 0, 'author': 'claude',
             'status': 'draft for review; not approved by the parent', 'intro': INTRO, 'openQuestions': QUESTIONS, 'maps': MAPS}
    out = {
        'candidate/inputs/standards/grade-k/math-standards.json': rows,
        'candidate/inputs/standards/grade-k/math-kinds.json': kinds,
        'candidate/content/curriculum/grade-k/math-scope.json': scope,
    }
    for rel, data in out.items():
        f = os.path.join(HERE, rel)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, 'w', encoding='utf-8') as fh:
            json.dump(data, fh, indent=2, ensure_ascii=False)
            fh.write('\n')
    print(len(rows), 'rows;', sum(len(m['lessons']) for m in MAPS), 'lessons')


if __name__ == '__main__':
    main()
