"""Grade 1 Social Studies M1-L05 (SS.1.E.1.4): Who Does What at the Market? Buyers, Sellers, and Producers."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    5,
    'Who Does What at the Market? Buyers, Sellers, and Producers',
    'g1.social-studies.e.buyers_sellers_producers',
    'SS.1.E.1.4',
    ['SS.1.E.1.1'],
)

L.text(
    'goal',
    'g-world',
    'Pip walks through Meadow & Springs Market and watches three different jobs in action: bakers making muffins, booth keepers '
    'taking coins at tables, and shoppers picking out fruit. Today you will learn to tell buyers, sellers, and producers apart. '
    'You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can tell whether someone is a buyer, a seller, or a producer of goods and services.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Think of the last time your family visited a store or market: who paid money, who sold items, and who made or grew the items?',
    ],
)
L.word('g-word1', 'Buyer', 'A person who pays money to get a good or a service.')
L.word('g-word2', 'Seller', 'A person or shop that offers goods or services and takes money in exchange.')
L.word('g-word3', 'Producer', 'A person who grows food, makes goods, or does a service for others—such as a farmer, baker, toy maker, or barber.')

L.text('teach', 't-head', 'Buyers, Sellers, and Producers')
L.text(
    'teach',
    't-1',
    '1. Three market roles work together: producers, sellers, and buyers.',
)
L.text(
    'teach',
    't-2',
    '2. A producer makes or grows a good, or performs a service. A strawberry farmer picking ripe berries, a carpenter building wooden chairs, a baker mixing and baking bread, and a dentist cleaning teeth are all producers.',
)
L.text(
    'teach',
    't-3',
    '3. A seller offers goods or services for money. At a grocery checkout, a store clerk or booth owner sells apples, milk, and shoes to customers.',
)
L.text(
    'teach',
    't-4',
    '4. A buyer pays money to get a good or a service. When you hand coins to a clerk for a notebook or pay for a bus ticket, you are the buyer.',
)
L.text(
    'teach',
    't-5',
    '5. Sometimes ONE person does two roles! If Farmer Mia grows pumpkins on her farm (producer) and sets up a stand to take money from shoppers (seller), she is both a producer and a seller. Later, when Mia buys winter boots at another shop, she is a buyer!',
)

L.text('worked', 'w1-intro', 'Worked Example 1: In a warm kitchen behind a shop, Chef Omar bakes forty loaves of bread before sunrise. Which role is Chef Omar doing while baking?')
L.step('w1-s1', 'Chef Omar is making a new good (loaves of bread), not paying money or ringing up cash.')
L.step('w1-s2', 'Making goods makes Chef Omar a producer.')

L.text('worked', 'w2-intro', 'Worked Example 2: Later, Leo hands three dollars to Nora at the bread counter and walks out with a loaf. Who is the buyer and who is the seller?')
L.step('w2-s1', 'Leo pays three dollars to get the loaf, so Leo is the buyer.')
L.step('w2-s2', 'Nora takes the money and hands over the loaf at the counter, so Nora is the seller.')

# Guided (3)
L.one(
    'gp1',
    'Rosa hands four dollars to a cashier to take home a potted marigold. What is Rosa doing?',
    ['Acting as a buyer', 'Growing a flower bed', 'Painting a store sign'],
    1,
    'Rosa pays money to get the potted marigold, so Rosa is a buyer.',
    'guided',
    hint='Notice who is handing over money to take something home.',
)
L.one(
    'gp2',
    'At dawn, a farmer picks crisp green beans and packs crates for town stores. What role is the farmer doing?',
    ['Growing food as a producer', 'Paying coins at a counter', 'Riding home on a town bus'],
    1,
    'Growing and harvesting green beans makes the farmer a producer.',
    'guided',
    hint='Ask who creates or grows the beans before they reach a shelf.',
)
L.one(
    'gp3',
    'At a sunny market stall, Sam sets price tags on baskets and takes money from customers. What role is Sam doing?',
    ['Selling goods at a booth', 'Baking wheat bread at home', 'Eating ripe plums at lunch'],
    1,
    'Offering baskets for money and taking payment makes Sam a seller.',
    'guided',
    hint='Watch who takes the money from customers at the booth.',
)

# Independent (6)
L.one(
    'ip1',
    'Which person is acting as a producer?',
    ['A potter shaping clay bowls', 'A child paying for a kite', 'A shopper pushing a cart'],
    1,
    'Shaping clay bowls creates goods, so the potter is a producer.',
    'independent',
)
L.one(
    'ip2',
    'Which person is acting as a buyer?',
    ['Maya paying cash for socks', 'Leo weaving bamboo mats', 'Ben stacking store cans'],
    1,
    'Maya pays money to get socks, so Maya is a buyer.',
    'independent',
)
L.one(
    'ip3',
    'A clerk at a shoe shop hands out boxed sneakers and collects bills at the register. What role is the clerk?',
    ['A shop seller', 'A shoe factory', 'A shoe buyer'],
    1,
    'Offering sneakers for payment at a store counter is the seller role.',
    'independent',
)
L.one(
    'ip4',
    'When a dentist checks a patient\u2019s teeth and cleans them, which role is the dentist?',
    ['A service producer', 'A dental buyer', 'A shoe maker'],
    1,
    'Performing a helpful service (cleaning teeth) makes the dentist a service producer.',
    'independent',
)
L.one(
    'ip5',
    'Mr. Cruz carves wooden boats in his workshop AND sells them at a Saturday booth. Which roles does Mr. Cruz have?',
    ['Producer and seller', 'Buyer and passenger', 'Farmer and librarian'],
    1,
    'Carving boats makes him a producer, and offering them for money makes him a seller.',
    'independent',
)
L.one(
    'ip6',
    'Why does a market need BOTH buyers and sellers?',
    ['One offers goods; one pays', 'Both grow beans on trees', 'Both close shops at noon'],
    1,
    'Sellers offer goods or services and buyers pay money to receive them.',
    'independent',
)

L.written(
    'ae1',
    'Pick a good or service—like honey, a winter hat, or a haircut. Tell who the producer is, who the seller is, and who the buyer is in a short market story.',
    [
        'Clearly names a producer (who makes, grows, or does the work).',
        'Clearly names a seller (who offers it for money; may note producer and seller can be the same person).',
        'Clearly names a buyer (who pays money to receive it).',
    ],
    'A potter shapes coffee mugs in a studio (producer). A gift shop puts the mugs on a shelf and takes payment (seller). My dad pays ten dollars for a mug (buyer).',
    'apply',
)
L.written(
    'ext1',
    'Tell how the SAME person can be a seller in the morning and a buyer in the afternoon.',
    [
        'Gives a concrete morning selling/producing example and an afternoon buying example for the same person.',
    ],
    'In the morning, Ava sells tomatoes from her garden at a farm booth (seller). In the afternoon, Ava walks over and pays coins for a bottle of cold water (buyer).',
    'extension',
)

# Pool A: name-the-role (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_A = [
    # 1 SHORT
    ('Liam hands two dollars to a cashier for a comic book. What role is Liam?',
     'Comic buyer', ['Story author', 'Maker of comics'],
     'Paying money to get the comic book makes Liam a buyer.'),
    # 2 MID
    ('Mrs. Chen grows sweet peaches in her orchard for stores. What role is Mrs. Chen?',
     'A fruit producer', ['A peach buyer', 'A town bus driver'],
     'Growing peaches creates a good, so Mrs. Chen is a producer.'),
    # 3 LONG
    ('At a hardware desk, Tariq scans hammers and collects coins from guests. What is Tariq?',
     'A hardware store seller', ['A steel nail', 'A wood hammer maker'],
     'Collecting payment for store tools makes Tariq a seller.'),
    # 4 SHORT
    ('A barber cuts and trims hair for customers. What role does the barber perform?',
     'Producer', ['Pet shopper', 'Fruit buyer'],
     'Doing a helpful service like cutting hair makes the barber a service producer.'),
    # 5 MID
    ('Nadia pays six dollars to have her skates sharpened. What role is Nadia?',
     'A service buyer', ['A blade maker', 'A skate shop clerk'],
     'Nadia pays money for the sharpening service, so she is a buyer.'),
    # 6 LONG
    ('In a sewing workshop, Eli stitches warm wool mittens for winter. What role is Eli?',
     'A mitten goods producer', ['A wool buyer', 'A cold winter wind'],
     'Stitching mittens makes a new good, so Eli is a producer.'),
    # 7 SHORT
    ('At a school book fair, Maya takes payments and hands out bookmarks. What is Maya?',
     'Fair seller', ['Book printer', 'Picture maker'],
     'Taking money and handing out items makes Maya a seller.'),
    # 8 MID
    ('A farmer milks cows and bottles fresh milk for the market. What is the farmer?',
     'A dairy producer', ['A milk shopper', 'A bright glass jar'],
     'Producing milk for people to buy makes the farmer a producer.'),
    # 9 LONG
    ('Grandpa pays five dollars at a bakery counter for a cherry pie. What is Grandpa?',
     'A cherry pie buyer', ['A pie oven', 'A cherry pie baker'],
     'Paying five dollars for a pie makes Grandpa a buyer.'),
    # 10 SHORT
    ('A shopkeeper displays backpacks with price tags and runs the checkout. What is the shopkeeper?',
     'Seller', ['Market buyer', 'Backpack maker'],
     'Offering backpacks for sale and running checkout makes the shopkeeper a seller.'),
    # 11 MID
    ('Sam paints clay mugs in a studio before they go to stores. What is Sam?',
     'A craft producer', ['A mug shopper', 'A clay grocery shelf'],
     'Making and painting mugs creates goods, so Sam is a producer.'),
    # 12 LONG
    ('Zoe taps her fare card to pay for a city train ride. What role is Zoe?',
     'A train ride buyer', ['A rail car', 'A train conductor'],
     'Paying money for the train trip makes Zoe a buyer.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 501)), 1):
    L.one(f'c-role-{n}', prompt, put(right, wrongs, place), place, why, 'pool:name-the-role')

# Pool B: tell-roles-apart (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_B = [
    # 1 SHORT
    ('Which worker is acting as a producer of goods?',
     'Toy car maker', ['Cashier at desk', 'Child buying dolls'],
     'Making toy cars creates a good, so the maker is a producer.'),
    # 2 MID
    ('Which person at a farm stand is a buyer?',
     'Ben paying for corn', ['Mia picking', 'Leo taking cash at stalls'],
     'Ben pays money to take corn home, so Ben is a buyer.'),
    # 3 LONG
    ('Which choice shows someone acting as a seller?',
     'Taking cash for red berries', ['Eating berries', 'Watering tall oak trees'],
     'Taking cash in exchange for berries is the seller role.'),
    # 4 SHORT
    ('Which person is a service producer?',
     'Vet', ['Dog walker client', 'Pet collar shopper'],
     'A vet provides animal health care, which is a service.'),
    # 5 MID
    ('How is a producer different from a buyer?',
     'Producers make goods', ['Buyers bake', 'Producers pay store clerks'],
     'Producers make goods or do services, while buyers pay for them.'),
    # 6 LONG
    ('When Farmer Eva picks apples AND runs her roadside cash box, what is she?',
     'Both producer and seller', ['Only buyer', 'Only train passenger'],
     'Picking apples makes Eva a producer, and selling them makes her a seller.'),
    # 7 SHORT
    ('Which person is a buyer at a music shop?',
     'Kid paying', ['Drum maker', 'Store register clerk'],
     'The kid paying money for an item is the buyer.'),
    # 8 MID
    ('Which action shows a seller doing their market job?',
     'Pricing and handing goods', ['Sewing coats', 'Buying hot apple cider'],
     'Putting prices on goods and taking payment is the seller role.'),
    # 9 LONG
    ('Which pair matches a role correctly?',
     'Baker: makes warm bread rolls', ['Buyer: grows beans', 'Seller: buys all toys'],
     'A baker makes bread, which matches the producer role.'),
    # 10 SHORT
    ('What makes someone a seller instead of only a producer?',
     'Takes money', ['Makes bread', 'Wears thick warm coats'],
     'Taking money from buyers at a shop or stall is the seller role.'),
    # 11 MID
    ('Which helper is BOTH a service producer and a seller?',
     'Barber taking pay', ['Child reading', 'Customer paying five bills'],
     'A barber who cuts hair and collects payment is both producer and seller.'),
    # 12 LONG
    ('In a bookshop, who pays coins, who takes coins, and who wrote or printed the book?',
     'Buyer pays; seller takes cash', ['Seller pays', 'Buyer prints every chapter'],
     'The buyer pays money and the seller collects payment for books made by producers.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 502)), 1):
    L.one(f'c-diff-{n}', prompt, put(right, wrongs, place), place, why, 'pool:tell-roles-apart')

# Practice bank: 6 + 6 = 12 (2 SHORT / 2 MID / 2 LONG per half; 2/2/2 slots per half)
PRAC_A = [
    ('Ava pays coins for a pear. What role is Ava?',
     'Buyer', ['Baker', 'Clerk taking pay'], 'Paying coins for fruit makes Ava a buyer.'),
    ('Owen bakes muffins in a shop. What role is Owen?',
     'A food producer', ['A muffin buyer', 'A checkout counter'], 'Baking muffins creates goods (producer).'),
    ('Nora collects cash at a booth. What is Nora?',
     'A booth goods seller', ['A seed pod', 'A shop customer'], 'Taking payment at a booth is the seller role.'),
    ('A vet checks a puppy. What is the vet?',
     'Producer', ['Shopper', 'Cash box clerk'], 'Providing pet care makes the vet a service producer.'),
    ('Sam buys a bus ticket. What is Sam?',
     'A ride buyer', ['A bus driver', 'A big steel wheel'], 'Paying for a bus ticket makes Sam a buyer.'),
    ('Tia sews warm winter quilts to sell. What is Tia?',
     'A quilt maker producer', ['A quilt fan', 'A warm bed quilt'], 'Sewing quilts creates goods (producer).'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 503)), 1):
    L.one(f'play-m1-l05-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:name-the-role')

PRAC_B = [
    ('Which worker is a goods producer?',
     'Chair builder', ['Toy store shopper', 'Clerk counting bills'], 'Building chairs creates a physical good.'),
    ('Which person is a buyer?',
     'Leo paying for milk', ['Eva milking', 'Ben pricing milk jars'], 'Paying for milk makes Leo a buyer.'),
    ('Which action shows a seller?',
     'Taking cash for red kites', ['Flying kites', 'Sewing bright blue cloth'], 'Taking cash for kites is selling.'),
    ('Which helper produces a care service?',
     'Dentist', ['Toothbrush buyer', 'Cashier at pharmacy'], 'A dentist provides a dental care service.'),
    ('If Mia grows berries AND sells them, what is she?',
     'Producer and seller', ['Only buyer', 'Only sleepy bus rider'], 'Growing berries is producing; selling them is selling.'),
    ('Which choice describes a buyer?',
     'Pays money to take goods home', ['Grows carrots', 'Bakes twenty oat loaves'], 'Paying money to take goods home describes a buyer.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 504)), 7):
    L.one(f'play-m1-l05-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:tell-roles-apart')

L.set_checks('name-the-role', 'tell-roles-apart')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Think of a familiar item at home—such as a jar of applesauce or a pair of shoes—and ask three questions: Who made or grew it? Who sold it to us? Who paid for it?',
        'Explain that the maker/grower (or service worker) is the producer, the person taking money at the counter is the seller, and the person paying money is the buyer.',
        'Point out that one person can play two roles—for example, a farmer selling at a Saturday stand is both producer and seller.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking only factory workers or farmers are producers, forgetting service producers like barbers, teachers, and vets.',
            'coachingPrompt': 'Say: Producers make goods OR perform services. A dentist checking teeth produces a helpful service!',
        },
        {
            'misconception': 'Assuming the store cashier who hands you milk must also be the person who grew or bottled it.',
            'coachingPrompt': 'Ask: Did the cashier milk the cow, or are they selling what a farm producer made? Sometimes they are different people, and sometimes one person does both.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on naming a person\u2019s role and 4 on telling buyers, sellers, and producers apart. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on naming roles and 3 on telling roles apart. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
