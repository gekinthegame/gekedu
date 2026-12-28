"""Grade 1 Social Studies M3-L04 (SS.1.A.1.2): History Detective Toolkit: Using the Media Center and Other Sources."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    4,
    'History Detective Toolkit: Using the Media Center and Other Sources',
    'g1.social-studies.a.media_center_historical_sources',
    'SS.1.A.1.2',
    ['SS.1.A.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora has a mystery question: "How did children ride to school 100 years ago?" '
    'Instead of guessing, she visits the school media center (library) with a grown-up to search real books, '
    'picture encyclopedias, museum guides, and helpful experts! You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can use the media center and trusted sources to find answers to questions about historical topics.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'If you can visit a library, bookshelf, or parent-approved reference book, bring one history question along!',
    ],
)
L.word('g-word1', 'Media center', 'A school or town library filled with books, maps, audio items, and trusted research tools.')
L.word('g-word2', 'Nonfiction book', 'A book written to teach true facts about real people, places, and events.')
L.word('g-word3', 'Librarian (media specialist)', 'A trained helper in a library who helps readers find trustworthy books and sources.')

L.text('teach', 't-head', 'Picking the Right Source for Your Question')
L.text('teach', 't-1', '1. Start with a clear question about the past—like "What games did kids play in 1920?" Then pick a real, trustworthy source (NOT a wild guess or a made-up fantasy story).')
L.text('teach', 't-2', '2. The media center holds great helpers: nonfiction history books, picture encyclopedias, atlases with historical maps, museum exhibits, and a friendly librarian.')
L.text('teach', 't-3', '3. Inside a nonfiction book, check the table of contents (front list of chapters) and the index (back ABC word list) to jump straight to your topic!')
L.text('teach', 't-4', '4. Always read or search online ONLY with a trusted parent or teacher, and name the source that gave you your answer.')

L.text('worked', 'w1-intro', 'Worked Example 1: Nora wants to find true facts about how pioneers cooked over campfires. Which book should she borrow?')
L.step('w1-s1', 'Ignore fiction tales about flying dragons—those are made up for fun.')
L.step('w1-s2', 'Pick a nonfiction history book about pioneer life (or ask the librarian for one!).')

L.text('worked', 'w2-intro', 'Worked Example 2: You found a thick history book on Florida trains. Where do you check quickly to see which page mentions "steam engines"?')
L.step('w2-s1', 'Flip to the ABC list at the very back of the book.')
L.step('w2-s2', 'That back list is called the index—it gives the exact page number!')

# Guided (3)
L.one(
    'gp1',
    'Who works in the media center and helps you find good history books?',
    ['A librarian', 'A magician', 'A race driver'],
    1,
    'A librarian (media specialist) helps locate accurate books and sources.',
    'guided',
    hint='Think of the trained book helper behind the library desk.',
)
L.one(
    'gp2',
    'Which book teaches TRUE facts about past inventions and events?',
    ['A fairy novel', 'Nonfiction book', 'A joke comic'],
    2,
    'Nonfiction books present factual information about real topics.',
    'guided',
    hint='Choose the book kind that shares true history facts.',
)
L.one(
    'gp3',
    'Which back-of-the-book ABC list sends you straight to one topic page?',
    ['Book jacket', 'Front cover', 'Book index'],
    3,
    'An index lists topics alphabetically with their exact page numbers.',
    'guided',
    hint='Look for the word naming the alphabetized list in the back.',
)

# Independent (6)
L.one(
    'ip1',
    'Which list sits at the FRONT of a book and names every chapter?',
    ['Back page ad', 'Table of contents', 'Picture caption'],
    2,
    'The table of contents at the front lists chapters and start pages.',
    'independent',
)
L.one(
    'ip2',
    'A student wants to look up historical info online safely. Who helps first?',
    ['A trusted adult', 'A pop-up game', 'A stranger chat'],
    1,
    'Always use online sources only with a trusted parent or teacher.',
    'independent',
)
L.one(
    'ip3',
    'Which place besides a library lets kids examine old tools and real exhibits?',
    ['A candy store', 'A museum hall', 'A skate ramp'],
    2,
    'History museums preserve real artifacts and labeled exhibits.',
    'independent',
)
L.one(
    'ip4',
    'Why should a researcher name the book or source they used?',
    ['Shows where truth came', 'Makes papers longer', 'Hides the question'],
    1,
    'Naming your source lets others check that your fact is trustworthy.',
    'independent',
)
L.one(
    'ip5',
    'Which source helps find where old forts stood along Florida’s coast?',
    ['A joke sheet', 'A recipe card', 'A history atlas'],
    3,
    'An atlas holds maps showing places and historic landmarks.',
    'independent',
)
L.one(
    'ip6',
    'You find a silly cartoon of astronauts hugging dinosaurs. Use it for history?',
    ['Yes, funny art', 'No, made-up story', 'Yes, bright color'],
    2,
    'Cartoons mixing real and impossible things are fiction, not history evidence.',
    'independent',
)

L.written(
    'ae1',
    'Think of one question about the past (like how old trains ran or what kids played). Tell a grown-up which source you would use to answer it and why.',
    'Accept any accurate pairing: nonfiction book, encyclopedia, librarian, museum exhibit, atlas, or parent-approved digital archive matched to a real history question.',
    'Question: How did old steamboats work? Source: A nonfiction book about boats from the library.',
    'apply',
)
L.written(
    'ext1',
    'Hands-on inquiry: With a parent at a library, bookshelf, or parent-approved source, find one true answer to a historical question and write down the title/name of the source you used.',
    'Parent confirms the child found one real fact and named the exact source (book title, encyclopedia, museum card, or approved site).',
    'Fact: Early pencils used wood and dark graphite. Source: Kids History Book of Tools.',
    'extension',
)

# Pool A: library-tools (12)
pA_slots = places(12, 3, 3041)
pA_items = [
    ('lt-01', 'Which room holds books, maps, and guides for research?', 'Media center', ['Locker halls', 'Snack booths'], 'A media center (library) gathers trusted research sources.'),
    ('lt-02', 'Which expert guides readers to books on a topic?', 'Librarian', ['Bus driver', 'Shop clerk'], 'Librarians help readers pick trustworthy sources.'),
    ('lt-03', 'Which book shares real facts, not made-up tales?', 'Nonfiction', ['Myth', 'Fable'], 'Nonfiction books teach factual history.'),
    ('lt-04', 'Which reference book holds short ABC facts on many topics?', 'Encyclopedia', ['Diary journal', 'Picture album'], 'Encyclopedias arrange factual entries in ABC order.'),
    ('lt-05', 'Which front list names chapters and starting pages?', 'Contents list', ['Sticker', 'Ribbon'], 'A table of contents lists chapters at the front.'),
    ('lt-06', 'Which back ABC list points to one exact word’s page?', 'Book index', ['Front flap', 'Page edge'], 'An index lists key words and pages in the back.'),
    ('lt-07', 'Which book collects maps to locate old places?', 'An atlas', ['A comic book', 'A lunch menu'], 'Atlases collect maps for geography and history.'),
    ('lt-08', 'Which community place shows real artifacts behind glass?', 'A museum', ['An alley', 'A bakery'], 'Museums display real objects from the past.'),
    ('lt-09', 'What kind of words sit right under a book photo to explain it?', 'Caption text', ['Page numbers', 'Title spines'], 'Captions explain what historical photos show.'),
    ('lt-10', 'Which part on a shelf tells you a book’s title sideways?', 'Book spine', ['Book corner', 'Paper clip'], 'The spine displays the title and author on the shelf.'),
    ('lt-11', 'Which word tells who wrote a history book?', 'The author', ['Reader', 'Binder'], 'Checking the author shows who wrote the facts.'),
    ('lt-12', 'Which helper works alongside books in a modern library?', 'Approved site', ['Pop-up window', 'Unknown forum'], 'Parent-approved reference sites supplement library books.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:library-tools')

# Pool B: finding-reliable-answers (12)
pB_slots = places(12, 3, 3042)
pB_items = [
    ('fr-01', 'Which step starts a smart history detective search?', 'Ask a question', ['Guessing wildly', 'Skipping titles'], 'A clear question guides which sources you need.'),
    ('fr-02', 'Which source fits best to learn how old trains worked?', 'Train history', ['Dragon fables', 'Candy posters'], 'A nonfiction train history book gives factual details.'),
    ('fr-03', 'Which rule keeps kids safe when searching online?', 'Adult beside', ['Search alone', 'Click ads'], 'Always search online with a trusted adult.'),
    ('fr-04', 'You read a cool fact. What should you note alongside it?', 'Source name', ['Pencil size', 'Shoe color'], 'Naming your source shows where the fact came from.'),
    ('fr-05', 'Two history books disagree on a year. What do you do?', 'Check a third', ['Pick by color', 'Flip one coin'], 'Checking a third trusted source verifies accuracy.'),
    ('fr-06', 'Which source helps find real old photos of a town?', 'Local archive', ['Sticker sheet', 'Game manual'], 'Local archives and museums keep real dated photos.'),
    ('fr-07', 'Which choice is NOT a reliable historical source?', 'Silly rumor', ['Dated photo', 'Atlas map'], 'Rumors lack evidence; photos and atlases verify facts.'),
    ('fr-08', 'Which question checks if a website belongs in research?', 'Is it trusted', ['Is it flashing', 'Is it brightest'], 'Check whether a trusted adult or library approved it.'),
    ('fr-09', 'You want old clothes facts fast in a long book. Look at:', 'Index pages', ['Blank flaps', 'Dust jacket'], 'The index sends you straight to the clothes pages.'),
    ('fr-10', 'Why borrow books from a library instead of guessing?', 'True evidence', ['Pretty colors', 'Heavy weight'], 'Trusted books supply checked facts rather than guesses.'),
    ('fr-11', 'Which source answers what year a town park opened?', 'Old news clip', ['Fantasy story', 'Song chorus'], 'Archived newspapers preserve real opening dates.'),
    ('fr-12', 'When you copy a fact for class, always tell:', 'Where found', ['Snack eaten', 'Seat number'], 'Giving credit names the source of your answer.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:finding-reliable-answers')

# Practice (6 + 6)
prA_slots = places(6, 3, 3043)
prA_items = [
    ('play-lt-1', 'Book helper at a library:', 'Librarian', ['Mechanics', 'Car repair'], 'Librarians help locate sources.'),
    ('play-lt-2', 'Book with true past facts:', 'Nonfiction', ['Mythology', 'Fairy book'], 'Nonfiction shares real facts.'),
    ('play-lt-3', 'ABC word list in the back:', 'Book index', ['Front tab', 'Title card'], 'Indexes point to exact pages.'),
    ('play-lt-4', 'Front list of book chapters:', 'Contents', ['Footnote', 'Pictures'], 'Table of contents sits up front.'),
    ('play-lt-5', 'Book filled with maps:', 'Atlas', ['Comic', 'Novel'], 'Atlases hold maps.'),
    ('play-lt-6', 'Place with real old objects:', 'Museum', ['Arcade', 'Bakery'], 'Museums preserve artifacts.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:library-tools')

prB_slots = places(6, 3, 3044)
prB_items = [
    ('play-fr-1', 'First step in history search:', 'Question', ['Guessing', 'Painting'], 'Start with a clear question.'),
    ('play-fr-2', 'Online search rule for kids:', 'With adult', ['Search solo', 'Click pop-up'], 'Search safely with an adult.'),
    ('play-fr-3', 'Write down beside your fact:', 'Source', ['Snacks', 'Colors'], 'Always cite your source.'),
    ('play-fr-4', 'Two books disagree. You:', 'Check more', ['Guess fast', 'Erase both'], 'Verify with a third source.'),
    ('play-fr-5', 'Not a real history source:', 'Wild rumor', ['Old photo', 'True atlas'], 'Rumors are not evidence.'),
    ('play-fr-6', 'Words under a book photo:', 'Caption', ['Borders', 'Margins'], 'Captions explain photos.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:finding-reliable-answers')

L.set_checks('library-tools', 'finding-reliable-answers')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Grab one nonfiction book (or picture encyclopedia) from a shelf and flip together to the table of contents and index.',
        'Ask: "If we wanted to learn how people traveled before cars, should we guess or pick a real book? Which book helper finds the page fast?"',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking everything online or in a cartoon is true historical fact.',
            'coachingPrompt': 'Practice asking: "Who wrote this, is it nonfiction, and did a trusted parent or librarian approve it?"',
        },
        {
            'misconception': 'Confusing the table of contents (front, chapters) with the index (back, ABC topics).',
            'coachingPrompt': 'Play a quick race: find Chapter 2 in the front vs. find one keyword in the back ABC list.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on library/media-center tools and 4 on finding reliable answers. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on library tools and 3 on reliable answers. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the hands-on inquiry mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Find one true history answer & name your source (hands-on)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Research habits to try again',
        'steps': [
            'Choose one simple historical question together (e.g., old toys, trains, or schools).',
            'At a library, home bookshelf, or parent-approved source, help your child use the table of contents, index, or librarian help to locate ONE factual answer.',
            'Have your child state both the fact and the exact name of the source used.',
        ],
        'checklist': [
            {
                'skill': 'Uses a trustworthy source',
                'lookFor': 'Selects a nonfiction book, encyclopedia, museum exhibit, atlas, or parent-approved source instead of guessing.',
            },
            {
                'skill': 'Names the source',
                'lookFor': 'Reports one accurate historical fact AND states where they found it.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
