"""Grade 1 Social Studies M2-L07 (SS.1.CG.2.5): Sunshine State Symbols: Florida's Motto, Pascua Florida Day, and Governor."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    7,
    "Sunshine State Symbols: Florida's Motto, Pascua Florida Day, and Governor",
    'g1.social-studies.cg.florida_symbols_and_governor',
    'SS.1.CG.2.5',
    ['SS.1.G.1.5'],
)

L.text(
    'goal',
    'g-world',
    'Sunny finishes the Canyon Trail across Florida at a museum showcasing Sunshine State treasures! '
    'Every state has special symbols and leaders that represent its people. Today you will learn Florida’s state motto, '
    'Florida’s special state day (Pascua Florida Day), and the job of Florida’s governor. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize Florida’s state motto (“In God We Trust”) and Pascua Florida Day, understand the governor’s role, and check the current Florida governor with a parent.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Parent note: Because real officeholders change over time, computer-scored checks test stable facts (motto, state day, governor’s role); naming the current Florida governor is verified with you in the mission below.',
    ],
)
L.word('g-word1', 'State motto', 'A short official saying chosen to represent a state. Florida’s state motto is “In God We Trust.”')
L.word('g-word2', 'Pascua Florida Day', 'Florida’s official state day, celebrated on April 2 each year to honor Florida’s history and spring flowers.')
L.word('g-word3', 'Governor', 'The elected leader of a state’s government who represents the state and helps carry out state laws.')

L.text('teach', 't-head', 'Symbols and Leaders of Florida')
L.text('teach', 't-1', '1. Florida’s official state motto is “In God We Trust”—the very same saying used as the United States national motto! You can see it printed on the Great Seal of Florida and on Florida’s state flag.')
L.text('teach', 't-2', '2. Florida’s official state day is Pascua Florida Day on April 2! The Spanish words mean “Flowery Easter” (or “Feast of Flowers”), remembering when explorer Juan Ponce de León reached and named La Florida in spring 1513.')
L.text('teach', 't-3', '3. The governor is the elected leader who represents the whole state of Florida. The governor works in Tallahassee (Florida’s capital city), signs or vetoes state bills, and leads the state team—different from the U.S. President (who leads the whole country) and a city mayor (who leads one city or town).')

L.text('worked', 'w1-intro', 'Worked Example 1: Maya sees the words “In God We Trust” printed on Florida’s state seal. What is that saying called?')
L.step('w1-s1', 'A short official saying that represents a state is called a motto.')
L.step('w1-s2', '“In God We Trust” is Florida’s state motto (and also our national motto).')

L.text('worked', 'w2-intro', 'Worked Example 2: Which leader is elected specifically to lead ONE state like Florida (not the whole U.S. and not just one town)?')
L.step('w2-s1', 'The President leads the United States; a mayor leads a city or town.')
L.step('w2-s2', 'The governor leads a state such as Florida and represents its people.')

# Guided (3)
L.one(
    'gp1',
    'What is Florida’s official state motto printed on its state seal?',
    ['In God We Trust', 'Sun Never Sleeps', 'Always Go North'],
    1,
    'Florida’s official state motto is “In God We Trust,” which is also the U.S. national motto.',
    'guided',
    hint='It is the exact same four-word motto printed on U.S. coins.',
)
L.one(
    'gp2',
    'Which special spring holiday is Florida’s official state day each April 2?',
    ['Maple Leaf Day', 'Pascua Florida Day', 'Canyon Snow Day'],
    2,
    'Pascua Florida Day on April 2 honors Florida’s naming and history.',
    'guided',
    hint='Its Spanish name means “Flowery Easter” or “Feast of Flowers.”',
)
L.one(
    'gp3',
    'Which elected official leads and represents the state of Florida?',
    ['City librarian', 'Park ranger', 'State governor'],
    3,
    'The governor is the elected executive leader representing Florida.',
    'guided',
    hint='Think of the state leader whose office is in Tallahassee.',
)

# Independent (6)
L.one(
    'ip1',
    'In which Florida city does the governor’s main office sit?',
    ['Miami Beach', 'Tallahassee', 'St. Petersburg'],
    2,
    'Tallahassee is Florida’s capital city, where the governor works.',
    'independent',
)
L.one(
    'ip2',
    'Which other place shares the exact same motto as Florida?',
    ['United States', 'Island of Fiji', 'City of Paris'],
    1,
    '“In God We Trust” is both Florida’s state motto and the U.S. national motto.',
    'independent',
)
L.one(
    'ip3',
    'Which month brings Pascua Florida Day each year?',
    ['August', 'October', 'April'],
    3,
    'Pascua Florida Day is celebrated on April 2 each year.',
    'independent',
)
L.one(
    'ip4',
    'What does the Spanish phrase “Pascua Florida” mean in English?',
    ['Flowery Easter', 'Golden Desert', 'Snowy Harbor'],
    1,
    'Pascua Florida translates to “Flowery Easter” or “Feast of Flowers.”',
    'independent',
)
L.one(
    'ip5',
    'How is a governor DIFFERENT from the U.S. President?',
    ['Leads one state', 'Leads the planet', 'Leads one school'],
    1,
    'A governor leads one state (Florida), while the President leads the entire country.',
    'independent',
)
L.one(
    'ip6',
    'Which city leader runs one town instead of the entire state?',
    ['A park guide', 'A city mayor', 'A captain'],
    2,
    'A mayor leads a city or town, while a governor leads the whole state.',
    'independent',
)

L.written(
    'ae1',
    'Name Florida’s state motto and Florida’s state day, and tell one job that Florida’s governor does in Tallahassee.',
    'Check that the child writes/says “In God We Trust,” “Pascua Florida Day” (April 2), and one accurate role (leads/represents Florida, signs or vetoes state bills, works in Tallahassee).',
    'Florida’s motto is "In God We Trust." Our state day is Pascua Florida Day. The governor leads our state.',
    'apply',
)
L.written(
    'ext1',
    'With a grown-up, look up Florida’s official state website (flgov.com) or a current trusted source to name the CURRENT Florida governor today.',
    'Parent verifies accuracy against the current officeholder date (officeholders change across elections, so this is checked offline/with parent rather than baked into a static answer key).',
    'Parent confirms the child named today’s current Governor of Florida accurately.',
    'extension',
)

# Pool A: motto-and-state-day (12) — stable facts only
pA_slots = places(12, 3, 2071)
pA_items = [
    ('ms-01', 'Which phrase is Florida’s official state motto?', 'In God We Trust', ['Stars Over Sea', 'Warm Wind Ways'], 'Florida’s official state motto is “In God We Trust.”'),
    ('ms-02', 'What kind of symbol is the phrase “In God We Trust”?', 'State motto', ['County line', 'River gauge'], 'An official saying representing a state is called a motto.'),
    ('ms-03', 'Which larger country shares Florida’s four-word motto?', 'United States', ['Japan Empire', 'Great Britain'], '“In God We Trust” is also the U.S. national motto.'),
    ('ms-04', 'Where can you spot Florida’s motto printed clearly?', 'State flag seal', ['School lunchbox', 'Bus ticket stub'], 'Florida’s motto appears on the Great Seal at the center of the flag.'),
    ('ms-05', 'Which official day honors Florida’s spring naming each year?', 'Pascua Florida', ['Red Maple Time', 'Snow Peak Fest'], 'Pascua Florida Day is Florida’s official state day.'),
    ('ms-06', 'Which calendar date marks Florida’s state day?', 'April second', ['March tenth', 'June twelfth'], 'Pascua Florida Day is observed on April 2.'),
    ('ms-07', 'Which season inspired the name “Pascua Florida”?', 'Flowery spring', ['Icy deep winter', 'Hot dry autumn'], 'La Florida was named during spring’s blooming season.'),
    ('ms-08', 'Which language gave Florida the words “Pascua Florida”?', 'Spanish words', ['English slang', 'French verses'], 'Spanish explorer Juan Ponce de León named La Florida.'),
    ('ms-09', 'What does “Pascua Florida” roughly mean in English?', 'Feast of flowers', ['House of clouds', 'Trail of pines'], 'It refers to Flowery Easter / Feast of Flowers.'),
    ('ms-10', 'Which explorer reached Florida’s coast in spring 1513?', 'Ponce de León', ['John Adams Sr', 'Henry Hudson'], 'Juan Ponce de León named La Florida in 1513.'),
    ('ms-11', 'Which pair lists two official Florida state symbols?', 'Motto and day', ['Toy and snack', 'Pen and chair'], 'The motto and Pascua Florida Day are official Florida symbols.'),
    ('ms-12', 'Why do states choose an official motto and state day?', 'Share identity', ['Hide state maps', 'Erase holidays'], 'Symbols help unite residents around shared history and values.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:motto-and-state-day')

# Pool B: governor-role-and-state-symbols (12) — stable role facts only (NO hardcoded current name!)
pB_slots = places(12, 3, 2072)
pB_items = [
    ('gr-01', 'Which title names the elected top leader of Florida?', 'The governor', ['Ocean captain', 'Harbor keeper'], 'The governor leads Florida’s state government.'),
    ('gr-02', 'In which capital city does the Florida governor work?', 'Tallahassee', ['Gainesville', 'Winter Park'], 'Tallahassee is Florida’s state capital.'),
    ('gr-03', 'Which level of government does a governor lead?', 'One whole state', ['One single town', 'One whole globe'], 'Governors lead states; mayors lead cities; presidents lead nations.'),
    ('gr-04', 'Who chooses Florida’s governor in an election?', 'State voters', ['One scout club', 'Park rangers'], 'Florida citizens vote to elect their governor.'),
    ('gr-05', 'Which job belongs to the governor of a state?', 'Sign state laws', ['Grade homework', 'Paint park benches'], 'A governor signs or vetoes bills passed by lawmakers.'),
    ('gr-06', 'Which leader is in charge of the entire United States?', 'The president', ['One town mayor', 'The state judge'], 'The U.S. President leads the whole nation.'),
    ('gr-07', 'Which leader is in charge of one city or town?', 'City mayor', ['Governor', 'President'], 'A mayor leads a city or town government.'),
    ('gr-08', 'If a lawmaker passes a state bill, who decides to sign it?', 'State governor', ['Store cashier', 'School busman'], 'State governors approve or veto bills for their state.'),
    ('gr-09', 'During a big coastal storm, who leads Florida’s state team?', 'The governor', ['Grocery clerk', 'Cinema singer'], 'The governor coordinates statewide emergency help.'),
    ('gr-10', 'Why check with a parent for the CURRENT governor’s name?', 'Leaders change', ['Names disappear', 'Maps drift far'], 'Elections can change who currently holds the office.'),
    ('gr-11', 'Which place holds the official Florida Governor’s office?', 'State capitol', ['Local arcade', 'Beach shack'], 'The governor works in the State Capitol in Tallahassee.'),
    ('gr-12', 'Which sentence about Florida’s governor is true?', 'Represents FL', ['City leader', 'Ocean owner'], 'The governor represents all residents of Florida.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:governor-role-and-state-symbols')

# Practice (6 + 6)
prA_slots = places(6, 3, 2073)
prA_items = [
    ('play-ms-1', 'Florida’s official motto:', 'In God We Trust', ['Stars And Waves', 'Sun On The Sand'], 'Florida’s motto is “In God We Trust.”'),
    ('play-ms-2', 'Official Florida state day:', 'Pascua Florida', ['Harbor Fun Day', 'Canyon Sun Day'], 'Pascua Florida Day is April 2.'),
    ('play-ms-3', 'Month of Pascua Florida Day:', 'In April', ['In March', 'In August'], 'It is observed on April 2.'),
    ('play-ms-4', 'Language of “Pascua Florida”:', 'Spanish', ['Italian', 'Russian'], 'Spanish explorer Ponce de León named Florida.'),
    ('play-ms-5', 'Motto appears on Florida’s:', 'Seal', ['Tent', 'Road'], 'It appears on the state seal and flag.'),
    ('play-ms-6', 'Same motto is used by the:', 'U.S.A.', ['Europe', 'Canada'], 'It is also the U.S. national motto.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:motto-and-state-day')

prB_slots = places(6, 3, 2074)
prB_items = [
    ('play-gr-1', 'Top elected leader of Florida:', 'Governor', ['Director', 'Sheriff'], 'The governor leads the state.'),
    ('play-gr-2', 'Capital where governor works:', 'Tallahassee', ['Jacksonville', 'Daytona City'], 'Tallahassee is Florida’s capital.'),
    ('play-gr-3', 'Leader of the whole country:', 'President', ['Sheriff', 'Coach'], 'The President leads the U.S.'),
    ('play-gr-4', 'Leader of one town or city:', 'Mayor', ['Judge', 'Guard'], 'Mayors lead cities or towns.'),
    ('play-gr-5', 'Who signs state bills into law?', 'Governor', ['Cashier', 'Carpenter'], 'Governors sign or veto state bills.'),
    ('play-gr-6', 'Current governor name checked:', 'With parent', ['Fixed 1950', 'Guess blind'], 'Officeholders change after elections.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:governor-role-and-state-symbols')

L.set_checks('motto-and-state-day', 'governor-role-and-state-symbols')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Show a picture of Florida’s state seal (or flag) and point to the words “In God We Trust.”',
        'Before starting, look up today’s sitting Governor of Florida together on flgov.com so the mission uses the current officeholder.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up the President (whole country), Governor (one state), and Mayor (one city/town).',
            'coachingPrompt': 'Draw three nested boxes: Mayor inside one city, Governor over all of Florida, President over the entire United States.',
        },
        {
            'misconception': 'Assuming the same person stays governor forever.',
            'coachingPrompt': 'Explain that Florida voters choose a governor in elections, so the name is checked fresh with a trusted adult.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions on stable facts: 4 on Florida’s motto & Pascua Florida Day, and 4 on the governor’s role. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on motto & state day and 3 on governor role & symbols. Passing is 4 of 5 (80%).',
        'Current governor identification is verified by you in Extension and the mission below (never hardcoded in static scored pools).',
    ],
    'mission': {
        'title': 'Florida symbols & current governor check (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Facts to review together',
        'steps': [
            'Ask your child to recognize Florida’s state motto (“In God We Trust”) and state day (Pascua Florida Day, April 2).',
            'Together check flgov.com or a current trusted source, then have your child name the CURRENT Florida governor and say what a governor does for the state.',
            'Do not rely on an outdated print name if an election has occurred since printing.',
        ],
        'checklist': [
            {
                'skill': 'Florida motto & state day',
                'lookFor': 'Recognizes “In God We Trust” as Florida’s motto and Pascua Florida Day (April 2) as Florida’s state day.',
            },
            {
                'skill': 'Current Florida governor (live-verified)',
                'lookFor': 'Names today’s sitting Governor of Florida accurately with parent verification and explains the governor leads the state.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
