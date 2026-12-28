"""Grade 1 Social Studies M1-L04 (SS.1.E.1.1): Coins at the Spring: How Money Exchanges Goods and Services."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    4,
    'Coins at the Spring: How Money Exchanges Goods and Services',
    'g1.social-studies.e.money_exchanges_goods_services',
    'SS.1.E.1.1',
    ['SS.1.E.1.3'],
)

L.text(
    'goal',
    'g-world',
    'Pip runs a little market cart by the spring. Yesterday, an owl tried to trade three shiny pebbles for a hat, '
    'and a turtle brought coins instead. Today you will learn how people use money to exchange goods and services. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize that people use money to trade for goods and services.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Remember from Lesson 3: goods are things you hold or eat; services are helpful work done for you.',
    ],
)
L.word('g-word1', 'Money', 'Coins, paper bills, or payment cards that people agree to use when buying goods and services.')
L.word('g-word2', 'Exchange', 'Trading one thing for another—such as paying money to get a good or a service.')

L.text('teach', 't-head', 'How Money Works in an Exchange')
L.text(
    'teach',
    't-1',
    '1. Long ago, people often swapped one item for another—like trading a basket of fish for a clay pot. That is called barter, and it only works if both people happen to want what the other brought.',
)
L.text(
    'teach',
    't-2',
    '2. Money makes trading much easier. Everyone in a community agrees that coins and dollar bills have value, so sellers accept money from any buyer.',
)
L.text(
    'teach',
    't-3',
    '3. In a money exchange, money goes one way and a good or service goes the other way. You pay two dollars (money) and receive a loaf of bread (a good), or you pay ten dollars (money) and receive a haircut (a service).',
)
L.text(
    'teach',
    't-4',
    '4. Not every time you get something is a money exchange. Borrowing a library book for free, trading two stickers with a friend, or getting a birthday gift from Grandma does not use money.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: Sam hands five dollars to a cashier and takes home a bright blue kite. How was money used?')
L.step('w1-s1', 'Sam gave money (five dollars) to the shop.')
L.step('w1-s2', 'In exchange, Sam received a good (the blue kite). Money made the purchase work.')

L.text('worked', 'w2-intro', 'Worked Example 2: Which story shows money exchanged for a service: Leo borrows a book from a friend, Ava pays coins for a car wash, or Mia trades two apples for a pear?')
L.step('w2-s1', 'Borrowing a book and trading apples for a pear use NO money.')
L.step('w2-s2', 'Ava gives coins (money) and receives a car wash (a service). That is a money exchange.')

# Guided (3)
L.one(
    'gp1',
    'Which story shows money being exchanged for a good?',
    ['Noah pays coins for berries', 'Noah lends Tim a red pencil', 'Noah shares grapes with friends'],
    1,
    'Noah gives coins (money) and receives berries (a good) in return.',
    'guided',
    hint='Pick the story where someone pays coins or bills.',
)
L.one(
    'gp2',
    'Elena hands a bus driver two dollars for her ride to town. What did Elena get in exchange for her money?',
    ['A bus ride service', 'A silver steering wheel', 'A stack of new tires'],
    1,
    'Elena paid money and received a bus ride (a service).',
    'guided',
    hint='What helpful action did Elena receive from the driver?',
)
L.one(
    'gp3',
    'Why do shops ask for money instead of shiny rocks or seashells?',
    ['Everyone agrees on money value', 'Money melts in warm sun', 'Seashells weigh more than trucks'],
    1,
    'Everyone agrees that coins and bills have value, making trades easy anywhere.',
    'guided',
    hint='Think about what a seller needs to buy groceries later.',
)

# Independent (6)
L.one(
    'ip1',
    'Which story shows money used to pay for a service?',
    ['Rosa pays ten dollars for a haircut', 'Rosa trades marbles for red stickers', 'Rosa picks wild berries near home'],
    1,
    'Rosa gives money (ten dollars) and receives a haircut (a service).',
    'independent',
)
L.one(
    'ip2',
    'Ben buys a new storybook at the bookshop. What two things change hands?',
    ['Money and a storybook', 'A pencil and a free hug', 'A library card and chalk'],
    1,
    'Ben gives money to the shop and receives the storybook (a good) in exchange.',
    'independent',
)
L.one(
    'ip3',
    'Which situation does NOT use money in an exchange?',
    ['Borrowing books at a free library', 'Buying cold milk at a market', 'Paying a barber to trim hair'],
    1,
    'Borrowing from a public library is free, so no money is exchanged.',
    'independent',
)
L.one(
    'ip4',
    'Why is money easier than trading apples for shoes at every store?',
    ['Any store accepts money cleanly', 'Shoes turn into apples nightly', 'Apples fit inside coin slots'],
    1,
    'A shoe store might not want apples, but every store accepts money.',
    'independent',
)
L.one(
    'ip5',
    'Pip pays a repair shop four dollars to tighten a squeaky wagon wheel. What did Pip exchange money for?',
    ['A repair service', 'A wooden wagon bed', 'A paper receipt only'],
    1,
    'Pip paid money for the repair work on the wheel, which is a service.',
    'independent',
)
L.one(
    'ip6',
    'At the Saturday market, Mia swaps two comic books with Sam for one puzzle. Why is this NOT a money exchange?',
    ['No coins or bills changed hands', 'Comics are heavier than puzzles', 'Sam put puzzles in a blue bag'],
    1,
    'Swapping items directly without paying coins or bills is barter, not a money exchange.',
    'independent',
)

L.written(
    'ae1',
    'Tell a grown-up about a time someone in a story (or your family) used money to get a good, and a time money was used to get a service. Name what was given and what was received each time.',
    [
        'Gives one clear example of paying money for a good (naming money given and item received).',
        'Gives one clear example of paying money for a service (naming money given and work/action received).',
    ],
    'We gave three dollars to buy a bag of oranges (a good). Later, we paid twelve dollars for a dog bath at the groomer (a service).',
    'apply',
)
L.written(
    'ext1',
    'Suppose Pip only has walnuts and wants to buy a winter hat from an otter who hates walnuts. Explain how using money helps solve Pip\u2019s problem.',
    [
        'Explains that the hat seller may not want walnuts, so Pip can sell walnuts for money or pay with money everyone accepts.',
    ],
    'If the hat seller does not want walnuts, a direct trade fails. If Pip uses money instead, the seller happily takes the coins and buys whatever they want later.',
    'extension',
)

# Pool A: money-in-exchange (12 items, 4/4/4)
POOL_A = [
    ('Which example shows money being exchanged for a good?',
     'Cash for gloves', ['Finding pinecones outside', 'Trading game cards with pals'],
     'Paying cash gives money and receives warm gloves (a good).'),
    ('Which example shows money being exchanged for a service?',
     'Paying cash for a hair trim', ['Drawing cats', 'Lending pens to friends'],
     'Giving money receives a haircut (a service).'),
    ('In a bakery, Leo gives three coins and receives a warm roll. What is the money doing?',
     'Trading for bakery bread', ['Counting hours until noon', 'Sharing jokes with friends'],
     'Coins are exchanged for the warm bread roll (a good).'),
    ('Which story does NOT show a money exchange?',
     'Swapping pens for rulers', ['Buying pears at markets', 'Paying fares on town buses'],
     'Swapping pens for a ruler without coins or bills is a direct trade, not money.'),
    ('How do people usually get both goods and services at stores today?',
     'Accepted money', ['Singing to clerks', 'Bringing oak tree acorns'],
     'People exchange accepted money (coins, bills, or cards) for goods and services.'),
    ('Which situation shows money used at a repair counter?',
     'Paying to fix a shoe', ['Waving hello', 'Sharing chalk inside'],
     'Paying to fix a shoe exchanges money for a repair service.'),
    ('When Aunt May buys a potted fern for nine dollars, what happens?',
     'Money trades for a plant', ['Ferns grow bright coins', 'Pots are lent out free'],
     'Aunt May gives nine dollars in exchange for the potted plant (a good).'),
    ('Which event uses NO money at all?',
     'Borrowing free library books', ['Buying crisp market apples', 'Paying vets to check cats'],
     'Checking out library books for free does not use money.'),
    ('Why does a bus rider hand coins or tap a fare card when boarding?',
     'Pay for the ride', ['Shine box', 'Borrow the big bus wheel'],
     'Paying a fare exchanges money for the bus ride service.'),
    ('Why do communities use money instead of trading toys for food every day?',
     'All shops accept money', ['Money smells like pears', 'Toys weigh ten pounds'],
     'Money is accepted by every store, even when sellers do not want your toys.'),
    ('At a farm cart, what shows a money exchange took place?',
     'Giving bills for peaches', ['Waving hello from porches', 'Watching leaves fall down'],
     'Giving dollar bills and receiving peaches is a money exchange.'),
    ('Which choice shows money exchanged for help rather than an object?',
     'Paying to mow grass', ['Green shovel', 'Picking sweet wild daisies'],
     'Paying to mow grass exchanges money for a yard service.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 401)), 1):
    L.one(f'c-mon-{n}', prompt, put(right, wrongs, place), place, why, 'pool:money-in-exchange')

# Pool B: choose-money-use (12 items, 4/4/4)
POOL_B = [
    ('Ava pays two dollars at a lemonade stand. What does Ava receive in exchange?',
     'A cup of cold lemonade', ['New house keys', 'A free pass'],
     'Ava exchanges two dollars for a cup of lemonade (a good).'),
    ('Carlos wants a shiny bike bell that costs 7 dollars. What must Carlos give the shop?',
     'Cash or coins', ['Seven oak leaves', 'A free class story'],
     'To buy the bike bell, Carlos exchanges money in cash or coins.'),
    ('A dentist cleans Mia\u2019s teeth and her dad pays at the desk. What was money exchanged for?',
     'A dental cleaning service', ['A wooden chair outside', 'A painted shop window'],
     'Money was paid for the dental cleaning service.'),
    ('If a baker gives a customer two loaves of bread, what does the baker expect in exchange?',
     'Money for bread', ['Songs about rain', 'Maps to a creek'],
     'Sellers exchange goods like bread for money.'),
    ('Dan wants to take a ferry boat across the river. How does he exchange for the trip?',
     'Pays money for fares', ['Trades smooth rocks', 'Paints wooden rails'],
     'Paying the ferry fare uses money to exchange for the boat ride service.'),
    ('Which item did someone get through a money exchange?',
     'Shoes bought at shops', ['Wild field dandelions', 'Borrowed class pencils'],
     'Shoes bought at a shop were exchanged for money.'),
    ('Why does a cashier take coins when you pick out crayons at a store?',
     'Money pays for crayons', ['Coins taste like pears', 'Crayons melt with cash'],
     'Money is exchanged for the crayons so the store can stay open and pay costs.'),
    ('Maya puts four quarters into a coin box at a car wash to rinse mud off. What did money buy?',
     'A car-washing service', ['Four shiny quarters', 'Mud from park puddles'],
     'The quarters paid for the service of rinsing and washing the car.'),
    ('A music teacher teaches drum lessons after school. What do families exchange for lessons?',
     'Money for lessons', ['Empty lunch boxes', 'Creek bed stones'],
     'Families pay money to exchange for the music teaching service.'),
    ('Which sentence describes an exchange with money for a good?',
     'Cash for crisp pears', ['Sharing one ripe plum', 'Lending a jump rope'],
     'Giving cash to receive pears is exchanging money for a good.'),
    ('A plumber repairs a broken pipe at the bakery. What should the bakery give the plumber?',
     'Money for repair work', ['Free library book tags', 'Rocks from flower beds'],
     'The bakery exchanges money for the plumber\u2019s repair service.'),
    ('Which pair shows what moves in a store money exchange?',
     'Money in; goods out', ['Rocks in; songs out', 'Air in; weather out'],
     'In a purchase, money moves to the seller and the good goes to the buyer.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 402)), 1):
    L.one(f'c-use-{n}', prompt, put(right, wrongs, place), place, why, 'pool:choose-money-use')

# Practice bank: 6 + 6 = 12 (2/2/2 per half)
PRAC_A = [
    ('Which story uses money for a good?',
     'Paying coins for corn', ['Trading caps with pals', 'Finding pinecones outside'],
     'Paying coins for corn exchanges money for a good.'),
    ('Which story uses money for a service?',
     'Paying to fix a tire', ['Sharing grapes at noon', 'Lending a blue pen'],
     'Paying to repair a tire exchanges money for a service.'),
    ('Which story uses NO money?',
     'Borrowing library books', ['Buying winter boots', 'Paying bus ride fares'],
     'Library books are borrowed without paying money.'),
    ('Why do stores prefer money over trading toys?',
     'Everyone accepts money', ['Toys melt in warm sun', 'Money grows on oaks'],
     'Everyone accepts money, making trades simple.'),
    ('When you buy soup with dollar bills, what happens?',
     'Money trades for soup', ['Soup trades for clouds', 'Bills turn into pears'],
     'You give dollar bills and receive soup in exchange.'),
    ('Which choice shows barter, NOT money?',
     'Swapping pens for stickers', ['Paying cash for crayons', 'Buying bread with coins'],
     'Swapping items directly without money is barter.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 403)), 1):
    L.one(f'play-m1-l04-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:money-in-exchange')

PRAC_B = [
    ('Sam pays five dollars for a kite. What does Sam get?',
     'A kite (a good)', ['A free rainstorm', 'A borrowed bus'],
     'Sam exchanges money for the kite.'),
    ('What does a barber receive in exchange for cutting hair?',
     'Money for the cut', ['A pile of dry leaves', 'A borrowed library tag'],
     'A barber receives money for the haircut service.'),
    ('Dad pays a bus fare to ride downtown. What did money buy?',
     'A bus ride service', ['A metal street sign', 'A gallon of river mud'],
     'The fare paid for the bus ride service.'),
    ('To buy a two-dollar apple pie, what do you hand the baker?',
     'Two dollars in money', ['Two smooth creek stones', 'Two empty glass jars'],
     'You hand the baker money in exchange for the pie.'),
    ('Mia pays to have her dog groomed. What kind of trade is this?',
     'Money for a service', ['Money for an orchard', 'Barter for a fence'],
     'Dog grooming is a service exchanged for money.'),
    ('In a bookshop trade, what goes to the store and what goes to you?',
     'Cash to shop; book to you', ['Book to sky; rain to you', 'Tags to wind; cash to trees'],
     'You give money to the store and receive the book.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 404)), 7):
    L.one(f'play-m1-l04-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:choose-money-use')

L.set_checks('money-in-exchange', 'choose-money-use')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Place a few real or play coins and bills on the table beside a small item (like an apple or toy car).',
        'Ask: "If you want to bring an apple home from the store, what do we give the cashier? Why is giving money easier than bringing a toy to trade?"',
        'Then ask: "What about a haircut or a bus ride—can we pay money for helpful work too?"',
        'Read Pip\u2019s story and worked examples together, reinforcing that money is used to exchange both goods and services.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking money is only for buying physical objects (goods) and forgetting services.',
            'coachingPrompt': 'Ask: When someone washes a car, cuts hair, or teaches a music lesson, how are they paid? Money buys services as well as goods.',
        },
        {
            'misconception': 'Thinking every trade (like swapping two stickers with a friend) is a money exchange.',
            'coachingPrompt': 'Ask: Did anyone give coins, bills, or payment card money? If not, it is a swap (barter) or sharing, not a money exchange.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on recognizing money exchanges vs. non-money trades, and 4 on what is given and received in an exchange. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on money exchanges and 3 on what is given/received. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
