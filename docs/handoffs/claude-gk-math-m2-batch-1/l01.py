"""Kindergarten Math M2-L01, MA.K.NSO.2.1 part 1 of 2: python3 l01.py <candidate root>."""
import sys
from gkmath import Lesson, line

L = Lesson(2, 1, 'Starhop Countdown: Counting Forward to 100 and Backward from 20',
           {"skill": 'gk.math.nso.count_by_ones', "standard": 'MA.K.NSO.2.1', "prerequisites": ['MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Cosmo and the Starhop Explorers are ready to fly. First they count down to launch: 5, 4, 3, 2, 1, liftoff! Then they count the stars going by, higher and higher.")
L.text('goal', 'g-goal', "Goal: I can say the numbers in order to 100. I can count forward from any number. I can count backward from 20.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count forward', "To say the numbers going up. Each number is one more.")
L.word('g-word2', 'Count backward', "To say the numbers going down. Each number is one less.")
L.word('g-word3', 'Countdown', "Counting backward to get ready, such as 3, 2, 1, go!")

L.text('teach', 't-head', "Counting Up and Counting Down")
L.items('teach', 't-chart', [
    "Forward: each number is one more. 7, 8, 9.",
    "Backward: each number is one less. 9, 8, 7.",
    "After a number that ends in 9, a new ten starts: 29, 30. 49, 50.",
])
L.text('teach', 't-idea1', "1. Count forward by hopping to the right on the number line. Each hop is one more: 3, 4, 5, 6.", line(0, 10))
L.text('teach', 't-idea2', "2. You do not have to start at 1. Start at 14 and count forward: 14, 15, 16, 17.", line(10, 20))
L.text('teach', 't-idea3', "3. Count backward by hopping to the left. Each hop is one less: 20, 19, 18, 17.")
L.text('teach', 't-idea4', "4. After 20, the numbers keep going with the same pattern: 21, 22, 23, 24, 25, 26, 27, 28, 29. Then comes 30.")
L.text('teach', 't-idea5', "5. The tens have names: ten, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety. After 99 comes one hundred. We write 100.")
L.text('teach', 't-idea6', "6. Listen for the 9. After 39 comes 40. After 59 comes 60. After 89 comes 90.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo counts stars: 45, 46, 47. What number comes next?")
L.step('w1-s1', "Cosmo is counting forward. The next number is one more.")
L.step('w1-s2', "After 47 comes 48.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo counts stars: 67, 68, 69. What number comes next?")
L.step('w2-s1', "69 ends in 9. A new ten starts.")
L.step('w2-s2', "After the sixties come the seventies. After 69 comes 70.")
L.text('worked', 'w3-intro', "Worked Example 3: The countdown says: 13, 12, 11. What number comes next?", line(5, 15))
L.step('w3-s1', "A countdown goes backward. The next number is one less.")
L.step('w3-s2', "Hop one to the left of 11. The next number is 10.")

def nxt(id, start, options, where, **more):
    a, b, c = start, start + 1, start + 2
    right = start + 3
    why = f"Count forward: each number is one more. After {c} comes {right}." if c % 10 != 9 else f"{c} ends in 9, so a new ten starts. After {c} comes {right}."
    L.one(id, f"Cosmo counts stars: {a}, {b}, {c}. What number comes next?", options, options.index(right) + 1, why, where, **more)

def back(id, start, where, **more):
    a, b, c = start, start - 1, start - 2
    L.number(id, f"The countdown says: {a}, {b}, {c}. What number comes next?", start - 3,
             f"Count backward: each number is one less. After {c} comes {start - 3}.", where, **more)

nxt('gp1', 24, [26, 27, 28], 'guided', hint="Say the three numbers aloud. What do you say next?")
nxt('gp2', 37, [30, 40, 50], 'guided', hint="39 ends in 9. Which ten comes after the thirties?")
back('gp3', 9, 'guided', hint="Going backward, each number is one less.", figure=line(0, 10))

nxt('ip1', 12, [15, 16, 14], 'independent')
nxt('ip2', 31, [43, 34, 35], 'independent')
nxt('ip3', 57, [50, 70, 60], 'independent')
nxt('ip4', 83, [86, 87, 85], 'independent')
nxt('ip5', 97, [100, 90, 98], 'independent')
back('ip6', 20, 'independent', figure=line(10, 20))
back('ip7', 15, 'independent', figure=line(10, 20))
back('ip8', 6, 'independent', figure=line(0, 10))

L.written('ae1', "Count aloud for a grown-up, starting at 1. Go as far as you can, up to 100. Then count backward from 20 down to 0. A grown-up writes the last number you said going forward. On a screen, a grown-up may type for you. On the printed page, a grown-up writes on the lines.",
          ["Says the numbers in order by ones with no number skipped.", "Crosses each ten without help, such as 29 to 30 and 59 to 60.",
           "Reaches 100, or the parent notes the last correct number to practice from.", "Counts backward from 20 to 0 in order."],
          "Counted to 100 with one stop at 79. Counted back from 20 to 0.", 'apply')
L.written('ext1', "A grown-up says a number between 1 and 90. Start at that number and count forward ten more numbers. Do it three times with new numbers. Then a grown-up says a number between 5 and 20, and you count backward from it to 0. On a screen, a grown-up may type for you. On the printed page, a grown-up writes the starting numbers on the lines.",
          ["Starts from the number given, not from 1.", "Counts forward correctly, including across a ten.", "Counts backward to 0 from the number given."],
          "Started at 36, 58 and 85 and counted on. Counted back from 17.", 'extension')

# The next number is the least, the middle and the greatest choice four times each, and in each place four times.
FORWARD = [(8, [11, 12, 13]), (17, [19, 20, 30]), (26, [27, 28, 29]), (33, [36, 37, 38]), (47, [40, 60, 50]), (52, [53, 54, 55]),
           (64, [68, 67, 69]), (77, [80, 70, 90]), (71, [74, 47, 73]), (87, [80, 90, 100]), (93, [97, 96, 98]), (97, [90, 99, 100])]
for start, options in FORWARD:
    nxt(f'c-next-{start}', start, options, 'pool:count-forward')
for start in [20, 19, 18, 17, 16, 14, 12, 10, 8, 5, 4, 3]:
    back(f'c-back-{start}', start, 'pool:count-backward')
L.check({"count-forward": 4, "count-backward": 4}, {"count-forward": 2, "count-backward": 2}, ['count-forward', 'count-backward'])

def g_back(id, start, where='game'):
    L.number(id, f"Countdown: {start}, {start - 1}, {start - 2}. Tap the next number.", start - 3, f"One less each time. After {start - 2} comes {start - 3}.", where)
def g_next(id, start, options, where='game'):
    L.one(id, f"Count up: {start}, {start + 1}, {start + 2}. What comes next?", options, options.index(start + 3) + 1, f"One more each time. After {start + 2} comes {start + 3}.", where)
g_back('k-tut', 5)
g_back('k-a1', 7); g_next('k-a2', 4, [7, 8, 6]); g_back('k-a3', 10); g_next('k-a4', 13, [15, 17, 16])
g_next('k-b1', 21, [24, 25, 23]); g_back('k-b2', 13); g_next('k-b3', 44, [48, 47, 46]); g_back('k-b4', 18)
g_next('k-boss-1', 27, [30, 20, 40]); g_back('k-boss-2', 20); g_next('k-boss-3', 67, [60, 80, 70]); g_next('k-boss-4', 97, [100, 90, 98])
for id, start in [('k-x1', 6), ('k-x2', 11), ('k-x3', 16), ('k-x4', 9)]:
    g_back(id, start, 'bonus:k-bonus')
L.stage('launch-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('launch-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This skill is mostly spoken. Count aloud together every day: on stairs, in the car, while tidying up. A few minutes often is better than one long turn.",
        "Florida expects counting to 100 by the end of Kindergarten. Early in the year, stopping at 30 or 50 is normal. Note the last correct number and start a little before it next time.",
        "The hard spots are the teen names and crossing a ten, such as 29 to 30. Say the tens names together: twenty, thirty, forty.",
        "Practice starting from a number other than 1: \"Start at 46 and keep going.\"",
        "Count backward as a rocket countdown from 10 first, then from 20.",
        "In \"Apply and explain\" your child counts aloud for you. The app keeps what is typed and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Not knowing what comes after a number that ends in 9, or saying \"twenty-ten\".", "coachingPrompt": "The twenties are done. Which ten comes after twenty? Thirty."},
        {"misconception": "Always starting again from 1.", "coachingPrompt": "I will say three numbers, and you keep going: 52, 53, 54."},
        {"misconception": "Mixing up or skipping teen numbers, such as 13, 15, 16.", "coachingPrompt": "Let us say the teens slowly together and clap each one."},
        {"misconception": "Counting forward when asked to count backward.", "coachingPrompt": "A countdown gets smaller. What is one less?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Four questions give three numbers going up, anywhere from 8 to 99, and ask what comes next. About one in three crosses a ten.",
        "Four questions give three numbers of a countdown from 20 or less and ask what comes next. Your child types the number.",
        "The check cannot hear your child count. Saying all the numbers to 100 in order, and counting backward from 20 to 0, are for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
