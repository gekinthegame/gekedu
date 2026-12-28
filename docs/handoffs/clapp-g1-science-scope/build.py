#!/usr/bin/env python3
"""Builds the Grade 1 science candidate: standards rows, kinds and the four-map scope. Run from this folder: python3 build.py

15 benchmarks are read from the saved CPALMS pages in source/cpalms/p<id>.html (fetched by Claude for claude-g1-science-scope,
copied here unchanged). Four, ids 1592 to 1595, come from source/transcribed_records.py. CPALMS has no page at ids 1574 to 1584."""
import html, json, os, re, sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'source'))
from transcribed_records import LIVING, RECORDS

SAVED = [*range(1566, 1574), *range(1585, 1592)]


def page(i):
    t = open(os.path.join(HERE, 'source', 'cpalms', f'p{i}.html'), encoding='utf-8').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return [x.strip() for x in html.unescape(re.sub(r'<[^>]+>', '\n', t)).split('\n') if x.strip()]


def tidy(s):
    return re.sub(r'\s+', ' ', s.replace('\xa0', ' ')).strip()


def record(i, code, strand, text, cluster):
    assert re.fullmatch(r'SC\.1\.[NEPL]\.\d+\.\d+', code), (i, code)
    return {'key': f'science/{code}', 'subject': 'science', 'subjectName': 'Science', 'grade': 1, 'code': code, 'text': text, 'kind': 'auto',
            'strand': strand, 'cluster': cluster, 'clarifications': [], 'examples': [],
            'cpalmsId': i, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{i}'}


def saved(i):
    L = page(i)
    code, text = L[1], tidy(L[5])
    assert tidy(L[0]) == f'{code} - {text}', i
    after = lambda label: L[L.index(label) + 1]
    assert after('Subject Area:') == 'Science' and after('Grade:') == '1', i
    assert after('Date Adopted or Revised:') == '02/08' and after('Status:') == 'State Board Approved', i
    a, b = L.index('Big Idea:'), L.index('Date Adopted or Revised:')
    return record(i, code, after('Body of Knowledge:'), text, tidy(' '.join(L[a + 1:b])))


def L(code, skill, prereqs, game, worksheet):
    return {'code': f'SC.1.{code}', 'skill': f'g1.science.{skill}', 'prereqs': [f'SC.1.{p}' for p in prereqs], 'game': game, 'worksheet': worksheet}


MAPS = [
    dict(map=1, quarter=1, theme={'id': 'robots-and-inventors', 'version': 1}, guide='Beeper',
         focus='Observing and describing with the senses, sorting by properties, keeping records, asking how we know, and investigating a question',
         why='Beeper tests ideas at Sprocket Lab. The habits of science come first because every later map uses them: describe what you notice, sort by it, write or draw it down, say how you know, and then use all four to investigate a question.',
         lessons=[
             L('N.1.2', 'n.observe_describe_compare', [], 13, 'Sprocket Lab Senses: Describing What You Notice'),
             L('P.8.1', 'p.sort_by_properties', ['N.1.2'], 17, 'Sort the Parts Bin: Size, Shape, Color, Hot or Cold, Heavy or Light, Texture, Sink or Float'),
             L('N.1.3', 'n.keep_records', ['N.1.2'], 19, "Beeper's Lab Book: Keeping Pictures and Notes"),
             L('N.1.4', 'n.how_do_you_know', ['N.1.2'], 14, 'How Do You Know? Telling What You Saw'),
             L('N.1.1', 'n.ask_investigate_explain', ['N.1.3', 'N.1.4'], 12, "Beeper's Question Board: Ask, Explore and Explain"),
         ]),
    dict(map=2, quarter=2, theme={'id': 'superheroes', 'version': 2}, guide='Nova',
         focus='The ways things move, pushes and pulls, gravity, and things that happen fast or slowly',
         why='Nova watches how things move across the city. Children first name the paths and speeds they see, then change a motion with a push or a pull, then meet gravity, a pull that works without touching. The map ends by using fast and slow for changes in the world, not only for moving objects.',
         lessons=[
             L('P.12.1', 'p.ways_objects_move', ['N.1.2'], 23, "Nova's Moves: Straight, Zigzag, Back and Forth, Round and Round, Fast and Slow"),
             L('P.13.1', 'p.push_or_pull_changes_motion', ['P.12.1'], 22, 'Push or Pull: Changing How Something Moves'),
             L('E.5.2', 'e.gravity_pulls_without_touching', ['P.13.1'], 16, "Earth's Pull: Why Things Come Down"),
             L('E.6.3', 'e.fast_and_slow_changes', ['P.12.1', 'N.1.4'], 20, 'Quick as a Flash, Slow as a Tree: Fast and Slow Changes'),
         ]),
    dict(map=3, quarter=3, theme={'id': 'space-adventures', 'version': 1}, guide='Cosmo',
         focus='Magnifiers, the stars, the helpful and harmful Sun, what is on the surface of Earth, and water and water safety',
         why='Cosmo looks up at the sky and then back at Earth. Magnifiers come first, because they show why tools help us see more. The stars and the Sun follow, and then what covers the surface of our own planet, ending with the water we need and how to be safe around it.',
         lessons=[
             L('E.5.3', 'e.magnifiers', ['N.1.2'], 18, "Cosmo's Magnifier: Making Small Things Look Bigger"),
             L('E.5.1', 'e.many_stars_uneven', ['N.1.2'], 15, 'Too Many to Count: Stars Across the Sky'),
             L('E.5.4', 'e.sun_helps_and_harms', ['N.1.4'], 21, 'Our Sun: How It Helps and How It Can Hurt'),
             L('E.6.1', 'e.earths_surface', ['N.1.2', 'P.8.1'], 24, 'Looking Down at Earth: Water, Rocks, Soil and Living Things'),
             L('E.6.2', 'e.need_water_be_safe', ['E.6.1'], 25, 'Water We Need: Using It and Staying Safe Around It'),
         ]),
    dict(map=4, quarter=4, theme={'id': 'animals', 'version': 1}, guide='Pip',
         focus='Observing living things, living and nonliving, the parts of a plant, what living things need, and how young are like their parents',
         why='Pip the river otter lives where real plants and animals can be watched. Children observe a living thing in its place, decide what makes it living, look closely at a plant, find out what all plants and animals need, and see that young are like their parents but not exactly the same.',
         lessons=[
             L('L.14.1', 'l.observe_living_things', ['N.1.2'], 2, "Pip's Nature Watch: Living Things and Where They Live"),
             L('L.14.3', 'l.living_and_nonliving', ['L.14.1', 'N.1.4'], 13, 'Living or Nonliving? How Can You Tell?'),
             L('L.14.2', 'l.parts_of_plants', ['L.14.1'], 14, 'Roots, Stem, Leaves, Flowers: The Parts of a Plant'),
             L('L.17.1', 'l.basic_needs', ['L.14.3'], 12, 'Air, Water, Food, Space: What Living Things Need'),
             L('L.16.1', 'l.like_their_parents', ['L.14.1', 'P.8.1'], 19, 'Like My Parents, but Still Me: Plants and Animals and Their Young'),
         ]),
]

INTRO = [
    "This assigns each of the 19 Florida Grade 1 science benchmarks now published on CPALMS (SC.1.*, adopted 2008) to one lesson in four maps: 5, 4, 5 and 5 lessons. Count by body of knowledge: Nature of Science 4, Earth and Space Science 7, Physical Science 3, Life Science 5.",
    "Order: the habits of science first, because later lessons use them; then motion, forces and gravity, with things a child can handle; then the sky and Earth's surface; then living things. Every prerequisite is a Grade 1 benchmark taught in an earlier lesson.",
    "A grown-up reads every part aloud. Every lesson asks for real observing or trying with safe things at home, which the grown-up sees and ticks off in Apply and explain.",
    "Safety goes in each lesson that needs it: never look straight at the Sun, with or without a magnifier or any other lens, and never use a magnifier in sunlight; a grown-up stays within reach for any work in or near water, even a bowl or a bath; taste only food a grown-up gives; feel hot or cold only with warm and cool water a grown-up has checked; do not touch or taste unknown plants or wild animals.",
]
QUESTIONS = [
    "New state standards. The State Board of Education adopted B.E.S.T. science standards on December 16, 2026. The Department of Education says the K-2 standards are to be implemented in 2028-29 and everything in 2029-30. This scope follows the benchmarks now on CPALMS. The owner should decide when Kindergarten to Grade 3 science is matched to the new set; until that comparison is done, science should not be described as aligned to the new standards.",
    "Every benchmark is classed auto, as in the Kindergarten science scope, so each lesson has a check and can later be paired with a game. A check cannot see a child investigate, sort, demonstrate or keep a record, so the grown-up sees that in Apply and explain. The strongest cases for a hands-on or parent-reviewed mission instead are SC.1.N.1.1, SC.1.N.1.3, SC.1.P.8.1, SC.1.P.12.1, SC.1.P.13.1, SC.1.E.5.2, SC.1.E.5.3 and SC.1.L.14.1.",
    "SC.1.N.1.1 says in teams and SC.1.N.1.2 says compare with others. At home the team may be a parent, brother, sister or friend; the lessons will say so.",
    "The game numbers are placeholders that keep the scope tool's check valid. No bundle is pinned.",
    "Prerequisite order is the author's reading of the benchmarks, not a published progression.",
]


def main():
    rows = [saved(i) for i in SAVED] + [record(i, c, s, t, b) for i, c, s, t, b in RECORDS]
    assert rows[14]['cluster'] == LIVING, rows[14]['cluster']  # the typed big idea matches the saved page of SC.1.L.14.1
    assert len(rows) == 19 and len({r['code'] for r in rows}) == 19
    taught = [l['code'] for m in MAPS for l in m['lessons']]
    assert sorted(taught) == sorted(r['code'] for r in rows), 'every benchmark once'
    for m in MAPS:
        m['lessons'] = [{'id': f"M{m['map']}-L{n:02d}", **l} for n, l in enumerate(m['lessons'], 1)]
    scope = {'schema': 1, 'subject': 'science', 'subjectName': 'Science', 'grade': 1, 'author': 'clapp',
             'status': 'draft for review; not approved by the parent', 'intro': INTRO, 'openQuestions': QUESTIONS, 'maps': MAPS}
    for rel, data in {'candidate/inputs/standards/grade-1/science-standards.json': rows,
                      'candidate/inputs/standards/grade-1/science-kinds.json': {r['key']: r['kind'] for r in rows},
                      'candidate/content/curriculum/grade-1/science-scope.json': scope}.items():
        f = os.path.join(HERE, rel)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    from collections import Counter
    print(len(rows), 'rows;', len(taught), 'lessons;', dict(Counter(r['strand'] for r in rows)))


if __name__ == '__main__':
    main()
