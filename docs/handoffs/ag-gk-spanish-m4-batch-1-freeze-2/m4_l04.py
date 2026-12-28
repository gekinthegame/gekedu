"""Kindergarten Spanish M4-L04 (WL.K12.NM.4.6): Show and Tell with One Spanish Picture.

Hands-on speaking mission: game: null, mission checked by parent. Privacy-safe (toy/drawing/object).
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    4,
    4,
    'Show and Tell with One Spanish Picture',
    'gk.spanish.nm.k_show_and_tell',
    'WL.K12.NM.4.6',
    ['WL.K12.NM.1.4'],
)

L.text(
    'goal',
    'g-world',
    'Camila holds up a bright picture card of a smiling alpaca and announces: "¡Mira! Es un amigo pequeño." '
    'You already know colors, animals, foods, toys, and size words—today you get to put them together for your very own Show and Tell! '
    'Pick one drawing, toy, or cozy item at home (no photos of real people or personal details needed). '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can hold up one picture or toy and share one memorized Spanish word or short phrase about it with a grown-up.',
)
L.items(
    'goal',
    'g-before',
    [
        'Choose ONE picture you drew, a stuffed animal, a toy, or a piece of fruit nearby.',
        'Practice holding it up proudly and saying "¡Mira!" (Look!) first!',
    ],
)
L.word('g-word1', '¡Mira! [MEE-rah]', 'Look!')
L.word('g-word2', 'Es... [ehs]', 'It is... (great starter: "Es grande" / "Es rojo").')
L.word('g-word3', 'Tengo un / una... [TEHN-goh oon / OO-nah]', 'I have a... (use "un" for gato/sol, "una" for flor/rana).')
L.word('g-word4', 'Favorito / Favorita [fah-boh-REE-toh / tah]', 'Favorite! ("Mi animal favorito").')
L.word('g-word5', '¡Gracias! [GRAH-syahs]', 'Thank you! (great polite finish after sharing!).')

L.text('teach', 't-head', 'Three Easy Steps for Spanish Show and Tell')
L.text('teach', 't-1', '1. Get attention politely: Hold up your toy or drawing and smile: "¡Hola! ¡Mira!" (Hello! Look!)')
L.text('teach', 't-2', '2. Share ONE memorized word or short phrase: "Es un gato." (It is a cat.) OR "Tengo una flor roja." (I have a red flower.) OR just "Pato amarillo!"')
L.text('teach', 't-3', '3. Add one clue word if you want: grande (big), pequeño (small), or a color (rojo, azul, verde, amarillo). Finish with "¡Gracias!"')
L.text('teach', 't-4', '4. Privacy tip: Use toys, drawings, books, or pretend characters—keep real full names, addresses, and private family details offline!')

L.text('worked', 'w1-intro', 'Worked Example 1: You hold up a yellow toy duck. What is a great short Show-and-Tell phrase?')
L.step('w1-s1', 'Remember pato = duck and amarillo = yellow.')
L.step('w1-s2', 'Say "¡Mira! Es un pato amarillo. ¡Gracias!"')

L.text('worked', 'w2-intro', 'Worked Example 2: You hold up a drawing of a big red flower. What does "Tengo una flor" mean?')
L.step('w2-s1', 'Tengo = I have, una = a, flor = flower.')
L.step('w2-s2', '"Tengo una flor" means "I have a flower!" Add "roja" to tell its color!')

# Guided (3)
L.one(
    'gp1',
    'Which starter word invites someone to look at your picture?',
    ['¡Mira!', '¡Adiós!', '¡Duerme!'],
    1,
    '¡Mira! [MEE-rah] means Look!',
    'guided',
    hint='Use the friendly word meaning Look before showing your toy.',
)
L.one(
    'gp2',
    'What does "Tengo un libro" mean?',
    ['I lost a shoe', 'I have a book', 'I hear rain'],
    2,
    'Tengo = I have, un libro = a book.',
    'guided',
    hint='Think about holding a storybook in your hands.',
)
L.one(
    'gp3',
    'Which polite word wraps up your Show and Tell nicely?',
    ['¡Pequeño!', '¡Árbol!', '¡Gracias!'],
    3,
    '¡Gracias! [GRAH-syahs] thanks your audience for listening.',
    'guided',
    hint='Say this when people finish listening to you.',
)

# Independent (6)
L.one(
    'ip1',
    'What does "Es grande" mean when showing a big teddy bear?',
    ['It is big', 'It is rain', 'It is soup'],
    1,
    'Es = it is, grande = big.',
    'independent',
)
L.one(
    'ip2',
    'Which starter fits showing ONE picture of a cat ("gato")?',
    ['Adiós gato', 'Es un gato', 'Hace gato'],
    2,
    '"Es un gato" means "It is a cat."',
    'independent',
)
L.one(
    'ip3',
    'Which starter fits holding a small flower ("flor")?',
    ['Llueve flor', 'Turno flor', 'Tengo una flor'],
    3,
    '"Tengo una flor" means "I have a flower."',
    'independent',
)
L.one(
    'ip4',
    'Which item is a SAFE choice for Show and Tell?',
    ['A toy frog', 'House address', 'Private phone'],
    1,
    'Toys, drawings, and fruit keep private details offline.',
    'independent',
)
L.one(
    'ip5',
    'Which word means "favorite"?',
    ['Juguete', 'Favorito', 'Andenes'],
    2,
    'Favorito [fah-boh-REE-toh] means favorite.',
    'independent',
)
L.one(
    'ip6',
    'If you are five, how many Spanish words make a proud start?',
    ['Fifty pages', 'Twenty songs', 'One clear phrase'],
    3,
    'One clear memorized word or short phrase fulfills Kindergarten Show and Tell!',
    'independent',
)

L.written(
    'ae1',
    'Show and Tell mission (grown-up checks): Hold up ONE picture, drawing, or toy and share one memorized Spanish word or short phrase with a grown-up or family member (example: "¡Hola! ¡Mira! Es un gato pequeño. ¡Gracias!").',
    'Observe clear pointing/holding up of the item and speaking at least one accurate Spanish word or starter phrase.',
    'Child held up a blue ball drawing, smiled, and said "¡Mira! Es azul. ¡Gracias!"',
    'apply',
)
L.written(
    'ext1',
    'Try a bonus clue! Add either a size word (grande/pequeño) OR a color word to describe your item a second time.',
    'Verify the added color or size accurately matches the shown item.',
    'Es grande y rojo!',
    'extension',
)

# Pool A: show-and-tell-starters (12) — unique right labels, balanced lengths
pA_slots = places(12, 3, 7041)
pA_items = [
    ('st-01', 'Which word says "Look!"?', '¡Mira!', ['¡Casa!', '¡Ropa!'], '¡Mira! means Look!'),
    ('st-02', 'Which word says "It is"?', 'Es', ['Sol', 'Pez'], 'Es means it is.'),
    ('st-03', 'Which word says "I have"?', 'Tengo', ['Llueve', 'Canta'], 'Tengo means I have.'),
    ('st-04', 'Which word says "favorite"?', 'Favorito', ['Ventana', 'Pájaro'], 'Favorito means favorite.'),
    ('st-05', 'Which word thanks your listener?', '¡Gracias!', ['¡Juguete!', '¡Chullo!'], '¡Gracias! means Thank you!'),
    ('st-06', 'Which phrase opens Show and Tell warmly?', '¡Hola! ¡Mira!', ['¡Adiós! ¡Duerme!', '¡Para! ¡Cierra!'], 'Greet and invite them to look!'),
    ('st-07', 'Which phrase says "It is a dog"?', 'Es un perro', ['Es una casa', 'Es un pato'], 'Perro means dog.'),
    ('st-08', 'Which phrase says "I have a duck"?', 'Tengo un pato', ['Tengo un gato', 'Tengo un pez'], 'Pato means duck.'),
    ('st-09', 'Which phrase says "It is a tree"?', 'Es un árbol', ['Es un gato', 'Es un sol'], 'Árbol means tree.'),
    ('st-10', 'Which phrase says "I have a flower"?', 'Tengo una flor', ['Tengo una mesa', 'Tengo un libro'], 'Flor means flower.'),
    ('st-11', 'How do you pronounce "¡Mira!"?', 'MEE-rah', ['MY-rah', 'MOO-roh'], 'Spanish i sounds like ee: MEE-rah.'),
    ('st-12', 'How do you pronounce "tengo"?', 'TEHN-goh', ['TOON-gah', 'TY-no'], 'Tengo sounds like TEHN-goh.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:show-and-tell-starters')

# Pool B: describing-your-object (12) — unique right labels, balanced lengths
pB_slots = places(12, 3, 7042)
pB_items = [
    ('do-01', 'Which phrase describes a blue flower?', 'Flor azul', ['Casa roja', 'Gato gris'], 'Flor = flower, azul = blue.'),
    ('do-02', 'Which phrase describes a red apple?', 'Manzana roja', ['Casa amarilla', 'Silla blanca'], 'Manzana roja = red apple.'),
    ('do-03', 'Which phrase describes a small fish?', 'Pez pequeño', ['Sol grande', 'Nube amarilla'], 'Pez pequeño = small fish.'),
    ('do-04', 'Which phrase describes a big tree?', 'Árbol grande', ['Libro azul', 'Pato pequeño'], 'Árbol grande = big tree.'),
    ('do-05', 'Which phrase describes a yellow duck?', 'Pato amarillo', ['Gato amarillo', 'Rana naranja'], 'Pato amarillo = yellow duck.'),
    ('do-06', 'Which phrase describes a green frog?', 'Rana verde', ['Flor morada', 'Luna azul'], 'Rana verde = green frog.'),
    ('do-07', 'Which phrase describes a black cat?', 'Gato negro', ['Flor roja', 'Sol blanco'], 'Gato negro = black cat.'),
    ('do-08', 'Which phrase fits a drawing of a bright sun?', 'El sol', ['La mesa', 'Un pez'], 'Sol means sun.'),
    ('do-09', 'What helps your listener see your item clearly?', 'Hold it steady', ['Hide it away', 'Drop it down'], 'Holding up your picture lets everyone see.'),
    ('do-10', 'What voice level helps a family member hear you?', 'Clear calm voice', ['Tiny silent grin', 'Giant loud shout'], 'A calm clear voice is easy to understand.'),
    ('do-11', 'Should Show and Tell share your home address?', 'No, use a toy', ['Yes, read all', 'Post it wide'], 'Keep personal details strictly offline.'),
    ('do-12', 'How do listeners show kindness after you share?', 'Smile and clap', ['Turn away quickly', 'Talk over you'], 'Listening kindly helps speakers feel proud!'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:describing-your-object')

# Practice (6 + 6)
prA_slots = places(6, 3, 7043)
prA_items = [
    ('play-st-1', 'Word for "Look!":', '¡Mira!', ['¡Ropa!', '¡Pez!'], '¡Mira! = Look!'),
    ('play-st-2', 'Word for "It is":', 'Es', ['Sol', 'Pez'], 'Es = it is.'),
    ('play-st-3', 'Word for "I have":', 'Tengo', ['Llueve', 'Bailar'], 'Tengo = I have.'),
    ('play-st-4', 'Word for "favorite":', 'Favorito', ['Estrella', 'Chullo'], 'Favorito = favorite.'),
    ('play-st-5', 'Kind ending word:', '¡Gracias!', ['¡Juguete!', '¡Andenes!'], '¡Gracias! = Thank you!'),
    ('play-st-6', 'Say "It is a cat":', 'Es un gato', ['Es un pato', 'Es una flor'], 'Es un gato.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:show-and-tell-starters')

prB_slots = places(6, 3, 7044)
prB_items = [
    ('play-do-1', 'Describe a blue flower:', 'Flor azul', ['Casa roja', 'Gato gris'], 'Flor azul.'),
    ('play-do-2', 'Describe a big tree:', 'Árbol grande', ['Nube pequeña', 'Flor blanca'], 'Árbol grande.'),
    ('play-do-3', 'Describe a small fish:', 'Pez pequeño', ['Rana grande', 'Pato negro'], 'Pez pequeño.'),
    ('play-do-4', 'Describe a green frog:', 'Rana verde', ['Flor azul', 'Sol rojo'], 'Rana verde.'),
    ('play-do-5', 'Good item to show:', 'Toy animal', ['Home password', 'Street map'], 'Toys/drawings keep privacy safe.'),
    ('play-do-6', 'Best speaking voice:', 'Calm, clear', ['Whisper zero', 'Giant scream'], 'Calm clear voice.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:describing-your-object')

L.set_checks('show-and-tell-starters', 'describing-your-object')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes preparing and sharing one item with a parent',
    'howToIntroduce': [
        'Privacy-first design: choose a toy, drawing, book, or fruit — no real personal info, photos, or addresses needed.',
        'Gentle grammar note: in Spanish, color words usually follow the noun (flor azul, pato amarillo) and un/una match noun gender naturally through modeling — zero grammar drilling required in Kindergarten!',
        'Pronunciation guides: ¡mira! (MEE-rah), es (ehs), tengo (TEHN-goh), un/una (oon/OO-nah), favorito (fah-boh-REE-toh), ¡gracias! (GRAH-syahs).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Putting color before the noun ("azul flor") because of English word order.',
            'coachingPrompt': 'Model gently: "In Spanish the object comes first: ¡flor azul!"',
        },
        {
            'misconception': 'Thinking a single Spanish word is not enough for Show and Tell.',
            'coachingPrompt': 'Celebrate! Holding up a toy duck and saying "Pato!" or "¡Mira, pato!" is an awesome K start.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on Show-and-Tell starters and 4 on describing objects. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on Show-and-Tell starters and 3 on describing objects. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Spanish Show and Tell mission (parent-observed)',
        'rounds': ['Practice run', 'Show-and-Tell share'],
        'practiceLabel': 'Words shared',
        'steps': [
            'Let your child pick ONE toy, drawing, book, or fruit from home.',
            'Help rehearse a starter ("¡Hola! ¡Mira! Es un/una ___." or simply one clear Spanish word).',
            'Watch your child share with a grown-up or willing family member and finish with "¡Gracias!".',
        ],
        'checklist': [
            {'skill': 'Shows the item clearly', 'lookFor': 'Holds up the drawing/toy so the listener can see it.'},
            {'skill': 'Shares one Spanish word or phrase', 'lookFor': 'Says a matching memorized word or short starter phrase aloud.'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
