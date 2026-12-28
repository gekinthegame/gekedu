"""Grade 1 Social Studies M1-L07 (SS.1.E.1.2): Giving Up One for Another: Opportunity Cost."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    7,
    'Giving Up One for Another: Opportunity Cost',
    'g1.social-studies.e.opportunity_cost',
    'SS.1.E.1.2',
    ['SS.1.E.1.6'],
)

L.text(
    'goal',
    'g-world',
    'At the Meadow & Springs Market, Pip faces a real dilemma. Pip has three dollars—enough for EITHER a warm pretzel OR a '
    'cup of berry juice, not both. When Pip picks the pretzel, the berry juice is what Pip gives up! Today you will learn '
    'what opportunity cost means. You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can define opportunity cost as giving up one thing to get another when making a choice.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Remember from Lesson 6: because resources like time and money are scarce, we have to make choices.',
    ],
)
L.word('g-word1', 'Opportunity cost', 'The thing you give up when you choose one option instead of another.')
L.word('g-word2', 'Choice', 'The option you pick and actually get or do.')

L.text('teach', 't-head', 'What You Pick vs. What You Give Up')
L.text(
    'teach',
    't-1',
    '1. Every choice has two parts: what you pick, and what you pass up.',
)
L.text(
    'teach',
    't-2',
    '2. Suppose Sam can spend his five-dollar gift on a red toy car OR a wooden whistle. He chooses the red toy car. The wooden whistle—the item he could have had instead—is his opportunity cost.',
)
L.text(
    'teach',
    't-3',
    '3. Opportunity cost is NOT the thing you picked! It is the thing you gave up so you could have your first choice.',
)
L.text(
    'teach',
    't-4',
    '4. Opportunity cost does not only happen with money. It also happens with time! If Mia can either ride bikes OR paint a birdhouse before dinner, and she chooses bike riding, painting the birdhouse is her opportunity cost.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: Leo has time for ONE club after school: chess club OR soccer club. Leo joins soccer club. What is Leo\u2019s opportunity cost?')
L.step('w1-s1', 'First find what Leo picked: soccer club.')
L.step('w1-s2', 'Next find what Leo gave up to join soccer: chess club. Chess club is Leo\u2019s opportunity cost.')

L.text('worked', 'w2-intro', 'Worked Example 2: Ava has four dollars. She wants a puzzle (4 dollars) and a jump rope (4 dollars). She buys the puzzle. Why is the jump rope her opportunity cost?')
L.step('w2-s1', 'Ava gave up buying the jump rope when she spent her four dollars on the puzzle.')
L.step('w2-s2', 'Opportunity cost means giving up one thing to get another.')

# Guided (3)
L.one(
    'gp1',
    'Noah can spend recess playing tag OR swinging on swings. He picks swings. What is Noah\u2019s opportunity cost?',
    ['Playing tag', 'Swinging on swings', 'Eating hot lunch'],
    1,
    'Noah picked swings, so playing tag is the activity he gave up.',
    'guided',
    hint='Look for the choice Noah gave up, not the one he picked.',
)
L.one(
    'gp2',
    'What does "opportunity cost" mean?',
    ['Giving up one for another', 'Getting two things free', 'Finding coins under rugs'],
    1,
    'Opportunity cost is giving up one thing when you choose another.',
    'guided',
    hint='Think about what happens to the option you did NOT pick.',
)
L.one(
    'gp3',
    'Rosa has enough money for a notebook OR stickers, not both. She buys the notebook. Which item did Rosa get, and which is her opportunity cost?',
    ['Got notebook; gave up stickers', 'Got stickers; gave up notebook', 'Got both; paid zero dollars'],
    1,
    'Rosa got the notebook she chose and gave up the stickers (her opportunity cost).',
    'guided',
    hint='Check which item Rosa walked home with in her bag.',
)

# Independent (6)
L.one(
    'ip1',
    'Ben can pick one dessert after dinner: a baked apple OR strawberry yogurt. He eats the apple. What is his opportunity cost?',
    ['Strawberry yogurt', 'A baked apple', 'A soup spoon'],
    1,
    'Ben chose the baked apple and gave up the strawberry yogurt.',
    'independent',
)
L.one(
    'ip2',
    'Maya spends her 5-dollar allowance on blue markers instead of a kite. What is the blue markers in this story?',
    ['The choice Maya picked', 'The thing Maya gave up', 'Maya\u2019s lost allowance'],
    1,
    'Maya bought the blue markers, so the markers are her choice (and the kite is her opportunity cost).',
    'independent',
)
L.one(
    'ip3',
    'On Saturday morning, Omar can either visit Grandma OR go to the zoo. He visits Grandma. What is Omar\u2019s opportunity cost?',
    ['Going to the zoo', 'Visiting Grandma', 'Packing blue shoes'],
    1,
    'Omar chose visiting Grandma, so going to the zoo is what he gave up.',
    'independent',
)
L.one(
    'ip4',
    'Why does every choice between two favorite options have an opportunity cost?',
    ['Picking one gives up the other', 'Stores hide the second prize', 'Two choices cost zero coins'],
    1,
    'When you cannot have both, picking one option means giving up the other.',
    'independent',
)
L.one(
    'ip5',
    'Tia can pack only ONE toy for a trip: her plush bear OR her wooden boat. She packs the boat. What is her opportunity cost?',
    ['Her plush bear', 'Her wooden boat', 'Her travel bag'],
    1,
    'Tia packed the boat, so leaving her plush bear behind is her opportunity cost.',
    'independent',
)
L.one(
    'ip6',
    'Which sentence explains opportunity cost correctly?',
    ['It is what you give up', 'It is the price tag number', 'It is extra free pocket change'],
    1,
    'Opportunity cost is the option you give up when choosing another.',
    'independent',
)

L.written(
    'ae1',
    'Tell a story where you (or a character) choose between TWO favorite things—such as a snack, a toy, or an activity. Tell what was chosen and name the opportunity cost.',
    [
        'Presents two realistic options where only one can be chosen.',
        'Clearly identifies which option was picked AND names the unchosen option as the opportunity cost.',
    ],
    'I had time to either ride my bike OR build with clay blocks before dinner. I chose riding my bike, so building with clay blocks was my opportunity cost.',
    'apply',
)
L.written(
    'ext1',
    'Mia says, "I bought the blue hat instead of the red scarf, so the blue hat is my opportunity cost." Explain gently to Mia why that is mixed up.',
    [
        'Explains that the blue hat is what Mia got (her choice), while the red scarf she gave up is her opportunity cost.',
    ],
    'Mia actually took the blue hat home! The opportunity cost is what you give up, not what you get—so the red scarf is her opportunity cost.',
    'extension',
)

# Pool A: find-opportunity-cost (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_A = [
    # 1 SHORT
    ('Sam can eat a crisp pear OR a banana at snack time. He picks the pear. What is his opportunity cost?',
     'Banana', ['Crisp pear', 'Lunch napkin'],
     'Sam chose the pear and gave up the banana.'),
    # 2 MID
    ('Lily has time for painting OR reading before bed. She paints a picture. What is her opportunity cost?',
     'Reading a book', ['Painting', 'Turning on a bright lamp'],
     'Lily chose painting, so reading is what she gave up.'),
    # 3 LONG
    ('Carlos can spend 4 dollars on a whistle OR chalk. He buys the chalk. What is his opportunity cost?',
     'Buying the whistle', ['Chalk box', 'Four coins'],
     'Carlos bought the chalk, so giving up the whistle is his opportunity cost.'),
    # 4 SHORT
    ('Eva can ride bikes OR swim at camp. She rides bikes. What is Eva\u2019s opportunity cost?',
     'Swimming', ['Bike riding', 'Camping hat'],
     'Eva picked bike riding and gave up swimming.'),
    # 5 MID
    ('Dan can check out a dinosaur book OR a space book. He takes the space book. What is his opportunity cost?',
     'Dinosaur book', ['Space tale', 'Blue library tag'],
     'Dan picked the space book, so the dinosaur book is what he gave up.'),
    # 6 LONG
    ('Pip has space on a desk for a plant OR a globe. Pip sets the globe down. What is Pip\u2019s opportunity cost?',
     'Setting a plant on desk', ['Globe', 'Wooden desk'],
     'Pip placed the globe, giving up space for the plant.'),
    # 7 SHORT
    ('Noah can choose apple juice OR milk with lunch. He drinks milk. What is his opportunity cost?',
     'Juice', ['Milk cup', 'Lunch plate'],
     'Noah picked milk and gave up apple juice.'),
    # 8 MID
    ('Zoe can play soccer OR take drum lessons on Friday. She plays soccer. What is her opportunity cost?',
     'Drum lessons', ['Soccer', 'Friday lunch box'],
     'Zoe picked soccer and gave up Friday drum lessons.'),
    # 9 LONG
    ('Omar has five dollars for a puzzle OR a jump rope. He buys the jump rope. What is his opportunity cost?',
     'Getting the jigsaw puzzle', ['Jump rope', 'Five bills'],
     'Omar bought the jump rope, so getting the puzzle is his opportunity cost.'),
    # 10 SHORT
    ('Mia can sit by the window OR by the fish tank. She sits by the tank. What is her opportunity cost?',
     'Window seat', ['Fish tank seat', 'Classroom chair'],
     'Mia chose the fish tank seat and gave up the window seat.'),
    # 11 MID
    ('Tia can bake oatmeal cookies OR fruit muffins today. She bakes muffins. What is her opportunity cost?',
     'Oatmeal cookies', ['Muffins', 'A wooden spoon set'],
     'Tia chose muffins and gave up baking oatmeal cookies.'),
    # 12 LONG
    ('Ben can spend his gift ticket on a puppet show OR a pony ride. He picks the show. What is his opportunity cost?',
     'Taking the pony ride', ['Puppet show', 'Gift ticket'],
     'Ben picked the puppet show and gave up the pony ride.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 701)), 1):
    L.one(f'c-opp-{n}', prompt, put(right, wrongs, place), place, why, 'pool:find-opportunity-cost')

# Pool B: explain-tradeoff (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_B = [
    # 1 SHORT
    ('What does opportunity cost mean?',
     'Giving up one', ['Buying two items', 'Paying extra store tax'],
     'Opportunity cost means giving up one option to choose another.'),
    # 2 MID
    ('When you pick a red kite instead of a blue ball, what is the red kite?',
     'Your chosen item', ['Cost', 'The prize you left behind'],
     'The red kite is the item you picked and received.'),
    # 3 LONG
    ('When you pick a red kite instead of a blue ball, why is the blue ball the opportunity cost?',
     'You gave up that ball', ['It costs more', 'It sits on high shelves'],
     'You gave up getting the blue ball in order to choose the kite.'),
    # 4 SHORT
    ('Does opportunity cost happen when you choose how to spend free time?',
     'Yes', ['No, money only', 'No, toys only'],
     'Choosing one activity gives up another use of time, so opportunity cost applies.'),
    # 5 MID
    ('Sam picked soup over salad at lunch. Which option did Sam give up?',
     'Salad at lunch', ['Warm soup', 'A wooden dining chair'],
     'Sam ate soup, so salad was the given-up option.'),
    # 6 LONG
    ('Why can two friends pick different things and have different opportunity costs?',
     'Each gives up what they left', ['Tags change fast', 'Stores hide second shelves'],
     'Opportunity cost depends on the option each person gave up.'),
    # 7 SHORT
    ('If Maya picks art club over music club, which club is her opportunity cost?',
     'Music', ['Art club', 'Both school clubs'],
     'Maya picked art club and gave up music club.'),
    # 8 MID
    ('In a choice between a peach and a plum, Leo takes the peach. What is NOT the opportunity cost?',
     'The sweet peach', ['The plum', 'What Leo passed up today'],
     'The peach is what Leo chose and ate—not what he gave up.'),
    # 9 LONG
    ('Why is an opportunity cost connected to scarcity?',
     'Limited resources force choices', ['Free gifts exist', 'Stores hold endless coins'],
     'Scarcity makes choices necessary, and choosing one option gives up another.'),
    # 10 SHORT
    ('Which word names what you give up when choosing one item instead of another?',
     'Opportunity cost', ['Market seller name', 'Store price sticker'],
     'Opportunity cost is the term for giving up one thing for another.'),
    # 11 MID
    ('Rosa chooses to save three dollars instead of buying a snow cone. What is her opportunity cost?',
     'Buying snow cone', ['Saving cash', 'Three silver dollar coins'],
     'By saving her cash, Rosa gave up buying the snow cone right now.'),
    # 12 LONG
    ('How do you find the opportunity cost in any two-choice story?',
     'Name the unchosen option', ['Count the price', 'Ask who baked the item'],
     'Identify what was chosen, then name the option left unchosen as the opportunity cost.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 702)), 1):
    L.one(f'c-exp-{n}', prompt, put(right, wrongs, place), place, why, 'pool:explain-tradeoff')

# Practice bank: 6 + 6 = 12 (2 SHORT / 2 MID / 2 LONG per half; 2/2/2 slots)
PRAC_A = [
    ('Ava picks tag over swings at recess. What is her opportunity cost?',
     'Swings', ['Tag game', 'Red recess ball'], 'Ava picked tag and gave up swings.'),
    ('Leo picks milk over apple juice. What is his opportunity cost?',
     'Apple juice', ['Cold milk', 'Brown lunch bag'], 'Leo chose milk and gave up apple juice.'),
    ('Sam buys a book instead of a kite. What is his opportunity cost?',
     'Buying the kite', ['Book', 'Five coins'], 'Sam gave up buying the kite.'),
    ('Mia picks chess over art club. What is her opportunity cost?',
     'Art', ['Chess club', 'After-school bus'], 'Mia chose chess and gave up art club.'),
    ('Ben packs a boat instead of a bear. What is his opportunity cost?',
     'Plush bear', ['Wooden boat', 'Small bag'], 'Ben left the plush bear behind.'),
    ('Pip chooses bread instead of honey. What is Pip\u2019s opportunity cost?',
     'Jar of honey', ['Loaf', 'Market basket'], 'Pip chose bread and gave up honey.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 703)), 1):
    L.one(f'play-m1-l07-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:find-opportunity-cost')

PRAC_B = [
    ('What is opportunity cost?',
     'Giving up one', ['Buying two items', 'Getting free gifts'], 'Opportunity cost is giving up one thing for another.'),
    ('Rosa chooses skating instead of reading. What did Rosa get?',
     'Skating fun', ['Reading', 'Two cold snow cones'], 'Rosa chose and got skating.'),
    ('Why does picking one prize create an opportunity cost?',
     'You give up the other', ['Tags vanish', 'Stores close at one'], 'Picking one gives up the other option.'),
    ('Does choosing how to spend time have an opportunity cost?',
     'Yes', ['Money only', 'Toys only'], 'Time is scarce, so choosing one activity gives up another.'),
    ('If you save coins instead of buying gum, what is the cost?',
     'Giving up gum', ['Saving coins', 'Shiny pocket change'], 'You gave up buying gum now.'),
    ('How do you spot opportunity cost in a story?',
     'Find the unchosen option', ['Count cash', 'Add two store tags'], 'The unchosen option given up is the opportunity cost.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 704)), 7):
    L.one(f'play-m1-l07-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:explain-tradeoff')

L.set_checks('find-opportunity-cost', 'explain-tradeoff')

NOTES = {
    'estimatedTimeMinutes': '20-30 minutes',
    'howToIntroduce': [
        'Offer a simple pretend choice: "Suppose you have three tokens—enough for one ride on the carousel OR one scoop of ice cream, not both. Which one do you pick? And what did you give up?"',
        'Explain that the unchosen thing you gave up is called your opportunity cost.',
        'Try one money example and one time example (choosing between two bedtime books or two games) so your child sees opportunity cost applies to both money and time.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Naming the item that was CHOSEN as the opportunity cost, or thinking opportunity cost means the dollar price tag.',
            'coachingPrompt': 'Ask: Did you take that home, or did you leave it behind? Opportunity cost is always what you GAVE UP to get your choice.',
        },
        {
            'misconception': 'Thinking opportunity cost only applies to spending money.',
            'coachingPrompt': 'Ask: If you spend your afternoon at soccer practice, what other fun thing did you give up doing during that hour? Time choices have opportunity costs too!',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on finding the opportunity cost in a two-choice story and 4 on explaining what opportunity cost means. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on finding opportunity cost and 3 on explaining it. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not in the computer check.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
