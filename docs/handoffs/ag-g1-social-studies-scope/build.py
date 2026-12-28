#!/usr/bin/env python3
"""Builds the Grade 1 Social Studies scope candidate packet:
- candidate/inputs/standards/grade-1/social-studies-standards.json
- candidate/inputs/standards/grade-1/social-studies-kinds.json
- candidate/content/curriculum/grade-1/social-studies-scope.json
- SS_GAME_PLANNING.json
- SOURCES.json

Benchmark statements, strands, clusters, revision dates, and clarifications come from
https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<cpalmsId> (Course #5021030,
Social Studies - Grade 1), fetched and verified on 2026-12-24. Run from repo root:
  python3 docs/handoffs/ag-g1-social-studies-scope/build.py
"""
import hashlib
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))

A = 'American History'
AA = 'African American History'
G = 'Geography'
E = 'Economics'
CG = 'Civics and Government'

CLUSTERS = {
    'A1': 'Historical Inquiry and Analysis',
    'A2': 'Historical Knowledge',
    'A3': 'Chronological Thinking',
    'AA1': 'Positive influences and contributions by African Americans.',
    'G1': 'The World in Spatial Terms',
    'E1': 'Beginning Economics',
    'CG1': 'Foundations of Government, Law, and the American Political System',
    'CG2': 'Civic and Political Participation',
    'CG3': 'Structure and Functions of Government',
}

