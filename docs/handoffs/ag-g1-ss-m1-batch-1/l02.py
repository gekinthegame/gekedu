"""Grade 1 Social Studies M1-L02 (SS.1.CG.1.2): What If Rules Vanished? Keeping Order, Fairness, and Safety."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    2,
    'What If Rules Vanished? Keeping Order, Fairness, and Safety',
    'g1.social-studies.cg.absence_of_rules_and_laws',
    'SS.1.CG.1.2',
    ['SS.1.CG.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Pip wonders what Meadow & Springs Park would look like if every rule and road law suddenly disappeared for one morning. '
    'Let us see real examples of rules and laws, and find out what goes wrong when they are missing. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can give examples of rules and laws in my life and community, and explain how having no rules or laws leads to disorder, injustice, and harm.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Remember from Lesson 1: rules guide homes, schools, and groups; laws guide everyone in a community.',
    ],
)
L.word('g-word1', 'Disorder', 'A messy mix-up where nobody knows what to do or where to go, and things cannot run calmly.')
L.word('g-word2', 'Injustice', 'Unfair treatment where some people cut ahead, get left out, or are not treated with fairness.')
L.word('g-word3', 'Harm', 'Getting hurt or having property damaged or broken.')

L.text('teach', 't-head', 'When Rules and Laws Are Missing')
L.text(
    'teach',
    't-1',
    '1. Every day we see examples of rules at home and school—such as waiting in line at the drinking fountain or putting toys off the stairs—and laws in the community—such as stopping at red lights or not littering in parks.',
)
L.text(
    'teach',
    't-2',
    '2. Without rules or laws, three big problems happen: disorder, injustice, and harm.',
)
L.text(
    'teach',
    't-3',
    '3. Absence of rules brings disorder. If twenty students talk and run toward one classroom door at once with no hallway rule, nobody gets in smoothly and supplies scatter everywhere.',
)
L.text(
    'teach',
    't-4',
    '4. Absence of rules or laws brings injustice (unfairness). If there is no turn-taking rule at the swing, bigger kids might keep the swing all recess while younger kids never get a turn.',
)
L.text(
    'teach',
    't-5',
    '5. Absence of rules or laws brings harm. If there were no law requiring cars to stop for crosswalks or school buses, walkers could get hit and hurt.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: On a busy bridge, drivers ignore every speed sign and lane line because no traffic laws exist. Which problem happens?')
L.step('w1-s1', 'Cars weave every which way and block lanes (disorder) and risk crashing into one another (harm).')
L.step('w1-s2', 'Without traffic laws, people face dangerous crashes and messy traffic jams.')

L.text('worked', 'w2-intro', 'Worked Example 2: At a class art table, there is no rule about sharing the only pair of left-handed scissors. One table grabs all the scissors and hides them. What happens?')
L.step('w2-s1', 'Other students who need scissors are treated unfairly and cannot finish their project.')
L.step('w2-s2', 'Missing a sharing rule leads to injustice—some people get left out unfairly.')

# Guided (3)
L.one(
    'gp1',
    'Which choice gives a real example of a community law you might see in town?',
    ['Driving below posted speed signs', 'Picking red socks over blue', 'Drawing stars in a sketchbook'],
    1,
    'Posted speed limits are laws that drivers across the community must follow.',
    'guided',
    hint='Look for a choice that guides safety for everyone on public roads.',
)
L.one(
    'gp2',
    'If a swimming pool has no safety rules and swimmers dive into shallow water, what problem can happen?',
    ['Swimmers could get badly hurt', 'Water would turn sweet as juice', 'Towels would fold by themselves'],
    1,
    'Diving into shallow water without safety rules causes physical harm.',
    'guided',
    hint='Think about what happens to a person\u2019s body if they hit the bottom.',
)
L.one(
    'gp3',
    'At snack time, there is no line rule, so three fast runners push ahead and take all the apples before anyone else reaches the tray. What is this problem?',
    ['Unfair treatment of other kids', 'Neat stacking of clean trays', 'Extra apples growing overnight'],
    1,
    'Pushing ahead so others get nothing is injustice (unfairness) from missing a line rule.',
    'guided',
    hint='Think about whether everyone got a fair chance at the tray.',
)

# Independent (6)
L.one(
    'ip1',
    'Which example shows a helpful rule used in a school building?',
    ['Walk calmly inside hallways', 'Wear green shirts on Tuesdays', 'Eat carrots with two forks'],
    1,
    'Walking calmly in hallways is a common school rule that prevents bumps.',
    'independent',
)
L.one(
    'ip2',
    'What could happen in a town if there were NO laws against stealing bikes from porches?',
    ['People would lose property unfairly', 'Bikes would sprout wooden wings', 'Streets would turn into ponds'],
    1,
    'Without property laws, people could take things unfairly, causing injustice and loss.',
    'independent',
)
L.one(
    'ip3',
    'In a crowded library with no quiet-voice rule, everyone shouts songs while others try to read. What does this show?',
    ['Disorder where nobody can focus', 'Order where books stay sorted', 'Safety where exits stay clear'],
    1,
    'Shouting in a reading room creates noisy disorder so readers cannot concentrate.',
    'independent',
)
L.one(
    'ip4',
    'Which choice gives an example of a safety law in a neighborhood?',
    ['Stopping when a bus flashes red', 'Sharing popcorn at movie night', 'Choosing puzzle pieces by color'],
    1,
    'Stopping for a flashing school bus is a neighborhood law protecting children.',
    'independent',
)
L.one(
    'ip5',
    'Why would crossing a busy four-lane road be dangerous without traffic laws?',
    ['Cars might not stop for walkers', 'Sidewalks would float in air', 'Crosswalk paint would glow pink'],
    1,
    'Without traffic laws, cars might speed through crosswalks and harm walkers.',
    'independent',
)
L.one(
    'ip6',
    'If a board game has NO rules at all, players move pieces anywhere and change who wins every minute. What happens?',
    ['Confusion and unfair game play', 'Smooth and calm game turns', 'Faster sorting of game boxes'],
    1,
    'Without game rules, nobody agrees on fair turns or a real winner, causing disorder and unfairness.',
    'independent',
)

L.written(
    'ae1',
    'Name one rule from your life or one law from your community. Then tell what could go wrong—disorder, injustice (unfairness), or harm—if that rule or law disappeared.',
    [
        'Names a clear rule or law from home, school, or community.',
        'Explains a realistic consequence (disorder, injustice, or harm) if that rule or law vanished.',
    ],
    'Our community law says cars must stop at stop signs. Without that law, cars would crash at corners (harm) and traffic would jam in every lane (disorder).',
    'apply',
)
L.written(
    'ext1',
    'Think of a classroom where the teacher removes every clean-up rule for a whole week. Describe two problems that would appear by Friday.',
    [
        'Describes two sensible problems tied to disorder, lost/damaged tools, or unfair work.',
    ],
    'First, crayons and scissors would be lost in messy piles so nobody could work (disorder). Second, the same two helpers might end up cleaning while others did nothing (injustice).',
    'extension',
)

# Pool A: examples-rules-laws (12 items, 4/4/4)
POOL_A = [
    ('Which choice is an everyday home rule?',
     'Boots off rugs', ['Drive fast on highways', 'Mint brand-new gold coins'],
     'Leaving boots off rugs is a rule families use at home.'),
    ('Which choice is a community law made for public roads?',
     'Keep bikes off highways', ['Fold sleepwear', 'Read two chapters before bed'],
     'Laws tell people where bikes and cars may travel safely on public roads.'),
    ('Which choice is a rule made for a school art room?',
     'Cap glue sticks', ['Vote in mayor races', 'Issue state boat tags'],
     'Putting caps on glue sticks is a classroom rule to keep supplies working.'),
    ('Which choice is a law protecting shared city parks?',
     'Never dump trash in creeks', ['Drink chocolate milk on Friday', 'Hang paper kites inside closets'],
     'Anti-litter laws protect clean parks and waterways for the whole community.'),
    ('Which pair gives BOTH a home rule and a community law?',
     'Tidy toys; obey stop signs', ['Pick crisp red apples; skip math', 'Draw dogs; eat toast'],
     'Tidying toys is a home rule, and obeying stop signs is a community law.'),
    ('Which choice is a law that keeps passengers safer inside cars?',
     'Use child car seats', ['Pick windows', 'Pack small bags cleanly now'],
     'Child car seat laws protect young riders in moving cars.'),
    ('Which choice is a school playground rule?',
     'Slide down feet first always', ['Sign bridge rules', 'Predict rainstorms'],
     'Sliding down feet first keeps playground slides safe at school.'),
    ('Which choice is a community law for pet owners in towns?',
     'Leash dogs on public walks', ['Name pets after wildflowers', 'Brush soft fur after baths'],
     'Many towns have leash laws so dogs stay safe and under control in public.'),
    ('Which example shows a rule in a home kitchen?',
     'Ask before baking', ['Build town halls', 'Set state mail stamp prices'],
     'Asking an adult before using the oven is a family kitchen safety rule.'),
    ('Which choice is a community law near schools in the morning?',
     'Slow cars down near schools', ['Wear red socks today', 'Pack fresh plums'],
     'School-zone speed limits are laws protecting students near school streets.'),
    ('Which example is a rule inside a town library?',
     'Return books on time', ['Pave new wide roads', 'Paint tall water tanks'],
     'Returning borrowed books on time is a library rule so others can read them.'),
    ('Which choice is a community law that keeps buildings safer?',
     'Keep fire exits clear', ['Pick favorite storybooks', 'Stack blocks in neat rows'],
     'Safety laws keep building fire exits clear so people can escape in an emergency.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 201)), 1):
    L.one(f'c-ex-{n}', prompt, put(right, wrongs, place), place, why, 'pool:examples-rules-laws')

# Pool B: without-rules-laws (12 items, 4/4/4)
POOL_B = [
    ('Without a crosswalk law, drivers speed past waiting children. What problem happens?',
     'Injury and harm to walkers', ['Shade on green oak trees', 'Quiet empty corners'],
     'Speeding drivers put walkers in danger of getting hurt (harm).'),
    ('In a cafeteria with NO line rule, big kids shove to the front and leave none for others. What is this?',
     'Unfair turns', ['Calm tidy lunch lines', 'Clean floors at noon'],
     'Shoving ahead so others miss lunch is injustice (unfairness).'),
    ('What happens in a school hall if NO walking rule exists and everyone sprints at once?',
     'Disorder and bumps', ['Quiet steps', 'Neat rows beside blue doors'],
     'Everyone running at once brings crowded disorder and collisions.'),
    ('If a town had NO law against polluting drinking rivers, what harm would follow?',
     'Dirty, unsafe river water', ['Bright smooth stones', 'Cool morning air'],
     'Polluting rivers harms the clean water people and animals need.'),
    ('At a class computer table with NO sharing rule, one child uses it all week alone. What is that?',
     'Injustice to classmates', ['Fair turns for everyone', 'Extra cords in closets'],
     'One person hogging shared tools leaves everyone else out unfairly (injustice).'),
    ('If no rule stopped throwing rocks on a playground, what problem would occur?',
     'Harm to playing kids', ['Soft sand', 'Bright green grass beside park fences'],
     'Throwing rocks around children causes injuries and harm.'),
    ('At a fire drill with NO quiet-line rule, kids scatter across the parking lot. What is this?',
     'Dangerous outdoor disorder', ['Quick safe teacher counts', 'Calm waiting by maple trees'],
     'Scattering creates disorder where adults cannot keep children safe from cars.'),
    ('If there were NO law protecting store goods from theft, what would happen to shops?',
     'Store theft', ['Lower toy prices', 'Extra wood shelves'],
     'Stealing causes injustice and harm to shop owners and workers.'),
    ('In a classroom with NO "one speaker at a time" rule, thirty students shout together. What happens?',
     'Disorder where none hear', ['Clear answers', 'Quiet study work beside windows'],
     'Everyone shouting at once brings disorder where nobody hears the lesson.'),
    ('Without a home rule to keep small toys off the floor, a grandparent steps on blocks. What results?',
     'A painful fall', ['Tidy closets', 'A fast game of tag'],
     'Tripping over toys left on floors or stairs causes physical harm.'),
    ('If a town had NO fair judge or law, strong neighbors could seize someone\u2019s home. What is that?',
     'Severe injustice to families', ['Extra roofs on porches', 'Better maps of town roads'],
     'Taking someone\u2019s home without law is severe injustice.'),
    ('Without a rule to put helmets on before riding ramps, what risk increases?',
     'Head harm in falls', ['Paint on bells', 'Warm sunny spring afternoon hours'],
     'Riding ramps without helmets increases the risk of serious head harm.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 202)), 1):
    L.one(f'c-abs-{n}', prompt, put(right, wrongs, place), place, why, 'pool:without-rules-laws')

# Practice bank: 6 + 6 = 12 (2/2/2 per half)
PRAC_A = [
    ('Which choice is a school rule?',
     'Raise hands first', ['Set postage stamp rates', 'Build wide river dams'],
     'Raising a hand before speaking is a school classroom rule.'),
    ('Which choice is a community law?',
     'Wear seat belts', ['Pick pens', 'Water porch fern pots daily'],
     'Wearing seat belts in moving cars is a community law.'),
    ('Which choice is a home rule?',
     'Wash hands first', ['Pass laws', 'Print state boat tags'],
     'Washing hands before meals is a family home rule.'),
    ('Which choice is a public park law?',
     'Use park bins', ['Fold crisp paper boats', 'Draw bright yellow ducks'],
     'Putting trash in bins keeps public parks clean and follows litter laws.'),
    ('Which choice is a library rule?',
     'Speak softly inside', ['Pave wide freeways', 'Drive city rail cars'],
     'Speaking softly inside is a library rule for readers.'),
    ('Which choice is a traffic law?',
     'Stop cars on red traffic lights', ['Pick sweet jam jars', 'Stack pine blocks'],
     'Stopping at red lights is a traffic law for all drivers.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 203)), 1):
    L.one(f'play-m1-l02-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:examples-rules-laws')

PRAC_B = [
    ('Without playground slide rules, kids climb up while others slide down. What happens?',
     'Kids crash and get seriously hurt', ['Slides turn bright purple', 'Recess lasts three hours'],
     'Without slide rules, children collide and suffer harm.'),
    ('Without turn-taking rules at a class tablet, one student keeps it all day. What is that?',
     'Unfairness (injustice)', ['Neat cords inside boxes', 'Fast fluency reading now'],
     'Keeping a shared tablet all day treats classmates unfairly (injustice).'),
    ('If NO rule told buses where to line up after school, buses block every lane. What happens?',
     'Messy bus disorder', ['Calm loading', 'Early bright winter sunsets'],
     'Missing pickup rules creates messy disorder in the bus lane.'),
    ('Without food-safety laws in town shops, spoiled milk could be sold. What harm follows?',
     'Illness for town shoppers', ['Brighter milk cartons', 'Taller shop shelves'],
     'Missing food-safety laws can cause illness and harm to families.'),
    ('If NO rule protected quiet study time, loud music plays beside test desks. What results?',
     'Disorder for learners', ['Better focus for reading', 'Extra pencils in jars'],
     'Loud noise next to readers creates disorder and disrupts learning.'),
    ('Without rules keeping campfires inside stone rings, sparks reach dry grass. What can happen?',
     'Forest fire harm', ['Cooler tent shade', 'Sweet wild berries'],
     'Campfire safety rules prevent wildfires that harm people, wildlife, and woods.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 204)), 7):
    L.one(f'play-m1-l02-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:without-rules-laws')

L.set_checks('examples-rules-laws', 'without-rules-laws')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Start by asking your child to point out one rule they followed today at home or school and one law people follow in your town.',
        'Ask a playful "What if?" question: What would happen at a busy grocery checkout or a four-way street if all rules and laws vanished for an hour?',
        'Introduce the three big words in Section 1—disorder (messy mix-up), injustice (unfairness), and harm (getting hurt or damaged)—using everyday Grade 1 examples.',
        'Read the worked examples and guided practice aloud together, keeping discussions reassuring and focused on how rules protect us.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking "without laws" only means getting into trouble with police, rather than understanding real impacts.',
            'coachingPrompt': 'Ask: Even if nobody got punished, what would happen on a road with no stop signs or in a classroom with no turn-taking?',
        },
        {
            'misconception': 'Mixing up disorder and injustice.',
            'coachingPrompt': 'Say: Disorder is a messy mix-up where things cannot run smoothly; injustice is when someone is treated unfairly.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on real examples of rules and laws, and 4 on how missing rules/laws bring disorder, injustice, or harm. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on examples and 3 on missing rules/laws. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'What if rules vanished? (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Words and ideas to revisit',
        'steps': [
            'Ask your child to give one example of a rule in daily life and one example of a community law.',
            'Ask your child to pick one of those examples and tell what disorder, unfairness (injustice), or harm could happen without it.',
            'Mark the first try, talk through anything marked almost or not yet, and try again later if needed.',
        ],
        'checklist': [
            {
                'skill': 'Examples of rules and laws',
                'lookFor': 'Gives one sensible rule (home/school/group) and one community law.',
            },
            {
                'skill': 'Impact of absence',
                'lookFor': 'Explains clearly how missing rules or laws can cause disorder, injustice, or harm.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
