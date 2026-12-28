#!/usr/bin/env python3
"""Builds the Kindergarten computer science candidate: standards rows, kinds and the four-map scope.

Benchmark wording, strand, standard and clarifications are read from the saved CPALMS benchmark pages in
source/cpalms/p<id>.html (https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>, ids 119473 to
119496 without 119488, fetched 2026-12-23). Run from this folder: python3 build.py
"""
import html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
IDS = [i for i in range(119473, 119497) if i != 119488]
SKIP = {'Information', 'Related Courses', 'Related Resources', 'Clarifications'}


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
    assert re.fullmatch(r'SC\.K\.(CC|CO|HS|PE|TI)\.\d+\.\d+', code), (i, code)
    text = L[5]
    assert tidy(L[0]) == tidy(f'{code} - {text}'), i
    after = lambda label: L[L.index(label) + 1]
    assert after('Subject Area:') == 'Computer Science' and after('Grade:') == 'K', i
    assert after('Date Adopted or Revised:') == '07/24' and after('Status:') == 'State Board Approved', i
    # Between the benchmark text and "General Information" a page has tab names, counts and clarifications only.
    mid = [x for x in L[6:L.index('General Information')] if x not in SKIP and not x.isdigit()]
    clar = []
    for n in range(0, len(mid), 2):
        assert mid[n] == f'Clarification {n // 2 + 1}:', (i, mid)
        clar.append(tidy(mid[n + 1]))
    return {
        'key': f'computer-science/{code}', 'subject': 'computer-science', 'subjectName': 'Computer Science', 'grade': 0,
        'code': code, 'text': tidy(text), 'kind': 'auto',
        'strand': after('Strand:'), 'cluster': tidy(after('Standard:')),
        'clarifications': clar, 'examples': [],
        'cpalmsId': i, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{i}',
    }


def L(code, skill, prereqs, game, worksheet):
    return {'code': f'SC.K.{code}', 'skill': f'gk.computer-science.{skill}', 'prereqs': [f'SC.K.{p}' for p in prereqs], 'game': game, 'worksheet': worksheet}


