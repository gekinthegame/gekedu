"""Kindergarten Spanish M2-L04 (WL.K12.NM.4.1): Me llamo...: Sharing One Word About Me.

Privacy guardrail: accepts fictional character or toy names; keep real details offline.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    2,
    4,
    'Me llamo...: Sharing One Word About Me',
    'gk.spanish.nm.k_tell_about_me',
    'WL.K12.NM.4.1',
    ['WL.K12.NM.3.1', 'WL.K12.NM.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Lucia points around her room and names one thing at a time in Spanish—libro (book), silla (chair), mesa (table)! '
    'Today you will share a name (your own OR a silly pretend character’s name—keep real details private offline!) '
    'plus one nearby object word in Spanish. You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can share simple words about myself and objects right near me using memorized Spanish starter phrases.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word aloud with you.',
        'Find one book, chair, table, or pencil nearby to point at and name in Spanish!',
    ],
)
L.word('g-word1', 'Me llamo ___ [meh YAH-moh]', 'My name is ___ (your name OR a toy/character name!).')
L.word('g-word2', 'Tengo ___ años [TEHN-goh ___ AH-nyohs]', 'I am ___ years old (using numbers like cinco = 5 or seis = 6).')
L.word('g-word3', 'Es un libro [ehs oon LEE-broh]', 'It is a book.')
L.word('g-word4', 'Mesa [MEH-sah] / Silla [SEE-yah]', 'Table / Chair (double l says y!).')
L.word('g-word5', 'Lápiz [LAH-pees] / Casa [KAH-sah]', 'Pencil / House or home.')

L.text('teach', 't-head', 'Tell One Word About You & Your Spot')
L.text('teach', 't-1', '1. Say a name: Me llamo ___ (My name is ___). Using a pretend name like Pip or Bear works great!')
L.text('teach', 't-2', '2. Share an age (optional, pretend OK!): Tengo cinco años (I am 5 years old). Tengo seis años (I am 6).')
L.text('teach', 't-3', '3. Name objects right near you: libro (book), mesa (table), silla (chair), lápiz (pencil), casa (home).')
L.text('teach', 't-4', 'Sound tip: Spanish ñ in años says ny (AH-nyohs)! Double l in silla says y (SEE-yah)! Keep real home addresses and personal details strictly offline.')

L.text('worked', 'w1-intro', 'Worked Example 1: You point to a storybook on the rug and want to say "book" in Spanish.')
L.step('w1-s1', 'Mesa means table; silla means chair; libro means book.')
L.step('w1-s2', 'Point and say: ¡Es un libro! [ehs oon LEE-broh].')

L.text('worked', 'w2-intro', 'Worked Example 2: Lucia’s teddy bear is 5 years old. How does Bear share that in Spanish?')
L.step('w2-s1', 'Remember cinco means 5, and "Tengo ___ años" tells age.')
L.step('w2-s2', 'Say: Me llamo Bear. Tengo cinco años!')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish word means "book"?',
    ['Libro', 'Mesa', 'Casa'],
    1,
    'Libro [LEE-broh] means book.',
    'guided',
    hint='Think of visiting a library full of these.',
)
L.one(
    'gp2',
    'Which Spanish word means "chair"?',
    ['Lápiz', 'Silla', 'Libro'],
    2,
    'Silla [SEE-yah] means chair.',
    'guided',
    hint='Pick the word with a double l that you can sit on.',
)
L.one(
    'gp3',
    'Which starter phrase says "I am 5 years old"?',
    ['Me llamo cinco', 'Es un libro', 'Tengo cinco años'],
    3,
    'Tengo cinco años literally says "I have five years."',
    'guided',
    hint='Choose the phrase ending with the age word "años."',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish word means "table"?',
    ['Mesa', 'Silla', 'Casa'],
    1,
    'Mesa [MEH-sah] means table.',
    'independent',
)
L.one(
    'ip2',
    'Which Spanish word means "pencil"?',
    ['Libro', 'Lápiz', 'Silla'],
    2,
    'Lápiz [LAH-pees] means pencil.',
    'independent',
)
L.one(
    'ip3',
    'Which Spanish word means "home" or "house"?',
    ['Mesa', 'Libro', 'Casa'],
    3,
    'Casa [KAH-sah] means house or home.',
    'independent',
)
L.one(
    'ip4',
    'Which phrase safely keeps real details private if you share a pretend name?',
    ['Me llamo Pip', 'Share my street', 'Tell my password'],
    1,
    'Fictional or toy names protect real personal information.',
    'independent',
)
L.one(
    'ip5',
    'How does the double "ll" sound in "silla"?',
    ['Like k', 'Like y', 'Like f'],
    2,
    'Double l sounds like y: SEE-yah.',
    'independent',
)
L.one(
    'ip6',
    'Which word fits sitting down to eat breakfast together?',
    ['Lápiz', 'Libro', 'Mesa'],
    3,
    'Families gather around la mesa (table).',
    'independent',
)

L.written(
    'ae1',
    'Speaking mission (grown-up checks): Share one name (real or pretend character) with "Me llamo ___" and point to one nearby object (such as libro, mesa, silla, or lápiz) saying the Spanish word.',
    'Listen for "Me llamo ___" plus one accurate nearby object word in Spanish. Fictional names are fully accepted; keep real addresses/details offline.',
    'Child pointed to a picture book and said: "Me llamo Nora. Es un libro!"',
    'apply',
)
L.written(
    'ext1',
    'Walk on a safe indoor word hunt with a grown-up: touch a chair (silla), a table (mesa), and a book (libro), saying each Spanish word aloud.',
    'Verify each touched object matches the spoken Spanish word.',
    'Chair: silla. Table: mesa. Book: libro.',
    'extension',
)

# Pool A: nearby-object-words (12)
pA_slots = places(12, 3, 5041)
pA_items = [
    ('no-01', 'Which word means "book"?', 'Libro', ['Mesa', 'Silla'], 'Libro means book.'),
    ('no-02', 'Which word means "table"?', 'Mesa', ['Casa', 'Silla'], 'Mesa means table.'),
    ('no-03', 'Which word means "chair"?', 'Silla', ['Casa', 'Lápiz'], 'Silla means chair.'),
    ('no-04', 'Which word means "pencil"?', 'Lápiz', ['Mesa', 'Libro'], 'Lápiz means pencil.'),
    ('no-05', 'Which word means "house"?', 'Casa', ['Lápiz', 'Libro'], 'Casa means house or home.'),
    ('no-06', 'You read a story inside a:', 'Libro', ['Lápiz', 'Silla'], 'Stories are read in un libro (book).'),
    ('no-07', 'You write your drawing name using a:', 'Lápiz', ['Silla', 'Casa'], 'You draw with un lápiz (pencil).'),
    ('no-08', 'You sit comfortably upon a:', 'Silla', ['Libro', 'Mesa'], 'You sit on una silla (chair).'),
    ('no-09', 'You set cups and plates on a:', 'Mesa', ['Lápiz', 'Casa'], 'Dishes go on una mesa (table).'),
    ('no-10', 'Where does a family sleep safely inside?', 'Casa', ['Libro', 'Lápiz'], 'Families live inside una casa (home).'),
    ('no-11', 'What does "Es un libro" mean?', 'It is a book', ['It is a cup', 'It is a dog'], 'Es un libro means It is a book.'),
    ('no-12', 'How do you pronounce "silla"?', 'SEE-yah', ['SAH-lah', 'SOH-moh'], 'Double l says y: SEE-yah.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:nearby-object-words')

# Pool B: sharing-about-me (12)
pB_slots = places(12, 3, 5042)
pB_items = [
    ('am-01', 'Which phrase says "I am 5 years old"?', 'Tengo cinco años', ['Me gusta la casa', 'Me gusta la silla'], 'Tengo cinco años tells age 5.'),
    ('am-02', 'Which phrase says "I am 6 years old"?', 'Tengo seis años', ['Me gusta el agua', 'Es un libro rojo'], 'Tengo seis años tells age 6.'),
    ('am-03', 'Which phrase introduces a pretend bear?', 'Me llamo Oso', ['Hasta pronto', 'Buenos días'], 'Me llamo Oso introduces a name.'),
    ('am-04', 'Which word tells how many years ("old")?', 'Años', ['Mesa', 'Casa'], 'Años means years (tilde ñ = ny).'),
    ('am-05', 'What does "Tengo" mean inside "Tengo seis años"?', 'I have', ['I jump', 'I wave'], 'Spanish uses "I have six years" for age.'),
    ('am-06', 'Can you use a toy name to practice "Me llamo"?', 'Yes, safe practice', ['No, only real info', 'Never use pretend'], 'Fictional profiles are completely fine and keep real details private.'),
    ('am-07', 'Which detail should stay offline with grown-ups?', 'Home address', ['Toy color', 'Bear name'], 'Keep private addresses and real details offline.'),
    ('am-08', 'How is the ñ inside "años" spoken?', 'Like ny', ['Like zz', 'Like th'], 'The ñ sounds like ny: AH-nyohs.'),
    ('am-09', 'A puppet says "Tengo cinco años." Age?', 'Five', ['Nine', 'Zero'], 'Cinco means 5.'),
    ('am-10', 'A puppet says "Tengo seis años." Age?', 'Six', ['Two', 'Ten'], 'Seis means 6.'),
    ('am-11', 'Which starter introduces a name?', 'Me llamo', ['De nada', 'Perdón'], 'Me llamo starts saying a name.'),
    ('am-12', 'How do you pronounce "libro"?', 'LEE-broh', ['LAH-yah', 'LOO-teh'], 'Libro sounds like LEE-broh.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:sharing-about-me')

# Practice (6 + 6)
prA_slots = places(6, 3, 5043)
prA_items = [
    ('play-no-1', 'Spanish word for book:', 'Libro', ['Mesa', 'Casa'], 'Libro means book.'),
    ('play-no-2', 'Spanish word for table:', 'Mesa', ['Silla', 'Libro'], 'Mesa means table.'),
    ('play-no-3', 'Spanish word for chair:', 'Silla', ['Casa', 'Lápiz'], 'Silla means chair.'),
    ('play-no-4', 'Spanish word for pencil:', 'Lápiz', ['Mesa', 'Silla'], 'Lápiz means pencil.'),
    ('play-no-5', 'Spanish word for house:', 'Casa', ['Libro', 'Lápiz'], 'Casa means house.'),
    ('play-no-6', 'Meaning of "es un libro":', 'A book', ['A shoe', 'A pear'], 'Es un libro = It is a book.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:nearby-object-words')

prB_slots = places(6, 3, 5044)
prB_items = [
    ('play-am-1', 'Say "I am 5 years old":', 'Tengo cinco años', ['Es un libro', 'Me gusta la silla'], 'Tengo cinco años = age 5.'),
    ('play-am-2', 'Say "I am 6 years old":', 'Tengo seis años', ['Es una casa', 'Me gusta la mesa'], 'Tengo seis años = age 6.'),
    ('play-am-3', 'Meaning of "años":', 'Years', ['Chair', 'Table'], 'Años means years.'),
    ('play-am-4', 'Sound of ñ in "años":', 'Like ny', ['Like zz', 'Like kp'], 'The ñ sounds like ny.'),
    ('play-am-5', 'Safe pretend name practice:', 'Me llamo Pip', ['Say your street', 'Give your phone'], 'Fictional names protect privacy.'),
    ('play-am-6', 'Meaning of "tengo" in age:', 'I have', ['I stop', 'I clap'], 'Spanish says I have X years.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:sharing-about-me')

L.set_checks('nearby-object-words', 'sharing-about-me')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent, plus 5 minutes speaking mission',
    'howToIntroduce': [
        'Privacy note: fictional character or toy names (e.g., Me llamo Pip, Tengo cinco años) satisfy this lesson completely—keep real addresses, ages, and personal details offline.',
        'Point to real household items while saying each Spanish noun: libro (LEE-broh), mesa (MEH-sah), silla (SEE-yah), lápiz (LAH-pees), casa (KAH-sah).',
        'Read each Spanish phrase aloud gently with the bracketed guides (or invite a fluent speaker to model).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Trying to say "Yo soy cinco años" (word-for-word English "I am 5").',
            'coachingPrompt': 'Smile and share the Spanish secret: "In Spanish we say I HAVE five years: Tengo cinco años!"',
        },
        {
            'misconception': 'Saying the ll in silla as an English l ("SILL-ah").',
            'coachingPrompt': 'Model "SEE-yah" gently like the y in yes.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on nearby object words and 4 on sharing about me. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on nearby object words and 3 on sharing about me. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Speaking mission: Name & nearby object (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Words to practice again',
        'steps': [
            'Let your child pick a real name OR a favorite toy/character name.',
            'Have your child say "Me llamo ___."',
            'Have your child point to one nearby object (libro, mesa, silla, or lápiz) and say its Spanish name.',
        ],
        'checklist': [
            {'skill': 'Shares a name', 'lookFor': 'Says "Me llamo ___" (real or fictional character/toy name).'},
            {'skill': 'Names one nearby object', 'lookFor': 'Points accurately to libro, mesa, silla, lápiz, or casa and says it aloud.'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
