"""Grade 1 Social Studies M2-L01 (SS.1.G.1.2): Sunny's Trail Guide: Compass Rose, Directions, Title, and Map Key."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    2,
    1,
    "Sunny's Trail Guide: Compass Rose, Directions, Title, and Map Key",
    'g1.social-studies.g.map_and_globe_elements',
    'SS.1.G.1.2',
    [],
)

L.text(
    'goal',
    'g-world',
    'Sunny the Canyon Trail Ranger opens a big trail chart before setting off with a hiking pack. '
    'Special helpers printed on the chart—a title, a compass rose, cardinal directions, and a map key with symbols—'
    'let every explorer read the trail quickly! You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can identify the title, compass rose, cardinal directions, and map key (or legend) with symbols on maps and globes.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'If you have a paper map, park brochure, or globe nearby, point to its parts together.',
    ],
)
L.word('g-word1', 'Compass rose', 'A pointer star on a map or globe that shows the four main directions: north, south, east, and west.')
L.word('g-word2', 'Cardinal directions', 'The four main directions: north (N), south (S), east (E), and west (W).')
L.word('g-word3', 'Map key (legend)', 'A box that explains what each small picture or symbol on a map stands for.')
L.word('g-word4', 'Symbol', 'A small picture, shape, dot, or line on a map that stands for a real place or thing.')

L.text('teach', 't-head', 'The Parts of a Map or Globe')
L.text('teach', 't-1', '1. A map is a flat drawing of a place from above. A globe is a round model shaped like Earth.')
L.text('teach', 't-2', '2. The title tells you what place or topic the map or globe shows, such as "Pine Park Trail Map."')
L.text('teach', 't-3', '3. The compass rose shows the four cardinal directions: north (N), south (S), east (E), and west (W). North is opposite south; east is opposite west.')
L.text('teach', 't-4', '4. The map key (also called a legend) explains every symbol—such as a tiny pine tree for a forest, a blue wavy line for a river, or a tent for a camp.')

L.text('worked', 'w1-intro', 'Worked Example 1: Sunny sees a tiny blue tent picture next to a lake on a park map. Which map part tells what the tent stands for?')
L.step('w1-s1', 'A small picture standing for a real place is called a symbol.')
L.step('w1-s2', 'Look inside the map key (legend) to match the tent symbol to its words, such as "Campground."')

L.text('worked', 'w2-intro', 'Worked Example 2: The top of Sunny’s trail guide points north (N). Which cardinal direction is straight opposite north?')
L.step('w2-s1', 'On a standard compass rose, north sits at the top and south sits at the bottom.')
L.step('w2-s2', 'East is on the right and west is on the left, so south is directly opposite north.')

# Guided (3) — hints never leak right option label
L.one(
    'gp1',
    'Which part names the place a map shows, like "Cedar Park"?',
    ['The map title', 'The tiny tent', 'The east mark'],
    1,
    'The map title tells readers which place or topic the map covers.',
    'guided',
    hint='Think of the words at the very top of a storybook cover.',
)
L.one(
    'gp2',
    'Which helper on a globe shows north, south, east, and west?',
    ['A park banner', 'A compass rose', 'A legend scale'],
    2,
    'A compass rose shows the four main directions on a map or globe.',
    'guided',
    hint='Look for the star-shaped pointer with the letters N, S, E, and W.',
)
L.one(
    'gp3',
    'What is another common name for the box that explains map pictures?',
    ['Map frame', 'Map chart', 'Map legend'],
    3,
    'The box explaining map symbols is called either a map key or a legend.',
    'guided',
    hint='This word sounds like a name for an old story.',
)

# Independent (6)
L.one(
    'ip1',
    'Which part tells what a red star dot means on a town sheet?',
    ['The color sky', 'The map key box', 'The paper fold'],
    2,
    'A map key explains what dots, lines, and tiny pictures represent.',
    'independent',
)
L.one(
    'ip2',
    'On a trail chart, a small tree stands for a forest. What is the tree called?',
    ['A map border', 'A street name', 'A map symbol'],
    3,
    'A small picture standing for a real feature is a map symbol.',
    'independent',
)
L.one(
    'ip3',
    'Which list holds all four cardinal directions?',
    ['North, south, east, west', 'Up, down, near, far', 'Left, right, top, side'],
    1,
    'The four cardinal directions are north, south, east, and west.',
    'independent',
)
L.one(
    'ip4',
    'On a standard direction star, which letter sits opposite W?',
    ['The letter N', 'The letter S', 'The letter E'],
    3,
    'East (E) sits directly opposite west (W) on a compass rose.',
    'independent',
)
L.one(
    'ip5',
    'What shape is a globe that models planet Earth?',
    ['Flat square', 'Round ball', 'Long ribbon'],
    2,
    'A globe is a round ball model shaped like planet Earth.',
    'independent',
)
L.one(
    'ip6',
    'Why does a hiker read the heading at the top of a park sheet first?',
    ['To know what place is shown', 'To count every tiny pine tree', 'To fold the paper into squares'],
    1,
    'The title tells you which park or area the map shows.',
    'independent',
)

L.written(
    'ae1',
    'Name two parts found on a trail chart and tell a grown-up how each part helps a hiker find the way.',
    'Accept any two of: title (names the place/topic), compass rose (shows N/S/E/W), cardinal directions (guide which way to go), map key/legend (explains symbols), or symbols (stand for real things).',
    'The title tells me which trail I am reading. The map key tells me what the tent picture means.',
    'apply',
)
L.written(
    'ext1',
    'Draw a quick bedroom or classroom chart with one tiny picture symbol and write what that picture means in a small box in the corner.',
    'Check that the child draws at least one clear symbol and pairs it with its meaning inside a separate key/legend box.',
    'A blue square stands for my bed, and the box in the corner says "blue square = bed."',
    'extension',
)

# Pool A: map-elements (12)
pA_slots = places(12, 3, 2011)
pA_items = [
    ('me-01', 'Which element prints the name "Sunny River Park" across the top?', 'Map title bar', ['Blue tent pin', 'Map key legend'], 'A map title names the place or subject shown.'),
    ('me-02', 'Which box decodes every tiny icon printed on a park sheet?', 'Map key box', ['Title banner', 'Folded sheet'], 'The map key explains the meaning of each icon.'),
    ('me-03', 'Which small icon might stand for a picnic area in a legend?', 'Picnic table', ['Stormy cloud', 'Folded card'], 'A tiny picnic table icon clearly represents a picnic area.'),
    ('me-04', 'Where do you look when a yellow triangle appears on a trail?', 'The legend box', ['The title chart', 'The outer edges'], 'Check the key or legend to decode any unknown mark.'),
    ('me-05', 'Which term means a round model shaped like Earth?', 'Globe sphere', ['Paper chart', 'Large roadway'], 'A globe is a sphere model of Earth.'),
    ('me-06', 'How do flat paper charts differ from round Earth models?', 'Flat vs round', ['Loud vs soft', 'Tall vs longer'], 'Maps are flat while globes are round models of Earth.'),
    ('me-07', 'Which tiny sign on a map means "stands for something real"?', 'A symbol icon', ['A map corner', 'A paper clip'], 'Symbols represent real things like lakes, trails, and camps.'),
    ('me-08', 'Which part tells if a chart shows a zoo or a town?', 'Top heading', ['Tape edge', 'Dark page'], 'The title tells you the exact place covered by the chart.'),
    ('me-09', 'A legend pairs a wavy cyan mark with "river." What does that mark show?', 'Winding river', ['Hiking trail', 'Sunny picnic'], 'Following the key, the wavy cyan mark stands for a river.'),
    ('me-10', 'Which pair names the two words used for the symbol box?', 'Key or legend', ['Top or middle', 'Front or side'], 'Map key and legend both name the box explaining symbols.'),
    ('me-11', 'Which part would help a visitor spot a boat dock icon?', 'Symbol legend', ['Back page note', 'Outside border'], 'The key defines what the boat dock icon looks like.'),
    ('me-12', 'Why do maps use tiny pictures instead of long sentences?', 'Easy to read', ['Hides trails', 'Adds clutter'], 'Tiny symbols keep a map neat and easy to read quickly.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:map-elements')

# Pool B: directions-and-symbols (12)
pB_slots = places(12, 3, 2012)
pB_items = [
    ('ds-01', 'Which letter on a direction star stands for north?', 'Letter N', ['Letter S', 'Letter E'], 'N stands for north on a compass rose.'),
    ('ds-02', 'Which letter on a direction star stands for west?', 'Letter W', ['Letter E', 'Letter S'], 'W stands for west on a compass rose.'),
    ('ds-03', 'Which direction sits directly opposite south?', 'North way', ['East side', 'West path'], 'North and south are opposite cardinal directions.'),
    ('ds-04', 'Which direction sits directly opposite east?', 'West way', ['North up', 'South up'], 'East and west are opposite cardinal directions.'),
    ('ds-05', 'When a compass rose points N up, which way is S?', 'Down edge', ['Left side', 'Right end'], 'South sits opposite north at the bottom.'),
    ('ds-06', 'When a compass rose points N up, which way is E?', 'Right edge', ['Left border', 'Bottom line'], 'East sits on the right side when north faces up.'),
    ('ds-07', 'When a compass rose points N up, which way is W?', 'Left edge', ['Right way', 'Top point'], 'West sits on the left side when north faces up.'),
    ('ds-08', 'In a park key, a brown line means dirt path. What is a park pond?', 'Blue oval', ['Red cross', 'Black dot'], 'Water features are usually shown as blue shapes.'),
    ('ds-09', 'A ranger walks from camp toward the top arrow labeled N. Which way?', 'Going north', ['Going south', 'Going right'], 'Moving toward the N arrow means walking north.'),
    ('ds-10', 'A key shows H = health room. What does a box marked H mean?', 'Care clinic', ['Harbor dock', 'Horse barn'], 'Read the letter directly against the map key.'),
    ('ds-11', 'Which pointer helps you find directions on a round globe too?', 'Compass star', ['Paper binder', 'Marker label'], 'Globes use compass directions just like flat maps.'),
    ('ds-12', 'How many main cardinal directions are on a compass rose?', 'Four ways', ['Two paths', 'Six turns'], 'There are four cardinal directions: N, S, E, and W.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:directions-and-symbols')

# Practice (6 + 6)
prA_slots = places(6, 3, 2013)
prA_items = [
    ('play-me-1', 'Which helper names the whole park shown on a sheet?', 'Title bar', ['Fold line', 'Tiny clip'], 'The title names the place shown.'),
    ('play-me-2', 'Where do you decode a tiny bridge drawing?', 'Map legend', ['Page edge', 'Blue strip'], 'The legend explains map drawings.'),
    ('play-me-3', 'What is a tiny star standing for a town hall?', 'Map icon', ['Card top', 'Box edge'], 'A tiny icon for a real place is a symbol.'),
    ('play-me-4', 'What shape models the whole planet Earth?', 'Round ball', ['Flat card', 'Long strip'], 'A globe is a round model of Earth.'),
    ('play-me-5', 'If a key says star = capital, what is a star dot?', 'Capital', ['Big bay', 'Dry pit'], 'Follow the key to decode the star dot.'),
    ('play-me-6', 'Which word pairs with key for the symbol box?', 'Legend', ['Margin', 'Corner'], 'A map key is also called a legend.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:map-elements')

prB_slots = places(6, 3, 2014)
prB_items = [
    ('play-ds-1', 'Which letter stands for south on a star?', 'Letter S', ['Letter N', 'Letter W'], 'S stands for south.'),
    ('play-ds-2', 'Which letter stands for east on a star?', 'Letter E', ['Letter N', 'Letter S'], 'E stands for east.'),
    ('play-ds-3', 'Which direction is opposite east?', 'West side', ['North top', 'South end'], 'West is opposite east.'),
    ('play-ds-4', 'With N at the top, which way is south?', 'Bottom', ['Corner', 'Middle'], 'South sits opposite north at the bottom.'),
    ('play-ds-5', 'With N at the top, which way is east?', 'Right', ['Above', 'Under'], 'East sits to the right when north is up.'),
    ('play-ds-6', 'Which word group names the cardinal ways?', 'N, S, E, W', ['Up, in, on', 'Red, green'], 'Cardinal directions are north, south, east, west.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:directions-and-symbols')

L.set_checks('map-elements', 'directions-and-symbols')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Place any simple park flyer map beside a ball or globe and ask: "How are these two alike, and how do we tell what the tiny pictures mean?"',
        'Point to the title, compass rose, and key/legend one at a time before reading the story.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking "north" always means "up in the sky" instead of a direction along the ground.',
            'coachingPrompt': 'Say: On a flat map, north usually points toward the top edge of the page, while outdoors north points across the land toward the North Pole.',
        },
        {
            'misconception': 'Guessing what a map picture means without checking the legend.',
            'coachingPrompt': 'Practice finger-tracing from the picture on the map straight over to the matching picture inside the key.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on map/globe elements and 4 on cardinal directions and symbols. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on map/globe elements and 3 on directions and symbols. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
