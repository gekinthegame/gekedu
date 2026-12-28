"""Grade 1 Math M2-L07, MA.1.AR.1.2: python3 l07.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(2, 7, 'Rescue Stories: Solving Addition and Subtraction Problems',
           {"skill": 'g1.math.ar.story_problems_within_20', "standard": 'MA.1.AR.1.2', "prerequisites": ['MA.1.NSO.2.2'], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "Every day the Skybridge Helpers solve problems for the people of Skybridge City. A grown-up reads each story to you. You listen for what is happening, show it with objects or a drawing, and find the answer.")
L.text('goal', 'g-goal', "Goal: I can solve addition and subtraction story problems within 20, using objects, drawings or equations to show the story.")
L.items('goal', 'g-before', ["You can add and subtract within 20.", "A grown-up reads every story aloud. You are not expected to read it yourself."])
L.word('g-word1', 'Story problem', "A short story with numbers and a question.")
L.word('g-word2', 'Equation', "A number sentence with an equal sign, such as 8 + 5 = 13.")

L.text('teach', 't-head', "How Nova Solves a Story")
L.items('teach', 't-chart', ["Listen to the whole story.", "Ask: what is happening? Who has how many?", "Show it with objects, a drawing or an equation.",
                             "Answer the question with a number and a word."])
L.text('teach', 't-idea1', "1. Adding to: something is added to a group. \"Nova has 8 badges. She gets 5 more.\" 8 + 5 = 13.")
L.text('teach', 't-idea2', "2. Putting together: two groups join. \"6 red capes and 7 blue capes. How many capes?\" 6 + 7 = 13.")
L.text('teach', 't-idea3', "3. Taking from: some go away. \"12 balloons, 4 float away. How many are left?\" 12 − 4 = 8.")
L.text('teach', 't-idea4', "4. Comparing: how many more or fewer. \"Max has 9 stars and Lin has 6. How many more does Max have?\" 9 − 6 = 3.")
L.text('teach', 't-idea5', "5. A drawing can be simple: circles for things, a line to cross out the ones that go away.")
L.text('teach', 't-idea6', "6. Check: does the answer make sense in the story? After some go away, there should be fewer.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova saw 11 birds. 3 more birds came. How many birds now?")
L.step('w1-s1', "Birds were added. Show 11 circles and 3 more.")
L.step('w1-s2', "11 + 3 = 14. There are 14 birds.")
L.text('worked', 'w2-intro', "Worked Example 2: There were 15 rescue kits. Helpers took 7. How many kits are left?")
L.step('w2-s1', "Kits were taken away. 15 − 7.")
L.step('w2-s2', "Think 7 + 8 = 15, so 15 − 7 = 8. There are 8 kits left.")

L.number('gp1', "Nova has 8 badges. She gets 5 more. How many badges does she have now?", 13, "Adding to: 8 + 5 = 13 badges.", 'guided', hint="Start at 8 and count on 5.")
L.number('gp2', "There are 12 balloons. 4 float away. How many balloons are left?", 8, "Taking from: 12 − 4 = 8 balloons.", 'guided', hint="Show 12 and cross out 4.")
L.one('gp3', "Max has 9 stars. Lin has 6 stars. Which equation tells how many more stars Max has?", ['9 − 6 = ?', '9 + 6 = ?', '6 − 9 = ?'], 1,
      "Comparing: 9 − 6 = 3. Max has 3 more.", 'guided', hint="How many more means compare.")
L.number('ip1', "There are 6 red capes and 7 blue capes. How many capes are there?", 13, "Putting together: 6 + 7 = 13 capes.", 'independent')
L.number('ip2', "Nova had 14 stickers. She gave 9 to friends. How many stickers does she have left?", 5, "14 − 9 = 5 stickers.", 'independent')
L.number('ip3', "10 helpers are on the bridge. 6 more come. How many helpers are on the bridge now?", 16, "10 + 6 = 16 helpers.", 'independent')
L.number('ip4', "Ana has 14 shells. Ben has 8 shells. How many more shells does Ana have?", 6, "14 − 8 = 6 more shells.", 'independent')
L.number('ip5', "There are 5 cats and 9 dogs at the shelter. How many animals are there?", 14, "5 + 9 = 14 animals.", 'independent')
L.number('ip6', "A box had 16 crayons. Some were lost. Now there are 10. How many were lost?", 6, "16 − 10 = 6, or 10 + 6 = 16. 6 crayons were lost.", 'independent')
L.number('ip7', "Nova reads 4 books on Monday and 4 books on Tuesday. How many books does she read?", 8, "4 + 4 = 8 books.", 'independent')
L.one('ip8', "11 kids are at the park. 2 kids go home. Which equation shows the story?", ['11 + 2 = 13', '11 − 2 = 9', '2 − 11 = 9'], 2,
      "Kids go away, so subtract: 11 − 2 = 9.", 'independent')

L.written('ae1', "A grown-up reads you two story problems: one about adding and one about taking away or comparing, within 20. For each, show the story with objects or a drawing, write an equation, and tell the answer with a number and a word. Then make up your own story for 7 + 5 and tell it. On a screen, a grown-up may type for you. On the printed page, write your two equations and your story.",
          ["Shows each story with objects or a drawing that matches what happens.", "Writes a matching equation for each story.",
           "Gives each answer with a number and a word (for example 12 birds).", "Tells a story that fits 7 + 5 and says the answer, 12."],
          "Story 1: 9 frogs, 4 more hop in. 9 + 4 = 13 frogs. Story 2: 18 grapes, ate 9. 18 − 9 = 9 grapes. My story: 7 kids played, 5 more came, 12 kids.", 'apply')
L.written('ext1', "Lin has 3 more marbles than Max. Max has 8 marbles. How many marbles does Lin have? Show how you know. On a screen, a grown-up may type for you.",
          ["Says 11.", "Shows 8 + 3 = 11 with objects, a drawing or an equation."],
          "11. Max has 8, and Lin has 3 more: 8 + 3 = 11.", 'extension')

# Check pools: stories read aloud. Families are kept apart from the worksheet and the game practice.
JOIN = [("Nova has 9 shields. She finds 8 more. How many shields does she have now?", 17), ("There are 7 apples and 7 pears in a basket. How many pieces of fruit are there?", 14),
        ("12 kids are on the bus. 5 more get on. How many kids are on the bus now?", 17), ("Sam has 3 toy cars. He gets 9 more. How many toy cars does he have?", 12),
        ("There are 11 boats and 4 kayaks on the lake. How many are there in all?", 15), ("A helper paints 6 signs in the morning and 5 in the afternoon. How many signs does she paint?", 11),
        ("Eli has 2 kites. His mom gives him 8 more. How many kites does he have?", 10), ("There are 13 red flowers and 6 yellow flowers. How many flowers are there?", 19),
        ("Nova counted 10 stars. Then she counted 9 more. How many stars did she count?", 19), ("Mia has 5 rocks. She finds 3 more. How many rocks does she have?", 8)]
SEP = [("There were 18 cookies. The class ate 9. How many cookies are left?", 9), ("Kim has 11 pencils. Leo has 5 pencils. How many more pencils does Kim have?", 6),
       ("A tree had 15 birds. 6 flew away. How many birds are still in the tree?", 9), ("There are 13 frogs on a log. 3 jump into the water. How many frogs are on the log now?", 10),
       ("Nova has 20 stickers. She gives away 10. How many stickers does she have left?", 10), ("Tia has 9 beads. Raj has 16 beads. How many fewer beads does Tia have?", 7),
       ("There were 12 rescue ropes. Helpers used 7. How many ropes are left?", 5), ("Ana had 19 coins. She spent some. Now she has 12. How many did she spend?", 7),
       ("A shelf holds 17 books. 8 are taken out. How many books are on the shelf?", 9), ("Ben has 14 grapes. Zoe has 11 grapes. How many more grapes does Ben have?", 3)]
for i, (story, ans) in enumerate(JOIN, 1):
    L.number(f'c-join-{i:02d}', story, ans, f"Adding to or putting together. The answer is {ans}.", 'pool:add-stories')
for i, (story, ans) in enumerate(SEP, 1):
    L.number(f'c-sep-{i:02d}', story, ans, f"Taking from or comparing. The answer is {ans}.", 'pool:subtract-stories')
L.check({"add-stories": 4, "subtract-stories": 4}, {"add-stories": 2, "subtract-stories": 3}, ['add-stories', 'subtract-stories'])

PLAY = [("Nova has 1 map. She gets 9 more. How many maps does she have?", 10, 'add-stories'), ("There are 6 ducks and 8 geese. How many birds are there?", 14, 'add-stories'),
        ("Jay has 15 blocks. He gets 2 more. How many blocks does he have?", 17, 'add-stories'), ("There are 11 boys and 9 girls. How many kids are there?", 20, 'add-stories'),
        ("Ava picks 7 berries, then 4 more. How many berries does she pick?", 11, 'add-stories'), ("There are 2 owls and 3 hawks. How many birds are there?", 5, 'add-stories'),
        ("There were 10 muffins. 3 were eaten. How many are left?", 7, 'subtract-stories'), ("Ty has 13 marbles. Ana has 9. How many more marbles does Ty have?", 4, 'subtract-stories'),
        ("A pond had 16 fish. 6 swam away. How many fish are in the pond?", 10, 'subtract-stories'), ("There were 20 cups. 5 broke. How many cups are left?", 15, 'subtract-stories'),
        ("Lee has 4 hats. Kai has 12. How many fewer hats does Lee have?", 8, 'subtract-stories'), ("Max had 11 balls. He lost 1. How many balls does he have?", 10, 'subtract-stories')]
for n, (story, ans, pool) in enumerate(PLAY, 1):
    L.number(f'play-m2-l07-{n:02d}', story, ans, f"The answer is {ans}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every story aloud, slowly, and read it again if your child asks. The benchmark says children are not expected to read word problems on their own.",
        "Act out stories with toys or snacks. Ask: what is happening? Is something added, taken away, or are we comparing?",
        "Encourage a simple drawing: circles for things, cross out what goes away.",
        "Ask for the answer with a word: not just 8, but 8 balloons.",
        "In \"Apply and explain\" you read two stories and your child makes up a story. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding whenever there are two numbers, even when something is taken away.", "coachingPrompt": "Act it out. Did the group get bigger or smaller?"},
        {"misconception": "For \"how many more\", adding the two numbers.", "coachingPrompt": "Line up both groups. How many extra are in the bigger group?"},
        {"misconception": "Answering with a number from the story instead of working it out.", "coachingPrompt": "Tell the story back. What is the question asking?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read every story aloud.",
        "Half the stories are about adding to or putting together, and half about taking from or comparing (how many more or fewer).",
        "All numbers stay within 20, and the worksheet, the checks and any game practice use different number families.",
        "Showing stories with objects and making up a story are in \"Apply and explain\" and are for you to watch and hear.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