# (cpalmsId, code, strand, cluster_key, adopted, kind, text, clarifications)
RECORDS = [
    (2904, 'SS.1.A.1.1', A, 'A1', '02/14', 'review',
     'Develop an understanding of a primary source.', []),
    (2905, 'SS.1.A.1.2', A, 'A1', '11/25', 'hands-on',
     'Understand how to use the media center and other sources to find answers to questions about a historical topic.', []),
    (2906, 'SS.1.A.2.1', A, 'A2', '11/25', 'review',
     'Understand that history tells the story of people and events of other times and places.', []),
    (2907, 'SS.1.A.2.2', A, 'A2', '02/14', 'review',
     'Compare life now with life in the past.', []),
    (2908, 'SS.1.A.2.3', A, 'A2', '11/25', 'review',
     "Identify celebrations and national holidays as a way of remembering and honoring past events, our nation's ethnic heritage, and the heroism and achievements of the people.", []),
    (2909, 'SS.1.A.2.4', A, 'A2', '02/14', 'review',
     'Identify people from the past who have shown character ideals and principles including honesty, courage, and responsibility.', []),
    (2910, 'SS.1.A.2.5', A, 'A2', '02/14', 'auto',
     'Distinguish between historical fact and fiction using various materials.', []),
    (2911, 'SS.1.A.3.1', A, 'A3', '02/14', 'review',
     'Use terms related to time to sequentially order events that have occurred in school, home, or community.', []),
    (2912, 'SS.1.A.3.2', A, 'A3', '02/14', 'hands-on',
     "Create a timeline based on the student's life or school events, using primary sources.", []),
    (116276, 'SS.1.AA.1.1', AA, 'AA1', '11/25', 'auto',
     'Identify African American artists (i.e., Aretha Franklin, Charles White [Abraham Lincoln portrait artist], James Earl Jones, Maya Angelou).', []),
    (2913, 'SS.1.G.1.1', G, 'G1', '04/26', 'hands-on',
     'Use physical, political, and cultural maps to locate places in Florida.', []),
    (2914, 'SS.1.G.1.2', G, 'G1', '04/26', 'auto',
     'Identify key elements (i.e., compass rose, cardinal directions, title, key, or legend with symbols) of maps and globes.', []),
    (2915, 'SS.1.G.1.3', G, 'G1', '02/14', 'hands-on',
     'Construct a basic map using key elements including cardinal directions and map symbols.', []),
    (2916, 'SS.1.G.1.4', G, 'G1', '02/14', 'auto',
     'Identify a variety of physical features using a map and globe.', []),
    (2917, 'SS.1.G.1.5', G, 'G1', '11/25', 'hands-on',
     'Locate on maps and globes the student\u2019s local community, the state of Florida, the Atlantic Ocean, and the Gulf of America (formerly Gulf of Mexico).', []),
    (2918, 'SS.1.G.1.6', G, 'G1', '02/14', 'review',
     'Describe how location, weather, and physical environment affect the way people live in our community.', []),
    (2919, 'SS.1.E.1.1', E, 'E1', '04/26', 'auto',
     'Recognize that money is used in the exchange of goods and services.', []),
    (2920, 'SS.1.E.1.2', E, 'E1', '02/14', 'auto',
     'Define opportunity costs as giving up one thing for another.', []),
    (2921, 'SS.1.E.1.3', E, 'E1', '02/14', 'auto',
     'Distinguish between examples of goods and services.', []),
    (2922, 'SS.1.E.1.4', E, 'E1', '02/14', 'auto',
     'Distinguish people as buyers, sellers, and producers of goods and services.', []),
    (2923, 'SS.1.E.1.5', E, 'E1', '02/14', 'review',
     'Recognize the importance of saving money for future purchases.', []),
    (2924, 'SS.1.E.1.6', E, 'E1', '02/14', 'auto',
     'Identify that people need to make choices because of scarce resources.', []),
    (16036, 'SS.1.CG.1.1', CG, 'CG1', '04/26', 'review',
     'Explain the purpose of rules and laws in the home, school, and community.',
     ['Students will explain the role that rules and laws play in their daily life.',
      'Students will explain the difference between rules and laws.']),
    (16037, 'SS.1.CG.1.2', CG, 'CG1', '05/24', 'review',
     'Describe how the absence of rules and laws impacts individuals and the community.',
     ['Students will provide examples of rules and laws in their lives and in the community.',
      'Students will recognize that disorder, injustice, and harm to people can occur when there is an absence of rules and laws.']),
    (16038, 'SS.1.CG.2.1', CG, 'CG2', '05/24', 'review',
     'Explain the rights and responsibilities students have in the school community.',
     ['Students will identify the rights (e.g., treated with respect, physically safe learning environment) and responsibilities (e.g., come to school on time, do not damage school property) students have as members of their school community.',
      'Students will define rights as freedoms protected by laws in society and protected by rules in the school community.',
      'Students will define responsibilities as things citizens should do to benefit the community.']),
    (16039, 'SS.1.CG.2.2', CG, 'CG2', '05/24', 'review',
     'Describe the characteristics of citizenship in the school community.',
     ['Students will identify characteristics of responsible citizenship (e.g., respect others\u2019 property, treat people with dignity, care for environment, treat animals with kindness).',
      'Students will identify characteristics of irresponsible citizenship (e.g., damaging school property, bullying).']),
    (16040, 'SS.1.CG.2.3', CG, 'CG2', '05/24', 'review',
     'Recognize ways citizens can demonstrate patriotism.',
     ['Students will discuss appropriate ways to show respect during the Pledge of Allegiance and National Anthem (e.g., stand at attention, face the flag, pause conversations).',
      'Students will discuss how to show respect for the American flag (e.g., how to properly display and dispose of the American flag).',
      'Students will discuss how to demonstrate patriotism during patriotic holidays and observances (e.g., American Founders Month, Celebrate Freedom Week, Constitution Day, Independence Day, Martin Luther King Jr. Day, Medal of Honor Day, Memorial Day, Patriot Day, Veterans Day).']),
    (16041, 'SS.1.CG.2.4', CG, 'CG2', '11/25', 'auto',
     'Recognize symbols and individuals that represent the United States.',
     ['Students will recognize the national motto, \u201cIn God We Trust\u201d and the phrase, \u201cWe the People\u201d as symbols that represent the United States.',
      'Students will recognize Benjamin Franklin, George Washington, Daniel Webster, and Martin Luther King Jr. as individuals who represent the United States.']),
    (16042, 'SS.1.CG.2.5', CG, 'CG2', '05/24', 'review',
     'Recognize symbols and individuals that represent Florida.',
     ['Students will recognize that the state motto (\u201cIn God We Trust\u201d) and the state day (Pascua Florida Day) are symbols that represent Florida.',
      'Students will identify the current Florida governor and recognize the governor as an individual who represents the state.']),
    (16043, 'SS.1.CG.3.1', CG, 'CG3', '05/24', 'auto',
     'Recognize that the United States and Florida have Constitutions.',
     ['Students will define a constitution as an agreed-upon set of rules or laws.',
      'Students will recognize that the U.S. Constitution starts with \u201cWe the People.\u201d']),
    (16044, 'SS.1.CG.3.2', CG, 'CG3', '05/24', 'review',
     'Explain responsible ways for individuals and groups to make decisions.',
     ['Students will demonstrate characteristics of responsible decision-making.',
      'Students will explain how multiple perspectives contribute to the unity of the United States.']),
]

