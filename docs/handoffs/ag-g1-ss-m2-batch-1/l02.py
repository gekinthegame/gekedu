"""Grade 1 Social Studies M2-L02 (SS.1.G.1.4): Land and Water on Maps and Globes: Identifying Physical Features."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    2,
    'Land and Water on Maps and Globes: Identifying Physical Features',
    'g1.social-studies.g.physical_features_maps_globes',
    'SS.1.G.1.4',
    ['SS.1.G.1.2'],
)

L.text(
    'goal',
    'g-world',
    'Sunny spins a globe and traces fingers over bumpy brown mountain pictures, wide green plains, and deep blue oceans! '
    'Natural land and water shapes shown on maps and globes are called physical features. Today you will spot land and water features '
    'like a real explorer. You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can identify natural land and water physical features on a map or globe.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Remember from Lesson 1: check the map key to see which colors stand for water and which stand for land.',
    ],
)
L.word('g-word1', 'Physical feature', 'A natural part of Earth such as a mountain, valley, plain, island, river, lake, or ocean.')
L.word('g-word2', 'Island', 'A piece of land completely surrounded by water on all sides.')
L.word('g-word3', 'Peninsula', 'A piece of land with water on three sides, still joined to larger land on one side.')

L.text('teach', 't-head', 'Landforms and Bodies of Water')
L.text('teach', 't-1', '1. Maps and globes show Earth’s natural land shapes (landforms): tall mountains, gentle hills, flat plains, low valleys between hills, islands (water all around), and peninsulas (water on three sides, like Florida!).')
L.text('teach', 't-2', '2. They also show natural bodies of water: huge salty oceans, fresh lakes with land all around them, long flowing rivers, and smaller bays or gulfs tucked beside land.')
L.text('teach', 't-3', '3. Physical features are made by nature—not built by people. A highway, city boundary, or baseball stadium is NOT a physical feature.')

L.text('worked', 'w1-intro', 'Worked Example 1: Sunny points to a piece of land on a globe that has blue water on EVERY side—north, south, east, and west. What landform is it?')
L.step('w1-s1', 'Check how many sides touch water: all four sides touch blue water.')
L.step('w1-s2', 'Land surrounded completely by water is called an island.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which feature shows water moving in a long path from high land toward a lake or ocean?')
L.step('w2-s1', 'A lake sits still with land around it, while an ocean covers huge parts of Earth.')
L.step('w2-s2', 'A river is a long, winding body of flowing water.')

# Guided (3)
L.one(
    'gp1',
    'What do we call a piece of land with water on three sides?',
    ['A peninsula', 'A dry valley', 'A wide plain'],
    1,
    'A peninsula touches water on three sides and stays connected to land on one side.',
    'guided',
    hint='Think of Florida sticking out into water on three edges.',
)
L.one(
    'gp2',
    'Which body of water is a huge salty sheet covering much of Earth?',
    ['A narrow pond', 'A deep ocean', 'A tiny brook'],
    2,
    'Oceans are Earth’s largest, saltiest bodies of water.',
    'guided',
    hint='Picture the giant blue areas across most of a globe.',
)
L.one(
    'gp3',
    'Which one is a natural landform made by Earth itself?',
    ['A toy bridge', 'A brick wall', 'A rocky hill'],
    3,
    'Hills are natural landforms shaped by nature, not built by people.',
    'guided',
    hint='Ask which choice was NOT built by human hands.',
)

# Independent (6)
L.one(
    'ip1',
    'Which feature sits low between two tall mountains?',
    ['A flat roof', 'A valley dip', 'A wide ocean'],
    2,
    'A valley is low ground nestled between hills or mountains.',
    'independent',
)
L.one(
    'ip2',
    'A small circle of blue sits inside land on every side. What is it?',
    ['A large lake', 'A long river', 'A steep hill'],
    1,
    'A lake is a body of water surrounded by land on all sides.',
    'independent',
)
L.one(
    'ip3',
    'Which landform stretches wide and flat for miles?',
    ['A steep cliff', 'A wide plain', 'A deep bay'],
    2,
    'A plain is a large area of mostly flat land.',
    'independent',
)
L.one(
    'ip4',
    'Which one is NOT a physical feature on a globe?',
    ['A snow peak', 'A highway exit', 'A sandy coast'],
    2,
    'Highways are built by people; physical features are natural.',
    'independent',
)
L.one(
    'ip5',
    'What is a tall, rocky landform that rises high above hills?',
    ['A mountain', 'A marsh pool', 'A dry creek'],
    1,
    'Mountains rise steeply and stand much taller than hills.',
    'independent',
)
L.one(
    'ip6',
    'On a map showing water in blue, which choice is land with water all around?',
    ['A long river', 'A small island', 'A wide ocean'],
    2,
    'An island is land completely surrounded by water.',
    'independent',
)

L.written(
    'ae1',
    'Name one landform and one body of water you can spot on a map or globe, and tell how they look different.',
    'Check that the child names one natural landform (mountain, hill, plain, valley, island, peninsula, desert) and one natural body of water (ocean, lake, river, bay, gulf, pond), describing a clear difference.',
    'A mountain is tall rocky land, and a river is long flowing water.',
    'apply',
)
L.written(
    'ext1',
    'Shape a quick island and a peninsula side by side using paper scraps or clay, and show a grown-up where the water touches each one.',
    'Verify the island has water on all sides and the peninsula stays joined to larger land on one side with water on three sides.',
    'My island floats with blue paper all around, and my peninsula touches blue on three sides.',
    'extension',
)

# Pool A: landforms (12)
pA_slots = places(12, 3, 2021)
pA_items = [
    ('lf-01', 'Which landform rises highest with steep rocky sides?', 'Tall peak', ['Calm bay', 'Low lake'], 'Mountains are the tallest steep landforms.'),
    ('lf-02', 'Which landform is gentler and shorter than a mountain?', 'Low hill', ['Deep bay', 'Wide sea'], 'Hills rise gently and stay shorter than mountains.'),
    ('lf-03', 'Which landform gives wide flat land good for farming?', 'Flat plain', ['Deep fjords', 'Cold inlet'], 'Plains are broad stretches of mostly flat land.'),
    ('lf-04', 'Which landform lies low between two tall ridges?', 'Valley dip', ['Coastline', 'Ocean bay'], 'Valleys are low spaces between hills or mountains.'),
    ('lf-05', 'Which landform has water touching all four sides?', 'Island', ['Meadow', 'Forest'], 'An island is completely surrounded by water.'),
    ('lf-06', 'Which landform touches water on three edges only?', 'Peninsula', ['Mountain', 'Dry creek'], 'A peninsula juts into water while joined to land on one side.'),
    ('lf-07', 'Which dry landform gets very little rain all year?', 'Desert', ['Creek', 'Cliff'], 'Deserts are natural dry landforms with little rain.'),
    ('lf-08', 'Which word describes the edge where land meets the sea?', 'Shore line', ['Town office', 'Park fences'], 'A coast is the natural shoreline where land meets ocean.'),
    ('lf-09', 'Which item on a globe is made by nature, not people?', 'River bend', ['City fence', 'Train rail'], 'Rivers are natural; borders and depots are human-made.'),
    ('lf-10', 'Which choice is a natural landform, NOT a water body?', 'Tall hill', ['Wide gulf', 'Clear bay'], 'A hill is land; gulfs and bays are water.'),
    ('lf-11', 'Where would you look for a flat green symbol on a key?', 'Wide plain', ['Ice ridge', 'Deep ocean'], 'Green flat areas often represent plains or lowlands.'),
    ('lf-12', 'Florida touches water on three sides. What landform is it?', 'A peninsula', ['A small island', 'A wide plain'], 'Florida stays connected to the U.S. mainland on the north.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:landforms')

# Pool B: water-features (12)
pB_slots = places(12, 3, 2022)
pB_items = [
    ('wf-01', 'Which body of water is largest on a whole globe?', 'Ocean', ['Brook', 'Marsh'], 'Oceans are Earth’s largest bodies of saltwater.'),
    ('wf-02', 'Which water body flows in a long ribbon toward the sea?', 'River', ['Ridge', 'Plain'], 'Rivers carry flowing freshwater across land.'),
    ('wf-03', 'Which water body sits inside land on every side?', 'Lake', ['Dune', 'Peak'], 'Lakes are enclosed by land around their edges.'),
    ('wf-04', 'What is a smaller, still pool of fresh water on land?', 'A pond', ['A gulf', 'A mesa'], 'Ponds are smaller than lakes and surrounded by land.'),
    ('wf-05', 'Which body of water forms a wide curve into land?', 'A bay', ['A hill', 'A cape'], 'A bay is ocean water curving inward along a coast.'),
    ('wf-06', 'Which huge curved part of an ocean reaches into land?', 'A gulf', ['A peak', 'A dune'], 'A gulf is a large ocean inlet partly surrounded by land.'),
    ('wf-07', 'Which feature moves downhill from hills to a coast?', 'Stream', ['Desert', 'Valley'], 'Rivers and streams flow downhill toward larger water.'),
    ('wf-08', 'Which blue feature makes up most of Earth’s surface?', 'Deep seas', ['Low hills', 'Dry dunes'], 'Saltwater oceans and seas cover most of planet Earth.'),
    ('wf-09', 'Which clue tells a water feature from a city street?', 'Natural', ['Asphalt', 'Painted'], 'Physical water features are formed naturally.'),
    ('wf-10', 'Which choice is a natural body of water, NOT land?', 'Fresh lake', ['Rocky peak', 'High mesa'], 'A lake is water; peaks and mesas are land.'),
    ('wf-11', 'Which pair names ONLY bodies of water?', 'Bay, creek', ['Hill, dune', 'Peak, road'], 'Bays and creeks are both water features.'),
    ('wf-12', 'Which feature usually holds salty water near beaches?', 'Big ocean', ['Tiny pond', 'Town well'], 'Oceans contain saltwater along natural coastlines.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:water-features')

# Practice (6 + 6)
prA_slots = places(6, 3, 2023)
prA_items = [
    ('play-lf-1', 'Land with water all around it is called:', 'Island', ['Stream', 'Inlet'], 'Islands are fully surrounded by water.'),
    ('play-lf-2', 'Land with water on three sides is called:', 'Peninsula', ['Mountain', 'Flat lake'], 'Peninsulas touch water on three sides.'),
    ('play-lf-3', 'Low land between two hills is called:', 'Valley', ['Harbor', 'Stream'], 'Valleys lie low between taller land.'),
    ('play-lf-4', 'Wide, mostly flat land is called:', 'Plain', ['Inlet', 'Ridge'], 'Plains are broad and mostly flat.'),
    ('play-lf-5', 'Tall, steep rocky land is called:', 'Mountain', ['Meadows', 'Lagoons'], 'Mountains rise steeply above hills.'),
    ('play-lf-6', 'Which one is natural, NOT built?', 'Desert', ['Bridge', 'Highway'], 'Deserts are natural landforms.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:landforms')

prB_slots = places(6, 3, 2024)
prB_items = [
    ('play-wf-1', 'Huge salty water across the globe is:', 'Ocean', ['Plains', 'Ridges'], 'Oceans are Earth’s huge saltwater bodies.'),
    ('play-wf-2', 'Flowing water heading to a lake is:', 'River', ['Hills', 'Peaks'], 'Rivers flow across the land.'),
    ('play-wf-3', 'Water with land on every side is:', 'Lake', ['Dunes', 'Capes'], 'Lakes are surrounded by land.'),
    ('play-wf-4', 'Which is smaller than a big lake?', 'Pond', ['Sea', 'Bay'], 'Ponds are smaller still-water pools.'),
    ('play-wf-5', 'Which holds salty ocean water?', 'Gulf', ['Peak', 'Hill'], 'Gulfs are ocean inlets.'),
    ('play-wf-6', 'Which pair shows water features?', 'Bay, creek', ['Hill, lane', 'Peak, road'], 'Bays and creeks are natural water features.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:water-features')

L.set_checks('landforms', 'water-features')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Trace a finger around a globe and compare blue water areas with brown or green land shapes.',
        'Ask: "Can you spot one piece of land surrounded by water (island) and one jutting out on three sides (peninsula)?"',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Calling Florida an island instead of a peninsula.',
            'coachingPrompt': 'Trace Florida’s top border with Alabama and Georgia—because land connects it on the north, Florida is a peninsula.',
        },
        {
            'misconception': 'Mixing up human-made features (roads, buildings) with natural physical features.',
            'coachingPrompt': 'Ask: "Did nature make this, or did people build it?" Only natural land and water shapes are physical features.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on landforms and 4 on water features. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on landforms and 3 on water features. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
