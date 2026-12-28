"""Grade 1 Social Studies M3-L01 (SS.1.A.3.1): Nora's Case Calendar: Putting Events in Time Order."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    1,
    "Nora's Case Calendar: Putting Events in Time Order",
    'g1.social-studies.a.time_order_terms',
    'SS.1.A.3.1',
    [],
)

L.text(
    'goal',
    'g-world',
    'Nora of the Magnifier Club flips open her bright case calendar! Detective clues only make sense '
    'when you know what happened first, next, and last—or yesterday, today, and tomorrow. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can use time-order words, days, and months to put school, home, and community events in order.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Point to yesterday, today, and tomorrow on a wall calendar if you have one nearby.',
    ],
)
L.word('g-word1', 'Sequence', 'The order in which events happen from start to finish.')
L.word('g-word2', 'Past, present, future', 'Past means already happened; present means happening now; future means has not happened yet.')
L.word('g-word3', 'Before and after', 'Before means earlier in time; after means later in time.')

L.text('teach', 't-head', 'Words That Put Time in Order')
L.text('teach', 't-1', '1. Story and daily words help show order: first, next, then, and last tell step-by-step sequence. Earlier/before come first; later/after come afterward.')
L.text('teach', 't-2', '2. Day words track time around now: yesterday is the day BEFORE today (past), today is right NOW (present), and tomorrow is the day AFTER today (future).')
L.text('teach', 't-3', '3. Calendars list the 7 days of the week (Sunday through Saturday) and 12 months of the year (January through December) in order.')

L.text('worked', 'w1-intro', 'Worked Example 1: On Tuesday morning, Nora brushes her teeth, eats breakfast, and rides the bus to school. Which happened FIRST?')
L.step('w1-s1', 'List the three events as they occur in the morning: brush teeth, eat breakfast, ride bus.')
L.step('w1-s2', 'Brushing teeth happens before the other two, so it is FIRST; riding the bus happens LAST.')

L.text('worked', 'w2-intro', 'Worked Example 2: Today is Wednesday. Nora remembers feeding the class fish on Tuesday. Which time word names Tuesday?')
L.step('w2-s1', 'Tuesday came right before Wednesday.')
L.step('w2-s2', 'The day before today is called yesterday (in the past).')

# Guided (3)
L.one(
    'gp1',
    'Today is Thursday. Which word names Wednesday?',
    ['Yesterday', 'Tomorrows', 'Next year'],
    1,
    'Wednesday is the day right before Thursday, so it was yesterday.',
    'guided',
    hint='Think of the word for the day that just passed.',
)
L.one(
    'gp2',
    'In a school day, lunch happens _____ morning reading and _____ afternoon art.',
    ['last, first', 'after, before', 'before, after'],
    2,
    'Lunch comes after morning reading and before afternoon art.',
    'guided',
    hint='Say the three parts in order from morning to afternoon.',
)
L.one(
    'gp3',
    'Which calendar month comes right after March?',
    ['January', 'August', 'April'],
    3,
    'April follows March in the twelve-month calendar order.',
    'guided',
    hint='Sing the months: January, February, March, ...',
)

# Independent (6)
L.one(
    'ip1',
    'Which word describes something that has NOT happened yet?',
    ['The past', 'Tomorrow', 'Yesterday'],
    2,
    'Tomorrow has not happened yet, so it belongs to the future.',
    'independent',
)
L.one(
    'ip2',
    'Which order shows three meals across one normal day?',
    ['Lunch, supper, morning', 'Morning, lunch, supper', 'Supper, morning, lunch'],
    2,
    'A day moves from breakfast in the morning, to lunch, to supper.',
    'independent',
)
L.one(
    'ip3',
    'If today is Saturday, what day comes right after it?',
    ['Sunday', 'Monday', 'Friday'],
    1,
    'Sunday immediately follows Saturday in the week.',
    'independent',
)
L.one(
    'ip4',
    'A plant sprouts first, grows buds next, and blooms _____. Pick the word.',
    ['before', 'earlier', 'last'],
    3,
    'Blooming finishes the sequence, so it happens last.',
    'independent',
)
L.one(
    'ip5',
    'Which time group names right NOW?',
    ['Present', 'Ancient', 'Someday'],
    1,
    'Present means happening right now.',
    'independent',
)
L.one(
    'ip6',
    'A town opens a library in May and a park in June. Which opened earlier?',
    ['The town park', 'The library', 'Both in July'],
    2,
    'May comes before June, so the library opened earlier.',
    'independent',
)

L.written(
    'ae1',
    'Tell a grown-up three events from a school day or weekend using the words first, next, and last (or before and after).',
    'Check that the child places three everyday events in realistic chronological order using at least two accurate time-order terms.',
    'First I put on shoes. Next I walked to the park. Last I read a book after lunch.',
    'apply',
)
L.written(
    'ext1',
    'Point to a wall calendar with a grown-up. Name one event from last week (past), one thing happening today (present), and one plan for next week (future).',
    'Confirm accurate past/present/future labeling; no private family names or addresses need to be written down.',
    'Past: library visit. Present: reading lesson. Future: soccer game Saturday.',
    'extension',
)

# Pool A: time-words (12)
pA_slots = places(12, 3, 3011)
pA_items = [
    ('tw-01', 'Which word tells you an event already finished?', 'Past time', ['Next week', 'Late soon'], 'Events that already happened are in the past.'),
    ('tw-02', 'Which word tells you an event happens right now?', 'Present', ['Ancient', 'Someday'], 'Present names what is happening right now.'),
    ('tw-03', 'Which word tells you an event is still ahead of us?', 'The future', ['Before', 'Earlier'], 'Future describes events that have not happened yet.'),
    ('tw-04', 'Which word means the day right before today?', 'Yesterday', ['Next month', 'Last week'], 'Yesterday is the single day right before today.'),
    ('tw-05', 'Which word means the day right after today?', 'Tomorrow', ['Long past', 'Last week'], 'Tomorrow is the day directly following today.'),
    ('tw-06', 'Which word belongs at the very start of a three-step plan?', 'First', ['After', 'Final'], 'First marks the opening step in a sequence.'),
    ('tw-07', 'Which word belongs at the very end of a three-step plan?', 'Last', ['Next', 'Then'], 'Last marks the final step in a sequence.'),
    ('tw-08', 'Which word fits between step one and step three?', 'Middle', ['Before', 'Ending'], 'Next or middle sits between first and last.'),
    ('tw-09', 'A bell rang at 8:00 and class began at 8:05. The bell was:', 'Earlier', ['Closing', 'Future'], '8:00 comes before 8:05, so it was earlier.'),
    ('tw-10', 'Sam ate pie at 7:00 after dinner at 6:00. Pie happened:', 'Later on', ['First up', 'Long ago'], '7:00 comes after 6:00, so pie happened later.'),
    ('tw-11', 'Which word means "putting things in time order"?', 'Sequence', ['Alphabet', 'Quantity'], 'A sequence orders events from first to last.'),
    ('tw-12', 'Which pair matches opposite time directions cleanly?', 'Before, after', ['First, earliest', 'Today, tomorrow'], 'Before and after point to opposite sides of a moment.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:time-words')

# Pool B: ordering-events (12)
pB_slots = places(12, 3, 3012)
pB_items = [
    ('oe-01', 'Which day of the week comes right before Wednesday?', 'Tuesday', ['Thursdays', 'Saturdays'], 'Tuesday comes immediately before Wednesday.'),
    ('oe-02', 'Which day of the week comes right after Monday?', 'Tuesday', ['Sunday', 'Friday'], 'Tuesday directly follows Monday.'),
    ('oe-03', 'Which month opens a brand new calendar year?', 'January', ['October', 'March'], 'January is the first month of the year.'),
    ('oe-04', 'Which month closes the end of a calendar year?', 'December', ['November', 'February'], 'December is the twelfth and last month.'),
    ('oe-05', 'Which order shows seeds growing properly?', 'Seed, bud, bloom', ['Bloom, bud, seed', 'Bud, bloom, seed'], 'Seeds sprout buds before flowers bloom.'),
    ('oe-06', 'Which order puts morning to evening cleanly?', 'Dawn, noon, dusk', ['Dusk, dawn, noon', 'Noon, dusk, dawn'], 'Sun rises at dawn, peaks at noon, and sets at dusk.'),
    ('oe-07', 'Ana packs her bag, laces sneakers, then walks out. Second step?', 'Tie sneakers', ['Pack her bag', 'Walk outside'], 'Lacing sneakers happens between packing and walking out.'),
    ('oe-08', 'A parade runs in March, a fair in May, a show in April. Middle?', 'Spring show', ['Town parade', 'County fair'], 'April sits between March and May.'),
    ('oe-09', 'How many total days fill one full calendar week?', 'Seven days', ['Five days', 'Nine days'], 'A full week has seven days.'),
    ('oe-10', 'How many total months fill one full calendar year?', 'Twelve', ['Eleven', 'Twenty'], 'A full year has twelve months.'),
    ('oe-11', 'Rain fell Monday, puddles dried Tuesday. Which came later?', 'Dry puddles', ['Falling rain', 'Sunday clouds'], 'Tuesday comes after Monday.'),
    ('oe-12', 'Bake a pie, stir crust, slice pie. Which step comes first?', 'Stirring crust', ['Slicing it up', 'Baking in oven'], 'Dough must be mixed before baking or slicing.'),
]
# Clean oe-01 exclamation marks immediately before write
pB_items[0] = ('oe-01', 'Which day of the week comes right before Wednesday?', 'Tuesday', ['Thursdays', 'Saturdays'], 'Tuesday comes immediately before Wednesday.')
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:ordering-events')

# Practice (6 + 6)
prA_slots = places(6, 3, 3013)
prA_items = [
    ('play-tw-1', 'Already happened means:', 'The past', ['Tomorrow', 'Next day'], 'The past already happened.'),
    ('play-tw-2', 'Happening right now means:', 'Present', ['Ancient', 'Earlier'], 'Present means right now.'),
    ('play-tw-3', 'Day before today is:', 'Yesterday', ['Next weeks', 'Last month'], 'Yesterday came before today.'),
    ('play-tw-4', 'Day after today is:', 'Tomorrow', ['Longer ago', 'Past years'], 'Tomorrow comes after today.'),
    ('play-tw-5', 'Opening step word:', 'First', ['Final', 'Later'], 'First marks the beginning.'),
    ('play-tw-6', 'Closing step word:', 'The last', ['Next', 'Then'], 'Last marks the end.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:time-words')

prB_slots = places(6, 3, 3014)
prB_items = [
    ('play-oe-1', 'Days in one full week:', 'Seven', ['Eight', 'Three'], 'There are seven days in a week.'),
    ('play-oe-2', 'Months in one full year:', 'Twelve', ['Eleven', 'Twenty'], 'There are twelve months in a year.'),
    ('play-oe-3', 'First month of the year:', 'January', ['May', 'June'], 'January starts the year.'),
    ('play-oe-4', 'Last month of the year:', 'December', ['November', 'September'], 'December ends the year.'),
    ('play-oe-5', 'Day after Friday:', 'Saturday', ['Thursday', 'Tuesday'], 'Saturday follows Friday.'),
    ('play-oe-6', 'Middle of dawn, noon, dusk:', 'Noon', ['Dawn', 'Dusk'], 'Noon sits between dawn and dusk.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:ordering-events')

L.set_checks('time-words', 'ordering-events')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Point to yesterday, today, and tomorrow on a real calendar and ask: "Which square already passed, which is now, and which comes next?"',
        'Act out a silly three-step snack sequence out of order so your child can fix it using first, next, and last.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up yesterday and tomorrow when talking about a calendar.',
            'coachingPrompt': 'Use left-to-right finger hops on a calendar: hop back left for yesterday, tap middle for today, hop forward right for tomorrow.',
        },
        {
            'misconception': 'Forgetting that days and months always repeat in the same sequence.',
            'coachingPrompt': 'Practice reciting the days of the week and months from the current month forward.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on time-order words and 4 on ordering events/calendar units. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on time-order words and 3 on ordering events. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed sequencing mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Put events in time order (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Time words to practice again',
        'steps': [
            'Name three or four familiar school, home, or community events out of order.',
            'Ask your child to place them in sequence using words like first, next, last, before, after, or days/months.',
            'Prompt them to tell which event happened in the past, present, or future.',
        ],
        'checklist': [
            {
                'skill': 'Correct event sequence',
                'lookFor': 'Orders three or four familiar events accurately from earliest to latest.',
            },
            {
                'skill': 'Accurate time-order words',
                'lookFor': 'Uses terms such as first/next/last, before/after, yesterday/today/tomorrow, or days/months correctly.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
