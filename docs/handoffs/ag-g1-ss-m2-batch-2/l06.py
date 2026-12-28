"""Grade 1 Social Studies M2-L06 (SS.1.G.1.6): Weather, Land, and Daily Life: How Our Environment Shapes Community."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    6,
    'Weather, Land, and Daily Life: How Our Environment Shapes Community',
    'g1.social-studies.g.environment_and_community_life',
    'SS.1.G.1.6',
    ['SS.1.G.1.4', 'SS.1.G.1.5'],
)

L.text(
    'goal',
    'g-world',
    'Sunny packs very different gear for a breezy Florida beach morning than a hiker packs for a snowy mountain trail! '
    'Where a community sits—its weather, land, and nearby water—shapes what people wear, build, play, and do for work. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can describe how location, weather, and the physical environment affect daily life in a community.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Notice outside your window today: what does the weather make you wear or choose to do?',
    ],
)
L.word('g-word1', 'Environment', 'The natural surroundings of a place, including its land, water, weather, and plants.')
L.word('g-word2', 'Adapt', 'Changing how you dress, build, or live so it fits the environment around you.')
L.word('g-word3', 'Coastal community', 'A town or neighborhood located right beside an ocean, gulf, or sea.')

L.text('teach', 't-head', 'How Places Shape the Way People Live')
L.text('teach', 't-1', '1. Weather changes clothing and plans: sunny hot afternoons call for hats, sunscreen, and cool shirts; rainy days call for umbrellas and indoor games; cold snowy places call for heavy coats and boots.')
L.text('teach', 't-2', '2. Homes adapt to the environment: in warm Florida, people use window screens, fans, shade porches, and air conditioning, and some beach houses stand on tall posts (stilts) above high water. In snowy regions, steep roofs let heavy snow slide off.')
L.text('teach', 't-3', '3. Land and water shape jobs and fun: near oceans or gulfs, people fish, guide boats, and protect beaches; on flat sunny farms, people grow citrus oranges, strawberries, and vegetables; near snowy peaks, people plow snow and ski.')

L.text('worked', 'w1-intro', 'Worked Example 1: A coastal town sits right beside the warm Atlantic Ocean. Which jobs fit that environment best?')
L.step('w1-s1', 'Notice the water right next to the town: an ocean!')
L.step('w1-s2', 'Fishing, lifeguarding, and boat guiding all depend on ocean water.')

L.text('worked', 'w2-intro', 'Worked Example 2: Why do some homes near flat sandy Florida beaches sit on tall wooden stilts?')
L.step('w2-s1', 'Storms can push high salty water across low sandy shores.')
L.step('w2-s2', 'Raising a house on stilts keeps living rooms safer above rising water.')

# Guided (3)
L.one(
    'gp1',
    'Which outfit best fits a hot, sunny summer afternoon in Florida?',
    ['Heavy wool parka', 'Light shirt and hat', 'Thick snow mittens'],
    2,
    'Light shirts and sun hats help people stay cool and shaded in hot sun.',
    'guided',
    hint='Pick clothing that keeps you cool and blocks bright sunshine.',
)
L.one(
    'gp2',
    'A town sits beside wide, flat warm farmland. What work fits there well?',
    ['Citrus fruit farming', 'Ice sled guiding', 'Snowplow driving'],
    1,
    'Warm flat soil with sunshine is ideal for growing crops like oranges and berries.',
    'guided',
    hint='Think of food that grows on sunny trees and vines.',
)
L.one(
    'gp3',
    'Why do snowy northern homes often have steeply slanted roofs?',
    ['To hold big pools', 'To catch hot sand', 'To slide snow off'],
    3,
    'Slanted roofs let heavy snow slide safely down instead of piling on top.',
    'guided',
    hint='Ask what happens to heavy white flakes sitting on a flat roof.',
)

# Independent (6)
L.one(
    'ip1',
    'Why do Florida porches often have window screens around them?',
    ['To keep bugs out', 'To block sunlight', 'To trap snowdrifts'],
    1,
    'Screens let fresh warm breezes flow inside while keeping bugs outdoors.',
    'independent',
)
L.one(
    'ip2',
    'A heavy afternoon thunderstorm rolls in. What is a smart change?',
    ['Swim farther out', 'Move play indoors', 'Climb a tall tree'],
    2,
    'Moving indoors keeps everyone safe during lightning and heavy rain.',
    'independent',
)
L.one(
    'ip3',
    'Which outdoor activity fits a calm coastal beach town best?',
    ['Downhill snow ski', 'Kayaking and swimming', 'Ice skating outdoors'],
    2,
    'Warm water coastlines support kayaking, swimming, and beachcombing.',
    'independent',
)
L.one(
    'ip4',
    'What does it mean when a community adapts to its weather?',
    ['Moves the ocean', 'Stops every cloud', 'Adjusts daily life'],
    3,
    'Adapting means adjusting clothing, homes, and habits to match the environment.',
    'independent',
)
L.one(
    'ip5',
    'Which job is common beside a big harbor or gulf coast?',
    ['Boat harbor guide', 'Desert camel trek', 'Glacier ice tester'],
    1,
    'Harbors and coasts rely on boat guides, fishers, and dock workers.',
    'independent',
)
L.one(
    'ip6',
    'Why might families in storm zones keep flashlights and water ready?',
    ['To freeze oranges', 'To stay safe ready', 'To skip brushing'],
    2,
    'Preparing simple emergency supplies helps families stay safe if power goes out.',
    'independent',
)

L.written(
    'ae1',
    'Tell a grown-up two ways your weather or nearby land shapes what you wear, eat, build, or play outdoors. (Keep your real address private.)',
    'Verify two concrete connections between environment (heat, rain, sun, flat land, coast, hills) and daily life (clothes, homes, games, foods, jobs), with zero real personal address details.',
    'When it is very hot and sunny I wear a sun hat and drink extra water. When it rains we play board games inside.',
    'apply',
)
L.written(
    'ext1',
    'Compare a warm coastal Florida town with a snowy mountain town. Name one clothing change and one house change between them.',
    'Accept any accurate contrast (e.g., sun hat/shorts vs heavy coat/boots; screened porch/stilts vs steep roof/fireplace/insulation).',
    'Beach town: sun hat and porch screens. Mountain town: winter coat and steep roof for snow.',
    'extension',
)

# Pool A: weather-and-daily-life (12)
pA_slots = places(12, 3, 2061)
pA_items = [
    ('wl-01', 'Which gear helps best during a sudden afternoon rain shower?', 'An umbrella', ['Wool mittens', 'Snow goggles'], 'Umbrellas keep you dry when rain falls.'),
    ('wl-02', 'Sunny days feel very hot outside. What keeps you safe in play?', 'Shade and water', ['Heavy fur coat', 'Wool ski mask'], 'Shade and water prevent overheating in hot sun.'),
    ('wl-03', 'Which clothing fits chilly snowy mornings in the north?', 'Warm winter coat', ['Thin tank top', 'Beach sandals'], 'Coats trap warmth in freezing weather.'),
    ('wl-04', 'Which house part helps cool warm Florida rooms naturally?', 'Porch fan breeze', ['Thick snow wall', 'Ice block roof'], 'Fans and shaded porches help keep homes cool.'),
    ('wl-05', 'When thunder booms outside, where should recess move?', 'Indoors safe', ['Tall oak tree', 'Open pool deck'], 'Lightning safety means moving inside a building.'),
    ('wl-06', 'Why do some beach houses stand lifted on tall posts?', 'Avoid floodwater', ['Catch snowflakes', 'Block the sun'], 'Stilts lift living spaces above coastal storm water.'),
    ('wl-07', 'Which roof shape sheds heavy winter snow safely?', 'Steep slanted', ['Deep bowl flat', 'Open grass top'], 'Steep roofs let heavy snow slide cleanly off.'),
    ('wl-08', 'Which word names changing daily life to match local weather?', 'Adapting well', ['Hiding clouds', 'Erasing trees'], 'People adapt clothing, homes, and plans to their weather.'),
    ('wl-09', 'Why do families keep spare water bottles before big storms?', 'Storm readiness', ['Daily playtime', 'Sidewalk chalk'], 'Extra water prepares homes if pipes stop during storms.'),
    ('wl-10', 'What helps kids keep sunny rays out of their eyes outside?', 'Brimmed cap', ['Rain boots', 'Fleece scarf'], 'A brimmed hat shades eyes and face from strong sun.'),
    ('wl-11', 'Which change happens when winter brings freezing wind?', 'Wear warm layers', ['Swim in ponds', 'Pack sun umbrellas'], 'Extra layers keep body heat inside during cold wind.'),
    ('wl-12', 'How does cool dry morning weather change outdoor plans?', 'Good hike day', ['Build an igloo', 'Shovel snow'], 'Mild comfortable weather invites walking and park play.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:weather-and-daily-life')

# Pool B: land-water-and-jobs (12)
pB_slots = places(12, 3, 2062)
pB_items = [
    ('lj-01', 'Which job fits best inside a sunny seaside town?', 'Boat captain', ['Snow clearer', 'Ski patrol'], 'Coastal towns rely on boating and water jobs.'),
    ('lj-02', 'Which crop grows well on warm flat Florida farmland?', 'Sweet oranges', ['Ice lichens', 'Arctic moss'], 'Warm sunny climates help citrus trees thrive.'),
    ('lj-03', 'Which worker protects swimmers along sandy ocean shores?', 'Beach guard', ['Ridge climber', 'Subway driver'], 'Lifeguards watch coastal swimmers closely.'),
    ('lj-04', 'Which job fits a snowy mountain ski village best?', 'Lift helper', ['Coral diver', 'Palm trimmer'], 'Snowy mountains need ski lifts and trail crews.'),
    ('lj-05', 'Which outdoor fun fits a wide calm freshwater lake?', 'Paddle boat', ['Downhill ski', 'Cactus hike'], 'Calm lakes are great for paddling and fishing.'),
    ('lj-06', 'Which spot draws tourists looking for warm sandy waves?', 'Ocean shore', ['Dry canyon', 'Frozen bog'], 'Warm coasts attract beach visitors.'),
    ('lj-07', 'Which land shape helps farmers drive tractors straight?', 'Flat plains', ['Steep cliffs', 'Deep reefs'], 'Flat plains make planting and harvesting easier.'),
    ('lj-08', 'Which product often comes from ocean-side fishing towns?', 'Fresh seafood', ['Pine snowballs', 'Desert rocks'], 'Coastal fishers bring fresh seafood to markets.'),
    ('lj-09', 'Why do river towns often build sturdy bridges across water?', 'Cross cleanly', ['Melt tall ice', 'Dry the river'], 'Bridges connect neighborhoods separated by a river.'),
    ('lj-10', 'Which outdoor fun suits wooded shady hills best?', 'Nature hike', ['Reef dive', 'Surf wave'], 'Wooded hills provide trails for walking and nature hikes.'),
    ('lj-11', 'What shapes what jobs grow in a community?', 'Land and sea', ['Color of pen', 'Book covers'], 'Local land, water, and climate shape community jobs.'),
    ('lj-12', 'Which town sits RIGHT beside salty ocean waves?', 'Coast town', ['Mountain top', 'Inland ranch'], 'Coastal communities border an ocean, gulf, or sea.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:land-water-and-jobs')

# Practice (6 + 6)
prA_slots = places(6, 3, 2063)
prA_items = [
    ('play-wl-1', 'Best gear in falling rain:', 'Raincoat', ['Swimsuit', 'Wool cap'], 'Raincoats keep you dry.'),
    ('play-wl-2', 'Best pick in bright hot sun:', 'Drink water', ['Thick boots', 'Heavy scarf'], 'Water keeps you cool and safe.'),
    ('play-wl-3', 'Houses on beach posts avoid:', 'High water', ['Soft sand', 'Blue sky'], 'Stilts protect from storm water.'),
    ('play-wl-4', 'Steep roofs in winter shed:', 'Heavy snow', ['Bright sun', 'Mild wind'], 'Snow slides off steep roofs.'),
    ('play-wl-5', 'When thunder rolls, go:', 'Inside', ['On lake', 'In tree'], 'Stay indoors during lightning.'),
    ('play-wl-6', 'Fitting life to weather is:', 'Adapting', ['Freezing', 'Floating'], 'Adapting matches habits to place.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:weather-and-daily-life')

prB_slots = places(6, 3, 2064)
prB_items = [
    ('play-lj-1', 'Job beside a salty coast:', 'Fishing', ['Skiing', 'Plowing'], 'Coasts support fishing and boats.'),
    ('play-lj-2', 'Grows well in sunny Florida:', 'Oranges', ['Glacier', 'Icebergs'], 'Florida grows citrus fruits.'),
    ('play-lj-3', 'Best land for wide farms:', 'Plains', ['Cliffs', 'Peaks'], 'Flat plains suit farming.'),
    ('play-lj-4', 'Fun activity in snowy peaks:', 'Sledding', ['Surfing', 'Snorkel'], 'Snowy hills support sledding.'),
    ('play-lj-5', 'Crosses over a wide river:', 'Bridge', ['Gloves', 'Porches'], 'Bridges link riverbanks.'),
    ('play-lj-6', 'Town right next to the sea:', 'Coastal', ['Woodland', 'Prairie'], 'Coastal towns sit beside oceans.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:land-water-and-jobs')

L.set_checks('weather-and-daily-life', 'land-water-and-jobs')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Look outside together and check today’s temperature or sky. Ask: "How did today’s weather decide what you put on this morning?"',
        'Contrast two pictures or memories (a warm sunny beach vs a snowy mountain) to show how land and water shape jobs and homes.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking all towns across the country share the same weather, clothes, and jobs.',
            'coachingPrompt': 'Ask: "Would a beach lifeguard work in a mountain snow town? What job fits each place?"',
        },
        {
            'misconception': 'Worrying when storms are mentioned.',
            'coachingPrompt': 'Keep storm readiness calm and empowering—flashlights, water, and going indoors keep families safe.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on weather & daily life and 4 on land, water & jobs. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on weather & daily life and 3 on land, water & jobs. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed explanation mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Environment & daily life talk (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Connections to talk through again',
        'steps': [
            'Ask your child to name one weather pattern or land/water feature (without sharing private address details).',
            'Have them explain how it shapes clothing, homes, outdoor play, OR jobs.',
            'Prompt them to contrast one warm-coastal example with one snowy-mountain example.',
        ],
        'checklist': [
            {
                'skill': 'Weather & home/clothing links',
                'lookFor': 'Explains clearly how weather guides clothing, shelter, or safety choices.',
            },
            {
                'skill': 'Land/water & jobs links',
                'lookFor': 'Connects a natural feature (coast, flat farm, snowy hill) to fitting work or activities.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
