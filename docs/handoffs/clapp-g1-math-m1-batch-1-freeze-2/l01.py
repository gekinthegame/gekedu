"""Grade 1 Math M1-L01, MA.1.NSO.1.1 part 1 of 2: python3 l01.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

L = Lesson(1, 1, "Bramble's Counting Trail: Counting On and Back to 120",
           {"skill": 'g1.math.nso.count_on_back_to_120', "standard": 'MA.1.NSO.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.5.1']})


L.text('goal', 'g-world', "Bramble the monster keeps the counting trail in Giggle Grove. Each stone on the trail has a number, all the way to 120. Bramble can start on any stone and count forward or back. Let us walk the trail with Bramble!")
L.text('goal', 'g-goal', "Goal: I can start at any number and count forward or back by ones, up to 120.")
L.items('goal', 'g-before', ["You can count to 100 by ones starting at 1.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count on', "Start at a number and say the next numbers going up: 34, 35, 36.")
L.word('g-word2', 'Count back', "Start at a number and say the numbers going down: 34, 33, 32.")
L.word('g-word3', '120 chart', "A chart of the numbers 1 to 120 in rows of ten.")

L.text('teach', 't-head', "How Bramble Walks the Trail")
L.items('teach', 't-chart', [
    "Counting on means each number is 1 more.",
    "Counting back means each number is 1 less.",
    "After a number ending in 9, the tens go up by one: 39, 40.",
])
L.text('teach', 't-idea1', "1. You do not have to start at 1. Bramble starts on stone 46 and counts on: 46, 47, 48, 49.")
L.text('teach', 't-idea2', "2. Counting back goes the other way. From 46: 46, 45, 44, 43.")
L.text('teach', 't-idea3', "3. Watch the 9s. Counting on from 58: 58, 59, 60. The ones go back to 0 and the tens go up by one.")
L.text('teach', 't-idea4', "4. Counting back past a ten: 81, 80, 79. After 80 comes 79, not 70.")
L.text('teach', 't-idea5', "5. After 99 comes 100, one hundred. Then 101, one hundred one, and on to 120, one hundred twenty.")
L.text('teach', 't-idea6', "6. On a 120 chart each row has ten numbers. Moving right counts on by one. Moving left counts back by one. Going down a row is 10 more.")
L.text('teach', 't-idea7', "7. Counting on is like adding 1 each time. Counting back is like taking away 1 each time.")

L.text('worked', 'w1-intro', "Worked Example 1: Count on four numbers from 57.")
L.step('w1-s1', "Say 57. Then say the next number: 58.")
L.step('w1-s2', "Keep going: 59, then 60. After 59 the tens go up.")
L.step('w1-s3', "Four numbers after 57 are 58, 59, 60, 61.")
L.text('worked', 'w2-intro', "Worked Example 2: Count back four numbers from 103.")
L.step('w2-s1', "103, then 102, then 101.")
L.step('w2-s2', "One less than 101 is 100. One less than 100 is 99.")
L.step('w2-s3', "Four numbers back from 103 are 102, 101, 100, 99.")
L.text('worked', 'w3-intro', "Worked Example 3: Bramble is on stone 116 and counts on to the end of the trail.")
L.step('w3-s1', "116, 117, 118, 119, 120.")
L.step('w3-s2', "120 is read one hundred twenty.")

L.number('gp1', "Count on from 26: 26, 27, 28, ... What number comes next?", 29,
         "Each number is 1 more: 26, 27, 28, 29.", 'guided', hint="Say the numbers out loud and keep going one more.")
L.number('gp2', "Count back from 41: 41, 40, 39, ... What number comes next?", 38,
         "Each number is 1 less: 41, 40, 39, 38.", 'guided', hint="Counting back, each number is 1 less.")
L.one('gp3', "Bramble counts on and gets to 99. What number does Bramble say next?", [100, 90, 98], 1,
      "One more than 99 is 100, one hundred.", 'guided', hint="What comes after 99?")

L.number('ip1', "Count on: 64, 65, 66, ... What number comes next?", 67, "Each number is 1 more: 64, 65, 66, 67.", 'independent')
L.number('ip2', "Count back: 81, 80, ... What number comes next?", 79, "One less than 80 is 79.", 'independent')
L.number('ip3', "Count on: 105, 106, 107, ... What number comes next?", 108, "Each number is 1 more: 105, 106, 107, 108.", 'independent', digits=3)
L.number('ip4', "Count back: 62, 61, 60, ... What number comes next?", 59, "One less than 60 is 59.", 'independent')
L.number('ip5', "Count on: 108, 109, ... What number comes next?", 110, "One more than 109 is 110. The tens go up.", 'independent', digits=3)
L.number('ip6', "Count back: 72, 71, 70, ... What number comes next?", 69, "One less than 70 is 69.", 'independent')
L.one('ip7', "Which number comes just before 120?", [110, 121, 119], 3, "Counting back from 120, the next number is 119.", 'independent')
L.one('ip8', "Which one shows counting back from 52?", ['52, 53, 54, 55', '52, 51, 50, 49', '52, 50, 48, 46'], 2,
      "Counting back, each number is 1 less: 52, 51, 50, 49.", 'independent')

L.written('ae1', "Use the 120 chart. A grown-up picks a starting number between 30 and 90. Point to it. Count on out loud for 12 numbers, pointing to each one. Then count back out loud to where you started. Tell what happens each time you pass a number that ends in 9 or 0. On a screen, a grown-up may type for you. On the printed page, write the number you stopped on.",
          ["Starts at the chosen number, not at 1.", "Counts on 12 numbers by ones in order, pointing to each.", "Crosses the next ten correctly (for example 49, 50).",
           "Counts back by ones to the starting number without skipping.", "Says that after a number ending in 9 the tens go up by one, and before a number ending in 0 comes a 9."],
          "Start 47. On: 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59. I stopped on 59. Back to 47. After 49 the tens went up to 50.", 'apply')
L.written('ext1', "What number comes after 120? How do you know? Use the pattern of the 120 chart. On a screen, a grown-up may type for you.",
          ["Says 121.", "Explains with the ones pattern: after 120 the ones go 1, 2, 3 like after 20 or 100."],
          "121. After 20 comes 21 and after 100 comes 101, so after 120 comes 121.", 'extension')

# Check pools: no hints, never a worksheet sequence. Freeze 2: no worksheet or practice item shows the pair of
# neighbouring numbers a check asks about, in either direction (tools/pairleak.py).
ON = [(13, 3), (28, 3), (49, 2), (55, 3), (19, 2), (86, 3), (97, 2), (99, 2), (102, 3), (111, 3), (117, 2), (89, 3)]
for start, shown in ON:
    seq = list(range(start, start + shown))
    nxt = seq[-1] + 1
    L.number(f'c-on-{start}', f"Count on: {', '.join(map(str, seq))}, ... What number comes next?", nxt,
             f"Each number is 1 more. One more than {seq[-1]} is {nxt}.", 'pool:count-on', digits=3 if nxt > 99 else 2)
BACK = [(24, 3), (33, 2), (51, 2), (60, 2), (77, 3), (91, 2), (102, 2), (113, 2), (119, 3), (45, 3), (48, 3), (120, 3)]
for start, shown in BACK:
    seq = list(range(start, start - shown, -1))
    nxt = seq[-1] - 1
    L.number(f'c-back-{start}', f"Count back: {', '.join(map(str, seq))}, ... What number comes next?", nxt,
             f"Each number is 1 less. One less than {seq[-1]} is {nxt}.", 'pool:count-back', digits=3 if nxt > 99 else 2)
L.check({"count-on": 4, "count-back": 4}, {"count-on": 3, "count-back": 2}, ['count-on', 'count-back'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items, kept out of the lesson folder. No practice item shows a pair of
# neighbouring numbers that a check asks about, in either direction.
P_ON = [(18, 2), (27, 3), (61, 3), (84, 2), (93, 3), (105, 2)]
P_BACK = [(36, 3), (53, 2), (88, 2), (109, 3), (116, 2), (40, 2)]
PLAY = [(f"Count on: {', '.join(map(str, range(s, s + k)))}, ... What number comes next?", s + k, 'count-on') for s, k in P_ON]
PLAY += [(f"Count back: {', '.join(map(str, range(s, s - k, -1)))}, ... What number comes next?", s - k, 'count-back') for s, k in P_BACK]
spots = places(len(PLAY), 3, 'm1-l01-play')
for n, (prompt, ans, pool) in enumerate(PLAY):
    wrongs, _ = trio(ans, n)
    L.one(f'play-m1-l01-{n + 1:02d}', prompt, [str(v) for v in put(ans, wrongs, spots[n])], spots[n], f"The next number is {ans}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Print or draw a 120 chart, ten numbers to a row. Point to a number and count on and back together.",
        "Start at numbers other than 1. Starting in the middle is the skill this lesson builds.",
        "Spend extra time on the numbers that cross a ten (39 to 40, 80 to 79) and on 99, 100, 101.",
        "Read numbers past 100 the way your child will hear them: 104 is one hundred four, not one hundred and four or one-oh-four.",
        "In \"Apply and explain\" you pick a starting number and listen as your child counts on 12 and back again. The app keeps what is typed and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying 70 after 79 is reached, or 30 after 29 when counting on (for example 28, 29, 20).", "coachingPrompt": "What comes after 9 ones? The tens go up by one. Find it on the chart."},
        {"misconception": "Counting back from 80 as 80, 70.", "coachingPrompt": "Counting back by ones, what is 1 less than 80? Move one space left on the chart."},
        {"misconception": "Saying one hundred ten after one hundred nine as 1,000 or 200.", "coachingPrompt": "After 109 we say 110, the same way 19 is followed by 20."},
        {"misconception": "Starting over at 1 when asked to start at another number.", "coachingPrompt": "Put your finger on our number first. What is one more?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Four questions show a few numbers counting on, for example 49, 50, and ask for the next number. Some cross a ten or go past 100.",
        "Four questions show numbers counting back and ask for the next number. Some cross a ten or go below 100.",
        "Counting aloud for a longer stretch on the 120 chart is in \"Apply and explain\" and is for you to listen to.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
