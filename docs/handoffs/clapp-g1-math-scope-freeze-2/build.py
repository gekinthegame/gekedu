#!/usr/bin/env python3
"""Builds the Grade 1 math candidate: standards rows, kinds and the four-map scope.

Benchmark wording, clarifications and examples come from source/cpalms_records.py, transcribed from the public CPALMS
benchmark pages https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>, ids 15254 to 15279, read in a
browser on 2026-12-24 (id 15280 is MA.2.NSO.1.1, the first Grade 2 page). Run from this folder: python3 build.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'source'))
from cpalms_records import R  # noqa: E402

assert len(R) == 26 and [r[0] for r in R] == list(range(15254, 15280)), 'expected CPALMS ids 15254 to 15279'
ROWS = []
for cid, code, strand, cluster, text, clar, ex in R:
    assert re.fullmatch(r'MA\.1\.(NSO|FR|AR|M|GR|DP)\.\d\.\d', code), code
    ROWS.append({'key': f'math/{code}', 'subject': 'math', 'subjectName': 'Math', 'grade': 1, 'code': code, 'text': text,
                 'kind': 'auto', 'strand': strand, 'cluster': cluster, 'clarifications': clar, 'examples': ex,
                 'cpalmsId': cid, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{cid}'})
ORDER = {'NSO': 0, 'FR': 1, 'AR': 2, 'M': 3, 'GR': 4, 'DP': 5}
ROWS.sort(key=lambda r: (ORDER[r['code'].split('.')[2]], r['code']))
KINDS = {r['key']: 'auto' for r in ROWS}


def L(code, skill, prereqs, game, worksheet, part=None):
    out = {'code': f'MA.1.{code}', 'skill': f'g1.math.{skill}', 'prereqs': [f'MA.1.{p}' for p in prereqs], 'game': game, 'worksheet': worksheet}
    if part:
        out['part'] = {'n': part[0], 'of': part[1], 'focus': part[2]}
    return out


MAPS = [
    (1, 'monsters', 'Bramble', 'Counting to 120, skip counting, reading and writing numbers to 100, tens and ones, comparing, and ten more or less',
     "Bramble the monster keeps the Giggle Grove counting trail. Counting on and back to 120, skipping by 2s and 5s, and seeing every two-digit number as tens and ones come first, because adding and subtracting later lean on place value. Comparing on a number line and finding ten more or ten less close the map.",
     [L('NSO.1.1', 'nso.count_on_back_to_120', [], 25, 'Bramble\'s Counting Trail: Counting On and Back to 120', (1, 2, 'starting at any number, counting forward and backward by ones within 120, with a 120 chart')),
      L('NSO.1.1', 'nso.skip_count_2s_5s', [], 13, 'Giggle Grove Hops: Skip Counting by 2s to 20 and 5s to 100', (2, 2, 'skip counting by 2s to 20 and by 5s to 100, and spotting the pattern on a 120 chart')),
      L('NSO.1.2', 'nso.read_write_to_100', ['NSO.1.1'], 12, 'Monster Name Tags: Reading and Writing Numbers to 100'),
      L('NSO.1.3', 'nso.tens_and_ones', ['NSO.1.2'], 19, 'Bundles of Ten: Building Numbers with Tens and Ones'),
      L('NSO.1.4', 'nso.order_compare_to_100', ['NSO.1.3'], 14, 'Grove Number Line: Plotting, Ordering and Comparing to 100'),
      L('NSO.2.3', 'nso.one_ten_more_less', ['NSO.1.3'], 2, 'One More, Ten More: Bramble\'s Number Moves')]),
    (2, 'superheroes', 'Nova', 'Facts to 10, adding and subtracting within 20, adding three numbers, missing addends, true equations and story problems',
     "Nova and the Skybridge Helpers solve rescue puzzles with numbers. Quick facts to 10 come first, then adding and subtracting within 20, making a ten with three numbers, and turning subtraction into a missing addend. True-or-false equations and unknowns in any place build the meaning of the equal sign before read-aloud story problems close the map.",
     [L('NSO.2.1', 'nso.facts_to_10', [], 22, 'Quick Facts Patrol: Adding and Subtracting Within 10'),
      L('NSO.2.2', 'nso.add_subtract_within_20', ['NSO.2.1'], 15, 'Skybridge Sums: Adding and Subtracting Within 20'),
      L('AR.1.1', 'ar.add_three_numbers', ['NSO.2.2'], 24, 'Make a Ten Mission: Adding Three Numbers'),
      L('AR.2.1', 'ar.missing_addend', ['NSO.2.1'], 21, 'Hidden Helper Numbers: Subtraction as a Missing Addend'),
      L('AR.2.2', 'ar.true_false_equations', ['NSO.2.2'], 14, 'Balance Beam Check: Is the Equation True or False?'),
      L('AR.2.3', 'ar.unknown_any_position', ['AR.2.1'], 12, 'Find the Missing Number: Unknowns in Any Place'),
      L('AR.1.2', 'ar.story_problems_within_20', ['NSO.2.2'], 25, 'Rescue Stories: Solving Addition and Subtraction Problems')]),
    (3, 'ocean-explorers', 'Marina', 'Adding and subtracting with two-digit numbers, coins and their values, counting coins and bills, and tally marks and pictographs',
     "Marina's Coral Reef Voyagers keep a reef shop and a reef count. Adding a one-digit number to a two-digit number and subtracting with the number line use tens and ones from Map 1. Coins, then combinations of coins, then dollar bills use skip counting. Collecting reef data in tally marks and pictographs and comparing the totals close the map with adding and subtracting again.",
     [L('NSO.2.4', 'nso.add_two_digit_one_digit', ['NSO.1.3', 'NSO.2.2'], 16, 'Shell Collector Sums: Adding a One-Digit Number to a Two-Digit Number'),
      L('NSO.2.5', 'nso.subtract_one_digit', ['NSO.2.4', 'AR.2.1'], 17, 'Reef Line Subtraction: Taking a One-Digit Number from a Two-Digit Number'),
      L('M.2.2', 'm.identify_coins', ['NSO.1.1'], 18, 'Treasure Chest Coins: Pennies, Nickels, Dimes and Quarters'),
      L('M.2.3', 'm.count_coins', ['M.2.2'], 20, 'Reef Shop Coins: Counting Pennies, Nickels and Dimes to a Dollar', (1, 2, 'finding the value of pennies, nickels and dimes up to one dollar and writing it with the ¢ symbol')),
      L('M.2.3', 'm.count_bills', ['M.2.2'], 23, 'Reef Shop Bills: Counting One, Five and Ten Dollar Bills to $100', (2, 2, 'naming one, five and ten dollar bills and finding the value of bills up to $100 with the $ symbol')),
      L('DP.1.1', 'dp.collect_tally_pictograph', ['NSO.1.1'], 2, 'Reef Count: Collecting Data in Tally Marks and Pictographs'),
      L('DP.1.2', 'dp.interpret_tally_pictograph', ['DP.1.1', 'NSO.2.2'], 13, 'Who Saw the Most? Reading Tally Marks and Pictographs')]),
    (4, 'medieval-times', 'Rowan', 'Comparing and measuring length, flat and solid shapes, sketching, composing and finding shapes, halves and fourths, and telling time',
     "Rowan and the Lanternkeep Builders plan a castle. Comparing lengths, then estimating and measuring with a ruler, come first. Sorting flat and solid shapes by their parts, sketching shapes, building and breaking apart shapes and finding them in real castles follow. Cutting circles and rectangles into halves and fourths leads straight into the half hours on the tower clock.",
     [L('M.1.2', 'm.compare_order_length', [], 21, 'Banner Lengths: Comparing and Ordering Up to Three Objects'),
      L('M.1.1', 'm.estimate_measure_length', ['M.1.2'], 15, 'Builder\'s Ruler: Estimating and Measuring in Inches and Centimeters'),
      L('GR.1.1', 'gr.sort_figures', [], 19, 'Castle Shape Sort: Flat and Solid Shapes by Their Parts'),
      L('GR.1.2', 'gr.sketch_figures', ['GR.1.1'], 12, 'Blueprint Sketches: Drawing Shapes from Clues'),
      L('GR.1.3', 'gr.compose_decompose', ['GR.1.1'], 24, 'Tile and Tower Builder: Putting Shapes Together and Taking Them Apart'),
      L('GR.1.4', 'gr.shapes_in_objects', ['GR.1.1'], 18, 'Shapes Around Lanternkeep: Finding Shapes in Real Things'),
      L('FR.1.1', 'fr.halves_fourths', ['GR.1.1'], 22, 'Fair Shares at the Feast: Halves and Fourths'),
      L('M.2.1', 'm.time_hours_half_hours', ['FR.1.1'], 14, 'The Tower Clock: Telling Time to the Hour and Half Hour')]),
]

INTRO = [
    "This assigns each of the 26 Grade 1 B.E.S.T. math benchmarks (MA.1.*) to lessons in four maps: 28 lessons, 6, 7, 7 and 8 per map. Two benchmarks that hold two distinct pieces of work are taught in two parts each: MA.1.NSO.1.1 (counting on and back to 120, then skip counting by 2s and 5s) and MA.1.M.2.3 (coins, then dollar bills; the benchmark itself says combinations of coins and dollars are not mixed). The benchmark wording, clarifications and examples were read from the public CPALMS benchmark pages 15254 to 15279 in a browser on 2026-12-24 (all Grade 1, 08/20, State Board Approved; 15280 is the first Grade 2 page) and transcribed into this handoff's source/cpalms_records.py; the rows are in candidate/inputs/standards/grade-1/math-standards.json. The count by strand is NSO 9, FR 1, AR 5, M 5, GR 4, DP 2.",
    "The 7 K-12 Mathematical Thinking and Reasoning habits (MA.K12.MTR.*) are shared across grades and already live in inputs/standards/standards.json as parent-rated habits. They are not repeated here and stay outside lesson counts.",
    "Order: counting and place value first; then facts, adding and subtracting within 20 and the equal sign; then two-digit adding and subtracting, money and data; then length, shapes, halves and fourths, and time. Prerequisites name only Grade 1 benchmarks, because the Kindergarten inputs are staged and not yet installed; each lesson's teaching still starts from the Kindergarten skill it builds on. Children this age are not expected to read word problems on their own (MA.1.AR.1.2, clarification 2), so lessons and story problems are read aloud by the guide or the parent. Game style numbers are placeholders from the calm and board styles of the catalog (2, 12, 13 and 14 to 25), chosen so no style repeats within a map. Which bundles Grade 1 lessons pin to is not decided yet (room #3842): the six Kindergarten k-* bundles, Grade 2 L5 games, or new Grade 1 games.",
]
OPEN = [
    "Worlds: monsters (Bramble), superheroes (Nova), ocean-explorers (Marina) and medieval-times (Rowan). None needs an accuracy review, and none repeats a Kindergarten math world. The parent or AG may prefer other pairings.",
    "Every benchmark is classed as a game lesson, as in the other grades. Five ask for work a game alone cannot see: demonstrating tens and ones with objects or drawings (MA.1.NSO.1.3), measuring real objects with a ruler (MA.1.M.1.1), comparing real objects directly and indirectly (MA.1.M.1.2), sketching shapes (MA.1.GR.1.2) and collecting data (MA.1.DP.1.1). The plan is for the game to cover the on-screen version and the worksheet's hands-on part to ask for the real work, checked by the parent. The parent may prefer separate hands-on missions.",
    "MA.1.NSO.2.1 asks for automaticity and MA.1.NSO.2.2 for procedural reliability. Two lessons give first evidence; ongoing fact practice across later lessons is a later design decision.",
    "MA.1.NSO.2.4 and MA.1.NSO.2.5 say Explore: they are taught with tens and ones, number lines and drawings, and checked without speed or mastery of a written method.",
    "Grade 1 game bundles: the catalog style numbers only keep the scope tool's check valid. The parent and Ace decide whether Grade 1 pins the calm Kindergarten k-* bundles, Grade 2 L5 games, or new Grade 1 bundles. Lessons can be written first and pinned after that decision, as in Kindergarten.",
]

lessons = []
VERSIONS = {"superheroes": 2}
maps = []
for n, theme, guide, focus, why, ls in MAPS:
    for i, l in enumerate(ls, 1):
        l = {'id': f'M{n}-L{i:02d}', **l}
        lessons.append(l)
        ls[i - 1] = l
    # Freeze 2 (Ace #3912): superheroes is pinned at v2, the version Grade 2 lessons and Map 2 (#3899) use.
    maps.append({'map': n, 'quarter': n, 'theme': {'id': theme, 'version': VERSIONS.get(theme, 1)}, 'guide': guide, 'focus': focus, 'why': why, 'lessons': ls})
scope = {'schema': 1, 'subject': 'math', 'subjectName': 'Math', 'grade': 1, 'author': 'clapp',
         'status': 'draft for review; not approved by the parent', 'intro': INTRO, 'openQuestions': OPEN, 'maps': maps}
codes = {r['code'] for r in ROWS}
assert {l['code'] for l in lessons} == codes, 'every benchmark is taught'

def write(rel, obj):
    p = os.path.join(HERE, 'candidate', rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')

write('inputs/standards/grade-1/math-standards.json', ROWS)
write('inputs/standards/grade-1/math-kinds.json', KINDS)
write('content/curriculum/grade-1/math-scope.json', scope)
print(f'{len(ROWS)} rows; {len(lessons)} lessons ({", ".join(str(len(m["lessons"])) for m in maps)})')
