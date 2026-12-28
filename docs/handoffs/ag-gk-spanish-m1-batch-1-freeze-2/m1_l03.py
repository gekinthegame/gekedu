"""Kindergarten Spanish M1-L03 (WL.K12.NM.1.1): ¡Soy yo! Hearing Words About Me.

Listening benchmark: D14/D15 audio pending (unrecorded). Adult or fluent speaker reads cues aloud.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    1,
    3,
    '¡Soy yo! Hearing Words About Me',
    'gk.spanish.nm.k_words_about_me',
    'WL.K12.NM.1.1',
    [],
)

L.text(
    'goal',
    'g-world',
    'Mateo points to a mirror, his smiling face, and his hands as he plays a listening game! '
    'Today a grown-up or fluent Spanish speaker says Spanish words about YOU aloud—and you listen first and point or show the face that matches! '
    'If a fluent speaker is not with you today, practice these words together playfully and save the listening check for later.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can listen to basic Spanish words and short phrases about myself and show understanding by pointing, acting, or choosing.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every Spanish cue aloud without pointing to the English meaning first.',
        'Stand where you have room to touch your head, wave your hands, and make a happy smile!',
    ],
)
L.word('g-word1', 'Yo [YOH]', 'I / Me. Point gently to yourself!')
L.word('g-word2', 'Niño [NEE-nyoh] / Niña [NEE-nyah]', 'Boy / Girl (ñ sounds like ny).')
L.word('g-word3', 'Cabeza [kah-BEH-sah] / Manos [MAH-nohs]', 'Head / Hands.')
L.word('g-word4', 'Ojos [OH-hohs] / Boca [BOH-kah]', 'Eyes / Mouth (Spanish j sounds like a soft breathy h).')
L.word('g-word5', 'Feliz [feh-LEES] / Triste [TREE-steh]', 'Happy / Sad.')
L.word('g-word6', '¿Cómo estás? [KOH-moh eh-STAHS]', 'How are you? Answer: ¡Bien! [BYEHN] (Good!).')

L.text('teach', 't-head', 'Listen, Point, and Act It Out!')
L.text('teach', 't-1', '1. About me: Yo (me), niño (boy), niña (girl). Point to yourself or a picture when you hear these words.')
L.text('teach', 't-2', '2. Body parts: Cabeza (head), ojos (eyes), boca (mouth), manos (hands). Touch each one gently as you hear the Spanish word!')
L.text('teach', 't-3', '3. Feelings: Feliz (happy—big smile!), triste (sad—tiny frown), bien (good—thumbs up!).')
L.text('teach', 't-4', 'Sound tip: Spanish j in ojos sounds like a gentle English h (OH-hohs). Remember: Spanish is for LISTENING today, so listen with your ears first!')

L.text('worked', 'w1-intro', 'Worked Example 1: You hear a grown-up say "manos" [MAH-nohs]. What do you wiggle?')
L.step('w1-s1', 'Think of the body words: cabeza = head, ojos = eyes, manos = hands.')
L.step('w1-s2', 'Wiggle both hands! Manos means hands.')

L.text('worked', 'w2-intro', 'Worked Example 2: You hear "¿Cómo estás?" and feel great today. Which word means "Good!"?')
L.step('w2-s1', 'Triste means sad; feliz means happy; bien means good / well.')
L.step('w2-s2', 'Smile and say: ¡Bien! [BYEHN] (or ¡Feliz!).')

# Guided (3)
L.one(
    'gp1',
    'A grown-up says "cabeza." Which body part should you touch?',
    ['Your head', 'Your shoe', 'Your spoon'],
    1,
    'Cabeza [kah-BEH-sah] means head.',
    'guided',
    hint='Touch the very top part where your hair or hat sits.',
)
L.one(
    'gp2',
    'A grown-up says "feliz." Which face matches the word?',
    ['Sleepy yawn', 'Big smile', 'Tiny frown'],
    2,
    'Feliz [feh-LEES] means happy.',
    'guided',
    hint='Show a joyful grin when someone feels good.',
)
L.one(
    'gp3',
    'A grown-up says "ojos." Which body part do you point near?',
    ['Your knees', 'Your belly', 'Your eyes'],
    3,
    'Ojos [OH-hohs] means eyes.',
    'guided',
    hint='Use these to look at sunny clouds and picture books.',
)

# Independent (6)
L.one(
    'ip1',
    'You hear the Spanish word "manos." What does it mean?',
    ['Hands', 'Shoes', 'Apples'],
    1,
    'Manos [MAH-nohs] means hands.',
    'independent',
)
L.one(
    'ip2',
    'You hear "triste." Which feeling does it describe?',
    ['Hungry', 'Sad', 'Proud'],
    2,
    'Triste [TREE-steh] means sad.',
    'independent',
)
L.one(
    'ip3',
    'You hear "boca." Which part do you use to sing a song?',
    ['Elbows', 'Ears', 'Mouth'],
    3,
    'Boca [BOH-kah] means mouth.',
    'independent',
)
L.one(
    'ip4',
    'You hear "yo" with a gentle point toward oneself. What does "yo" mean?',
    ['Me or I', 'The bus', 'Red hat'],
    1,
    'Yo [YOH] means I or me.',
    'independent',
)
L.one(
    'ip5',
    'You hear "¿Cómo estás?" What is the grown-up asking?',
    ['What color?', 'How are you?', 'Where is Pip?'],
    2,
    '¿Cómo estás? asks how someone is feeling.',
    'independent',
)
L.one(
    'ip6',
    'You hear "¡Bien!" after asking how Mateo feels. How does he feel?',
    ['Tired', 'Angry', 'Good'],
    3,
    '¡Bien! [BYEHN] means good or well.',
    'independent',
)

L.written(
    'ae1',
    'Listen-and-point check: Cover the word list on this page. Listen as a fluent Spanish speaker reads three short prompts aloud from the parent page, then point to the body part or show the matching face!',
    'Fluent speaker observes unseen listening: child matches at least 2 of 3 spoken cues accurately without seeing written words first. Without fluent delivery, keep this listening check paused.',
    'Grown-up read the hidden prompts aloud; child touched hands, pointed near eyes, and smiled on the happy cue.',
    'apply',
)
L.written(
    'ext1',
    'Draw a silly monster or puppet face and point as your grown-up calls out cabeza, ojos, boca, and manos in Spanish.',
    'Confirm pointing matches each spoken Spanish body word accurately.',
    'Child pointed to the monster’s big round ojos and waving manos.',
    'extension',
)

# Pool A: body-and-self-words (12)
pA_slots = places(12, 3, 4031)
pA_items = [
    ('bs-01', 'You hear "cabeza." Which part is it?', 'Head', ['Foot', 'Knee'], 'Cabeza means head.'),
    ('bs-02', 'You hear "ojos." Which part is it?', 'Eyes', ['Toes', 'Arms'], 'Ojos means eyes.'),
    ('bs-03', 'You hear "boca." Which part is it?', 'Mouth', ['Elbow', 'Thumb'], 'Boca means mouth.'),
    ('bs-04', 'You hear "manos." Which part is it?', 'Hands', ['Ears', 'Chin'], 'Manos means hands.'),
    ('bs-05', 'You hear "yo." Who does it mean?', 'I or me', ['Big dog', 'New toy'], 'Yo means I or me.'),
    ('bs-06', 'You hear "niño." Which word matches?', 'Boy', ['Hat', 'Sun'], 'Niño means boy.'),
    ('bs-07', 'You hear "niña." Which word matches?', 'Girl', ['Bird', 'Desk'], 'Niña means girl.'),
    ('bs-08', 'Which word matches waving fingers?', 'Manos', ['Ojos', 'Boca'], 'Manos means hands.'),
    ('bs-09', 'Which word matches wearing a hat?', 'Cabeza', ['Manos', 'Ojos'], 'A hat sits on la cabeza (head).'),
    ('bs-10', 'Which word matches smiling wide?', 'Boca', ['Niño', 'Manos'], 'A smile shows on la boca (mouth).'),
    ('bs-11', 'Which word matches blinking twice?', 'Ojos', ['Boca', 'Niña'], 'You blink your ojos (eyes).'),
    ('bs-12', 'Which sound does "j" make in "ojos"?', 'Soft h', ['Hard g', 'Loud z'], 'Spanish j sounds like a breathy h: OH-hohs.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:body-and-self-words')

# Pool B: feelings-and-questions (12)
pB_slots = places(12, 3, 4032)
pB_items = [
    ('fq-01', 'You hear "feliz." Which feeling is it?', 'Happy', ['Sleepy', 'Grumpy'], 'Feliz means happy.'),
    ('fq-02', 'You hear "triste." Which feeling is it?', 'Sad', ['Mad', 'Hot'], 'Triste means sad.'),
    ('fq-03', 'You hear "¡Bien!" Which meaning fits?', 'Good', ['Cold', 'Fast'], 'Bien means good or well.'),
    ('fq-04', 'You hear "¿Cómo estás?" What is asked?', 'How are you?', ['Who is tall?', 'What is red?'], '¿Cómo estás? asks how someone is doing.'),
    ('fq-05', 'Which Spanish word fits a big grin?', 'Feliz', ['Triste', 'Boca'], 'Feliz describes feeling happy.'),
    ('fq-06', 'Which Spanish word fits a tiny tear?', 'Triste', ['Feliz', 'Manos'], 'Triste describes feeling sad.'),
    ('fq-07', 'A puppet asks "¿Cómo estás?" Best reply?', '¡Bien!', ['¡Ojos!', '¡Niño!'], '¡Bien! answers that you are good.'),
    ('fq-08', 'Which word names feeling well today?', 'Bien', ['Ojos', 'Yo'], 'Bien means good or well.'),
    ('fq-09', 'A grown-up smiles and says "feliz." You:', 'Show a grin', ['Hide a book', 'Touch knees'], 'Feliz matches a joyful smile.'),
    ('fq-10', 'To show "triste" in a game, you make a:', 'Gentle frown', ['Loud sneeze', 'Silly bounce'], 'Triste matches a sad face.'),
    ('fq-11', 'Which phrase is a feeling QUESTION?', '¿Cómo estás?', ['¡Buenos días!', '¡Hasta luego!'], '¿Cómo estás? asks how someone feels.'),
    ('fq-12', 'How do you pronounce "yo" in Spanish?', 'Like YOH', ['Like WOO', 'Like JEE'], 'Yo sounds like YOH.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:feelings-and-questions')

# Practice (6 + 6)
prA_slots = places(6, 3, 4033)
prA_items = [
    ('play-bs-1', 'Spanish word for head:', 'Cabeza', ['Manos', 'Ojos'], 'Cabeza means head.'),
    ('play-bs-2', 'Spanish word for eyes:', 'Ojos', ['Yo', 'Boca'], 'Ojos means eyes.'),
    ('play-bs-3', 'Spanish word for mouth:', 'Boca', ['Ojos', 'Niña'], 'Boca means mouth.'),
    ('play-bs-4', 'Spanish word for hands:', 'Manos', ['Cabeza', 'Triste'], 'Manos means hands.'),
    ('play-bs-5', 'Spanish word for boy:', 'Niño', ['Niña', 'Boca'], 'Niño means boy.'),
    ('play-bs-6', 'Spanish word for I / me:', 'Yo', ['No', 'Sí'], 'Yo means I or me.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:body-and-self-words')

prB_slots = places(6, 3, 4034)
prB_items = [
    ('play-fq-1', 'Spanish word for happy:', 'Feliz', ['Ojos', 'Manos'], 'Feliz means happy.'),
    ('play-fq-2', 'Spanish word for sad:', 'Triste', ['Feliz', 'Cabeza'], 'Triste means sad.'),
    ('play-fq-3', 'Reply meaning good / well:', 'Bien', ['Ojos', 'Boca'], 'Bien means good or well.'),
    ('play-fq-4', 'Ask "How are you?":', '¿Cómo estás?', ['¿Hasta luego?', '¡Buenos días!'], '¿Cómo estás? asks how someone is.'),
    ('play-fq-5', 'Sound of j in ojos:', 'Soft h', ['Loud s', 'Hard k'], 'Spanish j sounds like a soft h.'),
    ('play-fq-6', 'Spanish word for girl:', 'Niña', ['Niño', 'Ojos'], 'Niña means girl.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:feelings-and-questions')

L.set_checks('body-and-self-words', 'feelings-and-questions')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'LISTENING CONDITION: Full credit for this listening check requires a fluent Spanish speaker reading aloud (without showing written words). If no fluent speaker is available today, enjoy the lesson as warm practice and keep the listening check paused until a fluent speaker can read the prompts.',
        'ADULT-ONLY PROMPT SEQUENCE (keep this page hidden from your child while reading): (1) Say "manos" twice — child wiggles hands. (2) Say "ojos" twice — child points near eyes. (3) Say "feliz" twice — child shows a smile. Optional extra: say "cabeza" twice — child touches head. No English hints or printed words while listening.',
        'Key sounds: cabeza (kah-BEH-sah), manos (MAH-nohs), ojos (OH-hohs, soft h), boca (BOH-kah), niño/niña (NEE-nyoh / NEE-nyah), feliz (feh-LEES), triste (TREE-steh), bien (BYEHN).',
        'Play with gentle movement: pointing and smiling help five-year-olds lock in new words fast.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Saying the j in ojos like an English j ("OH-johs").',
            'coachingPrompt': 'Whisper a gentle h sound: "OH-hohs."',
        },
        {
            'misconception': 'Treating printed English text alone as satisfying a listening skill.',
            'coachingPrompt': 'Always say the Spanish cue out loud and let your child point or answer by ear before checking the page.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on body/self words and 4 on feelings/questions. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on body/self words and 3 on feelings/questions. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
