"""Kindergarten Spanish M2-L01 (WL.K12.NM.1.2): Please, Thank You, and Everyday Needs.

Listening benchmark: D14/D15 audio pending (unrecorded). Adult or fluent speaker reads cues aloud.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    2,
    1,
    'Please, Thank You, and Everyday Needs',
    'gk.spanish.nm.k_everyday_words',
    'WL.K12.NM.1.2',
    [],
)

L.text(
    'goal',
    'g-world',
    '¡Hola! Welcome to Lucia’s sunny courtyard in Spain in Europe, decorated with blue-and-gold tiles and orange trees. '
    'Today a grown-up or fluent Spanish speaker says polite Spanish words and daily need phrases aloud so you can listen first! '
    'If a fluent speaker is not with you today, practice these phrases warmly and save the listening check for later.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can listen to and understand slow, repeated Spanish words for please, thank you, yes, no, and simple daily needs.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up says each Spanish phrase slowly twice before showing the English match.',
        'Use the words for real at snack time today: por favor, gracias, and agua!',
    ],
)
L.word('g-word1', 'Por favor [por fah-BOR]', 'Please! (Spanish v sounds close to a soft b.)')
L.word('g-word2', 'Gracias [GRAH-syahs]', 'Thank you! Answer with De nada [deh NAH-dah] (You are welcome).')
L.word('g-word3', 'Sí [SEE] / No [NOH]', 'Yes / No.')
L.word('g-word4', 'Agua [AH-gwah] / Ayuda [ah-YOO-dah]', 'Water / Help.')
L.word('g-word5', 'Perdón [pehr-DOHN]', 'Excuse me / Sorry (used kindly if you bump into someone).')

L.text('teach', 't-head', 'Everyday Magic Words')
L.text('teach', 't-1', '1. Ask and thank kindly: Say por favor (please), gracias (thank you), and de nada (you are welcome!).')
L.text('teach', 't-2', '2. Simple answers: Say sí (yes) with a nod, or no (no) with a gentle head shake.')
L.text('teach', 't-3', '3. Daily needs: Say agua (water) when thirsty, ayuda (help) when a jar is tight, and perdón (excuse me / sorry) after a tiny bump.')
L.text('teach', 't-4', 'Regional note: Spain’s courtyard is one regional tradition (Andalusia). In Spain, people often use z/c as "th" (GRAH-thyahs), while in Latin America it sounds like s (GRAH-syahs). Both are right!')

L.text('worked', 'w1-intro', 'Worked Example 1: You hear "Agua, por favor" at snack time. What is someone asking for?')
L.step('w1-s1', 'Agua means water, and por favor means please.')
L.step('w1-s2', 'Pass a cup of water kindly!')

L.text('worked', 'w2-intro', 'Worked Example 2: You hand a crayon to Lucia and she says "Gracias!" How do you answer politely?')
L.step('w2-s1', 'Perdón means sorry; de nada means you are welcome.')
L.step('w2-s2', 'Smile and say: ¡De nada! [deh NAH-dah].')

# Guided (3)
L.one(
    'gp1',
    'A grown-up says "gracias." Which English meaning matches?',
    ['Thank you', 'Good night', 'Stand up'],
    1,
    'Gracias means thank you.',
    'guided',
    hint='You say it right after someone shares a snack or toy.',
)
L.one(
    'gp2',
    'A grown-up says "agua." What should you picture?',
    ['A red hat', 'A water cup', 'A big shoe'],
    2,
    'Agua [AH-gwah] means water.',
    'guided',
    hint='You drink this cool clear liquid when you feel thirsty.',
)
L.one(
    'gp3',
    'You bump a toy block tower softly and hear "perdón." What does it mean?',
    ['Please sit', 'Jump high', 'Excuse me'],
    3,
    'Perdón [pehr-DOHN] means excuse me or sorry.',
    'guided',
    hint='A kind phrase used after an accidental bump.',
)

# Independent (6)
L.one(
    'ip1',
    'You hear "por favor" at the end of a request. What does it mean?',
    ['Please', 'Goodbye', 'Monday'],
    1,
    'Por favor means please.',
    'independent',
)
L.one(
    'ip2',
    'Someone says "Gracias!" You reply politely with:',
    ['Adiós', 'De nada', 'Triste'],
    2,
    'De nada means you are welcome.',
    'independent',
)
L.one(
    'ip3',
    'You hear "ayuda." What does your friend need?',
    ['A pillow', 'A drum', 'Some help'],
    3,
    'Ayuda [ah-YOO-dah] means help.',
    'independent',
)
L.one(
    'ip4',
    'Which short word means "yes" in Spanish?',
    ['Sí', 'No', 'Yo'],
    1,
    'Sí [SEE] means yes.',
    'independent',
)
L.one(
    'ip5',
    'A friend asks for a snack with "por favor." Is that polite?',
    ['No, rude', 'Yes, polite', 'Only at night'],
    2,
    'Adding por favor makes requests kind and polite.',
    'independent',
)
L.one(
    'ip6',
    'Which two pronunciations of "gracias" are BOTH correct?',
    ['Only whisper', 'Never say g', 's or th sound'],
    3,
    'Latin American s and Peninsular Spanish th are both correct.',
    'independent',
)

L.written(
    'ae1',
    'Snack-time listening check: Cover the word list on this page. Listen as a fluent Spanish speaker says three polite phrases from the parent page, then act out or point to each one!',
    'Fluent speaker observes unseen listening: child responds accurately to at least 2 of 3 spoken cues without seeing written words first. Without fluent delivery, keep this listening check paused.',
    'Child handed a cup on the water cue, replied kindly on the thank-you cue, and offered a hand on the help cue.',
    'apply',
)
L.written(
    'ext1',
    'Use "por favor," "gracias," and "de nada" one real time today during play or a meal. Tell your grown-up which words you said.',
    'Confirm polite everyday use of at least two of the three phrases.',
    'I asked for water with "agua, por favor" and said "gracias!"',
    'extension',
)

# Pool A: polite-words (12) — unique right labels
pA_slots = places(12, 3, 5011)
pA_items = [
    ('pw-01', 'You hear "por favor." Meaning?', 'Please', ['Pillow', 'Turtle'], 'Por favor means please.'),
    ('pw-02', 'You hear "gracias." Meaning?', 'Thank you', ['Good morning', 'Jump higher'], 'Gracias means thank you.'),
    ('pw-03', 'You hear "de nada." Meaning?', 'Welcome', ['Goodbye', 'Morning'], 'De nada means you are welcome.'),
    ('pw-04', 'You hear "perdón." Meaning?', 'Sorry', ['Happy', 'Three'], 'Perdón means sorry / excuse me.'),
    ('pw-05', 'You hear "sí." Meaning?', 'Yes', ['Ten', 'Sad'], 'Sí means yes.'),
    ('pw-06', 'Which word says the opposite of "sí" (yes)?', 'No', ['Yo', 'Un'], 'No means no.'),
    ('pw-07', 'Which phrase politely answers "gracias"?', 'De nada', ['Buenos días', 'Hasta luego'], 'De nada replies to thank you.'),
    ('pw-08', 'Which phrase means "thank you" after sharing?', 'Gracias', ['Adiós', 'Mañana'], 'Gracias expresses thanks.'),
    ('pw-09', 'Which word softens asking for a turn?', 'Por favor', ['Buenas tardes', 'Tengo cinco'], 'Por favor means please.'),
    ('pw-10', 'After accidentally bumping a block, say:', 'Perdón', ['Cinco', 'Agua'], 'Perdón apologizes kindly.'),
    ('pw-11', 'Nodding gently fits which Spanish word?', 'Sí', ['Yo', 'Un'], 'Sí means yes.'),
    ('pw-12', 'How do some people in Spain say the c in "gracias"?', 'Soft th', ['Loud sh', 'Hard k'], 'In Spain, c before i often sounds like th; in Latin America, s.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:polite-words')

# Pool B: everyday-needs (12)
pB_slots = places(12, 3, 5012)
pB_items = [
    ('en-01', 'You hear "agua." What do you need?', 'Water', ['Shoes', 'Chalk'], 'Agua means water.'),
    ('en-02', 'You hear "ayuda." What do you need?', 'Help', ['Coat', 'Drum'], 'Ayuda means help.'),
    ('en-03', 'Which word fits feeling very thirsty?', 'Agua', ['Cero', 'Solo'], 'Agua is water to drink.'),
    ('en-04', 'Which word fits a box that is too heavy?', 'Ayuda', ['Noche', 'Tarde'], 'Ayuda asks for help.'),
    ('en-05', 'You hear "Agua, por favor." Meaning?', 'Water, please', ['Walk, stop', 'Sleep and yawn'], 'Agua = water, por favor = please.'),
    ('en-06', 'You hear "Ayuda, por favor." Meaning?', 'Help, please', ['Hands waving', 'Eyes blink'], 'Ayuda = help, por favor = please.'),
    ('en-07', 'Which polite phrase means "excuse me"?', 'Perdón', ['Viernes', 'Mañana'], 'Perdón means excuse me or sorry.'),
    ('en-08', 'You hear "Sí, gracias." Meaning?', 'Yes, thank you', ['Bye, see later', 'Zoom and jump'], 'Sí = yes, gracias = thank you.'),
    ('en-09', 'You hear "No, gracias." Meaning?', 'No, thank you', ['Stand, jump', 'Wave, smile'], 'No = no, gracias = thank you.'),
    ('en-10', 'What helps a beginner hear daily needs well?', 'Slow speech', ['Fast shouting', 'Loud drumming'], 'Slow, clear repetition builds listening comprehension.'),
    ('en-11', 'Which letter sounds close to soft b in "favor"?', 'Letter v', ['Letter x', 'Letter k'], 'Spanish v sounds soft, near b: fah-BOR.'),
    ('en-12', 'How do both "GRAH-syahs" and "GRAH-thyahs" rate?', 'Both valid', ['Only first', 'Both wrong'], 'Both Latin American and Peninsular pronunciations are correct.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:everyday-needs')

# Practice (6 + 6)
prA_slots = places(6, 3, 5013)
prA_items = [
    ('play-pw-1', 'Spanish word for "please":', 'Por favor', ['Buenos días', 'Hasta luego'], 'Por favor means please.'),
    ('play-pw-2', 'Spanish word for "thank you":', 'Gracias', ['Lunes', 'Nueve'], 'Gracias means thank you.'),
    ('play-pw-3', 'Reply "you are welcome":', 'De nada', ['Buenas tardes', 'Buenas noches'], 'De nada means you are welcome.'),
    ('play-pw-4', 'Spanish for "excuse me":', 'Perdón', ['Viernes', 'Cuatro'], 'Perdón means excuse me.'),
    ('play-pw-5', 'Spanish word for "yes":', 'Sí', ['Yo', 'No'], 'Sí means yes.'),
    ('play-pw-6', 'Spanish word for "no":', 'No', ['Sí', 'Un'], 'No means no.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:polite-words')

prB_slots = places(6, 3, 5014)
prB_items = [
    ('play-en-1', 'Spanish word for "water":', 'Agua', ['Yo', 'Silla'], 'Agua means water.'),
    ('play-en-2', 'Spanish word for "help":', 'Ayuda', ['Dos', 'Cuatro'], 'Ayuda means help.'),
    ('play-en-3', 'Meaning of "agua, por favor":', 'Water, please', ['Jump and clap', 'Sleep and snore'], 'Asks politely for water.'),
    ('play-en-4', 'Meaning of "sí, gracias":', 'Yes, thanks', ['Bye, morning', 'No, evening'], 'Politely accepts something.'),
    ('play-en-5', 'Meaning of "no, gracias":', 'No, thanks', ['Help, soon', 'Look, fast'], 'Politely declines something.'),
    ('play-en-6', 'Spain th & Latin Am. s are:', 'Both right', ['Both bad', 'Rarely ok'], 'Both accents are standard Spanish.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:everyday-needs')

L.set_checks('polite-words', 'everyday-needs')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'LISTENING CONDITION: Full credit for this listening check requires a fluent Spanish speaker reading aloud (without showing written words). If no fluent speaker is available today, enjoy the polite phrases as warm practice and keep the listening check paused until a fluent speaker can read the prompts.',
        'ADULT-ONLY PROMPT SEQUENCE (keep this page hidden from your child while reading): (1) Say "agua, por favor" twice — child points to or passes a cup. (2) Say "gracias" twice — child smiles or answers "de nada." (3) Say "ayuda, por favor" twice — child offers a helping hand. Use pretend props (cup, toy box) without showing written Spanish words.',
        'Lucia’s courtyard shows one regional example inspired by Andalusia (southern Spain)—not all of Spain.',
        'Both Latin American s (GRAH-syahs) and Peninsular Spanish th (GRAH-thyahs) are correct!',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking Spain’s pronunciation of gracias ("GRAH-thyahs") or Latin America’s ("GRAH-syahs") is wrong.',
            'coachingPrompt': 'Reassure your child that both are respected, standard Spanish accents.',
        },
        {
            'misconception': 'Forgetting de nada after gracias.',
            'coachingPrompt': 'Play a quick toss game with a soft ball: pass = por favor, catch = gracias, smile = de nada!',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on polite words and 4 on everyday needs. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on polite words and 3 on everyday needs. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