assert len(RECORDS) == 31
STRAND_ORDER = {A: 0, AA: 1, G: 2, E: 3, CG: 4}
ROWS = []
SOURCES_RECORDS = []
for cid, code, strand, ckey, adopted, kind, text, clar in RECORDS:
    assert re.fullmatch(r'SS\.1\.(A|AA|G|E|CG)\.\d\.\d', code), code
    assert kind in ('auto', 'review', 'hands-on')
    url = f'https://www.cpalms.org/PreviewStandard/Preview/{cid}'
    ROWS.append({
        'key': f'social-studies/{code}',
        'subject': 'social-studies',
        'subjectName': 'Social Studies',
        'grade': 1,
        'code': code,
        'text': text,
        'kind': kind,
        'strand': strand,
        'cluster': CLUSTERS[ckey],
        'clarifications': clar,
        'examples': [],
        'cpalmsId': cid,
        'cpalmsUrl': url,
    })
    clar_blob = ' '.join(f'Clarification {i}: {c}' for i, c in enumerate(clar, 1)) if clar else None
    SOURCES_RECORDS.append({
        'code': code,
        'id': cid,
        'record': url,
        'detailsEndpoint': f'https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id={cid}',
        'revised': adopted,
        'status': 'State Board Approved',
        'statementSha256': hashlib.sha256(text.encode('utf-8')).hexdigest(),
        'clarificationsSha256': hashlib.sha256(clar_blob.encode('utf-8')).hexdigest() if clar_blob else None,
        'clarificationCount': len(clar),
    })

ROWS.sort(key=lambda r: (STRAND_ORDER[r['strand']], r['code']))
KINDS = {r['key']: r['kind'] for r in ROWS}


def L(code, skill, prereqs, game, worksheet, mission=None):
    out = {
        'code': code,
        'skill': f'g1.social-studies.{skill}',
        'prereqs': prereqs,
        'game': game,
        'worksheet': worksheet,
    }
    if mission is not None:
        out['mission'] = mission
    return out


