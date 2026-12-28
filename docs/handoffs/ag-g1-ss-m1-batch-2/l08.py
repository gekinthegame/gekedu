"""Grade 1 Social Studies M1-L08 (SS.1.E.1.5): Pip's Acorn Bank: Saving Money for Future Purchases."""
import sys
from g1ss import Lesson, places, put

L = Lesson(
    1,
    8,
    "Pip's Acorn Bank: Saving Money for Future Purchases",
    'g1.social-studies.e.saving_for_future_purchases',
    'SS.1.E.1.5',
    ['SS.1.E.1.1', 'SS.1.E.1.2'],
)

L.text(
    'goal',
    'g-world',
    'Pip has two dollars in pocket coins today, but Pip really wants a twelve-dollar camping lantern for summer trail hikes! '
    'Instead of spending all two dollars on snacks right away, Pip drops the coins into an acorn bank. Today you will learn '
    'why saving money matters for future purchases. You do not need any game for this lesson; everything you need is on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can explain why saving money over time helps people afford bigger purchases and needs in the future.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads this lesson aloud with you.',
        'Remember from Lesson 7: choosing to save coins today means giving up a small treat now (opportunity cost) so you can buy something bigger later.',
    ],
)
L.word('g-word1', 'Save', 'Setting money aside safely instead of spending it right away, so you can use it later.')
L.word('g-word2', 'Future purchase', 'Something you plan to buy later after you have saved enough money.')

L.text('teach', 't-head', 'Why People Save Money')
L.text(
    'teach',
    't-1',
    '1. When you get allowance or gift money, you have a choice: spend it right away on small things, or save some of it for later.',
)
L.text(
    'teach',
    't-2',
    '2. Bigger items—like a bicycle helmet, a sled, winter boots, or a special family outing—often cost more money than we have in one day. Saving bit by bit lets your coins and bills add up until you have enough.',
)
L.text(
    'teach',
    't-3',
    '3. Saving also helps when a surprise happens! If a bike tire pops or an umbrella breaks in a storm, saved money helps fix or replace what is needed without waiting.',
)
L.text(
    'teach',
    't-4',
    '4. Saving takes patience and choices. Each time you skip a small impulse snack to put two dollars in your savings jar, your goal gets closer.',
)

L.text('worked', 'w1-intro', 'Worked Example 1: Maya wants a soccer ball that costs fifteen dollars. She earns three dollars each week helping with chores. How can Maya afford the ball?')
L.step('w1-s1', 'Three dollars is not enough to buy a fifteen-dollar ball today.')
L.step('w1-s2', 'If Maya saves three dollars each week for five weeks (3 + 3 + 3 + 3 + 3 = 15), her savings add up to fifteen dollars so she can buy the ball.')

L.text('worked', 'w2-intro', 'Worked Example 2: Why might a family keep extra money saved in a bank even when nobody plans to buy a toy today?')
L.step('w2-s1', 'Unexpected things can happen—like a broken window, a flat car tire, or needing medicine.')
L.step('w2-s2', 'Saved money helps families pay for future purchases AND sudden needs safely.')

# Guided (3)
L.one(
    'gp1',
    'Sam has four dollars and wants a sixteen-dollar sleeping bag for camp. What should Sam do?',
    ['Save more money over weeks', 'Spend four on gum right now', 'Throw four coins into grass'],
    1,
    'Saving money over time lets Sam reach sixteen dollars for the sleeping bag.',
    'guided',
    hint='Think about how four dollars can grow into sixteen dollars.',
)
L.one(
    'gp2',
    'Why do people put part of their earnings into a savings jar or bank?',
    ['To afford bigger future buys', 'To make coins shrink smaller', 'To forget where cash belongs'],
    1,
    'Setting money aside helps people afford larger future purchases and unexpected needs.',
    'guided',
    hint='Ask what saving helps you buy later that you cannot buy today.',
)
L.one(
    'gp3',
    'Nora saves two dollars every Saturday instead of buying candy. What happens to her savings?',
    ['Her saved total grows larger', 'Her jar loses coins weekly', 'Candy turns into dollar bills'],
    1,
    'Adding two dollars each week makes her saved money grow toward her goal.',
    'guided',
    hint='Think about 2 + 2 + 2 week after week.',
)

