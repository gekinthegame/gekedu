"""Grade 1 Social Studies M2-L04 (SS.1.G.1.5): Where in Florida? Community, State, Atlantic Ocean, and Gulf of America."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    4,
    'Where in Florida? Community, State, Atlantic Ocean, and Gulf of America',
    'g1.social-studies.g.locate_community_florida_waters',
    'SS.1.G.1.5',
    ['SS.1.G.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Sunny opens a United States map and spins a globe to find the famous peninsula of Florida! '
    'Sunny lives in a pretend town called Cedar Creek inside Florida. Today you will find Florida, the Atlantic Ocean, '
    'and the Gulf of America (formerly Gulf of Mexico). Keep real town names and home addresses strictly private offline with a grown-up. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can locate Florida, the Atlantic Ocean, and the Gulf of America on maps and globes, and point to my own community offline with a parent.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Privacy note: Never write, type, or share your real town, street address, or home location on worksheets or apps. All stories here use Sunny’s pretend town, Cedar Creek.',
    ],
)
L.word('g-word1', 'Atlantic Ocean', 'The huge ocean along Florida’s EAST coast.')
L.word('g-word2', 'Gulf of America', 'The large body of ocean water along Florida’s WEST coast (formerly called the Gulf of Mexico).')
L.word('g-word3', 'Community', 'The town, city, or neighborhood where people live, work, and help each other.')

L.text('teach', 't-head', 'Finding Florida and Its Neighboring Waters')
L.text('teach', 't-1', '1. Florida sits in the southeastern corner of the United States. Two states border Florida to the north: Georgia and Alabama.')
L.text('teach', 't-2', '2. Florida is a peninsula with salty water on three sides. When north faces up on a map: the Atlantic Ocean is on the EAST (right) side, and the Gulf of America (formerly Gulf of Mexico) is on the WEST (left) side.')
L.text('teach', 't-3', '3. Every community sits inside a larger state, and that state sits inside a country! Sunny’s pretend town Cedar Creek sits inside Florida, inside the United States, on planet Earth.')

L.text('worked', 'w1-intro', 'Worked Example 1: On a map with north at the top, Sunny places a finger on the water just EAST (right) of Florida. Which water is it?')
L.step('w1-s1', 'Check the compass rose: east sits on the right side of Florida.')
L.step('w1-s2', 'The Atlantic Ocean touches Florida’s eastern coast.')

L.text('worked', 'w2-intro', 'Worked Example 2: Should a child write their real home address or hometown onto a public worksheet or online form?')
L.step('w2-s1', 'Real home addresses and town names are private family information.')
L.step('w2-s2', 'Point to your real community ONLY offline on a real map with a trusted parent or caregiver.')

# Guided (3)
L.one(
    'gp1',
    'Which ocean touches Florida’s EAST (right) side when north is up?',
    ['Atlantic Ocean', 'Arctic Sea Ice', 'Pacific Waters'],
    1,
    'The Atlantic Ocean runs along Florida’s east coast.',
    'guided',
    hint='Think of the ocean on the eastern side of the United States.',
)
L.one(
    'gp2',
    'Which body of water touches Florida’s WEST (left) side when north is up?',
    ['Hudson River', 'Gulf of America', 'Great Lakes'],
    2,
    'The Gulf of America (formerly Gulf of Mexico) lies along Florida’s west coast.',
    'guided',
    hint='This curved ocean inlet sits on the left edge of the peninsula.',
)
L.one(
    'gp3',
    'Where is the safest place to point to your real hometown on a map?',
    ['In a public chat', 'On a web poster', 'Offline with parent'],
    3,
    'Keep real hometowns and locations private offline with a trusted parent.',
    'guided',
    hint='Choose the option that protects family privacy.',
)

# Independent (6)
L.one(
    'ip1',
    'Which part of the United States holds the state of Florida?',
    ['Northwest tip', 'Southeast corner', 'Middle plains'],
    2,
    'Florida sits in the southeastern corner of the United States.',
    'independent',
)
L.one(
    'ip2',
    'Which two states border Florida along its northern edge?',
    ['Texas and Maine', 'Georgia and Alabama', 'Ohio and Oregon'],
    2,
    'Georgia and Alabama border Florida to the north.',
    'independent',
)
L.one(
    'ip3',
    'Sunny’s pretend town is Cedar Creek. It sits inside:',
    ['State of Florida', 'Atlantic Trench', 'North Pole Ice'],
    1,
    'A town or community sits inside a larger state.',
    'independent',
)
L.one(
    'ip4',
    'What older name might you still see printed for the Gulf of America?',
    ['Gulf of Mexico', 'Bay of Biscay', 'Red Sea Basin'],
    1,
    'The Gulf of America was formerly called the Gulf of Mexico on older maps.',
    'independent',
)
L.one(
    'ip5',
    'Which order goes from SMALLEST place to LARGEST place?',
    ['Earth, state, town', 'State, Earth, town', 'Town, state, Earth'],
    3,
    'A town fits inside a state, and a state fits on planet Earth.',
    'independent',
)
L.one(
    'ip6',
    'Why do we use a pretend town name on shared practice sheets?',
    ['To protect privacy', 'To hide the ocean', 'To erase Florida'],
    1,
    'Using pretend examples keeps real family locations private.',
    'independent',
)

L.written(
    'ae1',
    'Draw a simple pretend shape of Florida (do NOT write your real town or address). Label N, the Atlantic Ocean on the east, and the Gulf of America on the west.',
    'Check that Florida points south as a peninsula, N is marked at the top, Atlantic Ocean is on the east (right), Gulf of America is on the west (left), and NO real personal location is written.',
    'I drew Florida’s boot shape with Atlantic Ocean on the east and Gulf of America on the west.',
    'apply',
)
L.written(
    'ext1',
    'Offline privacy check: Using a paper map or globe with a parent only, point to Florida, both neighboring waters, and quietly point to where your community lies. Tell your parent one fun fact about Florida’s shape—write nothing personal here.',
    'Caregiver confirms verbally/offline only. Zero personal city, street, ZIP, or coordinate details may be entered or saved on this sheet.',
    'I pointed to Florida between the two big waters offline with my parent.',
    'extension',
)

# Pool A: florida-and-waters (12)
pA_slots = places(12, 3, 2041)
pA_items = [
    ('fw-01', 'Which large ocean borders Florida along the east coast?', 'Atlantic Ocean', ['Gulf of America', 'Pacific Ocean'], 'The Atlantic Ocean lies east of Florida.'),
    ('fw-02', 'Which water lies west of Florida (formerly Gulf of Mexico)?', 'Gulf of America', ['Atlantic Ocean', 'Bering Strait'], 'The Gulf of America borders Florida’s west coast.'),
    ('fw-03', 'If north faces up, which side of Florida has the Atlantic Ocean?', 'East side', ['West side', 'North side'], 'The Atlantic Ocean sits on Florida’s eastern (right) edge.'),
    ('fw-04', 'If north faces up, which side has the Gulf of America?', 'West side', ['East side', 'North side'], 'The Gulf of America sits on Florida’s western (left) edge.'),
    ('fw-05', 'Which corner of the United States contains Florida?', 'Southeast', ['Northwest', 'Northeast'], 'Florida sits in the southeastern United States.'),
    ('fw-06', 'Which state shares Florida’s northern border on the east?', 'Georgia', ['Alaska', 'Nevada'], 'Georgia borders Florida to the north.'),
    ('fw-07', 'Which state shares Florida’s northern border on the west?', 'Alabama', ['Vermont', 'Idaho'], 'Alabama borders Florida’s northwest panhandle.'),
    ('fw-08', 'How many sides of the Florida peninsula touch salty water?', 'Three', ['Just one', 'Zero now'], 'As a peninsula, Florida touches water on three sides.'),
    ('fw-09', 'What old label appears on older globes for Gulf of America?', 'Gulf of Mexico', ['Gulf of Alaska', 'Bay of Fundy'], 'Older prints still list the former name Gulf of Mexico.'),
    ('fw-10', 'Can you spot Florida on both a flat U.S. map and a globe?', 'Yes, both', ['Flat only', 'Globe only'], 'Florida appears on both U.S. maps and Earth globes.'),
    ('fw-11', 'Which direction do you sail to leave Miami into the Atlantic?', 'Sail east', ['Sail west', 'Sail north'], 'Leaving the east coast heads east into the Atlantic Ocean.'),
    ('fw-12', 'Which water meets Florida’s western sandy shore?', 'Gulf coast', ['Arctic Sea', 'Baltic Sea'], 'The Gulf of America meets Florida’s western coast.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:florida-and-waters')

# Pool B: community-and-nesting (12)
pB_slots = places(12, 3, 2042)
pB_items = [
    ('cn-01', 'Sunny’s pretend town Cedar Creek lies inside what bigger place?', 'State of FL', ['One cabin', 'One chest'], 'Communities sit inside larger states.'),
    ('cn-02', 'The state of Florida sits inside which larger country?', 'United States', ['One local park', 'A single block'], 'States sit inside a larger country.'),
    ('cn-03', 'Which order runs from LARGEST place to SMALLEST place?', 'Country, state', ['State, town', 'A street, town'], 'A country contains states; states contain towns.'),
    ('cn-04', 'Who should look with you when finding your real hometown?', 'Trusted adult', ['Any stranger', 'Open web post'], 'Only locate real family communities offline with a trusted adult.'),
    ('cn-05', 'Why should kids NOT type real home addresses into a game?', 'Safety first', ['Breaks screen', 'Hides oceans'], 'Home addresses are private safety information.'),
    ('cn-06', 'Which detail belongs on a public practice sheet?', 'Pretend town', ['Street address', 'Real home gate'], 'Fictional examples protect real family privacy.'),
    ('cn-07', 'If Cedar Creek is inside Florida, what is true of both?', 'Town is smaller', ['Town is larger', 'Same exact size'], 'A single town is much smaller than an entire state.'),
    ('cn-08', 'Which tool lets a parent show your hometown offline?', 'Paper atlas', ['Public room', 'Online maps'], 'Paper maps and globes work offline with zero data shared.'),
    ('cn-09', 'A pretend town sits on Florida’s west coast. What water is near?', 'Gulf side', ['East ocean', 'Cold river'], 'Florida’s western shore meets the Gulf of America.'),
    ('cn-10', 'A pretend town sits on Florida’s east coast. What water is near?', 'East ocean', ['West bay', 'Red lake'], 'Florida’s eastern shore meets the Atlantic Ocean.'),
    ('cn-11', 'Which choice is a pretend community rather than a real address?', 'Palm Haven', ['44 Oak Ln', 'Cell code'], 'Pretend town names protect real addresses.'),
    ('cn-12', 'Which spot on Earth can you visit without sharing data online?', 'Paper globe', ['Public chats', 'Web trackers'], 'Pointing on a physical globe keeps real locations private.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:community-and-nesting')

# Practice (6 + 6)
prA_slots = places(6, 3, 2043)
prA_items = [
    ('play-fw-1', 'Water on Florida’s east side:', 'East ocean', ['West coast', 'North lake'], 'The Atlantic Ocean lies east of Florida.'),
    ('play-fw-2', 'Water on Florida’s west side:', 'West gulf', ['Red Inlet', 'Hudson Sea'], 'The Gulf of America lies west of Florida.'),
    ('play-fw-3', 'Florida sits in which U.S. corner?', 'Southeast', ['Northwest', 'Midwest'], 'Florida is in the southeastern U.S.'),
    ('play-fw-4', 'States north of Florida are:', 'GA and AL', ['CA and NY', 'TX and OR'], 'Georgia and Alabama lie north of Florida.'),
    ('play-fw-5', 'Older label for Gulf of America:', 'Gulf of Mexico', ['Gulf of Alaska', 'Fundy Bay Area'], 'Older prints use Gulf of Mexico.'),
    ('play-fw-6', 'Florida touches water on:', 'Three sides', ['One side', 'Zero sides'], 'Florida is a peninsula.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:florida-and-waters')

prB_slots = places(6, 3, 2044)
prB_items = [
    ('play-cn-1', 'Which fits inside a state?', 'A town', ['Planet', 'Oceans'], 'A town lies inside a state.'),
    ('play-cn-2', 'Which fits Florida inside it?', 'U.S. nation', ['Small bench', 'Front porch'], 'Florida is one state of the U.S.'),
    ('play-cn-3', 'Real home addresses stay:', 'Offline', ['Out loud', 'On apps'], 'Keep real locations strictly private.'),
    ('play-cn-4', 'East coast pretend town faces:', 'East water', ['West shore', 'North land'], 'East Florida faces the Atlantic Ocean.'),
    ('play-cn-5', 'West coast pretend town faces:', 'Gulf coast', ['East shore', 'North hill'], 'West Florida faces the Gulf of America.'),
    ('play-cn-6', 'Safe practice map uses:', 'Fake town', ['Real road', 'Home code'], 'Use fictional towns in practice.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:community-and-nesting')

L.set_checks('florida-and-waters', 'community-and-nesting')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Privacy first: remind your child that real hometowns, street names, and addresses are NEVER entered on worksheets, apps, or websites.',
        'Open a paper map or globe offline and find Florida in the southeast corner of the United States before starting.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Swapping east (Atlantic Ocean) and west (Gulf of America).',
            'coachingPrompt': 'With north at the top, point right for East/Atlantic and left for West/Gulf of America. Also note older globes still read "Gulf of Mexico."',
        },
        {
            'misconception': 'Thinking a town is bigger than a state or entering a real address on a practice card.',
            'coachingPrompt': 'Nest three paper circles: tiny circle = pretend town, middle = Florida, largest = United States.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on Florida & neighboring waters and 4 on community nesting & privacy. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on Florida & waters and 3 on community nesting & privacy. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the offline privacy mission below have zero recording fields and are NOT in the computer check.',
    ],
    'mission': {
        'title': 'Find Florida and waters (hands-on, STRICT OFFLINE PRIVACY)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Spots to point to again offline',
        'steps': [
            'Use a real paper map or globe strictly offline with no cameras, forms, or recordings.',
            'Ask your child to point to Florida, the Atlantic Ocean (east), and the Gulf of America (west; note older label Gulf of Mexico if printed).',
            'Privately and offline only, let your child point near your family’s community without writing, typing, or saving any town, street, or ZIP details.',
            'Do not record any real location names or coordinates anywhere.',
        ],
        'checklist': [
            {
                'skill': 'Florida & waters',
                'lookFor': 'Points accurately to Florida, the Atlantic Ocean on the east, and the Gulf of America on the west.',
            },
            {
                'skill': 'Offline community privacy',
                'lookFor': 'Locates the general community offline with parent guidance while keeping personal location details unrecorded.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