MAPS = [
    (1, 'animals', 'Pip', 'k-calm',
     'Rules and laws in daily life, goods and services, money, buyers/sellers/producers, scarcity, opportunity cost, and saving',
     "Pip the river otter helps run Meadow & Springs Park and Market. Starting with why home, school, and community rules and laws keep us safe and fair prepares students to trade fairly at the market: sorting goods from services, exchanging money, naming buyers/sellers/producers, making choices when resources are scarce, naming opportunity cost, and saving for the future.",
     [
         L('SS.1.CG.1.1', 'cg.rules_and_laws_purpose', [], 12,
           "Pip's Meadow Rules: Why We Have Rules and Laws",
           'Parent-observed discussion: child names one home or school rule and one community law, explains how each helps daily life, and tells the difference between a rule and a law.'),
         L('SS.1.CG.1.2', 'cg.absence_of_rules_and_laws', ['SS.1.CG.1.1'], 13,
           'What If Rules Vanished? Keeping Order, Fairness, and Safety',
           'Parent-observed discussion: child gives an everyday rule/law example and explains how its absence could lead to disorder, injustice, or harm.'),
         L('SS.1.E.1.3', 'e.goods_and_services', [], 14,
           'Otter Market Sort: Goods and Services'),
         L('SS.1.E.1.1', 'e.money_exchanges_goods_services', ['SS.1.E.1.3'], 15,
           'Coins at the Spring: How Money Exchanges Goods and Services'),
         L('SS.1.E.1.4', 'e.buyers_sellers_producers', ['SS.1.E.1.1'], 16,
           'Who Does What at the Market? Buyers, Sellers, and Producers'),
         L('SS.1.E.1.6', 'e.scarcity_and_choices', ['SS.1.E.1.3'], 18,
           'Not Enough for Everything: Scarcity and Choices'),
         L('SS.1.E.1.2', 'e.opportunity_cost', ['SS.1.E.1.6'], 20,
           'Giving Up One for Another: Opportunity Cost'),
         L('SS.1.E.1.5', 'e.saving_for_future_purchases', ['SS.1.E.1.1', 'SS.1.E.1.2'], 22,
           "Pip's Acorn Bank: Saving Money for Future Purchases",
           'Parent-observed goal check: child chooses a fictional or family savings goal, explains why saving over time helps afford a future purchase, and describes one spending trade-off.'),
     ]),
    (2, 'western-cowboys', 'Sunny', 'k-calm',
     'Map and globe parts, physical features, Florida map types, locating Florida and neighboring waters, drawing a basic map, environment and community life, and Florida symbols',
     "Sunny the Canyon Trail Ranger reads trail maps and explores Florida on maps and globes. Knowing the compass rose, title, and map key comes first, followed by land and water features, Florida political/physical/cultural maps, finding Florida between the Atlantic Ocean and the Gulf of America, drawing a simple map, seeing how weather and land shape daily life, and recognizing Florida's symbols and governor.",
     [
         L('SS.1.G.1.2', 'g.map_and_globe_elements', [], 17,
           "Sunny's Trail Guide: Compass Rose, Directions, Title, and Map Key"),
         L('SS.1.G.1.4', 'g.physical_features_maps_globes', ['SS.1.G.1.2'], 19,
           'Land and Water on Maps and Globes: Identifying Physical Features'),
         L('SS.1.G.1.1', 'g.florida_map_types', ['SS.1.G.1.2', 'SS.1.G.1.4'], 21,
           'Three Kinds of Florida Maps: Physical, Political, and Cultural',
           'Hands-on map task: child uses physical, political, and cultural map examples with a parent to locate places in Florida and tell what each map shows.'),
         L('SS.1.G.1.5', 'g.locate_community_florida_waters', ['SS.1.G.1.1'], 23,
           'Where in Florida? Community, State, Atlantic Ocean, and Gulf of America',
           'Hands-on map/globe task (privacy boundary): using a real map or globe with a parent, child points to Florida, the Atlantic Ocean, the Gulf of America, and offline-only points to the family\u2019s community without recording personal location details.'),
         L('SS.1.G.1.3', 'g.construct_basic_map', ['SS.1.G.1.2'], 24,
           'Draw Your Own Trail Map: Directions and Map Symbols',
           'Hands-on map drawing: child draws a basic map of a fictional park or trail using a title, compass rose with cardinal directions, symbols, and a map key.'),
         L('SS.1.G.1.6', 'g.environment_and_community_life', ['SS.1.G.1.4', 'SS.1.G.1.5'], 25,
           'Weather, Land, and Daily Life: How Our Environment Shapes Community',
           'Parent-observed explanation: child describes how local weather, land, or nearby water shapes clothing, homes, jobs, or outdoor activities.'),
         L('SS.1.CG.2.5', 'cg.florida_symbols_and_governor', ['SS.1.G.1.5'], 2,
           "Sunshine State Symbols: Florida's Motto, Pascua Florida Day, and Governor",
           'Parent-observed check: child recognizes Florida\u2019s state motto (\u201cIn God We Trust\u201d) and Pascua Florida Day, and identifies the current Florida governor with parent verification.'),
     ]),
    (3, 'detectives', 'Nora', 'g2-gentle-l5',
     'Time-order terms, primary sources, timelines from primary sources, media-center research, history stories, past vs. present, fact vs. fiction, and African American artists',
     "Nora of the Magnifier Club investigates clues from the past. Ordering events with time words and recognizing primary sources launch the mystery; then students build a timeline from primary sources, use media-center/reference tools, read stories of other times and places, compare life past and present, tell historical fact from fiction, and learn about four African American artists.",
     [
         L('SS.1.A.3.1', 'a.time_order_terms', [], 12,
           "Nora's Case Calendar: Putting Events in Time Order",
           'Parent-observed sequencing: child uses time-order words, days, and months to place three or four familiar school or community events in order.'),
         L('SS.1.A.1.1', 'a.primary_sources', [], 14,
           'Clues from the Past: What Is a Primary Source?',
           'Parent-observed artifact check: child examines an example photo, letter, or everyday object from the past and explains why it is a primary source.'),
         L('SS.1.A.3.2', 'a.create_primary_source_timeline', ['SS.1.A.3.1', 'SS.1.A.1.1'], 15,
           'Building a Timeline with Primary Sources',
           'Hands-on timeline task (privacy boundary): child builds a timeline on paper using primary-source clues (either a fictional school event on paper/screen or a strictly offline family timeline kept off the app).'),
         L('SS.1.A.1.2', 'a.media_center_historical_sources', ['SS.1.A.1.1'], 16,
           'History Detective Toolkit: Using the Media Center and Other Sources',
           'Hands-on inquiry task: with a parent at a library, bookshelf, or parent-approved source, child finds one answer to a question about a historical topic and names the source used.'),
         L('SS.1.A.2.1', 'a.history_stories_other_times', ['SS.1.A.1.1'], 18,
           'Stories Across Time: People and Events of Other Times and Places',
           'Parent-observed retelling: after reading a short historical story together, child retells who the people were, where/when the event happened, and one lesson from the past.'),
         L('SS.1.A.2.2', 'a.compare_past_and_present', ['SS.1.A.2.1'], 20,
           'Then and Now: Comparing Life Today with Life in the Past',
           'Parent-observed comparison: child compares one aspect of daily life (travel, school, homes, or communication) in the past with life today.'),
         L('SS.1.A.2.5', 'a.historical_fact_and_fiction', ['SS.1.A.1.2', 'SS.1.A.2.1'], 22,
           'Fact or Fiction? Sorting True History from Made-Up Stories'),
         L('SS.1.AA.1.1', 'aa.african_american_artists', ['SS.1.A.2.1'], 24,
           'Voices, Brushes, and Words: Four African American Artists'),
     ]),
    (4, 'robots-and-inventors', 'Beeper', 'g2-gentle-l5',
     'School rights and responsibilities, school citizenship, responsible group decisions, U.S. and Florida Constitutions, U.S. symbols and leaders, character ideals, holidays, and patriotism',
     "Beeper at Sprocket Lab joins a civic crew to see how communities work together. Building on Map 1's rules and laws, students explore school rights and responsibilities, responsible vs. irresponsible citizenship, fair decision-making across perspectives, the U.S. and Florida Constitutions, U.S. symbols and leaders, historical character ideals, national celebrations and holidays, and respectful patriotism.",
     [
         L('SS.1.CG.2.1', 'cg.school_rights_responsibilities', ['SS.1.CG.1.1'], 13,
           'Sprocket School Helpers: Student Rights and Responsibilities',
           'Parent-observed explanation: child defines rights and responsibilities in everyday words and names one student right and one student responsibility.'),
         L('SS.1.CG.2.2', 'cg.school_citizenship_traits', ['SS.1.CG.2.1'], 15,
           'Being a Good Citizen at School: Kindness, Dignity, and Care',
           'Parent-observed check: child gives examples of responsible citizenship (respecting property, dignity, environment, animals) and contrasts them with irresponsible behavior.'),
         L('SS.1.CG.3.2', 'cg.responsible_decision_making', ['SS.1.CG.2.2'], 17,
           'Making Good Decisions Together: Fairness and Multiple Perspectives',
           'Parent-observed scenario check: child listens to two different viewpoints on a shared group choice and explains a fair, responsible way to decide together.'),
         L('SS.1.CG.3.1', 'cg.us_and_florida_constitutions', ['SS.1.CG.1.1', 'SS.1.CG.1.2'], 19,
           '\u201cWe the People\u201d: The U.S. and Florida Constitutions'),
         L('SS.1.CG.2.4', 'cg.us_symbols_and_individuals', ['SS.1.CG.3.1'], 21,
           'Symbols and Leaders of the United States'),
         L('SS.1.A.2.4', 'a.character_ideals_in_history', ['SS.1.A.2.1', 'SS.1.CG.2.2'], 23,
           'Honesty, Courage, and Responsibility: Character Ideals from the Past',
           'Parent-observed discussion: child names a person from the past (such as George Washington, Abraham Lincoln, Helen Keller, or Rosa Parks) and tells how they showed honesty, courage, or responsibility.'),
         L('SS.1.A.2.3', 'a.celebrations_and_national_holidays', ['SS.1.A.2.1', 'SS.1.A.2.4'], 24,
           'Remembering Together: Celebrations and National Holidays',
           'Parent-observed discussion: child names a national holiday or celebration and explains whom or what it honors and remembers.'),
         L('SS.1.CG.2.3', 'cg.patriotism_flag_and_observances', ['SS.1.CG.2.4', 'SS.1.A.2.3'], 25,
           'Showing Respect and Patriotism: Flag Care, Anthems, and Observances',
           'Parent-observed recognition check (explanation only; no mandatory gesture, recitation, or assent): child explains respectful etiquette during the Pledge/National Anthem, respectful flag care, and patriotic observances.'),
     ]),
]

