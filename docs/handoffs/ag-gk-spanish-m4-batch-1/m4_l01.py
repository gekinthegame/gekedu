"""Kindergarten Spanish M4-L01 (WL.K12.NM.6.4): Food, Hats, Toys, and Homes.

Theme: culture-peru@v1 (Camila, Andean highland composite). Explicitly notes Peru spans
coast, Andes, and Amazon. Cites UNESCO 273/274, Smithsonian NMAI inkaroad, and textilescusco.org.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    4,
    1,
    'Food, Hats, Toys, and Homes',
    'gk.spanish.nm.k_cultural_products',
    'WL.K12.NM.6.4',
    [],
)

L.text(
    'goal',
    'g-world',
    'Camila waves from a sunlit stone terrace (*andén*) inspired by the highlands of Cusco, Peru! '
    'Remember, Peru is huge and diverse—it has a warm **coast**, tall **Andes** mountains, and green **Amazon** rainforest! '
    'People in different places eat different foods, wear clothes for their weather, play with toys, and live in many kinds of homes. '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can name everyday foods, clothes, toys, and homes in Spanish and notice how they match where people live.',
)
L.items(
    'goal',
    'g-before',
    [
        'Say each Spanish word with a grown-up using the sound guides in brackets.',
        'Notice that Camila wears modern jeans and sneakers plus a striped sweater inspired by warm mountain weather.',
    ],
)
L.word('g-word1', 'Papa [PAH-pah] / Maíz [mah-EES]', 'Potato / Corn — crops grown for centuries in the Andes!')
L.word('g-word2', 'Chullo [CHOO-yoh]', 'Warm knitted earflap hat worn in chilly Andean highlands (double l = y!).')
L.word('g-word3', 'Ropa [ROH-pah]', 'Clothes (jackets for cold mountains, light shirts for warm coasts!).')
L.word('g-word4', 'Casa [KAH-sah]', 'Home / House (apartments, adobe, wood, or stone homes).')
L.word('g-word5', 'Juguete [hoo-GEH-teh]', 'Toy (Spanish j sounds like a soft h!).')
L.word('g-word6', 'Andenes [ahn-DEH-nehs]', 'Stepped stone garden terraces built on steep Andean mountainsides.')

L.text('teach', 't-head', 'Everyday Things Across Many Places')
L.text('teach', 't-1', '1. Foods from the land: Papa (potato) and maíz (corn) grow on stepped stone terraces (andenes) near Cusco and Machu Picchu (UNESCO #273, #274). Watch the accent: "papa" = potato, while "papá" [pah-PAH] = dad!')
L.text('teach', 't-2', '2. Clothes match weather: On chilly Andean mornings, some people wear a warm knitted chullo hat with earflaps (alpaca wool is famous in Cusco weaving cooperatives!). Down on Peru’s warm coast or in the Amazon, light shirts fit better.')
L.text('teach', 't-3', '3. Homes & toys everywhere: Kids across Peru and other Spanish-speaking countries live in apartments, brick homes, adobe houses, or wooden stilt homes near rivers—and play with balls, dolls, spinning tops, and toy cars (juguetes).')
L.text('teach', 't-4', '4. Remember: One picture never shows ALL of a country! Camila’s neighborhood is one composite example—not how every family in Peru dresses or lives.')

L.text('worked', 'w1-intro', 'Worked Example 1: On a chilly highland morning, which item keeps ears warm in Cusco?')
L.step('w1-s1', 'Remember chullo [CHOO-yoh] is a warm knitted earflap hat.')
L.step('w1-s2', 'Pick chullo! In hot Amazon weather, a light hat or shade makes more sense.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which stepped hillside structure helps farmers grow papa and maíz in the Andes?')
L.step('w2-s1', 'Stepped stone garden walls hold soil flat on steep slopes.')
L.step('w2-s2', 'Those stepped farms are called andenes (terraces)!')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish word means "potato"?',
    ['Papa', 'Casa', 'Ropa'],
    1,
    'Papa [PAH-pah] means potato (without an accent mark).',
    'guided',
    hint='Notice it starts with P and rhymes with "mah-mah" without an accent.',
)
L.one(
    'gp2',
    'Which word names a warm knitted Andean earflap hat?',
    ['Maíz', 'Chullo', 'Juguete'],
    2,
    'Chullo [CHOO-yoh] is a warm earflap hat worn in chilly highlands.',
    'guided',
    hint='Listen for the soft CHOO-yoh sound.',
)
L.one(
    'gp3',
    'What are Peru’s three big geographic regions?',
    ['Only deserts', 'Only snowy peaks', 'Coast, Andes, Amazon'],
    3,
    'Peru spans a coastal strip, the high Andes mountains, and the Amazon rainforest.',
    'guided',
    hint='Think of beach, tall peaks, and leafy rainforest together.',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish word means "corn"?',
    ['Maíz', 'Ropa', 'Papa'],
    1,
    'Maíz [mah-EES] means corn.',
    'independent',
)
L.one(
    'ip2',
    'Which Spanish word means "toy"?',
    ['Casa', 'Juguete', 'Andenes'],
    2,
    'Juguete [hoo-GEH-teh] means toy.',
    'independent',
)
L.one(
    'ip3',
    'Which Spanish word means "home" or "house"?',
    ['Papa', 'Ropa', 'Casa'],
    3,
    'Casa [KAH-sah] means house or home.',
    'independent',
)
L.one(
    'ip4',
    'Which word means "clothes"?',
    ['Ropa', 'Maíz', 'Chullo'],
    1,
    'Ropa [ROH-pah] means clothes.',
    'independent',
)
L.one(
    'ip5',
    'Does every single family in Peru live in the high mountains?',
    ['Yes, every town', 'Only some regions', 'Only on frozen ice'],
    2,
    'Millions live along the warm coast and in the Amazon as well as in the Andes.',
    'independent',
)
L.one(
    'ip6',
    'What helps keep soil steady for farming on steep Andean slopes?',
    ['Plastic tents', 'Snow sleds', 'Stone terraces'],
    3,
    'Andenes (stepped stone terraces) hold flat garden soil on hillsides.',
    'independent',
)

L.written(
    'ae1',
    'Pick ONE everyday item in your home: a food (papa or maíz), a piece of clothing (ropa), a toy (juguete), or point around your home (casa). Say the Spanish word aloud to a grown-up and share why it matches your weather or day!',
    'Observe child naming one item accurately in Spanish and making a sensible everyday connection.',
    'Child pointed to a jacket ("ropa") and said it keeps them warm on chilly mornings, just like a chullo in the Andes.',
    'apply',
)
L.written(
    'ext1',
    'Draw a simple stripe pattern using three favorite colors (original design!) inspired by warm sweaters—and say the Spanish color words aloud with a grown-up.',
    'Verify original stripes (not copying sacred motifs) and accurate naming of at least two Spanish colors.',
    'Original red, blue, and yellow stripes: rojo, azul, amarillo!',
    'extension',
)

# Pool A: food-and-clothes-words (12) — unique right labels, balanced lengths
pA_slots = places(12, 3, 7011)
pA_items = [
    ('fc-01', 'Which word names a potato?', 'Papa', ['Casa', 'Ventana'], 'Papa (without accent) means potato.'),
    ('fc-02', 'Which word names corn?', 'Maíz', ['Ropa', 'Camisa'], 'Maíz means corn.'),
    ('fc-03', 'Which word names clothes?', 'Ropa', ['Silla', 'Pez'], 'Ropa means clothes.'),
    ('fc-04', 'Which word names an Andean earflap hat?', 'Chullo', ['Ventana', 'Flor'], 'Chullo [CHOO-yoh] is a warm earflap hat.'),
    ('fc-05', 'What does "papá" WITH an accent mark mean?', 'Father', ['Potato', 'Avocado'], 'Papá [pah-PAH] means dad; papa means potato.'),
    ('fc-06', 'How do you pronounce "chullo"?', 'CHOO-yoh', ['KOO-loh', 'SHOH-pah'], 'Double l sounds like y: CHOO-yoh.'),
    ('fc-07', 'Which fiber keeps highland knitwear cozy?', 'Alpaca wool', ['Wet sand', 'Tree bark'], 'Cusco weavers often use warm alpaca wool.'),
    ('fc-08', 'Which clothes fit a warm Peruvian coast day?', 'Light shirt', ['Heavy parkas', 'Warm hats'], 'Coastal days can be warm and sunny.'),
    ('fc-09', 'Which food grows on stepped Andean terraces?', 'Many potatoes', ['Giant whales', 'Ocean shells'], 'The Andes grow thousands of potato varieties.'),
    ('fc-10', 'What helps tell "papa" from "papá" when read?', 'Accent mark', ['Purple frame', 'Blue box'], 'The accent mark changes stress and meaning.'),
    ('fc-11', 'Which word means warm coat weather gear?', 'Knitted hats', ['Beach towels', 'Swim goggles'], 'Warm knitted hats suit chilly mountain air.'),
    ('fc-12', 'Do all Peruvians wear a chullo every day?', 'Varied by climate', ['Always indoors', 'Every night'], 'Clothing fits weather and family preference.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:food-and-clothes-words')

# Pool B: homes-toys-and-regions (12) — unique right labels, balanced lengths
pB_slots = places(12, 3, 7012)
pB_items = [
    ('ht-01', 'Which word names a house or home?', 'Casa', ['Agua', 'Estrella'], 'Casa means house or home.'),
    ('ht-02', 'Which word names a toy?', 'Juguete', ['Casa', 'Ventana'], 'Juguete means toy.'),
    ('ht-03', 'Which word names stepped stone garden walls?', 'Andenes', ['Abrigos', 'Zapatos'], 'Andenes are Andean agricultural terraces.'),
    ('ht-04', 'How does "j" sound inside "juguete"?', 'Soft h', ['Hard t', 'Buzz z'], 'Spanish j sounds like a soft h: hoo-GEH-teh.'),
    ('ht-05', 'Which city in Peru is famous for stone terraces?', 'Cusco region', ['London docks', 'Tokyo bay'], 'UNESCO #273/#274 highlight Cusco and Machu Picchu.'),
    ('ht-06', 'Which tall mountains run through Peru?', 'The Andes', ['The Alps', 'The Ozarks'], 'The Andes cross western South America.'),
    ('ht-07', 'Which warm leafy forest grows in eastern Peru?', 'Amazon basin', ['Frozen tundra', 'Salt flats'], 'Eastern Peru includes the Amazon rainforest.'),
    ('ht-08', 'Which ocean borders Peru’s sunny coast?', 'Pacific coast', ['Arctic ice', 'Baltic sea'], 'Peru meets the Pacific Ocean on the west.'),
    ('ht-09', 'What kinds of homes exist in Peru?', 'Many home styles', ['Only stone huts', 'Only tiny tents'], 'Families live in apartments, brick, wood, or adobe homes.'),
    ('ht-10', 'What is true about kids’ toys across countries?', 'Kids play daily', ['Zero toys exist', 'Only grown-ups play'], 'Children everywhere enjoy balls, dolls, and games.'),
    ('ht-11', 'Why do farmers build stepped terraces?', 'Hold hillside soil', ['Freeze ocean water', 'Paint cloud shapes'], 'Terraces flatten steep slopes for growing crops.'),
    ('ht-12', 'What does one photo of a town show?', 'Just one place', ['The whole earth', 'Every single home'], 'One scene shows one example, never a whole country.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:homes-toys-and-regions')

# Practice (6 + 6)
prA_slots = places(6, 3, 7013)
prA_items = [
    ('play-fc-1', 'Word for potato:', 'Papa', ['Sol', 'Ventana'], 'Papa = potato.'),
    ('play-fc-2', 'Word for corn:', 'Maíz', ['Cama', 'Pato'], 'Maíz = corn.'),
    ('play-fc-3', 'Word for clothes:', 'Ropa', ['Cuento', 'Pez'], 'Ropa = clothes.'),
    ('play-fc-4', 'Warm earflap hat:', 'Chullo', ['Estrella', 'Flor'], 'Chullo = knitted earflap hat.'),
    ('play-fc-5', 'Accent word "papá":', 'Dad', ['Sun', 'Cup'], 'Papá = dad.'),
    ('play-fc-6', 'Sound of ll in chullo:', 'Like y', ['Like k', 'Like s'], 'Double l = y.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:food-and-clothes-words')

prB_slots = places(6, 3, 7014)
prB_items = [
    ('play-ht-1', 'Word for home:', 'Casa', ['Agua', 'Cielo'], 'Casa = home/house.'),
    ('play-ht-2', 'Word for toy:', 'Juguete', ['Nube', 'Lápiz'], 'Juguete = toy.'),
    ('play-ht-3', 'Stepped stone farms:', 'Andenes', ['Zapatos', 'Nubes'], 'Andenes = terraces.'),
    ('play-ht-4', 'Sound of j in juguete:', 'Soft h', ['Sharp p', 'Hard d'], 'Soft h sound.'),
    ('play-ht-5', 'Peru’s tall mountains:', 'Andes', ['Alps', 'Urals'], 'The Andes span Peru.'),
    ('play-ht-6', 'Rainforest region:', 'Amazon', ['Arctic', 'Sahara'], 'Eastern Peru is Amazon.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:homes-toys-and-regions')

L.set_checks('food-and-clothes-words', 'homes-toys-and-regions')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Cultural framing (CULTURAL_SOURCES_DOSSIER.md): culture-peru@v1 is an illustrative Andean highland composite (UNESCO Cusco #273, Machu Picchu #274, Smithsonian NMAI The Great Inka Road, Centro de Textiles Tradicionales del Cusco textilescusco.org). Camila wears modern everyday clothes with simple original stripes — not proprietary ceremonial weaving patterns.',
        'Always note Peru has THREE major regions (coast, Andes, Amazon) and diverse modern homes and daily clothing.',
        'Pronunciation guides: papa (PAH-pah), maíz (mah-EES), chullo (CHOO-yoh), ropa (ROH-pah), casa (KAH-sah), juguete (hoo-GEH-teh), andenes (ahn-DEH-nehs).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking all of Peru is high mountains with everyone wearing chullo hats.',
            'coachingPrompt': 'Remind your child Peru includes sunny beaches (coast), snowy peaks (Andes), and warm rainforest (Amazon).',
        },
        {
            'misconception': 'Mixing up papa (potato) and papá (dad).',
            'coachingPrompt': 'Laugh together: "No accent = potato! Accent bounce on the end = papá (dad)!"',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on food/clothes words and 4 on homes/toys/regions. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on food/clothes words and 3 on homes/toys/regions. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
