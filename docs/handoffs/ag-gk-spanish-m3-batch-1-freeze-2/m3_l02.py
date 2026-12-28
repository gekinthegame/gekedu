"""Kindergarten Spanish M3-L02 (WL.K12.NM.1.4): Look and Hear: Picture Clues in Spanish.

Listening benchmark: D14/D15 audio pending (unrecorded). Adult or fluent speaker reads cues aloud.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    3,
    2,
    'Look and Hear: Picture Clues in Spanish',
    'gk.spanish.nm.k_picture_facts',
    'WL.K12.NM.1.4',
    [],
)

L.text(
    'goal',
    'g-world',
    'Pip opens a nature picture card set beside the springs! Even when you do not know every word in a Spanish sentence, '
    'pictures plus one key word you DO know help you figure out what is happening! '
    'Today a fluent Spanish speaker reads short clues aloud while you look at pictures! If a fluent speaker is not with you today, practice these picture words warmly and save the listening check for later.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can understand simple spoken Spanish facts by pairing key words I know with helpful picture clues.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads each short Spanish fact aloud slowly while you listen for the ONE big clue word!',
        'Point to the weather or animal picture card that matches.',
    ],
)
L.word('g-word1', 'Grande [GRAHN-deh] / Pequeño [peh-KEH-nyoh]', 'Big / Small.')
L.word('g-word2', 'Pez [PEHS] / Pájaro [PAH-hah-roh]', 'Fish / Bird.')
L.word('g-word3', 'Árbol [AR-bohl] / Flor [FLOHR]', 'Tree / Flower.')
L.word('g-word4', 'Hace sol [AH-seh SOHL] / Llueve [YWEH-beh]', 'It is sunny / It is raining (double l = y!).')
L.word('g-word5', 'Nube [NOO-beh]', 'Cloud.')

L.text('teach', 't-head', 'Be a Picture-and-Sound Detective!')
L.text('teach', 't-1', '1. Spot the size clue: grande (big—arms wide!) vs. pequeño (small—pinch fingers close!).')
L.text('teach', 't-2', '2. Spot the nature clue: pez (fish), pájaro (bird—j says soft h!), árbol (tree), flor (flower).')
L.text('teach', 't-3', '3. Spot the weather clue: hace sol (sunny—silent h!), llueve (it is raining—double l says y!), nube (cloud).')
L.text('teach', 't-4', '4. Detective trick: You do NOT need to know every tiny word! Hear "El ___ es grande" + see a tall tree? You caught the whole fact!')

L.text('worked', 'w1-intro', 'Worked Example 1: You hear "El árbol es grande" while looking at a picture card. Which clue matches?')
L.step('w1-s1', 'Árbol means tree, and grande means big.')
L.step('w1-s2', 'Pick the picture of a BIG tree!')

L.text('worked', 'w2-intro', 'Worked Example 2: You hear "Hoy llueve" [YWEH-beh] on a weather poster. What should you grab?')
L.step('w2-s1', 'Hace sol means sunny; llueve means it is raining.')
L.step('w2-s2', 'Grab an umbrella picture—it is raining!')

# Guided (3)
L.one(
    'gp1',
    'You hear "grande" with arms stretched wide. What size is it?',
    ['Big', 'Tiny', 'Soft'],
    1,
    'Grande [GRAHN-deh] means big.',
    'guided',
    hint='Notice it sounds a little like "grand" or huge.',
)
L.one(
    'gp2',
    'You hear "pájaro" beside a wing picture. Which animal is it?',
    ['A fish', 'A bird', 'A frog'],
    2,
    'Pájaro [PAH-hah-roh] means bird.',
    'guided',
    hint='Picture feathers flapping high above a tree.',
)
L.one(
    'gp3',
    'You hear "llueve" beside a gray sky card. What is the weather?',
    ['Sunny', 'Windy', 'Rainy'],
    3,
    'Llueve [YWEH-beh] means it is raining.',
    'guided',
    hint='Think of raindrops falling from a cloud.',
)

# Independent (6)
L.one(
    'ip1',
    'Which picture card matches "flor"?',
    ['A flower', 'A cloud', 'A rock'],
    1,
    'Flor [FLOHR] means flower.',
    'independent',
)
L.one(
    'ip2',
    'Which picture card matches "pez"?',
    ['A bird', 'A fish', 'A leaf'],
    2,
    'Pez [PEHS] means fish.',
    'independent',
)
L.one(
    'ip3',
    'Which picture card matches "nube"?',
    ['The sun', 'A tree', 'A cloud'],
    3,
    'Nube [NOO-beh] means cloud.',
    'independent',
)
L.one(
    'ip4',
    'Which size word matches a tiny ladybug?',
    ['Pequeño', 'Grande', 'Árbol'],
    1,
    'Pequeño [peh-KEH-nyoh] means small.',
    'independent',
)
L.one(
    'ip5',
    'You hear "Hace sol." What should you wear outdoors?',
    ['Rain boots', 'Sun hat', 'Snow coat'],
    2,
    'Hace sol means it is sunny.',
    'independent',
)
L.one(
    'ip6',
    'What is the BEST clue trick when hearing a long Spanish sentence?',
    ['Guess blindly', 'Close ears', 'Listen for key words'],
    3,
    'Combining known key words with visuals unlocks meaning.',
    'independent',
)

L.written(
    'ae1',
    'Picture-clue listening check: Draw a quick meadow scene with one big tree, one small flower, and either a bright sun OR gray rain clouds (pictures only — no Spanish words written on the page!). Listen as a fluent Spanish speaker calls clues from the parent page and point to each match!',
    'Fluent speaker observes unseen listening with pictures only (no printed Spanish words): child points accurately to at least 2 of 3 spoken clues. Without fluent delivery, keep this listening check paused.',
    'Child pointed to the big tree, tiny flower, and sky clue accurately after hearing each spoken cue.',
    'apply',
)
L.written(
    'ext1',
    'Look outside a window with a grown-up. Choose "Hace sol" or "Llueve" or "Nube" to match today’s real sky!',
    'Verify the chosen weather word matches the observed sky.',
    'We see bright rays today: ¡Hace sol!',
    'extension',
)

# Pool A: nature-and-size-clues (12)
pA_slots = places(12, 3, 6021)
pA_items = [
    ('ns-01', 'Which word names a fish?', 'Pez', ['Flor', 'Sol'], 'Pez means fish.'),
    ('ns-02', 'Which word names a bird?', 'Pájaro', ['Sol', 'Nube'], 'Pájaro means bird.'),
    ('ns-03', 'Which word names a tree?', 'Árbol', ['Pez', 'Nube'], 'Árbol means tree.'),
    ('ns-04', 'Which word names a flower?', 'Flor', ['Árbol', 'Pez'], 'Flor means flower.'),
    ('ns-05', 'Which word means "big"?', 'Grande', ['Ventana', 'Flor'], 'Grande means big.'),
    ('ns-06', 'Which word means "small"?', 'Pequeño', ['Estrella', 'Flor'], 'Pequeño means small.'),
    ('ns-07', 'Picture shows a giant oak. Size word?', 'Big', ['Tiny', 'Wet'], 'A giant oak is grande (big).'),
    ('ns-08', 'Picture shows a tiny ant. Size word?', 'Small', ['Loud', 'Cold'], 'A tiny ant is pequeño (small).'),
    ('ns-09', 'You hear "un pez pequeño." Picture?', 'Small fish', ['Tall tree', 'Big cloud'], 'Pez = fish, pequeño = small.'),
    ('ns-10', 'You hear "un árbol grande." Picture?', 'Big tree', ['Tiny duck', 'Blue hat'], 'Árbol = tree, grande = big.'),
    ('ns-11', 'You hear "una flor." Where does it grow?', 'In gardens', ['On rooftops', 'In shoes'], 'Flowers grow in soil and gardens.'),
    ('ns-12', 'How does "j" sound inside "pájaro"?', 'Soft h', ['Strong k', 'Buzzy z'], 'Spanish j sounds like a soft h: PAH-hah-roh.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:nature-and-size-clues')

# Pool B: weather-and-media-clues (12)
pB_slots = places(12, 3, 6022)
pB_items = [
    ('wm-01', 'Which phrase means "It is sunny"?', 'Hace sol', ['Es grande', 'Es pequeño'], 'Hace sol means it is sunny.'),
    ('wm-02', 'Which word means "It is raining"?', 'Llueve', ['Pequeño', 'Canción'], 'Llueve means it is raining.'),
    ('wm-03', 'Which word names a cloud?', 'Nube', ['Flor', 'Pez'], 'Nube means cloud.'),
    ('wm-04', 'Picture shows umbrellas and puddles. Weather?', 'Rainy day', ['Snow fall', 'Windy fog'], 'Rain brings puddles and umbrellas.'),
    ('wm-05', 'Picture shows sunglasses and bright rays. Weather?', 'Sunny day', ['Rain drop', 'Windy fog'], 'Sunny days call for sunglasses.'),
    ('wm-06', 'Picture shows fluffy white puffs in sky. Object?', 'White cloud', ['Black rock', 'Yellow leaf'], 'Clouds float in the sky.'),
    ('wm-07', 'How is the "h" in "hace sol" pronounced?', 'Silent', ['Sharp', 'Noisy'], 'Spanish h is silent: AH-seh SOHL.'),
    ('wm-08', 'How is "ll" in "llueve" usually pronounced?', 'Like y', ['Like b', 'Like z'], 'Double l says y: YWEH-beh.'),
    ('wm-09', 'You hear one known word plus a photo. Strategy?', 'Use both clues', ['Ignore photos', 'Skip listening'], 'Pairing audio cues with visuals unlocks facts.'),
    ('wm-10', 'Video card shows a soaring falcon. Key word?', 'Pájaro', ['Llueve', 'Pequeño'], 'A falcon is un pájaro (bird).'),
    ('wm-11', 'Photo shows a trout swimming. Key word?', 'Pez', ['Sol', 'Tres'], 'A trout is un pez (fish).'),
    ('wm-12', 'Pronunciation guide for "pequeño"?', 'peh-KEH-nyoh', ['pah-KOO-nah', 'pee-KAH-loh'], 'Remember ñ sounds like ny.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:weather-and-media-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 6023)
prA_items = [
    ('play-ns-1', 'Word for fish:', 'Pez', ['Flor', 'Sol'], 'Pez = fish.'),
    ('play-ns-2', 'Word for bird:', 'Pájaro', ['Flor', 'Nube'], 'Pájaro = bird.'),
    ('play-ns-3', 'Word for tree:', 'Árbol', ['Sol', 'Pez'], 'Árbol = tree.'),
    ('play-ns-4', 'Word for flower:', 'Flor', ['Cuento', 'Pez'], 'Flor = flower.'),
    ('play-ns-5', 'Word for big:', 'Grande', ['Pequeño', 'Manzana'], 'Grande = big.'),
    ('play-ns-6', 'Word for small:', 'Pequeño', ['Estrella', 'Flor'], 'Pequeño = small.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:nature-and-size-clues')

prB_slots = places(6, 3, 6024)
prB_items = [
    ('play-wm-1', 'Phrase for sunny:', 'Hace sol', ['Llueve', 'Nube'], 'Hace sol = sunny.'),
    ('play-wm-2', 'Word for raining:', 'Llueve', ['Estrella', 'Pez'], 'Llueve = raining.'),
    ('play-wm-3', 'Word for cloud:', 'Nube', ['Ventana', 'Sol'], 'Nube = cloud.'),
    ('play-wm-4', 'Sound of h in "hace":', 'Silent', ['Noisy', 'Snappy'], 'Spanish h is silent.'),
    ('play-wm-5', 'Sound of ll in "llueve":', 'Like y', ['Like z', 'Like d'], 'Double l = y.'),
    ('play-wm-6', 'Phrase "árbol grande":', 'Big tree', ['Tiny cup', 'Red hat'], 'Árbol grande = big tree.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:weather-and-media-clues')

L.set_checks('nature-and-size-clues', 'weather-and-media-clues')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'LISTENING CONDITION: Full credit for this listening check requires a fluent Spanish speaker reading aloud while your child uses pictures only (no printed Spanish clues visible). If no fluent speaker is available today, practice the words warmly and keep the listening check paused.',
        'ADULT-ONLY PROMPT SEQUENCE (keep this page hidden from your child while reading): After your child draws a big tree, small flower, and sun OR rain (no words written), call out slowly in any order: (1) "Mira un árbol grande." (2) "Busca una flor pequeña." (3) Say "Hace sol" or "Llueve" matching their sky. Pause for pointing after each cue.',
        'Key sounds: grande (GRAHN-deh), pequeño (peh-KEH-nyoh), pez (PEHS), pájaro (PAH-hah-roh), árbol (AR-bohl), flor (FLOHR), hace sol (AH-seh SOHL), llueve (YWEH-beh), nube (NOO-beh).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking kids must translate every single word of a sentence to understand it.',
            'coachingPrompt': 'Celebrate catching ONE key word + the picture clue ("You heard árbol and saw a tree—you got it!").',
        },
        {
            'misconception': 'Pronouncing h in hace sol or ll as l in llueve.',
            'coachingPrompt': 'Whisper: "Silent h: AH-seh SOHL! Double l says y: YWEH-beh!"',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on nature/size clues and 4 on weather/media clues. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on nature/size clues and 3 on weather/media clues. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