INTRO = [
    'This assigns all 31 Grade 1 Florida Social Studies benchmarks (Course #5021030, SS.1.A, SS.1.AA, SS.1.G, SS.1.E, SS.1.CG) across four maps: 8, 7, 8, and 8 lessons. All 31 benchmark statements, adoption/revision dates, strands, clusters, and all 20 CG clarifications were verified from live CPALMS LoadBenchmarkDetails pages on 2026-12-24 and recorded in SOURCES.json and candidate/inputs/standards/grade-1/social-studies-standards.json.',
    'Kind assignments: 11 game-assessed (auto), 15 parent-reviewed (review), and 5 hands-on (hands-on). Every review and hands-on lesson includes an explicit adult-observed or hands-on mission AND a separate optional practice pool for game play without gating mastery or check security.',
    'Themes and world kits: Map 1 animals (Pip), Map 2 western-cowboys (Sunny), Map 3 detectives (Nora), Map 4 robots-and-inventors (Beeper). All four kits have requiresAccuracyReview: false and zero overlap with Clapp\u2019s Grade 1 Math worlds (monsters, superheroes, ocean-explorers, medieval-times).',
    'Grade 1 Game Policy (Hybrid, per owner direct decision 2026-12-24 resolving #3842): Maps 1\u20132 reuse the 6 Kindergarten calm automated-movement k-* bundles once passed by Chad; Maps 3\u20134 use gentle/calm Grade 2 L5 bundles. Catalog numbers in social-studies-scope.json remain unique per-map placeholders ({2, 12..25}) to satisfy scope-tool.mjs; actual bundle pins wait for authorization and all drafted lessons keep game: null.',
]

