"""Kindergarten Math M3-L06, MA.K.AR.1.3: python3 l06.py <candidate root>."""
import sys
from gkmath import Lesson, parts, dots

L = Lesson(3, 6, 'Sprocket Lab Stories: Adding and Subtracting Story Problems',
           {"skill": 'gk.math.ar.story_problems_within_10', "standard": 'MA.K.AR.1.3', "prerequisites": ['MA.K.NSO.3.2'], "habits": ['MA.K12.MTR.7.1']})

L.text('goal', 'g-world', "Things happen all day at Sprocket Lab. Robots arrive. Bolts roll away. Gears get put in boxes. Each one is a little story with numbers in it.")
L.text('goal', 'g-goal', "Goal: I can listen to a story problem, show it with things, a drawing or an equation, and solve it.")
L.items('goal', 'g-before', ["You can add with sums up to 10.", "You can subtract within 10.", "Have 10 small things nearby, such as blocks or beans.", "A grown-up reads each story aloud. You do not have to read it."])
L.word('g-word1', 'Story problem', "A short story that asks a number question.")
L.word('g-word2', 'In all', "How many when the groups are put together.")
L.word('g-word3', 'Left', "How many are still there after some go away.")

L.text('teach', 't-head', "Listen, Show, Solve")
L.items('teach', 't-chart', [
    "Listen: What is the story about? What does it ask?",
    "Show: Use things, a drawing or an equation.",
    "Solve: Find the number. Say it with its name, such as 7 gears.",
])
L.text('teach', 't-idea1', "1. Listen to the whole story first. Then tell it back in your own words.")
L.text('teach', 't-idea2', "2. Some stories add to: \"Beeper has 4 gears. Beeper gets 3 more.\" More come, so we add. 4 + 3 = 7.", parts(4, 3))
L.text('teach', 't-idea3', "3. Some stories take from: \"Beeper has 7 bolts. 2 roll away.\" Some go, so we subtract. 7 - 2 = 5.")
L.text('teach', 't-idea4', "4. Some stories put together: \"There are 3 red robots and 5 blue robots.\" Nothing moves. We add to find how many in all. 3 + 5 = 8.")
L.text('teach', 't-idea5', "5. Some stories take apart: \"There are 8 robots. 3 are red. The rest are blue.\" We subtract to find the other part. 8 - 3 = 5.")
L.text('teach', 't-idea6', "6. Do not just grab the numbers. Think about what is happening in the story. Then check: does your answer make sense?")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper has 5 wheels. Beeper finds 4 more wheels. How many wheels does Beeper have now?", parts(5, 4))
L.step('w1-s1', "Listen: Beeper gets more wheels. The story asks how many now.")
L.step('w1-s2', "Show: 5 dark dots and 4 ring dots. The equation is 5 + 4 = ?")
L.step('w1-s3', "Solve: 5 + 4 = 9. Beeper has 9 wheels.")
L.text('worked', 'w2-intro', "Worked Example 2: There are 9 gears on the table. Beeper puts 6 of them in a box. How many gears are still on the table?")
L.step('w2-s1', "Listen: Some gears leave the table. The story asks how many are left.")
L.step('w2-s2', "Show: Draw 9 circles and cross out 6. The equation is 9 - 6 = ?")
L.step('w2-s3', "Solve: 9 - 6 = 3. There are 3 gears on the table.")
L.text('worked', 'w3-intro', "Worked Example 3: There are 7 robots. 4 are big. The rest are small. How many robots are small?")
L.step('w3-s1', "Listen: 7 is all the robots. 4 is one part. The story asks for the other part.")
L.step('w3-s2', "Show and solve: 7 - 4 = 3. There are 3 small robots.")

