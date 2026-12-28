"""Kindergarten Computer Science M2-L07, SC.K.HS.2.2: python3 l07.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 7, "Screen Time and Play Time: Finding a Healthy Balance",
           {"skill": 'gk.computer-science.hs.balance_screen_and_play', "standard": 'SC.K.HS.2.2', "prerequisites": ['SC.K.HS.2.1']})

L.text('goal', 'g-world', "Nova watches one show about the Skybridge Helpers. The timer rings. Nova turns the show off and jumps up. \"Race you to the park!\" she calls to Tam. A superhero needs a strong body, and a strong body needs to move.")
L.text('goal', 'g-goal', "Goal: I can tell how to balance time on a device with time to move and play.")
L.items('goal', 'g-before', ["Think of how your eyes and ears feel after a long time on a screen.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Screen time', "Time you spend with a TV, a tablet, a phone or a computer.")
L.word('g-word2', 'Active', "Moving your body.")
L.word('g-word3', 'Balance', "Not too much of one thing. Some of each thing you need.")
L.word('g-word4', 'Healthy', "Good for your body and your mind.")

L.text('teach', 't-head', "A Day in Balance")
L.items('teach', 't-chart', [
    "Move and play: run, jump, climb, dance, ride, roll.",
    "Eat, sleep, and be with people you love.",
    "Screen time: one part of the day, and not the biggest part.",
    "Timer rings, or a grown-up says stop? Turn it off and go move.",
])
L.text('teach', 't-idea1', "1. Your body needs to move every day. Moving helps your body grow strong. It helps you sleep well and feel good.")
L.text('teach', 't-idea2', "2. Being active means moving your body: running, jumping, climbing, dancing, riding or rolling. You move in the way your own body can.")
L.text('teach', 't-idea3', "3. Screen time is time with a TV, a tablet, a phone or a computer. Most screen time is sitting time. Your body is not moving much.")
L.text('teach', 't-idea4', "4. Screen time is not bad. A show, a learning game or a call with Grandma can be good. Too much is the problem, because then there is less time to move, play, sleep and be with people.")
L.text('teach', 't-idea5', "5. Balance means not too much of one thing. A day in balance has moving and play, food, sleep and time with people. Screen time is one part of the day, and not the biggest part.")
L.text('teach', 't-idea6', "6. Your parent or guardian decides how much screen time you have, and when. A timer can help. When the timer rings or a grown-up says stop, turn it off without a fuss.")
L.text('teach', 't-idea7', "7. Listen to your body. Wiggly legs, a stiff body, tired eyes or a grumpy feeling can mean it is time to get up and move.")
L.text('teach', 't-idea8', "8. After screen time, do something active. You can play outside. On a rainy day you can dance, stretch or play hide and seek inside.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova can ride her scooter, or she can watch a show. Which one is active?")
L.step('w1-s1', "On a scooter, Nova's legs push and her body moves. During a show, Nova sits.")
L.step('w1-s2', "Riding her scooter is active. Watching a show is screen time.")
L.text('worked', 'w2-intro', "Worked Example 2: Tam has played a tablet game. The timer rings. What should Tam do?")
L.step('w2-s1', "The timer says that screen time is over.")
L.step('w2-s2', "Tam turns the tablet off without a fuss and goes to play.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova's morning: one show, then a bike ride, then lunch with her family. Tam's morning: shows from breakfast until lunch. Whose morning has balance?")
L.step('w3-s1', "Nova had some screen time, some moving and some time with people. Tam had only screen time.")
L.step('w3-s2', "Nova's morning has balance.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "Which one is active?", "Jumping on one foot", ["Watching a cartoon", "Looking at a phone"], 3,
    "Jumping moves your body. That is active.", 'guided', hint="Which one moves your body?")
ask('gp2', "What does balance mean?", "Not too much of one thing", ["Screens all day long", "No fun at all"], 1,
    "Balance means not too much of one thing.", 'guided', hint="Look at the word list.")
ask('gp3', "The timer rings at the end of Sam's screen time. What should Sam do?", "Turn it off and go move", ["Start one more show", "Hide the timer"], 2,
    "When the timer rings, turn it off and go move.", 'guided', hint="Look at the last line of the chart.")

ask('ip1', "What does your body need every day?", "To move", ["Five shows", "A new tablet"], 2, "Your body needs to move every day.", 'independent')
ask('ip2', "What is screen time?", "Time with a TV, a tablet, a phone or a computer", ["Time on the swings", "Time in the bath"], 1, "Screen time is time with a TV, a tablet, a phone or a computer.", 'independent')
ask('ip3', "During most screen time, what is your body doing?", "Sitting", ["Running", "Climbing"], 3, "Most screen time is sitting time.", 'independent')
ask('ip4', "Is all screen time bad?", "No. Some is fine. Too much is the problem", ["Yes. Every bit of it", "No. More is always better"], 1, "Screen time is not bad. Too much is the problem.", 'independent')
ask('ip5', "Who decides how much screen time you have?", "Your parent or guardian", ["The tablet", "A friend from school"], 2, "Your parent or guardian decides how much screen time you have, and when.", 'independent')
ask('ip6', "Mia's legs feel wiggly during a long show. What can that mean?", "It is time to get up and move", ["It is time for a longer show", "Her legs are asleep"], 3, "Wiggly legs can mean it is time to get up and move.", 'independent')
ask('ip7', "It is raining. Which one is an active thing to do inside?", "Dance to a song", ["Watch the rain on a video", "Play a phone game"], 1, "Dancing moves your body, and you can do it inside.", 'independent')
ask('ip8', "What does moving do for your body?", "It helps your body grow strong", ["It makes the screen brighter", "It makes shows longer"], 2, "Moving helps your body grow strong. It helps you sleep well and feel good.", 'independent')

L.written('ae1', "Plan and move with a grown-up. One: tell three active things you like to do. Two: ask, \"What is our family's rule for screen time?\" Say the rule back. Three: tell what you will do when the timer rings or a grown-up says stop. Four: do one active thing right now for a few minutes, in the way your body can. Then tell how your body feels. On a screen, a grown-up may type for you. On the printed page, you may draw your three active things and a grown-up may write your words.",
          ["Names three active things. Any real way the child moves counts.", "Says your family's screen time rule back in their own words, or signs it.",
           "Says they will turn it off without a fuss and go do something else.", "Does one active thing for a few minutes, in the way that fits the child's body.", "Says or shows how their body feels afterward."],
          "I like to ride my bike, play tag and dance. Our rule is one show after lunch. When the timer rings I turn it off and go play. I did star jumps. My heart is going fast and I feel good.", 'apply')
L.written('ext1', "Make a balance picture of your day. Fold a paper in half. On one side, draw the active things you did today. On the other side, draw your screen time. Look at both sides with a grown-up. Did your day have balance? What will you do tomorrow? On a screen, a grown-up may type what you say. On the printed page, draw the two sides.",
          ["Draws or names the active things from a real day.", "Draws or names the screen time from the same day.", "Says whether the day had balance, and why.", "Names one thing to do tomorrow, such as play outside after a show."],
          "I rode my bike and played tag. I watched one show and played one tablet game. My day had balance because I moved a lot. Tomorrow I will go to the park after my show.", 'extension')

# Three things to do. In six questions one is active; in six, one is sitting with a screen. Each thing is right once
# and wrong twice, and the right answer is the shortest, the middle and the longest four times each.
MOVE = {'m1': "Riding a bike", 'm2': "Jumping rope in the yard", 'm3': "Playing tag", 'm4': "Climbing at the playground", 'm5': "Kicking a ball back and forth", 'm6': "Dancing around the living room"}
SIT = {'s1': "Watching a show", 's2': "Playing a tablet game on the couch", 's3': "Watching videos on a phone", 's4': "A game on the computer", 's5': "Looking at photos on a phone", 's6': "A movie on TV"}
SORT = [('m1', ('s1', 's5')), ('s1', ('m3', 'm6')), ('m2', ('s2', 's3')), ('s2', ('m4', 'm5')), ('m3', ('s3', 's6')), ('s3', ('m1', 'm2')),
        ('m4', ('s4', 's6')), ('s4', ('m1', 'm5')), ('m5', ('s1', 's2')), ('s5', ('m3', 'm6')), ('m6', ('s4', 's5')), ('s6', ('m2', 'm4'))]
ALL = {**MOVE, **SIT}
for n, ((right, others), place) in enumerate(zip(SORT, places(len(SORT), 3, 271)), 1):
    who = ['Sam', 'Mia', 'Ben', 'Tam', 'Ana', 'Leo'][(n - 1) // 2]
    if right in MOVE:
        prompt, why = f"{who} can pick one of three things to do. Two are sitting with a screen. One is active. Which one is active?", f"{ALL[right]} moves your body. That is active."
    else:
        prompt, why = f"{who} can pick one of three things to do. Two are active. One is sitting with a screen. Which one is sitting with a screen?", f"{ALL[right]} is screen time. The body sits and does not move much."
    ask(f'c-sort-{n}', prompt, ALL[right], [ALL[o] for o in (others if n % 4 < 2 else others[::-1])], place, why, 'pool:active-or-screen-time')

# A story is told; the child picks what to do or what is true.
DO = [("The timer rings. Sam's tablet time is over. What should Sam do?", "Turn it off and go play", ["Hide the timer under a pillow", "Set the timer again and keep on playing"], "When the timer rings, turn it off without a fuss and go play."),
      ("Mia has watched two shows. Her legs feel wiggly. What is her body telling her?", "It is time to move", ["It is time for a third show right away", "It is time to sit more"], "Wiggly legs can mean it is time to get up and move."),
      ("Ben's mom says, \"Screen time is over.\" Ben is in the middle of a game. What should Ben do?", "Stop the game without a fuss", ["Yell and stamp", "Keep playing until Mom takes it"], "When a grown-up says stop, turn it off without a fuss."),
      ("It is raining. Tam has had her screen time for today. How can Tam be active inside?", "Dance, stretch or play hide and seek", ["Watch more shows", "Play a new tablet game"], "On a rainy day you can dance, stretch or play hide and seek inside."),
      ("Ana is watching a show. Her friend comes over to play. What is a good choice for Ana?", "Turn it off and play with her friend", ["Keep watching and let her friend sit and wait", "Wave and keep watching"], "Time with people is part of a day in balance."),
      ("Leo played a tablet game after school. He can pick one more thing to do before dinner. Which choice gives his day balance?", "A bike ride", ["Another tablet game", "A show on the big TV in the den"], "Leo has had screen time. Something active gives his day balance."),
      ("Sam's family rule is no screens at dinner. Dinner is ready, and his show is not over. What should Sam do?", "Stop the show and come to the table", ["Bring the tablet to the table", "Eat fast in front of the show"], "Sam's parent or guardian decides when screen time happens. The rule is no screens at dinner."),
      ("Mia wants more tablet time today. Who decides?", "Her parent or guardian", ["The tablet", "Her friend, who has the same kind of tablet"], "Your parent or guardian decides how much screen time you have, and when."),
      ("Ben has been sitting with a game for a long time. He feels stiff and grumpy. What can help?", "Getting up to run and play", ["Sitting in a new chair", "Playing a louder game"], "A stiff body and a grumpy feeling can mean it is time to get up and move."),
      ("Tam's dad says, \"One show, then we go to the park.\" The show ends. What should Tam do?", "Get ready to go to the park", ["Start the next show", "Ask for five more shows before they go"], "The plan was one show and then the park. Tam gets ready to go."),
      ("Ana played outside all afternoon. Now her dad says she may have some tablet time. Does Ana's day have balance?", "Yes. She has moved a lot, and screen time is one part", ["No. Screens are never okay", "No. She must play outside all night"], "Screen time is not bad. It is one part of a day that also has moving and play."),
      ("Leo's family rule is no screens in bed. Leo is in bed and wants to watch videos. What should Leo do?", "Leave the tablet and rest", ["Watch under the blanket quietly", "Watch only short videos and then sleep"], "Leo's parent or guardian decides when screen time happens. Sleep is part of a day in balance.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DO, places(len(DO), 3, 272)), 1):
    ask(f'c-do-{n}', prompt, right, wrongs, place, why, 'pool:what-to-do')

# About balance.
IDEAS = [("What does a day in balance have?", "Moving, play, food, sleep and some screen time", ["Screens from morning to night", "No fun"], "A day in balance has moving and play, food, sleep and time with people. Screen time is one part."),
         ("Why does your body need to move every day?", "Moving helps it grow strong", ["Moving makes screens brighter and bigger", "Moving uses up the day"], "Moving helps your body grow strong. It helps you sleep well and feel good."),
         ("What is the problem with too much screen time?", "Less time to move, play and sleep", ["The screen gets lonely", "The chair wears out too fast to sit in"], "With too much screen time there is less time to move, play, sleep and be with people."),
         ("Is some screen time fine?", "Yes, when the day has balance", ["No. Never", "Yes. The more the better, all day"], "Screen time is not bad. Too much is the problem."),
         ("Which day has balance?", "A show, a bike ride and a story at bedtime", ["Shows all day", "Tablet games from breakfast until bed"], "A day in balance has some screen time and plenty of moving and play."),
         ("What can tell you that screen time is over?", "A timer or a grown-up", ["The color of the tablet's case", "A cloud in the sky outside"], "A timer or a grown-up can tell you when screen time is over."),
         ("What is a good thing to do after screen time?", "Something active", ["Find a different screen to watch", "Sit very still for an hour"], "After screen time, do something active."),
         ("Sam uses a wheelchair. He rolls fast around the track with his friends. Is Sam being active?", "Yes. He is moving his body in his own way", ["No. Only running is active", "No. That is screen time"], "Being active means moving your body in the way your own body can."),
         ("Nova says screen time should be \"one part of the day, and not the biggest part.\" What does she mean?", "Most of the day is for other things", ["Screens should be small", "Watch only in the biggest room"], "Screen time is one part of the day. Most of the day is for moving, playing, eating, sleeping and people."),
         ("How should you stop when a grown-up says screen time is over?", "Without a fuss", ["After three more shows", "With a loud yell"], "When the timer rings or a grown-up says stop, turn it off without a fuss.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 273)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs, place, why, 'pool:about-balance')
L.check({"active-or-screen-time": 3, "what-to-do": 3, "about-balance": 2}, {"active-or-screen-time": 1, "what-to-do": 2, "about-balance": 1},
        ['active-or-screen-time', 'what-to-do', 'about-balance'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of moving together",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to explore how to balance physical activity with time on a digital device. The lesson's one idea is balance: screen time is one part of the day, and not the biggest part.",
        "The lesson does not say screens are bad, and it gives no number of minutes. How much screen time, and when, is your decision. If you want guidance for your child's age, your child's doctor is the person to ask.",
        "Before \"Apply and explain\", decide what your family's screen time rule is, in words a five-year-old can say back, such as \"one show after lunch\" or \"no screens at dinner\". The stories in the lesson name the family rule they are about.",
        "A timer the child can see or hear makes stopping easier, and so does a plan for what comes next: \"one show, then the park\".",
        "Being active means moving in the way your child's own body can. If your child uses a wheelchair, a walker or other supports, rolling, reaching, stretching and adapted play all count. Choose an activity that is safe for your child and the space you have.",
        "Children copy what they see. A walk, a dance or a game of catch with you teaches more than the worksheet does.",
        "The questions on the screen cannot see your child turn off a device or move. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking all screen time is bad.", "coachingPrompt": "Was the call with Grandma bad? What makes screen time a problem?"},
        {"misconception": "Thinking balance means equal time for screens and play.", "coachingPrompt": "Is screen time the biggest part of the day, or one part? What else does a day need?"},
        {"misconception": "Thinking the child or the device decides when to stop.", "coachingPrompt": "Who decides how much screen time we have? What do we do when the timer rings?"},
        {"misconception": "Thinking only sports or running count as being active.", "coachingPrompt": "Does dancing move your body? Does rolling fast? Then is it active?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give three things to do and ask which one is active, or which one is sitting with a screen.",
        "Three questions tell a short story and ask what the child in it should do, or whether a day has balance.",
        "Two questions ask about balance: what a day needs, why bodies need to move, and how to stop.",
        "The check shows that your child knows what balance means. It cannot show whether your child's days have it. That is for you to see at home.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
