"""Grade 1 Social Studies M3-L02 (SS.1.A.1.1): Clues from the Past: What Is a Primary Source?"""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    2,
    'Clues from the Past: What Is a Primary Source?',
    'g1.social-studies.a.primary_sources',
    'SS.1.A.1.1',
    [],
)

L.text(
    'goal',
    'g-world',
    'Nora unlocks the Magnifier Club clue box and finds a faded photo, a handwritten postcard, and an old brass whistle! '
    'Real items created by people who actually lived through an event are called primary sources. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can explain what a primary source is and tell firsthand clues apart from later retellings.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'If you have an old photo, ticket stub, or stamped postcard at home, hold it gently together as a real example.',
    ],
)
L.word('g-word1', 'Primary source', 'A record or object made at the time of an event by someone who was actually there.')
L.word('g-word2', 'Artifact', 'A real object made or used by people in the past, such as a coin, tool, or toy.')
L.word('g-word3', 'Secondary source', 'A later book, report, or cartoon written by someone who did NOT experience the event.')

L.text('teach', 't-head', 'Firsthand Clues vs. Later Retellings')
L.text('teach', 't-1', '1. A primary source comes straight from the time being studied—like a photograph snapped that day, a letter or diary entry written by an eyewitness, a newspaper from that date, a voice recording, or a real object (artifact).')
L.text('teach', 't-2', '2. A secondary source is created later by people studying primary sources—like a classroom textbook, an encyclopedia article, or a modern cartoon about long ago.')
L.text('teach', 't-3', '3. Detectives check WHO made the clue and WHEN it was made! Primary sources give direct clues about real clothes, tools, feelings, and words from that time.')

L.text('worked', 'w1-intro', 'Worked Example 1: Nora holds a 1920 postcard written by a park visitor on the very day she saw a lighthouse. Primary or secondary?')
L.step('w1-s1', 'The visitor was actually there in 1920 and wrote the card right then.')
L.step('w1-s2', 'Because it is a firsthand record from that moment, it is a primary source.')

L.text('worked', 'w2-intro', 'Worked Example 2: A new kids’ textbook written this year summarizes how people traveled 100 years ago. Primary or secondary?')
L.step('w2-s1', 'The textbook author was NOT alive 100 years ago.')
L.step('w2-s2', 'It retells history written much later, so it is a secondary source.')

# Guided (3)
L.one(
    'gp1',
    'Which item is a firsthand record from the exact day a fair opened?',
    ['A photo taken there', 'A modern kids novel', 'A textbook summary'],
    1,
    'A photograph taken at the fair is a primary source from that event.',
    'guided',
    hint='Pick the clue captured right when the fair happened.',
)
L.one(
    'gp2',
    'What do historians call a real object made long ago, like an old lantern?',
    ['A textbook', 'An artifact', 'A movie script'],
    2,
    'An artifact is a physical object made or used by people in the past.',
    'guided',
    hint='Think of the clue word for an old tool, coin, or toy in a museum.',
)
L.one(
    'gp3',
    'Which item is a secondary retelling written years AFTER an event?',
    ['A diary entry', 'A live recording', 'An encyclopedia'],
    3,
    'Encyclopedias summarize past events using earlier sources.',
    'guided',
    hint='Pick the reference book written later by researchers.',
)

# Independent (6)
L.one(
    'ip1',
    'Maya reads a letter written by a builder while building a 1905 bridge. What is it?',
    ['A cartoon tale', 'Primary source', 'A fiction poem'],
    2,
    'A letter written by someone present during the event is a primary source.',
    'independent',
)
L.one(
    'ip2',
    'Which clue proves a newspaper is a primary source of a moon landing?',
    ['Printed that day', 'Written as a play', 'Drawn fifty later'],
    1,
    'A newspaper printed the day of the event captures contemporary evidence.',
    'independent',
)
L.one(
    'ip3',
    'A modern cartoon shows dinosaurs driving cars. Is it a primary source?',
    ['Yes, old cars', 'No, made-up fun', 'Yes, real film'],
    2,
    'A made-up modern cartoon is neither firsthand nor real history.',
    'independent',
)
L.one(
    'ip4',
    'Which question helps a detective check if a letter is a primary source?',
    ['Is paper bright blue?', 'Who wrote it and when?', 'Does it smell like mint?'],
    2,
    'Checking who made the source and when tells whether it is firsthand.',
    'independent',
)
L.one(
    'ip5',
    'An old wooden washboard sits behind glass at a museum. What kind of clue is it?',
    ['New textbook', 'Real artifact', 'Fiction story'],
    2,
    'An everyday tool from the past is an artifact (primary source).',
    'independent',
)
L.one(
    'ip6',
    'Why do historians treasure eyewitness diaries so carefully?',
    ['Share direct views', 'Always rhyme nicely', 'Never need reading'],
    1,
    'Eyewitness diaries capture words and thoughts from someone who lived it.',
    'independent',
)

