#!/usr/bin/env python3
"""Builds the Kindergarten science candidate: standards rows, kinds and the four-map scope.

Benchmark wording, body of knowledge and big idea are read from the saved CPALMS benchmark pages in
source/cpalms/p<id>.html (https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>, ids 1547 to 1565,
fetched 2026-12-23). Run from this folder: python3 build.py
"""
import html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
IDS = range(1547, 1566)


def page(i):
    t = open(os.path.join(HERE, 'source', 'cpalms', f'p{i}.html'), encoding='utf-8').read()
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    t = html.unescape(re.sub(r'<[^>]+>', '\n', t))
    return [x.strip() for x in t.split('\n') if x.strip()]


def tidy(s):
    return re.sub(r'\s+', ' ', s.replace('\xa0', ' ')).strip()


def row(i):
    L = page(i)
    code = L[1]
    assert re.fullmatch(r'SC\.K\.[NEPL]\.\d+\.\d+', code), (i, code)
    assert L[0].startswith(code + ' - '), i
    text = L[5]
    assert tidy(L[0]) == tidy(f'{code} - {text}'), i
    after = lambda label: L[L.index(label) + 1]
    assert after('Subject Area:') == 'Science' and after('Grade:') == 'K', i
    assert after('Date Adopted or Revised:') == '02/08' and after('Status:') == 'State Board Approved', i
    a, b = L.index('Big Idea:'), L.index('Date Adopted or Revised:')
    return {
        'key': f'science/{code}', 'subject': 'science', 'subjectName': 'Science', 'grade': 0, 'code': code,
        'text': tidy(text), 'kind': 'auto',
        'strand': after('Body of Knowledge:'), 'cluster': tidy(' '.join(L[a + 1:b])),
        'clarifications': [], 'examples': [],
        'cpalmsId': i, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{i}',
    }


def L(code, skill, prereqs, game, worksheet):
    return {'code': f'SC.K.{code}', 'skill': f'gk.science.{skill}', 'prereqs': [f'SC.K.{p}' for p in prereqs], 'game': game, 'worksheet': worksheet}


MAPS = [
    dict(map=1, quarter=1, theme={'id': 'ocean-explorers', 'version': 1}, guide='Marina',
         focus='The five senses, observing with them, learning by looking closely, drawing what is seen, and sorting objects by what can be observed',
         why='Marina explores the shore with her eyes, ears, nose, tongue and hands. The year starts with the five senses because every later lesson asks the child to observe something and say what was noticed. Looking closely, drawing an object with its main parts, and sorting shells and pebbles by size, shape, color, hot or cold, heavy or light and texture are the tools the other three maps use.',
         lessons=[
             L('L.14.1', 'l.five_senses', [], 2, 'Marina\'s Five Senses: Eyes, Ears, Nose, Tongue and Skin'),
             L('N.1.2', 'n.observe_with_senses', ['L.14.1'], 13, 'What Do You Notice? Observing with the Five Senses'),
             L('N.1.5', 'n.learn_by_observing', ['N.1.2'], 14, 'Look Closely: Learning by Careful Observation'),
             L('N.1.4', 'n.draw_major_features', ['N.1.2'], 19, 'Draw What You See: A Picture with the Main Parts'),
             L('P.8.1', 'p.sort_by_properties', ['N.1.2'], 17, 'Sort the Shore Finds: Size, Shape, Color, Hot or Cold, Heavy or Light, and Texture'),
         ]),
    dict(map=2, quarter=2, theme={'id': 'robots-and-inventors', 'version': 1}, guide='Beeper',
         focus='Changing the shape of paper and clay, how things move, pushes and pulls, things falling to the ground, and sound',
         why='Beeper tinkers at Sprocket Lab. Paper is cut, torn and crumpled and clay is smashed and rolled; toy carts go fast and slow, straight and round; a push or a pull starts, stops or turns them; and anything let go falls to the ground unless something holds it up. The map ends with sound: a rubber band, a drum and a ruler on a desk all shake back and forth when they make a sound.',
         lessons=[
             L('P.9.1', 'p.change_shape_of_materials', ['P.8.1'], 12, 'Cut, Tear, Crumple, Smash, Roll: Changing the Shape of Paper and Clay'),
             L('P.12.1', 'p.ways_things_move', ['N.1.2'], 23, 'Fast, Slow, Straight, Round and Round: How Things Move'),
             L('P.13.1', 'p.push_and_pull', ['P.12.1'], 22, 'Push It, Pull It: Changing How a Thing Moves'),
             L('E.5.1', 'e.gravity_pulls_down', ['P.13.1'], 16, 'Down It Goes: Things Fall Unless Something Holds Them Up'),
             L('P.10.1', 'p.sound_vibrates', ['L.14.1', 'N.1.2'], 24, 'Shake and Hum: Things That Make Sound Vibrate'),
         ]),
    dict(map=3, quarter=3, theme={'id': 'space-adventures', 'version': 1}, guide='Cosmo',
         focus='Day and night, the Sun in the daytime sky, the Moon by night and by day, and how big, small, near and far things look from Earth',
         why='Cosmo and the Starhop Explorers watch the sky from the ground. Day follows night and night follows day, again and again. The Sun is seen only in the daytime; the Moon is sometimes seen at night and sometimes in the day. A tree far away looks small and a ball close by looks big, which gets a child ready to think about why the huge Sun looks small. Every sky lesson says never to look straight at the Sun.',
         lessons=[
             L('E.5.2', 'e.day_and_night_pattern', ['N.1.2'], 13, 'Day, Night, Day, Night: A Pattern That Repeats'),
             L('E.5.3', 'e.sun_in_daytime', ['E.5.2'], 14, 'Where Is the Sun? Only in the Daytime Sky'),
             L('E.5.4', 'e.moon_day_and_night', ['E.5.2'], 15, 'Moon Watch: Sometimes at Night, Sometimes in the Day'),
             L('E.5.5', 'e.big_and_small', ['N.1.2'], 20, 'Big and Small: How Things Look from Earth'),
             L('E.5.6', 'e.near_and_far', ['E.5.5'], 21, 'Near and Far: Why Far Things Look Small'),
         ]),
    dict(map=4, quarter=4, theme={'id': 'animals', 'version': 1}, guide='Pip',
         focus='How plants and animals are alike and different, real animals and story animals, keeping picture records, and collecting information with a partner',
         why='Pip the river otter and friends live at the springs, where real plants and animals can be watched: how they look and what they do. Story animals that talk and wear clothes are compared with real ones. The year ends with two lessons that put the practices together: keeping a picture record of what was observed, and working with a partner to collect information.',
         lessons=[
             L('L.14.3', 'l.plants_animals_alike_different', ['N.1.2', 'P.8.1'], 18, 'Alike and Different: How Plants and Animals Look and What They Do'),
             L('L.14.2', 'l.real_or_pretend', ['L.14.3'], 25, 'Real or Pretend? Animals and Plants in Stories'),
             L('N.1.3', 'n.keep_picture_records', ['N.1.4'], 19, 'My Science Notebook: Keeping Picture Records'),
             L('N.1.1', 'n.collect_with_partner', ['N.1.2', 'N.1.3'], 12, 'Science Partners: Collecting Information Together'),
         ]),
]