ADD = [("Beeper has 3 gears. Beeper gets 2 more gears.", "How many gears does Beeper have now?", 3, 2),
       ("There are 4 red robots and 4 blue robots in the lab.", "How many robots are there in all?", 4, 4),
       ("Beeper puts 6 bolts in a box. Then Beeper puts in 1 more.", "How many bolts are in the box now?", 6, 1),
       ("There are 2 big wheels and 5 small wheels on the shelf.", "How many wheels are on the shelf in all?", 2, 5),
       ("5 robots are in the lab. 5 more robots roll in.", "How many robots are in the lab now?", 5, 5),
       ("Beeper has 1 red button and 7 green buttons.", "How many buttons does Beeper have in all?", 1, 7),
       ("Beeper paints 3 gears. Then Beeper paints 6 more.", "How many gears has Beeper painted?", 3, 6),
       ("There are 7 bolts in a jar. Beeper drops in 3 more.", "How many bolts are in the jar now?", 7, 3),
       ("Beeper has 2 long wires and 4 short wires.", "How many wires does Beeper have in all?", 2, 4),
       ("4 robots are charging. 5 more robots plug in.", "How many robots are charging now?", 4, 5)]
SUB = [("Beeper has 5 bolts. 2 bolts roll away.", "How many bolts does Beeper have left?", 5, 2),
       ("There are 8 gears on the table. Beeper puts 3 in a box.", "How many gears are still on the table?", 8, 3),
       ("6 robots are in the lab. 4 robots roll out.", "How many robots are still in the lab?", 6, 4),
       ("There are 9 wheels. 5 are big. The rest are small.", "How many wheels are small?", 9, 5),
       ("Beeper has 10 buttons. Beeper gives 6 to a friend.", "How many buttons does Beeper have left?", 10, 6),
       ("There are 7 robots. 2 are red. The rest are blue.", "How many robots are blue?", 7, 2),
       ("Beeper has 4 wires. Beeper uses all 4.", "How many wires are left?", 4, 4),
       ("There are 10 bolts in a jar. Beeper takes out 1.", "How many bolts are still in the jar?", 10, 1),
       ("8 lights are on. 6 lights go off.", "How many lights are still on?", 8, 6),
       ("There are 6 gears. 3 are gold. The rest are silver.", "How many gears are silver?", 6, 3)]

def story(id, row, sign, where, **more):
    tell, ask, a, b = row
    answer = a + b if sign == '+' else a - b
    L.number(id, f"{tell} {ask}", answer, f"{a} {sign} {b} = {answer}.", where, **more)

def equation(id, tell, ask, options, right, why, where, **more):
    L.one(id, f"{tell} {ask} Which equation matches the story, with the answer to the question after the equals sign?", options, right, why, where, **more)

story('gp1', ("Beeper has 4 gears. Beeper gets 2 more gears.", "How many gears does Beeper have now?", 4, 2), '+', 'guided',
      hint="Does Beeper end up with more gears or fewer? Show 4 and 2 more.")
story('gp2', ("Beeper has 6 bolts. 1 bolt rolls away.", "How many bolts does Beeper have left?", 6, 1), '-', 'guided',
      hint="Show 6 things. Take 1 away. Count what is left.")
equation('gp3', "There are 8 robots. 5 are big. The rest are small.", "How many robots are small?", ["5 + 3 = 8", "8 - 5 = 3", "8 - 3 = 5"], 2,
         "8 is all the robots and 5 is one part. Subtract to find the other part: 8 - 5 = 3.", 'guided', hint="8 is all of them. Are you looking for the whole or for a part?")

IND_ADD = [("Beeper has 2 wheels. Beeper finds 6 more wheels.", "How many wheels does Beeper have now?", 2, 6),
           ("There are 5 red lights and 3 green lights.", "How many lights are there in all?", 5, 3),
           ("3 robots are dancing. 4 more robots join in.", "How many robots are dancing now?", 3, 4)]
IND_SUB = [("Beeper has 9 bolts. 4 bolts fall on the floor.", "How many bolts does Beeper still have?", 9, 4),
           ("There are 10 gears. 8 are small. The rest are big.", "How many gears are big?", 10, 8),
           ("7 robots are in a line. 7 robots roll away.", "How many robots are still in the line?", 7, 7)]
for n, row in enumerate(IND_ADD, 1):
    story(f'ip{n}', row, '+', 'independent')
for n, row in enumerate(IND_SUB, 4):
    story(f'ip{n}', row, '-', 'independent')
