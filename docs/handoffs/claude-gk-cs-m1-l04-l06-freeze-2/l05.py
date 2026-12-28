"""Kindergarten Computer Science M1-L05, SC.K.CO.1.5: python3 l05.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 5, "Find the Letters: Cat, Dog and Other Short Words on the Keyboard",
           {"skill": 'gk.computer-science.co.keyboard_cvc_words', "standard": 'SC.K.CO.1.5', "prerequisites": ['SC.K.CO.1.1', 'SC.K.CO.1.7']})

L.text('goal', 'g-world', "Beeper the robot wants to type the word cat. Beeper looks at the keyboard. So many keys! The letters are not in ABC order. Where is the C? Beeper says the sounds slowly: c, a, t. Three sounds. Three keys to find.")
L.text('goal', 'g-goal', "Goal: I can find the keys for a short word like cat or dog, and press them in order.")
L.items('goal', 'g-before', ["You can say the sounds in a short word, such as c, a, t for cat.", "You know how to care for a device: clean, dry hands and a gentle touch.", "Ask a grown-up before you touch a computer, a tablet or a phone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Key', "One button on a keyboard.")
L.word('g-word2', 'Type', "To press keys to make letters show on the screen.")
L.word('g-word3', 'Space bar', "The long key at the bottom. It makes a space.")
L.word('g-word4', 'Backspace', "The key that takes away the last letter. On some keyboards it says Delete.")

L.text('teach', 't-head', "Typing a Short Word")
L.items('teach', 't-chart', [
    "Say the word slowly. Hear each sound: c, a, t.",
    "Find the key for the first sound. Press it gently, one time.",
    "Find the key for the middle sound. Press it.",
    "Find the key for the last sound. Press it.",
    "Look at the screen. Read your word.",
])
L.text('teach', 't-idea1', "1. A keyboard has rows of keys. Each letter has its own key.")
L.text('teach', 't-idea2', "2. On the lab's keyboard, as on most keyboards, the letter keys are not in ABC order. They are mixed up. To find a letter, look along each row slowly.")
L.text('teach', 't-idea3', "3. The keys on the lab's keyboard show big letters, like C. On Beeper's screen a small c shows. On your computer the letter may come out big or small. Big C and small c are the same letter. Both are fine.")
L.text('teach', 't-idea4', "4. One press makes one letter. Press gently and let go.")
L.text('teach', 't-idea5', "5. The word cat has three sounds: a first sound, a middle sound and a last sound. In the short words in this lesson, each sound has one letter. Press the three keys in order: C, then A, then T.")
L.text('teach', 't-idea6', "6. Order matters. C, A, T makes cat. If you press the same keys in another order, such as A, C, T, you get act, not cat.")
L.text('teach', 't-idea7', "7. The space bar is the long key at the bottom. Press it once to make a space after a word.")
L.text('teach', 't-idea8', "8. Did you press the wrong key? Press Backspace one time. It takes away the last letter. Then press the right key.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper wants to type the word dog. Which key does Beeper press first?")
L.step('w1-s1', "Say it slowly: d, o, g. The first sound is d.")
L.step('w1-s2', "The letter for that sound is D. Beeper finds the D key and presses it first.")
L.text('worked', 'w2-intro', "Worked Example 2: Ana presses three keys: S, then U, then N. Which word shows on the screen?")
L.step('w2-s1', "The letters show in the order she pressed them: s, u, n.")
L.step('w2-s2', "Put the sounds together: sun. The word is sun.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper wanted cat but typed cap. What should Beeper do?")
L.step('w3-s1', "The last letter is wrong. Beeper presses Backspace one time. Now the screen shows ca.")
L.step('w3-s2', "Beeper presses T. Now the screen shows cat.")

ASK = {'first': "Which key does {who} press first?", 'middle': "Which key is for the middle sound?", 'last': "Which key does {who} press last?"}
SAY = {'first': "The first sound in {w} is the sound of the letter {k}.", 'middle': "The middle sound in {w} is the sound of the letter {k}.", 'last': "The last sound in {w} is the sound of the letter {k}."}


def key(id, who, word, which, place, where, **more):
    """The three choices are the word's own three letters, so only the order of the sounds decides."""
    letters = list(word.upper())
    right = letters[{'first': 0, 'middle': 1, 'last': 2}[which]]
    others = [x for x in letters if x != right]
    assert len(set(letters)) == 3, word
    L.one(id, f"{who} wants to type the word {word}. " + ASK[which].format(who=who), put(right, others, place), place, SAY[which].format(w=word, k=right), where, **more)