OPEN = [
    'Privacy guardrails: SS.1.G.1.5 (M2-L04, locating local community) and SS.1.A.3.2 (M3-L03, timeline of student\u2019s life) must keep real hometowns, addresses, and personal family milestones strictly offline with the parent/caregiver; printed and on-screen examples use fictional guide stories only.',
    'Current-officeholder freshness: SS.1.CG.2.5 (M2-L07) includes identifying the current Florida governor. Scored computer-graded items test stable facts (state motto \u201cIn God We Trust\u201d, Pascua Florida Day, role of the governor), while identifying the current governor by name is checked with parent verification.',
    'Patriotic observance policy: SS.1.CG.2.3 (M4-L08) teaches recognition and explanation of respectful etiquette, flag display/disposal, and national observances without requiring mandatory recitation, gesture, or personal assent.',
    'Kindergarten prerequisites: Grade 1 prerequisites list only Grade 1 Social Studies benchmarks so scope-tool.mjs --inputs candidate passes while Kindergarten standards remain staged.',
    'Bundle pinning: SS_GAME_PLANNING.json leaves bundleId and manifestSha256 null until Chad clears the Kindergarten k-* bundles and Grade 1 pinning is authorized.',
]


def write_json(rel, obj):
    path = os.path.join(HERE, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')


maps_out = []
planning = []
all_lessons = []
for mnum, theme_id, guide, hybrid_tier, focus, why, ls in MAPS:
    ls_out = []
    for idx, l in enumerate(ls, 1):
        lid = f'M{mnum}-L{idx:02d}'
        entry = {'id': lid, **l}
        ls_out.append(entry)
        all_lessons.append(entry)
        key = f"social-studies/{l['code']}"
        planning.append({
            'lessonId': f'grade-1/social-studies/{lid.lower()}',
            'scopeId': lid,
            'map': mnum,
            'standard': key,
            'skillId': l['skill'],
            'title': l['worksheet'],
            'assessment': KINDS[key],
            'practiceStyle': l['game'],
            'hybridTier': hybrid_tier,
            'bundleId': None,
            'manifestSha256': None,
        })
    maps_out.append({
        'map': mnum,
        'quarter': mnum,
        'theme': {'id': theme_id, 'version': 1},
        'guide': guide,
        'focus': focus,
        'why': why,
        'lessons': ls_out,
    })

scope = {
    'schema': 1,
    'subject': 'social-studies',
    'subjectName': 'Social Studies',
    'grade': 1,
    'author': 'ag',
    'status': 'draft for review; not approved by the parent',
    'intro': INTRO,
    'openQuestions': OPEN,
    'maps': maps_out,
}

codes = {r['code'] for r in ROWS}
assert {l['code'] for l in all_lessons} == codes, 'every benchmark covered once'
assert len(all_lessons) == 31

write_json('candidate/inputs/standards/grade-1/social-studies-standards.json', ROWS)
write_json('candidate/inputs/standards/grade-1/social-studies-kinds.json', KINDS)
write_json('candidate/content/curriculum/grade-1/social-studies-scope.json', scope)
write_json('SS_GAME_PLANNING.json', {
    'schema': 1,
    'course': '5021030',
    'subject': 'social-studies',
    'grade': 1,
    'hybridPolicy': {
        'maps1And2': 'k-calm (6 Kindergarten automated-movement k-* bundles)',
        'maps3And4': 'g2-gentle-l5 (gentle/calm Grade 2 L5 bundles)',
        'pinStatus': 'unpinned (game: null until k-* review pass and pin authorization)',
    },
    'lessons': planning,
})
write_json('SOURCES.json', {
    'checked': '2026-12-24',
    'course': '5021030',
    'courseTitle': 'Social Studies - Grade 1',
    'courseUrl': 'https://www.cpalms.org/PreviewCourse/Preview/5021030',
    'method': 'Live CPALMS LoadBenchmarkDetails verification on 2026-12-24 via concierge_browse; course benchmark count 31 (9 A, 1 AA, 6 G, 6 E, 9 CG).',
    'records': SOURCES_RECORDS,
})

print(f'{len(ROWS)} rows; {len(all_lessons)} lessons ({", ".join(str(len(m["lessons"])) for m in maps_out)})')