L.written(
    'ae1',
    'Name one primary source (like a photo, letter, or old toy) and explain to a grown-up why it counts as a firsthand clue from the past.',
    'Check that the child names an authentic firsthand item or record and states it was made/used AT the time by someone who was there.',
    'An old letter is a primary source because someone wrote it while the event was happening.',
    'apply',
)
L.written(
    'ext1',
    'With a grown-up, look at one real household object from years ago (like an old coin, photograph, or postcard). Tell two things that object teaches about its time.',
    'Parent confirms the child notices realistic clues (date, material, clothing, handwriting, or how it worked). Keep personal photos offline.',
    'This 1995 coin shows a different picture on the back and a shiny metal edge.',
    'extension',
)

# Pool A: primary-or-secondary (12)
pA_slots = places(12, 3, 3021)
pA_items = [
    ('ps-01', 'A photo snapped on opening day of a park is:', 'Primary source', ['Secondary source', 'Made-up fiction'], 'Photos taken at the event are firsthand primary sources.'),
    ('ps-02', 'A diary kept by a sailor during a voyage is:', 'Primary source', ['Secondary source', 'Made-up fiction'], 'Eyewitness diaries are primary sources.'),
    ('ps-03', 'A textbook chapter summarizing 1800s trains is:', 'Secondary source', ['Primary source', 'Made-up fiction'], 'Textbooks are secondary sources written years later.'),
    ('ps-04', 'An audio tape recorded at a 1969 speech is:', 'Primary source', ['Secondary source', 'Made-up fiction'], 'Original recordings preserve firsthand words.'),
    ('ps-05', 'A brand-new picture book retelling knight battles is:', 'Secondary source', ['Primary source', 'Made-up fiction'], 'Modern retellings are secondary sources.'),
    ('ps-06', 'A handwritten postcard mailed in 1950 is:', 'Primary source', ['Secondary source', 'Made-up fiction'], 'Mailed letters and postcards are primary records.'),
    ('ps-07', 'An encyclopedia entry written this year is:', 'Secondary source', ['Primary source', 'Made-up fiction'], 'Encyclopedias summarize other sources later.'),
    ('ps-08', 'A student poster retelling a past parade is:', 'Secondary source', ['Primary source', 'Made-up fiction'], 'A later retelling poster is a secondary source.'),
    ('ps-09', 'A fairy tale about dragons guarding golden castles is:', 'Made-up fiction', ['Primary source', 'Secondary source'], 'Dragon fairy tales are invented fiction, not history.'),
    ('ps-10', 'A silly cartoon of dinosaurs driving yellow buses is:', 'Made-up fiction', ['Primary source', 'Secondary source'], 'Dinosaurs driving buses are imaginary fiction.'),
    ('ps-11', 'A pretend story about a talking pirate parrot is:', 'Made-up fiction', ['Primary source', 'Secondary source'], 'Talking pirate parrot stories are fictional.'),
    ('ps-12', 'A fantasy movie inventing a wizard kingdom is:', 'Made-up fiction', ['Primary source', 'Secondary source'], 'Fantasy wizard movies are made-up fiction.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:primary-or-secondary')

# Pool B: artifact-clues (12)
pB_slots = places(12, 3, 3022)
pB_items = [
    ('ac-01', 'Which word describes an old tool, coin, or toy from long ago?', 'Artifact', ['Headline', 'Footnote'], 'Artifacts are objects made or used by past people.'),
    ('ac-02', 'Which clue helps prove an item came from the event’s time?', 'Date stamp', ['Fancy font', 'Long title'], 'Dates help place when a record was created.'),
    ('ac-03', 'Which question checks whether a letter is firsthand?', 'Who wrote it', ['What color ink', 'How many folds'], 'Knowing the author tells whether they were actually there.'),
    ('ac-04', 'What can an old black-and-white school photo show clearly?', 'Old clothes', ['Secret wish', 'Exact sound'], 'Photos reveal visible details like clothes and desks.'),
    ('ac-05', 'What can an eyewitness diary share that a coin cannot?', 'Real feelings', ['Metal weight', 'Pocket width'], 'Written accounts describe thoughts and feelings.'),
    ('ac-06', 'Which person lived through the event being studied?', 'Eyewitness', ['Narrator', 'Publisher'], 'An eyewitness saw or experienced the event firsthand.'),
    ('ac-07', 'Which record shows how much bread cost in 1930?', 'Old receipt', ['New cartoon', 'Blank paper'], 'A dated store receipt directly records prices.'),
    ('ac-08', 'Which museum display lets kids examine primary evidence?', 'Real uniform', ['Plastic crowns', 'Movie posters'], 'Original uniforms worn then are primary artifacts.'),
    ('ac-09', 'A letter has no date and no name. What should detectives do?', 'Check more', ['Guess wild', 'Burn paper'], 'Detectives look for extra clues rather than guessing.'),
    ('ac-10', 'Why compare two different primary sources from one day?', 'More complete', ['Less reliable', 'Harder to read'], 'Multiple firsthand views give a fuller picture.'),
    ('ac-11', 'Which trait marks a strong clue from the real past?', 'Firsthand', ['Imaginary', 'Recopied'], 'Firsthand creation at the time makes a source primary.'),
    ('ac-12', 'Which object is LEAST likely to be a primary source?', 'Reprint toy', ['Old tickets', 'Dated atlas'], 'Modern reprints were not made during the past event.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:artifact-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 3023)
prA_items = [
    ('play-ps-1', 'Photo snapped during event:', 'Primary', ['Secondary', 'Fiction'], 'Live event photos are primary.'),
    ('play-ps-2', 'Textbook written years later:', 'Secondary', ['Primary', 'Fiction'], 'Textbooks are secondary sources.'),
    ('play-ps-3', 'Diary written by eyewitness:', 'Primary', ['Secondary', 'Fiction'], 'Eyewitness diaries are primary.'),
    ('play-ps-4', 'Encyclopedia page from today:', 'Secondary', ['Primary', 'Fiction'], 'Encyclopedias retell history.'),
    ('play-ps-5', 'Talking dragon storybook:', 'Fiction', ['Primary', 'Secondary'], 'Invented dragon tales are fiction.'),
    ('play-ps-6', 'Made-up movie about wizards:', 'Fiction', ['Primary', 'Secondary'], 'Invented wizard tales are fiction.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:primary-or-secondary')

prB_slots = places(6, 3, 3024)
prB_items = [
    ('play-ac-1', 'Old tool used long ago:', 'Artifact', ['Calendar', 'Schedule'], 'Old tools are artifacts.'),
    ('play-ac-2', 'Person who saw the event:', 'Witness', ['Printer', 'Cartoon'], 'An eyewitness saw it firsthand.'),
    ('play-ac-3', 'Shows 1940 dress styles:', 'Old photo', ['New comic', 'Blank tag'], 'Old photos show real clothing.'),
    ('play-ac-4', 'Shows old food prices:', 'Receipt', ['Fiction', 'Posters'], 'Receipts preserve real prices.'),
    ('play-ac-5', 'Check when checking a clue:', 'Who, when', ['Size, hue', 'Tall, dry'], 'Check author and date.'),
    ('play-ac-6', 'Two eyewitness clues help:', 'Learn more', ['Hide facts', 'Stop reading'], 'Multiple sources build accuracy.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:artifact-clues')

L.set_checks('primary-or-secondary', 'artifact-clues')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Pull out one real older object (photo, ticket stub, coin, or postcard) and ask: "Was this made right when that moment happened, or long afterward?"',
        'Hold a kids’ history picture book next to it to contrast primary vs. secondary sources.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking ANY old-looking book or cartoon about the past is a primary source.',
            'coachingPrompt': 'Ask two questions every time: "Who made this? Were they actually there when it happened?"',
        },
        {
            'misconception': 'Thinking only paper writings count as primary sources.',
            'coachingPrompt': 'Show that everyday objects (coins, tools, toys, photos, audio recordings) are primary clues too.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on primary vs. secondary sources and 4 on artifact clues. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on primary vs. secondary and 3 on artifact clues. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed artifact mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Inspect a primary source clue (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Source checks to revisit',
        'steps': [
            'Examine one example photo, postcard, ticket, coin, or everyday object from the past together (keep personal photos offline).',
            'Ask your child who made it, roughly when it was made, and why it counts as a primary source.',
            'Ask what one real fact it reveals about daily life then.',
        ],
        'checklist': [
            {
                'skill': 'Explains primary source',
                'lookFor': 'States clearly it was created or used at the time of the event by someone who was there.',
            },
            {
                'skill': 'Reads one clue from the item',
                'lookFor': 'Names a concrete observation (date, wording, material, clothing, or tool purpose).',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
