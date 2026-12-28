"""Kindergarten Spanish M2-L05 (WL.K12.NM.4.3): Sí o no: Sharing What I Like."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    2,
    5,
    'Sí o no: Sharing What I Like',
    'gk.spanish.nm.k_likes_and_dislikes',
    'WL.K12.NM.4.3',
    ['WL.K12.NM.1.2'],
)

L.text(
    'goal',
    'g-world',
    'Lucia picks fresh oranges from her courtyard tree and grins: "¡Me gusta la fruta!" '
    'Today you will learn to share what you like (me gusta) and what you do not like (no me gusta) in Spanish using friendly pictures and food words! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can express simple likes and dislikes in Spanish using me gusta and no me gusta.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every Spanish phrase aloud with you.',
        'Use thumbs-up for me gusta and gentle hand wave/thumbs-down for no me gusta!',
    ],
)
L.word('g-word1', 'Me gusta [meh GOO-stah]', 'I like it! (Literally: it pleases me.)')
L.word('g-word2', 'No me gusta [noh meh GOO-stah]', 'I do not like it! (Just put "no" right at the start!)')
L.word('g-word3', 'Manzana [mahn-SAH-nah] / Naranja [nah-RAHN-hah]', 'Apple / Orange (j sounds like soft h!).')
L.word('g-word4', 'Leche [LEH-cheh] / Pan [PAHN]', 'Milk / Bread.')
L.word('g-word5', 'Música [MOO-see-kah] / Jugar [hoo-GAR]', 'Music / To play.')

L.text('teach', 't-head', 'Say Yes or No to Likes!')
L.text('teach', 't-1', '1. Say what you LOVE or LIKE: Start with "Me gusta..." + one word! (Me gusta el pan = I like bread. Me gusta jugar = I like to play.)')
L.text('teach', 't-2', '2. Say what you DO NOT like: Put ONE tiny word in front: "No me gusta..." (No me gusta la leche = I do not like milk.)')
L.text('teach', 't-3', '3. Handy snack & play words: manzana (apple), naranja (orange), leche (milk), pan (bread), música (music), jugar (to play).')
L.text('teach', 't-4', 'Polite tip: Everybody likes different foods and games—that is okay! Remember you can say "No, gracias" kindly too.')

L.text('worked', 'w1-intro', 'Worked Example 1: You LOVE listening to happy songs. Which Spanish phrase shares that?')
L.step('w1-s1', 'Música means music, and "Me gusta" means I like.')
L.step('w1-s2', 'Smile and say: ¡Me gusta la música!')

L.text('worked', 'w2-intro', 'Worked Example 2: You do NOT like warm milk. Which word goes right before "me gusta"?')
L.step('w2-s1', 'Spanish puts "no" at the very front of the phrase.')
L.step('w2-s2', 'Say calmly: No me gusta la leche.')

# Guided (3)
L.one(
    'gp1',
    'Which phrase means "I like it"?',
    ['Me gusta', 'No me gusta', 'Adiós'],
    1,
    'Me gusta [meh GOO-stah] means I like it.',
    'guided',
    hint='Pick the two-word phrase without "no" in front.',
)
L.one(
    'gp2',
    'Which Spanish word means "apple"?',
    ['Leche', 'Manzana', 'Música'],
    2,
    'Manzana [mahn-SAH-nah] means apple.',
    'guided',
    hint='Pick the fruit word starting with M.',
)
L.one(
    'gp3',
    'Which phrase means "I do NOT like bread"?',
    ['Me gusta el pan', 'Me llamo pan', 'No me gusta el pan'],
    3,
    'Adding "no" right at the front turns me gusta into I do not like.',
    'guided',
    hint='Find the sentence starting with the tiny word "No."',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish word means "orange"?',
    ['Naranja', 'Leche', 'Jugar'],
    1,
    'Naranja [nah-RAHN-hah] means orange.',
    'independent',
)
L.one(
    'ip2',
    'Which Spanish word means "milk"?',
    ['Pan', 'Leche', 'Mesa'],
    2,
    'Leche [LEH-cheh] means milk.',
    'independent',
)
L.one(
    'ip3',
    'Which word means "bread"?',
    ['Agua', 'Libro', 'Pan'],
    3,
    'Pan [PAHN] means bread.',
    'independent',
)
L.one(
    'ip4',
    'Which word means "to play"?',
    ['Jugar', 'Lunes', 'Nueve'],
    1,
    'Jugar [hoo-GAR] means to play.',
    'independent',
)
L.one(
    'ip5',
    'A friend likes music and you do not. Which phrase stays kind and honest?',
    ['Me gusta mucho', 'No me gusta, gracias', 'Adiós para siempre'],
    2,
    'It is always fine to share preferences politely with no me gusta.',
    'independent',
)
L.one(
    'ip6',
    'How does the letter "j" sound in "jugar" and "naranja"?',
    ['Like b', 'Like p', 'Like soft h'],
    3,
    'Spanish j sounds like a soft breathy h: hoo-GAR, nah-RAHN-hah.',
    'independent',
)

L.written(
    'ae1',
    'Speaking mission (grown-up checks): Point to pictures or real kitchen items and say two things you like ("Me gusta ___") and one thing you do not like ("No me gusta ___") in Spanish.',
    'Listen for accurate use of "Me gusta ___" twice and "No me gusta ___" once with matching Spanish food/activity words (parent help welcome).',
    'Me gusta la manzana. Me gusta jugar. No me gusta la leche.',
    'apply',
)
L.written(
    'ext1',
    'Draw a happy plate (Me gusta) and a "no thanks" plate (No me gusta). Draw one snack or activity on each and tell your grown-up the Spanish sentence!',
    'Verify pictures match each spoken me gusta / no me gusta phrase.',
    'Happy plate: orange (Me gusta la naranja). No-thanks plate: milk (No me gusta la leche).',
    'extension',
)

# Pool A: likes-phrases (12)
pA_slots = places(12, 3, 5051)
pA_items = [
    ('lk-01', 'Which phrase means "I like"?', 'Me gusta', ['De nada', 'Hasta ya'], 'Me gusta means I like.'),
    ('lk-02', 'Which phrase means "I do not like"?', 'No me gusta', ['Mucho gusto', 'Buenos días'], 'No me gusta means I do not like.'),
    ('lk-03', 'Which word turns "me gusta" negative?', 'No', ['Sí', 'Yo'], 'Spanish puts "no" at the front.'),
    ('lk-04', 'You smile big at a song and say:', 'Me gusta la música', ['Me llamo Mateo', 'No me gusta la casa'], 'Me gusta la música = I like music.'),
    ('lk-05', 'You politely pass on milk saying:', 'No me gusta la leche', ['Me gusta la manzana', 'Gracias por la ayuda'], 'No me gusta la leche = I do not like milk.'),
    ('lk-06', 'Which phrase means "I like to play"?', 'Me gusta jugar', ['Buenos días', 'Es una silla azul'], 'Me gusta jugar = I like to play.'),
    ('lk-07', 'Which phrase means "I like bread"?', 'Me gusta el pan', ['Es un libro grande', 'No me gusta la leche'], 'Me gusta el pan = I like bread.'),
    ('lk-08', 'Which phrase means "I do not like apples"?', 'No me gusta la manzana', ['Es una casa de dos pisos', 'Me gusta mucho la casa'], 'No me gusta la manzana.'),
    ('lk-09', 'A friend prefers oranges while you prefer apples. Truth?', 'Both are okay', ['Only one wins', 'Never eat red'], 'Preferences can differ kindly.'),
    ('lk-10', 'Which phrase shows liking something very much?', 'Me gusta mucho', ['No me gusta eso', 'Tengo seis años'], 'Me gusta mucho = I like it a lot.'),
    ('lk-11', 'Which letter sounds like soft h in "naranja"?', 'Letter j', ['Letter m', 'Letter t'], 'Spanish j sounds like soft h.'),
    ('lk-12', 'How do you pronounce "jugar"?', 'hoo-GAR', ['joo-TAR', 'GOO-far'], 'Jugar sounds like hoo-GAR.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:likes-phrases')

# Pool B: food-and-play-words (12)
pB_slots = places(12, 3, 5052)
pB_items = [
    ('fp-01', 'Word for a red orchard fruit:', 'Manzana', ['Naranja', 'Leche'], 'Manzana means apple.'),
    ('fp-02', 'Word for a round citrus fruit:', 'Naranja', ['Manzana', 'Música'], 'Naranja means orange.'),
    ('fp-03', 'Word for the white dairy drink:', 'Leche', ['Pan', 'Jugar'], 'Leche means milk.'),
    ('fp-04', 'Word for baked loaf slices:', 'Pan', ['Música', 'Manzana'], 'Pan means bread.'),
    ('fp-05', 'Which word names melodies and songs?', 'Música', ['Pan', 'Naranja'], 'Música means music.'),
    ('fp-06', 'Which action word means "to play"?', 'Jugar', ['Leche', 'Música'], 'Jugar means to play.'),
    ('fp-07', 'Which word names a crunchy red or green fruit?', 'Manzana', ['Jugar', 'Pan'], 'Manzana is apple.'),
    ('fp-08', 'Which word names a juicy citrus fruit on patio trees?', 'Naranja', ['Leche', 'Jugar'], 'Naranja is orange.'),
    ('fp-09', 'Which drink is white and cold in a cup?', 'Leche', ['Manzana', 'Naranja'], 'Leche is milk.'),
    ('fp-10', 'Which food makes toast and sandwiches?', 'Pan', ['Jugar', 'Naranja'], 'Pan is bread.'),
    ('fp-11', 'What do singers and guitars make?', 'Música', ['Leche', 'Manzana'], 'Música means music.'),
    ('fp-12', 'What do kids do with blocks and balls?', 'Jugar', ['Pan', 'Música'], 'Jugar means to play.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:food-and-play-words')

# Practice (6 + 6)
prA_slots = places(6, 3, 5053)
prA_items = [
    ('play-lk-1', 'Phrase for "I like":', 'Me gusta', ['De nada', 'Hasta luego'], 'Me gusta = I like.'),
    ('play-lk-2', 'Phrase for "I do not like":', 'No me gusta', ['Mucho gusto', 'Buenas noches'], 'No me gusta = I do not like.'),
    ('play-lk-3', 'Word that makes it "do NOT":', 'No', ['Sí', 'Yo'], 'Put no in front.'),
    ('play-lk-4', 'Sound of j in "jugar":', 'Soft h', ['Hard b', 'Loud z'], 'Spanish j = soft h.'),
    ('play-lk-5', 'Say "I like to play":', 'Me gusta jugar', ['Me llamo Mateo', 'Tengo seis años'], 'Me gusta jugar.'),
    ('play-lk-6', 'Say "I like music":', 'Me gusta la música', ['No me gusta cantar', 'Es una mesa grande'], 'Me gusta la música.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:likes-phrases')

prB_slots = places(6, 3, 5054)
prB_items = [
    ('play-fp-1', 'Word for apple:', 'Manzana', ['Naranja', 'Leche'], 'Manzana = apple.'),
    ('play-fp-2', 'Word for orange:', 'Naranja', ['Manzana', 'Música'], 'Naranja = orange.'),
    ('play-fp-3', 'Word for milk:', 'Leche', ['Pan', 'Jugar'], 'Leche = milk.'),
    ('play-fp-4', 'Word for bread:', 'Pan', ['Música', 'Manzana'], 'Pan = bread.'),
    ('play-fp-5', 'Word for music:', 'Música', ['Pan', 'Jugar'], 'Música = music.'),
    ('play-fp-6', 'Word for to play:', 'Jugar', ['Leche', 'Naranja'], 'Jugar = to play.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:food-and-play-words')

L.set_checks('likes-phrases', 'food-and-play-words')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent, plus 5 minutes speaking mission',
    'howToIntroduce': [
        'Use real kitchen items or quick drawings: manzana (mahn-SAH-nah), naranja (nah-RAHN-hah), leche (LEH-cheh), pan (PAHN).',
        'Reinforce "no" right at the start: Me gusta vs. No me gusta.',
        'Read each Spanish phrase aloud gently with the bracketed guides (or invite a fluent speaker to model).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Putting "no" in the middle ("Me no gusta").',
            'coachingPrompt': 'Always put NO right at the very front like a stop sign: "No me gusta."',
        },
        {
            'misconception': 'Saying the j in jugar/naranja like English j.',
            'coachingPrompt': 'Whisper a gentle h sound: hoo-GAR, nah-RAHN-hah.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on likes/dislikes phrases and 4 on food/play words. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on likes/dislikes phrases and 3 on food/play words. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Speaking mission: Two likes and one dislike (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Words to practice again',
        'steps': [
            'Place or draw three snacks/activities (e.g., apple, orange, milk, bread, music, play).',
            'Ask your child to name two things they like using "Me gusta ___."',
            'Ask your child to name one thing they do not like using "No me gusta ___."',
        ],
        'checklist': [
            {'skill': 'Two likes', 'lookFor': 'Uses "Me gusta ___" accurately for two choices.'},
            {'skill': 'One dislike', 'lookFor': 'Uses "No me gusta ___" accurately (no at the start!) for one choice.'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
