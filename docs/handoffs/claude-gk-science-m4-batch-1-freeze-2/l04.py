"""Kindergarten Science M4-L04, SC.K.N.1.1: python3 l04.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(4, 4, "Science Partners: Collecting Information Together",
           {"skill": 'gk.science.n.collect_with_partner', "standard": 'SC.K.N.1.1', "prerequisites": ['SC.K.N.1.2', 'SC.K.N.1.3']})

L.text('goal', 'g-world', "Pip wants to know what lives in the garden. It is a big garden! So Pip works with a partner, Dot. Pip looks under the leaves. Dot looks by the pond. Then they tell each other what they found and put it all on one record. Two partners find out more than one.")
L.text('goal', 'g-goal', "Goal: I can work with a partner to collect information: share the jobs, listen, tell what I found, and put it together.")
L.items('goal', 'g-before', ["You can observe with your senses and say what you notice.", "You can keep a picture record.", "Have a partner: a grown-up, a brother or sister, or a friend.", "Have one sheet of paper and crayons to share. A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Partner', "Someone you work with.")
L.word('g-word2', 'Collect', "To gather things, one by one.")
L.word('g-word3', 'Information', "What you find out by observing.")
L.word('g-word4', 'Share', "To tell your partner what you found, and to let your partner use the tools too.")

L.text('teach', 't-head', "How Partners Collect Information")
L.items('teach', 't-chart', [
    "Plan: decide what to find out, and who does which job.",
    "Observe: each partner looks, counts or listens.",
    "Share: tell your partner what you found. Listen to what your partner found.",
    "Put it together: make one record with what both partners found.",
])
L.text('teach', 't-idea1', "1. Scientists work with partners. Partners can look in more places and notice more things.")
L.text('teach', 't-idea2', "2. Partners share the jobs. One can look while the other draws. One can count the birds while the other counts the bugs.")
L.text('teach', 't-idea3', "3. Partners take turns with the tools. If there is one hand lens, each partner gets a turn.")
L.text('teach', 't-idea4', "4. Partners tell and listen. Tell what you found. Then be quiet and listen to what your partner found.")
L.text('teach', 't-idea5', "5. Partners put it together. If you find 3 and your partner finds 2 more, you have 5 in all. One record shows what both found.")
L.text('teach', 't-idea6', "6. Sometimes partners do not get the same answer. That is fine. Look again or count again together.")
L.text('teach', 't-idea7', "7. Stay safe together. Stay where your grown-up can see you. If you need help, ask a grown-up.")

L.text('worked', 'w1-intro', "Worked Example 1: Pip finds 2 red leaves. Dot finds 2 more red leaves. How many red leaves did the partners find in all?")
L.step('w1-s1', "Put together what both partners found: 2 and 2 more.")
L.step('w1-s2', "2 and 2 more is 4. The partners found 4 red leaves in all.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip looked in the sand and found a shell. Dot looked in the grass and found a feather. Both partners saw a crab. Who found the feather?")
L.step('w2-s1', "Listen for the feather. Dot looked in the grass and found a feather.")
L.step('w2-s2', "Dot found the feather.")
L.text('worked', 'w3-intro', "Worked Example 3: There is one net. Pip and Dot both want to use it first. What should the partners do?")
L.step('w3-s1', "There is one net and two partners.")
L.step('w3-s2', "They should take turns.")


def total(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} How many did the partners find in all?", put(str(right), [str(w) for w in wrongs], place), place, why, where, **more)


def who(id, story, ask, right, place, why, where, **more):
    opts = ["Pip", "Dot", "Both partners"]
    L.one(id, f"{story} {ask}", put(opts[right], [o for o in opts if o != opts[right]], place), place, why, where, **more)


def team(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} What should the partners do?", put(right, wrongs, place), place, why, where, **more)


total('gp1', "Pip finds 2 red leaves. Dot finds 2 more red leaves.", 4, [3, 5], 2, "2 and 2 more is 4.", 'guided', hint="Put together what both partners found. Use your fingers.")
who('gp2', "Pip looked in the sand and found a shell. Dot looked in the grass and found a feather. Both partners saw a crab.", "Who found the feather?", 1, 3, "Dot looked in the grass and found a feather.", 'guided', hint="Listen again for the feather. Whose name comes with it?")
team('gp3', "There is one net. Pip and Dot both want to use it first.", "Take turns", ["Stop working", "Ask a grown-up for help"], 1, "With one tool and two partners, take turns.", 'guided', hint="There is one net. How can both get to use it?")

total('ip1', "Pip counts 3 snails on the wall. Dot counts 1 more snail on the path.", 4, [5, 6], 1, "3 and 1 more is 4.", 'independent')
total('ip2', "Pip finds 4 acorns. Dot finds 4 more acorns.", 8, [6, 7], 3, "4 and 4 more is 8.", 'independent')
who('ip3', "Pip looked in the sand and found a shell. Dot looked in the grass and found a feather. Both partners saw a crab.", "Who saw the crab?", 2, 1, "Both partners saw a crab.", 'independent')
who('ip4', "Pip listened at the window and heard a dog. Dot listened at the door and heard a bell. Both partners heard the rain.", "Who heard the dog?", 0, 2, "Pip listened at the window and heard a dog.", 'independent')
team('ip5', "Pip tells about the bug Pip found. Dot found a bug too and has not had a turn to tell.", "Let Dot tell, and listen", ["Let Pip tell it all again", "Go home"], 2, "Partners take turns telling, and they listen.", 'independent')
team('ip6', "Pip says the caterpillar has 6 stripes. Dot says it has 7 stripes.", "Count again together", ["Stop being partners", "Pick the bigger number"], 3, "When partners get different answers, they count again together.", 'independent')
L.one('ip7', "Pip looks only by the pond. Pip and Dot together look by the pond and under the leaves. Who can find out more?", ["Pip alone", "Pip and Dot together", "It is the same"], 2,
      "Two partners can look in more places and find out more.", 'independent')
L.one('ip8', "Pip found 2 worms. Dot found 3 beetles. What should the partners' one record show?", ["2 worms and 3 beetles", "Only the 2 worms", "Only the 3 beetles"], 1,
      "One record shows what both partners found.", 'independent')

L.written('ae1', "Work with a partner. Pick a question, such as \"What is in our yard?\" or \"What is in this room?\" Plan who looks where. Each partner looks and counts in one place. Then tell each other what you found. Listen to your partner. Draw what both of you found on one sheet of paper. Tell a grown-up one thing you found and one thing your partner found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Works with a real partner, and the two plan who looks where.", "Does their own part: looks or counts in their place.",
           "Tells the partner what they found, and listens without talking over the partner. Words, signs, pointing, pictures and a device all count for telling.", "Shares the paper and crayons, and takes turns.",
           "The one record shows things from both partners.", "Can say one thing they found and one thing the partner found."],
          "My partner was my sister. I looked by the fence. She looked by the steps. I found 2 rocks and 1 ant. She found 3 leaves. We drew them all on one paper.", 'apply')
L.written('ext1', "Do it again with a new question, and swap places: look where your partner looked last time. This time count one kind of thing each, such as doors and windows. Put the two numbers on one record. Tell a grown-up how many each of you found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Works with a partner again and looks in the place the partner had last time.", "Each partner counts one kind of thing.", "One record shows both numbers.", "Tells how many each partner found. Words, signs, pointing and a device all count."],
          "I counted doors. I found 4. My dad counted windows. He found 6. We put both on our paper.", 'extension')

# The right total is the smallest choice four times, the middle one four times and the biggest one four times.
TOTALS = [("Pip counts 3 birds on the fence. Dot counts 2 more birds on the grass.", 5, [6, 7], "3 and 2 more is 5."),
          ("Pip finds 1 feather. Dot finds 2 more feathers.", 3, [2, 4], "1 and 2 more is 3."),
          ("Pip counts 4 ants on a log. Dot counts 3 more ants on a rock.", 7, [5, 6], "4 and 3 more is 7."),
          ("Pip finds 2 shells. Dot finds 4 more shells.", 6, [7, 8], "2 and 4 more is 6."),
          ("Pip counts 5 fish in the pond. Dot counts 1 more fish under the lily pad.", 6, [5, 7], "5 and 1 more is 6."),
          ("Pip finds 3 pine cones. Dot finds 3 more pine cones.", 6, [4, 5], "3 and 3 more is 6."),
          ("Pip counts 1 frog on a rock. Dot counts 1 more frog in the reeds.", 2, [3, 4], "1 and 1 more is 2."),
          ("Pip finds 5 seeds. Dot finds 2 more seeds.", 7, [6, 8], "5 and 2 more is 7."),
          ("Pip counts 4 bees on the roses. Dot counts 5 more bees on the daisies.", 9, [7, 8], "4 and 5 more is 9."),
          ("Pip finds 2 worms. Dot finds 3 more worms.", 5, [6, 7], "2 and 3 more is 5."),
          ("Pip counts 6 ducks on the pond. Dot counts 2 more ducks on the bank.", 8, [7, 9], "6 and 2 more is 8."),
          ("Pip finds 5 rocks. Dot finds 5 more rocks.", 10, [8, 9], "5 and 5 more is 10.")]
for n, ((story, right, wrongs, why), place) in enumerate(zip(TOTALS, places(len(TOTALS), 3, 191)), 1):
    total(f'c-total-{n}', story, right, wrongs, place, why, 'pool:how-many-in-all')

# Four stories, three questions each: one thing Pip found, one thing Dot found, and one thing both found.
WHO = [("Pip looked by the pond and saw a frog. Dot looked in the tree and saw a nest. Both partners saw a butterfly.",
        ["Who saw the frog?", "Who saw the nest?", "Who saw the butterfly?"],
        ["Pip looked by the pond and saw a frog.", "Dot looked in the tree and saw a nest.", "Both partners saw a butterfly."]),
       ("Dot looked under a rock and found a worm. Pip looked under a log and found a beetle. Both partners found ants.",
        ["Who found the beetle?", "Who found the worm?", "Who found ants?"],
        ["Pip looked under a log and found a beetle.", "Dot looked under a rock and found a worm.", "Both partners found ants."]),
       ("Both partners heard a bird sing. Pip listened by the gate and also heard a truck. Dot listened by the barn and also heard a cow.",
        ["Who heard the truck?", "Who heard the cow?", "Who heard the bird?"],
        ["Pip listened by the gate and heard a truck.", "Dot listened by the barn and heard a cow.", "Both partners heard a bird sing."]),
       ("Dot felt the bark of a tree. It was rough. Pip felt a leaf. It was smooth. Both partners felt the moss. It was soft.",
        ["Who felt something smooth?", "Who felt something rough?", "Who felt something soft?"],
        ["Pip felt a smooth leaf.", "Dot felt rough bark.", "Both partners felt soft moss."])]
ROWS = [(story, asks[k], k, whys[k]) for story, asks, whys in WHO for k in range(3)]
for n, ((story, ask, k, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 192)), 1):
    who(f'c-who-{n}', story, ask, k, place, why, 'pool:who-found-it')

# Three sets of three questions with the same three choices, each the answer once.
TEAM = [(["Take turns using the lens", "Listen to each other", "Ask a grown-up for help"],
         ["There is one hand lens. Pip and Dot both want to look through it first.",
          "Pip and Dot both talk at the same time. Not one of them can hear what the other found.",
          "The lid of the bug jar is stuck tight. Pip and Dot have both tried, and it will not open."],
         ["With one lens and two partners, take turns using the lens.", "Partners listen, so each can hear what the other found.", "When partners cannot do it safely alone, they ask a grown-up."]),
        (["Tell each other", "Count again together", "Draw it on their record"],
         ["Pip found a ladybug under a leaf. Dot found a snail by the wall. Not one of them knows what the other found.",
          "Pip counts 4 petals on the flower. Dot counts 5 petals on the same flower.",
          "Pip and Dot agree that there are 6 rocks. They do not want to forget."],
         ["Partners tell each other what they found.", "When partners get different answers, they count again together.", "A record helps partners remember."]),
        (["Split the job", "Hold it together", "Swap jobs"],
         ["There are two trees to look at before lunch, and not much time.",
          "The long paper record is light, but it is very wide. When one partner holds it up to show the class, the ends flop down.",
          "Pip has done all the drawing. Dot has done all the counting. Dot would like to draw now."],
         ["Splitting the job, one tree each, lets partners look at both trees in time.", "With a partner holding each end, the wide paper stays up.", "Partners swap jobs so each gets a turn."])]
ROWS = [(stories[k], choices[k], [c for c in choices if c != choices[k]], whys[k]) for choices, stories, whys in TEAM for k in range(3)]
for n, ((story, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 193)), 1):
    team(f'c-team-{n}', story, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-partners-do')
L.check({"how-many-in-all": 3, "who-found-it": 3, "what-partners-do": 2}, {"how-many-in-all": 1, "who-found-it": 2, "what-partners-do": 1},
        ['how-many-in-all', 'who-found-it', 'what-partners-do'])

NOTES = {
    "estimatedTimeMinutes": "25 minutes, in one or two short sittings, with about 10 minutes of partner work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Your child needs a partner for this lesson: you, a brother or sister, or a friend. You also need one sheet of paper and crayons to share.",
        "Teach four steps: plan, observe, share, put it together.",
        "If you are the partner, do your own part for real. Find things, tell about them, and let your child tell you theirs. Do not do your child's part.",
        "Practice the two hard parts: listening without talking over a partner, and saying what the partner found.",
        "The \"how many in all\" questions use small numbers to 10. Fingers or counters are fine.",
        "Safety: both partners stay where you can see them. Look first, and touch plants or animals only when you say it is safe.",
        "\"Apply and explain\" needs real partner work. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the shared record.",
        "A child who does not speak can share with pointing, signs, pictures or a device. A child who is blind or has low vision can collect by touch and sound while the partner collects by sight, and each tells the other.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a partner is someone who watches while they do all the work.", "coachingPrompt": "What will your partner's job be? What will your job be?"},
        {"misconception": "Telling only what they found and leaving out the partner's finds.", "coachingPrompt": "What did your partner find? Let's put that on the record too."},
        {"misconception": "Thinking that a different count from a partner means someone is bad at it.", "coachingPrompt": "Scientists get different answers too. What can you two do to check?"},
        {"misconception": "Holding on to the tool or the crayons.", "coachingPrompt": "There is one lens and two of you. How can you both use it?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell how many each partner found and ask how many they found in all. The totals are 10 or less.",
        "Three questions tell what Pip found, what Dot found and what both found, and ask who found one of the things.",
        "Two questions tell about a problem partners have and ask what they should do, such as take turns with a tool, listen, or count again together.",
        "The check shows that your child understands how partners put information together. A child can pass it on the counting and who-found-it questions alone, so working with a real partner, and saying what the partner found, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
