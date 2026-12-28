"""Kindergarten Spanish M1-L04 (WL.K12.NM.3.5): Uno, dos, tres: Counting and Calendar Words."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    1,
    4,
    'Uno, dos, tres: Counting and Calendar Words',
    'gk.spanish.nm.k_numbers_and_days',
    'WL.K12.NM.3.5',
    [],
)

L.text(
    'goal',
    'g-world',
    'Mateo counts bright marigold pots in the courtyard—uno, dos, tres, cuatro, cinco—and checks the day on his calendar! '
    'Today a grown-up reads these Spanish number and day words aloud so you can count to ten and name today, yesterday, and tomorrow! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can understand and use Spanish numbers 1–10 and simple calendar words in everyday counting moments.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word and sound guide aloud with you.',
        'Gather 5 to 10 small blocks, crayons, or spoons to count together in Spanish!',
    ],
)
L.word('g-word1', '1–5: uno, dos, tres, cuatro, cinco', 'OO-noh, DOHS, TREHS, KWAH-troh, SEEN-koh.')
L.word('g-word2', '6–10: seis, siete, ocho, nueve, diez', 'SEYS, SYEH-teh, OH-choh, NWEH-beh, DYEHS.')
L.word('g-word3', 'Hoy [OY] / Mañana [mah-NYAH-nah]', 'Today (silent h!) / Tomorrow (ñ sounds like ny).')
L.word('g-word4', 'Lunes [LOO-nehs] / Viernes [BYEHR-nehs]', 'Monday / Friday (days of the week start lowercase in Spanish).')

L.text('teach', 't-head', 'Count and Check the Calendar')
L.text('teach', 't-1', '1. Count on your fingers 1 to 5: uno (1), dos (2), tres (3), cuatro (4), cinco (5). Tap each finger slowly!')
L.text('teach', 't-2', '2. Keep going 6 to 10: seis (6), siete (7), ocho (8), nueve (9), diez (10). Hold up all ten fingers on diez!')
L.text('teach', 't-3', '3. Simple calendar words: hoy means today (remember silent h: OY!), mañana means tomorrow. Lunes starts the school week (Monday); viernes finishes it (Friday).')
L.text('teach', 't-4', '4. Days of the week fun fact: In Spanish calendars, weeks often start on lunes (Monday), and day names are NOT capitalized unless starting a sentence!')

L.text('worked', 'w1-intro', 'Worked Example 1: Mateo places three apples on a plate. How do you count them in Spanish?')
L.step('w1-s1', 'Touch each apple one by one: uno (1), dos (2), tres (3).')
L.step('w1-s2', 'The last number is tres—there are 3 apples!')

L.text('worked', 'w2-intro', 'Worked Example 2: Today is Monday. Which Spanish word means "today"?')
L.step('w2-s1', 'Mañana means tomorrow; hoy means today.')
L.step('w2-s2', 'Say OY (silent h): hoy es lunes!')

# Guided (3)
L.one(
    'gp1',
    'How do you say the number 2 in Spanish?',
    ['Dos', 'Uno', 'Seis'],
    1,
    'Dos [DOHS] means 2.',
    'guided',
    hint='It comes right after uno when counting on fingers.',
)
L.one(
    'gp2',
    'How do you say the number 5 in Spanish?',
    ['Ocho', 'Cinco', 'Siete'],
    2,
    'Cinco [SEEN-koh] means 5—one full hand!',
    'guided',
    hint='Count uno, dos, tres, cuatro… what finishes one hand?',
)
L.one(
    'gp3',
    'Which Spanish word means "today"?',
    ['Lunes', 'Diez', 'Hoy'],
    3,
    'Hoy [OY] means today (silent h).',
    'guided',
    hint='Pick the tiny three-letter word that starts with a silent h.',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish number means 10—all your fingers?',
    ['Diez', 'Tres', 'Seis'],
    1,
    'Diez [DYEHS] means 10.',
    'independent',
)
L.one(
    'ip2',
    'Which number comes right after "seis" (6)?',
    ['Ocho', 'Siete', 'Nueve'],
    2,
    'Siete [SYEH-teh] means 7, right after seis (6).',
    'independent',
)
L.one(
    'ip3',
    'Which Spanish day word means Monday?',
    ['Hoy', 'Ocho', 'Lunes'],
    3,
    'Lunes [LOO-nehs] means Monday.',
    'independent',
)
L.one(
    'ip4',
    'Which Spanish number means 4?',
    ['Cuatro', 'Cinco', 'Nueve'],
    1,
    'Cuatro [KWAH-troh] means 4.',
    'independent',
)
L.one(
    'ip5',
    'Which Spanish word means "tomorrow"?',
    ['Lunes', 'Mañana', 'Viernes'],
    2,
    'Mañana [mah-NYAH-nah] means tomorrow.',
    'independent',
)
L.one(
    'ip6',
    'Which Spanish day word means Friday?',
    ['Lunes', 'Nueve', 'Viernes'],
    3,
    'Viernes [BYEHR-nehs] means Friday.',
    'independent',
)

L.written(
    'ae1',
    'Count 10 blocks, crayons, or spoons aloud in Spanish from uno to diez with a grown-up. Then tell which day comes first in a school week (lunes) and say hoy.',
    'Listen for accurate 1–10 counting order (parent may echo tricky numbers) plus saying hoy and lunes accurately.',
    'Uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez! Hoy es lunes.',
    'apply',
)
L.written(
    'ext1',
    'Point to today on a wall calendar and say "hoy" [OY]. Point to the very next day and say "mañana" [mah-NYAH-nah].',
    'Verify hoy matches today and mañana matches tomorrow.',
    'Today square: hoy. Next square: mañana.',
    'extension',
)

# Pool A: numbers-one-to-ten (12)
pA_slots = places(12, 3, 4041)
pA_items = [
    ('nt-01', 'Which number means 1?', 'Uno', ['Dos', 'Hoy'], 'Uno means 1.'),
    ('nt-02', 'Which number means 2?', 'Dos', ['Uno', 'Seis'], 'Dos means 2.'),
    ('nt-03', 'Which number means 3?', 'Tres', ['Diez', 'Ocho'], 'Tres means 3.'),
    ('nt-04', 'Which number means 4?', 'Cuatro', ['Siete', 'Cinco'], 'Cuatro means 4.'),
    ('nt-05', 'Which number means 5?', 'Cinco', ['Nueve', 'Siete'], 'Cinco means 5.'),
    ('nt-06', 'Which number means 6?', 'Seis', ['Tres', 'Diez'], 'Seis means 6.'),
    ('nt-07', 'Which number means 7?', 'Siete', ['Cinco', 'Nueve'], 'Siete means 7.'),
    ('nt-08', 'Which number means 8?', 'Ocho', ['Tres', 'Seis'], 'Ocho means 8.'),
    ('nt-09', 'Which number means 9?', 'Nueve', ['Siete', 'Cinco'], 'Nueve means 9.'),
    ('nt-10', 'Which number means 10?', 'Diez', ['Ocho', 'Seis'], 'Diez means 10.'),
    ('nt-11', 'You count uno, dos, ___. Next?', 'Tres', ['Ocho', 'Diez'], 'Tres (3) comes after dos (2).'),
    ('nt-12', 'You count ocho, nueve, ___. Next?', 'Diez', ['Seis', 'Tres'], 'Diez (10) comes after nueve (9).'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:numbers-one-to-ten')

# Pool B: calendar-and-counting (12)
pB_slots = places(12, 3, 4042)
pB_items = [
    ('cc-01', 'Which word means "today"?', 'Hoy', ['Dos', 'Uno'], 'Hoy means today.'),
    ('cc-02', 'Which word means "tomorrow"?', 'Mañana', ['Viernes', 'Cuatro'], 'Mañana means tomorrow.'),
    ('cc-03', 'Which day word means Monday?', 'Lunes', ['Nueve', 'Cinco'], 'Lunes means Monday.'),
    ('cc-04', 'Which day word means Friday?', 'Viernes', ['Nueve', 'Ocho'], 'Viernes means Friday.'),
    ('cc-05', 'Count 4 cups: uno, dos, tres, ___', 'Cuatro', ['Mañana', 'Viernes'], 'The fourth cup is cuatro.'),
    ('cc-06', 'Count 6 hats: cinco, ___', 'Seis', ['Diez', 'Ocho'], 'Seis (6) follows cinco (5).'),
    ('cc-07', 'Count 8 stars: siete, ___', 'Ocho', ['Tres', 'Diez'], 'Ocho (8) follows siete (7).'),
    ('cc-08', 'How is the h in "hoy" spoken?', 'Silent', ['Noisy', 'Snappy'], 'Spanish h is silent: say OY.'),
    ('cc-09', 'Which sound guide matches "mañana"?', 'mah-NYAH-nah', ['mee-NAY-noh', 'moh-NEE-ah'], 'Mañana sounds like mah-NYAH-nah.'),
    ('cc-10', 'One hand has how many fingers?', 'Cinco', ['Siete', 'Nueve'], 'Cinco means 5.'),
    ('cc-11', 'Two hands together have how many fingers?', 'Diez', ['Seis', 'Ocho'], 'Diez means 10.'),
    ('cc-12', 'Do Spanish day names normally use capitals?', 'No, lowercase', ['Yes, all caps', 'Always giant'], 'Spanish day names stay lowercase inside sentences.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:calendar-and-counting')

# Practice (6 + 6)
prA_slots = places(6, 3, 4043)
prA_items = [
    ('play-nt-1', 'Number 1 in Spanish:', 'Uno', ['Dos', 'Hoy'], 'Uno means 1.'),
    ('play-nt-2', 'Number 3 in Spanish:', 'Tres', ['Seis', 'Ocho'], 'Tres means 3.'),
    ('play-nt-3', 'Number 5 in Spanish:', 'Cinco', ['Siete', 'Cuatro'], 'Cinco means 5.'),
    ('play-nt-4', 'Number 7 in Spanish:', 'Siete', ['Dos', 'Nueve'], 'Siete means 7.'),
    ('play-nt-5', 'Number 9 in Spanish:', 'Nueve', ['Cuatro', 'Siete'], 'Nueve means 9.'),
    ('play-nt-6', 'Number 10 in Spanish:', 'Diez', ['Tres', 'Seis'], 'Diez means 10.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:numbers-one-to-ten')

prB_slots = places(6, 3, 4044)
prB_items = [
    ('play-cc-1', 'Word for "today":', 'Hoy', ['Uno', 'Dos'], 'Hoy means today.'),
    ('play-cc-2', 'Word for "tomorrow":', 'Mañana', ['Viernes', 'Cuatro'], 'Mañana means tomorrow.'),
    ('play-cc-3', 'Word for Monday:', 'Lunes', ['Nueve', 'Siete'], 'Lunes means Monday.'),
    ('play-cc-4', 'Word for Friday:', 'Viernes', ['Lunes', 'Mañana'], 'Viernes means Friday.'),
    ('play-cc-5', 'Comes after tres (3):', 'Cuatro', ['Mañana', 'Viernes'], 'Cuatro (4) follows tres (3).'),
    ('play-cc-6', 'Comes after cinco (5):', 'Seis', ['Diez', 'Ocho'], 'Seis (6) follows cinco (5).'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:calendar-and-counting')

L.set_checks('numbers-one-to-ten', 'calendar-and-counting')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Count real objects slowly together: uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez.',
        'Point out silent h in hoy (OY) and wavy ñ in mañana (mah-NYAH-nah).',
        'When possible, invite a fluent Spanish speaker to model counting 1–10 so your child hears natural pacing.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up seis (6) and siete (7), or saying hoy with a hard h.',
            'coachingPrompt': 'Tap six toys on seis, seven on siete, and whisper "silent h: OY!"',
        },
        {
            'misconception': 'Capitalizing lunes and viernes like English Monday and Friday.',
            'coachingPrompt': 'Share the fun fact that Spanish days stay lowercase inside sentences.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on numbers 1–10 and 4 on calendar/counting. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on numbers 1–10 and 3 on calendar/counting. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
