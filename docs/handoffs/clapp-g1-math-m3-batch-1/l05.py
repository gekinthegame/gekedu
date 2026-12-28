"""Grade 1 Math M3-L05, MA.1.M.2.3 part 2 (bills): python3 l05.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

NAME = {'t': ('ten-dollar bill', 'ten-dollar bills', 10), 'f': ('five-dollar bill', 'five-dollar bills', 5), 'o': ('one-dollar bill', 'one-dollar bills', 1)}


def said(counts, order='tfo'):
    parts = [f"{counts[c]} {NAME[c][0] if counts[c] == 1 else NAME[c][1]}" for c in order if counts.get(c)]
    return parts[0] if len(parts) == 1 else ', '.join(parts[:-1]) + ' and ' + parts[-1]


def total(counts):
    return sum(NAME[c][2] * k for c, k in counts.items())


def counting(counts):
    run, steps = 0, []
    for c in 'tfo':
        for _ in range(counts.get(c, 0)):
            run += NAME[c][2]
            steps.append(f'${run}')
    return ', '.join(steps)


L = Lesson(3, 5, 'Reef Shop Bills: Counting One, Five and Ten Dollar Bills to $100',
           {"skill": 'g1.math.m.count_bills', "standard": 'MA.1.M.2.3', "prerequisites": ['MA.1.M.2.2'], "habits": ['MA.K12.MTR.3.1']})

L.text('goal', 'g-world', "Bigger things at the reef shop, like snorkels and fins, are paid for with dollar bills. Marina counts the bills to see how many dollars a customer paid.")
L.text('goal', 'g-goal', "Goal: I can name one, five and ten dollar bills and find the value of a group of them up to $100, writing it with the $ symbol.")
L.items('goal', 'g-before', ["You can count by 10s, 5s and 1s.", "You have counted coins with the ¢ symbol.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Dollar bill', "Paper money. A one-dollar bill is worth $1.")
L.word('g-word2', 'Dollar sign', "The $ symbol. It goes before the number: $5 means five dollars.")

L.text('teach', 't-head', "Marina's Bill Counting Steps")
L.items('teach', 't-chart', ["Find the number in the corners of each bill: 1, 5 or 10.", "Sort the bills: tens, then fives, then ones.",
                             "Count the tens by 10s, count on the fives by 5s, then the ones by 1s.", "Write the total with the $ symbol in front."])
L.text('teach', 't-idea1', "1. Every bill shows its value in its corners. A one-dollar bill shows 1, a five-dollar bill shows 5 and a ten-dollar bill shows 10. The bills are about the same size, so the number tells you which bill it is.")
L.text('teach', 't-idea2', "2. Ten-dollar bills are like tens and one-dollar bills are like ones: 3 ten-dollar bills and 4 one-dollar bills are $34.")
L.text('teach', 't-idea3', "3. 2 ten-dollar bills, 1 five-dollar bill and 2 one-dollar bills: $10, $20, then $25, then $26, $27. That is $27.")
L.text('teach', 't-idea4', "4. Cents and dollars use different signs. The ¢ sign goes after the number, 25¢. The $ sign goes before the number, $25.")
L.text('teach', 't-idea5', "5. 10 ten-dollar bills are $100. Grade 1 groups of bills stay at $100 or less.")

L.text('worked', 'w1-intro', "Worked Example 1: A customer pays for fins with 4 ten-dollar bills and 3 five-dollar bills.")
L.step('w1-s1', "Count the tens: $10, $20, $30, $40.")
L.step('w1-s2', "Count on the fives: $45, $50, $55. The customer paid $55.")
L.text('worked', 'w2-intro', "Worked Example 2: 5 one-dollar bills and 1 ten-dollar bill.")
L.step('w2-s1', "Sort: the ten first. $10.")
L.step('w2-s2', "Count on the ones: $11, $12, $13, $14, $15. That is $15.")

# Bill groups are kept to one part each: teaching, the worksheet, the checks and the game practice.
L.number('gp1', "Marina has 3 ten-dollar bills. How many dollars is that?", 30, "Count by 10s: $10, $20, $30. That is $30.", 'guided', hint="Count by 10s.")
L.number('gp2', "Marina has 2 five-dollar bills and 4 one-dollar bills. How many dollars is that?", 14, "$5, $10, then $11, $12, $13, $14. That is $14.", 'guided',
         hint="Count the fives by 5s, then count on the ones.")
L.one('gp3', "Which shows twelve dollars the right way?", ['12$', '$12', '12¢'], 2, "The $ sign goes before the number: $12.", 'guided', hint="The dollar sign comes first.")
L.number('ip1', "Marina has 7 five-dollar bills. How many dollars is that?", 35, "$5, $10, $15, $20, $25, $30, $35. That is $35.", 'independent')
L.number('ip2', "Marina has 1 ten-dollar bill, 1 five-dollar bill and 3 one-dollar bills. How many dollars is that?", 18, "$10, $15, then $16, $17, $18. That is $18.", 'independent')
L.number('ip3', "Marina has 4 ten-dollar bills and 2 five-dollar bills. How many dollars is that?", 50, "$10, $20, $30, $40, then $45, $50. That is $50.", 'independent')
L.number('ip4', "Marina has 5 one-dollar bills and 2 ten-dollar bills. How many dollars is that?", 25, "Tens first: $10, $20. Then $21, $22, $23, $24, $25. That is $25.", 'independent')
L.number('ip5', "Marina has 10 ten-dollar bills. How many dollars is that?", 100, "Count by 10s to 100. That is $100.", 'independent', digits=3)
L.number('ip6', "A customer pays with 1 ten-dollar bill and 6 five-dollar bills. How many dollars is that?", 40, "$10, then $15, $20, $25, $30, $35, $40. That is $40.", 'independent')
L.one('ip7', "Which bill shows the number 5 in its corners?", ['one-dollar bill', 'five-dollar bill', 'ten-dollar bill'], 2, "A five-dollar bill shows 5 in its corners.", 'independent')
L.one('ip8', "Which is worth more: 1 ten-dollar bill or 8 one-dollar bills?", ['1 ten-dollar bill', '8 one-dollar bills'], 1, "1 ten-dollar bill is $10. 8 one-dollar bills are $8. $10 is more.", 'independent')

L.written('ae1', "Use play money or bills you draw: one-dollar, five-dollar and ten-dollar bills. A grown-up hands you a mixed group worth $100 or less. Name each kind of bill, sort them, count out loud and tell the total with the $ symbol. Then make a group worth $36 yourself. On a screen, a grown-up may type for you. On the printed page, write each total.",
          ["Names each bill by the number in its corners.", "Sorts the bills, starting with tens.",
           "Counts on correctly and gives the total with the $ sign in front.", "Makes a group worth $36, such as 3 ten-dollar bills, 1 five-dollar bill and 1 one-dollar bill."],
          "2 tens, 3 fives, 2 ones: $10, $20, $25, $30, $35, $36, $37. $37. For $36 I used 3 tens, 1 five and 1 one.", 'apply')
L.written('ext1', "Marina has $20 in bills. Find two different groups of bills she could have. On a screen, a grown-up may type for you.",
          ["Gives two different groups.", "Each group is worth $20, such as 2 ten-dollar bills, or 4 five-dollar bills."],
          "2 ten-dollar bills. Or 1 ten-dollar bill and 2 five-dollar bills.", 'extension')

TWO = [dict(t=3, o=6), dict(t=5, f=1), dict(f=2, o=7), dict(t=6, f=2), dict(t=1, o=9), dict(f=4, o=3), dict(t=8, f=1), dict(t=7, o=4), dict(f=3, o=8), dict(t=9, f=2)]
THREE = [dict(t=1, f=1, o=1), dict(t=2, f=1, o=3), dict(t=3, f=2, o=1), dict(t=4, f=1, o=4), dict(t=5, f=3, o=2),
         dict(t=6, f=1, o=6), dict(t=1, f=4, o=2), dict(t=2, f=3, o=5), dict(t=7, f=2, o=3), dict(t=8, f=1, o=5)]
ORDERS = ['tfo', 'oft', 'fot', 'tof']
for pool, groups in (('bills-two-kinds', TWO), ('bills-three-kinds', THREE)):
    for i, g in enumerate(groups, 1):
        t = total(g)
        L.number(f'c-{pool[6:9]}-{i:02d}', f"A customer pays with {said(g, ORDERS[i % 4])}. How many dollars is that?", t,
                 f"Sort and count, tens first: {counting(g)}. That is ${t}.", f'pool:{pool}', digits=3 if t > 99 else 2)
L.check({"bills-two-kinds": 4, "bills-three-kinds": 4}, {"bills-two-kinds": 2, "bills-three-kinds": 3}, ['bills-two-kinds', 'bills-three-kinds'])

PRACTICE = [dict(t=2, o=4), dict(f=6, o=2), dict(t=5, o=3), dict(t=4, f=4), dict(t=1, f=3, o=4), dict(t=3, f=1, o=7),
            dict(t=6, o=6), dict(f=7, o=1), dict(t=9, o=5), dict(t=2, f=2, o=2), dict(t=4, f=3, o=1), dict(t=8, o=2)]
spots = places(len(PRACTICE), 3, 'm3-l05')
for n, g in enumerate(PRACTICE):
    t = total(g)
    wrongs, _ = trio(t, n, near=(5, 10))
    pool = 'bills-three-kinds' if len(g) == 3 else 'bills-two-kinds'
    L.one(f'play-m3-l05-{n + 1:02d}', f"How many dollars are {said(g)}?", [f'${v}' for v in put(t, wrongs, spots[n])], spots[n],
          f"{counting(g)}. That is ${t}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use play money, or real bills if you are comfortable. Point to the number in the corners of each bill: 1, 5 or 10.",
        "Sort the bills into tens, fives and ones. Count the tens by 10s, then keep going with the fives by 5s and the ones by 1s.",
        "Point out the difference between the signs: the ¢ sign goes after the number and the $ sign goes before it.",
        "In \"Apply and explain\" you hand your child a group of bills and watch them sort and count. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting each bill as $1 because they are all the same size.", "coachingPrompt": "Look at the corners. What number does this bill show?"},
        {"misconception": "Writing the $ sign after the number, like 12$.", "coachingPrompt": "We say twelve dollars, but we write the dollar sign first: $12."},
        {"misconception": "Starting over at each kind of bill instead of counting on.", "coachingPrompt": "You were at $30. Keep going from $30."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the groups have two kinds of bills and half have one-dollar, five-dollar and ten-dollar bills together. The bills are not always listed in order. Totals go up to $100.",
        "The worksheet, the checks and any game practice use different groups of bills.",
        "Naming, sorting and counting play money and making $36 are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
