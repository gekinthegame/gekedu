"""Kindergarten Spanish M3-L01 (WL.K12.NM.1.5): Canciones: Simple Songs, Rhymes, and Stories.

Listening benchmark: D14/D15 audio pending (unrecorded). Original public-domain-style animal rhymes only.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    3,
    1,
    'Canciones: Simple Songs, Rhymes, and Stories',
    'gk.spanish.nm.k_songs_and_rhymes',
    'WL.K12.NM.1.5',
    [],
)

L.text(
    'goal',
    'g-world',
    'Pip taps a gentle drum beside the meadow pond! Rhymes, songs, and read-aloud animal stories make new Spanish words joyful and easy to remember. '
    'Today a fluent Spanish speaker reads short chants aloud while you listen first! If a fluent speaker is not with you today, practice these words playfully and save the listening check for later.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can listen to simple Spanish rhymes, chants, and short read-aloud stories and understand the key words.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads each chant aloud slowly, clapping on each beat.',
        'Point to the animal or sky word when you hear it repeated!',
    ],
)
L.word('g-word1', 'Gato [GAH-toh] / Perro [PEH-rroh]', 'Cat / Dog.')
L.word('g-word2', 'Pato [PAH-toh] / Rana [RAH-nah]', 'Duck / Frog.')
L.word('g-word3', 'Sol [SOHL] / Luna [LOO-nah]', 'Sun / Moon.')
L.word('g-word4', 'Canción [kahn-SYOHN] / Cuento [KWEHN-toh]', 'Song / Story.')
L.word('g-word5', 'Rima [REE-mah]', 'Rhyme — words that end with the same sound (like gato and pato!).')

L.text('teach', 't-head', 'Listen for Rhymes & Story Clues')
L.text('teach', 't-1', '1. Listen to Pip’s tiny rhyme chant (original lines): "Un gato, dos gatos, mira el sol; un pato, dos patos, canta el sol!" Notice gato and pato BOTH end in -ato!')
L.text('teach', 't-2', '2. Story line: "El perro mira la luna. La rana salta al agua." (The dog looks at the moon. The frog jumps to the water.)')
L.text('teach', 't-3', '3. Song & story words: canción (song), cuento (story), rima (rhyme), sol (sun), luna (moon).')
L.text('teach', 't-4', 'Tip: Clap a slow steady beat while listening so matching end sounds (like -ato in gato and pato) pop right out!')

L.text('worked', 'w1-intro', 'Worked Example 1: Listen to "Un gato y un pato." Which two Spanish animal words RHYME?')
L.step('w1-s1', 'Gato ends in -ato; pato ends in -ato.')
L.step('w1-s2', 'Gato (cat) and pato (duck) rhyme!')

L.text('worked', 'w2-intro', 'Worked Example 2: Read aloud: "La rana salta al agua." Which animal jumps in that story line?')
L.step('w2-s1', 'Remember rana means frog and salta means jump.')
L.step('w2-s2', 'The frog (la rana) jumps to the water!')

# Guided (3)
L.one(
    'gp1',
    'Which animal word rhymes with "gato" (cat)?',
    ['Pato', 'Luna', 'Sol'],
    1,
    'Gato and pato both end with the "-ato" sound.',
    'guided',
    hint='Listen for the word ending in the same sound as GAH-toh.',
)
L.one(
    'gp2',
    'In "La rana salta al agua," what does "rana" mean?',
    ['Moon', 'Frog', 'Song'],
    2,
    'Rana [RAH-nah] means frog.',
    'guided',
    hint='Think of the green animal jumping by the pond.',
)
L.one(
    'gp3',
    'Which Spanish word means "story"?',
    ['Perro', 'Sol', 'Cuento'],
    3,
    'Cuento [KWEHN-toh] means story.',
    'guided',
    hint='You hear one read aloud before bedtime.',
)

# Independent (6)
L.one(
    'ip1',
    'Which word means "song"?',
    ['Canción', 'Perro', 'Pato'],
    1,
    'Canción means song.',
    'independent',
)
L.one(
    'ip2',
    'Which sky word shines brightly during the day?',
    ['Luna', 'Sol', 'Rana'],
    2,
    'Sol [SOHL] means sun.',
    'independent',
)
L.one(
    'ip3',
    'Which sky word glows at night above the pond?',
    ['Pato', 'Gato', 'Luna'],
    3,
    'Luna [LOO-nah] means moon.',
    'independent',
)
L.one(
    'ip4',
    'In "El perro mira la luna," which animal is looking up?',
    ['A dog', 'A duck', 'A cat'],
    1,
    'Perro [PEH-rroh] means dog.',
    'independent',
)
L.one(
    'ip5',
    'What is a "rima" in a song or poem?',
    ['Sleeping bear', 'Matching end sounds', 'Loud drums'],
    2,
    'Rhymes share matching ending sounds, like gato and pato.',
    'independent',
)
L.one(
    'ip6',
    'Which pair lists two animals from Pip’s pond chant?',
    ['Sol, luna', 'Cuento, rima', 'Pato, rana'],
    3,
    'Pato (duck) and rana (frog) live near ponds.',
    'independent',
)

L.written(
    'ae1',
    'Unseen listening check: Cover this page and clap gently as a fluent Spanish speaker reads one short rhyme from the parent page aloud. Tell which two animal words rhyme and what they mean!',
    'Fluent speaker observes unseen listening BEFORE showing any printed words: child identifies the two rhyming animal words and shares at least two word meanings. Without fluent delivery, keep this listening check paused.',
    'Child listened with the page covered, heard the rhyme aloud, named gato and pato as rhyming, and shared cat, duck, frog, and sun.',
    'apply',
)
L.written(
    'ext1',
    'Make up one silly two-word chant with a grown-up using one animal (gato, perro, pato, rana) and sol or luna!',
    'Verify accurate pairing of chosen Spanish animal and sky word.',
    '¡Perro, sol! ¡Gato, luna!',
    'extension',
)

# Pool A: rhyme-and-story-animals (12)
pA_slots = places(12, 3, 6011)
pA_items = [
    ('rs-01', 'Which word names a cat?', 'Gato', ['Mesa', 'Silla'], 'Gato means cat.'),
    ('rs-02', 'Which word names a dog?', 'Perro', ['Lápiz', 'Libros'], 'Perro means dog.'),
    ('rs-03', 'Which word names a duck?', 'Pato', ['Casa', 'Nube'], 'Pato means duck.'),
    ('rs-04', 'Which word names a frog?', 'Rana', ['Árbol', 'Flor'], 'Rana means frog.'),
    ('rs-05', 'Which pair rhymes in Spanish?', 'Gato y pato', ['Luna y sol', 'Rana y pez'], 'Gato and pato rhyme (-ato).'),
    ('rs-06', 'Which two animals share the -ato ending?', 'Cat and duck', ['Frog and dog', 'Fish and sun'], 'Pato and gato rhyme (-ato).'),
    ('rs-07', 'Chant line: "El gato mira el sol." Animal?', 'Cat', ['Frog', 'Duck'], 'Gato means cat.'),
    ('rs-08', 'Chant line: "El pato canta hoy." Animal?', 'Duck', ['Wolf', 'Bear'], 'Pato means duck.'),
    ('rs-09', 'Story line: "La rana salta." Action?', 'Jumps', ['Sleeps', 'Reads'], 'Salta means jumps.'),
    ('rs-10', 'Story line: "El perro camina." Action?', 'Walks', ['Bakes', 'Sings'], 'Camina means walks.'),
    ('rs-11', 'Story line: "El gato escucha." Action?', 'Listens', ['Swims', 'Dances'], 'Escucha means listens.'),
    ('rs-12', 'Story line: "La rana mira." Action?', 'Looks', ['Yawns', 'Drops'], 'Mira means looks.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:rhyme-and-story-animals')

# Pool B: songs-sky-and-rhymes (12) — unique right labels
pB_slots = places(12, 3, 6012)
pB_items = [
    ('ss-01', 'Which word means "sun"?', 'Sol', ['Luna', 'Gato'], 'Sol means sun.'),
    ('ss-02', 'Which word means "moon"?', 'Luna', ['Cuento', 'Pez'], 'Luna means moon.'),
    ('ss-03', 'Which word means music you sing?', 'Canción', ['Pato', 'Ventana'], 'Canción means song.'),
    ('ss-04', 'Which word means "story"?', 'Cuento', ['Sol', 'Ventana'], 'Cuento means story.'),
    ('ss-05', 'Which word means "rhyme"?', 'Rima', ['Silla', 'Casa'], 'Rima means rhyme.'),
    ('ss-06', 'Which sky object shines in daytime chants?', 'The sun', ['The cloud', 'The lamps'], 'El sol shines by day.'),
    ('ss-07', 'Which sky object glows in bedtime chants?', 'The moon', ['The bat', 'The boots'], 'La luna glows at night.'),
    ('ss-08', 'What makes two words rhyme in a chant?', 'Same ending', ['Same shirt', 'Same plate'], 'Rhymes share ending sounds.'),
    ('ss-09', 'Which word helps kids feel a song’s steady pattern?', 'Beat claps', ['Loud horns', 'Fast naps'], 'Clapping the beat highlights rhythm.'),
    ('ss-10', 'Read-aloud "Dos ranas en el agua." How many frogs?', 'Two frogs', ['Five frogs', 'One frog'], 'Dos means 2.'),
    ('ss-11', 'Read-aloud "Tres gatos con el sol." How many cats?', 'Three cats', ['Eight cats', 'Seven cats'], 'Tres means 3.'),
    ('ss-12', 'How do you pronounce "canción"?', 'kahn-SYOHN', ['kehn-TOOH', 'kohn-FAHR'], 'Canción sounds like kahn-SYOHN.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:songs-sky-and-rhymes')

# Practice (6 + 6)
prA_slots = places(6, 3, 6013)
prA_items = [
    ('play-rs-1', 'Word for cat:', 'Gato', ['Luna', 'Sol'], 'Gato = cat.'),
    ('play-rs-2', 'Word for dog:', 'Perro', ['Cuento', 'Canción'], 'Perro = dog.'),
    ('play-rs-3', 'Word for duck:', 'Pato', ['Sol', 'Cuento'], 'Pato = duck.'),
    ('play-rs-4', 'Word for frog:', 'Rana', ['Gato', 'Luna'], 'Rana = frog.'),
    ('play-rs-5', 'Rhymes with gato:', 'Pato', ['Sol', 'Luna'], 'Gato and pato rhyme.'),
    ('play-rs-6', 'In "el gato mira," action:', 'Looks', ['Naps', 'Eats'], 'Mira = looks.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:rhyme-and-story-animals')

prB_slots = places(6, 3, 6014)
prB_items = [
    ('play-ss-1', 'Word for sun:', 'Sol', ['Luna', 'Rana'], 'Sol = sun.'),
    ('play-ss-2', 'Word for moon:', 'Luna', ['Sol', 'Gato'], 'Luna = moon.'),
    ('play-ss-3', 'Word for song:', 'Canción', ['Ventana', 'Manzana'], 'Canción = song.'),
    ('play-ss-4', 'Word for story:', 'Cuento', ['Canción', 'Ventana'], 'Cuento = story.'),
    ('play-ss-5', 'Word for rhyme:', 'Rima', ['Sol', 'Agua'], 'Rima = rhyme.'),
    ('play-ss-6', 'In "dos patos," how many?', 'Two', ['Six', 'Ten'], 'Dos = 2.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:songs-sky-and-rhymes')

L.set_checks('rhyme-and-story-animals', 'songs-sky-and-rhymes')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'LISTENING CONDITION: Full credit for this listening check requires a fluent Spanish speaker reading an unseen rhyme aloud (keep the printed line hidden from your child so reading cannot substitute for hearing). If no fluent speaker is available today, enjoy clapping the rhythm as warm practice and keep the listening check paused.',
        'ADULT-ONLY UNSEEN PROMPT SEQUENCE (cover this page from your child while reading): Clap a steady beat and read slowly twice: "Un gato, un pato, miran el sol. La rana salta, ¡qué buena canción!" Ask: (1) Which two animal words rhyme? (gato, pato). (2) What do two of those words mean? (cat, duck, frog, sun). Do not show the printed rhyme first.',
        'Clap a slow steady beat while reading gato/pato aloud so kids hear the matching -ato rhyme!',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up pato (duck) and gato (cat) because they rhyme.',
            'coachingPrompt': 'Make a tiny quack on P-p-pato and a meow on G-g-gato!',
        },
        {
            'misconception': 'Rolling the rr in perro feeling tricky at age 5.',
            'coachingPrompt': 'Totally normal! A soft tapped r is completely understood—never stress a rolled rr.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on rhyme/story animals and 4 on songs/sky/rhymes. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on rhyme/story animals and 3 on songs/sky/rhymes. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
