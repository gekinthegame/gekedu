"""Grade 1 Social Studies M1-L01 (SS.1.CG.1.1): Pip's Meadow Rules: Why We Have Rules and Laws."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    1,
    "Pip's Meadow Rules: Why We Have Rules and Laws",
    'g1.social-studies.cg.rules_and_laws_purpose',
    'SS.1.CG.1.1',
    [],
)

L.text(
    'goal',
    'g-world',
    'Pip the river otter helps run Meadow & Springs Park. Every morning, hikers, swimmers, and families visit the park. '
    'Pip uses rules at home and in the park, and the town uses laws on the roads. You do not need any game for this lesson. '
    'Everything you need is right on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can explain why families, schools, and communities have rules and laws, and tell the difference between a rule and a law.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Think of one rule you follow at home and one law you see on a street.',
    ],
)
L.word('g-word1', 'Rule', 'A direction made by a family, school, or group to keep a home, classroom, or game safe and fair.')
L.word('g-word2', 'Law', 'An official rule made by community or government leaders that everyone in a town, state, or country must follow.')
L.word('g-word3', 'Community', 'A town, city, or neighborhood where people live, work, and share places together.')

L.text('teach', 't-head', 'Rules and Laws in Daily Life')
L.text(
    'teach',
    't-1',
    '1. Rules and laws tell us what we should or should not do. They help people stay safe, treat others fairly, and get things done calmly.',
)
L.text(
    'teach',
    't-2',
    '2. Rules are made for smaller places like your home, a classroom, a library, or a park trail. '
    'Parents make home rules, like putting toys away before bed. Teachers and principals make school rules, like walking inside the hall.',
)
L.text(
    'teach',
    't-3',
    '3. Laws are made by government leaders for everyone in a whole town, state, or country. '
    'Stopping at a red traffic light, wearing a seat belt in a car, and not littering in a public river are laws.',
)
L.text(
    'teach',
    't-4',
    '4. How are a rule and a law different? A rule applies to one family, class, or group, and parents or teachers check it. '
    'A law applies to every person in the community, and town or state leaders make it for everyone to obey.',
)
L.text(
    'teach',
    't-5',
    '5. Both rules and laws help daily life run smoothly. Without them, bikes could crash, hallways could jam, and nobody would know whose turn came next.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: Pip says, "Walk on the wet wooden dock by the spring." Is this a rule or a law, and why does it help?')
L.step('w1-s1', 'First check who made it and where it works: Pip made it for visitors on the park dock, not for every street in town.')
L.step('w1-s2', 'Because it is for one park group, it is a rule. It helps by keeping feet from slipping on wet wood.')

L.text('worked', 'w2-intro', 'Worked Example 2: A sign on the road outside the park says cars must stop at the crosswalk when people walk across. Is this a rule or a law, and why?')
L.step('w2-s1', 'This direction applies to every driver in the whole town, and community leaders wrote it.')
L.step('w2-s2', 'That makes it a law. Its job is to keep walkers safe when they cross the street.')

# Worksheet guided (3)
L.one(
    'gp1',
    'At Meadow School, students raise a hand before speaking during story time. Why does this classroom direction help?',
    ['It lets one voice be heard clearly', 'It makes reading books slower', 'It hides the pages from view'],
    1,
    'Raising a hand lets one speaker talk at a time so everyone hears the story.',
    'guided',
    hint='Think about what happens when ten people talk at once.',
)
L.one(
    'gp2',
    'Every driver in town must stop at a red traffic light. What kind of direction is stopping at a red light?',
    ['A private family chore', 'A community law for all', 'A playground tag game'],
    2,
    'Traffic lights apply to every driver in the community, so stopping on red is a law.',
    'guided',
    hint='Does this direction apply only to one house, or to everyone in town?',
)
L.one(
    'gp3',
    'Mia makes a bedtime chart for her younger brother: brush teeth, put on pajamas, then read one book. Who follows this?',
    ['Only judges in court', 'Only her family at home', 'Every driver on the highway'],
    2,
    'A bedtime chart is a home direction made just for one family.',
    'guided',
    hint='Look at where the chart is used.',
)

# Worksheet independent (6)
L.one(
    'ip1',
    'Why does a library ask visitors to use quiet voices near the reading tables?',
    ['So readers can focus calmly', 'So shelves hold fewer books', 'So lights stay turned off'],
    1,
    'Using quiet voices keeps the room calm so people reading can focus.',
    'independent',
)
L.one(
    'ip2',
    'Which choice is an example of a community law rather than a home rule?',
    ['Hanging up your damp coat', 'Buckling a car seat belt', 'Sharing crayons with a sister'],
    2,
    'Wearing a seat belt in a moving car is a law made by government leaders for everyone.',
    'independent',
)
L.one(
    'ip3',
    'How is a school rule different from a state law?',
    ['A school rule works on school grounds', 'A school rule changes speed limits', 'A school rule is voted by Congress'],
    1,
    'A school rule guides students and staff at school, while a state law applies across the state.',
    'independent',
)
L.one(
    'ip4',
    'On the hiking trail, Pip sets a sign: "Take turns crossing the narrow footbridge." Why did Pip make that rule?',
    ['To keep hikers safe and fair', 'To block the bridge all day', 'To make hikers run faster'],
    1,
    'Taking turns on a narrow bridge prevents crowding so everyone crosses safely and fairly.',
    'independent',
)
L.one(
    'ip5',
    'A town passes a rule that all bike riders must wear a helmet on city paths. Who must follow a town law?',
    ['Only park otters', 'Every person in town', 'Only teachers at noon'],
    2,
    'A town law applies to every person in the community, not just one class or family.',
    'independent',
)
L.one(
    'ip6',
    'Dad says, "Wash your muddy hands before sitting at the dinner table." Why is this a rule and not a law?',
    ['It is only for one family', 'It is written on street signs', 'It controls city train tracks'],
    1,
    'Washing hands before dinner is set by a parent for one family at home, so it is a rule.',
    'independent',
)

L.written(
    'ae1',
    'Tell a grown-up one rule you follow at home or school and one law people follow in your community. '
    'Explain how each one helps daily life, and tell how a rule and a law are different. On paper, write or draw your examples.',
    [
        'Names one real home or school rule and tells how it helps (safety, fairness, or order).',
        'Names one real community law and tells how it helps people in town.',
        'States clearly that rules guide a home/school/group while laws are made by government leaders for everyone in a community.',
    ],
    'My home rule is putting toys off the stairs so nobody trips. A community law is stopping at a red light so cars do not crash. A rule is just for my home, and a law is for everyone in town.',
    'apply',
)
L.written(
    'ext1',
    'Imagine Pip opens a brand-new nature camp. Write one new safety rule and one new fairness rule for campers, and tell how each helps.',
    [
        'Writes one sensible safety rule with a clear reason.',
        'Writes one sensible fairness rule with a clear reason.',
    ],
    'Safety rule: Keep hands inside the canoe so nobody tips over. Fairness rule: Everyone gets five minutes with the magnifying glass.',
    'extension',
)

# Pool A: purpose-in-life (12 items, 4/4/4 balanced)
POOL_A = [
    ('Why do buses ask riders to stay seated while the bus is moving?',
     'To prevent falls', ['To darken car side glass', 'To chill tires'],
     'Staying seated keeps riders from falling when the bus stops or turns.'),
    ('Why does a soccer coach ask players not to push during a game?',
     'Safe fair play', ['Shorter green turf', 'Hidden field cones'],
     'No pushing keeps players from getting hurt and keeps the game fair.'),
    ('Why does a town put crosswalk lines and walk signs by a busy street?',
     'Safer street crossing', ['Bright stripes', 'Slow white summer clouds'],
     'Crosswalks and walk signs show drivers when to stop so walkers cross safely.'),
    ('Why do family kitchens often have a rule to turn pot handles away from the edge?',
     'Stop hot spills and burns', ['Hide small soup spoons', 'Cool warm bowls fast'],
     'Turning pot handles inward keeps people from bumping hot pots off the stove.'),
    ('Why does a classroom line up quietly when moving to the music room?',
     'Calm walking', ['Lost music books', 'Locked room doors'],
     'Walking in a calm line prevents bumping and helps other classes keep learning.'),
    ('Why does a city law say drivers must yield when an ambulance flashes its lights?',
     'Clear road for emergency help', ['Park red trucks', 'Quiet gray owls in oak tree tops'],
     'Pulling over lets emergency helpers reach sick or hurt people quickly.'),
    ('Why does a swimming pool post a sign saying "No running on the deck"?',
     'Prevent wet deck slips', ['Keep lawns cut', 'Warm cold pool step ladders'],
     'Running on wet concrete causes slips and falls, so walking keeps swimmers safe.'),
    ('Why does a shared block table have a rule to return blocks to the bin?',
     'Keep pieces ready', ['Turn oak into soft clay', 'Shrink tall study desks'],
     'Putting blocks back keeps the room tidy and ready for the next builder.'),
    ('Why does a city make a law against dumping trash into parks and creeks?',
     'Keep shared water clean', ['Fill bins', 'Turn green fields bright gold'],
     'Anti-litter laws protect clean water, animals, and shared parks for everyone.'),
    ('Why do parents ask children to look both ways before stepping into a driveway?',
     'Check for moving cars', ['Count daytime stars', 'Tie boots cleanly'],
     'Looking both ways lets you check for moving cars before stepping onto pavement.'),
    ('Why does a board game set a rule that players roll the dice once per turn?',
     'Give players equal turns', ['Hide dice under rugs', 'Fold boards at noon'],
     'One roll per turn ensures no player skips ahead unfairly.'),
    ('Why do schools practice fire drills carefully in straight, quiet lines?',
     'Exit fast and hear adults', ['Hang coats', 'Race past open school yard gates'],
     'Quiet lines let teachers hear instructions and get every student outside safely.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 101)), 1):
    L.one(f'c-pur-{n}', prompt, put(right, wrongs, place), place, why, 'pool:purpose-in-life')

# Pool B: rules-vs-laws (12 items, 4/4/4 balanced, varied option sets)
POOL_B = [
    ('A parent says, "Put your bike in the shed before dark." What kind of direction is this?',
     'Home rule', ['A state fee', 'A town road law'],
     'A parent sets a home rule for family members, not a law for the whole community.'),
    ('Government leaders pass a measure saying drivers cannot pass a stopped school bus. What is this?',
     'A community law for all', ['A board game turn rule', 'A small kitchen chore'],
     'Stopping for a school bus is made by government leaders for every driver in the community.'),
    ('What makes a town law different from a classroom rule?',
     'Laws guide the whole community', ['Laws stay inside one wooden desk', 'Laws are set by recess teams'],
     'Laws apply to everyone across a community, while classroom rules guide one class.'),
    ('Who usually creates and checks a school hallway rule like "Walk on the right side"?',
     'School staff', ['Federal appeals judges', 'City bus mechanics'],
     'School leaders and teachers make and guide school hallway rules.'),
    ('Which choice is a rule made for one small group rather than a law for everyone?',
     'Feed class fish daily', ['Stop at red traffic lights', 'Keep dogs leashed on streets'],
     'Feeding a class pet is a classroom rule, while traffic stops and street leash rules are laws.'),
    ('Who makes the laws that people in a city or state must follow?',
     'Elected government leaders', ['One student', 'Two close class friends'],
     'Government leaders make laws for towns, states, and countries.'),
    ('A neighborhood club agrees to pick up sports balls after Saturday games. What is this agreement?',
     'A shared club rule', ['A road fee', 'A state highway road code'],
     'An agreement made by club members for their own games is a group rule.'),
    ('Which choice describes a law that protects everyone using town streets?',
     'Obey posted road speeds', ['Hang damp coats', 'Pick blue pads'],
     'Speed limits are community laws made to keep all road users safe.'),
    ('How can you tell that "No chewing gum in music class" is a rule and not a law?',
     'It guides music class only', ['Governs buses', 'State lawmakers vote'],
     'Because it applies only inside music class, it is a rule rather than a community law.'),
    ('When city leaders make a new law for crosswalks, who must follow it?',
     'Everyone driving in city towns', ['One family', 'One school art club'],
     'A city law applies to everyone in that city, not only one family or club.'),
    ('Which pair matches a place with a direction that belongs ONLY to that place?',
     'Bedroom: make beds early', ['Kitchen: pass laws', 'Playroom: write city speed limits'],
     'Making your bed early is a family home rule that belongs to a bedroom.'),
    ('Why do communities need both family rules AND public laws?',
     'Each guides different places', ['Rules replace every street sign', 'Laws set dinner table seats'],
     'Rules guide homes and schools, while laws guide shared streets and community places.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 102)), 1):
    L.one(f'c-rvl-{n}', prompt, put(right, wrongs, place), place, why, 'pool:rules-vs-laws')

# Practice bank: 6 + 6 = 12 (2/2/2 per half)
PRAC_A = [
    ('Why do classrooms have a rule to keep backpacks out of the walking aisle?',
     'So nobody trips and falls', ['So zippers turn bright gold', 'So pencils grow taller fast'],
     'Clear walking aisles stop students from tripping over bags.'),
    ('Why does a town put a fence around a deep water pond beside a playground?',
     'To keep children safely out', ['To block sunshine from trees', 'To hide ducks in tall grass'],
     'A fence keeps playing children from accidentally falling into deep water.'),
    ('Why do teammates shake hands and follow game scores honestly?',
     'To keep games fair for all', ['To shorten the sunny afternoon', 'To lose balls under benches'],
     'Following honest rules keeps games fair and respectful for everyone.'),
    ('Why do drivers slow down near a school zone with flashing yellow lights?',
     'Children are walking near streets', ['Clouds are moving very slowly', 'Trees need extra rain today'],
     'Flashing school-zone lights warn drivers to slow down where children cross.'),
    ('Why does a home rule say "Ask before using someone else\u2019s tablet"?',
     'To care for shared belongings', ['To break screens on purpose', 'To hide chargers in drawers'],
     'Asking first respects the other person and keeps shared tools safe.'),
    ('Why does a park post "Keep pets on a leash" along busy walking trails?',
     'To keep people and pets safe', ['To teach frogs to jump higher', 'To make grass stop growing'],
     'Leashes keep pets from running into bikes or scaring hikers on shared trails.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 103)), 1):
    L.one(f'play-m1-l01-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:purpose-in-life')

PRAC_B = [
    ('Mom says, "Hang your wet swimsuit on the porch hook." What is this?',
     'A home rule', ['A state law', 'A town court'],
     'A parent\u2019s direction for family chores at home is a rule.'),
    ('State leaders pass a rule saying drivers must stop for emergency sirens. What is this?',
     'A community law', ['A bedroom chore', 'A board game'],
     'Traffic directions passed by state leaders for everyone are laws.'),
    ('Who sets a rule like "Put library books back on the cart"?',
     'School or library staff', ['Highway patrol officers', 'City council mayors'],
     'Teachers and librarians set rules for their library room.'),
    ('Who must follow a community law about not blocking fire hydrants?',
     'Every driver in town', ['Only first-grade readers', 'Only one family dog'],
     'Community laws about safety hydrants apply to every driver in town.'),
    ('Which example is a law rather than a family rule?',
     'Stop at red traffic signals', ['Brush teeth after breakfast', 'Feed the pet turtle first'],
     'Stopping at red traffic signals is a law for all drivers.'),
    ('How is a law different from a rule?',
     'Government leaders make laws', ['Parents make laws for meals', 'Games make laws for tags'],
     'Laws are made by government leaders for the whole community, while rules guide families or groups.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 104)), 7):
    L.one(f'play-m1-l01-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:rules-vs-laws')

L.set_checks('purpose-in-life', 'rules-vs-laws')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Start by talking about two rules in your own home (such as putting shoes away or taking turns) and ask why each one helps the household.',
        'Next, look outside or think of a street you travel together: point out a traffic sign, crosswalk, or seat-belt rule and explain that rules made for everyone in town are called laws.',
        'Read Pip\u2019s story and the two worked examples aloud together, checking that your child can explain both how a rule helps and why a rule differs from a law.',
        'On the Apply question, listen to your child\u2019s spoken explanation before they write or while you help write their words.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking a rule and a law are identical, or that parents pass laws.',
            'coachingPrompt': 'Ask: Does this direction apply just to our home or school, or to every person in the whole town? Homes and schools have rules; communities have laws.',
        },
        {
            'misconception': 'Thinking rules exist only to say "no" or spoil fun.',
            'coachingPrompt': 'Ask: What good thing happens because of this rule? Notice how rules keep people safe, fair, and calm.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on the purpose of rules and laws in daily life, and 4 on telling rules from laws. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on daily purpose and 3 on rules vs. laws. Passing is 4 of 5 (80%).',
        'Your child\u2019s spoken/written Apply answer and the mission checklist below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Rules and laws talk (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Ideas to talk through again',
        'steps': [
            'Ask your child to name one rule from home or school and tell how it helps daily life.',
            'Ask your child to name one law in the community and tell who it protects or helps.',
            'Ask: How is your home rule different from a community law?',
            'Mark the first try, review anything marked almost or not yet, and repeat on a later day if needed.',
        ],
        'checklist': [
            {
                'skill': 'Home or school rule',
                'lookFor': 'Names a concrete rule and states clearly how it keeps people safe, fair, or organized.',
            },
            {
                'skill': 'Community law',
                'lookFor': 'Names a real community law (such as stopping on red or wearing seat belts) and explains how it helps everyone.',
            },
            {
                'skill': 'Rule vs. law',
                'lookFor': 'Explains that a rule guides one family, class, or group, while a law is made by community leaders for everyone.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