MAPS = [
    dict(map=1, quarter=1, theme={'id': 'robots-and-inventors', 'version': 1}, guide='Beeper',
         focus='The parts of a computer, the parts we use with our eyes, ears and hands, what icons mean, caring for devices, finding letters on a keyboard, and technology in daily life',
         why='Sprocket Lab is full of machines, so the parts of a computer are things Beeper can point to: a screen, a keyboard, a mouse, headphones. The year starts here because every later lesson talks about devices, and a child needs the names first. Care comes before the keyboard lesson so that hands-on time starts with gentle hands, no food or drink, and no magnets.',
         lessons=[
             L('CO.1.1', 'co.device_components', [], 7, 'Sprocket Lab Parts: Screen, Keyboard, Mouse and More'),
             L('CO.1.2', 'co.components_and_senses', ['CO.1.1'], 2, 'See It, Hear It, Touch It: Computer Parts and Our Senses'),
             L('CO.1.6', 'co.universal_icons', ['CO.1.1'], 14, 'Little Pictures, Big Meanings: What Icons Tell Us'),
             L('CO.1.7', 'co.care_for_devices', ['CO.1.1'], 12, 'Gentle Hands: Taking Care of Devices'),
             L('CO.1.5', 'co.keyboard_cvc_words', ['CO.1.1', 'CO.1.7'], 19, 'Find the Letters: Cat, Dog and Other Short Words on the Keyboard'),
             L('TI.1.1', 'ti.technology_in_daily_life', ['CO.1.1'], 13, 'Technology All Around: Tools We Use Every Day'),
         ]),
    dict(map=2, quarter=2, theme={'id': 'superheroes', 'version': 1}, guide='Nova',
         focus='Why we have rules, asking a grown-up first, the risks of talking to people online, private information, passwords, and keeping eyes, ears and body healthy around screens',
         why='Nova and the Skybridge Helpers keep people safe, which is what this map is about. It opens with why rules matter, because every safety lesson after it is a rule with a reason: ask a grown-up before going online, keep private information private, keep a password between you and a parent or guardian. It closes with the body: what screens and headphones do to eyes and ears, and balancing screen time with moving and playing.',
         lessons=[
             L('TI.2.1', 'ti.importance_of_rules', [], 15, 'Rules Keep Us Safe: Why We Have Them'),
             L('HS.1.2', 'hs.ask_adult_permission', ['TI.2.1', 'CO.1.1'], 16, 'Ask First: A Grown-Up Says Yes Before You Go Online'),
             L('HS.1.1', 'hs.risks_of_internet', ['HS.1.2'], 17, 'Who Is There? Staying Safe with People Online'),
             L('HS.1.4', 'hs.private_information', ['HS.1.1'], 18, 'Keep It Private: Information We Do Not Share'),
             L('HS.1.3', 'hs.passwords_protect_privacy', ['HS.1.4'], 20, 'A Password Is a Key: Keep It Between You and Your Parent'),
             L('HS.2.1', 'hs.technology_and_senses', ['CO.1.2'], 21, 'Eyes and Ears: How Screens and Headphones Feel'),
             L('HS.2.2', 'hs.balance_screen_and_play', ['HS.2.1'], 22, 'Screen Time and Play Time: Finding a Healthy Balance'),
         ]),
    dict(map=3, quarter=3, theme={'id': 'space-adventures', 'version': 1}, guide='Cosmo',
         focus='Patterns in daily routines and missing steps, putting steps in order, a program as instructions made by people, repeating patterns, and sorting information',
         why='A Starhop launch happens in order: suit on, buckle in, count down, lift off. Cosmo uses routines like this to teach the thinking behind computing without a screen: notice the steps of a routine and spot a missing one, put steps in order, see that a computer follows instructions people wrote for it, make and continue a repeating pattern, and sort things into groups.',
         lessons=[
             L('PE.3.3', 'pe.daily_patterns_and_routines', [], 13, 'Every Day, the Same Way: Routines and Missing Steps'),
             L('PE.3.2', 'pe.logical_order_sequencing', ['PE.3.3'], 23, 'First, Next, Last: Putting Steps in Order'),
             L('PE.1.1', 'pe.program_is_instructions', ['PE.3.2', 'CO.1.1'], 24, 'People Write the Steps: What a Computer Program Is'),
             L('PE.3.4', 'pe.repeating_patterns', ['PE.3.3'], 25, 'Again and Again: Repeating Patterns with Letters, Numbers and Symbols'),
             L('PE.3.1', 'pe.arrange_or_sort_information', [], 17, 'Sort It Out: Arranging Things into Groups'),
         ]),
    dict(map=4, quarter=4, theme={'id': 'detectives', 'version': 1}, guide='Nora',
         focus='What data is, comparing with tally marks and picture graphs, tools for making things, making a project that shares an idea, and giving kind, specific feedback',
         why='Nora and the Magnifier Club collect clues, and clues are data. The map defines data as information we can sort and organize, then compares groups with tally marks and picture graphs. The year ends with making: the tools people use to draw, record and build, a project of the child\'s own, and a specific compliment on someone else\'s project.',
         lessons=[
             L('PE.2.1', 'pe.types_of_data', ['PE.3.1'], 14, 'Clues Are Data: Kinds of Information'),
             L('PE.2.2', 'pe.compare_data_representations', ['PE.2.1'], 18, 'Tally Marks and Picture Graphs: Which Has More?'),
             L('CO.1.3', 'co.tools_for_creative_expression', ['CO.1.1'], 12, 'Tools for Making: Drawing, Recording and Building'),
             L('CO.1.4', 'co.create_a_project', ['CO.1.3'], 19, 'My Project: Showing a Thought or an Idea'),
             L('CC.1.1', 'cc.positive_feedback', ['CO.1.4'], 15, 'I Like How You...: Giving a Kind, Specific Compliment'),
         ]),
]

INTRO = [
    "This assigns each of the 23 Florida Kindergarten computer science benchmarks (SC.K.CC, CO, HS, PE and TI; adopted 07/24) to one lesson in four maps: 23 lessons, 6, 7, 5 and 5 per map. Count by strand: Communication and Collaboration 1, Computing Components 7, Personal Health and Safety 6, Programming and Software Engineering 7, Technological Impact 2. The seven K-12 computational thinking habits (SC.K12.CTR.*) are already in the shared standards file as parent-rated habits and are not repeated or taught as lessons here.",
    "Order: the parts of a device and how to care for one first; then rules, safety and health online; then routines, order, programs, patterns and sorting, taught away from the screen; then data, tools for making, a project and feedback.",
    "Children this age are not expected to read the lessons. An adult reads everything aloud. Most lessons need no device beyond the one showing the lesson; where a keyboard or another device helps, the lesson will also give a paper route, such as a printed or drawn keyboard.",
    "Safety and privacy are written into the lessons that need them: a grown-up is asked before any device goes online; no lesson asks a child to type, say or record a real name, address, phone number or password into the app or anywhere online; private information and passwords are shared only with a parent or guardian; devices are kept away from food, drink and magnets; headphone volume is set by an adult.",
]

