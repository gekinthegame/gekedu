"""Grade 1 Math M1-L03, MA.1.NSO.1.2: python3 l03.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

L = Lesson(1, 3, 'Monster Name Tags: Reading and Writing Numbers to 100',
           {"skill": 'g1.math.nso.read_write_to_100', "standard": 'MA.1.NSO.1.2', "prerequisites": ['MA.1.NSO.1.1'], "habits": ['MA.K12.MTR.2.1']})

ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
        'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']


def word(n):
    if n == 100:
        return 'one hundred'
    if n < 20:
        return ONES[n]
    return TENS[n // 10] + ('' if n % 10 == 0 else '-' + ONES[n % 10])


def expanded(n):
    return str(n) if n < 10 or n % 10 == 0 else f'{n - n % 10} + {n % 10}'


L.text('goal', 'g-world', "Every monster in Giggle Grove wears a name tag with a number. Some tags show the number with digits, some show tens plus ones, and some spell the number in words. Bramble needs help reading all the tags!")
L.text('goal', 'g-goal', "Goal: I can read numbers to 100 written three ways, and write numbers to 100 two ways.")
L.items('goal', 'g-before', ["You can count to 100.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Standard form', "A number written with digits, such as 75.")
L.word('g-word2', 'Expanded form', "A number written as tens plus ones, such as 70 + 5.")
L.word('g-word3', 'Word form', "A number written in words, such as seventy-five.")

L.text('teach', 't-head', "Three Ways to Show a Number")
L.items('teach', 't-chart', ["Standard form: 75.", "Expanded form: 70 + 5.", "Word form: seventy-five."])
L.text('teach', 't-idea1', "1. In a two-digit number, the left digit tells the tens and the right digit tells the ones. In 75, the 7 means 7 tens, which is 70, and the 5 means 5 ones.")
L.text('teach', 't-idea2', "2. Expanded form shows the value of each digit: 75 is 70 + 5.")
L.text('teach', 't-idea3', "3. Word form says the tens word, then the ones word, joined by a dash: seventy-five.")
L.text('teach', 't-idea4', "4. A number with 0 ones has just a tens word and just the tens in expanded form: 40 is forty.")
L.text('teach', 't-idea5', "5. The teen numbers have their own words: eleven, twelve, thirteen, up to nineteen. 16 is 10 + 6.")
L.text('teach', 't-idea6', "6. Order matters. 45 and 54 use the same digits but are different numbers: forty-five is 40 + 5, fifty-four is 50 + 4.")
L.text('teach', 't-idea7', "7. 100 is one hundred: ten tens.")

L.text('worked', 'w1-intro', "Worked Example 1: A tag says sixty-three. Write it in standard form and expanded form.")
L.step('w1-s1', "Sixty means 6 tens, which is 60. Three means 3 ones.")
L.step('w1-s2', "Standard form: 63. Expanded form: 60 + 3.")
L.text('worked', 'w2-intro', "Worked Example 2: A tag says 80 + 9. Read it.")
L.step('w2-s1', "80 is eighty. 9 is nine.")
L.step('w2-s2', "The number is 89, eighty-nine.")
L.text('worked', 'w3-intro', "Worked Example 3: A tag says 50. Write it in expanded form.")
L.step('w3-s1', "50 has 5 tens and 0 ones.")
L.step('w3-s2', "In expanded form it is just 50. We do not write 50 + 0.")

L.number('gp1', "A tag says forty-two. Write it with digits.", 42, "Forty means 4 tens and two means 2 ones: 42.", 'guided', hint="Forty is the tens. Two is the ones.")
L.number('gp2', "A tag says 30 + 8. Write it with digits.", 38, "30 + 8 is 3 tens and 8 ones: 38.", 'guided', hint="30 is 3 tens.")
L.one('gp3', "Which is 57 in expanded form?", ['50 + 7', '5 + 7', '70 + 5'], 1, "57 is 5 tens and 7 ones: 50 + 7.", 'guided', hint="What is the 5 worth?")

L.number('ip1', "A tag says ninety-one. Write it with digits.", 91, "Ninety is 9 tens and one is 1 one: 91.", 'independent')
L.number('ip2', "A tag says 60 + 4. Write it with digits.", 64, "60 + 4 is 64.", 'independent')
L.number('ip3', "A tag says seventeen. Write it with digits.", 17, "Seventeen is 10 + 7: 17.", 'independent')
L.number('ip4', "Write 85 in expanded form: 80 + ?. What number goes in the box?", 5, "85 is 80 + 5.", 'independent')
L.number('ip5', "A tag says seventy. Write it with digits.", 70, "Seventy is 7 tens and 0 ones: 70.", 'independent')
L.one('ip6', "Which words name 29?", ['ninety-two', 'twenty-nine', 'two-nine'], 2, "29 is 2 tens and 9 ones: twenty-nine.", 'independent')
L.one('ip7', "Which is 46 in expanded form?", ['60 + 4', '4 + 6', '40 + 6'], 3, "46 is 4 tens and 6 ones: 40 + 6.", 'independent')
L.one('ip8', "Which number is one hundred?", ['1,000', '100', '10'], 2, "One hundred is ten tens: 100.", 'independent')

L.written('ae1', "Make three name tags for three monsters. A grown-up says three numbers between 10 and 100. Write each number in standard form and in expanded form on its tag. Then read each tag out loud, using the word form. On a screen, a grown-up may type for you. On the printed page, write each tag on the lines.",
          ["Writes each number in standard form with the digits in the right order.", "Writes each in expanded form as tens + ones (just the tens when the ones digit is 0).",
           "Reads each number aloud correctly in word form, including any teen number."],
          "Tag 1: 36, 30 + 6, thirty-six. Tag 2: 80, 80, eighty. Tag 3: 14, 10 + 4, fourteen.", 'apply')
L.written('ext1', "Bramble wrote 60 + 7 = 76. Is Bramble right? Tell how you know. On a screen, a grown-up may type for you.",
          ["Says no.", "Explains that 60 + 7 is 6 tens and 7 ones, which is 67, and 76 is 70 + 6."],
          "No. 60 + 7 is 67. 76 would be 70 + 6.", 'extension')

# Check pools: no hints, never a worksheet number.
WORDS = [23, 58, 66, 74, 12, 99, 81, 35, 50, 19, 48]
for n in WORDS:
    L.number(f'c-word-{n}', f"A tag says {word(n)}. Write it with digits.", n, f"{word(n).capitalize()} is {expanded(n)}: {n}.", 'pool:word-to-digits')
EXP = [(20, 6), (70, 3), (50, 6), (10, 4), (90, 7), (40, 1), (60, 8), (30, 2)]
for t, o in EXP:
    L.number(f'c-exp-{t + o}', f"A tag says {t} + {o}. Write it with digits.", t + o, f"{t} + {o} is {t // 10} tens and {o} ones: {t + o}.", 'pool:expanded-to-digits')
# Choose the expanded form: the right form's place rotates, and the wrong forms are the reversed digits and the
# digits added as ones, in turn, so no choice is right by its look alone.
FORMS = [65, 72, 39, 94, 27, 53, 47, 86, 13]
for n, place in zip(FORMS, places(len(FORMS), 3, 31)):
    t, o = divmod(n, 10)
    right = f'{t * 10} + {o}'
    wrongs = [f'{o * 10} + {t}', f'{t} + {o}'] if n % 2 else [f'{t} + {o}', f'{o * 10} + {t}']
    if n == 13:
        wrongs = ['30 + 1', '1 + 3']
    opts = put(right, wrongs, place)
    L.one(f'c-form-{n}', f"Which is {n} in expanded form?", opts, place, f"{n} is {t} {'ten' if t == 1 else 'tens'} and {o} ones: {right}.", 'pool:choose-expanded')
L.check({"word-to-digits": 3, "expanded-to-digits": 3, "choose-expanded": 2}, {"word-to-digits": 2, "expanded-to-digits": 1, "choose-expanded": 2},
        ['word-to-digits', 'expanded-to-digits', 'choose-expanded'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items with numbers used nowhere else in the lesson.
P_WORDS = [34, 61, 89, 15, 76, 43]
P_EXP = [(20, 5), (50, 9), (70, 5)]
P_FORMS = [36, 82, 18]
spots = places(12, 3, 'm1-l03-play')
n = 0
for v in P_WORDS:
    t, o = divmod(v, 10)
    opts = put(str(v), [f'{o}{t}', f'{t * 10}{o}'], spots[n])
    L.one(f'play-m1-l03-{n + 1:02d}', f"A tag says {word(v)}. Which number is it?", opts, spots[n], f"{word(v).capitalize()} is {v}.", 'practice:word-to-digits')
    n += 1
for t, o in P_EXP:
    v = t + o
    opts = put(str(v), [f'{o}{t // 10}', f'{t}{o}'], spots[n])
    L.one(f'play-m1-l03-{n + 1:02d}', f"A tag says {t} + {o}. Which number is it?", opts, spots[n], f"{t} + {o} is {v}.", 'practice:expanded-to-digits')
    n += 1
for v in P_FORMS:
    t, o = divmod(v, 10)
    opts = put(f'{t * 10} + {o}', [f'{o * 10} + {t}', f'{t} + {o}'], spots[n])
    L.one(f'play-m1-l03-{n + 1:02d}', f"Which is {v} in expanded form?", opts, spots[n], f"{v} is {t * 10} + {o}.", 'practice:choose-expanded')
    n += 1

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone, including the number words.",
        "Use ten-sticks and ones (or bundles of 10 straws and single straws) to show that 75 is 7 tens and 5 ones.",
        "Write the same number three ways side by side: 75, 70 + 5, seventy-five.",
        "When a question shows a number in words, read the words aloud exactly as written and let your child write the digits.",
        "Expanded form of a number with 0 ones is just the tens: 40, not 40 + 0.",
        "In \"Apply and explain\" you say three numbers and your child writes and reads them. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Reversing the digits, such as writing 37 for seventy-three.", "coachingPrompt": "Which do we say first, the tens or the ones? Which digit tells the tens?"},
        {"misconception": "Writing expanded form as the two digits added, such as 5 + 7 for 57.", "coachingPrompt": "What is the 5 worth in 57? Show it with ten-sticks."},
        {"misconception": "Writing seventy as 700 or 7.", "coachingPrompt": "Seventy is 7 tens. How do we write 7 tens and no ones?"},
        {"misconception": "Mixing up teens and tens, such as sixteen and sixty.", "coachingPrompt": "Listen to the end: sixteen ends in teen, sixty ends in ty. Which has 1 ten?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud, including number words.",
        "Three questions give a number in words, for example fifty-eight, and your child types it with digits.",
        "Three questions give a number in expanded form, for example 70 + 3, and your child types it with digits.",
        "Two questions ask which of three choices is a number in expanded form.",
        "Writing numbers by hand and reading them aloud is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
