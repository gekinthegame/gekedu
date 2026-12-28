"""Grade 1 Social Studies M1-L03 (SS.1.E.1.3): Otter Market Sort: Goods and Services."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    3,
    'Otter Market Sort: Goods and Services',
    'g1.social-studies.e.goods_and_services',
    'SS.1.E.1.3',
    [],
)

L.text(
    'goal',
    'g-world',
    'Welcome to the Meadow & Springs Saturday Market! Pip walks past sunny booths where otters sell ripe berries, warm scarves, '
    'bike repairs, and haircuts. Today you will learn how to tell a good apart from a service. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can tell the difference between examples of goods and examples of services.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Look around the room: spot one thing you can hold in your hand, and think of one job a helper does for people.',
    ],
)
L.word('g-word1', 'Good', 'An item you can touch, hold, carry, wear, eat, or use—such as an apple, a book, or a winter coat.')
L.word('g-word2', 'Service', 'Helpful work or an action that one person does for another—such as cutting hair, fixing a flat tire, or teaching a class.')

L.text('teach', 't-head', 'Goods vs. Services')
L.text(
    'teach',
    't-1',
    '1. When people visit a market or town, they pay for two different kinds of things: goods and services.',
)
L.text(
    'teach',
    't-2',
    '2. A good is a physical object made or grown for people to buy and take home. You can hold a good in your hands, put it in a bag, or eat it. Examples: bananas, shoes, storybooks, backpacks, soap, and wooden blocks.',
)
L.text(
    'teach',
    't-3',
    '3. A service is helpful work someone does for you. You cannot wrap a haircut or a bus ride inside a shopping bag and set it on a shelf—it is an action! Examples: a dentist checking teeth, a barber cutting hair, a bus driver driving riders, and a mechanic fixing brakes.',
)
L.text(
    'teach',
    't-4',
    '4. Watch carefully! Some jobs use goods to perform a service. A baker sells loaves of bread (goods), while a dog groomer washes a muddy puppy (service). Ask yourself: "Am I taking home an object, or is someone doing helpful work for me?"',
)

L.text('worked', 'w1-intro', 'Worked Example 1: At Booth A, Pip buys a jar of honey. At Booth B, a helper tightens the loose bell on Pip\u2019s scooter. Which is the good and which is the service?')
L.step('w1-s1', 'Pip can hold the jar of honey and carry it home. A jar of honey is a good.')
L.step('w1-s2', 'Tightening the bell is helpful work done by the repair helper. Fixing the scooter is a service.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which choice is a service: a pair of rain boots, a haircut, or a bag of red apples?')
L.step('w2-s1', 'You can touch and carry rain boots and red apples, so both are goods.')
L.step('w2-s2', 'A haircut is work a barber does for you. A haircut is the service.')

# Guided (3)
L.one(
    'gp1',
    'At the market, Pip picks something to carry home in a basket and eat later. Which choice is a good?',
    ['A warm loaf of bread', 'Sweeping a muddy porch', 'Teaching a swim lesson'],
    1,
    'You can hold and eat a loaf of bread, so bread is a good.',
    'guided',
    hint='Pick the item you can carry home in a basket.',
)
L.one(
    'gp2',
    'A dentist checks Sam\u2019s teeth and brushes away plaque. Which choice names a service?',
    ['A new green toothbrush', 'Checking and cleaning teeth', 'A small tube of mint paste'],
    2,
    'Checking and cleaning teeth is helpful work someone does for you, so it is a service.',
    'guided',
    hint='Look for the action a helper does rather than an object.',
)
L.one(
    'gp3',
    'How can you tell that a piano lesson is a service and not a good?',
    ['It is work done to teach you', 'It fits inside a lunch box', 'It grows on a tall orchard tree'],
    1,
    'A piano lesson is teaching work someone does for you, not an object you carry away.',
    'guided',
    hint='Ask whether a lesson is a physical object or helpful work.',
)

# Independent (6)
L.one(
    'ip1',
    'Which choice at a farm stand is an example of a good?',
    ['A basket of fresh strawberries', 'Pruning tall orchard branches', 'Driving crates to a town store'],
    1,
    'Fresh strawberries are physical objects you can hold and eat, so they are goods.',
    'independent',
)
L.one(
    'ip2',
    'Which choice shows someone providing a service?',
    ['A plumber fixing a leaky sink', 'A shiny brass faucet in a box', 'A roll of blue paper towels'],
    1,
    'Fixing a leaky sink is helpful repair work done for someone, which is a service.',
    'independent',
)
L.one(
    'ip3',
    'Maya pays for a bus ride across town. Why is a bus ride a service?',
    ['A driver moves riders safely', 'A bus ticket tastes very sweet', 'A bus fits inside a pocket'],
    1,
    'Driving riders where they need to go is helpful work, so a bus ride is a service.',
    'independent',
)
L.one(
    'ip4',
    'Which item from a school book fair is a good?',
    ['A hardcover picture book', 'Reading stories to first grade', 'Sorting shelves after school'],
    1,
    'A picture book is an object you can hold and take home, so it is a good.',
    'independent',
)
L.one(
    'ip5',
    'Which pair lists ONE good first and ONE service second?',
    ['Winter mittens; shoveling snow', 'Washing dishes; sweeping dust', 'Paintbrushes; fresh pencils'],
    1,
    'Winter mittens are an object (good), and shoveling snow is helpful work (service).',
    'independent',
)
L.one(
    'ip6',
    'A vet checks a kitten\u2019s heartbeat and gives a checkup. Is the checkup a good or a service, and why?',
    ['A service: care done for pets', 'A good: food baked in pans', 'A good: toys kept in boxes'],
    1,
    'A medical checkup is care and work done by the vet, so it is a service.',
    'independent',
)

L.written(
    'ae1',
    'Think of a trip to town. Name one good a family might buy and one service a family might pay for. Explain how you know which is the good and which is the service.',
    [
        'Names a real tangible item as a good (e.g., apples, shoes, soap, book).',
        'Names a real helpful action/work as a service (e.g., haircut, car wash, mail delivery, checkup).',
        'Explains that a good can be touched/held/taken home, while a service is work someone does for you.',
    ],
    'Our family bought a carton of milk (a good) because we can carry it home and drink it. We also paid for a car wash (a service) because workers scrubbed the car for us.',
    'apply',
)
L.written(
    'ext1',
    'Pick one worker—such as a barber, baker, or bike mechanic. Name one service that worker does OR one good they sell, and explain your choice.',
    [
        'Names a worker accurately and correctly identifies a good or a service connected to that job.',
    ],
    'A bike mechanic provides a service by fixing broken bike chains and pumping flat tires so children can ride safely.',
    'extension',
)

# Pool A: spot-goods (12 items, 4/4/4)
POOL_A = [
    ('Which choice is an example of a good you can buy at a store?',
     'Warm cozy winter wool socks', ['Trimming bushes', 'Driving parcel trucks'],
     'Wool socks are physical items you can hold and wear, so they are a good.'),
    ('At a garden booth, which choice is a good?',
     'Three red tomatoes', ['Watering beans', 'Testing dark garden soil beds'],
     'Tomatoes are physical produce you can carry home and eat, so they are goods.'),
    ('Which choice names a good used at school?',
     'Twelve pencils', ['Teaching first grade', 'Mopping spilled juice'],
     'Pencils are physical supplies you can hold and use, so they are goods.'),
    ('Which choice is a good made for eating?',
     'A fresh blueberry muffin', ['Baking bread', 'Delivering mail daily'],
     'A blueberry muffin is food you hold and eat, so it is a good.'),
    ('Which item at a pet shop is a good?',
     'A bright red leather collar', ['Bathing pups', 'Trimming puppy claws'],
     'A dog collar is an object you can buy and take home, so it is a good.'),
    ('Which choice is a good you can put in a backpack?',
     'A water bottle', ['Walking dogs', 'Guiding bright art museum tours'],
     'A water bottle is a physical object you can carry, so it is a good.'),
    ('At a hardware shop, which choice is a good?',
     'A steel hammer', ['Fixing porch doors', 'Painting white fences'],
     'A hammer is a tool you can hold and carry, so it is a good.'),
    ('Why is a winter coat called a good?',
     'You wear it home', ['People wave', 'Drivers steer big town buses'],
     'A winter coat is a physical item you can touch, buy, and wear.'),
    ('Which choice at a toy shop is a good?',
     'Wooden train sets', ['Gift wrap', 'Mending torn paper kites'],
     'A wooden train set is an item you take home and play with, so it is a good.'),
    ('Which pair names ONLY goods?',
     'Bananas and canvas running shoes', ['Bus rides', 'Checkups and drum lessons'],
     'Both bananas and sneakers are physical things you can hold or carry.'),
    ('Which choice from a music shop is a good?',
     'A wooden recorder', ['Tuning string instruments', 'Teaching band songs'],
     'A wooden recorder is an instrument you hold and take home, so it is a good.'),
    ('At an ice cream stand, which choice is a good?',
     'Cold ice cones', ['Sweeping steps', 'Washing big steel ice scoops'],
     'An ice cream cone is food you hold and eat, so it is a good.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 301)), 1):
    L.one(f'c-good-{n}', prompt, put(right, wrongs, place), place, why, 'pool:spot-goods')

# Pool B: spot-services (12 items, 4/4/4)
POOL_B = [
    ('Which choice is an example of a service someone does for you?',
     'Cutting hair', ['A shiny hair comb', 'A rose shampoo bottle'],
     'Cutting hair is helpful work a barber or stylist does for you, so it is a service.'),
    ('At a bike shop, which choice is a service?',
     'Patching flat bike tires', ['Helmet box', 'A brass bike bell'],
     'Fixing a flat tire is repair work done for the rider, so it is a service.'),
    ('Which choice names a community service?',
     'Mailing packages', ['Crisp paper envelopes', 'Sheets of flag stamps'],
     'Mailing and delivering packages is work carried out by postal workers, so it is a service.'),
    ('At a health clinic, which choice is a service?',
     'Checking a child\u2019s steady heartbeat', ['Bandage box', 'Small gauze bandage roll'],
     'Checking a heartbeat is care work done by a nurse or doctor (a service).'),
    ('Why is washing a neighbor\u2019s muddy car a service?',
     'It is helpful work done', ['In a jar', 'It grows inside warm garden soil'],
     'Washing a car is helpful action/work performed for someone, not a take-home object.'),
    ('Which choice shows a service at a pet clinic?',
     'Brushing a dog\u2019s long fur', ['Rubber bone', 'A bag of dry kibble'],
     'Brushing a dog\u2019s fur is grooming work done for the pet owner, so it is a service.'),
    ('Which helper is providing a service?',
     'A teacher explaining math', ['A stack of fresh notebooks', 'A big box of wax crayons'],
     'A teacher instructing students is doing helpful work (a service).'),
    ('Which choice names a service at a restaurant?',
     'Serving warm meals', ['Soup bowl', 'A shiny wooden salad fork'],
     'Cooking and serving food to guests is helpful work (a service).'),
    ('Which pair names ONLY services?',
     'Mowing lawns and fixing sinks', ['Milk cartons and wool hats', 'Red apples and soft pillows'],
     'Mowing grass and fixing sinks are both actions people do for others (services).'),
    ('Which choice shows a service done by a librarian?',
     'Finding history books', ['Owl marker', 'A tall bird picture atlas'],
     'Helping people find books is a helpful service.'),
    ('A cobbler stitches a loose sole back onto a boot. What is this work?',
     'A helpful service', ['A sweet fruit', 'A silver coin'],
     'Repairing a worn boot is helpful work done for the owner, so it is a service.'),
    ('Which choice is a service at a swim center?',
     'Teaching strokes', ['Goggles', 'Striped beach bath towels'],
     'Teaching swimming is helpful instruction done by a coach, so it is a service.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 302)), 1):
    L.one(f'c-serv-{n}', prompt, put(right, wrongs, place), place, why, 'pool:spot-services')

# Practice bank: 6 + 6 = 12 (2/2/2 per half)
PRAC_A = [
    ('Which choice is a good?',
     'A crisp red apple', ['Sweeping floors', 'Washing dusty red school buses'],
     'An apple is food you hold and eat, so it is a good.'),
    ('Which item at a store is a good?',
     'A coat', ['Cutting wet hair', 'Fixing bike brakes'],
     'A coat is clothing you can carry and wear (a good).'),
    ('Which choice can you hold as a good?',
     'A thick picture book', ['Driving school buses', 'Teaching swim class'],
     'A picture book is a physical object you can hold and read (a good).'),
    ('Which market item is a good?',
     'Warm bread', ['Baking soft dough', 'Mowing front grass'],
     'Warm bread is food you buy and take home (a good).'),
    ('Which choice is a school good?',
     'Blue wax crayons', ['Reading aloud now', 'Checking bright eyes'],
     'Blue crayons are supplies you hold and color with (goods).'),
    ('Which pet-shop choice is a good?',
     'A rubber chew toy', ['Bathing wet pups', 'Trimming long fur'],
     'A chew toy is an object you buy and carry home (a good).'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 303)), 1):
    L.one(f'play-m1-l03-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:spot-goods')

PRAC_B = [
    ('Which choice is a service?',
     'Haircuts', ['A ripe banana', 'A bright red sneaker'],
     'A haircut is helpful work a barber does for you (a service).'),
    ('Which choice shows someone doing a service?',
     'Fixing broken bike chains', ['A steel bike bell', 'A red bike helmet'],
     'Fixing a bike is repair work done for someone (a service).'),
    ('Which choice is a community service?',
     'Delivering mail', ['Paper stamps', 'Brass mailboxes'],
     'Delivering mail is helpful work done by mail carriers (a service).'),
    ('Which choice at a clinic is a service?',
     'Checking kids\u2019 teeth', ['A blue toothbrush', 'A bandage carton'],
     'Checking teeth is care work done by a dentist (a service).'),
    ('Which choice names a service?',
     'Math help', ['Notebook paper', 'Yellow wood rulers'],
     'Math help from a teacher is an instruction service.'),
    ('Which yard job is a service?',
     'Raking fall leaves', ['Leaf rake', 'A large brown yard bag'],
     'Raking leaves is helpful work done for someone (a service).'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 304)), 7):
    L.one(f'play-m1-l03-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:spot-services')

L.set_checks('spot-goods', 'spot-services')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Gather two real household objects (such as an apple and a pencil) and name two helpful jobs (such as cutting hair or washing a car).',
        'Ask: "Which ones can we hold in a bag, and which ones are helpful actions people do for us?"',
        'Read Pip\u2019s market story and the two worked examples together. Remind your child that a good is a thing you can touch and take home, while a service is helpful work done for you.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Calling a baker or haircut a "good" because you get something pleasant at the end.',
            'coachingPrompt': 'Ask: Can you put the baker\u2019s work or the cutting action inside a grocery bag? No—the bread is a good, while cutting hair or fixing a bike is a service.',
        },
        {
            'misconception': 'Confusing the tool (like a rake or toothbrush) with the service (raking leaves or brushing teeth).',
            'coachingPrompt': 'Ask: Are we talking about the tool you can hold, or the action someone does with it?',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on spotting goods and 4 on spotting services. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on spotting goods and 3 on spotting services. Passing is 4 of 5 (80%).',
        'Apply and Extension are reviewed with you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
