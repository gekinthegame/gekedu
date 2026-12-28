"""Grade 1 Social Studies M3-L08 (SS.1.AA.1.1): Voices, Brushes, and Words: Four African American Artists."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    8,
    'Voices, Brushes, and Words: Four African American Artists',
    'g1.social-studies.aa.african_american_artists',
    'SS.1.AA.1.1',
    ['SS.1.A.2.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora visits the final gallery room of her detective museum—a room bursting with singing, portraits, stage voices, and poetry! '
    'Today you will meet four celebrated African American artists whose gifts enriched American music, art, theater, and literature. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can identify Aretha Franklin, Charles White, James Earl Jones, and Maya Angelou and match each artist to their creative work.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Optional: listen to one brief parent-selected clip of music, poetry, or narration—or view Charles White’s portrait of Abraham Lincoln together.',
    ],
)
L.word('g-word1', 'Aretha Franklin', 'A celebrated American singer and pianist known worldwide as the “Queen of Soul.”')
L.word('g-word2', 'Charles White', 'A celebrated American painter, illustrator, and printmaker known for his powerful portraits, including Abraham Lincoln.')
L.word('g-word3', 'James Earl Jones', 'A celebrated American actor famous for his commanding voice in plays and movies.')
L.word('g-word4', 'Maya Angelou', 'A celebrated American poet and author known for inspiring poems and stories.')

L.text('teach', 't-head', 'Four Artists, Four Powerful Gifts')
L.text('teach', 't-1', '1. Aretha Franklin (singer & pianist): Known as the “Queen of Soul,” she sang famous songs such as “Respect” and helped bring joy, strength, and soul music to listeners everywhere.')
L.text('teach', 't-2', '2. Charles White (painter & portrait artist): He created striking drawings, paintings, and prints celebrating everyday courage and history—including a famous portrait of President Abraham Lincoln!')
L.text('teach', 't-3', '3. James Earl Jones (actor & voice artist): He acted on Broadway stages and in famous movies, bringing unforgettable warmth and power with his deep, recognizable voice.')
L.text('teach', 't-4', '4. Maya Angelou (poet & author): She wrote uplifting poems (like “Still I Rise”) and books sharing hope, courage, and honest stories of American life.')

L.text('worked', 'w1-intro', 'Worked Example 1: Which artist painted a celebrated portrait of President Abraham Lincoln?')
L.step('w1-s1', 'Check which of the four artists worked with brushes, drawings, and portraits.')
L.step('w1-s2', 'Charles White is the portrait artist known for his portrait of Abraham Lincoln.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which artist is remembered around the world as the “Queen of Soul”?')
L.step('w2-s1', 'Music and singing point away from poetry or painting.')
L.step('w2-s2', 'Aretha Franklin earned the title “Queen of Soul” for her extraordinary singing.')

# Guided (3)
L.one(
    'gp1',
    'Which artist sang soulful songs and earned the title “Queen of Soul”?',
    ['Aretha Franklin', 'Charles White', 'Maya Angelou'],
    1,
    'Aretha Franklin is celebrated as the “Queen of Soul.”',
    'guided',
    hint='Think of the singer and pianist behind “Respect.”',
)
L.one(
    'gp2',
    'Which artist wrote inspiring poems and books read around the world?',
    ['James Earl Jones', 'Maya Angelou', 'Aretha Franklin'],
    2,
    'Maya Angelou is the renowned American poet and author.',
    'guided',
    hint='Pick the artist who created words on pages, including “Still I Rise.”',
)
L.one(
    'gp3',
    'Which artist used his deep voice to act on stage and in famous films?',
    ['Charles White', 'Maya Angelou', 'James Earl Jones'],
    3,
    'James Earl Jones is celebrated as a stage and film actor with a famous voice.',
    'guided',
    hint='Think of the actor known for dramatic spoken roles.',
)

# Independent (6)
L.one(
    'ip1',
    'Who drew and painted powerful portraits, including one of Abraham Lincoln?',
    ['Aretha Franklin', 'Charles White', 'James Earl Jones'],
    2,
    'Charles White created powerful drawings, prints, and his Abraham Lincoln portrait.',
    'independent',
)
L.one(
    'ip2',
    'Which creative art form did Maya Angelou share most famously?',
    ['Poetry and books', 'Stage lighting', 'Piano tuning'],
    1,
    'Maya Angelou was a celebrated poet and author.',
    'independent',
)
L.one(
    'ip3',
    'Which instrument did Aretha Franklin often play while singing?',
    ['The brass tuba', 'The grand piano', 'The cello bow'],
    2,
    'Aretha Franklin was both an extraordinary vocalist and pianist.',
    'independent',
)
L.one(
    'ip4',
    'Which role best describes James Earl Jones’s life work?',
    ['Portrait painter', 'Stage and film actor', 'Songbook printer'],
    2,
    'James Earl Jones acted on stage and in movies for decades.',
    'independent',
)
L.one(
    'ip5',
    'Which U.S. president did Charles White famously paint in a portrait?',
    ['Abraham Lincoln', 'John Tyler Jr', 'Calvin Coolidge'],
    1,
    'Charles White is noted in Florida’s standard for his portrait of Abraham Lincoln.',
    'independent',
)
L.one(
    'ip6',
    'How do songs, portraits, acting, and poems help a country’s history?',
    ['Hide real dates', 'Share human stories', 'Replace all maps'],
    2,
    'Arts preserve feelings, memories, courage, and culture across generations.',
    'independent',
)

L.written(
    'ae1',
    'Pick two of the four artists (Aretha Franklin, Charles White, James Earl Jones, or Maya Angelou). Tell a grown-up what kind of art each one made.',
    'Accept any two accurately matched: Aretha Franklin (singing/piano), Charles White (painting/drawing/Lincoln portrait), James Earl Jones (acting/voice), Maya Angelou (poetry/books).',
    'Aretha Franklin sang soul music and played piano. Charles White painted portraits, including Abraham Lincoln.',
    'apply',
)
L.written(
    'ext1',
    'With a grown-up, choose one artist to explore further (a poem line, a brief song clip, or looking at a portrait) and tell one detail you noticed or liked.',
    'Verify one specific, respectful observation about the chosen artist’s craft.',
    'I looked at a Charles White portrait and noticed the bold lines and caring expression.',
    'extension',
)

# Pool A: artist-identities (12) — EXACT 3 of EACH of the 4 artists! (max 3/12 per label -> zero shortcut!)
pA_slots = places(12, 3, 3081)
pA_items = [
    ('ai-01', 'Which artist sang “Respect” and led soul music?', 'Aretha Franklin', ['Charles White', 'Maya Angelou'], 'Aretha Franklin sang “Respect” as the Queen of Soul.'),
    ('ai-02', 'Which artist earned the nickname “Queen of Soul”?', 'Aretha Franklin', ['James Earl Jones', 'Charles White'], 'Aretha Franklin is celebrated as the Queen of Soul.'),
    ('ai-03', 'Which artist played piano while singing gospel and soul?', 'Aretha Franklin', ['Maya Angelou', 'James Earl Jones'], 'Aretha Franklin was a gifted singer and pianist.'),
    ('ai-04', 'Which artist drew a famous portrait of Abraham Lincoln?', 'Charles White', ['Aretha Franklin', 'Maya Angelou'], 'Charles White painted a celebrated Abraham Lincoln portrait.'),
    ('ai-05', 'Which artist worked mainly with brushes, ink, and prints?', 'Charles White', ['James Earl Jones', 'Aretha Franklin'], 'Charles White was a visual painter and printmaker.'),
    ('ai-06', 'Which artist showed dignity and strength in drawn portraits?', 'Charles White', ['James Earl Jones', 'Maya Angelou'], 'Charles White created deeply expressive human portraits.'),
    ('ai-07', 'Which artist brought deep voice power to Broadway plays?', 'James Earl Jones', ['Aretha Franklin', 'Charles White'], 'James Earl Jones starred on stage with his iconic voice.'),
    ('ai-08', 'Which artist voiced famous movie roles using dramatic speech?', 'James Earl Jones', ['Aretha Franklin', 'Maya Angelou'], 'James Earl Jones is celebrated as a film and voice actor.'),
    ('ai-09', 'Which artist stood on stage acting classic drama stories?', 'James Earl Jones', ['Charles White', 'Maya Angelou'], 'James Earl Jones performed classic stage roles for decades.'),
    ('ai-10', 'Which artist wrote the uplifting poem “Still I Rise”?', 'Maya Angelou', ['Charles White', 'Aretha Franklin'], 'Maya Angelou authored the celebrated poem “Still I Rise.”'),
    ('ai-11', 'Which artist wrote famous memoirs and poetry collections?', 'Maya Angelou', ['Aretha Franklin', 'James Earl Jones'], 'Maya Angelou was an acclaimed author and poet.'),
    ('ai-12', 'Which artist spoke her own hopeful verses for big crowds?', 'Maya Angelou', ['Charles White', 'James Earl Jones'], 'Maya Angelou shared memorable poetry publicly worldwide.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:artist-identities')

# Pool B: matching-craft-and-works (12) — EXACT 3 crafts per artist!
pB_slots = places(12, 3, 3082)
pB_items = [
    ('mc-01', 'Which craft best matches Aretha Franklin?', 'Soul singing', ['Wood carving', 'Clay pottery'], 'Aretha Franklin performed soul and gospel music.'),
    ('mc-02', 'Which gift made Aretha Franklin shine on stage?', 'Piano, voice', ['Clay, stones', 'Verse, prose'], 'Her voice and piano defined her performances.'),
    ('mc-03', 'Which song title connects directly to Aretha Franklin?', '“Respect”', ['“Sky Ship”', '“Big Oak”'], '“Respect” is one of Aretha Franklin’s iconic songs.'),
    ('mc-04', 'Which craft best matches Charles White?', 'Portrait art', ['Stage stunts', 'Dance operas'], 'Charles White specialized in portraits and drawings.'),
    ('mc-05', 'Which U.S. president did Charles White famously paint?', 'Abraham Lincoln', ['Millard Fillmore', 'William McKinley'], 'Charles White created a famous portrait of Abraham Lincoln.'),
    ('mc-06', 'Which tool did Charles White use most in studios?', 'Charcoal, ink', ['Electric harp', 'Wooden flutes'], 'White worked in charcoal, ink, paint, and printmaking.'),
    ('mc-07', 'Which craft best matches James Earl Jones?', 'Stage acting', ['Brick laying', 'Wall murals'], 'James Earl Jones acted on stage and in film.'),
    ('mc-08', 'Which trait made James Earl Jones unforgettable in films?', 'Rich deep voice', ['Fast race bike', 'Bright ink pen'], 'His resonant voice made his acting iconic.'),
    ('mc-09', 'Where could audiences watch James Earl Jones perform live?', 'Theater stage', ['Art foundry', 'Photo darkroom'], 'Theater audiences watched him perform live on stage.'),
    ('mc-10', 'Which craft best matches Maya Angelou?', 'Poetry, books', ['Marble statue', 'Copper trumpets'], 'Maya Angelou wrote famous poems and books.'),
    ('mc-11', 'Which poem is linked with Maya Angelou?', '“Still I Rise”', ['“Blue Wagon”', '“Snowy Hill”'], '“Still I Rise” is one of Maya Angelou’s best-known poems.'),
    ('mc-12', 'Which tool best represents a poet like Maya Angelou?', 'Written page', ['Canvas frame', 'Stage curtain'], 'Poets shape hopeful ideas into words on pages.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:matching-craft-and-works')

# Practice (6 + 6)
prA_slots = places(6, 3, 3083)
prA_items = [
    ('play-ai-1', 'Called the “Queen of Soul”:', 'Aretha Franklin', ['Charles White', 'Maya Angelou'], 'Aretha Franklin is the Queen of Soul.'),
    ('play-ai-2', 'Abraham Lincoln portrait artist:', 'Charles White', ['Aretha Franklin', 'Maya Angelou'], 'Charles White painted Abraham Lincoln.'),
    ('play-ai-3', 'Famous deep-voiced stage actor:', 'James Earl Jones', ['Charles White', 'Maya Angelou'], 'James Earl Jones is the iconic actor.'),
    ('play-ai-4', 'Poet who wrote “Still I Rise”:', 'Maya Angelou', ['Charles White', 'Aretha Franklin'], 'Maya Angelou wrote “Still I Rise.”'),
    ('play-ai-5', 'Sang “Respect” at the piano:', 'Aretha Franklin', ['James Earl Jones', 'Maya Angelou'], 'Aretha Franklin sang “Respect.”'),
    ('play-ai-6', 'Drew bold charcoal portraits:', 'Charles White', ['James Earl Jones', 'Aretha Franklin'], 'Charles White made charcoal portraits.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:artist-identities')

prB_slots = places(6, 3, 3084)
prB_items = [
    ('play-mc-1', 'Aretha Franklin’s main art:', 'Singing', ['Carving', 'Writing'], 'She was a singer and pianist.'),
    ('play-mc-2', 'Charles White’s main art:', 'Painting', ['Sculpture', 'Storybook'], 'He painted and drew portraits.'),
    ('play-mc-3', 'James Earl Jones’s main art:', 'Acting', ['Singing', 'Writing'], 'He acted on stage and screen.'),
    ('play-mc-4', 'Maya Angelou’s main art:', 'Poetry', ['Acting', 'Baking'], 'She wrote poems and books.'),
    ('play-mc-5', 'President painted by White:', 'Lincoln', ['Jackson', 'Madison'], 'White painted Abraham Lincoln.'),
    ('play-mc-6', 'Arts help communities share:', 'Culture', ['Gossip', 'Fiction'], 'Arts preserve stories and culture.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:matching-craft-and-works')

L.set_checks('artist-identities', 'matching-craft-and-works')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Explain that artists tell history too—through music, paintings, acting, and poems.',
        'Say all four names aloud together: Aretha Franklin, Charles White, James Earl Jones, and Maya Angelou.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up the four artists’ crafts (e.g., matching acting with painting).',
            'coachingPrompt': 'Pair each name with a quick motion: Aretha = play piano/sing, Charles = paint a brush stroke, James = speak boldly on stage, Maya = write in a notebook.',
        },
        {
            'misconception': 'Forgetting Charles White’s connection to Abraham Lincoln.',
            'coachingPrompt': 'Remember the benchmark detail: Charles White is honored as the Abraham Lincoln portrait artist.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 identifying the four artists and 4 matching crafts/works. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on artist identities and 3 on crafts/works. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