equation('ip7', "Beeper has 3 wires and gets 3 more.", "How many wires now?", ["6 - 3 = 3", "3 + 2 = 5", "3 + 3 = 6"], 3, "Beeper starts with 3 and gets 3 more. 3 + 3 = 6.", 'independent')
equation('ip8', "There are 6 bolts in a box. Beeper takes out 2.", "How many are still in the box?", ["6 - 2 = 4", "6 - 4 = 2", "4 + 2 = 6"], 1, "6 are in the box and 2 come out. 6 - 2 = 4, and 4 is what the question asks for.", 'independent')

L.written('ae1', "A grown-up tells you this story: \"There are 6 toy cars on the rug. 3 more cars drive up. How many cars are on the rug now?\" Show the story with things or a drawing and solve it. Then a grown-up tells this one: \"There are 8 crackers on a plate. You eat 5. How many crackers are left?\" Show it and solve it. Tell the equation for each story. On a screen, a grown-up may type for you. On the printed page, you may draw, and a grown-up may write your words on the lines.",
          ["Retells each story or shows it with things or a drawing.", "Solves the first story: 9 cars.", "Solves the second story: 3 crackers.",
           "Gives an equation for each: 6 + 3 = 9 and 8 - 5 = 3.", "Says the answer with its name, such as 9 cars."],
          "6 cars and 3 more is 9 cars. 6 + 3 = 9. I drew 8 crackers and crossed out 5. 3 crackers are left. 8 - 5 = 3.", 'apply')
L.written('ext1', "Make up your own story problem for 4 + 5. Then make up one for 9 - 4. Tell them to a grown-up and ask the grown-up to solve them. Check the answers. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your stories on the lines.",
          ["Tells an adding story that matches 4 + 5.", "Tells a subtracting story that matches 9 - 4.", "Checks the answers: 9 and 5."],
          "I had 4 stickers and got 5 more. How many now? I had 9 grapes and ate 4. How many are left?", 'extension')

for n, row in enumerate(ADD, 1):
    story(f'c-add-{n}', row, '+', 'pool:add-stories')
for n, row in enumerate(SUB, 1):
    story(f'c-sub-{n}', row, '-', 'pool:subtract-stories')
# The questions come in pairs. Both stories of a pair use the same two numbers in the same order, ask the same question
# and offer the same three true equations in the same order; only the action differs. So no rule that ignores the
# words can get both stories of a pair right. The extra equation has a minus sign in two pairs and a plus sign in two.
def trio(a, b, layout):
    """Three true equations for the numbers a and b. layout orders P (a + b), M (a - b) and X, an extra true fact
    with a minus sign (x) or a plus sign (X). Returns the choices and the places of P and M."""
    s, d = a + b, a - b
    made = {'P': f"{a} + {b} = {s}", 'M': f"{a} - {b} = {d}", 'x': f"{s} - {b} = {a}", 'X': f"{d} + {b} = {a}"}
    return [made[c] for c in layout], layout.index('P') + 1, layout.index('M') + 1

EQ = [(5, 3, 'xPM', "Beeper has 5 gears and gets 3 more.", "Beeper has 5 gears and gives 3 away.", "How many gears does Beeper have now?", "gets 3 more", "gives 3 away"),
      (8, 1, 'MPX', "8 lights are on. 1 more light comes on.", "8 lights are on. 1 light goes off.", "How many lights are on now?", "1 more comes on", "1 goes off"),
      (7, 2, 'PXM', "7 robots are in the shop. 2 more robots roll in.", "7 robots are in the shop. 2 robots roll out.", "How many robots are in the shop now?", "2 more roll in", "2 roll out"),
      (6, 4, 'MxP', "Beeper has 6 wires and finds 4 more.", "Beeper has 6 wires and uses up 4.", "How many wires does Beeper have now?", "finds 4 more", "uses up 4")]
for n, (a, b, layout, more_story, less_story, ask, more_words, less_words) in enumerate(EQ):
    options, plus, minus = trio(a, b, layout)
    equation(f'c-eq-{2 * n + 1}', more_story, ask, options, plus, f"The story starts with {a} and {more_words}, so add. {a} + {b} = {a + b}.", 'pool:which-equation')
    equation(f'c-eq-{2 * n + 2}', less_story, ask, options, minus, f"The story starts with {a} and {less_words}, so subtract. {a} - {b} = {a - b}.", 'pool:which-equation')
