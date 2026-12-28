"""Kindergarten Spanish M4-L05 (WL.K12.NM.9.1): Hello in Spanish: Home or Community Practice.

Capstone K Spanish lesson (20/20!). Hands-on mission: game: null.
Safety guardrail: AT-HOME pretend market/café or willing family member option required;
never ask or pressure a child to approach or contact outsiders without a parent.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    4,
    5,
    'Hello in Spanish: Home or Community Practice',
    'gk.spanish.nm.k_say_hello_community',
    'WL.K12.NM.9.1',
    ['WL.K12.NM.3.1', 'WL.K12.NM.1.2'],
)

L.text(
    'goal',
    'g-world',
    'Camila sets up a tiny pretend fruit stand beside the sunny terrace—you made it to the VERY last Kindergarten Spanish lesson! '
    'You can use your Spanish greetings and polite words right at home in a pretend market, with a willing family member, '
    'or during a parent-led visit to a library story hour! '
    'Safety rule: you NEVER talk to strangers alone—grown-ups always lead any outing. '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can use a friendly Spanish greeting or polite word in a safe everyday moment at home or with a parent.',
)
L.items(
    'goal',
    'g-before',
    [
        'Choose Option A (pretend home market with toys/fruit), Option B (greet a willing family member), or Option C (parent-led library/community moment).',
        'Practice ¡Hola!, por favor, gracias, de nada, and ¡adiós! together first.',
    ],
)
L.word('g-word1', 'Mercado [mehr-KAH-doh]', 'Market — fun to pretend-play with toy fruits at home!')
L.word('g-word2', 'Saludo [sah-LOO-doh]', 'Greeting (like ¡Hola! or Buenos días).')
L.word('g-word3', 'Por favor [pohr fah-BOHR] / Gracias [GRAH-syahs]', 'Please / Thank you.')
L.word('g-word4', 'De nada [deh NAH-dah]', 'You are welcome!')
L.word('g-word5', 'Comunidad [koh-moo-nee-DAHD]', 'Community (home, family, library, neighborhood friends).')
L.word('g-word6', 'Ayuda [ah-YOO-dah]', 'Help (asking politely for help!).')

L.text('teach', 't-head', 'Bring Your Kindergarten Spanish to Life!')
L.text('teach', 't-1', '1. Pretend Home Market (safe Option A!): Line up 3 toys or pieces of fruit. One person is the shopper: "¡Hola! Una manzana, por favor." The helper answers: "¡Aquí tienes!" Shopper says: "¡Gracias!" Helper says: "¡De nada! ¡Adiós!"')
L.text('teach', 't-2', '2. Family Greeting (safe Option B!): Greet a willing family member at home in the morning ("¡Buenos días!") or wave kindly when saying goodbye ("¡Adiós!").')
L.text('teach', 't-3', '3. Parent-Led Outing (optional Option C!): ONLY with a parent right beside you, say a smiling "¡Hola!" or "¡Gracias!" at a friendly library story hour or neighborhood shop where Spanish is welcomed.')
L.text('teach', 't-4', '4. Safety first! Kindergarteners never approach strangers alone or share personal details like last names or home addresses.')

L.text('worked', 'w1-intro', 'Worked Example 1: At your pretend home market, someone hands you a toy orange. What polite Spanish word fits?')
L.step('w1-s1', 'Remember: por favor asks, gracias thanks, de nada replies.')
L.step('w1-s2', 'Say "¡Gracias!" with a big smile!')

L.text('worked', 'w2-intro', 'Worked Example 2: You are practicing Spanish on a quiet rainy afternoon with just one grown-up at home. Can you still finish this lesson?')
L.step('w2-s1', 'Home pretend markets and family greetings count completely!')
L.step('w2-s2', 'Set up 2 stuffed animals and run your "¡Hola! / ¡Gracias! / ¡Adiós!" market right at home.')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish word means "market"?',
    ['Mercado', 'Ronda', 'Nube'],
    1,
    'Mercado [mehr-KAH-doh] means market.',
    'guided',
    hint='Pick the word where shoppers buy fruit and veggies.',
)
L.one(
    'gp2',
    'What is a polite Spanish reply after someone says "¡Gracias!"?',
    ['¡Adiós!', 'De nada', 'Llueve'],
    2,
    'De nada [deh NAH-dah] means "You are welcome!"',
    'guided',
    hint='It is a gentle two-word polite answer.',
)
L.one(
    'gp3',
    'Which choice is ALWAYS safe for practicing Spanish greetings?',
    ['Walking off alone', 'Texting strangers', 'At-home pretend market'],
    3,
    'A pretend home market or parent-led moment keeps children completely safe.',
    'guided',
    hint='Stay right at home or right beside your grown-up.',
)

# Independent (6)
L.one(
    'ip1',
    'Which word means "greeting"?',
    ['Saludo', 'Papa', 'Baile'],
    1,
    'Saludo [sah-LOO-doh] means greeting.',
    'independent',
)
L.one(
    'ip2',
    'Which word means "help"?',
    ['Casa', 'Ayuda', 'Pez'],
    2,
    'Ayuda [ah-YOO-dah] means help.',
    'independent',
)
L.one(
    'ip3',
    'Which polite phrase means "please"?',
    ['Buenos días', 'De nada', 'Por favor'],
    3,
    'Por favor [pohr fah-BOHR] means please.',
    'independent',
)
L.one(
    'ip4',
    'Which word means "community"?',
    ['Comunidad', 'Juguete', 'Chullo'],
    1,
    'Comunidad [koh-moo-nee-DAHD] means community.',
    'independent',
)
L.one(
    'ip5',
    'Who should ALWAYS stay beside a kindergartener in public places?',
    ['Nobody nearby', 'A trusted parent', 'A passing puppy'],
    2,
    'Parents lead every community visit—never approach outsiders alone.',
    'independent',
)
L.one(
    'ip6',
    'In a pretend market, how do you greet the toy shopkeeper?',
    ['Grab and run', 'Stay silent', 'Say ¡Hola!'],
    3,
    'Starting with a friendly ¡Hola! uses polite Spanish right away!',
    'independent',
)

L.written(
    'ae1',
    'Everyday Spanish mission (grown-up checks): Use ONE Spanish greeting or polite word in a safe moment: Option A = pretend home market with toys/fruit, Option B = greeting a willing family member at home, OR Option C = optional parent-led library/community moment. Grown-up notes the setting and phrase used!',
    'Observe safe, polite use of at least one Spanish greeting/courtesy phrase in a home pretend play, family, or parent-led community setting.',
    'Setting: kitchen pretend market with stuffed bear. Phrases used: "¡Hola! Manzana, por favor. ¡Gracias! ¡De nada!"',
    'apply',
)
L.written(
    'ext1',
    'Celebrate completing ALL 20 Kindergarten Spanish lessons! Pick your 3 favorite Spanish words from Maps 1–4 and teach them to a stuffed animal or willing family member.',
    'Verify child shares three learned words accurately with pride.',
    '¡Hola!, pato, y ¡gracias! (child chose favorite learned words from Maps 1–4).',
    'extension',
)

# Pool A: market-and-greeting-words (12) — unique right labels, balanced lengths
pA_slots = places(12, 3, 7051)
pA_items = [
    ('mg-01', 'Which word names a market?', 'Mercado', ['Estrella', 'Abrigo'], 'Mercado means market.'),
    ('mg-02', 'Which word names a greeting?', 'Saludo', ['Chullo', 'Flor'], 'Saludo means greeting.'),
    ('mg-03', 'Pick the Spanish word for "help":', 'Ayuda', ['Silla', 'Estrella'], 'Ayuda means help.'),
    ('mg-04', 'Pick the Spanish word for "community":', 'Comunidad', ['Restaurante', 'Abrigo'], 'Comunidad means community.'),
    ('mg-05', 'Which phrase means "please"?', 'Por favor', ['Las flores', 'La casa'], 'Por favor means please.'),
    ('mg-06', 'Which phrase means "you are welcome"?', 'De nada', ['Hace sol', 'Es azul'], 'De nada means you are welcome.'),
    ('mg-07', 'Which phrase says "Thank you"?', '¡Gracias!', ['¡Elefante!', '¡Casa!'], '¡Gracias! means Thank you!'),
    ('mg-08', 'Which phrase starts a morning greeting?', 'Buenos días', ['¡Adiós, amigo!', 'Tres gatos'], 'Buenos días greets someone in the morning.'),
    ('mg-09', 'Which word ends a friendly goodbye?', '¡Adiós!', ['¡Ventana!', '¡Papa!'], '¡Adiós! says goodbye.'),
    ('mg-10', 'How do you pronounce "mercado"?', 'mehr-KAH-doh', ['moo-KAH-toh', 'mee-RAH-soh'], 'Mercado sounds like mehr-KAH-doh.'),
    ('mg-11', 'How do you pronounce "ayuda"?', 'ah-YOO-dah', ['eh-OO-tah', 'ah-WEE-nah'], 'Ayuda sounds like ah-YOO-dah.'),
    ('mg-12', 'How do you pronounce "de nada"?', 'deh NAH-dah', ['dee NOH-doh', 'dah NEE-doh'], 'De nada sounds like deh NAH-dah.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:market-and-greeting-words')

# Pool B: safe-practice-choices (12) — unique right labels, balanced lengths
pB_slots = places(12, 3, 7052)
pB_items = [
    ('sp-01', 'A safe rainy-day way to practice greetings is:', 'Pretend market', ['Solo street walk', 'Empty park trip'], 'Pretend play at home counts completely!'),
    ('sp-02', 'Who must join a child on any community visit?', 'A trusted adult', ['A toy robot', 'A wild bird'], 'Always stay right beside a parent or trusted adult.'),
    ('sp-03', 'Which home listener can welcome your "¡Hola!"?', 'Willing sibling', ['Locked front door', 'Empty hallway'], 'Greeting willing family members is joyful and safe.'),
    ('sp-04', 'Which info stays private when greeting someone?', 'Home address', ['Polite smile', 'Wave hello'], 'Never share addresses or private details with outsiders.'),
    ('sp-05', 'When asking for a toy orange, say:', 'Por favor', ['Rude grab', 'Loud stomp'], 'Por favor asks politely.'),
    ('sp-06', 'When someone helps you tidy toys, say:', '¡Muchas gracias!', ['¡Qué frío hoy!', '¡Buenas noches!'], 'Thanking helpers builds kindness.'),
    ('sp-07', 'Is waving and smiling ok if you feel shy?', 'Always fine', ['Never allowed', 'Big mistake'], 'A friendly wave is always a polite greeting.'),
    ('sp-08', 'Which public place works WITH a parent beside you?', 'Library story', ['Busy highway', 'Dark alley'], 'Parent-led library story hours are safe community spots.'),
    ('sp-09', 'What does a parent log on the mission card?', 'Setting & phrase', ['Bank account', 'Secret code'], 'Record only the practice setting and Spanish phrase used.'),
    ('sp-10', 'What helps you remember phrases before practicing?', 'Say it twice', ['Hide the card', 'Skip all prep'], 'Practicing aloud once or twice builds confidence!'),
    ('sp-11', 'Which phrase politely finishes your pretend shop?', '¡Adiós, amigo!', ['¡No quiero más!', '¡Dame todo ya!'], 'A warm goodbye wraps up every visit nicely.'),
    ('sp-12', 'How does kindness show in any language?', 'Gentle tone', ['Mean yell', 'Loud rushing'], 'Warm tone and smiles shine in every community.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:safe-practice-choices')

# Practice (6 + 6)
prA_slots = places(6, 3, 7053)
prA_items = [
    ('play-mg-1', 'Word for market:', 'Mercado', ['Estrella', 'Zapato'], 'Mercado = market.'),
    ('play-mg-2', 'Word for greeting:', 'Saludo', ['Chullo', 'Zapato'], 'Saludo = greeting.'),
    ('play-mg-3', 'Word for help:', 'Ayuda', ['Silla', 'Estrella'], 'Ayuda = help.'),
    ('play-mg-4', 'Word for community:', 'Comunidad', ['Restaurante', 'Abrigo'], 'Comunidad = community.'),
    ('play-mg-5', 'Phrase for please:', 'Por favor', ['Hace sol', 'Es azul'], 'Por favor = please.'),
    ('play-mg-6', 'Reply to gracias:', 'De nada', ['Bicicleta', 'Zapato'], 'De nada = you are welcome.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:market-and-greeting-words')

prB_slots = places(6, 3, 7054)
prB_items = [
    ('play-sp-1', 'Safe home option:', 'Toy market', ['Solo outing', 'Dark street'], 'Pretend home market.'),
    ('play-sp-2', 'Outing companion:', 'Trusted adult', ['Empty wagon', 'Paper kite'], 'Parent leads outings.'),
    ('play-sp-3', 'Keep offline:', 'Home address', ['Warm friendly', 'Kind wave'], 'Protect private info.'),
    ('play-sp-4', 'Friendly morning line:', 'Buenos días', ['Muchas gracias', 'Pequeño sol'], 'Morning greeting.'),
    ('play-sp-5', 'Friendly goodbye:', '¡Adiós!', ['¡Elefante!', '¡Mira!'], 'Goodbye.'),
    ('play-sp-6', 'Shy greeting option:', 'Wave & smile', ['Walk far off', 'Loud shouting'], 'Wave and smile works!'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:safe-practice-choices')

L.set_checks('market-and-greeting-words', 'safe-practice-choices')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes pretend home market or parent-led greeting',
    'howToIntroduce': [
        'Safety & at-home guardrail: Option A (pretend home market) and Option B (greeting a willing family member) complete WL.K12.NM.9.1 fully at home — zero requirement to talk to outsiders. Option C (library story hour / community visit) is optional and strictly parent-led.',
        'Congratulations! This wraps up all 20 Kindergarten Spanish lessons (Maps 1–4). Keep logging phrases lightly—joyful confidence beats perfection.',
        'Pronunciation guides: mercado (mehr-KAH-doh), saludo (sah-LOO-doh), por favor (pohr fah-BOHR), gracias (GRAH-syahs), de nada (deh NAH-dah), comunidad (koh-moo-nee-DAHD), ayuda (ah-YOO-dah).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking children must visit a store or greet strangers to finish NM.9.1.',
            'coachingPrompt': 'Pretend fruit stands at home with toys or greeting a willing sibling/grandparent counts 100%!',
        },
        {
            'misconception': 'Pressuring a shy child to speak out loud to outsiders.',
            'coachingPrompt': 'A wave and a smile—or practicing safely at home—honors every child’s comfort and safety.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on market/greeting words and 4 on safe practice choices. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on market/greeting words and 3 on safe practice choices. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Home or community Spanish greeting mission (parent-observed)',
        'rounds': ['Warm-up round', 'Real or pretend moment'],
        'practiceLabel': 'Setting & phrase logged',
        'steps': [
            'Choose Option A (pretend home market with toys/fruit), Option B (willing family member greeting), or Option C (optional parent-led library/community moment).',
            'Rehearse one greeting/polite phrase together (e.g., ¡Hola!, por favor, gracias, de nada, ¡adiós!).',
            'Log the safe setting and phrase used (no personal details or addresses).',
        ],
        'checklist': [
            {'skill': 'Uses a greeting or polite word', 'lookFor': 'Says or waves with at least one matching Spanish greeting/courtesy phrase.'},
            {'skill': 'Practices safely', 'lookFor': 'Stays at home or directly with a trusted parent/adult; keeps personal details private.'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
