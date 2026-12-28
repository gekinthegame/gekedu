"""Grade 1 Social Studies M3-L07 (SS.1.A.2.5): Fact or Fiction? Sorting True History from Made-Up Stories."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    7,
    'Fact or Fiction? Sorting True History from Made-Up Stories',
    'g1.social-studies.a.historical_fact_and_fiction',
    'SS.1.A.2.5',
    ['SS.1.A.1.2', 'SS.1.A.2.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora holds two books about American trains: one is a nonfiction history book with real 1869 photographs, '
    'and the other is a silly bedtime tale about a talking purple steam engine! '
    'Today you will learn to sort historical fact from made-up fiction like a sharp detective. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can tell historical fact apart from fiction using clues from books, photos, and other sources.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Check your shelf: can you pull one real-fact book and one pretend storybook to compare?',
    ],
)
L.word('g-word1', 'Historical fact', 'Something that really happened in the past and can be proven with real sources or records.')
L.word('g-word2', 'Fiction', 'A made-up story created from someone’s imagination for fun or wonder.')
L.word('g-word3', 'Verify', 'Checking a claim against a trusted source, photo, or record to see if it is really true.')

L.text('teach', 't-head', 'Four Clues That Sort Fact from Fiction')
L.text('teach', 't-1', '1. Historical facts can be verified with real dates, photographs, artifacts, letters, or trusted nonfiction reference books.')
L.text('teach', 't-2', '2. Fiction uses imagination: talking animals, magic spells, flying dragons, or invented adventures that cannot be proven as real history.')
L.text('teach', 't-3', '3. Careful! Some books are "historical fiction"—they put a MADE-UP character inside a REAL time period! Always ask: "Can a source prove this person or event actually happened?"')
L.text('teach', 't-4', '4. When unsure, NEVER guess—verify with a librarian, trusted parent, museum card, or nonfiction source!')

L.text('worked', 'w1-intro', 'Worked Example 1: "In 1969, astronauts rode Apollo 11 to the Moon, and real TV video showed them walking there." Fact or fiction?')
L.step('w1-s1', 'Photos, TV film, NASA records, and newspapers verify Apollo 11 happened in 1969.')
L.step('w1-s2', 'Because real sources prove it, this is a historical fact.')

L.text('worked', 'w2-intro', 'Worked Example 2: "Paul Bunyan was a giant lumberjack whose blue ox dug giant lakes with hoofprints." Fact or fiction?')
L.step('w2-s1', 'Giant oxen cannot dig real lakes—no dated photo or record proves it happened.')
L.step('w2-s2', 'It is a fun tall-tale legend (fiction), NOT a historical fact.')

# Guided (3)
L.one(
    'gp1',
    'Which sentence states a real historical fact backed by records?',
    ['Planes fly by steam', 'Dragons lit Boston', 'Wright brothers flew'],
    3,
    'Photographs and records prove Orville and Wilbur Wright flew an airplane in 1903.',
    'guided',
    hint='Pick the sentence about real inventors you can prove with photos.',
)
L.one(
    'gp2',
    'What is a tall tale about a giant hero who makes canyons in one stomp?',
    ['Fiction legend', 'Dated artifact', 'Census ledger'],
    1,
    'Exaggerated impossible feats belong to fiction and folklore.',
    'guided',
    hint='Ask whether a real museum photo could possibly show that.',
)
L.one(
    'gp3',
    'What should you do if a wild story sounds unsure?',
    ['Spread it fast', 'Verify a source', 'Erase dates'],
    2,
    'Always verify claims with trustworthy nonfiction books, photos, or adults.',
    'guided',
    hint='Think of checking proof like a careful detective.',
)

# Independent (6)
L.one(
    'ip1',
    'A story says a talking mouse signed the U.S. Constitution. What is it?',
    ['True fact', 'Pure fiction', 'Primary map'],
    2,
    'Talking mice cannot sign documents; that is fiction.',
    'independent',
)
L.one(
    'ip2',
    'A dated 1869 photo shows workers laying real railroad spikes. What is it?',
    ['Tall tale', 'Folk myth', 'Real fact'],
    3,
    'A dated photograph records a real historical event.',
    'independent',
)
L.one(
    'ip3',
    'What is "historical fiction"?',
    ['Made-up tale in past', 'Strict textbook chart', 'Real 1900 photograph'],
    1,
    'Historical fiction blends imaginary characters into a real past setting.',
    'independent',
)
L.one(
    'ip4',
    'Which clue hints a picture book is probably FICTION?',
    ['Real date photo', 'Animals talk aloud', 'Museum index page'],
    2,
    'Talking animals are a classic hallmark of fiction.',
    'independent',
)
L.one(
    'ip5',
    'Which source helps prove whether a town really held a 1920 parade?',
    ['Magic wand toy', 'Joke riddle book', 'Old news archive'],
    3,
    'Archived newspapers provide verifiable historical proof.',
    'independent',
)
L.one(
    'ip6',
    'Why do people still read fun tall tales even though they are fiction?',
    ['Fun imagination', 'Replace math', 'Prove real years'],
    1,
    'Fiction sparks imagination and storytelling joy—just do not treat it as fact.',
    'independent',
)

L.written(
    'ae1',
    'Write or tell one historical FACT (something provable from real life) and one FICTION sentence (something made up). Explain which clue tells them apart.',
    'Verify one accurate provable historical statement and one clearly imaginary statement, plus a valid clue (evidence/photos vs imagination/impossibility).',
    'Fact: Astronauts landed on the Moon in 1969 (proven by photos/film). Fiction: A purple bunny built a cheese rocket.',
    'apply',
)
L.written(
    'ext1',
    'With a grown-up, check one book cover or library card. Decide whether it belongs on the FICTION shelf or NONFICTION shelf and give one reason why.',
    'Confirm accurate classification backed by one clue (story imagination vs real photos/dates/index).',
    'This book has real photographs and an index, so it belongs on the nonfiction shelf.',
    'extension',
)

# Pool A: fact-or-fiction (12) — EXACT 4 Historical fact / 4 Fiction story / 4 Check a source! (zero most-often-right-label!)
pA_slots = places(12, 3, 3071)
pA_items = [
    ('ff-01', 'Astronauts walked on the Moon in 1969 with live film.', 'Historical fact', ['Made-up fiction', 'Needs verifying'], 'Real film, photos, and NASA records prove this fact.'),
    ('ff-02', 'Orville and Wilbur Wright flew a real plane in 1903.', 'Historical fact', ['Made-up fiction', 'Needs verifying'], 'Dated photos and eyewitness logs verify the 1903 flight.'),
    ('ff-03', 'A golden spike joined a U.S. railroad line in 1869.', 'Historical fact', ['Made-up fiction', 'Needs verifying'], 'Primary photographs and records document the railroad event.'),
    ('ff-04', 'St. Augustine preserves an old stone fort built in Florida.', 'Historical fact', ['Made-up fiction', 'Needs verifying'], 'The real fort stands today as verifiable historic evidence.'),
    ('ff-05', 'A giant blue ox carved ten wide lakes in one afternoon.', 'Made-up fiction', ['Historical fact', 'Needs verifying'], 'Impossible giant animal feats belong to tall-tale fiction.'),
    ('ff-06', 'A talking steam train begged mice to shovel gold dust.', 'Made-up fiction', ['Historical fact', 'Needs verifying'], 'Talking trains and mice are imaginary fiction.'),
    ('ff-07', 'A wizard hid a floating castle inside a Georgia cloud.', 'Made-up fiction', ['Historical fact', 'Needs verifying'], 'Wizards and cloud castles are fantasy fiction.'),
    ('ff-08', 'A squirrel sailed a paper boat from Maine to Mars.', 'Made-up fiction', ['Historical fact', 'Needs verifying'], 'A squirrel sailing to Mars is made-up fiction.'),
    ('ff-09', 'A friend claims a town built its library in 1914.', 'Needs verifying', ['Historical fact', 'Made-up fiction'], 'A plausible claim without a source should be verified first.'),
    ('ff-10', 'A neighbor says her street once had brick trolley tracks.', 'Needs verifying', ['Historical fact', 'Made-up fiction'], 'Check local photos or archives to verify the claim.'),
    ('ff-11', 'A poster says an old bridge opened in April 1952.', 'Needs verifying', ['Historical fact', 'Made-up fiction'], 'Verify an unsourced poster date with an archive or book.'),
    ('ff-12', 'A note says Florida’s oldest park opened on July 4.', 'Needs verifying', ['Historical fact', 'Made-up fiction'], 'Check official park records before repeating as fact.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:fact-or-fiction')

# Pool B: verifying-clues (12)
pB_slots = places(12, 3, 3072)
pB_items = [
    ('vc-01', 'Which word means "check a claim with real evidence"?', 'Verify it', ['Invent it', 'Write one'], 'Verifying confirms whether a claim is backed by proof.'),
    ('vc-02', 'Which clue signals a story is fiction, not real history?', 'Magic wand', ['News dates', 'Old photos'], 'Magic belongs in imaginary fiction.'),
    ('vc-03', 'Which shelf holds books filled with proven past events?', 'Nonfiction', ['Fairy tales', 'Funny jokes'], 'Nonfiction shelves contain factual history books.'),
    ('vc-04', 'Which shelf holds made-up pirate adventures?', 'Fiction shelf', ['Atlas shelf', 'Photo shelf'], 'Imaginary adventures belong on fiction shelves.'),
    ('vc-05', 'Historical fiction puts pretend characters inside:', 'Real past era', ['No time ever', 'Only future'], 'Historical fiction blends fiction into real history settings.'),
    ('vc-06', 'Which evidence best checks a 1920 opening date?', 'Old newspaper', ['Silly cartoon', 'Comic drawing'], 'Contemporary newspapers confirm real dates.'),
    ('vc-07', 'A movie shows knights texting on phones. Is that accurate?', 'No, mixed era', ['Yes, true facts', 'Yes, real video'], 'Smartphones did not exist in medieval times.'),
    ('vc-08', 'Which question catches a tall tale quickly?', 'Is it possible', ['Is ink shiny', 'Is cover blue'], 'Checking whether events are physically possible spots tall tales.'),
    ('vc-09', 'A photo shows a real train beside its printed year. Clue?', 'Primary proof', ['Baseless joke', 'Magical spell'], 'Dated photographs serve as primary evidence.'),
    ('vc-10', 'If a book has an index and bibliography, it is likely:', 'Fact resource', ['Silly stories', 'Giant puppets'], 'Indexes and sources point to factual research books.'),
    ('vc-11', 'Should kids treat pretend movies as history homework proof?', 'No, verify first', ['Yes, always true', 'Never check maps'], 'Always verify movie claims against real sources.'),
    ('vc-12', 'Which pair matches a fact tool and a fiction clue?', 'Photo, magic', ['Diary, letter', 'Atlas, pencil'], 'Photos verify facts; magic indicates fiction.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:verifying-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 3073)
prA_items = [
    ('play-ff-1', '1969 Moon walk on film:', 'Fact', ['Fiction', 'Verify'], 'Live film verifies the Moon landing.'),
    ('play-ff-2', 'Wright plane flew in 1903:', 'Fact', ['Fiction', 'Verify'], 'Records confirm the 1903 flight.'),
    ('play-ff-3', 'Talking bear runs a train:', 'Fiction', ['Fact', 'Verify'], 'Talking bears are imaginary.'),
    ('play-ff-4', 'Giant ox dug ten big lakes:', 'Fiction', ['Fact', 'Verify'], 'Tall tales are fiction.'),
    ('play-ff-5', 'Unsourced date on flyer:', 'Verify', ['Fact', 'Fiction'], 'Check a trusted source first.'),
    ('play-ff-6', 'Rumor about 1930 bridge:', 'Verify', ['Fact', 'Fiction'], 'Verify unsourced claims.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:fact-or-fiction')

prB_slots = places(6, 3, 3074)
prB_items = [
    ('play-vc-1', 'Check a claim with proof:', 'Verify', ['Pretend', 'Guess'], 'Verifying checks evidence.'),
    ('play-vc-2', 'Shelf with proven history:', 'Nonfiction', ['Fairy tales', 'Funny jokes'], 'Nonfiction holds factual books.'),
    ('play-vc-3', 'Classic clue of fiction:', 'Magic', ['Photo', 'Dates'], 'Magic marks fiction.'),
    ('play-vc-4', 'Old paper confirming date:', 'Archive', ['Cartoon', 'Riddles'], 'Archives verify real dates.'),
    ('play-vc-5', 'Knights using phones is:', 'Mixed era', ['Real log', 'Old fact'], 'Phones did not exist then.'),
    ('play-vc-6', 'Pretend hero in real past:', 'Historical fiction', ['Real census ledger', 'Old news clippings'], 'Historical fiction mixes both.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:verifying-clues')

L.set_checks('fact-or-fiction', 'verifying-clues')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Hold up one nonfiction book with real photos next to one fun storybook. Ask: "Which one can we prove happened? How can we check?"',
        'Explain that fiction is wonderful to read—we just label it accurately instead of calling it real history.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking historical fiction stories about real eras mean every character in them was real.',
            'coachingPrompt': 'Ask: "Is the setting real? Is this specific character proven by old records, or invented for the story?"',
        },
        {
            'misconception': 'Assuming any date printed on a flyer must automatically be true.',
            'coachingPrompt': 'Practice verifying unsure claims in a trusted book, archive, or with a librarian.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 sorting fact/fiction/verify and 4 on verifying clues. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on sorting fact/fiction/verify and 3 on verifying clues. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
