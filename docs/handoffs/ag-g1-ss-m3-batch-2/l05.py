"""Grade 1 Social Studies M3-L05 (SS.1.A.2.1): Stories Across Time: People and Events of Other Times and Places."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    3,
    5,
    'Stories Across Time: People and Events of Other Times and Places',
    'g1.social-studies.a.history_stories_other_times',
    'SS.1.A.2.1',
    ['SS.1.A.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Nora opens a worn leather history book filled with true stories from towns far away and years before her grandparents were born! '
    'History is the true story of real people and real events from other times and places. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can understand that history tells true stories about people and events from other times and places.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Pick one short true story about long ago from a book or library shelf to talk about afterward.',
    ],
)
L.word('g-word1', 'History', 'The true story of real people, places, and events from the past.')
L.word('g-word2', 'Other times', 'Days, years, or centuries long before today.')
L.word('g-word3', 'Lesson from the past', 'Something helpful people today can learn from how others lived and solved problems.')

L.text('teach', 't-head', 'What Makes a History Story?')
L.text('teach', 't-1', '1. Every history story answers three big detective questions: WHO were the real people? WHERE and WHEN did the event happen? WHAT happened and why did it matter?')
L.text('teach', 't-2', '2. History covers places near AND far—from a tiny Florida lighthouse long ago to schools and inventors across the country and around the world.')
L.text('teach', 't-3', '3. Reading about past people helps us see how everyday tools, kindness, courage, and teamwork changed communities over time.')

L.text('worked', 'w1-intro', 'Worked Example 1: In 1889, a town built a sturdy stone lighthouse along a foggy coast so sailing ships could spot rocks safely at night. Who, where, when, and what?')
L.step('w1-s1', 'Who: town builders and sailors. Where: a foggy coast. When: 1889.')
L.step('w1-s2', 'What & why: building the lighthouse kept nighttime boats safe from rocky shores.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which story teaches history—a true account of pioneer schoolhouses, or a cartoon about talking pizzas?')
L.step('w2-s1', 'Talking pizzas never happened in real life.')
L.step('w2-s2', 'Pioneer schoolhouses tell true facts about real children in another time and place.')

# Guided (3)
L.one(
    'gp1',
    'What kind of story does history tell?',
    ['True past stories', 'Future fairy jobs', 'Magic dragon tales'],
    1,
    'History shares true stories about real people and events from the past.',
    'guided',
    hint='Pick the choice about real things that actually happened.',
)
L.one(
    'gp2',
    'Which question asks about the place in a history story?',
    ['How loud was it', 'Where did it occur', 'Which crayon hue'],
    2,
    '“Where” identifies the location or setting of a historical event.',
    'guided',
    hint='Choose the W-word that points to a spot on a map.',
)
L.one(
    'gp3',
    'Which question asks about the time period of a history story?',
    ['Who painted', 'What tasted', 'When happened'],
    3,
    '“When” names the date, year, or era of an event.',
    'guided',
    hint='Choose the W-word that points to a year on a calendar.',
)

# Independent (6)
L.one(
    'ip1',
    'Can history teach us about countries far away from Florida?',
    ['No, only nearby', 'Yes, many places', 'No, only backyard'],
    2,
    'History tells stories from communities near AND far across the world.',
    'independent',
)
L.one(
    'ip2',
    'A story says: "In 1903, builders finished a new town bridge." What is "1903"?',
    ['The year (when)', 'The town (where)', 'The crew (who)'],
    1,
    '1903 tells when the bridge was finished.',
    'independent',
)
L.one(
    'ip3',
    'Why do readers study mistakes and wins from long ago?',
    ['To erase calendars', 'To learn good lessons', 'To forget old books'],
    2,
    'Studying past choices helps us make wiser decisions today.',
    'independent',
)
L.one(
    'ip4',
    'Which part tells WHO took part in a historical story?',
    ['The town clock', 'The rocky hill', 'The real people'],
    3,
    '“Who” identifies the people involved in an event.',
    'independent',
)
L.one(
    'ip5',
    'Does history include everyday workers as well as famous leaders?',
    ['Yes, all people', 'No, kings only', 'No, pilots only'],
    1,
    'History includes everyday families, builders, teachers, and leaders alike.',
    'independent',
)
L.one(
    'ip6',
    'Which pair belongs together in a true history report?',
    ['Year and fairy', 'Date and real fact', 'Wand and future'],
    2,
    'Real history reports pair accurate dates with factual events.',
    'independent',
)

L.written(
    'ae1',
    'Read one short true story about the past with a grown-up. Tell who the people were, where and when it happened, and one lesson we can learn today.',
    'Verify accurate identification of who, where/when, and one realistic takeaway/lesson from the chosen true historical story.',
    'Builders in 1889 built a lighthouse by the coast. Lesson: teamwork helps keep travelers safe.',
    'apply',
)
L.written(
    'ext1',
    'Pick one place on a globe outside your state. Ask a grown-up to share one true event from that place’s past and write one sentence about it.',
    'Confirm one accurate, age-appropriate historical sentence linked to a place outside Florida.',
    'In Egypt long ago, workers built tall stone pyramids in the desert.',
    'extension',
)

# Pool A: history-elements (12)
pA_slots = places(12, 3, 3051)
pA_items = [
    ('he-01', 'Which word names true stories of real people long ago?', 'History', ['Mystery', 'Fantasy'], 'History records real people, places, and events.'),
    ('he-02', 'In a story about 1912 farmers, which part tells WHEN?', 'Year 1912', ['Farm crew', 'Wide barn'], '1912 names the year the event happened.'),
    ('he-03', 'In a story about a coastal village, which part tells WHERE?', 'By the coast', ['The old crew', 'The new year'], '“By the coast” identifies the place.'),
    ('he-04', 'In a story about nurses helping a town, who are the people?', 'Town nurses', ['Year 1918', 'Brick road'], 'Nurses are the real people (“who”).'),
    ('he-05', 'Which detail belongs in the "time" clue of a report?', 'Years ago', ['Deep blue sea', 'Brave helper'], '“Years ago” describes when something happened.'),
    ('he-06', 'Which detail belongs in the "place" clue of a report?', 'Old harbor', ['Early in 1890', 'Village bakers'], '“Old harbor” names the location.'),
    ('he-07', 'Which story covers "other places" outside our town?', 'Trains in Japan', ['My desk cup', 'Room rules'], 'History spans countries and cultures everywhere.'),
    ('he-08', 'Which statement about history is TRUE?', 'Uses real facts', ['Only tall tales', 'Next week plans'], 'History relies on real facts from past times.'),
    ('he-09', 'A story tells of a 1925 schoolhouse. Who likely learned there?', 'Local kids', ['Sky giants', 'Space dogs'], 'Real history stories involve real people.'),
    ('he-10', 'What separates history from a tomorrow schedule?', 'Already past', ['Has not started', 'Coming next week'], 'History studies events that already took place.'),
    ('he-11', 'Which clue says a book tells true history?', 'Real dates', ['Magic maps', 'Troll king'], 'True dates anchor real events in history.'),
    ('he-12', 'Which three words sum up history detective questions?', 'Who, when, why', ['Big, soft, red', 'Run, hop, nap'], 'Detectives ask who, what, where, when, and why.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:history-elements')

# Pool B: lessons-from-past (12)
pB_slots = places(12, 3, 3052)
pB_items = [
    ('lp-01', 'Why do kids learn stories of past communities?', 'Gain wisdom', ['Ignore maps', 'Learn magic'], 'Past stories teach lessons for today.'),
    ('lp-02', 'A village fixed floods by planting trees. What lesson stays?', 'Nature helps', ['Drop helmets', 'Skip reading'], 'Caring for land can help protect homes.'),
    ('lp-03', 'Which group belongs inside history stories too?', 'Everyday folk', ['Candy dragons', 'Magic wizards'], 'Ordinary people shape history every day.'),
    ('lp-04', 'Reading about inventors long ago shows people can:', 'Solve needs', ['Freeze seas', 'Shrink beds'], 'Past inventors worked to solve real problems.'),
    ('lp-05', 'When neighbors shared tools after a storm, what helped?', 'Kind teamwork', ['Loud shouting', 'Closing doors'], 'Working together helps communities recover.'),
    ('lp-06', 'Which question checks what we can learn from an event?', 'Why it matters', ['Cost of ink', 'Size of the book'], 'Asking why it mattered highlights the lesson.'),
    ('lp-07', 'A town added street signs after people got lost. Lesson?', 'Signs guide', ['Maps vanish', 'Roads break'], 'Communities solve problems with helpful ideas.'),
    ('lp-08', 'How can stories from faraway countries help us?', 'See new places', ['Stop reading', 'Throw out globes'], 'Global history teaches respect for different ways of life.'),
    ('lp-09', 'Which person made a real mark on daily life long ago?', 'Tool maker', ['Sky giant boy', 'Magic elf kid'], 'Real builders and toolmakers changed daily life.'),
    ('lp-10', 'What helps you remember a true history story clearly?', 'Retell key facts', ['Invent new dragons', 'Skip real names'], 'Retelling who, where, when, and why builds recall.'),
    ('lp-11', 'Which choice is a lesson—NOT a date?', 'Share fairly', ['March 1934', 'July 1876'], '“Share fairly” expresses a human lesson.'),
    ('lp-12', 'Why keep old community stories alive in books?', 'Share wisdom', ['Waste shelves', 'Paint pencils'], 'Written history passes lessons to new generations.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:lessons-from-past')

# Practice (6 + 6)
prA_slots = places(6, 3, 3053)
prA_items = [
    ('play-he-1', 'True stories from long ago:', 'History', ['Fantasy', 'Cartoons'], 'History tells true past stories.'),
    ('play-he-2', 'Question asking for the year:', 'When', ['What', 'Whom'], 'When asks about time.'),
    ('play-he-3', 'Question asking for location:', 'Where', ['Since', 'Whose'], 'Where asks about place.'),
    ('play-he-4', 'Question asking for the people:', 'Who', ['Why', 'How'], 'Who asks about people.'),
    ('play-he-5', 'History covers places:', 'Near and far', ['Only at home', 'Just in beds'], 'History spans near and far.'),
    ('play-he-6', 'Clue inside a real past tale:', 'Real date', ['Magic elf', 'Flying pie'], 'Dates ground true events.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:history-elements')

prB_slots = places(6, 3, 3054)
prB_items = [
    ('play-lp-1', 'Reading past stories builds:', 'Wisdom', ['Rumors', 'Myths'], 'History teaches lasting lessons.'),
    ('play-lp-2', 'Who is part of real history?', 'All people', ['Kings only', 'Stars only'], 'Everyday people shape history.'),
    ('play-lp-3', 'Neighbors sharing after storms:', 'Teamwork', ['Grumbling', 'Quitting'], 'Teamwork strengthens communities.'),
    ('play-lp-4', 'Inventors long ago worked to:', 'Fix needs', ['Hide toys', 'Nap early'], 'Inventors solved real problems.'),
    ('play-lp-5', 'A lesson—NOT a date—is:', 'Be honest', ['May 1922', 'Oct 1880'], 'Values are lessons, not dates.'),
    ('play-lp-6', 'Keep stories alive to pass on:', 'Facts', ['Jokes', 'Lies'], 'Books pass true knowledge forward.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:lessons-from-past')

L.set_checks('history-elements', 'lessons-from-past')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Share one short, kid-friendly true story from another time or country (e.g., an early lighthouse, bridge, or one-room school).',
        'Use four fingers to check together: Who? Where? When? What lesson stays with us?',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking history only happened in faraway castles or only covers famous presidents.',
            'coachingPrompt': 'Highlight everyday builders, families, teachers, and local towns alongside famous figures.',
        },
        {
            'misconception': 'Mixing up true historical tales with fairy tales set in "once upon a time."',
            'coachingPrompt': 'Look for real dates, real places on a map, and real people.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on history story elements and 4 on lessons from the past. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on history elements and 3 on lessons from the past. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed retelling mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Retell a short historical story (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Story details to retell again',
        'steps': [
            'Read one short true story from another time or place together (library book or classroom example).',
            'Ask your child to retell who the people were, where and when the event happened, and one helpful lesson from the past.',
        ],
        'checklist': [
            {
                'skill': 'Who, where, and when',
                'lookFor': 'Names the real people, the setting/place, and the time period accurately.',
            },
            {
                'skill': 'Lesson from the past',
                'lookFor': 'States one clear idea people today can learn from the event.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