QUESTIONS = [
    "Every benchmark is classed as a game lesson (auto), as in the passed Kindergarten math and science scopes, so that all 23 can be written as lessons with a check. Several ask the child to do something a screen cannot see: create a project (SC.K.CO.1.4), give feedback on a peer's project (SC.K.CC.1.1), explore a keyboard (SC.K.CO.1.5), discuss care, passwords and rules (SC.K.CO.1.7, SC.K.HS.1.3, SC.K.TI.2.1). Grade 2 classes its nearest neighbours differently: handling devices is hands-on and creating a product is parent-reviewed. I propose the check covers what can be chosen, and the adult sees the real work in each lesson's Apply and explain task. The parent or the reviewer may prefer hands-on or parent-reviewed missions for some of these, most of all SC.K.CO.1.4 and SC.K.CC.1.1.",
    "SC.K.CC.1.1's clarification expects compliments on peer projects. At home the peer may be a brother, sister, friend or parent; the lesson will say so, and may use a project the adult made.",
    "SC.K.CO.1.5 asks the child to explore a keyboard through consonant-vowel-consonant words. The app's Kindergarten answer types are choose-one and a number pad, so the check would ask the child to find letters and letter order on a pictured keyboard, and the real typing or pointing happens with the adult. This depends on the child knowing letter names and sounds from Kindergarten ELA; it sits fifth in Map 1 but a family may prefer to take it later in the year.",
    "CPALMS id 119488, between SC.K.PE.1.1 and SC.K.PE.2.1, returns \"Invalid Page\". Grade 1 also has a single PE.1 benchmark, so I read this as an unused id and not a missing SC.K.PE.1.2, but I have not confirmed it against the state's standards document.",
    "Worlds: robots-and-inventors (Beeper), superheroes (Nova), detectives (Nora) and space-adventures (Cosmo), the same four as Grade 2 computer science, in a different order. None needs an accuracy review. The parent or AG may prefer other pairings.",
    "The catalog style numbers only keep the scope tool's check valid. No Grade 2 bundle in content/games is to be pinned by a Kindergarten lesson (GK-GAME-CONTROL-V1, room #3561). Which k-* bundle each lesson pins is for the Kindergarten game map after the bundles pass.",
    "Prerequisite order is my reading of the benchmarks, not taken from a published progression.",
]


def main():
    rows = [row(i) for i in IDS]
    assert len(rows) == 23 and len({r['code'] for r in rows}) == 23
    kinds = {r['key']: r['kind'] for r in rows}
    taught = [l['code'] for m in MAPS for l in m['lessons']]
    assert sorted(taught) == sorted(r['code'] for r in rows), 'every benchmark once'
    for m in MAPS:
        m['lessons'] = [{'id': f"M{m['map']}-L{n:02d}", **l} for n, l in enumerate(m['lessons'], 1)]
    scope = {'schema': 1, 'subject': 'computer-science', 'subjectName': 'Computer Science', 'grade': 0, 'author': 'claude',
             'status': 'draft for review; not approved by the parent', 'intro': INTRO, 'openQuestions': QUESTIONS, 'maps': MAPS}
    out = {
        'candidate/inputs/standards/grade-k/computer-science-standards.json': rows,
        'candidate/inputs/standards/grade-k/computer-science-kinds.json': kinds,
        'candidate/content/curriculum/grade-k/computer-science-scope.json': scope,
    }
    for rel, data in out.items():
        f = os.path.join(HERE, rel)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, 'w', encoding='utf-8') as fh:
            json.dump(data, fh, indent=2, ensure_ascii=False)
            fh.write('\n')
    print(len(rows), 'rows;', sum(len(m['lessons']) for m in MAPS), 'lessons')
    from collections import Counter
    print(Counter(r['strand'] for r in rows))


if __name__ == '__main__':
    main()
