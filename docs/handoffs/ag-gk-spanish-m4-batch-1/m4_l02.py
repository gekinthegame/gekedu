"""Kindergarten Spanish M4-L02 (WL.K12.NM.8.3): Party Days Here and There.

Equity guardrail (#2697): Compares documented cultural celebration elements with a celebration
from the learner's own UNNAMED home, neighborhood, or community (zero forced disclosures).
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    4,
    2,
    'Party Days Here and There',
    'gk.spanish.nm.k_celebrations',
    'WL.K12.NM.8.3',
    ['WL.K12.NM.6.1'],
)

L.text(
    'goal',
    'g-world',
    'Camila hears cheerful music floating across the plaza during a family festival day! '
    'Across Peru and other Spanish-speaking countries, celebrations (fiestas) bring families and friends together with music, food, and dancing. '
    'Today you can compare one festival detail with any special day from your own unnamed home, neighborhood, or community—whatever you enjoy celebrating! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can name celebration words in Spanish and notice what is similar and different across special days.',
)
L.items(
    'goal',
    'g-before',
    [
        'Read each Spanish celebration word slowly with a grown-up.',
        'Pick any special day you like (birthday, picnic, harvest day, or a pretend party!) to compare—you never have to share private family details.',
    ],
)
L.word('g-word1', 'Fiesta [FYEHS-tah]', 'Celebration or party!')
L.word('g-word2', 'Música [MOO-see-kah] / Baile [BAH-ee-leh]', 'Music / Dance.')
L.word('g-word3', 'Comida [koh-MEE-dah]', 'Food (shared meals bring people together!).')
L.word('g-word4', 'Familia [fah-MEE-lyah] / Amigo [ah-MEE-goh]', 'Family / Friend (or amiga [ah-MEE-gah]).')
L.word('g-word5', 'Cumpleaños [koom-pleh-AH-nyohs]', 'Birthday (ñ sounds like ny!).')

L.text('teach', 't-head', 'What Do Celebrations Share?')
L.text('teach', 't-1', '1. In Peru and many Spanish-speaking communities, festivals (fiestas) often celebrate music (música), dance (baile), community heritage, harvest seasons, or birthdays (cumpleaños).')
L.text('teach', 't-2', '2. What is often SIMILAR? People gather with family (familia) or friends (amigos), enjoy special food (comida), hear happy music, and share kind wishes!')
L.text('teach', 't-3', '3. What can be DIFFERENT? Songs, foods, decorations, clothes, weather, and dates vary from town to town—even inside the same country!')
L.text('teach', 't-4', '4. Respect rule: Different celebrations are wonderful—we compare with curiosity and kindness, never calling one "weird" or "better."')

L.text('worked', 'w1-intro', 'Worked Example 1: One Andean harvest gathering has panpipe music and corn. A neighborhood picnic has guitars and sandwiches. What is SIMILAR?')
L.step('w1-s1', 'Different instruments and different foods are shown.')
L.step('w1-s2', 'BOTH bring people together for música (music) and comida (food)!')

L.text('worked', 'w2-intro', 'Worked Example 2: You want to wish a friend a happy birthday in Spanish. Which word means "birthday"?')
L.step('w2-s1', 'Fiesta means any party; cumpleaños means birthday specifically.')
L.step('w2-s2', 'Say ¡Feliz cumpleaños! [feh-LEES koom-pleh-AH-nyohs].')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish word means "party" or "celebration"?',
    ['Fiesta', 'Silla', 'Nube'],
    1,
    'Fiesta [FYEHS-tah] means party or celebration.',
    'guided',
    hint='It starts with F and sounds like a joyful festival.',
)
L.one(
    'gp2',
    'Which word means "food"?',
    ['Baile', 'Comida', 'Amigo'],
    2,
    'Comida [koh-MEE-dah] means food.',
    'guided',
    hint='Think of sharing yummy dishes on a special day.',
)
L.one(
    'gp3',
    'How should we talk about celebrations that look different from ours?',
    ['Laugh loudly', 'Call them silly', 'Stay curious and kind'],
    3,
    'Kind curiosity respects every community’s traditions.',
    'guided',
    hint='Pick the welcoming, respectful response.',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish word means "music"?',
    ['Música', 'Papa', 'Ropa'],
    1,
    'Música [MOO-see-kah] means music.',
    'independent',
)
L.one(
    'ip2',
    'Which Spanish word means "dance"?',
    ['Casa', 'Baile', 'Sol'],
    2,
    'Baile [BAH-ee-leh] means dance.',
    'independent',
)
L.one(
    'ip3',
    'Which word means "birthday"?',
    ['Juguete', 'Andenes', 'Cumpleaños'],
    3,
    'Cumpleaños [koom-pleh-AH-nyohs] means birthday.',
    'independent',
)
L.one(
    'ip4',
    'Which word means "family"?',
    ['Familia', 'Pato', 'Flor'],
    1,
    'Familia [fah-MEE-lyah] means family.',
    'independent',
)
L.one(
    'ip5',
    'What is often similar between two different community celebrations?',
    ['Identical weather', 'Gathering with food', 'Exact same date'],
    2,
    'Sharing food, music, and time with loved ones connects celebrations worldwide.',
    'independent',
)
L.one(
    'ip6',
    'Which letter inside "cumpleaños" makes the "ny" sound?',
    ['Letter c', 'Letter m', 'Letter ñ'],
    3,
    'The tilde letter ñ always sounds like "ny."',
    'independent',
)

L.written(
    'ae1',
    'Think of ONE special day from your own unnamed home, neighborhood, or community (or a fun pretend birthday!). Tell a grown-up one thing that is SIMILAR to a fiesta (like música, comida, or familia) and one thing that is DIFFERENT (like a favorite song or food).',
    'Observe respectful comparison naming one similarity and one difference — zero private names or religious disclosures required.',
    'Both celebrations have música and comida; ours has a backyard cake while a Cusco plaza festival can have highland dances.',
    'apply',
)
L.written(
    'ext1',
    'Practice wishing a stuffed animal happy birthday in Spanish: "¡Feliz cumpleaños!" (Say it gently with a clap!)',
    'Verify clear attempt at ¡Feliz cumpleaños!',
    '¡Feliz cumpleaños, osito!',
    'extension',
)

# Pool A: celebration-words (12) — unique right labels, balanced lengths
pA_slots = places(12, 3, 7021)
pA_items = [
    ('cw-01', 'Which word means "party" or "celebration"?', 'Fiesta', ['Casa', 'Ventana'], 'Fiesta means celebration/party.'),
    ('cw-02', 'Which word means "music"?', 'Música', ['Silla', 'Estrella'], 'Música means music.'),
    ('cw-03', 'Which word means "dance"?', 'Baile', ['Árbol', 'Naranja'], 'Baile means dance.'),
    ('cw-04', 'Pick the Spanish word for "food":', 'Comida', ['Chullo', 'Flor'], 'Comida means food.'),
    ('cw-05', 'Pick the Spanish word for "family":', 'Familia', ['Zapato', 'Pato'], 'Familia means family.'),
    ('cw-06', 'Which word means "friend"?', 'Amigo', ['Abrigo', 'Manzana'], 'Amigo (or amiga) means friend.'),
    ('cw-07', 'Pick the Spanish word for "birthday":', 'Cumpleaños', ['Ventana', 'Pájaro'], 'Cumpleaños means birthday.'),
    ('cw-08', 'Which phrase means "Happy birthday!"?', 'Feliz cumpleaños', ['Muchas gracias', 'Buenos días'], '¡Feliz cumpleaños! wishes happy birthday.'),
    ('cw-09', 'How do you pronounce "fiesta"?', 'FYEHS-tah', ['FOO-toh', 'FEE-ah-sah'], 'Fiesta sounds like FYEHS-tah.'),
    ('cw-10', 'How does "ñ" sound inside "cumpleaños"?', 'Like ny', ['Like k', 'Like z'], 'Spanish ñ sounds like ny.'),
    ('cw-11', 'Which word names people who care about you at home?', 'La familia', ['La ventana', 'El zapato'], 'Familia means family.'),
    ('cw-12', 'Which word names someone you love playing with?', 'Un amigo', ['Un árbol', 'Un lápiz'], 'Amigo means friend.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:celebration-words')

# Pool B: comparing-celebrations (12) — unique right labels, balanced lengths
pB_slots = places(12, 3, 7022)
pB_items = [
    ('cc-01', 'Which item shows up at MOST celebrations worldwide?', 'Shared meals', ['Snowstorms', 'Flat tires'], 'Sharing comida brings people together.'),
    ('cc-02', 'Two towns play different instruments. What is similar?', 'Both enjoy music', ['Both cancel songs', 'Both stay silent'], 'Music unites celebrations across cultures.'),
    ('cc-03', 'One fiesta is in July, another in May. Difference?', 'The dates', ['Happy smiles', 'Warm laughs'], 'Different events happen on different days.'),
    ('cc-04', 'One party serves corn stew, another serves fruit pie. Difference?', 'The dishes', ['Kind friends', 'Warm claps'], 'Foods reflect local crops and traditions.'),
    ('cc-05', 'When comparing two celebrations, we notice:', 'Same and different', ['Only tiny mistakes', 'Only loud clothes'], 'Comparing checks both similarities and differences.'),
    ('cc-06', 'Do all Spanish-speaking countries share ONE exact party?', 'No, many styles', ['Yes, identical', 'Yes, every day'], 'Over 20 countries have diverse celebrations.'),
    ('cc-07', 'Which feeling fits learning about a new festival?', 'Kind wonder', ['Mean', 'Angry frowns'], 'Kind curiosity honors every community.'),
    ('cc-08', 'May you compare using an unnamed pretend picnic?', 'Yes, welcome', ['Real names', 'No pretend'], 'Learners keep personal details private.'),
    ('cc-09', 'A warm dance circle and a backyard game BOTH show:', 'Joyful play', ['Deep sadness', 'Long silence'], 'Gathering in joy connects people.'),
    ('cc-10', 'Can a single town have more than one celebration a year?', 'Yes, several', ['Only zero', 'Only one'], 'Communities celebrate seasons, heritage, and birthdays.'),
    ('cc-11', 'Which detail belongs in the "similar" column?', 'Happy greetings', ['Rain or sun', 'Drums or flutes today'], 'Happy greetings happen at both gatherings.'),
    ('cc-12', 'Which detail belongs in the "different" column?', 'Special songs', ['Kindness shown', 'Friends smiling'], 'Songs often differ across regions and families.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:comparing-celebrations')

# Practice (6 + 6)
prA_slots = places(6, 3, 7023)
prA_items = [
    ('play-cw-1', 'Word for party:', 'Fiesta', ['Ventana', 'Pez'], 'Fiesta = party.'),
    ('play-cw-2', 'Word for music:', 'Música', ['Silla', 'Estrella'], 'Música = music.'),
    ('play-cw-3', 'Word for dance:', 'Baile', ['Árbol', 'Naranja'], 'Baile = dance.'),
    ('play-cw-4', 'Word for food:', 'Comida', ['Abrigo', 'Ventana'], 'Comida = food.'),
    ('play-cw-5', 'Word for family:', 'Familia', ['Abrigo', 'Estrella'], 'Familia = family.'),
    ('play-cw-6', 'Word for birthday:', 'Cumpleaños', ['Ventana', 'Pez'], 'Cumpleaños = birthday.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:celebration-words')

prB_slots = places(6, 3, 7024)
prB_items = [
    ('play-cc-1', 'Sound of ñ in cumpleaños:', 'Like ny', ['Like k', 'Like b'], 'Spanish ñ = ny.'),
    ('play-cc-2', 'Common to many fiestas:', 'Food and song', ['Broken chairs', 'Quiet tests'], 'Food and music connect parties.'),
    ('play-cc-3', 'Example of a difference:', 'Local dishes', ['Smiling faces', 'Kind hearts'], 'Foods vary by region.'),
    ('play-cc-4', 'Kind attitude to differences:', 'Curiosity', ['Anger', 'Grumbling'], 'Curiosity respects others.'),
    ('play-cc-5', 'One party across 20 countries?', 'No, varied', ['Yes, exact', 'Yes, once'], 'Every community varies.'),
    ('play-cc-6', 'Private details required?', 'Never needed', ['Always printed', 'Sent to class'], 'Unnamed or pretend examples stay private.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:comparing-celebrations')

L.set_checks('celebration-words', 'comparing-celebrations')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Equity & privacy guardrail (#2697): Always invite your child to compare with an UNNAMED home, neighborhood, or community celebration (or a pretend birthday/picnic). Never require sharing religious or private family details.',
        'Cultural context: culture-peru@v1 references Cusco/Andean community festivals broadly (UNESCO #273) without inventing dates or copying sacred ceremonies.',
        'Pronunciation guides: fiesta (FYEHS-tah), música (MOO-see-kah), baile (BAH-ee-leh), comida (koh-MEE-dah), familia (fah-MEE-lyah), amigo (ah-MEE-goh), cumpleaños (koom-pleh-AH-nyohs).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Assuming everyone celebrates the same holidays in the exact same way.',
            'coachingPrompt': 'Remind your child: "Even next-door neighbors can celebrate special days differently, and every kind tradition matters!"',
        },
        {
            'misconception': 'Only noticing differences and skipping similarities.',
            'coachingPrompt': 'Ask first: "What is ONE warm thing BOTH gatherings share?" (food, music, kind wishes, smiling friends).',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on celebration words and 4 on comparing celebrations. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on celebration words and 3 on comparing celebrations. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
