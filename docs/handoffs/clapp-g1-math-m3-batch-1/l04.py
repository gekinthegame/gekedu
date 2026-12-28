"""Grade 1 Math M3-L04, MA.1.M.2.3 part 1 (coins): python3 l04.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

NAME = {'d': ('dime', 'dimes', 10), 'n': ('nickel', 'nickels', 5), 'p': ('penny', 'pennies', 1)}


def said(counts, order='dnp'):
    """'2 dimes, 1 nickel and 3 pennies' in the given order, leaving out a coin with none."""
    parts = [f"{counts[c]} {NAME[c][0] if counts[c] == 1 else NAME[c][1]}" for c in order if counts.get(c)]
    return parts[0] if len(parts) == 1 else ', '.join(parts[:-1]) + ' and ' + parts[-1]


def total(counts):
    return sum(NAME[c][2] * k for c, k in counts.items())


def counting(counts):
    """The counting-on words: dimes by 10s, then nickels by 5s, then pennies by 1s."""
    run, steps = 0, []
    for c in 'dnp':
        for _ in range(counts.get(c, 0)):
            run += NAME[c][2]
            steps.append(str(run))
    return ', '.join(steps)


L = Lesson(3, 4, 'Reef Shop Coins: Counting Pennies, Nickels and Dimes to a Dollar',
           {"skill": 'g1.math.m.count_coins', "standard": 'MA.1.M.2.3', "prerequisites": ['MA.1.M.2.2'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Customers at the reef shop pay with pennies, nickels and dimes. Marina counts each handful of coins to find how many cents it is worth.")
L.text('goal', 'g-goal', "Goal: I can find the value of a group of pennies, nickels and dimes up to one dollar, and write it with the ¢ symbol.")
L.items('goal', 'g-before', ["You know a penny is 1¢, a nickel is 5¢ and a dime is 10¢.", "You can count by 10s, 5s and 1s.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Value', "How much money a group of coins is worth.")
L.word('g-word2', 'Count on', "Keep counting from the number you are at, without starting over.")

L.text('teach', 't-head', "Marina's Coin Counting Steps")
L.items('teach', 't-chart', ["Sort the coins: dimes, then nickels, then pennies.", "Count the dimes by 10s.", "Count on the nickels by 5s.",
                             "Count on the pennies by 1s.", "Write the total with the ¢ symbol."])
L.text('teach', 't-idea1', "1. Dimes are like tens: 3 dimes are 3 tens, 30¢. Pennies are like ones: 4 pennies are 4¢. So 3 dimes and 4 pennies are 34¢, just like 3 tens and 4 ones.")
L.text('teach', 't-idea2', "2. 2 dimes, 1 nickel and 3 pennies: 10, 20, then 25, then 26, 27, 28. That is 28¢.")
L.text('teach', 't-idea3', "3. Nickels count by 5s: 4 nickels are 5, 10, 15, 20. That is 20¢.")
L.text('teach', 't-idea4', "4. If the coins come mixed up, sort them first. Starting with the coins worth the most makes counting easier.")
L.text('teach', 't-idea5', "5. One dollar is 100¢. 10 dimes reach 100¢. Grade 1 coin groups stay at one dollar or less.")

L.text('worked', 'w1-intro', "Worked Example 1: A customer pays with 3 dimes and 2 nickels.")
L.step('w1-s1', "Count the dimes by 10s: 10, 20, 30.")
L.step('w1-s2', "Count on the nickels by 5s: 35, 40. The customer paid 40¢.")
L.text('worked', 'w2-intro', "Worked Example 2: 4 pennies, 1 dime.")
L.step('w2-s1', "Sort: the dime first. 10.")
L.step('w2-s2', "Count on the pennies: 11, 12, 13, 14. That is 14¢.")

# Coin groups are kept to one part each: teaching, the worksheet, the checks and the game practice.
L.number('gp1', "Marina has 3 dimes. How many cents is that?", 30, "Count by 10s: 10, 20, 30. That is 30¢.", 'guided', hint="Count by 10s.")
L.number('gp2', "Marina has 2 dimes and 3 pennies. How many cents is that?", 23, "10, 20, then 21, 22, 23. That is 23¢.", 'guided', hint="Count the dimes by 10s, then count on the pennies.")
L.one('gp3', "Which shows 45 cents the right way?", ['45¢', '¢45', '$45'], 1, "Write the number, then the ¢ symbol: 45¢.", 'guided', hint="The number comes first.")
L.number('ip1', "Marina has 5 nickels. How many cents is that?", 25, "5, 10, 15, 20, 25. That is 25¢.", 'independent')
L.number('ip2', "Marina has 1 dime, 1 nickel and 2 pennies. How many cents is that?", 17, "10, then 15, then 16, 17. That is 17¢.", 'independent')
L.number('ip3', "Marina has 4 dimes and 2 nickels. How many cents is that?", 50, "10, 20, 30, 40, then 45, 50. That is 50¢.", 'independent')
L.number('ip4', "Marina has 6 pennies and 3 dimes. How many cents is that?", 36, "Dimes first: 10, 20, 30. Then 31, 32, 33, 34, 35, 36. That is 36¢.", 'independent')
L.number('ip5', "Marina has 10 dimes. How many cents is that?", 100, "Count by 10s to 100. That is 100¢, one dollar.", 'independent', digits=3)
L.number('ip6', "A customer pays with 1 dime and 6 nickels. How many cents is that?", 40, "10, then 15, 20, 25, 30, 35, 40. That is 40¢.", 'independent')
L.one('ip7', "Which group of coins is worth 30¢?", ['3 nickels', '3 dimes', '3 pennies'], 2, "3 dimes: 10, 20, 30. That is 30¢.", 'independent')
L.number('ip8', "Marina has 7 nickels. How many cents is that?", 35, "5, 10, 15, 20, 25, 30, 35. That is 35¢.", 'independent')

L.written('ae1', "Use real coins or paper coins. A grown-up hands you a mixed group of pennies, nickels and dimes worth less than one dollar. Sort the coins, count them out loud, and tell the total with the ¢ symbol. Then make a group worth 42¢ yourself. On a screen, a grown-up may type for you. On the printed page, write each total.",
          ["Sorts the coins, starting with dimes.", "Counts dimes by 10s, then counts on nickels by 5s and pennies by 1s.",
           "Gives the total with the ¢ symbol.", "Makes a group worth 42¢, such as 4 dimes and 2 pennies."],
          "3 dimes, 2 nickels, 4 pennies: 10, 20, 30, 35, 40, 41, 42, 43, 44. 44¢. For 42¢ I used 4 dimes and 2 pennies.", 'apply')
L.written('ext1', "Find two different groups of coins that are each worth 25¢. Use only pennies, nickels and dimes. On a screen, a grown-up may type for you.",
          ["Gives two different groups.", "Each group adds to 25¢, such as 2 dimes and 1 nickel, or 5 nickels."],
          "2 dimes and 1 nickel: 10, 20, 25. 5 nickels: 5, 10, 15, 20, 25.", 'extension')

TWO = [dict(d=4, p=3), dict(d=2, n=5), dict(n=6, p=4), dict(d=5, n=2), dict(d=1, p=8), dict(n=3, p=7), dict(d=7, n=1), dict(d=8, p=9), dict(n=2, p=6), dict(d=9, n=2)]
THREE = [dict(d=1, n=1, p=1), dict(d=3, n=1, p=4), dict(d=2, n=3, p=2), dict(d=5, n=1, p=3), dict(d=4, n=4, p=1),
         dict(d=6, n=2, p=5), dict(d=1, n=5, p=3), dict(d=7, n=1, p=4), dict(d=3, n=4, p=6), dict(d=2, n=2, p=9)]
ORDERS = ['dnp', 'pnd', 'npd', 'dpn']
for pool, groups in (('coins-two-kinds', TWO), ('coins-three-kinds', THREE)):
    for i, g in enumerate(groups, 1):
        t = total(g)
        L.number(f'c-{pool[6:9]}-{i:02d}', f"A customer pays with {said(g, ORDERS[i % 4])}. How many cents is that?", t,
                 f"Sort and count, dimes first: {counting(g)}. That is {t}¢.", f'pool:{pool}', digits=3 if t > 99 else 2)
L.check({"coins-two-kinds": 4, "coins-three-kinds": 4}, {"coins-two-kinds": 2, "coins-three-kinds": 3}, ['coins-two-kinds', 'coins-three-kinds'])

PRACTICE = [dict(d=3, p=2), dict(n=4, p=1), dict(d=6, n=3), dict(d=2, p=7), dict(n=5, p=5), dict(d=1, n=3, p=2),
            dict(d=4, n=1, p=1), dict(d=7, p=6), dict(d=3, n=3, p=3), dict(d=9, n=1), dict(d=5, p=4), dict(d=2, n=4, p=3)]
spots = places(len(PRACTICE), 3, 'm3-l04')
for n, g in enumerate(PRACTICE):
    t = total(g)
    wrongs, _ = trio(t, n, near=(5, 10))
    pool = 'coins-three-kinds' if len(g) == 3 else 'coins-two-kinds'
    L.one(f'play-m3-l04-{n + 1:02d}', f"How many cents are {said(g)}?", [f'{v}¢' for v in put(t, wrongs, spots[n])], spots[n],
          f"{counting(g)}. That is {t}¢.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real coins. Put out a handful of pennies, nickels and dimes and sort them into three piles together.",
        "Count the dimes by 10s, then keep going with the nickels by 5s and the pennies by 1s. Touch each coin as you count.",
        "Connect to tens and ones: 4 dimes and 3 pennies are 43¢, just like 4 tens and 3 ones are 43.",
        "In \"Apply and explain\" you hand your child a group of coins and watch them sort and count. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting every coin as 1, so 3 dimes are 3¢.", "coachingPrompt": "How much is one dime worth? Count by that much for each dime."},
        {"misconception": "Switching counts too early, such as counting a nickel by 10.", "coachingPrompt": "Which coin is this? How much more does it add?"},
        {"misconception": "Starting over at each coin type instead of counting on.", "coachingPrompt": "You were at 30. Keep going from 30."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the groups have two kinds of coins and half have pennies, nickels and dimes together. The coins are not always listed in order. Totals go up to 100¢.",
        "The worksheet, the checks and any game practice use different groups of coins.",
        "Counting real coins and making 42¢ are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