INTRO = [
    "This assigns each of the 19 Florida Kindergarten science benchmarks (SC.K.*, Next Generation Sunshine State Standards) to one lesson in four maps: 19 lessons, 5, 5, 5 and 4 per map. Count by body of knowledge: Nature of Science 5, Earth and Space Science 6, Physical Science 5, Life Science 3.",
    "Order: the five senses and observing first, because every later lesson asks the child to observe; then matter, motion, forces and sound with things a child can handle; then the sky; then living things, ending with picture records and working with a partner. Kindergarten is the first grade, so every prerequisite is a Kindergarten benchmark and points to an earlier lesson.",
    "Children this age are not expected to read the lessons. An adult reads everything aloud. Every lesson asks for real observing with safe household things, which the adult sees and ticks off in the lesson's Apply and explain task.",
    "Safety is written into each lesson that needs it: never look straight at the Sun (Map 3); taste only food an adult gives you and smell by wafting (Map 1); hot or cold is felt only with warm and cool water an adult has checked (Map 1); child scissors with an adult (Map 2).",
]

QUESTIONS = [
    "Every benchmark is classed as a game lesson (auto), as in the passed Kindergarten math scope, so that all 19 can be written as lessons with a check and later paired with a k-* game. Most of these benchmarks ask the child to observe, investigate, sort, draw or work with a partner, which a check alone cannot see. In each lesson the check covers what can be shown by choosing, and the adult sees the real observing in Apply and explain. The parent may prefer some of these as hands-on or parent-reviewed missions instead, as Grade 3 science does: the strongest cases are SC.K.N.1.1 (partner), SC.K.N.1.3 (records), SC.K.N.1.4 (drawing), SC.K.P.8.1 (sorting), SC.K.P.9.1, SC.K.P.12.1, SC.K.P.13.1 and SC.K.E.5.1 (investigating), SC.K.P.10.1 (feeling vibration), SC.K.E.5.4 (watching the Moon over days) and SC.K.L.14.3 (observing living things).",
    "Worlds: ocean-explorers (Marina), robots-and-inventors (Beeper), space-adventures (Cosmo) and animals (Pip). None needs an accuracy review. The parent or AG may prefer other pairings; dinosaurs (Trixie) is not used because Kindergarten life science is about plants and animals a child can observe today.",
    "SC.K.N.1.1 asks the child to collaborate with a partner. At home the partner may be a parent, brother, sister or friend; the lesson will say so.",
    "SC.K.E.5.4 is best seen over several days. The lesson will ask the family to look for the Moon on a few days and nights and keep a picture record, which SC.K.N.1.3 can reuse.",
    "The catalog style numbers only keep the scope tool's check valid. No Grade 2 bundle in content/games is to be pinned by a Kindergarten lesson (GK-GAME-CONTROL-V1, room #3561). Which k-* bundle each lesson pins is for the Kindergarten game map after the bundles pass review.",
    "Prerequisite order is my reading of the benchmarks, not taken from a published progression.",
]


def main():
    rows = [row(i) for i in IDS]
    assert len(rows) == 19 and len({r['code'] for r in rows}) == 19
    kinds = {r['key']: r['kind'] for r in rows}
    taught = [l['code'] for m in MAPS for l in m['lessons']]
    assert sorted(taught) == sorted(r['code'] for r in rows), 'every benchmark once'
    for m in MAPS:
        m['lessons'] = [{'id': f"M{m['map']}-L{n:02d}", **l} for n, l in enumerate(m['lessons'], 1)]
    scope = {'schema': 1, 'subject': 'science', 'subjectName': 'Science', 'grade': 0, 'author': 'claude',
             'status': 'draft for review; not approved by the parent', 'intro': INTRO, 'openQuestions': QUESTIONS, 'maps': MAPS}
    out = {
        'candidate/inputs/standards/grade-k/science-standards.json': rows,
        'candidate/inputs/standards/grade-k/science-kinds.json': kinds,
        'candidate/content/curriculum/grade-k/science-scope.json': scope,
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
