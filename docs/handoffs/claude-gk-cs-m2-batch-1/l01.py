"""Kindergarten Computer Science M2-L01, SC.K.TI.2.1: python3 l01.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 1, "Rules Keep Us Safe: Why We Have Them",
           {"skill": 'gk.computer-science.ti.importance_of_rules', "standard": 'SC.K.TI.2.1', "prerequisites": []})

L.text('goal', 'g-world', "Nova flies over Skybridge City. Down below, the cars stop at a red light. The children cross the street. Then the light turns green and the cars go. Nobody bumps. Nobody is hurt. \"That is what a rule can do,\" says Nova.")
L.text('goal', 'g-goal', "Goal: I can tell what a rule is, and why rules are important.")
L.items('goal', 'g-before', ["Think of one rule you have at home.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Rule', "Something that tells us what to do or what not to do.")
L.word('g-word2', 'Safe', "Not hurt, and not in danger.")
L.word('g-word3', 'Fair', "Right for everyone, so each person gets a turn or a share.")
L.word('g-word4', 'Reason', "Why we do something.")

L.text('teach', 't-head', "Why We Have Rules")
L.items('teach', 't-chart', [
    "Rules keep people safe. Stop at the red light.",
    "Rules keep things fair. Take turns on the slide.",
    "Rules take care of things. Keep drinks away from the computer.",
    "Rules help us get along. One person talks at a time.",
])
L.text('teach', 't-idea1', "1. A rule tells us what to do or what not to do. \"Walk by the pool\" is a rule. \"Do not run by the pool\" is the same rule said another way.")
L.text('teach', 't-idea2', "2. Rules are important because they keep people safe. The floor by a pool is wet. If you run, you can slip and get hurt. The rule keeps you safe.")
L.text('teach', 't-idea3', "3. Rules keep things fair. If everyone takes turns on the slide, every child gets to go.")
L.text('teach', 't-idea4', "4. Rules take care of things, and they help us get along. When books go back on the shelf, the next person can find them. When one person talks at a time, we can hear each other.")
L.text('teach', 't-idea5', "5. Every good rule has a reason. If you do not know the reason, ask a grown-up, \"Why do we have this rule?\"")
L.text('teach', 't-idea6', "6. We have rules in many places: at home, at school, in games, on the road and at the pool. Grown-ups have rules too. A driver must stop at a red light.")
L.text('teach', 't-idea7', "7. A rule only works when people keep it. If one driver does not stop at the red light, people can get hurt.")
L.text('teach', 't-idea8', "8. We have rules for computers, tablets and phones too. You already know one: ask a grown-up first. The next lessons tell you the reasons.")

L.text('worked', 'w1-intro', "Worked Example 1: The rule is \"Walk by the pool.\" What could happen if nobody kept this rule?")
L.step('w1-s1', "The floor by a pool is wet and slippery.")
L.step('w1-s2', "Someone could run, slip on the wet floor and get hurt. The rule keeps people safe.")
L.text('worked', 'w2-intro', "Worked Example 2: Three children all grab the same swing and start to push. Which rule would help: \"Take turns\" or \"Wash your hands\"?")
L.step('w2-s1', "The problem is that all three want the swing at once.")
L.step('w2-s2', "\"Take turns\" would help. Then each child gets a go, and that is fair.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova's friend Tam does not know why the class has the rule \"Raise your hand to talk.\" What can Tam do?")
L.step('w3-s1', "Every good rule has a reason.")
L.step('w3-s2', "Tam can ask the teacher, \"Why do we have this rule?\" The reason is that we can hear each other when one person talks at a time.")

RULES = ['pool', 'slide', 'books', 'hands', 'light', 'talk', 'drinks', 'carpark', 'dice', 'bed', 'tablet', 'trash']
SAYS = {'pool': "Walk by the pool.", 'slide': "Take turns on the slide.", 'books': "Put the books back on the shelf.", 'hands': "Wash your hands before you eat.",
        'light': "Cars stop at the red light.", 'talk': "Raise your hand to talk in class.", 'drinks': "Keep drinks away from the computer.",
        'carpark': "Hold a grown-up's hand in the car park.", 'dice': "Each player rolls the dice one time.", 'bed': "Lights out at bedtime.",
        'tablet': "Ask a grown-up before you use the tablet.", 'trash': "Put your trash in the bin."}
THEN = {'pool': "Someone could slip on the wet floor", 'slide': "Some children would never get a go", 'books': "Nobody could find the book they want", 'hands': "Germs could get into the food",
        'light': "Cars could crash into each other", 'talk': "Everyone would talk at once", 'drinks': "A spill could break the keys", 'carpark': "A child could step in front of a car",
        'dice': "One player could roll again and again", 'bed': "Children would be too tired the next day", 'tablet': "No grown-up would know to help keep you safe on it", 'trash': "The park would fill up with litter"}
WRONG = {'pool': ['books', 'talk'], 'slide': ['hands', 'trash'], 'books': ['pool', 'bed'], 'hands': ['slide', 'drinks'], 'light': ['tablet', 'dice'], 'talk': ['light', 'trash'],
         'drinks': ['carpark', 'bed'], 'carpark': ['hands', 'books'], 'dice': ['pool', 'drinks'], 'bed': ['talk', 'light'], 'tablet': ['slide', 'dice'], 'trash': ['carpark', 'tablet']}
WHY = {'pool': "The floor by a pool is wet. The rule keeps people from slipping.", 'slide': "Taking turns is fair. Every child gets a go.", 'books': "When books go back on the shelf, the next person can find them.",
       'hands': "Washing takes the germs off your hands before you touch food.", 'light': "The red light tells cars to stop, so they do not crash.", 'talk': "When one person talks at a time, we can hear each other.",
       'drinks': "A spilled drink can break a computer. The rule takes care of it.", 'carpark': "Cars move in a car park. Holding hands keeps a child safe.", 'dice': "One roll each is fair for every player.",
       'bed': "Sleep helps your body. The rule means you are rested the next day.", 'tablet': "When you ask first, a grown-up knows and can help keep you safe.", 'trash': "When trash goes in the bin, the park stays clean."}
HELP = {'turns': "Take turns, one by one", 'walk': "Walk, do not run", 'back': "Put things back", 'ask': "Ask a grown-up first", 'quiet': "Use a quiet voice", 'wash': "Wash your hands well"}


def without(id, rule, place, where, flip=False, **more):
    others = WRONG[rule][::-1] if flip else WRONG[rule]
    L.one(id, f"The rule is \"{SAYS[rule]}\" What could happen if nobody kept this rule?", put(THEN[rule], [THEN[o] for o in others], place), place, WHY[rule], where, **more)


def helps(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} Which rule would help?", put(HELP[right], [HELP[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


tell('gp1', "The rule is \"Wear a helmet on your bike.\" What could happen if a rider did not keep this rule?", "A fall could hurt the rider's head", ["The bike could turn blue", "The rider could get a turn"], 2,
     "A helmet protects your head if you fall. The rule keeps you safe.", 'guided', hint="What does a helmet cover?")
helps('gp2', "Two children both want to be first on the slide. They push each other.", 'turns', ['wash', 'quiet'], 1,
      "If they take turns, both get to go, and nobody is pushed.", 'guided', hint="What is fair when two people want the same thing?")
tell('gp3', "What is a rule?", "Something that tells us what to do", ["A game with a ball", "A snack for after school"], 3,
     "A rule tells us what to do or what not to do.", 'guided', hint="Look at the first word in the word list.")

tell('ip1', "The rule is \"Buckle your seat belt in the car.\" Why is this rule important?", "It keeps you safe if the car stops fast", ["It makes the car go faster", "It keeps the car clean"], 1,
     "A seat belt holds you in your seat. The rule keeps you safe.", 'independent')
tell('ip2', "The rule is \"Share the blocks.\" Why is this rule important?", "It is fair, so every child can build", ["It makes the blocks heavier", "It keeps the floor dry"], 3,
     "Sharing is fair. Every child gets some blocks.", 'independent')
tell('ip3', "The rule is \"Put the caps back on the markers.\" Why is this rule important?", "It takes care of the markers", ["It makes the room louder", "It gives everyone a turn"], 2,
     "Markers dry out with the caps off. The rule takes care of them.", 'independent')
helps('ip4', "Children run in the lunch room and bump into a boy who is holding a tray.", 'walk', ['back', 'wash'], 3, "If they walk, nobody is bumped.", 'independent')
helps('ip5', "Nobody can find the glue. Someone left it under a chair.", 'back', ['quiet', 'turns'], 2, "If things go back where they live, the next person can find them.", 'independent')
helps('ip6', "Ben has paint all over his fingers, and it is time for a snack.", 'wash', ['ask', 'walk'], 1, "Washing takes the paint and the germs off before he eats.", 'independent')
tell('ip7', "Do grown-ups have rules too?", "Yes. A driver must stop at a red light", ["No. Rules are only for children", "No. Rules are only for school"], 2,
     "Grown-ups have rules too. A driver must stop at a red light.", 'independent')
tell('ip8', "You do not know why a rule is there. What is a good thing to do?", "Ask a grown-up for the reason", ["Break the rule to find out", "Tell everyone the rule is silly"], 3,
     "Every good rule has a reason. If you do not know it, ask a grown-up.", 'independent')

L.written('ae1', "Talk with a grown-up about rules. One: tell two rules you have at home, at school or in a game. Two: for each rule, say why it is important. What could go wrong without it? Three: tell one rule your family has for a computer, a tablet, a phone or a TV. If you do not know the reason for it, ask. On a screen, a grown-up may type for you. On the printed page, you may draw one rule and a grown-up may write your words.",
          ["Tells two real rules from the child's own life.", "Gives a reason for each one, such as keeping someone safe, being fair, taking care of something or getting along.",
           "Tells one family rule about a device or the TV, or asks you for one.", "Says the reason for that rule, or asks you for the reason and then says it back in their own words."],
          "We hold hands in the car park, so I do not get hit by a car. We take turns picking the story, so it is fair. I ask before I use the tablet. I asked my mom why. She said so she can help keep me safe.", 'apply')
L.written('ext1', "Make up a new rule for a game you play with your family, such as a board game or a game of catch. Say why the rule would help. Then play the game with your rule. Did it help? Would you keep it or change it? On a screen, a grown-up may type for you. On the printed page, you may draw the game and a grown-up may write your rule.",
          ["Makes up one clear rule for a real game.", "Gives a reason: what the rule is meant to help with.", "Plays with the rule and says whether it helped.", "Says whether to keep the rule or change it."],
          "My rule is: the youngest player goes first. It helps because we always argue about who starts. We played. Nobody argued. I will keep it.", 'extension')

# A rule is told; the child picks what could happen without it. Each of the twelve results is right once and wrong
# twice, and no wrong result fits its rule.
for n, (rule, place) in enumerate(zip(RULES, places(12, 3, 211)), 1):
    without(f'c-without-{n}', rule, place, 'pool:what-could-happen-without-the-rule', flip=(n % 2 == 0))

# A problem is told; the child picks the rule that would help. Each of the six rules is right twice and wrong four times.
PROBLEMS = [("Three children grab the same swing at once and tug on it.", 'turns', ['quiet', 'walk'], "If they take turns, each child gets a go."),
            ("Children race down the hall and crash into each other.", 'walk', ['ask', 'back'], "If they walk, nobody crashes."),
            ("Nobody can find the scissors. They were left all over the room.", 'back', ['turns', 'wash'], "If things go back where they live, everyone can find them."),
            ("Mia walks out of the yard to see the dog next door. Nobody knows where she is.", 'ask', ['quiet', 'walk'], "If Mia asks first, a grown-up knows where she is and can keep her safe."),
            ("In the library, children shout. The people at the tables cannot read.", 'quiet', ['ask', 'wash'], "Quiet voices let other people read."),
            ("Ben makes mud pies. Then he picks up his sandwich with muddy fingers.", 'wash', ['ask', 'back'], "Washing takes the mud and the germs off before he eats."),
            ("Two children both want to stir the cake mix. They pull the spoon back and forth.", 'turns', ['quiet', 'back'], "If they take turns, both get to stir."),
            ("Tam runs across the wet bathroom floor and falls.", 'walk', ['wash', 'back'], "Walking on a wet floor keeps you from slipping."),
            ("A puzzle has pieces missing. They were left under the couch.", 'back', ['turns', 'walk'], "If the pieces go back in the box, the puzzle stays whole."),
            ("Sam takes his dad's phone into his room to play. His dad does not know.", 'ask', ['wash', 'walk'], "If Sam asks first, his dad knows and can help keep him safe."),
            ("The baby is asleep. Two children yell right by the baby's door.", 'quiet', ['turns', 'ask'], "Quiet voices let the baby sleep."),
            ("Mia pets the dog and sneezes into her hands. Then she reaches into the fruit bowl.", 'wash', ['turns', 'quiet'], "Washing takes the germs off before she touches food.")]
for n, ((story, right, others, why), place) in enumerate(zip(PROBLEMS, places(len(PROBLEMS), 3, 212)), 1):
    helps(f'c-help-{n}', story, right, others if n % 2 else others[::-1], place, why, 'pool:which-rule-would-help')

# What rules are and why they matter.
IDEAS = [("What does a rule do?", "It tells us what to do or not to do", ["It gives us a snack", "It makes the day longer"], "A rule tells us what to do or what not to do."),
         ("Nova does not know why her class has a rule. What is a good thing for Nova to do?", "Ask the teacher why", ["Break the rule to find out the reason", "Stop keeping all the rules"], "Every good rule has a reason. If you do not know it, ask a grown-up."),
         ("A game has no rules at all. What will most likely happen?", "The players will not agree on what is fair", ["Every player will win", "The game will end at once"], "Rules keep a game fair. With no rules, players will not agree on what is fair."),
         ("Are rules only for children?", "No. Grown-ups have rules too", ["Yes. Rules are only for children under six", "Yes, and only at school"], "Grown-ups have rules too. A driver must stop at a red light."),
         ("Where do people have rules?", "At home, at school and on the road", ["Only at school", "Only at the swimming pool"], "We have rules in many places."),
         ("Tam does not keep the rule \"Walk by the pool.\" Tam slips and knocks into a small child. Who can a broken rule hurt?", "Tam and other people too", ["Nobody", "Only the water in the pool"], "A rule only works when people keep it. A broken rule can hurt you and other people."),
         ("A rule at home says, \"Ask before you use the tablet.\" How often should you ask?", "Every time", ["Only the first time", "Only when the tablet is new"], "A rule works when we keep it every time."),
         ("What does every good rule have?", "A reason", ["A prize for the winner", "A song to sing"], "Every good rule has a reason."),
         ("Nova's class makes a rule: one person talks at a time. What does that rule help the class do?", "Hear each other", ["Run faster in the hall", "Stay up late at night"], "When one person talks at a time, we can hear each other."),
         ("One driver does not stop at the red light. All the other drivers do. Is everyone safe?", "No. A rule works when everyone keeps it", ["Yes. One driver does not matter", "Yes. Red lights are for walkers"], "A rule only works when people keep it. One driver who does not stop can hurt people.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 213)), 1):
    tell(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-rules')
L.check({"what-could-happen-without-the-rule": 3, "which-rule-would-help": 3, "about-rules": 2}, {"what-could-happen-without-the-rule": 2, "which-rule-would-help": 1, "about-rules": 1},
        ['what-could-happen-without-the-rule', 'which-rule-would-help', 'about-rules'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of talking about your own family's rules",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "No device is needed for this lesson. It opens a group of safety lessons, and every one of them is a rule with a reason. This lesson sets up the idea that a rule is there for a reason.",
        "Start with a rule your child already keeps, such as holding hands in a car park. Ask, \"Why do we do that? What could happen if we did not?\"",
        "Use four plain reasons: rules keep people safe, keep things fair, take care of things, and help us get along. A rule can have more than one reason. Accept any sensible reason your child gives.",
        "Your family's rules may differ from the ones in this lesson. That is fine. Use your own, and say your own reasons.",
        "If your child says a rule is unfair, listen, and give the reason for it. The standard asks children to state why rules are important, not to agree with every rule.",
        "End with devices: your child has been asking before touching a computer, a tablet or a phone. Tell your child that the next lesson is about the reason for that rule.",
        "The questions on the screen cannot hear your child give reasons in their own words. \"Apply and explain\" is where you hear it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking rules are there to stop fun or to punish.", "coachingPrompt": "What could happen at the pool if nobody walked? So who is the rule looking after?"},
        {"misconception": "Thinking a rule matters only when a grown-up is watching.", "coachingPrompt": "Is the floor still wet when nobody is looking? Then does the rule still help?"},
        {"misconception": "Thinking rules are only for children.", "coachingPrompt": "What must a driver do at a red light? Is the driver a child?"},
        {"misconception": "Knowing a rule but not its reason.", "coachingPrompt": "You know the rule. What do you think it is for? Let us find out."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give a rule and ask what could happen if nobody kept it.",
        "Three questions tell about a problem and ask which rule would help.",
        "Two questions ask about rules in general: what a rule is, that every good rule has a reason, and that a rule works when everyone keeps it.",
        "The check shows that your child can match a rule to its reason. It cannot hear your child state why a rule is important in their own words. That is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
