"""Grade 1 Social Studies M1-L06 (SS.1.E.1.6): Not Enough for Everything: Scarcity and Choices."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    6,
    'Not Enough for Everything: Scarcity and Choices',
    'g1.social-studies.e.scarcity_and_choices',
    'SS.1.E.1.6',
    ['SS.1.E.1.3'],
)

L.text(
    'goal',
    'g-world',
    'Saturday afternoon is busy at Meadow & Springs Park! Pip has only twenty minutes left before sunset, five dollars in a pouch, '
    'and two friends waiting to play. When there is not enough time, money, or supplies for everything we want, we face scarcity. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize when resources are scarce and explain why people have to make choices.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Think of a time at home or a store when you wanted two things, or wanted to do two fun activities, and could not have both.',
    ],
)
L.word('g-word1', 'Resource', 'Something useful that people need or use to get things done—such as time, money, water, food, paper, or tools.')
L.word('g-word2', 'Scarcity', 'Not having enough of a resource for everyone to have or do everything they want at once.')
L.word('g-word3', 'Choice', 'Picking one thing or plan instead of another when resources are limited.')

L.text('teach', 't-head', 'Scarcity Makes Choices Necessary')
L.text(
    'teach',
    't-1',
    '1. People often want more goods, services, or time than they can have right now. We have limited money in our wallet, limited hours in a day, and limited supplies in a room.',
)
L.text(
    'teach',
    't-2',
    '2. Scarcity means there is not enough of something for everything we want. Even rich towns and busy families face scarcity: there is never endless time, space, or money.',
)
L.text(
    'teach',
    't-3',
    '3. Scarcity happens with many resources: only three bananas left for five hikers (food), only two swings for six kids (space/equipment), only fifteen minutes before bed (time), or only four dollars at a fair (money).',
)
L.text(
    'teach',
    't-4',
    '4. Because resources are scarce, people must make choices. When you cannot buy both a six-dollar puzzle and a five-dollar ball with six dollars, you choose which one matters most to you right now.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: Ten campers want to ride the park canoe, but there are only four life jackets and room for four campers per trip. What problem does this show?')
L.step('w1-s1', 'Ten campers want seats right away, and only four life jackets exist.')
L.step('w1-s2', 'There are not enough life jackets for everyone at once. That shows scarcity, so the campers must choose who rides first and take turns.')

L.text('worked', 'w2-intro', 'Worked Example 2: Mia has five dollars. A sticker book costs four dollars and a berry smoothie costs four dollars. Why does Mia have to make a choice?')
L.step('w2-s1', 'Buying both costs eight dollars, and Mia has only five dollars.')
L.step('w2-s2', 'Because Mia\u2019s money is scarce (limited), she must choose either the sticker book OR the smoothie.')

# Guided (3)
L.one(
    'gp1',
    'An art table has two pairs of scissors, and five students need to cut paper right now. What does this show?',
    ['Scarcity of scissors', 'Extra spare tools', 'Endless table space'],
    1,
    'Five students need scissors while only two pairs exist, showing scarcity.',
    'guided',
    hint='Notice whether there are enough scissors for everyone at once.',
)
L.one(
    'gp2',
    'Leo has fifteen minutes before the bus comes. Reading a chapter and building a tall tower each take fifteen minutes. What must Leo do?',
    ['Choose one activity first', 'Stretch minutes to hours', 'Ignore the waiting bus'],
    1,
    'Because time is limited to fifteen minutes, Leo must choose one activity to do now.',
    'guided',
    hint='Can Leo fit two 15-minute jobs inside one 15-minute window?',
)
L.one(
    'gp3',
    'Why do families and shoppers have to make choices at the grocery store?',
    ['Money and space are limited', 'Shelves hold endless gold', 'Carts never become full'],
    1,
    'Limited money, shelf space, and time mean people must choose what to buy.',
    'guided',
    hint='Think about what sits inside a family\u2019s budget and pantry.',
)

# Independent (6)
L.one(
    'ip1',
    'Which story is an example of scarcity?',
    ['Two umbrellas for four walkers', 'Ten clean coats for one hiker', 'Plenty of pencils for every desk'],
    1,
    'Having only two umbrellas when four walkers need rain cover shows scarcity.',
    'independent',
)
L.one(
    'ip2',
    'A garden shelf only holds two small flower pots. Pip wants to plant daisies, ferns, AND mint. Why must Pip choose?',
    ['Space on the shelf is scarce', 'Mint grows inside ice cubes', 'Ferns weigh one hundred pounds'],
    1,
    'With space for only two pots, shelf space is scarce so Pip must pick two plants.',
    'independent',
)
L.one(
    'ip3',
    'When water is scarce during a dry summer, what smart choice might a town make?',
    ['Water lawns less often', 'Leave garden hoses running', 'Empty swimming pools daily'],
    1,
    'Using less water on lawns saves a scarce resource for drinking and daily use.',
    'independent',
)
L.one(
    'ip4',
    'Why is time called a scarce resource?',
    ['Each day has limited hours', 'Clocks run backward nightly', 'Sunsets take five full days'],
    1,
    'Every day has only 24 hours, so we must choose how to spend our limited time.',
    'independent',
)
L.one(
    'ip5',
    'Ava wants a 6-dollar notebook and a 5-dollar pen, and she has 6 dollars in her pocket. What must Ava do?',
    ['Choose which item to buy', 'Ask pennies to double fast', 'Take both without paying'],
    1,
    'Six dollars is not enough for both, so Ava must choose one item.',
    'independent',
)
L.one(
    'ip6',
    'Which situation does NOT show scarcity?',
    ['Every student gets a fresh pencil', 'One swing for ten waiting kids', 'Three muffins left for six guests'],
    1,
    'When every student has a pencil, there is enough for everyone, so pencils are not scarce there.',
    'independent',
)

L.written(
    'ae1',
    'Describe a time when there is not enough of a resource—like time, money, or seats—and explain what choice someone has to make because of that scarcity.',
    [
        'Describes a clear situation where a resource (time, money, food, tools, or space) is limited compared to what is wanted.',
        'Explains a sensible choice made because of that limitation.',
    ],
    'Our class had three glue bottles for twelve kids (scarcity). We chose to share one bottle at each table and take turns neatly.',
    'apply',
)
L.written(
    'ext1',
    'Suppose a town park has enough clean water for EITHER filling a tiny splash pad OR watering thirsty young trees during a dry week. Explain how park leaders should choose and why.',
    [
        'Recognizes limited water forces a choice and gives a thoughtful reason (for example, keeping young trees alive so they do not die).',
    ],
    'Water is scarce during a dry week, so park leaders cannot do both. Watering young trees keeps them alive, while children can still play on swings until rain returns.',
    'extension',
)

# Pool A: spot-scarcity (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_A = [
    # 1 SHORT
    ('Four hikers want rain hats, and the camp bin holds only two hats. What is this?',
     'Scarcity', ['Extra supply', 'Endless rain hats'],
     'Only two hats for four hikers means there are not enough, showing scarcity.'),
    # 2 MID
    ('Which story shows scarcity of time?',
     'Ten minutes before school', ['Plenty of free Saturday hours', 'A sunny afternoon with no plans'],
     'Having only ten minutes left forces a choice because time is limited.'),
    # 3 LONG
    ('Six puppies want a nap inside one small sunny basket made for two. What is scarce?',
     'Room inside the basket', ['Warm fur', 'Soft sunny morning grass'],
     'Basket space is scarce because six puppies want room meant for two.'),
    # 4 SHORT
    ('Which situation shows scarcity of money?',
     'Wanting more than cash', ['Having plenty for all toys', 'Finding lost coins inside bags'],
     'Wanting more things than your cash can buy is scarcity of money.'),
    # 5 MID
    ('A bakery has three cherry tarts left while eight people stand in line. What happens?',
     'Tarts are scarce now', ['Tarts multiply', 'Eight trays sit filled up'],
     'Three tarts for eight customers shows scarcity.'),
    # 6 LONG
    ('Which story does NOT show scarcity?',
     'Every camper gets a warm bowl', ['One sled', 'Two spoons for six soup bowls'],
     'When every camper gets a bowl, there is enough for all—not scarcity.'),
    # 7 SHORT
    ('Why are fresh strawberries sometimes scarce in January?',
     'Too cold', ['Too many trucks', 'Berries grow inside ice'],
     'Cold winter weather limits strawberry harvests, making fresh local berries scarce.'),
    # 8 MID
    ('Four kids want to read the ONE copy of a new comic book. What resource is scarce?',
     'The comic book', ['Quiet reading', 'Bright overhead hall lights'],
     'There is only one copy of the book for four readers.'),
    # 9 LONG
    ('When a town faces a long drought with little rain, which resource becomes scarce?',
     'Clean fresh drinking water', ['Dry desert dust', 'Bright midday desert sun'],
     'A drought lowers water supplies, making clean fresh water scarce.'),
    # 10 SHORT
    ('A rack holds two bicycles for five cousins at camp. What is scarce?',
     'Bikes for five riders', ['Dirt paths', 'Tall green oak park trees'],
     'Two bicycles for five riders means bikes are scarce at that moment.'),
    # 11 MID
    ('A craft box has four blue beads, and Maya needs ten for her necklace. What is that?',
     'A bead shortage', ['Plenty of beads', 'Extra strings and bright clasps'],
     'Having four beads when ten are needed shows scarcity.'),
    # 12 LONG
    ('What does the word scarcity always mean in economics?',
     'Not enough for every want', ['Too many coins', 'Free snacks in every basket'],
     'Scarcity means limited resources cannot cover every want at once.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 601)), 1):
    L.one(f'c-scar-{n}', prompt, put(right, wrongs, place), place, why, 'pool:spot-scarcity')

# Pool B: make-a-choice (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_B = [
    # 1 SHORT
    ('Ben has four dollars. A ball costs three dollars and a game costs four dollars. What must Ben do?',
     'Pick one', ['Buy both items', 'Double cash magically'],
     'Four dollars cannot pay for seven dollars of goods, so Ben must pick one.'),
    # 2 MID
    ('There is only one kitchen oven at home, and two dishes need different heat. What must cooks do?',
     'Choose which bakes first', ['Bake both', 'Turn the oven into two boxes'],
     'Limited oven space means choosing an order.'),
    # 3 LONG
    ('Because people cannot buy every single item on store shelves, what must shoppers do?',
     'Choose items they value most', ['Take everything', 'Ask prices to vanish away'],
     'Limited money requires choosing what matters most first.'),
    # 4 SHORT
    ('Only twenty minutes remain before bedtime. Reading and a board game take 20 minutes each. What helps?',
     'Choose one', ['Play all night', 'Skip clock ticks'],
     'Limited bedtime minutes require picking one activity tonight.'),
    # 5 MID
    ('A backpack can safely hold five books, and Sam has nine books on his desk. What must Sam do?',
     'Pick five books now', ['Pack nine', 'Carry twenty heavy stone jars'],
     'Space in the bag is scarce, so Sam chooses which five books to pack.'),
    # 6 LONG
    ('Why does scarcity happen even to a town with plenty of parks?',
     'Land and money stay limited', ['Trees block light', 'Swings vanish on rainy days'],
     'Even well-run towns have limited land, budgets, and staff hours, so choices are needed.'),
    # 7 SHORT
    ('Only three glue sticks remain for six art partners. What is a smart choice?',
     'Share neatly', ['Hide glue sticks', 'Throw paper out fast'],
     'Sharing scarce supplies lets every partner finish art.'),
    # 8 MID
    ('Mia wants dance class AND swim team, and both meet Tuesdays at four. Why must Mia choose?',
     'Time on Tuesday is scarce', ['Pools freeze', 'Dance shoes vanish at four'],
     'Mia cannot be in two places at 4:00, so Tuesday afternoon time is scarce.'),
    # 9 LONG
    ('A school library has budget for ten new books instead of fifty. What should librarians do?',
     'Pick ten books students need', ['Close doors', 'Print money in art class'],
     'Limited money means choosing the most needed books first.'),
    # 10 SHORT
    ('When a fruit bowl holds two peaches for four siblings, what does scarcity require?',
     'Fair choice', ['Endless peaches', 'Ignoring everyone'],
     'Sharing or deciding fairly handles scarce snacks.'),
    # 11 MID
    ('Carlos has eight dollars to spend at a fair. Rides cost four dollars and lunch costs five. What must he do?',
     'Choose ride or lunch', ['Spend eight twice', 'Make five equal four now'],
     'With eight dollars, Carlos cannot afford nine dollars total and must choose.'),
    # 12 LONG
    ('What always follows whenever a resource like money, land, or time is scarce?',
     'People make careful choices', ['Resources double fast', 'Needs disappear before noon'],
     'Scarcity always forces people to make choices about how to use limited resources.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 602)), 1):
    L.one(f'c-cho-{n}', prompt, put(right, wrongs, place), place, why, 'pool:make-a-choice')

# Practice bank: 6 + 6 = 12 (2 SHORT / 2 MID / 2 LONG per half; 2/2/2 slots)
PRAC_A = [
    ('Two chairs sit at a desk for five kids. What is this?',
     'Scarcity', ['Extra seats', 'Endless empty chairs'], 'Too few chairs for five kids is scarcity.'),
    ('Which story shows scarcity?',
     'One pie for ten guests', ['Ten hats', 'Plenty of cups for everyone'], 'One pie for ten people means pie is scarce.'),
    ('Why is money scarce for families?',
     'Families have limited cash', ['Coins melt', 'Banks give endless free cash'], 'Every family has a limited amount of money.'),
    ('During dry summer weeks, what becomes scarce?',
     'Water', ['Sunlight', 'Warm summer air'], 'Low rain makes water scarce.'),
    ('Which resource is scarce if a bus leaves in five minutes?',
     'Time to walk', ['Red paint', 'Heavy steel bus tires'], 'Only five minutes means time is scarce.'),
    ('What does scarcity mean?',
     'Not enough for every want', ['Too many', 'Free snacks in every basket'], 'Scarcity means limited supply for our wants.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 603)), 1):
    L.one(f'play-m1-l06-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:spot-scarcity')

PRAC_B = [
    ('You want two 5-dollar books with five dollars. What must you do?',
     'Pick one', ['Buy both books', 'Double five into ten'], 'Limited cash means picking one book.'),
    ('Two classes need one gym at noon. What must leaders do?',
     'Make a schedule choice', ['Use both', 'Turn one room into three'], 'Limited gym space requires choosing a schedule.'),
    ('Why do shoppers pick some store items and leave others?',
     'Money and space stay limited', ['Carts roll fast', 'Shelves hold zero price tags'], 'Limited money and space force choices.'),
    ('Only one snack remains before dinner. What must you do?',
     'Choose fairly', ['Eat five bowls', 'Make extra snacks appear'], 'Sharing or deciding fairly handles one snack.'),
    ('You have ten minutes before bed to read OR draw. Why choose?',
     'Bedtime minutes are scarce', ['Markers dry', 'Books sleep at night'], 'Ten minutes is limited time, forcing a choice.'),
    ('Whenever resources are scarce, what do people always have to do?',
     'Decide what matters most first', ['Ignore clocks', 'Spend endless cash each day'], 'Scarcity requires deciding priorities and making choices.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 604)), 7):
    L.one(f'play-m1-l06-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:make-a-choice')

L.set_checks('spot-scarcity', 'make-a-choice')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Give a gentle everyday example: "Suppose we have twenty minutes before bedtime and you want to play a board game AND bake muffins. Both take twenty minutes. Why do we have to pick one?"',
        'Explain that scarcity simply means there is not enough of something—like time, money, seats, or supplies—for everything we want right away.',
        'Read Pip\u2019s park story and the worked examples together, helping your child spot what resource is limited and what choice makes sense.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking scarcity only happens when people are very poor or a store runs completely empty.',
            'coachingPrompt': 'Say: Even people with plenty of snacks face scarcity of time, space, or budget—every day has only 24 hours!',
        },
        {
            'misconception': 'Thinking scarcity means "none at all" rather than "not enough for every want."',
            'coachingPrompt': 'Ask: Five cupcakes might sound like a lot, but if ten guests want one right now, are cupcakes scarce? Yes!',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on spotting scarcity and 4 on making choices when resources are limited. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on spotting scarcity and 3 on making choices. Passing is 4 of 5 (80%).',
        'Apply and Extension are reviewed with you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
