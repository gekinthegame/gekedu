"""Kindergarten Spanish M3-L03 (WL.K12.NM.3.7): Stand Up, Sit Down: Answering Directions."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    3,
    3,
    'Stand Up, Sit Down: Answering Directions',
    'gk.spanish.nm.k_do_directions',
    'WL.K12.NM.3.7',
    ['WL.K12.NM.1.6'],
)

L.text(
    'goal',
    'g-world',
    'Pip invites you to a gentle Simon Says (Simón dice) round by the springs! '
    'You already practiced hearing directions in Map 1—now you will respond quickly AND answer politely with ¡Sí! or ¡Listo! (Ready!). '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can understand simple Spanish directions and respond with the right action and polite ready words.',
)
L.items(
    'goal',
    'g-before',
    [
        'Clear a safe small space beside your chair.',
        'A grown-up reads each direction aloud slowly and waits for your action and reply!',
    ],
)
L.word('g-word1', 'Toca [TOH-kah]', 'Touch! (Like: Toca tu cabeza = Touch your head.)')
L.word('g-word2', 'Señala [seh-NYAH-lah]', 'Point to! (Remember ñ sounds like ny.)')
L.word('g-word3', 'Levanta la mano [leh-BAHN-tah lah MAH-noh]', 'Raise your hand!')
L.word('g-word4', '¡Listo! / ¡Lista! [LEE-stoh / LEE-stah]', 'Ready! (Say listo or lista after following a step.)')
L.word('g-word5', '¡Muy bien! [MWEE BYEHN]', 'Very good! (What a helper says to cheer you on.)')

L.text('teach', 't-head', 'Hear, Do, and Answer!')
L.text('teach', 't-1', '1. Action starters: Toca (touch), señala (point to), levanta la mano (raise your hand).')
L.text('teach', 't-2', '2. Pair them with Map 1 body & room words: Toca tu cabeza (touch head), señala el libro (point to book), levántate (stand up), siéntate (sit down).')
L.text('teach', 't-3', '3. Answer politely! When done, smile and say "¡Listo!" or "¡Sí, gracias!" If you need one more second, say "Ayuda, por favor" or "Más despacio" (slower)!')
L.text('teach', 't-4', '4. Remember: Answering a direction means DOING the matching action AND responding kindly.')

L.text('worked', 'w1-intro', 'Worked Example 1: Pip says "Toca tus ojos" [TOH-kah toos OH-hohs]. How do you respond?')
L.step('w1-s1', 'Toca means touch, and ojos means eyes.')
L.step('w1-s2', 'Point gently near your eyes and say "¡Listo!"')

L.text('worked', 'w2-intro', 'Worked Example 2: A direction feels too fast. Which polite response helps?')
L.step('w2-s1', 'It is always smart to ask for help when directions feel fast.')
L.step('w2-s2', 'Say kindly: "Más despacio, por favor" (Slower, please) or "Ayuda, por favor!"')

# Guided (3)
L.one(
    'gp1',
    'Your helper says "Toca tu cabeza." What should you do?',
    ['Touch your head', 'Spin in circles', 'Go to sleep'],
    1,
    'Toca means touch, and cabeza means head.',
    'guided',
    hint='Listen for the body word you learned in Map 1.',
)
L.one(
    'gp2',
    'Which word politely says "Ready!" after finishing a direction?',
    ['Noche', '¡Listo!', 'Lunes'],
    2,
    '¡Listo! / ¡Lista! means ready.',
    'guided',
    hint='Pick the joyful L-word showing you are all set.',
)
L.one(
    'gp3',
    'Your helper says "Levanta la mano." What moves?',
    ['Your shoe', 'Your knee', 'Your hand'],
    3,
    'Levanta la mano means raise your hand.',
    'guided',
    hint='Look for the familiar word "mano."',
)

# Independent (6)
L.one(
    'ip1',
    'What does "Señala el libro" ask you to do?',
    ['Point to the book', 'Stand on a chair', 'Wave to the moon'],
    1,
    'Señala means point to; libro means book.',
    'independent',
)
L.one(
    'ip2',
    'If a direction is too fast, what polite phrase asks for help?',
    ['Hasta luego', 'Más despacio', 'Buenas tardes'],
    2,
    'Más despacio means more slowly.',
    'independent',
)
L.one(
    'ip3',
    'Your helper cheers "¡Muy bien!" after you follow a step. What does that mean?',
    ['Go away', 'Wait here', 'Very good'],
    3,
    '¡Muy bien! means very good.',
    'independent',
)
L.one(
    'ip4',
    'Your helper says "Siéntate, por favor." Best response?',
    ['Sit down kindly', 'Jump on a bed', 'Run outside'],
    1,
    'Siéntate means sit down.',
    'independent',
)
L.one(
    'ip5',
    'How does the ñ sound in "señala"?',
    ['Like t', 'Like ny', 'Like z'],
    2,
    'The ñ sounds like ny: seh-NYAH-lah.',
    'independent',
)
L.one(
    'ip6',
    'Which command uses "toca"?',
    ['Stop walking', 'Look outside', 'Touch gently'],
    3,
    'Toca means touch.',
    'independent',
)

L.written(
    'ae1',
    'Play a 3-turn round of Simón dice with a grown-up: respond to "Toca tu cabeza," "Levanta la mano," and "Señala la mesa," saying "¡Listo!" after each turn!',
    'Observe accurate physical responses plus one spoken ready/polite reply.',
    'Child touched head, raised hand, pointed to the table, and smiled saying "¡Listo!"',
    'apply',
)
L.written(
    'ext1',
    'Practice asking nicely when a direction is fast: say "Más despacio, por favor" once, then follow the slow direction!',
    'Verify polite request phrasing and accurate response to the slowed command.',
    'Child said "Más despacio, por favor" and then tapped manos calmly.',
    'extension',
)

# Pool A: classroom-commands (12) — unique right labels
pA_slots = places(12, 3, 6031)
pA_items = [
    ('cc-01', 'Which word means "touch"?', 'Toca', ['Mira', 'Para'], 'Toca means touch.'),
    ('cc-02', 'Which word means "point to"?', 'Señala', ['Camina', 'Escucha'], 'Señala means point to.'),
    ('cc-03', 'Which phrase means "raise your hand"?', 'Levanta la mano', ['Toca tu cabeza', 'Señala la ventana'], 'Levanta la mano raises a hand.'),
    ('cc-04', 'Which direction asks you to touch your head?', 'Toca tu cabeza', ['Señala la ventana', 'Toca tus dos pies'], 'Toca tu cabeza.'),
    ('cc-05', 'Which direction asks you to point at a chair?', 'Señala la silla', ['Levanta la mano', 'Toca el corazón'], 'Señala la silla.'),
    ('cc-06', 'Which direction asks you to sit down?', 'Siéntate', ['Levántate', 'Aplaude'], 'Siéntate means sit down.'),
    ('cc-07', 'Which direction asks you to stand up?', 'Levántate', ['Siéntate', 'Escucha'], 'Levántate means stand up.'),
    ('cc-08', 'You hear "Toca tu boca." You touch your:', 'Mouth', ['Elbow', 'Chair'], 'Boca means mouth.'),
    ('cc-09', 'You hear "Señala la flor." You point to a:', 'Flower', ['Window', 'Pencil'], 'Flor means flower.'),
    ('cc-10', 'You hear "Toca el libro." You touch a:', 'Book', ['Shoe', 'Lamp'], 'Libro means book.'),
    ('cc-11', 'You hear "Señala la luna." You point toward:', 'The moon', ['The sink', 'The fork'], 'Luna means moon.'),
    ('cc-12', 'Sound guide for "toca"?', 'TOH-kah', ['TAH-lah', 'TEE-soh'], 'Toca sounds like TOH-kah.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:classroom-commands')

# Pool B: polite-responses (12)
pB_slots = places(12, 3, 6032)
pB_items = [
    ('pr-01', 'Word meaning "ready"?', 'Listo', ['Nueve', 'Cuatro'], 'Listo / lista means ready.'),
    ('pr-02', 'Phrase meaning "very good"?', 'Muy bien', ['Por favor', 'Con calma'], 'Muy bien cheers someone on.'),
    ('pr-03', 'Phrase meaning "more slowly"?', 'Más despacio', ['Buenas noches', 'Hasta mañana'], 'Más despacio asks for slower speech.'),
    ('pr-04', 'When you finish a step, answer:', '¡Listo!', ['¡Pato!', '¡Gato!'], 'Say ¡Listo! or ¡Lista! when ready.'),
    ('pr-05', 'When a direction feels too fast, ask:', 'Más despacio, por favor', ['Adiós, nos vemos pronto', 'Buenas tardes, mi amigo'], 'Asking calmly for slower speech helps.'),
    ('pr-06', 'When you did NOT catch the word, say:', 'Ayuda, por favor', ['Buenos días, señor', 'Muchas gracias, Pip'], 'Asking for help is polite and smart.'),
    ('pr-07', 'Helper says "¡Muy bien!" Meaning?', 'Great job', ['Sit down', 'Close door'], '¡Muy bien! means very good.'),
    ('pr-08', 'Helper says "Escucha y toca." Steps?', 'Listen, touch', ['Sleep, sneeze', 'Jump and smile'], 'Escucha = listen, toca = touch.'),
    ('pr-09', 'Helper says "Levanta la mano y espera." First step?', 'Raise hand', ['Clap loud', 'Walk home'], 'Raise your hand first.'),
    ('pr-10', 'What helps others know you heard a direction?', 'Do the action', ['Ignore voices', 'Walk away'], 'Action + polite reply confirm understanding.'),
    ('pr-11', 'Which sound matches ñ in "señala"?', 'ny sound', ['zz sound', 'kk sound'], 'The ñ sounds like ny: seh-NYAH-lah.'),
    ('pr-12', 'Pronunciation guide for "¡Listo!"?', 'LEE-stoh', ['LAH-stah', 'LOO-toh'], 'Listo sounds like LEE-stoh.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:polite-responses')

# Practice (6 + 6)
prA_slots = places(6, 3, 6033)
prA_items = [
    ('play-cc-1', 'Word for "touch":', 'Toca', ['Mira', 'Para'], 'Toca = touch.'),
    ('play-cc-2', 'Word for "point to":', 'Señala', ['Camina', 'Aplaude'], 'Señala = point to.'),
    ('play-cc-3', 'Phrase "raise your hand":', 'Levanta la mano', ['Señala el libro', 'Toca las manos'], 'Raise your hand.'),
    ('play-cc-4', 'Action for "toca tu boca":', 'Touch mouth', ['Clap loudly', 'Walk slowly'], 'Boca = mouth.'),
    ('play-cc-5', 'Action for "señala el sol":', 'Point to sun', ['Sit on rug', 'Touch knee'], 'Sol = sun.'),
    ('play-cc-6', 'Sound of ñ in señala:', 'Like ny', ['Like zz', 'Like th'], 'The ñ sounds like ny.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:classroom-commands')

prB_slots = places(6, 3, 6034)
prB_items = [
    ('play-pr-1', 'Word for "ready":', 'Listo', ['Cuatro', 'Nueve'], 'Listo = ready.'),
    ('play-pr-2', 'Phrase "very good":', 'Muy bien', ['De nada', 'Perdón'], 'Muy bien = very good.'),
    ('play-pr-3', 'Ask for slower speech:', 'Más despacio', ['Buenas noches', 'Hasta mañana'], 'Más despacio = slower.'),
    ('play-pr-4', 'Polite help phrase:', 'Ayuda, por favor', ['Buenos días, Pip', 'Hasta mañana, Pip'], 'Ask politely for help.'),
    ('play-pr-5', 'Action for "siéntate":', 'Sit down', ['Stand up', 'Jump out'], 'Siéntate = sit down.'),
    ('play-pr-6', 'Action for "levántate":', 'Stand up', ['Sit down', 'Walk far'], 'Levántate = stand up.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:polite-responses')

L.set_checks('classroom-commands', 'polite-responses')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Build directly on Map 1 M1-L05! Add touch (toca), point (señala), and polite ready/slower replies (¡Listo!, Más despacio, por favor).',
        'Pronunciation guides: toca (TOH-kah), señala (seh-NYAH-lah), levanta la mano (leh-BAHN-tah lah MAH-noh), listo (LEE-stoh), muy bien (MWEE BYEHN).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Feeling shy about saying "Más despacio, por favor."',
            'coachingPrompt': 'Practice asking for slower speech playfully—even grown-ups love asking speakers to slow down!',
        },
        {
            'misconception': 'Mixing up toca (touch) and señala (point).',
            'coachingPrompt': 'Tap softly on toca and extend a detective pointer finger on señala.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on classroom commands and 4 on polite responses. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on classroom commands and 3 on polite responses. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
