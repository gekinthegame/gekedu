#!/usr/bin/env python3
"""Builds the Kindergarten computer science candidate: standards rows, kinds and the four-map scope.

Benchmark wording, strand, standard and clarifications are read from the saved CPALMS benchmark pages in
source/cpalms/p<id>.html (https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>, ids 119473 to
119496 without 119488, fetched 2026-12-23). SC.K.PE.1.2 has no working CPALMS page; its row is read from the
state's adopted standards, source/state/kindergarten-pages-15-18.txt (the text of PDF pages 15 to 18 of
source/state/csstandards202407.pdf). Run from this folder: python3 build.py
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
        'code': code, 'text': tidy(text), 'kind': KIND.get(code, 'auto'),
        'strand': after('Strand:'), 'cluster': tidy(after('Standard:')),
        'clarifications': clar, 'examples': [],
        'cpalmsId': i, 'cpalmsUrl': f'https://www.cpalms.org/PreviewStandard/Preview/{i}',
    }


STATE_URL = 'https://cpalmsmediaprod.blob.core.windows.net/uploads/docs/standards/best/cs/csstandards202407.pdf'
KIND = {'SC.K.PE.1.2': 'hands-on', 'SC.K.CO.1.4': 'review', 'SC.K.CC.1.1': 'review'}


def state_row():
    """SC.K.PE.1.2 from the state document. The CPALMS id is not known and is not guessed."""
    t = open(os.path.join(HERE, 'source', 'state', 'kindergarten-pages-15-18.txt'), encoding='utf-8').read().split('\n')
    n = next(i for i, x in enumerate(t) if x.startswith('SC.K.PE.1.2 '))
    text = t[n][len('SC.K.PE.1.2 '):].strip()
    assert text == 'Develop a series of steps to complete a task.', text
    assert t[n + 1].startswith('Example: '), t[n + 1]
    assert t[n - 3].startswith('SC.K.PE.1 ') and t[n + 2].startswith('SC.K.PE.2 '), (t[n - 3], t[n + 2])
    strand = next(x for x in reversed(t[:n]) if x.endswith(' Strand'))[:-len(' Strand')]
    return {
        'key': 'computer-science/SC.K.PE.1.2', 'subject': 'computer-science', 'subjectName': 'Computer Science', 'grade': 0,
        'code': 'SC.K.PE.1.2', 'text': text, 'kind': KIND['SC.K.PE.1.2'],
        'strand': strand, 'cluster': t[n - 3][len('SC.K.PE.1 '):].strip(),
        'clarifications': [], 'examples': [t[n + 1][len('Example: '):].strip()],
        'cpalmsId': None, 'cpalmsUrl': None,
        'source': f"Florida's State Academic Standards for Computer Science (July 2024), printed page 13, PDF page 17: {STATE_URL}#page=17",
    }


def L(code, skill, prereqs, game, worksheet, mission=None, observe=None):
    l = {'code': f'SC.K.{code}', 'skill': f'gk.computer-science.{skill}', 'prereqs': [f'SC.K.{p}' for p in prereqs], 'game': game}
    if mission: l['mission'] = mission
    if observe: l['observe'] = observe
    l['worksheet'] = worksheet
    return l


MAPS = [
    dict(map=1, quarter=1, theme={'id': 'robots-and-inventors', 'version': 1}, guide='Beeper',
         focus='The parts of a computer, the parts we use with our eyes, ears and hands, what icons mean, caring for devices, finding letters on a keyboard, and technology in daily life',
         why='Sprocket Lab is full of machines, so the parts of a computer are things Beeper can point to: a screen, a keyboard, a mouse, headphones. The year starts here because every later lesson talks about devices, and a child needs the names first. From the first lesson the adult models asking before a device is used, online or not, so the habit is in place before Map 2 teaches the reason. Care comes before the keyboard lesson so that hands-on time starts with gentle hands, no food or drink, and no magnets.',
         lessons=[
             L('CO.1.1', 'co.device_components', [], 16, 'Sprocket Lab Parts: Screen, Keyboard, Mouse and More'),
             L('CO.1.2', 'co.components_and_senses', ['CO.1.1'], 2, 'See It, Hear It, Touch It: Computer Parts and Our Senses'),
             L('CO.1.6', 'co.universal_icons', ['CO.1.1'], 14, 'Little Pictures, Big Meanings: What Icons Tell Us'),
             L('CO.1.7', 'co.care_for_devices', ['CO.1.1'], 12, 'Gentle Hands: Taking Care of Devices'),
             L('CO.1.5', 'co.keyboard_cvc_words', ['CO.1.1', 'CO.1.7'], 19, 'Find the Letters: Cat, Dog and Other Short Words on the Keyboard',
               observe='The adult first checks that the child can say the sounds in a short word such as cat. The child then explores a real keyboard with clean hands, finding and pressing the letters of two or three short words while the adult watches. Pointing on a drawn keyboard is practice only and does not count as the exploration.'),
             L('TI.1.1', 'ti.technology_in_daily_life', ['CO.1.1'], 13, 'Technology All Around: Tools We Use Every Day'),
         ]),
    dict(map=2, quarter=2, theme={'id': 'superheroes', 'version': 1}, guide='Nova',
         focus='Why we have rules, asking a grown-up before using a device that can connect, the risks of talking to people online, private information, passwords, and keeping eyes, ears and body healthy around screens',
         why='Nova and the Skybridge Helpers keep people safe, which is what this map is about. It opens with why rules matter, because every safety lesson after it is a rule with a reason: ask a grown-up before using a phone, tablet or computer, whether or not it is online at the time; keep private information private, keep a password between you and a parent or guardian. It closes with the body: what screens and headphones do to eyes and ears, and balancing screen time with moving and playing.',
         lessons=[
             L('TI.2.1', 'ti.importance_of_rules', [], 15, 'Rules Keep Us Safe: Why We Have Them'),
             L('HS.1.2', 'hs.ask_adult_permission', ['TI.2.1', 'CO.1.1'], 16, 'Ask First: A Grown-Up Says Yes Before You Use a Device'),
             L('HS.1.1', 'hs.risks_of_internet', ['HS.1.2'], 17, 'Who Is There? Staying Safe with People Online'),
             L('HS.1.4', 'hs.private_information', ['HS.1.1'], 18, 'Keep It Private: Information We Do Not Share'),
             L('HS.1.3', 'hs.passwords_protect_privacy', ['HS.1.4'], 20, 'A Password Is a Key: Keep It Between You and Your Parent'),
             L('HS.2.1', 'hs.technology_and_senses', ['CO.1.2'], 21, 'Eyes and Ears: How Screens and Headphones Feel'),
             L('HS.2.2', 'hs.balance_screen_and_play', ['HS.2.1'], 22, 'Screen Time and Play Time: Finding a Healthy Balance'),
         ]),
    dict(map=3, quarter=3, theme={'id': 'space-adventures', 'version': 1}, guide='Cosmo',
         focus='Patterns in daily routines and missing steps, putting steps in order, making up the steps for a task, a program as instructions made by people, repeating patterns, and sorting information',
         why='A Starhop launch happens in order: suit on, buckle in, count down, lift off. Cosmo uses routines like this to teach the thinking behind computing without a screen: notice the steps of a routine and spot a missing one, put given steps in order, make up the steps for a new task and watch a grown-up follow them exactly, see that a computer follows instructions people wrote for it, make and continue a repeating pattern, and sort things into groups.',
         lessons=[
             L('PE.3.3', 'pe.daily_patterns_and_routines', [], 13, 'Every Day, the Same Way: Routines and Missing Steps'),
             L('PE.3.2', 'pe.logical_order_sequencing', ['PE.3.3'], 23, 'First, Next, Last: Putting Steps in Order',
               observe='The child puts three or four real picture cards or objects in order for a task and tells the adult why that order works.'),
             L('PE.1.2', 'pe.develop_steps_for_a_task', ['PE.3.2'], None, 'My Steps: Telling a Grown-Up How to Do a Job',
               mission='The child thinks up the steps for a task not practised in the lesson, such as making a sandwich, setting a place at the table or feeding a pet, and says or draws them in order. The adult writes the steps down and then follows them exactly as given, without filling gaps. Together they see whether the plan worked, and the child adds or moves a step if it did not. The adult checks that the steps were the child\'s own, that they were in a workable order, and that the child fixed the plan when a step was missing.'),
             L('PE.1.1', 'pe.program_is_instructions', ['PE.1.2', 'CO.1.1'], 24, 'People Write the Steps: What a Computer Program Is'),
             L('PE.3.4', 'pe.repeating_patterns', ['PE.3.3'], 25, 'Again and Again: Repeating Patterns with Letters, Numbers and Symbols',
               observe='The child makes a repeating pattern of their own with letters, numbers or symbols, on paper or with objects, and uses it for something: to finish a border, to tell the adult what comes next, or to give a clap-and-stamp sequence to follow. Choosing what comes next in a given pattern is practice only.'),
             L('PE.3.1', 'pe.arrange_or_sort_information', [], 17, 'Sort It Out: Arranging Things into Groups'),
         ]),
    dict(map=4, quarter=4, theme={'id': 'detectives', 'version': 1}, guide='Nora',
         focus='What data is, comparing with tally marks and picture graphs, tools for making things, making a project that shares an idea, and giving kind, specific feedback',
         why='Nora and the Magnifier Club collect clues, and clues are data. The map defines data as information we can sort and organize, then compares groups with tally marks and picture graphs. The year ends with making: the tools people use to draw, record and build, a project of the child\'s own, and a specific compliment on someone else\'s project.',
         lessons=[
             L('PE.2.1', 'pe.types_of_data', ['PE.3.1'], 14, 'Clues Are Data: Kinds of Information'),
             L('PE.2.2', 'pe.compare_data_representations', ['PE.2.1'], 18, 'Tally Marks and Picture Graphs: Which Has More?'),
             L('CO.1.3', 'co.tools_for_creative_expression', ['CO.1.1'], 12, 'Tools for Making: Drawing, Recording and Building'),
             L('CO.1.4', 'co.create_a_project', ['CO.1.3'], None, 'My Project: Showing a Thought or an Idea',
               mission='The child makes a project of their own that shows a thought or an idea: a drawing, a model, a recording or a picture made with a drawing tool. The child chooses the idea and the tool and tells the adult what the project shows. The adult checks that the child made it and can say what idea it expresses, and keeps it for the next lesson.'),
             L('CC.1.1', 'cc.positive_feedback', ['CO.1.4'], None, 'I Like How You...: Giving a Kind, Specific Compliment',
               mission='The child looks at a project made by another child, such as a brother, sister, cousin or friend, and gives a compliment that names something specific in it ("I like how you made the roof red"), not only "good job". The adult checks that the compliment was kind, was about the other child\'s work, and named a specific part. If no other child is available, a compliment on a project the adult made is a rehearsal: the adult records it as practice and the mission stays open until the child can do it with a peer.'),
         ]),
]

INTRO = [
    "This assigns each of the 24 Florida Kindergarten computer science benchmarks (SC.K.CC, CO, HS, PE and TI; adopted July 2024) to one lesson in four maps: 24 lessons, 6, 7, 6 and 5 per map. Count by strand: Communication and Collaboration 1, Computing Components 7, Personal Health and Safety 6, Programming and Software Engineering 8, Technological Impact 2. Twenty-three rows are read from CPALMS benchmark pages. SC.K.PE.1.2 has no working CPALMS page and is read from the state's adopted standards document, which lists all 24. The seven K-12 computational thinking habits (SC.K12.CTR.*) are already in the shared standards file as parent-rated habits and are not repeated or taught as lessons here.",
    "Order: the parts of a device and how to care for one first; then rules, safety and health; then routines, order, making up steps, programs, patterns and sorting, taught away from the screen; then data, tools for making, a project and feedback.",
    "Twenty-one benchmarks are game lessons and three are missions an adult checks: making up the steps for a task (SC.K.PE.1.2, hands-on), creating a project (SC.K.CO.1.4, parent-reviewed) and complimenting a peer's project (SC.K.CC.1.1, parent-reviewed). Three game lessons also name something the adult must see the child do, in the lesson's observe line: putting real things in order (SC.K.PE.3.2), creating and using a pattern (SC.K.PE.3.4) and exploring a real keyboard (SC.K.CO.1.5). A score on choosing answers does not stand in for any of these.",
    "Children this age are not expected to read the lessons. An adult reads everything aloud. Most lessons need no device beyond the one showing the lesson.",
    "Safety and privacy are written into the lessons that need them: the child asks a grown-up before using any phone, tablet or computer, whether or not it is online, and the adult models this from the first lesson of Map 1; every name, address, phone number and password in a lesson is made up, and no lesson asks a child to type, say or record a real one into the app or anywhere else; private information and passwords are shared only with a parent or guardian; devices are kept away from food, drink and magnets; headphone volume is set by an adult.",
]

QUESTIONS = [
    "Kinds: SC.K.PE.1.2 is hands-on and SC.K.CO.1.4 and SC.K.CC.1.1 are parent-reviewed, following the independent review (KCS-02). The other 21 are game lessons (auto), as in the passed Kindergarten math and science scopes. Several of those 21 still ask for discussion a screen cannot hear (care, passwords, rules: SC.K.CO.1.7, SC.K.HS.1.3, SC.K.TI.2.1); the check covers what can be chosen and the adult hears the talk in each lesson's Apply and explain task. The parent may prefer missions for more of them.",
    "SC.K.CC.1.1's clarification expects specific compliments on peer projects. The mission needs another child's project. A compliment on an adult's project is a rehearsal and does not complete the mission, so a child with no peer available keeps this one open.",
    "SC.K.CO.1.5 needs a real keyboard for the observed part, and depends on the child knowing letter names and sounds from Kindergarten ELA. The app's Kindergarten answer types are choose-one and a number pad, so the check asks about letters and letter order on a pictured keyboard, and the adult watches the real exploring. It sits fifth in Map 1 but a family may prefer to take it later in the year.",
    "SC.K.PE.1.2: CPALMS id 119488, between SC.K.PE.1.1 and SC.K.PE.2.1, returns \"Invalid Page\". The benchmark is in the state's adopted standards (PDF page 17) and, per the independent review, in the state progression document. Its row has no CPALMS id or URL and carries a source line instead. If a tool later requires an id for every row, this one needs the real id from CPALMS, not a guess.",
    "Worlds: robots-and-inventors (Beeper), superheroes (Nova), detectives (Nora) and space-adventures (Cosmo), the same four as Grade 2 computer science, in a different order. None needs an accuracy review. The parent or AG may prefer other pairings.",
    "The catalog style numbers only keep the scope tool's check valid and are taken from the styles allowed for Kindergarten in room #3561. No Grade 2 bundle in content/games is to be pinned by a Kindergarten lesson (GK-GAME-CONTROL-V1). Which k-* bundle each game lesson pins is for the Kindergarten game map after the bundles pass. The three missions have no game.",
    "Prerequisite order is my reading of the benchmarks, not taken from a published progression. Five links cross maps: HS.1.2 and PE.1.1 need CO.1.1; HS.2.1 needs CO.1.2; PE.2.1 needs PE.3.1; CO.1.3 needs CO.1.1.",
]


def main():
    rows = [row(i) for i in IDS]
    at = next(n for n, r in enumerate(rows) if r['code'] == 'SC.K.PE.1.1') + 1
    rows.insert(at, state_row())
    assert len(rows) == 24 and len({r['code'] for r in rows}) == 24
    assert all(r['strand'] in {x['strand'] for x in rows if x['cpalmsId']} for r in rows)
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
    print(Counter(r['strand'] for r in rows)); print(Counter(r['kind'] for r in rows))
    cross = [(l['code'], p) for m in MAPS for l in m['lessons'] for p in l['prereqs'] if p not in [x['code'] for x in m['lessons']]]
    print('cross-map links:', cross)


if __name__ == '__main__':
    main()