def typed(id, who, word, wrongs, place, where, **more):
    a, b, c = word.upper()
    L.one(id, f"{who} presses three keys: {a}, then {b}, then {c}. Which word shows on the screen?", put(word, wrongs, place), place,
          f"The letters show in the order they were pressed: {word[0]}, {word[1]}, {word[2]}. That makes {word}.", where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


key('gp1', "Beeper", 'leg', 'first', 2, 'guided', hint="Say it slowly: l, e, g. What is the first sound?")
typed('gp2', "Ana", 'jet', ['net', 'jot'], 3, 'guided', hint="Say the sounds in order: j, e, t.")
tell('gp3', "Beeper typed a word and wants a space after it. Which key makes a space?", "The long key at the bottom", ["The letter A key", "The letter Z key"], 1,
     "The space bar is the long key at the bottom. It makes a space.", 'guided', hint="It is the biggest key.")

key('ip1', "Ana", 'hop', 'first', 1, 'independent')
key('ip2', "Beeper", 'mud', 'middle', 3, 'independent')
key('ip3', "Ana", 'win', 'last', 2, 'independent')
typed('ip4', "Beeper", 'kit', ['kid', 'bit'], 2, 'independent')
typed('ip5', "Ana", 'ten', ['tan', 'hen'], 1, 'independent')
typed('ip6', "Beeper", 'hug', ['hog', 'bug'], 3, 'independent')
tell('ip7', "How many keys do you press to type the word red?", "Three", ["One", "Six"], 2, "Red has three letters: r, e, d. One key for each letter makes three keys.", 'independent')
tell('ip8', "Ana presses the M key on the lab's keyboard one time and lets go. What shows on Beeper's screen?", "One letter m", ["The word map", "Three letters m"], 3, "One press makes one letter.", 'independent')

L.written('ae1', "Work with a grown-up at a real keyboard. Ask first, and use clean, dry hands. One: say the sounds in cat. Two: find the keys C, A and T, and press them in order, gently. Read the word on the screen. Three: press the space bar. Then type dog. Four: think of one more short word and type it. Tell a grown-up how you found each key. Pointing at a drawing of a keyboard is good practice, but it is not this job: use real keys. On a screen, a grown-up may type what you tell them about it. On the printed page, write or draw the words you typed.",
          ["Before the keyboard: says the three sounds in a short word such as cat. If your child cannot do this yet, practise sounds first and come back.", "Asks first, and has clean, dry hands.",
           "On a real keyboard, finds and presses the keys for cat in order, one gentle press each. Capital or small letters on the screen both count.", "Finds and presses the keys for dog, and for one more short word of their own.",
           "Reads back at least one typed word from the screen.", "A drawn or printed keyboard was used for practice only, not for this check."],
          "I said c, a, t. I looked along the rows and found C at the bottom. I pressed C, A and T. The screen said cat. Then I typed dog and my own word, sun.", 'apply')
L.written('ext1', "Type a list of three short words that go together, such as three animals (cat, dog, pig) or three things in a kitchen (pot, pan, cup). Press the space bar between the words. If a letter is wrong, fix it with Backspace. Read your list to a grown-up. On a screen, a grown-up may type what you say about your list. On the printed page, write your three words.",
          ["Types three short words on a real keyboard.", "Puts a space between the words with the space bar.", "Fixes at least one mistake with Backspace, or types all three with no mistake.", "Reads the words back."],
          "I typed cat dog pig. I pressed the long key to make the spaces. I typed pog first. I pressed Backspace three times and typed pig.", 'extension')

# The word is said; the three choices are its own three letters. First, middle and last are each asked four times.
# The twelve words use twelve letters, each in three words and each the right answer once, so no letter is a better
# guess than another.
WORDS = [('Beeper', 'pig', 'first'), ('Ana', 'dog', 'middle'), ('Beeper', 'pad', 'last'), ('Ana', 'not', 'first'), ('Beeper', 'dip', 'middle'), ('Ana', 'mob', 'last'),
         ('Beeper', 'gum', 'first'), ('Ana', 'bat', 'middle'), ('Beeper', 'sit', 'last'), ('Ana', 'man', 'first'), ('Beeper', 'sun', 'middle'), ('Ana', 'bus', 'last')]
for n, ((who, word, which), place) in enumerate(zip(WORDS, places(len(WORDS), 3, 151)), 1):
    key(f'c-key-{n}', who, word, which, place, 'pool:which-key')

# Three keys are told in order; the child picks the word. The twelve questions are four sets of three: the same three
# words are offered in all three questions of a set, with different keys pressed, so each word is right once and wrong
# twice. Picking the most common letter in each place across the choices (Chad, room #3781) names one word of a set at
# most, so that rule is right in at most 4 of 12, and in two of the sets no word has a majority at all.
SETS = [('pan', 'pin', 'pit'), ('bat', 'bit', 'but'), ('bug', 'rug', 'run'), ('hen', 'pen', 'ten')]
WHO = ['Ana', 'Beeper']
TYPED = [(WHO[(i + j) % 2], group[i], [w for w in group if w != group[i]]) for i in range(3) for j, group in enumerate(SETS)]
# Places are set by hand: in the two sets with a majority word, and in the two without, the right word is first,
# second and third twice each, so a rule that breaks ties by place gains nothing.
PLACES = [1, 3, 3, 1, 3, 2, 2, 2, 1, 3, 2, 1]
for n, ((who, word, wrongs), place) in enumerate(zip(TYPED, PLACES), 1):
    typed(f'c-word-{n}', who, word, wrongs if n % 2 else wrongs[::-1], place, 'pool:which-word-was-typed')

# How a keyboard works.
FACTS = [("Ana presses the C key on the lab's keyboard one time and lets go. What shows on Beeper's screen?", "One letter c", ["The word cat", "Three letters c"], "One press makes one letter."),
         ("Which key makes a space between two words?", "The long key at the bottom", ["The S key", "The first key in the top row"], "The space bar is the long key at the bottom."),
         ("Beeper wanted cat but typed cas. Which key takes away the last letter?", "Backspace", ["The space bar", "The T key, pressed two times"], "Backspace takes away the last letter."),
         ("On the lab's keyboard, Ana presses the T key, lets go, and presses it one more time. How many letters show on Beeper's screen?", "Two", ["One", "Four"], "One press makes one letter, so two presses make two letters."),
         ("How many keys does Beeper press to type the word sun?", "Three", ["One", "Six"], "Sun has three letters: s, u, n. That is three keys."),
         ("Are the letter keys on the lab's keyboard in ABC order?", "No, they are mixed up", ["Yes, from A to Z", "Yes, but backward from Z to A"], "On the lab's keyboard, as on most keyboards, the letter keys are mixed up."),
         ("How should you press a key?", "Gently, one time", ["As hard as you can", "Hold it down and count to ten"], "Press a key gently and let go. One press makes one letter."),
         ("Ana cannot find the G key. What should she do?", "Look along each row slowly", ["Press all the keys", "Turn the keyboard over"], "To find a letter, look along each row slowly."),
         ("Ana wants to type hen. She has pressed H, then E. How many more keys does she need?", "One", ["Two", "Three"], "Hen is h, e, n. She still needs N. That is one more key."),
         ("Beeper presses T, then A, then C. Beeper wanted the word cat. What went wrong?", "The keys were in the wrong order", ["The keys were pressed too gently", "The word cat has no letter A"], "Order matters. Cat is C, then A, then T.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(FACTS, places(len(FACTS), 3, 153)), 1):
    tell(f'c-fact-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-a-keyboard-works')
L.check({"which-key": 3, "which-word-was-typed": 3, "how-a-keyboard-works": 2}, {"which-key": 2, "which-word-was-typed": 1, "how-a-keyboard-works": 1},
        ['which-key', 'which-word-was-typed', 'how-a-keyboard-works'])

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes, in two short sittings, with about 10 minutes at a real keyboard",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Readiness check first, away from the keyboard: say \"cat\" and ask your child to say its sounds, c, a, t. Try \"dog\" and \"sun\". If your child cannot yet say the sounds and name their letters, this lesson is too early. Practise letter sounds and come back. Nothing is lost by waiting.",
        "Keep the habits: your child asks you before touching the device, and uses clean, dry hands and a gentle touch.",
        "Open a blank page for typing yourself, in a notes or writing program with nothing else on the screen. Your child needs no account and no password, and nothing here needs the internet. Press one key yourself first to see what your device does. Do not change any settings for this lesson.",
        "Devices differ. Many keyboards show capital letters on the keys and type small ones. Some tablets and programs make the first letter a capital, show small letters on the keys, or do something else when a key is held down. Whatever yours does is fine: Cat, cat and CAT all count. Tell your child before the first press what to expect on your device. The questions on the screen are about the keyboard in Beeper's lab.",
        "Let your child hunt. Do not point to the key at once. Say, \"Look along the top row. Now the middle row.\" Finding the letter is the exploring this lesson asks for. One finger is fine. This is not a typing-speed lesson.",
        "Your keyboard may say Delete where this lesson says Backspace. A tablet's on-screen keyboard counts as a real keyboard for this lesson if that is what you have.",
        "What you must see: your child finding and pressing the letters of three short words (cat, dog and one of their own) on a real keyboard while you watch, after saying the sounds away from the keyboard. Matching printed letters to keys is not enough alone: the sounds come first. A drawn or printed keyboard is good practice, and the questions on the screen practise the order of the letters, but neither one is the exploration. Tick each line of the answer key in \"Apply and explain\" as you see it. The app keeps what is typed there and does not mark it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Expecting the keys to be in ABC order and giving up when A is not first.", "coachingPrompt": "The keys are mixed up. Let us look along one row at a time. Is it in this row?"},
        {"misconception": "Holding a key down instead of pressing and letting go.", "coachingPrompt": "Press and let go, like tapping a drum once. How many letters did you get?"},
        {"misconception": "Thinking the key is wrong because the letter on the key and the letter on the screen are not the same size.", "coachingPrompt": "Big C and small c: are they the same letter? Then it is right."},
        {"misconception": "Pressing the right letters in the wrong order.", "coachingPrompt": "Say the word slowly. Which sound comes first?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud. Say the word normally, without stretching out its sounds, and say the letter names for the choices.",
        "Three questions name a short word and ask which key is pressed first, which is for the middle sound, or which is pressed last. The three choices are the word's own three letters.",
        "Three questions tell three keys in order and ask which word shows on the screen. The same three words are the choices in three different questions, with a different one right each time.",
        "Two questions ask how the keyboard in Beeper's lab works: the space bar, Backspace, one press for one letter, and the mixed-up order of the keys.",
        "The check shows that your child can match the sounds of a short word to letters in order. It cannot see your child find and press real keys. That is for you to see in \"Apply and explain\", and it is the part the standard asks for.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
