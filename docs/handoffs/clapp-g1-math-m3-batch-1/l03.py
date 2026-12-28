"""Grade 1 Math M3-L03, MA.1.M.2.2: python3 l03.py <candidate root>."""
import sys
from g1math import Lesson, places, put

COINS = ['penny', 'nickel', 'dime', 'quarter']

L = Lesson(3, 3, 'Treasure Chest Coins: Pennies, Nickels, Dimes and Quarters',
           {"skill": 'g1.math.m.identify_coins', "standard": 'MA.1.M.2.2', "prerequisites": ['MA.1.NSO.1.1'], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "Marina's divers found a treasure chest full of coins on the sea floor. Before the reef shop can use them, the Voyagers have to know each coin: what it looks like on both sides and how much it is worth.")
L.text('goal', 'g-goal', "Goal: I can tell pennies, nickels, dimes and quarters apart, write what each is worth with the ¢ symbol, and say how many of each make one dollar.")
L.items('goal', 'g-before', ["You can count by 1s, 5s and 10s to 100.", "Have a few real coins nearby if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Cent', "A unit of money. We write it with the ¢ symbol: 5¢ means 5 cents.")
L.word('g-word2', 'Dollar', "One dollar is worth 100 cents.")
L.word('g-word3', 'Heads and tails', "The front of a coin is called heads. The back is called tails.")

L.text('teach', 't-head', "Marina's Coin Chart")
L.items('teach', 't-chart', ["Penny: 1¢. Copper-colored, with a smooth edge. 100 pennies make a dollar.",
                             "Nickel: 5¢. Silver, with a smooth edge. Bigger than a penny. 20 nickels make a dollar.",
                             "Dime: 10¢. Silver, with ridges on its edge. The smallest coin. 10 dimes make a dollar.",
                             "Quarter: 25¢. Silver, with ridges on its edge. The biggest of the four. 4 quarters make a dollar."])
L.text('teach', 't-idea1', "1. Look at the color first. The penny is the only copper-colored coin of the four. The others are silver.")
L.text('teach', 't-idea2', "2. Then look at the size and feel the edge. A dime is small with ridges. A quarter is big with ridges. A nickel is in between and smooth.")
L.text('teach', 't-idea3', "3. Look at both sides. On the front, heads, most coins show a person: most pennies show Abraham Lincoln, most nickels Thomas Jefferson, most dimes Franklin D. Roosevelt and most quarters George Washington. The back, tails, has a building, a torch or another picture. Coins are made with many different backs, so the size, color and edge are the surest clues.")
L.text('teach', 't-idea4', "4. Size does not tell the value. The dime is the smallest coin, but it is worth more than a penny or a nickel.")
L.text('teach', 't-idea5', "5. Count to a dollar: 4 quarters, 25, 50, 75, 100. 10 dimes by 10s to 100. 20 nickels by 5s to 100. 100 pennies by 1s to 100.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina picks up a small silver coin with ridges on its edge.")
L.step('w1-s1', "Silver, so it is not a penny. Ridges, so it is not a nickel. Small, so it is not a quarter.")
L.step('w1-s2', "It is a dime. It is worth 10¢.")
L.text('worked', 'w2-intro', "Worked Example 2: How many quarters make one dollar?")
L.step('w2-s1', "Count by 25s: 25, 50, 75, 100.")
L.step('w2-s2', "That is 4 counts, so 4 quarters make one dollar.")

# Each coin fact is used in one part only. Worksheet: the penny's value and look, nickels and quarters in a dollar, heads and
# tails, writing ¢. Checks: the nickel's, dime's and quarter's values, which coin by value, size or edge, and pennies and dimes
# in a dollar. Game practice: the pictures on the coins, comparing values and the edges of pairs of coins.
L.number('gp1', "How many cents is a penny worth?", 1, "A penny is worth 1 cent, 1¢.", 'guided', hint="It is the coin worth the least.")
L.number('gp2', "How many nickels make one dollar?", 20, "Count by 5s to 100: 5, 10, 15 ... 100. That is 20 counts, so 20 nickels make one dollar.", 'guided',
         hint="Count by 5s to 100 and keep track of how many counts.")
L.one('gp3', "Marina finds a copper-colored coin with a smooth edge. Which coin is it?", COINS, 1, "The penny is the only copper-colored coin.", 'guided',
      hint="Only one coin is not silver.")
L.one('ip1', "The front of a coin shows Abraham Lincoln. Which coin is it?", COINS, 1, "Most pennies show Abraham Lincoln on the front.", 'independent')
L.number('ip2', "How many quarters make one dollar?", 4, "Count by 25s: 25, 50, 75, 100. 4 quarters make one dollar.", 'independent')
L.one('ip3', "Which side of a coin is called heads?", ['the front', 'the back'], 1, "Heads is the front of a coin.", 'independent')
L.one('ip4', "Which side of a coin is called tails?", ['the front', 'the back'], 2, "Tails is the back of a coin.", 'independent')
L.one('ip5', "Which shows one cent the right way?", ['¢1', '1¢', '1$'], 2, "Write the number, then the ¢ symbol: 1¢.", 'independent')
L.number('ip6', "Count by 25s: 25, 50, 75. What number comes next?", 100, "25, 50, 75, 100.", 'independent', digits=3)
L.one('ip7', "Marina says a penny and a quarter are both silver. Is she right?", ['Yes', 'No, a penny is copper-colored'], 2,
      "A quarter is silver, but a penny is copper-colored.", 'independent')

L.written('ae1', "Use real coins if you can: a penny, a nickel, a dime and a quarter. Sort them, then for each coin tell its name, what it is worth with the ¢ symbol, and one clue from each side or from its color, size or edge. Then tell how many of one coin make a dollar and count to show it. On a screen, a grown-up may type for you. On the printed page, write each coin's name and value.",
          ["Names all four coins correctly.", "Gives each value with the ¢ symbol: 1¢, 5¢, 10¢, 25¢.",
           "Gives a true clue for each coin, such as copper-colored or ridges on the edge.", "Says how many of one coin make a dollar and counts to show it."],
          "Penny, 1¢, copper. Nickel, 5¢, smooth edge. Dime, 10¢, smallest. Quarter, 25¢, biggest. 4 quarters make a dollar: 25, 50, 75, 100.", 'apply')
L.written('ext1', "Marina has 1 dime and Leo has 2 nickels. Who has more money? Show how you know. On a screen, a grown-up may type for you.",
          ["Says they have the same amount.", "Shows 1 dime is 10¢ and 2 nickels are 5¢ + 5¢ = 10¢."],
          "The same. 1 dime is 10¢. 2 nickels are 5¢ and 5¢, which is 10¢.", 'extension')

VALUES = [("How many cents is a nickel worth?", 5, "A nickel is worth 5¢."),
          ("How many cents is a dime worth?", 10, "A dime is worth 10¢."),
          ("How many cents is a quarter worth?", 25, "A quarter is worth 25¢."),
          ("Marina finds the smallest of the four coins. It is silver and has ridges on its edge. How many cents is it worth?", 10, "It is a dime, worth 10¢."),
          ("Marina finds the biggest of the four coins. It is silver and has ridges on its edge. How many cents is it worth?", 25, "It is a quarter, worth 25¢."),
          ("Marina finds a silver coin with a smooth edge. It is bigger than a dime and smaller than a quarter. How many cents is it worth?", 5, "It is a nickel, worth 5¢."),
          ("How many pennies make one dollar?", 100, "Count by 1s to 100: 100 pennies make one dollar."),
          ("How many dimes make one dollar?", 10, "Count by 10s: 10, 20, 30 ... 100. 10 dimes make one dollar."),
          ("One dollar is worth how many cents?", 100, "One dollar is worth 100 cents.")]
for i, (prompt, ans, why) in enumerate(VALUES, 1):
    L.number(f'c-value-{i:02d}', prompt, ans, why, 'pool:coin-value', digits=3 if ans > 99 else 2)

WHICH = [("Which coin is worth 10¢?", 'dime'), ("Which coin is worth 5¢?", 'nickel'), ("Which coin is worth 25¢?", 'quarter'),
         ("Which coin is the smallest of the four?", 'dime'), ("Which coin is the biggest of the four?", 'quarter'),
         ("Which coin is silver with a smooth edge?", 'nickel'), ("10 of this coin make one dollar. Which coin is it?", 'dime'),
         ("100 of this coin make one dollar. Which coin is it?", 'penny'), ("Which coin is worth the most?", 'quarter'),
         ("Which coin is worth more than a penny but less than a dime?", 'nickel')]
REASON = {'penny': "the penny, 1¢", 'nickel': "the nickel, 5¢", 'dime': "the dime, 10¢", 'quarter': "the quarter, 25¢"}
spots = places(len(WHICH), 4, 'm3-l03-which')
for i, ((prompt, coin), at) in enumerate(zip(WHICH, spots), 1):
    labels = put(coin, [c for c in COINS if c != coin], at)
    L.one(f'c-which-{i:02d}', prompt, labels, at, f"It is {REASON[coin]}.", 'pool:which-coin')
L.check({"coin-value": 4, "which-coin": 4}, {"coin-value": 3, "which-coin": 2}, ['coin-value', 'which-coin'])

PLAY = [("Which coin usually shows Thomas Jefferson on the front?", 'nickel', COINS, 'which-coin'),
        ("Which coin usually shows a building called Monticello on the back?", 'nickel', COINS, 'which-coin'),
        ("Which coin usually shows Franklin D. Roosevelt on the front?", 'dime', COINS, 'which-coin'),
        ("Which coin usually shows a torch on the back?", 'dime', COINS, 'which-coin'),
        ("Which coin usually shows George Washington on the front?", 'quarter', COINS, 'which-coin'),
        ("Which coin is brown and copper-colored?", 'penny', COINS, 'which-coin'),
        ("Which two coins have ridges on their edges?", 'dime and quarter', ['penny and nickel', 'dime and quarter', 'penny and dime'], 'which-coin'),
        ("Which two coins have smooth edges?", 'penny and nickel', ['nickel and quarter', 'dime and quarter', 'penny and nickel'], 'which-coin'),
        ("Which is worth more, a dime or a nickel?", 'dime', ['dime', 'nickel'], 'coin-value'),
        ("Which is worth less, a penny or a nickel?", 'penny', ['penny', 'nickel'], 'coin-value'),
        ("Which is worth more, a quarter or a dime?", 'quarter', ['dime', 'quarter'], 'coin-value'),
        ("Which coin is worth the least?", 'penny', ['quarter', 'nickel', 'penny', 'dime'], 'coin-value')]
for n, (prompt, right, labels, pool) in enumerate(PLAY, 1):
    L.one(f'play-m3-l03-{n:02d}', prompt, labels, labels.index(right) + 1, f"The answer is the {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Real coins help most. Let your child hold each one, look at both sides and feel the edge with a fingernail: dimes and quarters have ridges, pennies and nickels are smooth.",
        "Coins are made with many different designs on the back, and some on the front, so lean on color, size and edge as the surest clues.",
        "Point out that the dime is small but worth more than the bigger penny and nickel.",
        "Count to a dollar by 25s, 10s and 5s with your child.",
        "In \"Apply and explain\" your child sorts and names real coins. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a bigger coin is worth more, so the nickel is worth more than the dime.", "coachingPrompt": "Size does not tell the value. How many cents is a dime? How many is a nickel?"},
        {"misconception": "Mixing up the nickel and the quarter, which are both silver.", "coachingPrompt": "Feel the edge. Ridges or smooth? Which one is bigger?"},
        {"misconception": "Writing the ¢ symbol before the number, like ¢5.", "coachingPrompt": "Say it: five cents. The number comes first, then the cents sign."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions ask how many cents a coin is worth or how many make a dollar, and half ask which coin matches a value, a size or an edge.",
        "The worksheet covers the penny, nickels and quarters in a dollar, heads and tails and the ¢ sign. The checks use the other coin facts.",
        "Sorting real coins and giving clues is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