# Independent (6)
L.one(
    'ip1',
    'Which choice shows someone saving for a future purchase?',
    ['Putting gift bills into a bank', 'Spending every coin on stickers', 'Losing pennies under a couch'],
    1,
    'Setting gift money aside in a bank keeps it safe for a future purchase.',
    'independent',
)
L.one(
    'ip2',
    'Ben wants a twenty-dollar helmet. He already saved twelve dollars. Why should he keep saving?',
    ['Twenty costs more than twelve', 'Helmets grow smaller on heads', 'Banks pay zero back to savers'],
    1,
    'Ben needs eight more dollars to reach twenty, so saving lets him buy the helmet.',
    'independent',
)
L.one(
    'ip3',
    'How can saved money help a family if a toaster breaks suddenly?',
    ['Saved money buys a new one', 'Saved money turns into bread', 'Saved money fixes rainy clouds'],
    1,
    'Having savings ready lets families handle surprise repairs or replacements.',
    'independent',
)
L.one(
    'ip4',
    'Tia saves one dollar a day for ten days to buy a sketch pad. How does patience help Tia?',
    ['Small amounts add up over time', 'Wait makes paper turn blue', 'Sketch pads cost zero later'],
    1,
    'Saving small amounts steadily adds up to enough for a bigger purchase.',
    'independent',
)
L.one(
    'ip5',
    'Omar spends every penny as soon as he gets it. What problem happens when a ten-dollar kite goes on sale?',
    ['He has no savings ready', 'Kites fly without string', 'Coins stay warm in banks'],
    1,
    'Spending everything right away leaves zero saved money for bigger things later.',
    'independent',
)
L.one(
    'ip6',
    'When you save five dollars today instead of buying a toy whistle, what is the whistle?',
    ['What you gave up to save', 'What the bank gives for free', 'Your final savings total'],
    1,
    'Giving up the whistle today is the trade-off (opportunity cost) of saving for later.',
    'independent',
)

L.written(
    'ae1',
    'Pick a future item you or Pip might want to buy—such as a board game, soccer ball, or art kit. Explain why saving money over time helps buy it, and name one small thing you would skip buying now so you can save.',
    [
        'Names a realistic future purchase.',
        'Explains clearly how saving over time adds up to buy something bigger later.',
        'Names a sensible small spending trade-off (what to skip now in order to save).',
    ],
    'Pip wants a 15-dollar fishing net. Saving three dollars each week adds up so Pip can buy it next month. Pip skips buying sweet berry tarts right now to put coins in the acorn bank.',
    'apply',
)
L.written(
    'ext1',
    'Imagine Pip wants two things: a 2-dollar bouncy ball today OR a 10-dollar telescope next month. Pip earns 2 dollars a week. Write a plan showing how many weeks Pip needs to save and why waiting helps.',
    [
        'Shows a sensible savings math/time plan (e.g., 5 weeks at 2 dollars a week = 10 dollars) and explains why waiting lets Pip afford the telescope.',
    ],
    'If Pip skips the bouncy ball and saves 2 dollars each week for 5 weeks (2 + 2 + 2 + 2 + 2 = 10), Pip can buy the 10-dollar telescope.',
    'extension',
)

