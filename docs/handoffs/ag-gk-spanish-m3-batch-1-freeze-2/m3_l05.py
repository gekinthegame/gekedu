"""Kindergarten Spanish M3-L05 (WL.K12.NM.5.6): Draw First: Sharing an Idea with Pictures."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    3,
    5,
    'Draw First: Sharing an Idea with Pictures',
    'gk.spanish.nm.k_draw_ideas',
    'WL.K12.NM.5.6',
    [],
)

L.text(
    'goal',
    'g-world',
    'Pip pulls out crayons and a blank sheet before sharing a Spanish idea! Drawing first is called pre-writing—'
    'you do NOT have to write long sentences yet! Your picture holds your big idea so you can point and say your Spanish word clearly. '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can draw simple pictures to plan and share a Spanish word or greeting idea before writing.',
)
L.items(
    'goal',
    'g-before',
    [
        'Grab plain paper and 2–3 crayons or a pencil.',
        'Pick one Spanish topic you love: an animal, a color, a fruit, or a friendly greeting!',
    ],
)
L.word('g-word1', 'Dibujar [dee-boo-HAR]', 'To draw! (Spanish j sounds like soft h!)')
L.word('g-word2', 'Idea [ee-DEH-ah]', 'A thought or picture in your mind that you want to share.')
L.word('g-word3', 'Pre-writing', 'Planning your idea by drawing or talking BEFORE writing words or sentences.')
L.word('g-word4', 'Etiqueta [eh-tee-KEH-tah]', 'A simple label word (a grown-up can write it under your drawing if you like!).')

L.text('teach', 't-head', 'Draw First, Share Your Word!')
L.text('teach', 't-1', '1. Pick ONE clear idea: Maybe "rana verde" (green frog), "manzana roja" (red apple), or "¡Hola!" (two friends waving).')
L.text('teach', 't-2', '2. Draw the matching picture: Give your picture details that fit! If your topic is "hace sol," draw a bright yellow sun—NOT rain clouds.')
L.text('teach', 't-3', '3. Point and say it aloud! Tell your grown-up the Spanish word your picture shows. Your grown-up can jot the label beside it (optional).')
L.text('teach', 't-4', '4. Remember: Kindergarten pre-writing celebrates IDEAS and matching pictures—fancy spelling is NOT expected!')

L.text('worked', 'w1-intro', 'Worked Example 1: You want to plan a Spanish picture card for "gato amarillo" (yellow cat). What should you draw?')
L.step('w1-s1', 'Gato means cat, and amarillo means yellow.')
L.step('w1-s2', 'Draw a friendly yellow cat—your picture matches both clue words!')

L.text('worked', 'w2-intro', 'Worked Example 2: A child draws a gray cloud and raindrops to match "hace sol." Does the drawing fit the task?')
L.step('w2-s1', 'Hace sol means sunny, while rain clouds match "llueve."')
L.step('w2-s2', 'Draw a bright sun instead so the picture matches the topic!')

# Guided (3)
L.one(
    'gp1',
    'What is drawing pictures to plan an idea called?',
    ['Pre-writing', 'Running fast', 'Tidying beds'],
    1,
    'Pre-writing plans ideas using pictures or talking before writing.',
    'guided',
    hint='Pick the planning step that happens before writing sentences.',
)
L.one(
    'gp2',
    'Which drawing best matches the Spanish idea "perro"?',
    ['A red apple', 'A friendly dog', 'A blue clock'],
    2,
    'Perro means dog, so drawing a dog matches the idea.',
    'guided',
    hint='Remember which pet barks happily.',
)
L.one(
    'gp3',
    'Which Spanish verb means "to draw"?',
    ['Para', 'Salta', 'Dibujar'],
    3,
    'Dibujar [dee-boo-HAR] means to draw.',
    'guided',
    hint='Think of picking up crayons and starting with D.',
)

# Independent (6)
L.one(
    'ip1',
    'You want to plan a card for "llueve" (it is raining). What fits best?',
    ['Rain and cloud', 'Sunny beach hat', 'Birthday candle'],
    1,
    'Raindrops and clouds match llueve.',
    'independent',
)
L.one(
    'ip2',
    'Which drawing matches "manzana roja"?',
    ['Blue circle', 'Red apple', 'Green chair'],
    2,
    'Manzana roja means red apple.',
    'independent',
)
L.one(
    'ip3',
    'Do Kindergarten pre-writers have to spell whole sentences alone?',
    ['Yes, ten pages', 'No, never draw', 'No, draw first'],
    3,
    'Drawing pictures is a complete, joyful pre-writing step in Kindergarten.',
    'independent',
)
L.one(
    'ip4',
    'What helps a picture card teach "¡Adiós!" clearly?',
    ['Waving goodbye', 'Sleeping in bed', 'Eating warm soup'],
    1,
    'A waving friend clarifies saying goodbye.',
    'independent',
)
L.one(
    'ip5',
    'How does "j" sound inside "dibujar"?',
    ['Like k', 'Like soft h', 'Like b'],
    2,
    'Spanish j sounds like a soft h: dee-boo-HAR.',
    'independent',
)
L.one(
    'ip6',
    'Which detail matches a drawing for "sol"?',
    ['Snowflakes', 'Gray rain', 'Bright sun'],
    3,
    'Sol means sun.',
    'independent',
)

L.written(
    'ae1',
    'Pre-writing mission (grown-up checks): Draw ONE picture that represents a Spanish word family you know (an animal, a color + shape, or a greeting scene). Point to your picture and say the Spanish word aloud!',
    'Verify the drawing clearly matches the spoken Spanish word or phrase (optional adult label beside it; no solo spelling required).',
    'Child drew a green frog by a pond and said "rana verde!"',
    'apply',
)
L.written(
    'ext1',
    'Add one matching color or shape detail to your drawing and say both Spanish words together (for example, "pato amarillo" or "flor roja").',
    'Confirm the added detail matches the second spoken Spanish word.',
    'Child added a yellow sun and said "sol amarillo!"',
    'extension',
)

# Pool A: matching-pictures-to-ideas (12) — unique right labels
pA_slots = places(12, 3, 6051)
pA_items = [
    ('mp-01', 'Which drawing fits "rana verde"?', 'Green frog', ['Red hat', 'Blue cup'], 'Rana = frog, verde = green.'),
    ('mp-02', 'Which drawing fits "gato negro"?', 'Black cat', ['White shoes', 'Yellow cups'], 'Gato = cat, negro = black.'),
    ('mp-03', 'Which drawing fits "flor azul"?', 'Blue flower', ['Green chairs', 'Brown basket'], 'Flor = flower, azul = blue.'),
    ('mp-04', 'Which drawing fits "círculo rojo"?', 'Red circle', ['Blue chairs', 'Green books'], 'Círculo = circle, rojo = red.'),
    ('mp-05', 'Which drawing fits "triángulo amarillo"?', 'Yellow triangle', ['Purple umbrella', 'Orange bicycle'], 'Triángulo = triangle, amarillo = yellow.'),
    ('mp-06', 'Which drawing fits "cuadrado blanco"?', 'White square', ['Green willow', 'Round orange'], 'Cuadrado = square, blanco = white.'),
    ('mp-07', 'Which drawing fits "hace sol"?', 'Bright sunny sky', ['Deep snowstorm', 'Dark night lamp'], 'Hace sol means it is sunny.'),
    ('mp-08', 'Which drawing fits "llueve"?', 'Clouds with rain', ['Hot sandy desert', 'Clear blue skies'], 'Llueve means it is raining.'),
    ('mp-09', 'Which drawing fits "¡Hola!"?', 'Friends waving', ['Closed bedroom', 'Empty toolbox'], 'A wave clarifies hello.'),
    ('mp-10', 'Which drawing fits "árbol grande"?', 'Tall leafy tree', ['Tiny glass jars', 'Small teacups'], 'Árbol grande = big tree.'),
    ('mp-11', 'Which drawing fits "pez pequeño"?', 'Tiny fish', ['Big school', 'Old closet'], 'Pez pequeño = small fish.'),
    ('mp-12', 'Which drawing fits "libro"?', 'Open storybook', ['Sharp scissors', 'Round soccer'], 'Libro means book.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:matching-pictures-to-ideas')

# Pool B: prewriting-steps (12)
pB_slots = places(12, 3, 6052)
pB_items = [
    ('pw-01', 'Which verb means "to draw"?', 'Dibujar', ['Dormir', 'Correr'], 'Dibujar means to draw.'),
    ('pw-02', 'Which word means a plan/thought in your mind?', 'Idea', ['Mesa', 'Silla'], 'Idea means idea.'),
    ('pw-03', 'Which word names a tiny label beside a picture?', 'Etiqueta', ['Estrellas', 'Sillas'], 'Etiqueta means label.'),
    ('pw-04', 'What is the FIRST step of pre-writing?', 'Pick one idea', ['Hide all paper', 'Skip the topic'], 'Choose what you want to share first.'),
    ('pw-05', 'What comes AFTER picking a topic?', 'Draw to match', ['Erase the sky', 'Close markers'], 'Draw clear details that fit the topic.'),
    ('pw-06', 'Does a rain picture match "hace sol"?', 'No, draw sun', ['Yes, always ok', 'Skip the sun'], 'Pictures should fit the chosen meaning.'),
    ('pw-07', 'Who can write the label word if you are five?', 'A helper adult', ['Nobody allowed', 'Only the chair'], 'Adults may scribe labels during K pre-writing.'),
    ('pw-08', 'Which letter sounds like soft h in "dibujar"?', 'Letter j', ['Letter z', 'Letter k'], 'Dibujar sounds like dee-boo-HAR.'),
    ('pw-09', 'Drawing before writing helps learners:', 'Plan clearly', ['Forget words', 'Rush blindly'], 'Pictures organize thoughts before writing.'),
    ('pw-10', 'A drawing of "feliz" should show:', 'Smiling face', ['Crying storm', 'Broken clock'], 'Smiles fit feliz (happy).'),
    ('pw-11', 'A drawing of "noche" (night) shows:', 'Dark moon sky', ['Sunny midday sky', 'Bright noon'], 'Moon and stars show night.'),
    ('pw-12', 'Pronunciation guide for "idea"?', 'ee-DEH-ah', ['ay-DOO-oh', 'oo-DEE-eh'], 'Idea sounds like ee-DEH-ah.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:prewriting-steps')

# Practice (6 + 6)
prA_slots = places(6, 3, 6053)
prA_items = [
    ('play-mp-1', 'Picture for "rana verde":', 'Green frog', ['Red hat', 'Blue cup'], 'Rana verde = green frog.'),
    ('play-mp-2', 'Picture for "flor azul":', 'Blue flower', ['Red hat', 'Tan shoe'], 'Flor azul = blue flower.'),
    ('play-mp-3', 'Picture for "hace sol":', 'Sunny sky', ['Rain cloud', 'Snow bank'], 'Hace sol = sunny.'),
    ('play-mp-4', 'Picture for "llueve":', 'Raindrops', ['Palm trees', 'Bright sun'], 'Llueve = raining.'),
    ('play-mp-5', 'Picture for "círculo rojo":', 'Red circle', ['Blue wagon', 'Yellow hat'], 'Círculo rojo = red circle.'),
    ('play-mp-6', 'Picture for "pez pequeño":', 'Small fish', ['Tall trees', 'Green frogs'], 'Pez pequeño = small fish.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:matching-pictures-to-ideas')

prB_slots = places(6, 3, 6054)
prB_items = [
    ('play-pw-1', 'Verb "to draw":', 'Dibujar', ['Escucha', 'Aplaude'], 'Dibujar = to draw.'),
    ('play-pw-2', 'Word for "label":', 'Etiqueta', ['Manzana', 'Naranja'], 'Etiqueta = label.'),
    ('play-pw-3', 'Sound of j in dibujar:', 'Soft h', ['Hard k', 'Buzz z'], 'Soft h sound.'),
    ('play-pw-4', 'First pre-writing step:', 'Pick idea', ['Close lid', 'Hide page'], 'Start by choosing one idea.'),
    ('play-pw-5', 'Picture for "feliz":', 'Smile', ['Scowl', 'Yawn'], 'Smile matches happy.'),
    ('play-pw-6', 'May an adult write labels?', 'Yes, sure', ['No, never', 'Only dogs'], 'Adult scribing supports K pre-writing.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:prewriting-steps')

L.set_checks('matching-pictures-to-ideas', 'prewriting-steps')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes drawing and sharing aloud with a parent',
    'howToIntroduce': [
        'Celebrate Kindergarten pre-writing! Drawing + pointing + saying one word IS the target skill—never pressure solo spelling.',
        'Pronunciation guides: dibujar (dee-boo-HAR), idea (ee-DEH-ah), etiqueta (eh-tee-KEH-tah).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking a drawing must be artistically perfect or include written sentences.',
            'coachingPrompt': 'Simple stick figures and colors that match the word count completely!',
        },
        {
            'misconception': 'Drawing details that conflict with the chosen word (like snow for hace sol).',
            'coachingPrompt': 'Check together: "Does our picture show our Spanish word clearly?"',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on matching pictures to ideas and 4 on pre-writing steps. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on matching pictures to ideas and 3 on pre-writing steps. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Pre-writing mission: Draw your Spanish idea (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Words to draw again',
        'steps': [
            'Let your child pick one word or phrase from Maps 1–3 (animal, color + shape, or greeting scene).',
            'Have your child draw a simple matching picture with crayons or pencil.',
            'Ask your child to point and say the Spanish word aloud; you may jot the optional label beside it.',
        ],
        'checklist': [
            {'skill': 'Picture fits the idea', 'lookFor': 'Drawing clearly matches the chosen Spanish word or phrase.'},
            {'skill': 'Shares the Spanish word', 'lookFor': 'Points to the picture and says the word aloud (adult help welcome).'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