L.check({"add-stories": 3, "subtract-stories": 3, "which-equation": 2}, {"add-stories": 1, "subtract-stories": 2, "which-equation": 1}, ['add-stories', 'subtract-stories', 'which-equation'])

def g(id, text, answer, why, where='game'):
    L.number(id, f"{text} Tap the number.", answer, why, where)
g('k-tut', "Beeper has 2 gears and gets 1 more. How many now?", 3, "2 + 1 = 3.")
g('k-a1', "Beeper has 3 bolts and gets 3 more. How many now?", 6, "3 + 3 = 6.")
g('k-a2', "Beeper has 5 gears. 1 rolls away. How many are left?", 4, "5 - 1 = 4.")
g('k-a3', "2 red robots and 4 blue robots. How many in all?", 6, "2 + 4 = 6.")
g('k-a4', "6 wheels. Beeper uses 2. How many are left?", 4, "6 - 2 = 4.")
g('k-b1', "4 lights are on. 4 more come on. How many are on?", 8, "4 + 4 = 8.")
g('k-b2', "7 bolts. 5 roll away. How many are left?", 2, "7 - 5 = 2.")
g('k-b3', "1 big gear and 8 small gears. How many in all?", 9, "1 + 8 = 9.")
g('k-b4', "9 robots. 3 are red. The rest are blue. How many are blue?", 6, "9 - 3 = 6.")
g('k-boss-1', "Beeper has 6 wires and gets 4 more. How many now?", 10, "6 + 4 = 10.")
g('k-boss-2', "10 buttons. Beeper gives away 7. How many are left?", 3, "10 - 7 = 3.")
g('k-boss-3', "8 gears. 4 are gold. The rest are silver. How many are silver?", 4, "8 - 4 = 4.")
g('k-boss-4', "5 robots roll in. 0 more come. How many robots?", 5, "5 + 0 = 5.")
g('k-x1', "Beeper has 2 bolts and gets 2 more. How many now?", 4, "2 + 2 = 4.", 'bonus:k-bonus')
g('k-x2', "4 gears. 1 rolls away. How many are left?", 3, "4 - 1 = 3.", 'bonus:k-bonus')
g('k-x3', "3 red lights and 5 green lights. How many in all?", 8, "3 + 5 = 8.", 'bonus:k-bonus')
g('k-x4', "8 wheels. Beeper uses 6. How many are left?", 2, "8 - 6 = 2.", 'bonus:k-bonus')
L.stage('stories-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('stories-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every story aloud, slowly, and read it again whenever your child asks. Florida does not expect a Kindergarten child to read story problems alone.",
        "After reading, ask your child to tell the story back. Then ask, \"What are we trying to find?\"",
        "Let your child act the story out with real things or draw it. A drawing can be circles and crossed-out circles. It does not need to look like robots.",
        "Do not teach key words such as \"more means add\". They fail on many stories. Ask what is happening instead: are things joining, leaving, or being sorted into parts?",
        "Stories here are of four kinds: adding to, taking from, putting two groups together, and finding the other part of a group.",
        "In \"Apply and explain\" you tell two stories for your child to show and solve. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding the two numbers in every story without thinking.", "coachingPrompt": "Tell me the story again. Did Beeper end up with more or with fewer?"},
        {"misconception": "In a \"the rest are\" story, adding the whole and the part.", "coachingPrompt": "8 is all of the robots. 5 of those are big. Show me with blocks."},
        {"misconception": "Giving a number with no idea what it counts.", "coachingPrompt": "7 what? Gears, bolts or robots?"},
        {"misconception": "Forgetting the question by the time the counting is done.", "coachingPrompt": "Let me read the last part again. What does it ask?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each story aloud, as many times as your child asks.",
        "Three questions are adding stories with sums up to 10: some add to a group and some put two groups together.",
        "Three questions are subtracting stories within 10: some take from a group and some ask for the other part.",
        "Two questions ask which of three equations matches a story. All three are true equations; your child picks the one that tells the story and ends with the answer to its question. The stories come in pairs with the same numbers and the same choices, one where there are more at the end and one where there are fewer, so your child has to listen for what happens.",
        "Your child may use fingers, things or drawings on every question. Showing a story with things or a drawing, which is the heart of this benchmark, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
