"""Grade 1 Social Studies M2-L05 (SS.1.G.1.3): Draw Your Own Trail Map: Directions and Map Symbols."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    5,
    'Draw Your Own Trail Map: Directions and Map Symbols',
    'g1.social-studies.g.construct_basic_map',
    'SS.1.G.1.3',
    ['SS.1.G.1.2'],
)

L.text(
    'goal',
    'g-world',
    'Now it is your turn to be the mapmaker! Sunny spreads out a blank trail sheet, grabs colored pencils, '
    'and sketches a pretend canyon park from straight above—like a bird gliding overhead. '
    'Today you will learn how to build a basic map with key parts. You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can construct a basic map using a title, compass rose with cardinal directions, simple symbols, and a matching map key.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Keep a blank sheet of paper and two or three crayons or pencils handy for the drawing mission.',
    ],
)
L.word('g-word1', 'Bird’s-eye view', 'Drawing a place as it looks from straight above, like a bird looking down.')
L.word('g-word2', 'Mapmaker', 'A person who plans and draws maps so others can find places.')
L.word('g-word3', 'Consistent symbol', 'Using the exact same picture or color on the map AND inside the map key.')

L.text('teach', 't-head', 'Four Steps to Draw a Clear Map')
L.text('teach', 't-1', '1. Pick a clear bird’s-eye view and write a short title at the top—such as "Sunny’s Pretend Meadow."')
L.text('teach', 't-2', '2. Draw a compass rose in a corner and label N, S, E, and W so readers know which way is north.')
L.text('teach', 't-3', '3. Draw simple shapes or symbols (like a green circle for a tree, a blue square for a pond, or a dotted line for a path) instead of crowded words.')
L.text('teach', 't-4', '4. Copy EVERY symbol into a map key box in the corner and label each one clearly—making sure the color and shape match!')

L.text('worked', 'w1-intro', 'Worked Example 1: Maya draws a red star on her park map for a water fountain, then puts a blue circle in her key labeled "Water." What needs fixing?')
L.step('w1-s1', 'The shape AND color on the map do not match the shape inside the key.')
L.step('w1-s2', 'Readers could get confused! Change the key so BOTH show a red star for "Water."')

L.text('worked', 'w2-intro', 'Worked Example 2: Which viewpoint works best when drawing a map of a pretend playground?')
L.step('w2-s1', 'A side view hides things sitting behind the slide.')
L.step('w2-s2', 'A bird’s-eye view from straight above shows every swing, slide, and path cleanly.')

# Guided (3)
L.one(
    'gp1',
    'Which view shows every bench and path on a park drawing without hiding items?',
    ['Bird’s-eye view', 'Ground worm view', 'Closed eye view'],
    1,
    'Drawing from straight above (bird’s-eye view) reveals the layout of every item.',
    'guided',
    hint='Think of how a hawk sees the park from high in the sky.',
)
L.one(
    'gp2',
    'Sam draws a green triangle for a pine tree. What belongs inside his key?',
    ['A red letter X', 'Same green shape', 'A purple squiggle'],
    2,
    'Every symbol inside the map key must match the symbol on the map.',
    'guided',
    hint='Keep the exact same color and form in both places.',
)
L.one(
    'gp3',
    'After drawing the title and symbols, which corner helper shows N, S, E, W?',
    ['A ruler stick', 'A price label', 'A compass rose'],
    3,
    'A compass rose labels the cardinal directions on your map.',
    'guided',
    hint='Pick the star pointer that tells hikers which way to walk.',
)

# Independent (6)
L.one(
    'ip1',
    'What should a mapmaker write across the top of a finished drawing?',
    ['A lunch menu', 'A clear title', 'A shoe number'],
    2,
    'A clear title tells readers what place the drawing shows.',
    'independent',
)
L.one(
    'ip2',
    'Where is the pond on a map if north faces up and the pond sits left of camp?',
    ['West of camp', 'East of camp', 'North of camp'],
    1,
    'When north points up, the left side is west.',
    'independent',
)
L.one(
    'ip3',
    'Why do mapmakers use small simple icons instead of tiny sentences?',
    ['Saves paper fold', 'Keeps map clear', 'Hides the grass'],
    2,
    'Simple icons keep a map neat and easy to scan quickly.',
    'independent',
)
L.one(
    'ip4',
    'Which set includes ALL four essentials for a basic hand-drawn map?',
    ['Title, key, star, icons', 'Tape, glue, song, cap', 'Ink, ribbon, coin, lid'],
    1,
    'A basic map needs a title, key/legend, compass rose (direction star), and symbols.',
    'independent',
)
L.one(
    'ip5',
    'Lee puts a bench icon on the grass but forgets to explain it in the key. What happens?',
    ['Keys grow taller', 'Trees move east', 'Readers feel lost'],
    3,
    'Without a matching legend entry, readers may not know what the icon represents.',
    'independent',
)
L.one(
    'ip6',
    'On a trail sketch with N at the top, walking straight down moves which way?',
    ['Headed north', 'Headed south', 'Headed east'],
    2,
    'Straight down opposite north points south.',
    'independent',
)

L.written(
    'ae1',
    'Draw a basic map of a pretend park or trail on plain paper. Include a title, a compass rose (N, S, E, W), at least three simple symbols, and a matching map key. (Do NOT include your real home address or street.)',
    'Verify all four elements: clear title, compass rose with N/S/E/W, 3+ simple symbols in bird’s-eye view, and a key matching the exact shapes/colors. Fictional park only.',
    'My map is titled "Oak Loop Trail" with N/S/E/W, a tree, pond, and tent icons matching my legend.',
    'apply',
)
L.written(
    'ext1',
    'Ask a grown-up to put one finger on your drawn pond and trace a path to your tent. Tell which cardinal direction (N, S, E, or W) the finger traveled.',
    'Confirm the child uses the compass rose drawn on their own map to name the correct direction.',
    'To go from the pond to the tent on my map, you walk east.',
    'extension',
)

# Pool A: map-building-steps (12)
pA_slots = places(12, 3, 2051)
pA_items = [
    ('mb-01', 'Which view lets you show a whole yard cleanly from above?', 'Top-down view', ['Sidewalk view', 'Under-log view'], 'Bird’s-eye top-down views show every object clearly.'),
    ('mb-02', 'What belongs first across the top edge of a new trail sketch?', 'Clear title', ['A lunch note', 'Tiny coin'], 'The title tells readers what place is mapped.'),
    ('mb-03', 'Which drawing belongs in one corner to show directions?', 'Compass rose', ['Flower garden', 'Pencil holder'], 'A compass rose labels north, south, east, and west.'),
    ('mb-04', 'Which four letters must go on a standard direction star?', 'N, S, E, W', ['A, B, C, D', 'L, R, U, D'], 'Use N, S, E, and W for cardinal directions.'),
    ('mb-05', 'Where do you explain what every color or shape means?', 'Map key box', ['Page borders', 'Desk drawer'], 'The map key or legend defines every symbol.'),
    ('mb-06', 'Which symbol choice works best for a small trail map?', 'Simple shape', ['Long sentence', 'Tiny story'], 'Simple shapes stay neat and readable.'),
    ('mb-07', 'If your drawing adds a bridge icon, what else should you update?', 'The legend', ['Borders', 'Corners'], 'Every new map symbol needs a matching key entry.'),
    ('mb-08', 'Which shape keeps things simple for a pretend tent icon?', 'Neat triangle', ['Six long notes', 'A blank folder'], 'A small neat triangle is easy to spot and draw.'),
    ('mb-09', 'Why should a map avoid drawing your real street address?', 'Privacy rule', ['Paper crinkle', 'Marker faded'], 'Use fictional parks and trails to protect privacy.'),
    ('mb-10', 'What helps a friend know which edge of your paper is north?', 'Label letter N', ['Color the border', 'Fold one corner'], 'An N arrow on the compass rose marks north clearly.'),
    ('mb-11', 'When sketching a pond beside swings, keep shapes what?', 'Easy to tell', ['All identical', 'Super tiny'], 'Distinct shapes make symbols quick to tell apart.'),
    ('mb-12', 'Which step finishes a neat hand-drawn park sheet?', 'Check key match', ['Erase the title', 'Tear the edge'], 'Double-check every icon on the map matches the key.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:map-building-steps')

# Pool B: using-your-symbols (12)
pB_slots = places(12, 3, 2052)
pB_items = [
    ('us-01', 'A blue square in a key says "Pond." How should you mark a pond?', 'Same blue box', ['Green oval', 'Brown star'], 'Keep the color and shape identical between key and map.'),
    ('us-02', 'Your key shows a brown dash = trail. What does that dash mean?', 'Hiking path', ['Tall tree', 'Cold well'], 'Follow the key entry directly.'),
    ('us-03', 'Your map has a purple dot, yet no purple dot sits in the key. Fix:', 'Add to legend', ['Wait', 'Skip'], 'Add every map symbol to the legend so readers understand it.'),
    ('us-04', 'With N at top, camp sits right of a pond. Camp is which way?', 'East side', ['Leftward', 'Southward'], 'Right corresponds to east when north points up.'),
    ('us-05', 'With N at top, a bridge sits above camp. Bridge is which way?', 'Northward', ['Southward', 'West side'], 'Upward toward N points north.'),
    ('us-06', 'With N at top, a hill sits below a tent. Hill is which way?', 'Southward', ['Northward', 'East side'], 'Downward opposite N points south.'),
    ('us-07', 'With N at top, a gate sits left of a bench. Gate is which way?', 'To the west', ['To the east', 'To the back'], 'Left corresponds to west when north points up.'),
    ('us-08', 'Which mistake makes a hand-drawn key hard to read?', 'Mixed colors', ['Neat word tags', 'Clear map boxes'], 'Changing colors between map and key confuses readers.'),
    ('us-09', 'You reuse a black dot for both trees AND rocks. What happens?', 'Readers confuse', ['Paper grows big', 'Stars turn gold'], 'Each different thing should have its own symbol.'),
    ('us-10', 'What helps tell a road from a creek on a crayon map?', 'Two hues', ['One hue', 'No marks'], 'Different colors or line styles keep features distinct.'),
    ('us-11', 'A friend wants to trace from camp toward E. Which arrow matches?', 'Right side', ['North arrow', 'South arrow'], 'E points right when N points upward.'),
    ('us-12', 'Which clue proves a sketch is ready for a trail helper?', 'All keys match', ['Missing compass', 'No title line'], 'A title, compass rose, and matching key complete a basic map.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:using-your-symbols')

# Practice (6 + 6)
prA_slots = places(6, 3, 2053)
prA_items = [
    ('play-mb-1', 'Best view for drawing a park:', 'Top-down', ['Worm-eye', 'Sidewalk'], 'Bird’s-eye view shows layout clearly.'),
    ('play-mb-2', 'Written across the top edge:', 'Map title', ['Lunch bag', 'Coin date'], 'Titles name the place shown.'),
    ('play-mb-3', 'Corner pointer for N, S, E, W:', 'Compass', ['Sticker', 'Eraser'], 'A compass rose shows directions.'),
    ('play-mb-4', 'Box explaining all drawings:', 'Key box', ['Top rim', 'Back tab'], 'The key defines every symbol.'),
    ('play-mb-5', 'Keep pretend park icons:', 'Simple', ['Hidden', 'Blurry'], 'Simple icons read cleanly.'),
    ('play-mb-6', 'Always leave off public maps:', 'Address', ['Legends', 'Borders'], 'Keep real addresses private.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:map-building-steps')

prB_slots = places(6, 3, 2054)
prB_items = [
    ('play-us-1', 'Key says red X = camp. Draw:', 'Red X', ['Blue O', 'Red T'], 'Match both color and shape.'),
    ('play-us-2', 'Right side when N faces up:', 'East', ['West', 'Down'], 'East is right when north is up.'),
    ('play-us-3', 'Left side when N faces up:', 'West', ['East', 'High'], 'West is left when north is up.'),
    ('play-us-4', 'Top edge when N faces up:', 'North', ['South', 'Right'], 'North is up on standard maps.'),
    ('play-us-5', 'Bottom edge when N faces up:', 'South', ['North', 'Below'], 'South is down opposite north.'),
    ('play-us-6', 'Use different icons for:', 'Each item', ['Same item', 'One shape'], 'Distinct symbols prevent mix-ups.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:using-your-symbols')

L.set_checks('map-building-steps', 'using-your-symbols')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Offer blank paper and two or three crayons. Ask: "If a bird flew over a pretend park, what shapes would it see from above?"',
        'Draw a simple title box and compass rose together before your child adds icons.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Drawing buildings sideways like a storybook picture instead of from above.',
            'coachingPrompt': 'Pretend to look down from a drone or bird—draw tops of tents, circles for trees, and lines for paths.',
        },
        {
            'misconception': 'Using one color on the map and a different color in the key.',
            'coachingPrompt': 'Touch each icon on the map and verify the exact same shape and color sits inside the key.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on map-building steps and 4 on using symbols/directions. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on map-building steps and 3 on using symbols/directions. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the hands-on drawing mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Draw a fictional trail map (hands-on)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Map parts to polish',
        'steps': [
            'Keep the map fictional (park, trail, or pretend island—no real home address or street).',
            'Have your child include a title, compass rose labeled N/S/E/W, 3+ simple symbols, and a matching key.',
            'Ask your child to guide a finger between two landmarks using one cardinal direction.',
        ],
        'checklist': [
            {
                'skill': 'Key map elements',
                'lookFor': 'Title, compass rose (N/S/E/W), and key box are all present and legible.',
            },
            {
                'skill': 'Consistent symbols & direction',
                'lookFor': 'Each symbol on the map matches the key shape/color, and the child names a correct cardinal direction between two spots.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
