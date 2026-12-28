"""Grade 1 Math M1-L02, MA.1.NSO.1.1 part 2 of 2: python3 l02.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

L = Lesson(1, 2, 'Giggle Grove Hops: Skip Counting by 2s to 20 and 5s to 100',
           {"skill": 'g1.math.nso.skip_count_2s_5s', "standard": 'MA.1.NSO.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Bramble likes to hop on the counting trail. Sometimes Bramble hops over one stone and lands on every second stone. Sometimes Bramble takes giant hops of five. Let us hop along and find the patterns!")
L.text('goal', 'g-goal', "Goal: I can skip count by 2s to 20 and by 5s to 100.")
L.items('goal', 'g-before', ["You can count on by ones from any number.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Skip count', "Count by jumping over numbers the same way each time, such as 2, 4, 6.")
L.word('g-word2', 'Pattern', "Something that repeats in the same way.")

L.text('teach', 't-head', "How Bramble Hops")
L.items('teach', 't-chart', [
    "By 2s: 2, 4, 6, 8, 10, 12, 14, 16, 18, 20.",
    "By 5s: 5, 10, 15, 20, 25, 30, and on to 100.",
    "By 5s, the numbers end in 5 or 0.",
])
L.text('teach', 't-idea1', "1. Counting by 2s skips one number each time. Say 1 quietly and 2 out loud, 3 quietly and 4 out loud.")
L.text('teach', 't-idea2', "2. Counting by 2s, every number ends in 0, 2, 4, 6 or 8.")
L.text('teach', 't-idea3', "3. Counting by 5s, the numbers take turns ending in 5 and 0: 5, 10, 15, 20.")
L.text('teach', 't-idea4', "4. On a 120 chart, counting by 5s lands in two columns: the 5 column and the 10 column.")
L.text('teach', 't-idea5', "5. Each hand has 5 fingers. Counting hands by 5s: 5, 10, 15 for three hands.")
L.text('teach', 't-idea6', "6. You can start in the middle. By 5s from 35: 35, 40, 45, 50.")
L.text('teach', 't-idea7', "7. Skip counting is a fast way to count many things in equal groups. Later it helps with multiplying.")

L.text('worked', 'w1-intro', "Worked Example 1: Count socks by 2s. There are 6 pairs.")
L.step('w1-s1', "Each pair is 2 socks. Say one number for each pair: 2, 4, 6, 8, 10, 12.")
L.step('w1-s2', "There are 12 socks.")
L.text('worked', 'w2-intro', "Worked Example 2: Count by 5s from 60 to 80.")
L.step('w2-s1', "60, then 65. The number ending in 0 is followed by one ending in 5.")
L.step('w2-s2', "70, 75, 80.")
L.text('worked', 'w3-intro', "Worked Example 3: What comes after 95 when counting by 5s?")
L.step('w3-s1', "95 ends in 5, so the next number ends in 0.")
L.step('w3-s2', "Five more than 95 is 100.")

L.number('gp1', "Count by 2s: 2, 4, 6, ... What number comes next?", 8, "Each hop is 2 more: 2, 4, 6, 8.", 'guided', hint="Say the skipped number quietly: 7, then 8.")
L.number('gp2', "Count by 5s: 5, 10, 15, ... What number comes next?", 20, "Each hop is 5 more: 5, 10, 15, 20.", 'guided', hint="The numbers end in 5, then 0.")
L.one('gp3', "Bramble counts 4 hands by 5s. Which counting is right?", ['5, 6, 7, 8', '5, 10, 15, 20', '4, 8, 12, 16'], 2,
      "Each hand has 5 fingers: 5, 10, 15, 20.", 'guided', hint="Each hand is 5.")

L.number('ip1', "Bramble has 7 pairs of mittens. Count the mittens by 2s. How many mittens are there?", 14, "2, 4, 6, 8, 10, 12, 14. There are 14 mittens.", 'independent')
L.number('ip2', "Count by 5s: 25, 30, 35, ... What number comes next?", 40, "Each hop is 5 more: 35, 40.", 'independent')
L.number('ip3', "Bramble counts by 2s from 2 to 20. How many numbers does Bramble say?", 10, "2, 4, 6, 8, 10, 12, 14, 16, 18, 20 is 10 numbers.", 'independent')
L.number('ip4', "Count by 5s: 80, 85, 90, ... What number comes next?", 95, "Each hop is 5 more: 90, 95.", 'independent')
L.number('ip5', "There are 5 pairs of shoes. Count the shoes by 2s. How many shoes are there?", 10, "2, 4, 6, 8, 10. There are 10 shoes.", 'independent')
L.number('ip6', "Count by 5s: 45, 50, 55, ... What number comes next?", 60, "Each hop is 5 more: 55, 60.", 'independent')
L.one('ip7', "Which number would you say when counting by 5s?", [52, 75, 63], 2, "Counting by 5s, the numbers end in 5 or 0. 75 ends in 5.", 'independent')
L.one('ip8', "Which number would you say when counting by 2s?", [9, 15, 12], 3, "Counting by 2s from 2, the numbers end in 0, 2, 4, 6 or 8. 12 ends in 2.", 'independent')

L.written('ae1', "Get some small things, such as pennies or beans: about 20. Put them in pairs and count them by 2s out loud. Then hold up your hands and count fingers by 5s for a grown-up's two hands and your two hands. Tell how skip counting helped you count faster. On a screen, a grown-up may type for you. On the printed page, write your two totals.",
          ["Puts the things in pairs and says one number for each pair: 2, 4, 6 and on.", "Gives the total from the last number said.",
           "Counts four hands by 5s: 5, 10, 15, 20.", "Explains that each count jumps a group at a time instead of one by one."],
          "I had 9 pairs: 2, 4, 6, 8, 10, 12, 14, 16, 18. That is 18 beans. Hands: 5, 10, 15, 20. It is faster because I count a whole pair or hand at once.", 'apply')
L.written('ext1', "Count by 5s from 5 to 100. How many numbers did you say? Tell how you found out. On a screen, a grown-up may type for you.",
          ["Counts by 5s to 100 correctly.", "Says 20 numbers, and explains by keeping track (for example on fingers or with tally marks)."],
          "I said 20 numbers. I put up a finger for each one and used my fingers twice.", 'extension')

# Check pools: no hints, never a worksheet sequence.
TWO = [(4, 3), (6, 3), (8, 2), (12, 3), (16, 2), (10, 2), (8, 3), (14, 2), (6, 2), (12, 2)]
for start, shown in TWO:
    seq = list(range(start, start + 2 * shown, 2))
    nxt = seq[-1] + 2
    L.number(f'c-two-{start}-{shown}', f"Count by 2s: {', '.join(map(str, seq))}, ... What number comes next?", nxt,
             f"Each hop is 2 more. Two more than {seq[-1]} is {nxt}.", 'pool:by-twos')
FIVE = [(10, 3), (55, 2), (60, 2), (60, 3), (65, 2), (65, 3), (70, 2), (90, 2), (35, 2)]
for start, shown in FIVE:
    seq = list(range(start, start + 5 * shown, 5))
    nxt = seq[-1] + 5
    L.number(f'c-five-{start}-{shown}', f"Count by 5s: {', '.join(map(str, seq))}, ... What number comes next?", nxt,
             f"Each hop is 5 more. Five more than {seq[-1]} is {nxt}.", 'pool:by-fives', digits=3 if nxt > 99 else 2)
# Which number is said: the right one is the least, middle and greatest of the choices three times each, and its place rotates.
SAID = [('5s', 35, [36, 38]), ('5s', 60, [56, 58]), ('5s', 85, [83, 87]), ('5s', 20, [22, 24]), ('2s', 14, [11, 13]), ('2s', 18, [17, 19]),
        ('2s', 6, [7, 9]), ('2s', 10, [7, 9]), ('5s', 45, [43, 47])]
for (by, right, wrongs), place in zip(SAID, places(len(SAID), 3, 21)):
    order = put(right, sorted(wrongs), place)
    rule = "end in 5 or 0" if by == '5s' else "end in 0, 2, 4, 6 or 8"
    L.one(f'c-said-{by}-{right}', f"Bramble counts by {by}, starting at {'5' if by == '5s' else '2'}. Which number does Bramble say?", order, order.index(right) + 1,
          f"Counting by {by}, the numbers {rule}. {right} is one of them.", 'pool:which-number')
L.check({"by-twos": 3, "by-fives": 3, "which-number": 2}, {"by-twos": 2, "by-fives": 1, "which-number": 2}, ['by-twos', 'by-fives', 'which-number'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items, kept out of the lesson folder. Practice sequences show no
# number a which-number check asks about and no hop a sequence check asks about.
P_TWO = [(22, 2), (30, 3), (40, 2), (26, 3), (34, 2), (44, 3)]
P_FIVE = [(100, 2), (105, 3), (0, 2)]
PLAY = [(f"Count by 2s: {', '.join(map(str, range(s, s + 2 * k, 2)))}, ... What number comes next?", s + 2 * k, 'by-twos', (1, 2)) for s, k in P_TWO]
PLAY += [(f"Count by 5s: {', '.join(map(str, range(s, s + 5 * k, 5)))}, ... What number comes next?", s + 5 * k, 'by-fives', (1, 5)) for s, k in P_FIVE]
spots = places(len(PLAY) + 3, 3, 'm1-l02-play')
for n, (prompt, ans, pool, near) in enumerate(PLAY):
    wrongs, _ = trio(ans, n, near=near)
    L.one(f'play-m1-l02-{n + 1:02d}', prompt, [str(v) for v in put(ans, wrongs, spots[n])], spots[n], f"The next number is {ans}.", f'practice:{pool}')
P_SAID = [('2s', 22, [21, 23]), ('5s', 50, [48, 52]), ('5s', 110, [108, 112])]
for m, (by, right, wrongs) in enumerate(P_SAID, len(PLAY)):
    at = spots[m]
    L.one(f'play-m1-l02-{m + 1:02d}', f"Bramble counts by {by}, starting at {'5' if by == '5s' else '2'}. Which number does Bramble say?",
          [str(v) for v in put(right, wrongs, at)], at, f"{right} is said when counting by {by}.", 'practice:which-number')

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start with pairs of real things, such as socks or shoes, and count them by 2s together.",
        "For 5s, count fingers on hands, or nickels. Point to the 5 and 10 columns on a 120 chart.",
        "Whisper the skipped numbers at first (1 quietly, 2 out loud), then drop the whisper.",
        "This benchmark asks for 2s up to 20 and 5s up to 100. Counting past those is extra, not required.",
        "In \"Apply and explain\" you watch your child pair up things and count fingers. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting by 2s as 2, 3, 4 or 2, 4, 5.", "coachingPrompt": "Whisper the number in between. Which number do you say out loud?"},
        {"misconception": "Saying 100 then 105 then 200, or losing the pattern after 50.", "coachingPrompt": "The numbers take turns ending in 5 and 0. What ends in 5 after 50?"},
        {"misconception": "Counting each thing by 2s instead of each pair.", "coachingPrompt": "Say one number for each pair, not for each sock."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Three questions show counting by 2s within 20 and ask for the next number.",
        "Three questions show counting by 5s within 100 and ask for the next number.",
        "Two questions ask which of three numbers would be said counting by 2s or by 5s.",
        "Counting real pairs and hands is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
