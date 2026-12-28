"""Grade 1 Social Studies M3-L03 (SS.1.A.3.2): Building a Timeline with Primary Sources."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    3,
    'Building a Timeline with Primary Sources',
    'g1.social-studies.a.create_primary_source_timeline',
    'SS.1.A.3.2',
    ['SS.1.A.3.1', 'SS.1.A.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora stretches a long ribbon across the clubhouse table and clips dated clues along it from left to right! '
    'A timeline puts events in exact time order—and primary sources prove when each event happened. '
    'All stories here use Nora’s pretend Magnifier School Fair so real family dates and photos stay strictly private offline. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can build a simple timeline using primary-source clues while keeping personal family details private offline.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Privacy note: Never write, upload, or enter real birthdays, full names, or family photos online. Use fictional school events on shared sheets, or make a personal timeline strictly offline on paper with a parent.',
    ],
)
L.word('g-word1', 'Timeline', 'A straight line that shows events placed in order from earliest (left) to latest (right).')
L.word('g-word2', 'Date label', 'A month, day, or year written under each picture or event on a timeline.')
L.word('g-word3', 'Evidence card', 'A primary source clue—such as a dated ticket, flyer, or photo—backing up a timeline spot.')

L.text('teach', 't-head', 'How to Build a Primary-Source Timeline')
L.text('teach', 't-1', '1. Draw a straight line with an arrow. Put the EARLIEST event on the left and move forward in time toward the LATEST event on the right.')
L.text('teach', 't-2', '2. Match each spot with a real date and a short label (e.g., March 1: Seed planted -> March 15: Green sprout -> April 2: First flower).')
L.text('teach', 't-3', '3. Attach a primary-source clue to back up each event—like a dated seed packet, photo, or class flyer! Never mix up invented cartoons with real evidence.')

L.text('worked', 'w1-intro', 'Worked Example 1: Nora’s pretend school fair had three dated clues: May 12 fair ribbon, May 1 poster flyer, May 8 ticket stub. Order them left to right.')
L.step('w1-s1', 'Sort the dates from earliest number to latest number: May 1, May 8, May 12.')
L.step('w1-s2', 'Left = May 1 poster flyer. Middle = May 8 ticket stub. Right = May 12 fair ribbon.')

L.text('worked', 'w2-intro', 'Worked Example 2: Should a child upload personal baby photos and exact birth dates onto a public timeline website?')
L.step('w2-s1', 'Birth dates and family photos are private personal details.')
L.step('w2-s2', 'Build any personal life timeline strictly offline on paper with a trusted parent only.')

# Guided (3)
L.one(
    'gp1',
    'On a left-to-right timeline, which event sits on the far LEFT end?',
    ['The earliest', 'The latest', 'The tallest'],
    1,
    'Left-to-right timelines begin with the earliest event on the left.',
    'guided',
    hint='Think of how you read a sentence from start to finish.',
)
L.one(
    'gp2',
    'Which dated clue best backs up the day a pretend school play happened?',
    ['A dragon comic', 'A play program', 'A grocery bag'],
    2,
    'A dated play program is a primary source proving when the play happened.',
    'guided',
    hint='Pick the printed handout made right for the show.',
)
L.one(
    'gp3',
    'Where should real family baby photos and birthdays be kept when making a timeline?',
    ['On public blogs', 'In web games', 'Offline on paper'],
    3,
    'Real personal timelines stay strictly offline with parents to protect privacy.',
    'guided',
    hint='Pick the safest choice that shares nothing online.',
)

# Independent (6)
L.one(
    'ip1',
    'Order these pretend class garden dates from earliest to latest: Oct 20, Oct 2, Oct 11.',
    ['Oct 20, Oct 11, Oct 2', 'Oct 2, Oct 11, Oct 20', 'Oct 11, Oct 2, Oct 20'],
    2,
    '2 comes before 11, and 11 comes before 20.',
    'independent',
)
L.one(
    'ip2',
    'A line shows: 2022 Bike -> 2023 Pool -> 2024 Piano. What happened LAST?',
    ['Piano lessons', 'Pool lessons', 'Bike lessons'],
    1,
    '2024 sits farthest right, so piano happened last.',
    'independent',
)
L.one(
    'ip3',
    'Why place a dated flyer beside an event on a timeline?',
    ['To hide the date', 'To prove the fact', 'To bend the line'],
    2,
    'Primary sources give real evidence that the event happened when stated.',
    'independent',
)
L.one(
    'ip4',
    'Which event sits BETWEEN Jan 5 and Jan 19 on a line?',
    ['Jan 2', 'Jan 12', 'Jan 25'],
    2,
    '12 falls between 5 and 19.',
    'independent',
)
L.one(
    'ip5',
    'A child builds Nora’s pretend reading-week line. Which item is a primary source?',
    ['Dated sign-in log', 'Later fairy story', 'New math workbook'],
    1,
    'A dated sign-in log created during reading week is firsthand evidence.',
    'independent',
)
L.one(
    'ip6',
    'What goes right under each picture card on a clear timeline?',
    ['A date label', 'A joke rhyme', 'A coin price'],
    1,
    'A clear date label shows where every event belongs in time.',
    'independent',
)

L.written(
    'ae1',
    'On blank paper, draw a 3-spot timeline for Nora’s pretend School Garden Day (use fictional dates: Apr 3 seed packet, Apr 10 sprout photo, Apr 24 bloom note). Write nothing private here.',
    'Verify left-to-right order (Apr 3 -> Apr 10 -> Apr 24), clear line, short labels, and matching primary-source clue notes. Fictional events only.',
    'My line goes left to right: Apr 3 seed packet, Apr 10 sprout photo, Apr 24 bloom note.',
    'apply',
)
L.written(
    'ext1',
    'Offline privacy option: With a parent only, arrange 3 real paper keepsakes (no upload, no personal info entered here) in order on the kitchen table and say which came earliest and latest.',
    'Parent observes strictly offline. Zero real dates, photos, names, or family milestones may be typed or saved on this sheet.',
    'I ordered three keepsakes strictly offline with my parent.',
    'extension',
)

# Pool A: timeline-order (12) — zero fake punctuation!
pA_slots = places(12, 3, 3031)
pA_items = [
    ('to-01', 'Which side holds the OLDEST event on a left-to-right line?', 'Left edge', ['Right end', 'Top edge'], 'Earliest events belong on the left side.'),
    ('to-02', 'Which side holds the NEWEST event on a left-to-right line?', 'Right edge', ['Left corner', 'Lower margin'], 'Latest events belong on the right side.'),
    ('to-03', 'Sort 2021, 2024, 2022 from earliest to latest:', '2021, 2022, 2024', ['2024, 2022, 2021', '2022, 2021, 2024'], 'Count years upward left to right.'),
    ('to-04', 'Which date fits between June 4 and June 14?', 'June 9', ['June 1', 'June 20'], '9 sits between 4 and 14.'),
    ('to-05', 'Line: Mar 1 Plan -> Mar 6 Build -> Mar 10 Test. Middle?', 'Build step', ['Plan step', 'Test step'], 'Mar 6 sits between Mar 1 and Mar 10.'),
    ('to-06', 'Which year comes earliest on a line?', 'Year 2019', ['Year 2023', 'Year 2025'], '2019 is the smallest, earliest year.'),
    ('to-07', 'Which year comes latest on a line?', 'Year 2026', ['The year 2020', 'The year 2022'], '2026 is the largest, latest year.'),
    ('to-08', 'Order February, April, March properly:', 'Feb, Mar, Apr', ['Mar, Feb, Apr', 'Apr, Mar, Feb'], 'March falls between February and April.'),
    ('to-09', 'A pretend club baked on May 2 and sold on May 5. First?', 'Baked pies', ['Sold pies', 'Bought hat'], 'May 2 comes before May 5.'),
    ('to-10', 'What helps show equal spacing along a straight line?', 'Date marks', ['Scribbles', 'Stickers'], 'Even date marks keep order neat and clear.'),
    ('to-11', 'Read left to right: 2020 Kitten -> 2021 Puppy -> 2023 Finch. Earliest?', 'Cat', ['A dog', 'A bird'], '2020 sits farthest left.'),
    ('to-12', 'Which clue tells you two cards are in the wrong spot?', 'Out of date', ['Same color', 'Neat tape'], 'Cards out of calendar order belong rearranged.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:timeline-order')

# Pool B: primary-timeline-clues (12)
pB_slots = places(12, 3, 3032)
pB_items = [
    ('pt-01', 'Which primary clue backs up a pretend school fair date?', 'Dated ticket', ['Modern comic', 'Blank folder'], 'A dated ticket stub is firsthand evidence.'),
    ('pt-02', 'Which clue proves a club read ten books in March?', 'Reading log', ['Random guess', 'Toy airplane'], 'A dated reading log records real events.'),
    ('pt-03', 'Which keepsake is a primary source for a spring concert?', 'Event flyer', ['Later story', 'Blank sheet'], 'Original event flyers date the concert.'),
    ('pt-04', 'Which clue shows the real day a class planted beans?', 'Dated photo', ['Space story', 'Color wheel'], 'A dated photograph documents the planting day.'),
    ('pt-05', 'Where should real personal birthdays stay?', 'Offline safe', ['Web posters', 'Public chat'], 'Keep real birth dates strictly offline.'),
    ('pt-06', 'Why use Nora’s pretend school fair on public worksheets?', 'Privacy safe', ['Hides colors', 'Skips labels'], 'Fictional events protect children’s personal info.'),
    ('pt-07', 'Which detail belongs on every event card?', 'Short date', ['Home doors', 'Phone PINs'], 'Dates place events accurately without private info.'),
    ('pt-08', 'Which source should you leave OFF a real history line?', 'Dragon myth', ['Fair ticket', 'Dated card'], 'Invented myths do not prove real dates.'),
    ('pt-09', 'A photo has "May 2024" written on back. Where does it go?', '2024 spot', ['2018 spot', '2020 spot'], 'Match the card to its recorded year.'),
    ('pt-10', 'Who helps verify an offline family keepsake date?', 'Parent only', ['Any website', 'Open forum'], 'Parents confirm real family items privately offline.'),
    ('pt-11', 'Which pair matches a pretend event with strong evidence?', 'Play, ticket', ['Play, rumors', 'Play, riddle'], 'Tickets are direct evidence of a play.'),
    ('pt-12', 'How does adding primary sources improve a timeline?', 'Adds proof', ['Adds noise', 'Hides year'], 'Primary sources verify that events happened as listed.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:primary-timeline-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 3033)
prA_items = [
    ('play-to-1', 'Oldest event goes on the:', 'Left side', ['Right', 'Front'], 'Read timelines left to right.'),
    ('play-to-2', 'Newest event goes on the:', 'Right side', ['Left edge', 'Under box'], 'Latest events sit on the right.'),
    ('play-to-3', 'Between 2020 and 2022 sits:', 'Year 2021', ['Year 2018', 'Year 2025'], '2021 falls between 2020 and 2022.'),
    ('play-to-4', 'Earliest of May 9, May 2, May 6:', 'May 2', ['May 9', 'May 6'], 'May 2 is the smallest date.'),
    ('play-to-5', 'Latest of Jan, Mar, Feb:', 'March', ['Jan', 'Feb'], 'March comes last of those three.'),
    ('play-to-6', 'Label under every event card:', 'Date tag', ['Joke tag', 'Toy tag'], 'Dates anchor every event.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:timeline-order')

prB_slots = places(6, 3, 3034)
prB_items = [
    ('play-pt-1', 'Best proof for school play:', 'Program', ['Rumor mill', 'Comic strip'], 'Event programs are primary clues.'),
    ('play-pt-2', 'Best proof for planting day:', 'Dated photo', ['Blank papers', 'Fiction note'], 'Dated photos show real events.'),
    ('play-pt-3', 'Real birthdays stay strictly:', 'Offline', ['Out loud', 'On blogs'], 'Keep real dates private offline.'),
    ('play-pt-4', 'Shared sheet examples stay:', 'Fictional', ['Personal ID', 'Home charts'], 'Use pretend events on shared pages.'),
    ('play-pt-5', 'Leave off real timelines:', 'Fairy myth', ['Date', 'Class paper'], 'Myths are not real evidence.'),
    ('play-pt-6', 'Primary clues give timelines:', 'Proof', ['Noise', 'Jokes'], 'Primary sources verify facts.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:primary-timeline-clues')

L.set_checks('timeline-order', 'primary-timeline-clues')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Privacy first: keep real birthdays, family names, and personal photos strictly offline.',
        'Lay three fictional paper cards (e.g., May 1 flyer, May 8 ticket, May 12 ribbon) left to right to demonstrate how dates and primary sources work together.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Putting events in favorite order instead of calendar order.',
            'coachingPrompt': 'Read the date aloud on each card first and slide left to right from smallest/earliest to largest/latest.',
        },
        {
            'misconception': 'Putting personal dates or family photos into an online worksheet or app.',
            'coachingPrompt': 'Remind your child that personal timelines live strictly offline on paper with a trusted parent.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on timeline ordering and 4 on primary-source clues & privacy. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on timeline ordering and 3 on primary clues & privacy. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the hands-on timeline mission below stay offline/unrecorded and are NOT in the computer check.',
    ],
    'mission': {
        'title': 'Create a primary-source timeline (hands-on, PRIVACY BOUNDARY)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Timeline details to check again',
        'steps': [
            'Draw a straight line left to right on paper (earliest on the left, latest on the right).',
            'Use either a fictional school event (like Nora’s Garden Day) OR keep a personal family timeline strictly offline with zero photos/dates uploaded or entered into the app.',
            'Have your child attach one primary-source clue description per spot and explain why the order is correct.',
        ],
        'checklist': [
            {
                'skill': 'Chronological timeline order',
                'lookFor': 'Places three or more dated events accurately from left (earliest) to right (latest).',
            },
            {
                'skill': 'Primary-source support & privacy',
                'lookFor': 'Pairs each spot with a firsthand clue (ticket, flyer, photo, log) and keeps real family details offline.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
