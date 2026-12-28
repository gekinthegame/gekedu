"""Kindergarten Spanish M4-L03 (WL.K12.NM.6.3): Let's Join In: A Song, Game, or Dance.

Hands-on cultural play lesson: game: null, mission checked by parent. At-home option required.
Zero unlicensed lyrics — uses original clapping chants and invites rights-cleared family/library tunes.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    4,
    3,
    'Let’s Join In: A Song, Game, or Dance',
    'gk.spanish.nm.k_cultural_play',
    'WL.K12.NM.6.3',
    ['WL.K12.NM.6.1'],
)

L.text(
    'goal',
    'g-world',
    'Camila taps a joyful three-beat pattern in the courtyard—¡palmas, palmas, gira! '
    'Across Peru and Spanish-speaking communities, children share circle games, clapping chants, songs, and lively dances together! '
    'You can do this lesson right at home with a grown-up—clapping, humming, stepping, or simply keeping the beat! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can join in an age-appropriate Spanish clapping game, chant, or gentle dance at home with curiosity and respect.',
)
L.items(
    'goal',
    'g-before',
    [
        'Clear a tiny safe space to clap, sway, or take a gentle step at home.',
        'Shy learners can tap their knees or count aloud—joining at your own comfort level always counts!',
    ],
)
L.word('g-word1', 'Cantar [kahn-TAR]', 'To sing.')
L.word('g-word2', 'Bailar [bah-ee-LAR]', 'To dance.')
L.word('g-word3', 'Jugar [hoo-GAR]', 'To play (Spanish j sounds like soft h!).')
L.word('g-word4', 'Palmas [PAHL-mahs]', 'Claps (clap hands together to the beat!).')
L.word('g-word5', 'Ronda [ROHN-dah]', 'Circle game played together with music or chants.')
L.word('g-word6', 'Ritmo [REET-moh] / Turno [TOOR-noh]', 'Rhythm (steady beat) / Turn (taking turns kindly).')

L.text('teach', 't-head', 'Clap, Sing, Play, Take Turns!')
L.text('teach', 't-1', '1. Try Camila’s original home clapping chant (zero extra gear needed!): "Uno, dos, tres — ¡palmas! Uno, dos, tres — ¡baila!" Clap on ¡palmas! and sway gently on ¡baila!')
L.text('teach', 't-2', '2. Optional family choice: Enjoy one rights-cleared traditional song or circle game you already know from home or your public library (for example, ask a grown-up before picking any music video).')
L.text('teach', 't-3', '3. Respectful play rules: Take turns (tu turno!), smile, keep hands gentle, and remember that sacred or ceremonial dances are watched respectfully—not copied as silly costumes.')
L.text('teach', 't-4', '4. Note on audio: Recorded authentic-speaker songs remain pending D14/D15 (AUDIO_MANIFEST_D14_D15.json); live parent-led rhythm play works great today!')

L.text('worked', 'w1-intro', 'Worked Example 1: Your family plays "Uno, dos, tres — ¡palmas!" What should you do on ¡palmas!?')
L.step('w1-s1', 'Palmas [PAHL-mahs] means hand claps.')
L.step('w1-s2', 'Clap cheerfully on the beat: clap, clap!')

L.text('worked', 'w2-intro', 'Worked Example 2: A child feels shy about dancing in a circle game (ronda). What is a respectful way to join?')
L.step('w2-s1', 'Everyone can enjoy music differently without pressure.')
L.step('w2-s2', 'Tapping the steady beat (ritmo) or counting uno, dos, tres joins right in!')

# Guided (3)
L.one(
    'gp1',
    'Which Spanish verb means "to sing"?',
    ['Cantar', 'Dormir', 'Correr'],
    1,
    'Cantar [kahn-TAR] means to sing.',
    'guided',
    hint='Listen for the word starting with C when you use your singing voice.',
)
L.one(
    'gp2',
    'Which Spanish word means "hand claps"?',
    ['Ronda', 'Palmas', 'Turno'],
    2,
    'Palmas [PAHL-mahs] means claps (like palms of your hands!).',
    'guided',
    hint='Think of bringing both open palms together.',
)
L.one(
    'gp3',
    'Which Spanish verb means "to play"?',
    ['Comer', 'Mirar', 'Jugar'],
    3,
    'Jugar [hoo-GAR] means to play.',
    'guided',
    hint='Look for the word that starts with the soft-h letter j.',
)

# Independent (6)
L.one(
    'ip1',
    'Which Spanish verb means "to dance"?',
    ['Bailar', 'Abrir', 'Poner'],
    1,
    'Bailar [bah-ee-LAR] means to dance.',
    'independent',
)
L.one(
    'ip2',
    'What is a "ronda"?',
    ['Heavy boot', 'Circle game', 'Paper plate'],
    2,
    'A ronda is a cheerful circle game with songs or chants.',
    'independent',
)
L.one(
    'ip3',
    'Which Spanish word means "steady beat" or "rhythm"?',
    ['Zapato', 'Comida', 'Ritmo'],
    3,
    'Ritmo [REET-moh] means rhythm.',
    'independent',
)
L.one(
    'ip4',
    'Which Spanish word means "turn" when sharing a game?',
    ['Turno', 'Nube', 'Mesa'],
    1,
    'Turno [TOOR-noh] means turn (¡tu turno! = your turn!).',
    'independent',
)
L.one(
    'ip5',
    'What should you do if a friend prefers clapping instead of twirling?',
    ['Force them up', 'Cheer their beat', 'End the whole day'],
    2,
    'Clapping or tapping the beat lets every child join safely.',
    'independent',
)
L.one(
    'ip6',
    'Where can you safely try this Spanish clapping chant?',
    ['Only on stages', 'Only abroad', 'Right at home'],
    3,
    'At-home play with a parent or sibling completes the activity.',
    'independent',
)

L.written(
    'ae1',
    'At-home play mission (grown-up checks): Join in Camila’s clapping chant ("Uno, dos, tres — ¡palmas! Uno, dos, tres — ¡baila!") OR a family/library Spanish song or circle game right at home! Grown-up writes down what you tried and whether you clapped, sang, or swayed.',
    'Observe cheerful participation (clapping, tapping, counting, singing, or moving) at home with zero forced dancing.',
    'We tried the home clapping chant twice; child kept the steady beat on ¡palmas! and swayed on ¡baila!.',
    'apply',
)
L.written(
    'ext1',
    'Swap roles! Let the child be the rhythm leader calling "Uno, dos, tres — ¡palmas!" while the grown-up follows along.',
    'Verify child gives the Spanish cue and pauses for the response.',
    'Child led three rounds and shouted "¡tu turno!" kindly.',
    'extension',
)

# Pool A: play-and-rhythm-words (12) — unique right labels, balanced lengths
pA_slots = places(12, 3, 7031)
pA_items = [
    ('pr-01', 'Which verb means "to sing"?', 'Cantar', ['Ventana', 'Manzana'], 'Cantar means to sing.'),
    ('pr-02', 'Which verb means "to dance"?', 'Bailar', ['Silla', 'Estrella'], 'Bailar means to dance.'),
    ('pr-03', 'Which verb means "to play"?', 'Jugar', ['Nube', 'Pájaro'], 'Jugar means to play.'),
    ('pr-04', 'Which word means "hand claps"?', 'Palmas', ['Chullo', 'Zapato'], 'Palmas means claps.'),
    ('pr-05', 'Which word means "circle game"?', 'Ronda', ['Andén', 'Papa'], 'Ronda means circle game.'),
    ('pr-06', 'Which word means "rhythm"?', 'Ritmo', ['Camisa', 'Maíz'], 'Ritmo means rhythm.'),
    ('pr-07', 'Which word means "turn"?', 'Turno', ['Naranja', 'Zapato'], 'Turno means turn.'),
    ('pr-08', 'What does "¡tu turno!" invite a friend to do?', 'Take a turn', ['Go to sleep', 'Close books'], '¡Tu turno! means it is your turn.'),
    ('pr-09', 'How do you pronounce "jugar"?', 'hoo-GAR', ['joo-KAH', 'gah-HOOR'], 'Spanish j sounds like soft h: hoo-GAR.'),
    ('pr-10', 'How do you pronounce "palmas"?', 'PAHL-mahs', ['PEEL-mohs', 'PAW-lehs'], 'Palmas sounds like PAHL-mahs.'),
    ('pr-11', 'Which motion matches "¡palmas!"?', 'Clap hands', ['Stare down', 'Pack bags'], 'Clapping matches palmas.'),
    ('pr-12', 'Which sound matches "ritmo"?', 'Steady beat', ['Random yell', 'Broken horn'], 'Ritmo describes a steady musical beat.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:play-and-rhythm-words')

# Pool B: joining-in-respectfully (12) — unique right labels, balanced lengths
pB_slots = places(12, 3, 7032)
pB_items = [
    ('jr-01', 'Which choice lets a shy kid join a song?', 'Tap the beat', ['Angry yelling', 'Hide outside'], 'Tapping along includes everyone warmly.'),
    ('jr-02', 'How do kids share a circle game kindly?', 'Wait for turns', ['Push to front', 'Grab the music bell'], 'Taking turns keeps rondas fun for all.'),
    ('jr-03', 'Which place works great for this song mission?', 'Living room rug', ['Busy highway street', 'Crowded parking lot'], 'An at-home space is always safe and valid.'),
    ('jr-04', 'Who checks the completed song/game mission?', 'Parent/adult', ['Your puppy', 'A stranger'], 'Parents observe hands-on home missions.'),
    ('jr-05', 'Should we treat sacred dances as silly costumes?', 'Respect quietly', ['Mock loudly', 'Yell rudely'], 'Sacred traditions deserve respectful appreciation.'),
    ('jr-06', 'What makes a group rhythm game feel joyful?', 'Kind teamwork', ['Angry loud yells', 'Mean shouting'], 'Warm teamwork invites everyone in.'),
    ('jr-07', 'If you miss one beat in a chant, what is next?', 'Keep clapping', ['Quit forever', 'Throw shoes'], 'Music is practice—just rejoin on the next beat!'),
    ('jr-08', 'May a family use a library song they love?', 'Yes, cleared one', ['Never allowed', 'Only secret tunes'], 'Age-appropriate rights-cleared tunes are welcome.'),
    ('jr-09', 'What helps little dancers stay safe indoors?', 'Open floor space', ['Sharp toy piles', 'Slippery marbles'], 'Clearing toys prevents trips during movement.'),
    ('jr-10', 'Can you count "uno, dos, tres" while swaying?', 'Counts nicely', ['Breaks all the rules', 'Always too quiet'], 'Counting aloud blends Spanish and rhythm!'),
    ('jr-11', 'Which phrase celebrates a friend’s dance turn?', '¡Muy bien!', ['¡Qué tristeza!', '¡Ya basta!'], '¡Muy bien! means "Very good!"'),
    ('jr-12', 'How many minutes makes a happy K music break?', 'Five fun mins', ['Ten full hours', 'Zero seconds'], 'Short joyful bursts fit young learners best.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:joining-in-respectfully')

# Practice (6 + 6)
prA_slots = places(6, 3, 7033)
prA_items = [
    ('play-pr-1', 'Verb "to sing":', 'Cantar', ['Ventana', 'Pez'], 'Cantar = to sing.'),
    ('play-pr-2', 'Verb "to dance":', 'Bailar', ['Silla', 'Estrella'], 'Bailar = to dance.'),
    ('play-pr-3', 'Verb "to play":', 'Jugar', ['Estrella', 'Flor'], 'Jugar = to play.'),
    ('play-pr-4', 'Word for hand claps:', 'Palmas', ['Naranja', 'Sol'], 'Palmas = claps.'),
    ('play-pr-5', 'Word for circle game:', 'Ronda', ['Zapato', 'Pez'], 'Ronda = circle game.'),
    ('play-pr-6', 'Word for steady beat:', 'Ritmo', ['Ventana', 'Sol'], 'Ritmo = rhythm.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:play-and-rhythm-words')

prB_slots = places(6, 3, 7034)
prB_items = [
    ('play-jr-1', 'Sound of j in jugar:', 'Soft h', ['Hard k', 'Buzz z'], 'Soft h sound.'),
    ('play-jr-2', 'Phrase "¡tu turno!":', 'Your turn', ['Sit down', 'Good night'], 'Your turn.'),
    ('play-jr-3', 'Safe home spot:', 'Clear rug', ['Busy road', 'Wet stairs'], 'Clear open floor.'),
    ('play-jr-4', 'Shy friend option:', 'Clap softly', ['Push forward', 'Leave angrily'], 'Clapping softly joins in without pressure.'),
    ('play-jr-5', 'Kind cheer word:', '¡Muy bien!', ['¡Qué frío!', '¡Qué tarde!'], '¡Muy bien! = Very good!'),
    ('play-jr-6', 'Attitude toward dances:', 'Respect', ['Teasing', 'Mocking'], 'Show respectful curiosity.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:joining-in-respectfully')

L.set_checks('play-and-rhythm-words', 'joining-in-respectfully')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes playing rhythm/song games together at home',
    'howToIntroduce': [
        'At-home option built in: no public event, extra gear, or outside contact needed. Original chanting lines are used (zero copyrighted song lyrics).',
        'Cultural framing (CULTURAL_SOURCES_DOSSIER.md): culture-peru@v1 celebrates joyful community rhythm/circle games while avoiding copying sacred or ceremonial dances.',
        'D14/D15 note: authentic recorded music clips remain unrecorded pending D14/D15 (AUDIO_MANIFEST_D14_D15.json). You may also choose a rights-cleared Spanish children’s song from your home or library.',
        'Pronunciation guides: cantar (kahn-TAR), bailar (bah-ee-LAR), jugar (hoo-GAR), palmas (PAHL-mahs), ronda (ROHN-dah), ritmo (REET-moh), turno (TOOR-noh).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking kids must dance out in the open to earn credit.',
            'coachingPrompt': 'Clapping hands, tapping knees, or counting "uno, dos, tres" on the beat is 100% joyful participation!',
        },
        {
            'misconception': 'Pronouncing the j in jugar like an English j.',
            'coachingPrompt': 'Smile and whisper soft h: "hoo-GAR!"',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on play/rhythm words and 4 on joining in respectfully. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on play/rhythm words and 3 on joining in respectfully. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'At-home cultural play mission (parent-observed)',
        'rounds': ['First round', 'Lead-the-beat round'],
        'practiceLabel': 'Words we loved',
        'steps': [
            'Clear a small open floor spot at home (no outside event required).',
            'Try Camila’s clapping chant ("Uno, dos, tres — ¡palmas! Uno, dos, tres — ¡baila!") or one rights-cleared family/library Spanish tune.',
            'Write down what activity was tried and let your child clap, hum, sway, or lead one round.',
        ],
        'checklist': [
            {'skill': 'Joins the rhythm or chant', 'lookFor': 'Claps, taps, sings, counts, or sways along comfortably.'},
            {'skill': 'Plays respectfully', 'lookFor': 'Shares turns kindly and stays curious about new music/games.'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
