"""Kindergarten Computer Science M3-L06, SC.K.PE.3.1: python3 l06.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 6, "Sort It Out: Arranging Things into Groups",
           {"skill": 'gk.computer-science.pe.arrange_or_sort_information', "standard": 'SC.K.PE.3.1', "prerequisites": []})

L.text('goal', 'g-world', "The Starhop is back with a heap of space rocks. Big ones, small ones, red ones and gray ones are all mixed up. \"I cannot find anything,\" says Cosmo. \"Let us sort them. Red rocks in this bin. Gray rocks in that bin.\" Now Cosmo can find a red rock right away.")
L.text('goal', 'g-goal', "Goal: I can sort things into groups by a rule, and put things in order.")
L.items('goal', 'g-before', ["Think of colors, sizes and kinds of things.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sort', "To put things that are alike together in groups.")
L.word('g-word2', 'Group', "Things that go together.")
L.word('g-word3', 'Rule', "Here, what makes the things in a group alike, such as \"all red.\"")
L.word('g-word4', 'Arrange', "To put things in an order, such as smallest to biggest.")

L.text('teach', 't-head', "Sort and Arrange")
L.items('teach', 't-chart', [
    "Sort by color: red things here, blue things there.",
    "Sort by size: big things here, small things there.",
    "Sort by kind: balls here, cups there.",
    "Arrange in order: smallest to biggest, counting order or ABC order.",
])
L.text('teach', 't-idea1', "1. To sort is to put things that are alike together in groups.")
L.text('teach', 't-idea2', "2. Every sort has a rule. The rule tells what makes the things in a group alike. \"All the red ones\" is a rule.")
L.text('teach', 't-idea3', "3. You can sort by color, by size or by kind of thing. The same heap can be sorted in more than one way.")
L.text('teach', 't-idea4', "4. To sort one thing, look only at what the rule asks. If the rule is color, a big red rock goes with the red things. Its size does not matter.")
L.text('teach', 't-idea5', "5. To find the rule someone used, look at one group. Ask, \"What is the same about all of these?\" Then check the other group.")
L.text('teach', 't-idea6', "6. To arrange is to put things in an order. Numbers can go in counting order: 1, 2, 3. Things can go from smallest to biggest. Names can go in ABC order by their first letter.")
L.text('teach', 't-idea7', "7. Sorting and arranging help you find things fast, count them and see what you have.")
L.text('teach', 't-idea8', "8. Computers sort and arrange too. A tablet can show names in ABC order, or photos in the order they were taken. People wrote the instructions that tell it how.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo sorts rocks by color into a red bin and a gray bin. Where does a small red rock go?")
L.step('w1-s1', "The rule is color. Look only at the color. The rock is red.")
L.step('w1-s2', "It goes in the red bin. Its size does not matter.")
L.text('worked', 'w2-intro', "Worked Example 2: Group one has a big red ball and a big blue cup. Group two has a small red ball and a small blue cup. What rule was used?")
L.step('w2-s1', "Look at group one. Both things are big. They are not the same color and not the same kind of thing.")
L.step('w2-s2', "Check group two. Both things are small. The rule is size.")
L.text('worked', 'w3-intro', "Worked Example 3: Cosmo has number cards 3, 1 and 2. How can Cosmo arrange them in counting order?")
L.step('w3-s1', "Counting order starts with the smallest number: 1.")
L.step('w3-s2', "Then 2, then 3. The order is 1, 2, 3.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What does \"sort\" mean?", "Put things that are alike together", ["Mix everything up", "Throw things away"], 3,
    "To sort is to put things that are alike together in groups.", 'guided', hint="What did Cosmo do with the rocks?")
ask('gp2', "Cosmo sorts by color into a red bin and a gray bin. Where does a big gray rock go?", "The gray bin", ["The red bin", "On the floor"], 1,
    "The rule is color. The rock is gray.", 'guided', hint="Look only at the color.")
ask('gp3', "One group has a red sock and a red hat. The other has a green sock and a green hat. What rule was used?", "Color", ["Size", "Kind of thing"], 2,
    "The things in each group are the same color.", 'guided', hint="What is the same about the things in one group?")

ask('ip1', "What is a group?", "Things that go together", ["One thing alone", "A kind of bin"], 2, "A group is things that go together.", 'independent')
ask('ip2', "Sam sorts by size into a big box and a small box. Where does a small blue car go?", "The small box", ["The big box", "The blue box"], 1, "The rule is size. The car is small.", 'independent')
ask('ip3', "Can the same heap of things be sorted in more than one way?", "Yes. By color, or by size", ["No. Only one way works", "No. Heaps cannot be sorted"], 3, "The same heap can be sorted by color, by size or by kind.", 'independent')
ask('ip4', "Which row is in counting order?", "1, 2, 3", ["2, 1, 3", "3, 1, 2"], 2, "Counting order starts with the smallest number.", 'independent')
ask('ip5', "What does \"arrange\" mean?", "Put things in an order", ["Hide things", "Break things"], 1, "To arrange is to put things in an order.", 'independent')
ask('ip6', "Mia sorts her crayons by color. How does that help?", "She can find a color fast", ["Her crayons get longer", "Her crayons turn blue"], 3, "Sorting helps you find things fast.", 'independent')
ask('ip7', "Which names are in ABC order?", "Ana, Ben, Cam", ["Cam, Ana, Ben", "Ben, Cam, Ana"], 1, "A comes first, then B, then C.", 'independent')
ask('ip8', "How do you find the rule someone used to sort?", "Ask what is the same in one group", ["Count the bins", "Mix the groups up"], 2, "Look at one group and ask what is the same about all of the things in it.", 'independent')

L.written('ae1', "Sort real things, with a grown-up. Get a small heap of safe things, such as socks, blocks, toy animals or spoons. One: sort them into groups. Tell your grown-up your rule. Two: mix them up and sort them again with a new rule. Three: choose three or four of them and arrange them in an order, such as smallest to biggest. Tell the order you used. If you cannot move the things yourself, tell or show your grown-up where each one goes. A grown-up may type what you did. On the printed page, you may draw your groups.",
          ["Sorts real things into groups and states the rule.", "Every thing in a group fits the rule, or the child moves the ones that do not.", "Sorts the same things again by a second, different rule.",
           "Arranges three or four things in an order and says what the order is.", "Any sensible rule is accepted, such as things I like and things I do not. Directing you to move the things counts."],
          "First I sorted the socks by color. Then I sorted them by big socks and little socks. Then I put three blocks in a line, small, medium, big.", 'apply')
L.written('ext1', "Play \"What is my rule?\" Your grown-up sorts a few things into two groups and does not say the rule. You look at the groups and tell the rule. Then swap: you sort, and your grown-up finds your rule. A grown-up may type the rules. On the printed page, draw one of the sorts.",
          ["Finds the grown-up's rule, or a rule that fits the groups just as well.", "Sorts things by a rule of their own without saying it.", "Says whether the grown-up's answer fits.", "Explains what is the same about the things in a group."],
          "Dad put the spoon and the key and the coin together. I said they are all metal. Then I did soft things and hard things and he got it.", 'extension')

# A sorting rule and its three groups are given, then one thing. The child picks its group. The thing often has
# another feature that the rule does not ask about.
WHERE = [("Cosmo sorts rocks by color. There is a red bin, a gray bin and a black bin. Where does a big gray rock go?", "The gray bin", ["The red bin", "The black bin"], "The rule is color. The rock is gray."),
         ("Sam sorts toys by size. There is a big box, a middle box and a small box. Where does a big yellow duck go?", "The big box", ["The small box", "The middle box"], "The rule is size. The duck is big."),
         ("Mia sorts cards by kind. There is an animal pile, a food pile and a toy pile. Where does a card with a banana go?", "The food pile", ["The animal pile", "The toy pile"], "The rule is kind. A banana is a food."),
         ("Ben sorts buttons by color. There is a green cup, a white cup and a blue cup. Where does a tiny white button go?", "The white cup", ["The green cup", "The blue cup"], "The rule is color. The button is white."),
         ("Ana sorts animal cards by legs. There is a pile for two legs, a pile for four legs and a pile for no legs. Where does a fish card go?", "The pile for no legs", ["The pile for two legs", "The pile for four legs"], "The rule is legs. A fish has no legs."),
         ("Leo sorts cards. There is a pile for letters, a pile for numbers and a pile for pictures. Where does a card with a red 7 go?", "The pile for numbers", ["The pile for letters", "The pile for pictures"], "7 is a number."),
         ("Tam sorts word cards by first letter. There is a B box, a C box and a D box. Where does the word \"dog\" go?", "The D box", ["The B box", "The C box"], "The rule is the first letter. \"Dog\" starts with D."),
         ("Cosmo sorts rocks by size. There is a bin for big rocks, a bin for middle rocks and a bin for small rocks. Where does a small red rock go?", "The bin for small rocks", ["The bin for big rocks", "The bin for middle rocks"], "The rule is size. The rock is small."),
         ("Sam sorts shapes. There is a tray for circles, a tray for squares and a tray for triangles. Where does a big blue square go?", "The tray for squares", ["The tray for circles", "The tray for triangles"], "The rule is shape. It is a square."),
         ("Mia sorts cards by kind. There is a pile for things that fly, a pile for things that swim and a pile for things that roll. Where does a card with a bird go?", "The pile for things that fly", ["The pile for things that swim", "The pile for things that roll"], "A bird flies."),
         ("Ben sorts socks by color. There is a red pile, a blue pile and a green pile. Where does a long green sock go?", "The green pile", ["The red pile", "The blue pile"], "The rule is color. The sock is green."),
         ("Ana sorts animal cards by legs. There is a pile for two legs, a pile for four legs and a pile for no legs. Where does a card with a cat go?", "The pile for four legs", ["The pile for two legs", "The pile for no legs"], "The rule is legs. A cat has four legs.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(WHERE, places(len(WHERE), 3, 361)), 1):
    ask(f'c-where-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:where-does-it-go')

# Two groups of two things are described in full: size, color and kind. Exactly one of the three is the same inside
# each group. The three choices are the same in every question, and each is right four times.
def groups(rule, kinds, colors):
    (k1, k2), (c1, c2) = kinds, colors
    if rule == 'color':
        g1, g2 = f"a big {c1} {k1} and a small {c1} {k2}", f"a big {c2} {k1} and a small {c2} {k2}"
        why = f"The things in group one are both {c1}. The things in group two are both {c2}."
    elif rule == 'size':
        g1, g2 = f"a big {c1} {k1} and a big {c2} {k2}", f"a small {c1} {k1} and a small {c2} {k2}"
        why = "The things in group one are both big. The things in group two are both small."
    else:
        g1, g2 = f"a big {c1} {k1} and a small {c2} {k1}", f"a big {c1} {k2} and a small {c2} {k2}"
        why = f"Group one is all {k1}s. Group two is all {k2}s."
    return g1, g2, why


RULES = {'color': "By color", 'size': "By size", 'kind': "By kind of thing"}
SETS = [('color', ('ball', 'cup'), ('red', 'blue'), "Sam"), ('size', ('block', 'car'), ('green', 'yellow'), "Mia"), ('kind', ('sock', 'hat'), ('red', 'white'), "Ben"),
        ('size', ('spoon', 'bowl'), ('blue', 'pink'), "Ana"), ('kind', ('star', 'moon'), ('gold', 'gray'), "Cosmo"), ('color', ('boat', 'truck'), ('green', 'orange'), "Leo"),
        ('kind', ('button', 'bead'), ('black', 'yellow'), "Tam"), ('color', ('leaf', 'rock'), ('brown', 'gray'), "Sam"), ('size', ('bear', 'duck'), ('white', 'brown'), "Mia"),
        ('color', ('kite', 'flag'), ('purple', 'red'), "Ben"), ('size', ('box', 'bag'), ('blue', 'green'), "Ana"), ('kind', ('bell', 'drum'), ('pink', 'orange'), "Leo")]
for n, ((rule, kinds, colors, who), place) in enumerate(zip(SETS, places(len(SETS), 3, 362)), 1):
    g1, g2, why = groups(rule, kinds, colors)
    wrongs = [RULES[r] for r in RULES if r != rule]
    ask(f'c-rule-{n}', f"{who} sorts four things into two groups. Group one: {g1}. Group two: {g2}. How did {who} sort them?", RULES[rule],
        wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-is-the-rule')

# Putting things in order, and what sorting and arranging are for.
ORDER = [("Which row of numbers goes from smallest to biggest?", "2, 5, 8", ["5, 2, 8", "8, 5, 2"], "2 is the smallest and 8 is the biggest."),
         ("Which row of numbers goes from biggest to smallest?", "9, 6, 3", ["3, 6, 9", "6, 9, 3"], "9 is the biggest and 3 is the smallest."),
         ("Ana is shorter than Ben. Ben is shorter than Cam. They line up from shortest to tallest. Who is first?", "Ana", ["Ben", "Cam"], "Ana is the shortest, so Ana is first."),
         ("Ben has cards 4, 1, 3 and 2. He arranges them in counting order. Which card is last?", "4", ["1", "3"], "Counting order is 1, 2, 3, 4. The last card is 4."),
         ("Tam's songs are in ABC order by first letter. Which song is first?", "Apple Song", ["Moon Song", "Zoo Song"], "A comes before M and Z."),
         ("Which row of names is in ABC order by first letter?", "Dan, Eva, Finn", ["Eva, Dan, Finn", "Finn, Eva, Dan"], "D comes first, then E, then F."),
         ("Leo has a heap of mixed-up socks. What can he do to find pairs fast?", "Sort the socks by color", ["Mix the socks up some more", "Hide the socks"], "Sorting puts socks that are alike together."),
         ("A tablet shows Mia's photos in the order she took them, oldest first. Which photo is first?", "The one she took first", ["The one she took last", "The one she likes best"], "Oldest first means the photo she took first comes first."),
         ("Sam has three sticks: a long one, a short one and a middle one. He arranges them from shortest to longest. Which is last?", "The long stick", ["The short stick", "The middle stick"], "The longest one is last."),
         ("Cosmo sorted the rocks into bins by color. Now Cosmo wants to know how many red rocks there are. What does Cosmo do?", "Count the rocks in the red bin", ["Count every rock in every one of the bins", "Mix the rocks up and guess"], "Sorting makes counting easy. All the red rocks are in one bin.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(ORDER, places(len(ORDER), 3, 363)), 1):
    ask(f'c-order-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:arrange-and-use')
L.check({"where-does-it-go": 3, "what-is-the-rule": 3, "arrange-and-use": 2}, {"where-does-it-go": 1, "what-is-the-rule": 2, "arrange-and-use": 1},
        ['where-does-it-go', 'what-is-the-rule', 'arrange-and-use'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of sorting real things",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to arrange or sort information. Sorting is putting like things together by a rule. Arranging is putting things in an order. The lesson does both.",
        "The \"what is the rule\" questions are long to read. Each tells the size, color and kind of four things in two groups. Read slowly, and let your child hold up a finger for each thing if that helps. Drawing the two groups on paper is a fine way to work one out.",
        "In those questions only one thing is the same inside each group. That is the rule.",
        "\"Apply and explain\" uses real things: socks, blocks, spoons, toy animals. Keep small things away from children who still put things in their mouths.",
        "Accept any sensible rule your child invents, such as soft and hard, or things with wheels. What matters is that every thing in a group fits the rule your child states.",
        "ABC order here uses only the first letter, with first letters that are all different. If your child does not know letter order yet, sing the alphabet together to check.",
        "This lesson is the base for Map 4, where sorted groups are counted and shown as tally marks and picture graphs.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Changing the rule halfway through a sort, such as red things, then big things.", "coachingPrompt": "What is your rule? Does this one fit it?"},
        {"misconception": "Sorting by a feature the rule did not ask about, such as putting a big red rock with the big gray ones when the rule is color.", "coachingPrompt": "The rule is color. What color is it?"},
        {"misconception": "Thinking there is only one right way to sort a heap.", "coachingPrompt": "You sorted by color. Could we sort these another way?"},
        {"misconception": "Mixing up sorting and putting in order.", "coachingPrompt": "Sorting makes groups. Arranging makes a line: first, next, last. Which one are we doing?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give a sorting rule and ask which group one thing goes in.",
        "Three questions describe two groups and ask what rule was used: color, size or kind of thing.",
        "Two questions ask about putting things in order, or about what sorting is for.",
        "The check shows that your child can follow and find a sorting rule in words. Sorting real things, and inventing a rule, is what you see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
