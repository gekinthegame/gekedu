"""Grade 1 Social Studies M3-L06 (SS.1.A.2.2): Then and Now: Comparing Life Today with Life in the Past."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    6,
    'Then and Now: Comparing Life Today with Life in the Past',
    'g1.social-studies.a.compare_past_and_present',
    'SS.1.A.2.2',
    ['SS.1.A.2.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora pins two photos side by side on the clue board: a 1900 classroom with chalkboards and oil lamps, '
    'and a classroom today with bright lights and digital screens! Some things changed dramatically—'
    'yet children still learned to read, played games, and helped their families. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can compare daily life today with life in the past, naming both things that changed and things that stayed similar.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Ask an older family member or neighbor one favorite game or chore they did when they were in first grade!',
    ],
)
L.word('g-word1', 'Past (then)', 'The time long ago before today, when tools, homes, and travel looked different.')
L.word('g-word2', 'Present (now)', 'Right now today, with modern inventions and daily life.')
L.word('g-word3', 'Compare', 'Looking at two times or things to find what stayed the SAME and what is DIFFERENT.')

L.text('teach', 't-head', 'What Changed—and What Stayed Similar?')
L.text('teach', 't-1', '1. Travel changed: long ago many families walked or rode horse wagons and steam trains; today people also ride cars, electric buses, and jet airplanes.')
L.text('teach', 't-2', '2. Communication changed: long ago letters rode horseback or trains for weeks; today phones, video calls, and emails carry messages in seconds.')
L.text('teach', 't-3', '3. Homes and chores changed: long ago families used washboards, iceboxes, and wood stoves; today homes often use washing machines, electric refrigerators, and microwaves.')
L.text('teach', 't-4', '4. What stayed similar: people STILL love their families, read books, sing songs, celebrate holidays, work jobs, and play outdoor games like tag and jump rope!')

L.text('worked', 'w1-intro', 'Worked Example 1: Compare writing letters in 1880 with sending a message today.')
L.step('w1-s1', 'Different: 1880 letters traveled slowly on paper by train or horse; today messages arrive in seconds.')
L.step('w1-s2', 'Same: in BOTH times, people shared news and love with family far away.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which chore tool replaced the old scrub washboard in most modern homes?')
L.step('w2-s1', 'Washboards scrubbed clothes by hand in a metal tub.')
L.step('w2-s2', 'Modern washing machines clean clothes automatically with electric power.')

# Guided (3)
L.one(
    'gp1',
    'Which travel choice was common long BEFORE cars and airplanes?',
    ['Horse-drawn wagon', 'Jet liner plane', 'Electric minivan'],
    1,
    'Before engines, families commonly walked or rode horse-drawn wagons.',
    'guided',
    hint='Think of how people traveled using horses and wheels.',
)
L.one(
    'gp2',
    'Which modern kitchen tool replaced old wooden iceboxes for keeping milk cold?',
    ['Oil lantern', 'Refrigerator', 'Washboard'],
    2,
    'Electric refrigerators replaced iceboxes that needed big blocks of ice.',
    'guided',
    hint='Pick the cold electric box in kitchens today.',
)
L.one(
    'gp3',
    'Which part of life stayed SIMILAR between children long ago and today?',
    ['Using jet packs', 'Flying to Mars', 'Playing tag'],
    3,
    'Kids long ago and today both enjoyed simple active games like tag.',
    'guided',
    hint='Choose the everyday activity both past and present kids enjoy.',
)

# Independent (6)
L.one(
    'ip1',
    'Which tool did schools often use BEFORE tablets and bright screens?',
    ['Slate chalkboards', 'Touchscreen pads', 'Laser projectors'],
    1,
    'Old one-room schools wrote lessons on small slates and chalkboards.',
    'independent',
)
L.one(
    'ip2',
    'Long ago, families used candles or oil lamps at night. What helps homes now?',
    ['Firefly bottles', 'Electric lights', 'Wood campfires'],
    2,
    'Electric lamps light homes brightly and safely today.',
    'independent',
)
L.one(
    'ip3',
    'How does sending a mailed letter long ago compare with a phone call today?',
    ['Both share news', 'Phones came first', 'Letters go faster'],
    1,
    'Both connect people to share news, even though phone calls arrive faster.',
    'independent',
)
L.one(
    'ip4',
    'Which outdoor activity changed LEAST from 100 years ago to now?',
    ['Drone camera race', 'Tablet puzzle app', 'Jump rope game'],
    3,
    'Jump rope and ball games have been played for generations.',
    'independent',
)
L.one(
    'ip5',
    'What does "compare" mean when looking at Then and Now photos?',
    ['Find same & different', 'Hide the older card', 'Guess random colors'],
    1,
    'Comparing checks both similarities and differences.',
    'independent',
)
L.one(
    'ip6',
    'Which tool cooked meals inside many early cabins before electric stoves?',
    ['Microwave box', 'Wood hearth fire', 'Air fryer pan'],
    2,
    'Early cabins cooked meals over wood stoves or fireplace hearths.',
    'independent',
)

L.written(
    'ae1',
    'Choose one area (travel, school, homes, OR communication). Tell a grown-up one way it was DIFFERENT in the past and one way it is the SAME today.',
    'Check that the child gives both one accurate difference (e.g., wagon vs car) AND one accurate similarity (e.g., both move people to visit family or work).',
    'Travel: Past used wagons; today uses cars (different). Both carry people places (same).',
    'apply',
)
L.written(
    'ext1',
    'Fold a sheet in half: write THEN on the left and NOW on the right. Draw one pair (such as lantern/lamp or washboard/washer) and label each side.',
    'Verify the older item appears on the left (THEN) and its modern equivalent appears on the right (NOW).',
    'Left: oil lamp (THEN). Right: electric ceiling light (NOW).',
    'extension',
)

# Pool A: changed-tools (12)
pA_slots = places(12, 3, 3061)
pA_items = [
    ('ct-01', 'Which travel method came long BEFORE modern airplanes?', 'Steam train', ['Jet plane', 'Turbo bus'], 'Steam trains moved travelers before airplanes existed.'),
    ('ct-02', 'Which kitchen box kept food cold BEFORE electric fridges?', 'Wood icebox', ['Cooler fans', 'Glass ovens'], 'Iceboxes used blocks of ice before electricity.'),
    ('ct-03', 'Which home light came BEFORE flip-switch bulbs?', 'Oil lantern', ['LED ceiling', 'Laser beams'], 'Families used oil lamps and candles before light bulbs.'),
    ('ct-04', 'Which tool scrubbed laundry BEFORE electric washers?', 'Washboard', ['Microwave', 'Hairdryer'], 'People scrubbed clothes by hand on ridged washboards.'),
    ('ct-05', 'Which message way arrived MUCH faster than horse mail?', 'Phone call', ['Slow wagon', 'Paper note'], 'Telephone and digital messages travel almost instantly.'),
    ('ct-06', 'Which writing board sat on pioneer children’s desks?', 'Chalk slate', ['Glass tablet', 'Smart screen'], 'Students wrote practice letters on small slate boards.'),
    ('ct-07', 'Which heat source warmed many homes long ago?', 'Wood stove', ['Heat pumps', 'Wall units'], 'Wood stoves heated rooms before modern central heat.'),
    ('ct-08', 'Which music player came long BEFORE streaming apps?', 'Spinning disc', ['Cloud stream', 'Earbud chip'], 'Record players played physical discs before streaming.'),
    ('ct-09', 'Which way did shoppers often reach town before highways?', 'Dirt path', ['Wide freeway', 'City monorail'], 'Early travel relied on dirt roads and wagon trails.'),
    ('ct-10', 'Which tool took pictures long BEFORE tiny phone cameras?', 'Box camera', ['Drone lens', 'Tablet cam'], 'Large film cameras were used long before smartphones.'),
    ('ct-11', 'Which farm helper pulled heavy plows BEFORE tractors?', 'Draft horse', ['Robot mowers', 'Heavy trucks'], 'Horses and oxen pulled plows before gas tractors.'),
    ('ct-12', 'Which pen style used dipped inkwells in old schools?', 'Feather quill', ['Touch stylus', 'Gel clicker'], 'Quills and dip pens came long before modern pens.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:changed-tools')

# Pool B: same-and-different (12)
pB_slots = places(12, 3, 3062)
pB_items = [
    ('sd-01', 'Which part of school stayed SIMILAR from 1900 to today?', 'Kids read', ['Jet buses', 'Tiny bots'], 'Students still learn reading, writing, and math.'),
    ('sd-02', 'Which outdoor game was loved THEN and is loved NOW?', 'Jump rope', ['VR races', 'App play'], 'Jump rope stays popular across generations.'),
    ('sd-03', 'Long ago letters and today emails share what SAME goal?', 'Send news', ['Bake pies', 'Fix shoes'], 'Both help people share news across distance.'),
    ('sd-04', 'Which family habit stayed TRUE in the past AND today?', 'Eat meals', ['Ride rockets', 'Watch videos'], 'Families still gather together for meals.'),
    ('sd-05', 'Old wagons and new cars both solve which SAME need?', 'Travel far', ['Cook soup', 'Dry coats'], 'Both vehicles help people travel between places.'),
    ('sd-06', 'Candle nights and electric lamps share which SAME job?', 'Give light', ['Hold books', 'Cool rooms'], 'Both light dark rooms after sunset.'),
    ('sd-07', 'Which celebration stayed similar across many years?', 'Birthdays', ['Computers', 'Microchip'], 'Families have celebrated milestones for generations.'),
    ('sd-08', 'Compare iceboxes and fridges: what stayed the SAME?', 'Keep cold', ['Play tunes', 'Fold pants'], 'Both keep food cool so it stays fresh.'),
    ('sd-09', 'What does comparing past and present ALWAYS look for?', 'Alike, changed', ['Tall, sideways', 'Loud, giggling'], 'Comparing checks both similarities and differences.'),
    ('sd-10', 'Which statement about life long ago is fair and true?', 'Different tools', ['Boring routines', 'Unkind families'], 'People had different tools yet still cared and played.'),
    ('sd-11', 'Which pair matches THEN on left and NOW on right?', 'Quill, pencil', ['Plane, wagons', 'Lamps, candle'], 'Quills came earlier; modern pencils came later.'),
    ('sd-12', 'Kids in 1920 and kids today BOTH still need:', 'Safe shelter', ['Smart phones', 'Game console'], 'Shelter, food, learning, and care never change.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:same-and-different')

# Practice (6 + 6)
prA_slots = places(6, 3, 3063)
prA_items = [
    ('play-ct-1', 'Before cars, many families rode:', 'Wagons', ['Planes', 'Drones'], 'Horse wagons came before cars.'),
    ('play-ct-2', 'Before fridges, food stayed cold in:', 'Icebox', ['Toaster', 'Kettle'], 'Iceboxes used blocks of ice.'),
    ('play-ct-3', 'Before light bulbs, nights used:', 'Lanterns', ['Tablets', 'Chargers'], 'Oil lanterns lit dark rooms.'),
    ('play-ct-4', 'Before tablets, desks held:', 'Slates', ['Robots', 'Laptop'], 'Chalk slates sat on old desks.'),
    ('play-ct-5', 'Before washers, clothes met:', 'Washboards', ['Television', 'Microwaves'], 'Clothes were scrubbed by hand.'),
    ('play-ct-6', 'Before tractors, plows used:', 'Horses', ['Trucks', 'Planes'], 'Horses pulled early plows.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:changed-tools')

prB_slots = places(6, 3, 3064)
prB_items = [
    ('play-sd-1', 'Game played both then and now:', 'Tag game', ['VR games', 'Web bots'], 'Active games like tag endured.'),
    ('play-sd-2', 'Same goal of mail and email:', 'Share', ['Sleep', 'Paint'], 'Both share news between people.'),
    ('play-sd-3', 'Same job of wagon and car:', 'Travel', ['Baking', 'Sewing'], 'Both move people places.'),
    ('play-sd-4', 'Same job of candle and bulb:', 'Light', ['Sound', 'Water'], 'Both light dark spaces.'),
    ('play-sd-5', 'Same need for all kids:', 'Homes', ['Chips', 'Video'], 'Every child needs safe shelter.'),
    ('play-sd-6', 'Comparing checks same and:', 'Changed', ['Painted', 'Heavier'], 'Comparing notes changes too.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:same-and-different')

L.set_checks('changed-tools', 'same-and-different')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Show one everyday object (lamp, phone, or fridge) and ask: "What did families use 100 years ago before this was invented?"',
        'Draw a two-column T-chart: THEN / NOW, plus a tiny spot at the bottom for SAME.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking people long ago had no fun or could not solve problems.',
            'coachingPrompt': 'Highlight timeless games (tag, jump rope, dolls, ball games) and clever tools of the era.',
        },
        {
            'misconception': 'Listing only differences when asked to compare.',
            'coachingPrompt': 'Always finish with: "And what stayed the SAME in both times?"',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on tools that changed and 4 on same-vs-different comparisons. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on changed tools and 3 on same-vs-different. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed comparison mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Compare life then and now (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Comparisons to revisit',
        'steps': [
            'Pick one area: travel, school, homes, OR communication.',
            'Ask your child to name one thing that CHANGED from the past to today.',
            'Ask your child to name one thing that STAYED SIMILAR.',
        ],
        'checklist': [
            {
                'skill': 'One accurate difference',
                'lookFor': 'Contrasts an older tool or method accurately with a modern one.',
            },
            {
                'skill': 'One accurate similarity',
                'lookFor': 'Explains a shared human need or activity that stayed the same across both times.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