# Pool A: why-save-money (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_A = [
    # 1 SHORT
    ('Why do people save money instead of spending every coin on the same day?',
     'Big future buys', ['Coins lose weight', 'Shops hide all cash'],
     'Saving helps people afford bigger items in the future.'),
    # 2 MID
    ('Maya wants a 12-dollar puzzle and earns 3 dollars a week. Why does saving help?',
     'Small cash adds up', ['Puzzles melt', 'Stores lower all tags by nine'],
     'Saving small weekly amounts adds up to the full twelve dollars.'),
    # 3 LONG
    ('How does a family\u2019s savings help if the kitchen fridge stops cooling suddenly?',
     'It pays for urgent repairs', ['It freezes air', 'It makes spoiled milk fresh'],
     'Saved money helps pay for sudden repairs or replacements.'),
    # 4 SHORT
    ('What does saving money require when you pass a candy shelf?',
     'Patience', ['Spending fast', 'Forgetting prices'],
     'Waiting and skipping small treats takes patience so savings grow.'),
    # 5 MID
    ('Why is a bank or locked jar helpful when saving for a bicycle?',
     'Money stays safe inside', ['Wheels shrink', 'Banks give free bikes weekly'],
     'Keeping savings in a safe jar or bank prevents losing or spending it accidentally.'),
    # 6 LONG
    ('If Carlos spends every dollar on small stickers right away, what might he miss later?',
     'Affording a larger wanted toy', ['Finding pennies', 'Sorting stickers by bright color'],
     'Spending everything right away leaves nothing saved for bigger items later.'),
    # 7 SHORT
    ('Which habit helps you reach a ten-dollar goal by next month?',
     'Save regularly', ['Spend every dime', 'Lose coins outside'],
     'Setting money aside regularly builds up to ten dollars.'),
    # 8 MID
    ('Why might someone save part of birthday cash rather than spending it all?',
     'To plan bigger buys', ['Bills spoil', 'Shops close every summer'],
     'Saving birthday money lets you combine funds for larger future purchases.'),
    # 9 LONG
    ('How does saving connect to making smart choices with money?',
     'You skip small buys for goals', ['You double dimes', 'You never check any price tags'],
     'Saving means choosing future goals over immediate small purchases.'),
    # 10 SHORT
    ('When is saved money helpful besides buying planned toys or books?',
     'Sudden needs', ['Cloudy weather', 'Daily school bells'],
     'Saved money helps cover unexpected needs or emergencies.'),
    # 11 MID
    ('Ava saves two dollars each week for four weeks. Why can she buy an 8-dollar kit now?',
     'Four twos make eight', ['Stores give cash', 'Banks turn paper into gold'],
     'Saving two dollars four times adds up to eight dollars.'),
    # 12 LONG
    ('What happens when you put half your allowance into a savings jar each Friday?',
     'Your future buying power grows', ['Your jar shrinks', 'Allowance disappears before noon'],
     'Adding money regularly increases what you can afford later.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_A, places(12, 3, 801)), 1):
    L.one(f'c-why-{n}', prompt, put(right, wrongs, place), place, why, 'pool:why-save-money')

# Pool B: saving-choices (12 items, 4 SHORT / 4 MID / 4 LONG, 4/4/4 slots)
POOL_B = [
    # 1 SHORT
    ('Leo has 5 dollars and wants a 15-dollar skateboard. Which choice helps Leo reach his goal?',
     'Save more cash', ['Buy small gum packs', 'Trade coins for twigs'],
     'Saving more money over time helps Leo reach fifteen dollars.'),
    # 2 MID
    ('Tia gets 6 dollars. She puts 4 dollars in a bank and spends 2 dollars. What did Tia do?',
     'Saved most of it', ['Lost six', 'Spent every dollar right away'],
     'Putting four dollars in a bank shows saving for later.'),
    # 3 LONG
    ('Noah skips buying a 2-dollar bouncy ball so he can save for an 8-dollar book. What shows good saving?',
     'Waiting for the bigger goal', ['Dropping cash', 'Buying two extra bouncy balls'],
     'Skipping a small item now helps Noah reach his larger book goal.'),
    # 4 SHORT
    ('Which action shows someone choosing NOT to save?',
     'Spending all cash', ['Using a jar', 'Waiting for spring'],
     'Spending every cent right away leaves zero savings.'),
    # 5 MID
    ('Mom suggests saving half of birthday money for winter boots. Why is that wise?',
     'Boots cost more later', ['Snow melts', 'Boots grow inside oak trees'],
     'Boots cost more, so saving ahead prepares for the purchase.'),
    # 6 LONG
    ('Ben has 10 dollars and wants a 14-dollar train set. Which step moves Ben closer?',
     'Saving four more dollars', ['Spending five', 'Buying snacks at every park'],
     'Saving four more dollars brings Ben from 10 to 14.'),
    # 7 SHORT
    ('Which choice shows a helpful savings habit?',
     'Saving jars', ['Empty wallets', 'Rushing to shops'],
     'Using a savings jar builds the habit of setting money aside.'),
    # 8 MID
    ('If Eva saves 1 dollar a week instead of buying candy, what does she give up now?',
     'Weekly candy treats', ['Her goal', 'Counting coins at home later'],
     'Eva gives up candy now (opportunity cost) in order to save.'),
    # 9 LONG
    ('Why do grown-ups keep a savings account at a bank for future goals?',
     'It protects money until needed', ['It hides bills', 'Banks turn pennies into pies'],
     'A bank account keeps saved money safe until a future purchase or need.'),
    # 10 SHORT
    ('Rosa wants a 9-dollar art box and has 3 dollars. What is the smartest plan?',
     'Keep saving', ['Spend all three', 'Give up art'],
     'Continuing to save lets Rosa reach nine dollars.'),
    # 11 MID
    ('Which story shows saving for an unexpected need rather than a toy?',
     'Saving for broken gear', ['Buying gum', 'Spending every coin at fairs'],
     'Keeping money ready for broken gear prepares for unexpected needs.'),
    # 12 LONG
    ('What helps a child stay proud while waiting weeks to save for a goal?',
     'Tracking each coin saved weekly', ['Hiding empty jars', 'Forgetting what the goal costs'],
     'Tracking progress shows savings growing steadily week by week.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(POOL_B, places(12, 3, 802)), 1):
    L.one(f'c-sav-{n}', prompt, put(right, wrongs, place), place, why, 'pool:saving-choices')

# Practice bank: 6 + 6 = 12 (2 SHORT / 2 MID / 2 LONG per half; 2/2/2 slots)
PRAC_A = [
    ('Why do people save money?',
     'Future buys', ['Smaller coins', 'Shorter week days'], 'Saving helps pay for future buys.'),
    ('Mia wants a 10-dollar game with 2 dollars now. What helps?',
     'Saving weekly cash', ['Spending', 'Throwing coins in creeks'], 'Weekly saving builds up to ten dollars.'),
    ('How does saved money help when a tire pops?',
     'Pays for a quick repair', ['Turns flat', 'Makes sunny weather last long'], 'Savings cover sudden repairs.'),
    ('What helps savings grow each week?',
     'Patience', ['Spending fast', 'Losing pocket change'], 'Patience lets savings build up.'),
    ('Why use a bank or jar for savings?',
     'Keeps money safe', ['Hides tags', 'Shrinks big paper bills'], 'Banks and jars keep savings safe.'),
    ('What happens if you spend every coin daily?',
     'Nothing saved for big buys', ['Coins double', 'Toys turn free at noon'], 'Daily spending leaves nothing for big buys.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_A, places(6, 3, 803)), 1):
    L.one(f'play-m1-l08-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:why-save-money')

PRAC_B = [
    ('Sam needs 12 dollars and has 6. What helps?',
     'Save more', ['Buy candy now', 'Spend six on stickers'], 'Saving more helps reach twelve dollars.'),
    ('Which choice shows saving?',
     'Putting bills in jars', ['Spending', 'Dropping coins in sand pits'], 'Putting money in a jar is saving.'),
    ('Tia skips gum to save for skates. Why is this smart?',
     'Builds money toward her goal', ['Melts gum', 'Shrinks skate size fast'], 'Skipping small buys moves her toward skates.'),
    ('Which choice spends everything right away?',
     'Zero savings', ['Savings jar', 'Bank coin box'], 'Spending everything leaves zero savings.'),
    ('Eva saves two dollars three times. How much does she save?',
     'Six dollars total', ['Two coins', 'Zero dollars in the jar'], '2 + 2 + 2 = 6 dollars saved.'),
    ('What helps someone stick to a savings plan?',
     'Tracking each coin saved weekly', ['Hiding banks', 'Forgetting the goal price tag'], 'Tracking progress keeps saving steady.'),
]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PRAC_B, places(6, 3, 804)), 7):
    L.one(f'play-m1-l08-{n:02d}', prompt, put(right, wrongs, place), place, why, 'practice:saving-choices')

L.set_checks('why-save-money', 'saving-choices')

NOTES = {
    'estimatedTimeMinutes': '25-35 minutes',
    'howToIntroduce': [
        'Show a simple jar or pretend piggy bank and place two coins beside a picture of a larger item (like a soccer ball or book).',
        'Ask: "If we spend these two coins on candy right now, can we buy the soccer ball later? What happens if we wait and add more coins each week?"',
        'Connect Lesson 7 and Lesson 8: choosing to save today gives up a small treat now (opportunity cost) so you can afford a bigger goal or sudden need in the future.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking saving means hoarding money forever and never spending it.',
            'coachingPrompt': 'Say: Saving means waiting on purpose so you can afford a future purchase you care about or handle an unexpected need.',
        },
        {
            'misconception': 'Feeling discouraged when a big item costs much more than today\u2019s coins.',
            'coachingPrompt': 'Count by small steps together (e.g., 2 + 2 + 2 + 2) so your child sees how small savings grow over weeks.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on why saving matters and 4 on smart saving choices. Passing is 6 of 8 (at least 2 from each half).',
        'Review check asks 5 questions: 2 on why saving matters and 3 on saving choices. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are not in the computer check.',
    ],
    'mission': {
        'title': 'Savings goal plan (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Ideas to talk through again',
        'steps': [
            'Choose a fictional or everyday future purchase together (such as a toy, book, or outing).',
            'Ask your child to explain why saving money over time helps afford it instead of spending everything today.',
            'Ask your child to name one small spending choice they would skip or trade off in order to save.',
            'Mark the first try, review anything marked almost or not yet, and repeat later if needed.',
        ],
        'checklist': [
            {
                'skill': 'Why save for the future',
                'lookFor': 'Explains clearly that saving lets small amounts add up for larger purchases or unexpected needs.',
            },
            {
                'skill': 'Spending trade-off',
                'lookFor': 'Names one realistic small purchase to skip now (opportunity cost) in order to save.',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
