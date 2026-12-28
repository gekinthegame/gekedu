"""Kindergarten Computer Science M3-L05, SC.K.PE.3.4: python3 l05.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 5, "Again and Again: Repeating Patterns with Letters, Numbers and Symbols",
           {"skill": 'gk.computer-science.pe.repeating_patterns', "standard": 'SC.K.PE.3.4', "prerequisites": ['SC.K.PE.3.3']})

L.text('goal', 'g-world', "The lights on the Starhop blink a code for the space station: A B A B A B. \"I know what comes next,\" says Cosmo. \"A! The same part comes again and again.\" Cosmo makes up a new code to send back: 1 2 2 1 2 2.")
L.text('goal', 'g-goal', "Goal: I can make a repeating pattern with letters, numbers or symbols, and use it to tell what comes next.")
L.items('goal', 'g-before', ["Think of a routine: the same steps, again and again.", "A grown-up reads this lesson aloud with you. Read each pattern slowly, one letter, number or symbol at a time."])
L.word('g-word1', 'Pattern', "Something that follows a rule you can find.")
L.word('g-word2', 'Repeat', "To come again.")
L.word('g-word3', 'Repeating part', "The part of a pattern that comes again and again. It starts where the pattern starts.")
L.word('g-word4', 'Symbol', "A mark that is not a letter or a number, such as + (plus), * (star) or = (equals).")

L.text('teach', 't-head', "Repeating Patterns")
L.items('teach', 't-chart', [
    "Letters: A B A B A B. The repeating part is A B.",
    "Numbers: 1 2 2 1 2 2. The repeating part is 1 2 2.",
    "Symbols: + * + * + *. The repeating part is + *.",
    "To find what comes next: say the pattern, find the repeating part, keep going.",
])
L.text('teach', 't-idea1', "1. A repeating pattern has a part that comes again and again. In A B A B A B, the part A B repeats.")
L.text('teach', 't-idea2', "2. The repeating part starts where the pattern starts. To find it, say the pattern out loud and listen for where it starts over.")
L.text('teach', 't-idea3', "3. A repeating part can have two things, like A B. It can have three things, like 1 2 3 or 1 2 2.")
L.text('teach', 't-idea4', "4. You can make patterns with letters, with numbers and with symbols. A symbol is a mark such as + (plus), * (star) or = (equals).")
L.text('teach', 't-idea5', "5. You can use a pattern to tell what comes next. In + * + * +, the repeating part is + *. After + comes *.")
L.text('teach', 't-idea6', "6. You can use a pattern to find a missing piece. In A B A __ A B, say the repeating part: A B, A B, A B. The missing piece is B.")
L.text('teach', 't-idea7', "7. The same pattern can be made with different things. A B A B and 1 2 1 2 go the same way: first thing, second thing, first thing, second thing.")
L.text('teach', 't-idea8', "8. Not every row is a repeating pattern. A B C D E F does not repeat. No part of it comes again.")
L.text('teach', 't-idea9', "9. To make your own, choose a repeating part. Then write it again and again.")

L.text('worked', 'w1-intro', "Worked Example 1: The Starhop's lights blink A B A B A. What comes next?")
L.step('w1-s1', "Say it: A B, A B, A... The repeating part is A B.")
L.step('w1-s2', "After A comes B. The next one is B.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo's code is 1 2 2 1 2 2 1. What comes next?")
L.step('w2-s1', "Say it: 1 2 2, 1 2 2, 1... The repeating part is 1 2 2.")
L.step('w2-s2', "The pattern has just started over with 1. Next comes 2.")
L.text('worked', 'w3-intro', "Worked Example 3: Cosmo wants to make a pattern with symbols. How?")
L.step('w3-s1', "Choose a repeating part. Cosmo chooses * * +.")
L.step('w3-s2', "Write it again and again: * * + * * + * * +. That is a repeating pattern.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "The lights blink A B A B A B. What is the repeating part?", "A B", ["A A", "A B C"], 2,
    "The part A B comes again and again.", 'guided', hint="Say it out loud. Where does it start over?")
ask('gp2', "+ * + * +. What comes next?", "*", ["+", "="], 1,
    "The repeating part is + *. After + comes *.", 'guided', hint="What came after + before?")
ask('gp3', "Look at the three rows. Which row is a repeating pattern?", "1 2 1 2 1 2", ["1 2 3 4 5 6", "1 2 2 2 1 1"], 3,
    "The part 1 2 comes again and again.", 'guided', hint="In which row does the same part come again and again?")

ask('ip1', "What does \"repeat\" mean?", "To come again", ["To stop", "To go away"], 1, "To repeat is to come again.", 'independent')
ask('ip2', "X Y X Y X. What comes next?", "Y", ["X", "Z"], 3, "The repeating part is X Y. After X comes Y.", 'independent')
ask('ip3', "3 4 5 3 4 5 3 4. What comes next?", "5", ["3", "4"], 2, "The repeating part is 3 4 5. After 4 comes 5.", 'independent')
ask('ip4', "* * + * * + * * +. What is the repeating part?", "* * +", ["* +", "+ +"], 1, "The part * * + comes again and again.", 'independent')
ask('ip5', "A B A __ A B. What is missing?", "B", ["A", "C"], 2, "The repeating part is A B. The missing piece is B.", 'independent')
ask('ip6', "A B A B goes the same way as which row?", "1 2 1 2", ["1 1 2 2", "1 2 3 4"], 3, "First thing, second thing, first thing, second thing.", 'independent')
ask('ip7', "Look at the three rows. Which row is not a repeating pattern?", "A B C D E F", ["A B A B A B", "C C D C C D"], 1, "No part of A B C D E F comes again.", 'independent')
ask('ip8', "Cosmo chooses the repeating part = +. Which pattern does Cosmo make?", "= + = + = +", ["= = = + + +", "= + + = = +"], 2, "Write the repeating part again and again: = +, = +, = +.", 'independent')

L.written('ae1', "Make your own, with a grown-up watching. One: choose a repeating part with letters, numbers or symbols. Two: make your pattern. Write it, or use letter cards, number cards or other things. Repeat the part three times or more. Three: use it. Ask your grown-up, \"What comes next?\" and tell them if they are right. Or cover one piece and ask what is missing. Or make a border around a card with it. If you do not write, tell or show your grown-up what to put down. A grown-up may type your pattern. On the printed page, write or draw it.",
          ["The pattern is the child's own, not copied from the lesson.", "It uses letters, numbers or symbols.", "One part repeats three times or more with no mistakes, or the child finds and fixes the mistake.",
           "The child uses the pattern: checks your answer about what comes next, asks for a missing piece, or carries it on along a border.", "Directing you to write or place the pieces counts."],
          "My pattern is 7 7 Z 7 7 Z 7 7 Z. I asked what comes next. Mom said Z. I said no, it starts over, so it is 7.", 'apply')
L.written('ext1', "Make one pattern two ways. First make it with letters. Then make a pattern that goes the same way with numbers or symbols. Then clap and stamp it: clap for the first thing and stamp for the second. A grown-up may type both patterns. On the printed page, write both.",
          ["Makes a repeating pattern with letters.", "Makes a second pattern that goes the same way with numbers or symbols.", "Both repeat without mistakes.", "Claps and stamps it, or shows it another way."],
          "M M P M M P. Then 5 5 9 5 5 9. Clap clap stamp, clap clap stamp.", 'extension')

# A pattern is given; the child picks what comes next. The choices are the pattern's own pieces, with one piece from
# outside when the repeating part has only two.
NEXT = [("A B A B A B A. What comes next?", "B", ["A", "D"], "The repeating part is A B. After A comes B."),
        ("1 2 1 2 1 2. What comes next?", "1", ["2", "3"], "The repeating part is 1 2. After 2 the pattern starts over with 1."),
        ("+ + * + + * +. What comes next?", "+", ["*", "="], "The repeating part is + + *. After the first + comes another +."),
        ("C D E C D E C D. What comes next?", "E", ["C", "D"], "The repeating part is C D E. After D comes E."),
        ("5 5 6 5 5 6 5 5. What comes next?", "6", ["5", "7"], "The repeating part is 5 5 6. After 5 5 comes 6."),
        ("* = * = * =. What comes next?", "*", ["=", "+"], "The repeating part is * =. After = the pattern starts over with *."),
        ("M N N M N N M. What comes next?", "N", ["M", "O"], "The repeating part is M N N. After M comes N."),
        ("7 8 9 7 8 9. What comes next?", "7", ["8", "9"], "The repeating part is 7 8 9. After 9 the pattern starts over with 7."),
        ("= + + = + + = +. What comes next?", "+", ["=", "*"], "The repeating part is = + +. After = + comes another +."),
        ("R S T R S T R. What comes next?", "S", ["R", "T"], "The repeating part is R S T. After R comes S."),
        ("4 3 4 3 4. What comes next?", "3", ["4", "2"], "The repeating part is 4 3. After 4 comes 3."),
        ("= = * = = * =. What comes next?", "=", ["*", "+"], "The repeating part is = = *. After the first = comes another =.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(NEXT, places(len(NEXT), 3, 351)), 1):
    ask(f'c-next-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-comes-next')

# The child names the repeating part. It starts where the pattern starts, as taught. No wrong choice is the same
# part starting somewhere else, or the part twice over.
PART = [("A B A B A B. What is the repeating part?", "A B", ["A B B", "A A B"], "The part A B comes again and again."),
        ("1 2 2 1 2 2 1 2 2. What is the repeating part?", "1 2 2", ["1 2", "2 2"], "The part 1 2 2 comes again and again."),
        ("+ * + * + *. What is the repeating part?", "+ *", ["+", "+ * *"], "The part + * comes again and again."),
        ("X X Y X X Y X X Y. What is the repeating part?", "X X Y", ["X X Y Y", "X Y X Y"], "The part X X Y comes again and again."),
        ("3 4 5 3 4 5 3 4 5. What is the repeating part?", "3 4 5", ["3 4", "3 4 5 5"], "The part 3 4 5 comes again and again."),
        ("= = * = = * = = *. What is the repeating part?", "= = *", ["= *", "* *"], "The part = = * comes again and again."),
        ("G H G H G H. What is the repeating part?", "G H", ["G", "G H H"], "The part G H comes again and again."),
        ("9 8 9 8 9 8. What is the repeating part?", "9 8", ["9 9 8", "9 8 8"], "The part 9 8 comes again and again."),
        ("* + + * + + * + +. What is the repeating part?", "* + +", ["* + + +", "* * + +"], "The part * + + comes again and again."),
        ("K L M K L M K L M. What is the repeating part?", "K L M", ["K L", "M M"], "The part K L M comes again and again."),
        ("6 6 6 1 6 6 6 1. What is the repeating part?", "6 6 6 1", ["6 1", "6 6 1"], "The part 6 6 6 1 comes again and again."),
        ("= + = + = +. What is the repeating part?", "= +", ["= = +", "="], "The part = + comes again and again.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PART, places(len(PART), 3, 352)), 1):
    ask(f'c-part-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:the-repeating-part')

# Making and using patterns: build one from a part, find a missing piece, match the way two patterns go, and tell a
# repeating pattern from a row that does not repeat.
USE = [("Cosmo chooses the repeating part A A B. Which pattern does Cosmo make?", "A A B A A B A A B", ["A B A B A B A B A", "A A A B B B A A A"], "Write the repeating part again and again: A A B, A A B, A A B."),
       ("Sam chooses the repeating part 4 5. Which pattern does Sam make?", "4 5 4 5 4 5", ["4 4 4 5 5 5", "4 5 5 4 4 5"], "Write the repeating part again and again: 4 5, 4 5, 4 5."),
       ("Mia chooses the repeating part * + +. Which pattern does Mia make?", "* + + * + + * + +", ["* + * + * + * + *", "* * + * * + * * +"], "Write the repeating part again and again: * + +, * + +, * + +."),
       ("1 2 3 1 __ 3 1 2 3. What is missing?", "2", ["1", "3"], "The repeating part is 1 2 3. The missing piece is 2."),
       ("X Y Y X Y Y __ Y Y. What is missing?", "X", ["Y", "Z"], "The repeating part is X Y Y. The missing piece is X."),
       ("+ = + = + __ + =. What is missing?", "=", ["+", "*"], "The repeating part is + =. The missing piece is =."),
       ("A A B A A B goes the same way as which row?", "1 1 2 1 1 2", ["1 2 1 2 1 2", "1 2 2 1 2 2"], "First thing, first thing, second thing. Then again."),
       ("5 6 5 6 5 6 goes the same way as which row?", "* + * + * +", ["* * + * * +", "* + + * + +"], "First thing, second thing. Then again."),
       ("Which row is a repeating pattern?", "C D D C D D C D D", ["C D E F G H I J K", "C D C C D D D C C"], "The part C D D comes again and again."),
       ("Which row is not a repeating pattern?", "2 9 4 7 1 8", ["2 9 2 9 2 9", "4 4 7 4 4 7"], "No part of 2 9 4 7 1 8 comes again.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(USE, places(len(USE), 3, 353)), 1):
    ask(f'c-use-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:make-and-use-patterns')
L.check({"what-comes-next": 3, "the-repeating-part": 2, "make-and-use-patterns": 3}, {"what-comes-next": 1, "the-repeating-part": 1, "make-and-use-patterns": 2},
        ['what-comes-next', 'the-repeating-part', 'make-and-use-patterns'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of making a pattern",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Read each pattern slowly, one piece at a time, with a short stop where the blank is. Point to each piece as you say it. Say the symbols by name: + is \"plus\", * is \"star\", = is \"equals\".",
        "The standard asks children to create and use repeating patterns with letters, numbers or symbols. Creating and using are things only you can see. Choosing what comes next on the screen is practice. It does not stand in for them.",
        "What you need to see: your child makes a repeating pattern of their own with letters, numbers or symbols, on paper or with cards or objects, and uses it for something. Using it can be telling you what comes next, asking you for a missing piece and checking your answer, finishing a border, or giving you a clap-and-stamp sequence to follow.",
        "Letter cards, number cards, magnets, stamps or stickers all work if writing is hard. Your child may also tell you what to write or place.",
        "The lesson says the repeating part starts where the pattern starts. That keeps one answer for \"what is the repeating part?\" If your child names the part starting somewhere else, such as B A in A B A B, ask where the pattern starts.",
        "If the pattern your child makes has a slip in it, ask them to say it out loud. Finding and fixing the slip counts.",
        "Your child met AB patterns with colors and shapes in Kindergarten math. Here the pieces are letters, numbers and symbols, the marks a computer works with.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Picking the piece that was said last as what comes next.", "coachingPrompt": "Say the whole pattern. What came after that piece the last time?"},
        {"misconception": "Thinking every row of letters or numbers is a repeating pattern.", "coachingPrompt": "Does any part come again? Show me where it starts over."},
        {"misconception": "Thinking 1 2 3 4 5 6 is a repeating pattern because it follows a rule.", "coachingPrompt": "It does follow a rule. Does anything in it repeat?"},
        {"misconception": "Changing the repeating part halfway through their own pattern.", "coachingPrompt": "What is your repeating part? Say it, then check each one."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud, slowly.",
        "Three questions give a pattern and ask what comes next.",
        "Two questions ask for the repeating part.",
        "Three questions ask your child to build a pattern from a repeating part, find a missing piece, match two patterns that go the same way, or tell a repeating pattern from a row that does not repeat.",
        "The check shows that your child can read and carry on a pattern. It cannot show your child making one and using it. That is what you watch for in \"Apply and explain\", and it is the part the standard is about.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
