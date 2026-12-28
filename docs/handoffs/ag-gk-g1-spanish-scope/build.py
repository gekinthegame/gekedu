#!/usr/bin/env python3
"""Build Kindergarten and Grade 1 Spanish scope candidates (WL.K12.NM, FL Course #5007020).

Zero fabricated WL.K12.NL codes: live CPALMS verification on 2026-12-26 confirmed Florida
combines Novice Low and Novice Mid under WL.K12.NM.* (42 benchmarks, CPALMS IDs 4910-4951).
Rows are copied verbatim from inputs/standards/standards.json so shared-key rowText matches
the retained Grade 2 snapshot and scope-tool.mjs checkShared() passes cleanly.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
RETAINED = json.load(open(os.path.join(REPO, 'inputs', 'standards', 'standards.json'), encoding='utf-8'))
NM_BY_CODE = {r['code']: r for r in RETAINED if r['subject'] == 'spanish'}
assert len(NM_BY_CODE) == 42, f'Expected 42 retained WL.K12.NM rows, found {len(NM_BY_CODE)}'

K_MAPS = [
    {
        'map': 1,
        'quarter': 1,
        'theme': {'id': 'culture-mexico', 'version': 1},
        'guide': 'Mateo',
        'focus': 'Greetings, words about me, counting, and simple action directions',
        'why': 'Mexico is a close neighbor of Florida and home to many Spanish-speaking traditions, offering a warm starting place for hello, goodbye, and first words about oneself.',
        'lessons': [
            {
                'id': 'M1-L01',
                'code': 'WL.K12.NM.3.1',
                'skill': 'gk.spanish.nm.k_greetings',
                'prereqs': [],
                'game': None,
                'mission': 'Say hello, introduce yourself (or a favorite toy/character), and say goodbye in Spanish with a parent; parent checks the phrases with the guide card.',
                'worksheet': '¡Hola y adiós! Saying Hello and Goodbye',
            },
            {
                'id': 'M1-L02',
                'code': 'WL.K12.NM.6.1',
                'skill': 'gk.spanish.nm.k_greeting_customs',
                'prereqs': ['WL.K12.NM.3.1'],
                'game': 25,
                'worksheet': 'Friendly Greetings Where Spanish Is Spoken',
            },
            {
                'id': 'M1-L03',
                'code': 'WL.K12.NM.1.1',
                'skill': 'gk.spanish.nm.k_words_about_me',
                'prereqs': [],
                'game': 14,
                'worksheet': '¡Soy yo! Hearing Words About Me',
            },
            {
                'id': 'M1-L04',
                'code': 'WL.K12.NM.3.5',
                'skill': 'gk.spanish.nm.k_numbers_and_days',
                'prereqs': [],
                'game': 15,
                'worksheet': 'Uno, dos, tres: Counting and Calendar Words',
            },
            {
                'id': 'M1-L05',
                'code': 'WL.K12.NM.1.6',
                'skill': 'gk.spanish.nm.k_follow_directions',
                'prereqs': [],
                'game': 23,
                'worksheet': 'Move and Listen: Simple Action Directions',
            },
        ],
    },
    {
        'map': 2,
        'quarter': 2,
        'theme': {'id': 'culture-spain', 'version': 1},
        'guide': 'Lucia',
        'focus': 'Everyday polite expressions, gestures, sharing about me, and likes',
        'why': 'A sunny courtyard setting gives young learners everyday scenes for please, thank you, waving, smiling, and sharing simple likes.',
        'lessons': [
            {
                'id': 'M2-L01',
                'code': 'WL.K12.NM.1.2',
                'skill': 'gk.spanish.nm.k_everyday_words',
                'prereqs': [],
                'game': 25,
                'worksheet': 'Please, Thank You, and Everyday Needs',
            },
            {
                'id': 'M2-L02',
                'code': 'WL.K12.NM.3.6',
                'skill': 'gk.spanish.nm.k_gestures_and_tone',
                'prereqs': ['WL.K12.NM.3.1'],
                'game': None,
                'mission': 'Say three short Spanish words or greetings using matching gestures and voice tone (happy greeting, gentle please, simple question); parent observes clarity.',
                'worksheet': 'Wave, Smile, and Say It Clearly',
            },
            {
                'id': 'M2-L03',
                'code': 'WL.K12.NM.6.2',
                'skill': 'gk.spanish.nm.k_cultural_gestures',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': 20,
                'worksheet': 'Polite Gestures and Traditions',
            },
            {
                'id': 'M2-L04',
                'code': 'WL.K12.NM.4.1',
                'skill': 'gk.spanish.nm.k_tell_about_me',
                'prereqs': ['WL.K12.NM.3.1', 'WL.K12.NM.1.1'],
                'game': None,
                'mission': 'Share a name (real or fictional character) and one nearby object word in Spanish using memorized starter phrases; keep real details offline.',
                'worksheet': 'Me llamo...: Sharing One Word About Me',
            },
            {
                'id': 'M2-L05',
                'code': 'WL.K12.NM.4.3',
                'skill': 'gk.spanish.nm.k_likes_and_dislikes',
                'prereqs': ['WL.K12.NM.1.2'],
                'game': None,
                'mission': 'Point to pictures and name two things you like and one thing you do not like using me gusta / no me gusta with parent support.',
                'worksheet': 'Sí o no: Sharing What I Like',
            },
        ],
    },
    {
        'map': 3,
        'quarter': 3,
        'theme': {'id': 'animals', 'version': 1},
        'guide': 'Pip',
        'focus': 'Songs, rhymes, picture clues, action responses, colors, shapes, and drawing ideas',
        'why': 'Animal friends, songs, and colorful pictures support pre-readers and early listeners without requiring independent Spanish text decoding.',
        'lessons': [
            {
                'id': 'M3-L01',
                'code': 'WL.K12.NM.1.5',
                'skill': 'gk.spanish.nm.k_songs_and_rhymes',
                'prereqs': [],
                'game': 16,
                'worksheet': 'Canciones: Simple Songs, Rhymes, and Stories',
            },
            {
                'id': 'M3-L02',
                'code': 'WL.K12.NM.1.4',
                'skill': 'gk.spanish.nm.k_picture_facts',
                'prereqs': [],
                'game': 17,
                'worksheet': 'Look and Hear: Picture Clues in Spanish',
            },
            {
                'id': 'M3-L03',
                'code': 'WL.K12.NM.3.7',
                'skill': 'gk.spanish.nm.k_do_directions',
                'prereqs': ['WL.K12.NM.1.6'],
                'game': 14,
                'worksheet': 'Stand Up, Sit Down: Answering Directions',
            },
            {
                'id': 'M3-L04',
                'code': 'WL.K12.NM.7.2',
                'skill': 'gk.spanish.nm.k_colors_and_shapes',
                'prereqs': ['WL.K12.NM.1.1'],
                'game': 18,
                'worksheet': 'Colores y formas: Classroom Picture Words',
            },
            {
                'id': 'M3-L05',
                'code': 'WL.K12.NM.5.6',
                'skill': 'gk.spanish.nm.k_draw_ideas',
                'prereqs': [],
                'game': None,
                'mission': 'Draw a picture to represent one Spanish word family (favorite animal, color, or greeting scene) as pre-writing planning; parent notes the spoken Spanish word.',
                'worksheet': 'Draw First: Sharing an Idea with Pictures',
            },
        ],
    },
    {
        'map': 4,
        'quarter': 4,
        'theme': {'id': 'culture-peru', 'version': 1},
        'guide': 'Camila',
        'focus': 'Everyday cultural products, celebrations, songs/games, picture show-and-tell, and hello practice',
        'why': 'Vibrant crafts, music, clothing, and celebrations invite kindergarteners to experience Spanish-speaking cultures respectfully through play and pictures.',
        'lessons': [
            {
                'id': 'M4-L01',
                'code': 'WL.K12.NM.6.4',
                'skill': 'gk.spanish.nm.k_cultural_products',
                'prereqs': [],
                'game': 25,
                'worksheet': 'Food, Hats, Toys, and Homes',
            },
            {
                'id': 'M4-L02',
                'code': 'WL.K12.NM.8.3',
                'skill': 'gk.spanish.nm.k_celebrations',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': 20,
                'worksheet': 'Party Days Here and There',
            },
            {
                'id': 'M4-L03',
                'code': 'WL.K12.NM.6.3',
                'skill': 'gk.spanish.nm.k_cultural_play',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': None,
                'mission': 'Join in one age-appropriate, culturally authentic song, clapping game, or simple dance from a Spanish-speaking culture at home; parent records what was tried.',
                'worksheet': 'Let’s Join In: A Song, Game, or Dance',
            },
            {
                'id': 'M4-L04',
                'code': 'WL.K12.NM.4.6',
                'skill': 'gk.spanish.nm.k_show_and_tell',
                'prereqs': ['WL.K12.NM.1.4'],
                'game': None,
                'mission': 'Hold up one picture or toy and share one memorized Spanish word or short phrase about it with a parent or family member.',
                'worksheet': 'Show and Tell with One Spanish Picture',
            },
            {
                'id': 'M4-L05',
                'code': 'WL.K12.NM.9.1',
                'skill': 'gk.spanish.nm.k_say_hello_community',
                'prereqs': ['WL.K12.NM.3.1', 'WL.K12.NM.1.2'],
                'game': None,
                'mission': 'Use a Spanish greeting or polite word in a safe everyday moment (pretend home market, library story hour, or greeting a willing family member); parent logs setting and phrase.',
                'worksheet': 'Hello in Spanish: Home or Community Practice',
            },
        ],
    },
]

G1_MAPS = [
    {
        'map': 1,
        'quarter': 1,
        'theme': {'id': 'culture-mexico', 'version': 1},
        'guide': 'Mateo',
        'focus': 'Greetings, self-words, numbers and days, directions, and first picture-word reading',
        'why': 'Mexico connects closely to Florida communities and anchors greetings, numbers, action commands, and familiar labeled words.',
        'lessons': [
            {
                'id': 'M1-L01',
                'code': 'WL.K12.NM.3.1',
                'skill': 'g1.spanish.nm.greetings_and_introductions',
                'prereqs': [],
                'game': None,
                'mission': 'Greet a parent, introduce yourself (or a fictional character), and say goodbye using a time-of-day Spanish greeting; parent checks with the guide.',
                'worksheet': '¡Hola, amigo! Greetings and Introductions',
            },
            {
                'id': 'M1-L02',
                'code': 'WL.K12.NM.6.1',
                'skill': 'g1.spanish.nm.greeting_customs',
                'prereqs': ['WL.K12.NM.3.1'],
                'game': 15,
                'worksheet': 'Greeting Customs Across Spanish-Speaking Places',
            },
            {
                'id': 'M1-L03',
                'code': 'WL.K12.NM.1.1',
                'skill': 'g1.spanish.nm.listen_words_about_self',
                'prereqs': [],
                'game': 25,
                'worksheet': 'Todo sobre mí: Listening for Words About Me',
            },
            {
                'id': 'M1-L04',
                'code': 'WL.K12.NM.3.5',
                'skill': 'g1.spanish.nm.numbers_and_days',
                'prereqs': [],
                'game': 14,
                'worksheet': 'Números y días: Counting, Days, and Simple Phrases',
            },
            {
                'id': 'M1-L05',
                'code': 'WL.K12.NM.1.6',
                'skill': 'g1.spanish.nm.follow_directions',
                'prereqs': [],
                'game': 23,
                'worksheet': 'Simón dice: Following Two-Step Directions',
            },
            {
                'id': 'M1-L06',
                'code': 'WL.K12.NM.3.7',
                'skill': 'g1.spanish.nm.respond_to_directions',
                'prereqs': ['WL.K12.NM.1.6'],
                'game': 19,
                'worksheet': 'Listen and Respond to Simple Directions',
            },
            {
                'id': 'M1-L07',
                'code': 'WL.K12.NM.2.1',
                'skill': 'g1.spanish.nm.read_picture_labels',
                'prereqs': ['WL.K12.NM.1.1'],
                'game': 2,
                'worksheet': 'Picture Words: Reading Familiar Spanish Labels',
            },
        ],
    },
    {
        'map': 2,
        'quarter': 2,
        'theme': {'id': 'culture-spain', 'version': 1},
        'guide': 'Lucia',
        'focus': 'Everyday polite needs, gestures, personal phrases, likes Q&A, family words, and traditions',
        'why': 'A neighborhood courtyard provides a warm setting for polite daily expressions, preferences, family vocabulary, and everyday gestures.',
        'lessons': [
            {
                'id': 'M2-L01',
                'code': 'WL.K12.NM.1.2',
                'skill': 'g1.spanish.nm.everyday_expressions',
                'prereqs': [],
                'game': 25,
                'worksheet': 'Everyday Needs and Polite Expressions',
            },
            {
                'id': 'M2-L02',
                'code': 'WL.K12.NM.3.6',
                'skill': 'g1.spanish.nm.gestures_and_intonation',
                'prereqs': ['WL.K12.NM.3.1'],
                'game': None,
                'mission': 'Deliver three short Spanish cues (greeting, question, exclamation) with matching gestures and tone; parent verifies meaning is clear.',
                'worksheet': 'Voice and Gestures That Clarify Meaning',
            },
            {
                'id': 'M2-L03',
                'code': 'WL.K12.NM.4.1',
                'skill': 'g1.spanish.nm.tell_about_self',
                'prereqs': ['WL.K12.NM.3.1', 'WL.K12.NM.1.1'],
                'game': None,
                'mission': 'Share a name, age, or room object in Spanish using memorized phrases (real or fictional character profile; keep real personal details offline).',
                'worksheet': 'Me presento: Short Phrases About Myself',
            },
            {
                'id': 'M2-L04',
                'code': 'WL.K12.NM.3.3',
                'skill': 'g1.spanish.nm.ask_answer_likes',
                'prereqs': ['WL.K12.NM.1.2'],
                'game': None,
                'mission': 'Ask a parent one ¿Te gusta…? question and answer one question about a food, animal, or game in Spanish; parent checks both turns.',
                'worksheet': '¿Te gusta? Asking and Answering About Likes',
            },
            {
                'id': 'M2-L05',
                'code': 'WL.K12.NM.4.3',
                'skill': 'g1.spanish.nm.express_likes_dislikes',
                'prereqs': ['WL.K12.NM.3.3'],
                'game': None,
                'mission': 'Name two things you like and two you dislike in Spanish using me gusta / no me gusta with picture cards.',
                'worksheet': 'Me gusta, no me gusta: Expressing Preferences',
            },
            {
                'id': 'M2-L06',
                'code': 'WL.K12.NM.3.4',
                'skill': 'g1.spanish.nm.exchange_family_words',
                'prereqs': ['WL.K12.NM.4.1'],
                'game': None,
                'mission': 'Use family-word cards (fictional story family allowed) to ask and answer one simple question about who is in the picture.',
                'worksheet': 'Mi familia: Sharing Basic Family Words',
            },
            {
                'id': 'M2-L07',
                'code': 'WL.K12.NM.6.2',
                'skill': 'g1.spanish.nm.cultural_gestures_and_customs',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': 20,
                'worksheet': 'Everyday Gestures and Traditions',
            },
        ],
    },
    {
        'map': 3,
        'quarter': 3,
        'theme': {'id': 'animals', 'version': 1},
        'guide': 'Pip',
        'focus': 'Songs, visual stories, words in context, school-subject words, pre-writing, and story sequencing',
        'why': 'Animal stories, songs, and classroom objects bridge oral Spanish into contextual vocabulary and picture-sequence storytelling.',
        'lessons': [
            {
                'id': 'M3-L01',
                'code': 'WL.K12.NM.1.5',
                'skill': 'g1.spanish.nm.songs_rhymes_stories',
                'prereqs': [],
                'game': 16,
                'worksheet': 'Canciones y rimas: Songs, Poems, and Read-Alouds',
            },
            {
                'id': 'M3-L02',
                'code': 'WL.K12.NM.1.4',
                'skill': 'g1.spanish.nm.visual_media_clues',
                'prereqs': [],
                'game': 17,
                'worksheet': 'Visual Clues in Simple Spanish Stories and Media',
            },
            {
                'id': 'M3-L03',
                'code': 'WL.K12.NM.2.4',
                'skill': 'g1.spanish.nm.words_in_context',
                'prereqs': ['WL.K12.NM.2.1'],
                'game': 22,
                'worksheet': 'Words in Context: Animals, Food, and Places',
            },
            {
                'id': 'M3-L04',
                'code': 'WL.K12.NM.7.1',
                'skill': 'g1.spanish.nm.subject_area_keywords',
                'prereqs': [],
                'game': 14,
                'worksheet': 'Spanish Words from Math, Science, and Art',
            },
            {
                'id': 'M3-L05',
                'code': 'WL.K12.NM.7.2',
                'skill': 'g1.spanish.nm.classroom_and_calendar_words',
                'prereqs': ['WL.K12.NM.7.1'],
                'game': 18,
                'worksheet': 'Around the Classroom: Colors, Shapes, and Calendar',
            },
            {
                'id': 'M3-L06',
                'code': 'WL.K12.NM.5.6',
                'skill': 'g1.spanish.nm.prewrite_by_drawing',
                'prereqs': [],
                'game': None,
                'mission': 'Draw pictures to plan a simple Spanish description of a favorite animal or home corner; parent checks that pictures match the chosen words.',
                'worksheet': 'Draw to Plan a Spanish Idea',
            },
            {
                'id': 'M3-L07',
                'code': 'WL.K12.NM.5.7',
                'skill': 'g1.spanish.nm.draw_story_sequence',
                'prereqs': ['WL.K12.NM.5.6', 'WL.K12.NM.1.5'],
                'game': None,
                'mission': 'Draw three pictures in order (beginning, middle, end) from a short Spanish story or rhyme and say one matching Spanish word per panel.',
                'worksheet': 'Picture Sequence: Showing a Story Plot',
            },
        ],
    },
    {
        'map': 4,
        'quarter': 4,
        'theme': {'id': 'culture-peru', 'version': 1},
        'guide': 'Camila',
        'focus': 'Similar words, cultural products, celebrations, songs/dances, short skits, visual talks, and real-world use',
        'why': 'Festivals, textiles, markets, and music celebrate Spanish-speaking communities while introducing English–Spanish word similarities and joyful performance.',
        'lessons': [
            {
                'id': 'M4-L01',
                'code': 'WL.K12.NM.8.1',
                'skill': 'g1.spanish.nm.compare_similar_words',
                'prereqs': ['WL.K12.NM.2.1'],
                'game': 16,
                'worksheet': 'Words That Look Alike: Spanish and English',
            },
            {
                'id': 'M4-L02',
                'code': 'WL.K12.NM.6.4',
                'skill': 'g1.spanish.nm.products_of_culture',
                'prereqs': [],
                'game': 25,
                'worksheet': 'Products of Culture: Food, Clothing, Toys, and Homes',
            },
            {
                'id': 'M4-L03',
                'code': 'WL.K12.NM.8.3',
                'skill': 'g1.spanish.nm.compare_celebrations',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': 20,
                'worksheet': 'Celebrations Here and Across Spanish-Speaking Cultures',
            },
            {
                'id': 'M4-L04',
                'code': 'WL.K12.NM.6.3',
                'skill': 'g1.spanish.nm.cultural_activities',
                'prereqs': ['WL.K12.NM.6.1'],
                'game': None,
                'mission': 'Participate in a culturally authentic song, game, dance, or celebration activity at home or in the community; parent records what was done.',
                'worksheet': 'Join In: Songs, Games, and Dances',
            },
            {
                'id': 'M4-L05',
                'code': 'WL.K12.NM.4.5',
                'skill': 'g1.spanish.nm.perform_short_skits_songs',
                'prereqs': ['WL.K12.NM.1.5'],
                'game': None,
                'mission': 'Act out a short memorized Spanish song, poem, or two-line greeting skit for family; parent checks clear effort with the guide card.',
                'worksheet': 'Mini-Showtime: Short Skits, Songs, or Poems',
            },
            {
                'id': 'M4-L06',
                'code': 'WL.K12.NM.4.6',
                'skill': 'g1.spanish.nm.present_with_visuals',
                'prereqs': ['WL.K12.NM.1.4'],
                'game': None,
                'mission': 'Present two simple facts about a familiar animal, food, or season using a picture and memorized Spanish words; parent checks with the guide.',
                'worksheet': 'Picture Talk: Sharing Facts with Visuals',
            },
            {
                'id': 'M4-L07',
                'code': 'WL.K12.NM.9.1',
                'skill': 'g1.spanish.nm.use_spanish_everyday',
                'prereqs': ['WL.K12.NM.3.1', 'WL.K12.NM.1.2'],
                'game': None,
                'mission': 'Use learned Spanish words in a safe everyday activity (pretend home market, library story hour, or greeting a willing Spanish speaker); parent logs setting and phrases.',
                'worksheet': 'Spanish Out and About: Home or Community',
            },
        ],
    },
]

COMMON_OPEN_QUESTIONS = [
    'Benchmark prefix clarification: Florida CPALMS (Course #5007020, Elementary Spanish, 2024 and beyond) has NO WL.K12.NL.* codes; it combines Novice Low and Novice Mid under WL.K12.NM.* (42 benchmarks, CPALMS IDs 4910-4951). This GEK proposal uses verified WL.K12.NM.* rows verbatim across K -> G1 -> G2 with developmentally staged subsets (20 -> 28 -> 42), before Grade 3 steps up to WL.K12.NH.*.',
    'Review threshold: per Ace #3912 Decision 2, Kindergarten Spanish and Grade 1 Spanish use 4/5 (80%) review threshold (only K Math/Science/CS use 3/4), 6/8 (75%) mastery, game: null until game bundles are approved, and separate 12-item private-practice/ banks.',
    'Spoken Spanish audio (D14/D15): every listening lesson (WL.K12.NM.1.*) requires real spoken Spanish audio from a fluent speaker so families who do not speak Spanish can complete listening checks validly. Transcripts alone do not satisfy listening.',
    'Culture theme kit accuracy review: Maps 1 (culture-mexico@v1), 2 (culture-spain@v1), and 4 (culture-peru@v1) carry requiresAccuracyReview: true and require independent cultural accuracy review plus attributed sources before publication; fictional guides supply no cultural evidence.',
    'Community & privacy boundaries: NM.4.1 / NM.3.4 accept fictional character profiles so real names, ages, and family details stay offline; NM.9.1 offers an at-home pretend market/greeting option so no child contacts outsiders without a parent; NM.8.3 invites comparing with an unnamed home or community celebration.',
    'Deferred NM benchmarks: Kindergarten defers 22 reading/writing/conversation/cognate benchmarks; Grade 1 defers 14 (NM.1.3, 2.2, 2.3, 3.2, 3.8, 4.2, 4.4, 5.1-5.5, 8.2, 9.2) to Grade 2, keeping K oral/visual/play-first and G1 focused on early word reading, simple Q&A, and picture sequencing.',
]


def write_grade(grade_slug, grade_num, maps, intro, open_qs):
    codes = [l['code'] for m in maps for l in m['lessons']]
    assert len(codes) == len(set(codes)), f'Duplicate code in {grade_slug}'
    rows = [NM_BY_CODE[c] for c in codes]
    kinds = {r['key']: r['kind'] for r in rows}

    std_dir = os.path.join(HERE, 'candidate', 'inputs', 'standards', f'grade-{grade_slug}')
    cur_dir = os.path.join(HERE, 'candidate', 'content', 'curriculum', f'grade-{grade_slug}')
    os.makedirs(std_dir, exist_ok=True)
    os.makedirs(cur_dir, exist_ok=True)

    with open(os.path.join(std_dir, 'spanish-standards.json'), 'w', encoding='utf-8') as f:
        json.dump(rows, f, indent=2, ensure_ascii=False)
        f.write('\n')
    with open(os.path.join(std_dir, 'spanish-kinds.json'), 'w', encoding='utf-8') as f:
        json.dump(kinds, f, indent=2, ensure_ascii=False)
        f.write('\n')

    scope = {
        'schema': 1,
        'subject': 'spanish',
        'subjectName': 'Spanish',
        'grade': grade_num,
        'author': 'ag',
        'status': 'draft for review; not approved by the parent',
        'intro': intro,
        'maps': maps,
        'openQuestions': open_qs,
    }
    with open(os.path.join(cur_dir, 'spanish-scope.json'), 'w', encoding='utf-8') as f:
        json.dump(scope, f, indent=2, ensure_ascii=False)
        f.write('\n')

    kc = {}
    for r in rows:
        kc[r['kind']] = kc.get(r['kind'], 0) + 1
    print(f'grade-{grade_slug}: {len(rows)} lessons ({[len(m["lessons"]) for m in maps]}), kinds={kc}')


def main():
    write_grade(
        'k',
        0,
        K_MAPS,
        [
            'This staged Kindergarten Spanish scope introduces 20 foundational oral, visual, gesture, song, and play-first benchmarks from Florida Elementary Spanish (Course #5007020, WL.K12.NM, Performance Level: Novice Low/Mid). Twelve are calm computer-graded game candidates, six are parent-reviewed speaking/drawing missions, and two are hands-on home/community cultural activities.',
            'Florida CPALMS does not publish separate WL.K12.NL.* codes; Novice Low and Novice Mid are combined under WL.K12.NM.* (42 benchmarks, IDs 4910-4951). This Kindergarten subset is a GEK Novice Low entry spiral using the exact retained WL.K12.NM.* rows verbatim — requiring zero independent reading of sentences, writing, or forms — and progressing into Grade 1 (28), Grade 2 (42), and Grade 3 (WL.K12.NH, 33).',
        ],
        COMMON_OPEN_QUESTIONS,
    )
    write_grade(
        '1',
        1,
        G1_MAPS,
        [
            'This staged Grade 1 Spanish scope assigns 28 benchmarks from Florida Elementary Spanish (Course #5007020, WL.K12.NM, Performance Level: Novice Low/Mid): spiraling all 20 Kindergarten oral/visual foundations and adding 8 Grade 1 bridge skills (picture-word reading, words in context, likes Q&A, basic family words, short skits/songs, story-sequence drawing, subject-area words, and English-Spanish word similarities). Sixteen are calm computer-graded game candidates, ten are parent-reviewed missions, and two are hands-on cultural activities.',
            'Florida CPALMS does not publish separate WL.K12.NL.* codes; Novice Low and Novice Mid are combined under WL.K12.NM.* (42 benchmarks, IDs 4910-4951). Fourteen reading/writing/conversation/cognate benchmarks stay deferred to Grade 2, which completes all 42 WL.K12.NM.* standards before Grade 3 steps up to WL.K12.NH.* (33).',
        ],
        COMMON_OPEN_QUESTIONS,
    )


if __name__ == '__main__':
    main()
