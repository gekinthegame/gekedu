"""Kindergarten Spanish M3-L04 (WL.K12.NM.7.2): Colores y formas: Classroom Picture Words."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    3,
    4,
    'Colores y formas: Classroom Picture Words',
    'gk.spanish.nm.k_colors_and_shapes',
    'WL.K12.NM.7.2',
    ['WL.K12.NM.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Pip sorts bright pebbles and paper shapes by the meadow easel—rojo, azul, amarillo, verde, círculo, cuadrado! '
    'Colors and shapes you already know from art and math show up in Spanish too! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize common Spanish color and shape words shared across art, math, and everyday classroom objects.',
)
L.items(
    'goal',
    'g-before',
    [
        'Grab 4 crayons (red, blue, yellow, green) to hold up as each word is read aloud!',
        'Look for one round plate (círculo) and one square book or napkin (cuadrado)!',
    ],
)
L.word('g-word1', 'Rojo [ROH-hoh] / Azul [ah-SOOL]', 'Red (j = soft h!) / Blue.')
L.word('g-word2', 'Amarillo [ah-mah-REE-yoh] / Verde [BEHR-deh]', 'Yellow (ll = y!) / Green (soft v!).')
L.word('g-word3', 'Blanco [BLAHN-koh] / Negro [NEH-groh]', 'White / Black.')
L.word('g-word4', 'Círculo [SEER-koo-loh] / Cuadrado [kwah-DRAH-doh]', 'Circle / Square.')
L.word('g-word5', 'Triángulo [tree-AHN-goo-loh]', 'Triangle (3 sides and 3 corners!).')

L.text('teach', 't-head', 'Colors and Shapes Connect Art, Math & Spanish!')
L.text('teach', 't-1', '1. Primary & bright colors: rojo (red), azul (blue), amarillo (yellow), verde (green), blanco (white), negro (black).')
L.text('teach', 't-2', '2. Friendly shapes: círculo (circle—0 corners!), triángulo (triangle—3 sides!), cuadrado (square—4 equal sides!).')
L.text('teach', 't-3', '3. Notice sound helpers! Círculo sounds like "circle," and triángulo sounds like "triangle"—words that look and sound alike help your brain remember fast!')
L.text('teach', 't-4', 'Sound tip: Spanish j in rojo sounds like soft h (ROH-hoh); ll in amarillo sounds like y (ah-mah-REE-yoh).')

L.text('worked', 'w1-intro', 'Worked Example 1: Which Spanish color matches a sunny banana or daffodil?')
L.step('w1-s1', 'Rojo is red, azul is blue, verde is green, amarillo is yellow.')
L.step('w1-s2', 'Hold up your yellow crayon: ¡amarillo! [ah-mah-REE-yoh].')

L.text('worked', 'w2-intro', 'Worked Example 2: Count 3 straight sides on a roof slice. Which Spanish shape matches?')
L.step('w2-s1', 'Círculo is round; cuadrado has 4 equal sides; triángulo has 3 sides.')
L.step('w2-s2', 'It is a triángulo! [tree-AHN-goo-loh].')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish color matches a bright red apple?',
    ['Rojo', 'Azul', 'Verde'],
    1,
    'Rojo [ROH-hoh] means red.',
    'guided',
    hint='Pick the short color word with a soft-h j sound.',
)
L.one(
    'gp2',
    'Which Spanish shape has 0 straight sides and is round like a coin?',
    ['Cuadrado', 'Círculo', 'Triángulo'],
    2,
    'Círculo [SEER-koo-loh] means circle.',
    'guided',
    hint='Choose the shape word that sounds close to "circle."',
)
L.one(
    'gp3',
    'Which Spanish color matches green meadow grass?',
    ['Blanco', 'Negro', 'Verde'],
    3,
    'Verde [BEHR-deh] means green.',
    'guided',
    hint='Think of leaves and lily pads.',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish color matches a clear daytime sky?',
    ['Azul', 'Rojo', 'Negro'],
    1,
    'Azul [ah-SOOL] means blue.',
    'independent',
)
L.one(
    'ip2',
    'Which Spanish color matches fluffy white clouds?',
    ['Amarillo', 'Blanco', 'Azul'],
    2,
    'Blanco [BLAHN-koh] means white.',
    'independent',
)
L.one(
    'ip3',
    'Which Spanish shape has 4 equal straight sides?',
    ['Círculo', 'Triángulo', 'Cuadrado'],
    3,
    'Cuadrado [kwah-DRAH-doh] means square.',
    'independent',
)
L.one(
    'ip4',
    'Which Spanish color matches night darkness?',
    ['Negro', 'Blanco', 'Verde'],
    1,
    'Negro [NEH-groh] means black.',
    'independent',
)
L.one(
    'ip5',
    'Which shape has 3 straight sides and 3 corners?',
    ['Círculo', 'Triángulo', 'Cuadrado'],
    2,
    'Triángulo [tree-AHN-goo-loh] means triangle.',
    'independent',
)
L.one(
    'ip6',
    'How does the double "ll" sound in "amarillo"?',
    ['Like k', 'Like z', 'Like y'],
    3,
    'Double l sounds like y: ah-mah-REE-yoh.',
    'independent',
)

L.written(
    'ae1',
    'Draw one red circle (círculo rojo), one blue square (cuadrado azul), and one green triangle (triángulo verde). Name each shape and color aloud with a grown-up!',
    'Verify all 3 drawings match their Spanish color and shape labels.',
    'Red circle (círculo rojo), blue square (cuadrado azul), green triangle (triángulo verde).',
    'apply',
)
L.written(
    'ext1',
    'Find one yellow object (amarillo) and one white object (blanco) near you and say both Spanish color words aloud.',
    'Confirm accurate color identification for both found objects.',
    'Yellow pencil (amarillo) and white napkin (blanco).',
    'extension',
)

# Pool A: color-words (12) — 6 colors x 2R + 4W = EXACT 4/12 most-often-right-label!
pA_slots = places(12, 3, 6041)
pA_items = [
    ('cl-01', 'Color of a red strawberry:', 'Rojo', ['Azul', 'Verde'], 'Rojo means red.'),
    ('cl-02', 'Color of a clear daytime sky:', 'Azul', ['Rojo', 'Blanco'], 'Azul means blue.'),
    ('cl-03', 'Color of a bright yellow sun:', 'Amarillo', ['Negro', 'Verde'], 'Amarillo means yellow.'),
    ('cl-04', 'Color of green frog skin:', 'Verde', ['Blanco', 'Rojo'], 'Verde means green.'),
    ('cl-05', 'Color of fresh white snow:', 'Blanco', ['Azul', 'Amarillo'], 'Blanco means white.'),
    ('cl-06', 'Color of dark midnight ink:', 'Negro', ['Verde', 'Amarillo'], 'Negro means black.'),
    ('cl-07', 'Word for the color red:', 'Rojo', ['Negro', 'Blanco'], 'Rojo means red.'),
    ('cl-08', 'Word for the color blue:', 'Azul', ['Amarillo', 'Negro'], 'Azul means blue.'),
    ('cl-09', 'Word for the color yellow:', 'Amarillo', ['Rojo', 'Blanco'], 'Amarillo means yellow.'),
    ('cl-10', 'Word for the color green:', 'Verde', ['Azul', 'Negro'], 'Verde means green.'),
    ('cl-11', 'Word for the color white:', 'Blanco', ['Rojo', 'Verde'], 'Blanco means white.'),
    ('cl-12', 'Word for the color black:', 'Negro', ['Azul', 'Amarillo'], 'Negro means black.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:color-words')

# Pool B: shapes-and-sounds (12)
pB_slots = places(12, 3, 6042)
pB_items = [
    ('sh-01', 'Which shape is round with 0 corners?', 'Círculo', ['Cuadrado', 'Triángulo'], 'Círculo means circle.'),
    ('sh-02', 'Which shape has 4 equal sides?', 'Cuadrado', ['Círculo', 'Triángulo'], 'Cuadrado means square.'),
    ('sh-03', 'Which shape has 3 straight sides?', 'Triángulo', ['Cuadrado', 'Círculo'], 'Triángulo means triangle.'),
    ('sh-04', 'Which shape matches a bicycle wheel?', 'Wheel circle', ['Square box', 'Sharp cone'], 'Wheels are round circles (círculos).'),
    ('sh-05', 'Which shape matches a square tile?', 'Four equal sides', ['Zero flat corners', 'Three sharp points'], 'Cuadrados have 4 equal sides.'),
    ('sh-06', 'Which shape matches a pizza wedge?', 'Three sides', ['Eight sides', 'Twelve sides'], 'Triángulos have 3 sides.'),
    ('sh-07', 'Which English shape sounds close to "círculo"?', 'Circle', ['Square', 'Bottle'], 'Círculo and circle are similar words.'),
    ('sh-08', 'Which English shape sounds close to "triángulo"?', 'Triangle', ['Cylinder', 'Pentagon'], 'Triángulo and triangle are similar words.'),
    ('sh-09', 'How does "j" sound inside "rojo"?', 'Soft h', ['Hard t', 'Buzz z'], 'Rojo sounds like ROH-hoh.'),
    ('sh-10', 'How does "ll" sound inside "amarillo"?', 'Like y', ['Like p', 'Like r'], 'Amarillo sounds like ah-mah-REE-yoh.'),
    ('sh-11', 'What color is a "flor roja" or red crayon?', 'Bright red', ['Dark blue', 'Pale white'], 'Rojo / roja means red.'),
    ('sh-12', 'Pronunciation guide for "azul"?', 'ah-SOOL', ['OH-zohl', 'ee-SAHL'], 'Azul sounds like ah-SOOL.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:shapes-and-sounds')

# Practice (6 + 6)
prA_slots = places(6, 3, 6043)
prA_items = [
    ('play-cl-1', 'Color word for red:', 'Rojo', ['Azul', 'Verde'], 'Rojo = red.'),
    ('play-cl-2', 'Color word for blue:', 'Azul', ['Rojo', 'Blanco'], 'Azul = blue.'),
    ('play-cl-3', 'Color word for yellow:', 'Amarillo', ['Negro', 'Verde'], 'Amarillo = yellow.'),
    ('play-cl-4', 'Color word for green:', 'Verde', ['Blanco', 'Rojo'], 'Verde = green.'),
    ('play-cl-5', 'Color word for white:', 'Blanco', ['Azul', 'Negro'], 'Blanco = white.'),
    ('play-cl-6', 'Color word for black:', 'Negro', ['Amarillo', 'Azul'], 'Negro = black.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:color-words')

prB_slots = places(6, 3, 6044)
prB_items = [
    ('play-sh-1', 'Word for circle:', 'Círculo', ['Cuadrado', 'Triángulo'], 'Círculo = circle.'),
    ('play-sh-2', 'Word for square:', 'Cuadrado', ['Círculo', 'Triángulo'], 'Cuadrado = square.'),
    ('play-sh-3', 'Word for triangle:', 'Triángulo', ['Cuadrado', 'Círculo'], 'Triángulo = triangle.'),
    ('play-sh-4', 'Sound of j in rojo:', 'Soft h', ['Loud s', 'Hard b'], 'Rojo = ROH-hoh.'),
    ('play-sh-5', 'Sound of ll in amarillo:', 'Like y', ['Like z', 'Like f'], 'Double l = y.'),
    ('play-sh-6', 'Sides on a triángulo:', 'Three', ['Eight', 'Zero'], 'A triangle has 3 sides.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:shapes-and-sounds')

L.set_checks('color-words', 'shapes-and-sounds')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Point to crayons and real shapes while naming colors/shapes—cross-subject links make Spanish stick fast!',
        'Highlight look-alike helpers: círculo ≈ circle, triángulo ≈ triangle.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Pronouncing rojo with a hard English j ("ROH-joh").',
            'coachingPrompt': 'Whisper a gentle h sound: "ROH-hoh!"',
        },
        {
            'misconception': 'Mixing up cuadrado (square) and círculo (circle).',
            'coachingPrompt': 'Trace 4 corners for cuadrado and spin one smooth finger loop for círculo!',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on color words and 4 on shapes/sounds. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on color words and 3 on shapes/sounds. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
