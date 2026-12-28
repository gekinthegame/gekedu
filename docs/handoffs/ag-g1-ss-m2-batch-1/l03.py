"""Grade 1 Social Studies M2-L03 (SS.1.G.1.1): Three Kinds of Florida Maps: Physical, Political, and Cultural."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    3,
    'Three Kinds of Florida Maps: Physical, Political, and Cultural',
    'g1.social-studies.g.florida_map_types',
    'SS.1.G.1.1',
    ['SS.1.G.1.2', 'SS.1.G.1.4'],
)

L.text(
    'goal',
    'g-world',
    'Sunny packs three different Florida maps into one satchel! Each map answers a different question: '
    'where natural rivers and wetlands lie, where cities and borders sit, or where historic forts and museums welcome visitors. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can use physical, political, and cultural maps to locate places in Florida and tell what each map shows.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'If you can print or view a Florida atlas or tourist brochure, compare one nature map, one city/border map, and one museum/heritage map together.',
    ],
)
L.word('g-word1', 'Physical map', 'A map that shows natural features like rivers, lakes, wetlands, islands, and coastlines.')
L.word('g-word2', 'Political map', 'A map that shows boundaries, cities, counties, and the state capital.')
L.word('g-word3', 'Cultural map', 'A map that shows places tied to people’s traditions, history, museums, art, music, or historic sites.')

L.text('teach', 't-head', 'Three Jobs for Three Maps')
L.text('teach', 't-1', '1. Physical maps help you find natural water and land in Florida—like Lake Okeechobee, the wide Everglades wetlands, the St. Johns River, and the Florida Keys island chain.')
L.text('teach', 't-2', '2. Political maps use lines and dots to show city names, county borders, and Florida’s capital city, Tallahassee, usually marked with a star.')
L.text('teach', 't-3', '3. Cultural maps highlight human traditions and heritage—such as historic forts in St. Augustine, art museums, festivals, and heritage trails across Florida.')

L.text('worked', 'w1-intro', 'Worked Example 1: Sunny wants to check the exact border line between two Florida counties and find Tallahassee. Which map works best?')
L.step('w1-s1', 'County borders and the state capital are human-made boundaries and cities.')
L.step('w1-s2', 'A political map is designed to show borders, cities, and capitals.')

L.text('worked', 'w2-intro', 'Worked Example 2: A family plans a weekend trip to see historic forts, folk music spots, and art museums. Which map should they open?')
L.step('w2-s1', 'Forts, music spots, and museums celebrate people’s history and traditions.')
L.step('w2-s2', 'A cultural map highlights heritage sites, arts, and community traditions.')

# Guided (3)
L.one(
    'gp1',
    'Which chart helps find Lake Okeechobee and the Everglades?',
    ['Physical map', 'Ticket stub', 'Menu folder'],
    1,
    'A physical map shows natural lakes, wetlands, rivers, and coasts.',
    'guided',
    hint='Pick the kind of map that focuses on natural land and water.',
)
L.one(
    'gp2',
    'Which chart draws county borders and stars the state capital?',
    ['Cultural map', 'Political map', 'Physical map'],
    2,
    'A political map shows borders, cities, counties, and capitals.',
    'guided',
    hint='Think of the map made for cities and boundary lines.',
)
L.one(
    'gp3',
    'Which chart marks historic forts, museums, and music festivals?',
    ['Political map', 'Physical map', 'Cultural map'],
    3,
    'A cultural map shows traditions, history, museums, and community arts.',
    'guided',
    hint='Look for the map word tied to arts, stories, and heritage.',
)

# Independent (6)
L.one(
    'ip1',
    'What is the capital city of Florida starred on a border chart?',
    ['St. Augustine', 'Tallahassee', 'Cedar Key'],
    2,
    'Tallahassee is the state capital of Florida.',
    'independent',
)
L.one(
    'ip2',
    'Which natural wetland in southern Florida appears on nature charts?',
    ['The Everglades', 'A county hall', 'A city stadium'],
    1,
    'The Everglades is a famous natural wetland in southern Florida.',
    'independent',
)
L.one(
    'ip3',
    'A dot labeled "Miami" sits inside a shaded county area. Which map is this?',
    ['Cultural map', 'Physical map', 'Political map'],
    3,
    'Shaded counties and city dots belong on a political map.',
    'independent',
)
L.one(
    'ip4',
    'Which site belongs most clearly on a Florida heritage trail chart?',
    ['Historic old fort', 'County line dash', 'Deep blue trench'],
    1,
    'A historic fort is a heritage landmark shown on cultural maps.',
    'independent',
)
L.one(
    'ip5',
    'Which natural feature is a chain of islands at Florida’s southern tip?',
    ['Florida Keys', 'City highways', 'County borders'],
    1,
    'The Florida Keys are a chain of islands off southern Florida.',
    'independent',
)
L.one(
    'ip6',
    'Why does a ranger carry more than one kind of Florida map?',
    ['Each shows different details', 'One sheet weighs too little', 'Borders move every Tuesday'],
    1,
    'Each map type highlights a different set of facts: nature, borders, or culture.',
    'independent',
)

L.written(
    'ae1',
    'Look at one Florida map example (or picture) with a grown-up. Tell whether it is physical, political, or cultural, and point to two clues that prove it.',
    'Verify the child picks the matching map type and points to two accurate clues (e.g., water/wetlands for physical; border/capital/city dots for political; museums/historic sites/festivals for cultural).',
    'This is a political map because it shows county borders and a star for Tallahassee.',
    'apply',
)
L.written(
    'ext1',
    'Pick one place in Florida you want to learn about. Tell a grown-up which of the three map types would help you locate it first and why.',
    'Accept any accurate pairing: e.g., Everglades/Okeechobee -> physical; Tallahassee/county/city -> political; historic fort/museum -> cultural.',
    'I would pick a physical map to find Lake Okeechobee because it is a big natural lake.',
    'extension',
)

# Pool A: which-map-kind (12) — EXACT 4 Physical / 4 Political / 4 Cultural!
pA_slots = places(12, 3, 2031)
pA_items = [
    ('mk-01', 'Which chart shows the wide wetlands of southern Florida?', 'Physical map', ['Political map', 'Cultural map'], 'Wetlands are natural features shown on physical maps.'),
    ('mk-02', 'Which chart highlights Florida’s long St. Johns River?', 'Physical map', ['Political map', 'Cultural map'], 'Rivers are natural water features on physical maps.'),
    ('mk-03', 'Which chart maps Florida’s sandy barrier islands and bays?', 'Physical map', ['Political map', 'Cultural map'], 'Islands and bays appear on physical maps.'),
    ('mk-04', 'Which chart tracks Lake Okeechobee’s natural shoreline?', 'Physical map', ['Political map', 'Cultural map'], 'Lakes and shorelines belong on physical maps.'),
    ('mk-05', 'Which chart outlines all sixty-seven Florida counties?', 'Political map', ['Physical map', 'Cultural map'], 'County boundary lines appear on political maps.'),
    ('mk-06', 'Which chart marks the state capital with a small star?', 'Political map', ['Physical map', 'Cultural map'], 'State capitals appear on political maps.'),
    ('mk-07', 'Which chart shows where city dots like Orlando sit?', 'Political map', ['Physical map', 'Cultural map'], 'City locations and boundaries are shown on political maps.'),
    ('mk-08', 'Which chart draws the border between Florida and Georgia?', 'Political map', ['Physical map', 'Cultural map'], 'State border lines appear on political maps.'),
    ('mk-09', 'Which chart marks art museums and folk music halls?', 'Cultural map', ['Physical map', 'Political map'], 'Museums and music spots belong on cultural maps.'),
    ('mk-10', 'Which chart traces heritage sites in old St. Augustine?', 'Cultural map', ['Physical map', 'Political map'], 'Historic heritage sites appear on cultural maps.'),
    ('mk-11', 'Which chart shows traditional food fairs across towns?', 'Cultural map', ['Physical map', 'Political map'], 'Festivals and traditions belong on cultural maps.'),
    ('mk-12', 'Which chart highlights historic villages and monuments?', 'Cultural map', ['Physical map', 'Political map'], 'Monuments and historic villages are shown on cultural maps.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:which-map-kind')

# Pool B: florida-map-clues (12)
pB_slots = places(12, 3, 2032)
pB_items = [
    ('fc-01', 'Which Florida city holds the state capital star?', 'Tallahassee', ['Gainesville', 'Jacksonville'], 'Tallahassee is Florida’s capital city.'),
    ('fc-02', 'Where is the Everglades wetland located in Florida?', 'South Florida', ['North Florida', 'Central ridge'], 'The Everglades stretches across southern Florida.'),
    ('fc-03', 'Which giant freshwater lake sits near the Everglades?', 'Okeechobee', ['Yellowstone', 'Chesapeake'], 'Lake Okeechobee is Florida’s largest freshwater lake.'),
    ('fc-04', 'Where do the Florida Keys islands stretch out?', 'Southern tip', ['North border', 'Central hill'], 'The Florida Keys curve southwest from Florida’s southern tip.'),
    ('fc-05', 'Which city is famous for its centuries-old stone fort?', 'St. Augustine', ['Fort Myers FL', 'Tallahassee'], 'St. Augustine preserves Florida’s oldest stone fort.'),
    ('fc-06', 'Which clue on a page tells you it shows natural land?', 'Rivers, bays', ['County lines', 'Museum hours'], 'Rivers and bays are natural physical clues.'),
    ('fc-07', 'Which clue on a page tells you it shows borders?', 'Dashed lines', ['Sandy shores', 'Forest trails'], 'Dashed or solid boundary lines mark borders.'),
    ('fc-08', 'Which clue points to heritage on a tourist sheet?', 'Historic site', ['Elevation line', 'Ocean depth'], 'Historic markers highlight cultural heritage.'),
    ('fc-09', 'A hiker needs to cross no borders, just find wet marshes. Use:', 'Nature map', ['Tax roster', 'Play bill'], 'Physical maps show natural marshes and water.'),
    ('fc-10', 'A student checks if Tampa and Miami lie in different counties. Use:', 'County map', ['Music flyer', 'Lake guide'], 'Political border charts show counties and cities.'),
    ('fc-11', 'A visitor searches for an old lighthouse story and museum. Use:', 'Culture map', ['Rain charts', 'Depth guide'], 'Cultural heritage maps guide visitors to museums.'),
    ('fc-12', 'Which sentence about Florida map kinds is true?', 'Three kinds', ['One weather', 'Zero charts'], 'Physical, political, and cultural maps show distinct details.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:florida-map-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 2033)
prA_items = [
    ('play-mk-1', 'Shows rivers, lakes, and coastlines:', 'Physical map', ['Political map', 'Cultural map'], 'Physical maps show natural features.'),
    ('play-mk-2', 'Shows county lines and capitals:', 'Political map', ['Physical map', 'Cultural map'], 'Political maps show borders and capitals.'),
    ('play-mk-3', 'Shows museums and art fairs:', 'Cultural map', ['Physical map', 'Political map'], 'Cultural maps show heritage and arts.'),
    ('play-mk-4', 'Shows the Everglades wetland:', 'Physical map', ['Political map', 'Cultural map'], 'Wetlands belong on physical maps.'),
    ('play-mk-5', 'Shows border next to Georgia:', 'Political map', ['Physical map', 'Cultural map'], 'State borders appear on political maps.'),
    ('play-mk-6', 'Shows historic old forts:', 'Cultural map', ['Physical map', 'Political map'], 'Historic landmarks appear on cultural maps.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:which-map-kind')

prB_slots = places(6, 3, 2034)
prB_items = [
    ('play-fc-1', 'Florida’s capital city is:', 'Tallahassee', ['Everglades', 'Cedar Keys'], 'Tallahassee is Florida’s capital.'),
    ('play-fc-2', 'Big lake in south Florida:', 'Okeechobee', ['Yellowstone', 'Lake Huron'], 'Lake Okeechobee is in southern Florida.'),
    ('play-fc-3', 'Island chain off south tip:', 'Florida Keys', ['Great Plains', 'Ohio Valley'], 'The Florida Keys are islands off southern Florida.'),
    ('play-fc-4', 'Famous south Florida wetland:', 'Everglades', ['California', 'Washington'], 'The Everglades is in southern Florida.'),
    ('play-fc-5', 'County lines are a clue for:', 'Borders map', ['Music lists', 'Cloud notes'], 'Borders belong on political maps.'),
    ('play-fc-6', 'Museums are a clue for:', 'Culture map', ['Depth chart', 'County list'], 'Museums highlight culture and history.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:florida-map-clues')

L.set_checks('which-map-kind', 'florida-map-clues')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Gather or show three quick examples of Florida maps: a nature/park map, a county/highway map, and a historic/museum brochure.',
        'Ask: "Which one would you open to find a river? Which one to find Tallahassee? Which one to find a heritage museum?"',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking one map type shows everything or confusing city dots with natural features.',
            'coachingPrompt': 'Sort clues into three baskets: Nature (physical), Borders/Cities (political), and Traditions/History (cultural).',
        },
        {
            'misconception': 'Confusing the largest city with the state capital.',
            'coachingPrompt': 'Point to the star on the map—Tallahassee in northern Florida is the state capital.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on matching map types and 4 on Florida map clues. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on map types and 3 on Florida clues. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the hands-on map mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Three Florida maps scavenger hunt (hands-on)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Map clues to check again',
        'steps': [
            'Place physical, political, and cultural map examples of Florida side by side (paper or parent-guided screen).',
            'Ask your child to point to one place on each map and explain what job that map does.',
            'Mark the first try, review any clue marked almost or not yet, and repeat later if needed.',
        ],
        'checklist': [
            {
                'skill': 'Physical map use',
                'lookFor': 'Finds a natural feature (such as Lake Okeechobee, a river, the Everglades, or the coast) and explains it is natural.',
            },
            {
                'skill': 'Political map use',
                'lookFor': 'Finds a border, city, or Tallahassee and explains borders/capitals are shown on political maps.',
            },
            {
                'skill': 'Cultural map use',
                'lookFor': 'Finds a museum, historic site, or heritage spot and explains it reflects people’s history or traditions.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
