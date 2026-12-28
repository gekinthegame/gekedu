"""Kindergarten Science M2-L03, SC.K.P.13.1: python3 l03.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 3, "Push It, Pull It: Changing How a Thing Moves",
           {"skill": 'gk.science.p.push_and_pull', "standard": 'SC.K.P.13.1', "prerequisites": ['SC.K.P.12.1']})

L.text('goal', 'g-world', "Beeper the robot has a wagon full of gears. The wagon sits still. Beeper pushes from behind, and it rolls. Beeper pushes harder, and it rolls faster. Beeper grabs the handle and pulls back, and it stops. Pushes and pulls change how the wagon moves!")
L.text('goal', 'g-goal', "Goal: I can tell a push from a pull, and tell how a push or a pull changes the way a thing moves.")
L.items('goal', 'g-before', ["You can tell how a thing moves: fast, slow, straight, or round and round.", "Have a ball and a toy car, and a box with a string tied to it.", "Have a clear bit of floor.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Push', "To move a thing away from you.")
L.word('g-word2', 'Pull', "To move a thing toward you.")
L.word('g-word3', 'Motion', "Moving. A rolling ball is in motion.")
L.word('g-word4', 'Direction', "The way a thing is going: forward, back, left or right.")

L.text('teach', 't-head', "What a Push or a Pull Can Do")
L.items('teach', 't-chart', [
    "Start a thing moving.",
    "Stop a thing that is moving.",
    "Make it go faster.",
    "Make it go slower.",
    "Make it turn and go a new way.",
])
L.text('teach', 't-idea1', "1. A push moves a thing away from you. You push a swing, a cart and a doorbell. A kick is a push with your foot.")
L.text('teach', 't-idea2', "2. A pull moves a thing toward you. You pull a wagon by its handle, a drawer to open it, and your socks to get them on.")
L.text('teach', 't-idea3', "3. A thing that is sitting still stays still until something pushes it or pulls it.")
L.text('teach', 't-idea4', "4. A push or a pull can start a thing moving. It can also stop a moving thing, like when you catch a rolling ball.")
L.text('teach', 't-idea5', "5. A push or a pull can make a moving thing go faster or slower. Push a moving swing from behind and it goes faster.")
L.text('teach', 't-idea6', "6. A push or a pull can make a moving thing turn. Tap a rolling ball on its side and it goes a new way.")
L.text('teach', 't-idea7', "7. A hard push makes a thing go faster and farther than a soft push.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper opens a drawer by its handle. Is that a push or a pull?")
L.step('w1-s1', "To open a drawer, you move it toward you.")
L.step('w1-s2', "Moving a thing toward you is a pull.")
L.text('worked', 'w2-intro', "Worked Example 2: A ball is rolling across the floor. Beeper puts a hand in front of it. Now the ball is still. What did Beeper's push do?")
L.step('w2-s1', "The ball was moving. Now it is not moving.")
L.step('w2-s2', "The push stopped it.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper wants a toy car to roll all the way across the room. What kind of push should Beeper give it?")
L.step('w3-s1', "A soft push makes it go a little way. A hard push makes it go far.")
L.step('w3-s2', "Beeper should give it a hard push.")

KIND = {'push': "A push", 'pull': "A pull", 'none': "No push and no pull"}
DID = {'start': "Started it moving", 'stop': "Stopped it", 'fast': "Made it go faster", 'slow': "Made it go slower", 'turn': "Made it turn"}


def kind(id, story, right, place, why, where, **more):
    others = [k for k in ['push', 'pull', 'none'] if k != right]
    L.one(id, f"{story} What is that?", put(KIND[right], [KIND[o] for o in others], place), place, why, where, **more)


def did(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} What did Beeper do to it?", put(DID[right], [DID[o] for o in others], place), place, why, where, **more)


def hard(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


kind('gp1', "Beeper kicks a can down the path.", 'push', 2, "A kick moves the can away from Beeper. That is a push.", 'guided', hint="Does the can go away from Beeper or toward Beeper?")
did('gp2', "A toy car sits still. Beeper taps it from behind. Now it is rolling.", 'start', ['stop', 'slow'], 1, "It was still, and now it is rolling. The push started it moving.", 'guided', hint="Was it moving before? Is it moving now?")
hard('gp3', "Beeper wants a ball to roll just a little way. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], 3,
     "A soft push makes a thing go a little way.", 'guided', hint="A hard push sends it far.")

kind('ip1', "Beeper tugs a wagon along by its handle. The wagon comes along behind Beeper.", 'pull', 1, "The wagon moves toward Beeper. That is a pull.", 'independent')
kind('ip2', "Beeper presses a button on a toy with one finger.", 'push', 3, "Beeper's finger moves the button away. That is a push.", 'independent')
kind('ip3', "Beeper looks at a ball on the grass. Beeper does not touch it. The ball sits still.", 'none', 2, "Nothing moved the ball. There was no push and no pull.", 'independent')
did('ip4', "A ball is rolling. Beeper catches it and holds it still.", 'stop', ['fast', 'start'], 3, "It was moving, and now it is still. Beeper stopped it.", 'independent')
did('ip5', "A swing is going back and forth. Beeper gives it a shove from behind as it goes forward. Now it swings higher and quicker.", 'fast', ['stop', 'turn'], 2,
    "It was moving, and now it moves quicker. The push made it go faster.", 'independent')
did('ip6', "A toy car rolls straight ahead. Beeper taps it on its side. Now it rolls off to the right.", 'turn', ['slow', 'stop'], 1, "It was going straight, and now it goes right. The push made it turn.", 'independent')
hard('ip7', "Two toy boats are the same. Beeper gives the silver boat a hard push and the tan boat a soft push. Which boat goes farther?", "The silver boat", ["The tan boat", "They go the same"], 2,
     "A hard push makes a thing go farther than a soft push.", 'independent')
L.one('ip8', "A box sits still on the floor. Nothing pushes it. Nothing pulls it. What will the box do?", ["Roll away", "Stay still", "Jump up"], 2,
      "A thing that is sitting still stays still until something pushes it or pulls it.", 'independent')

L.written('ae1', "Work with a grown-up on a clear bit of floor. Push a toy car to start it. Pull a box toward you by its string. Roll a ball, then stop it with your hand. Roll it again, and tap its side to make it turn. Push the car softly, then push it hard. Each time, tell a grown-up if you used a push or a pull, and how the thing's motion changed. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Uses a real push and a real pull, and names each one correctly.", "Starts a thing moving and stops a moving thing, and says so.",
           "Makes a rolling thing turn, and says that it went a new way.", "Compares a soft push with a hard push, and says the hard push made it go faster or farther.",
           "Says that a push or a pull changed how the thing moved."],
          "I pushed the car and it started to roll. I pulled the box to me. I stopped the ball with my hand. That was a push. I tapped the ball and it turned. The hard push made the car go far.", 'apply')
L.written('ext1', "Go on a push and pull hunt at home with a grown-up. Find three things you push and three things you pull. Try each one. Tell a grown-up what you found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds three things that are pushed, such as a door, a light switch, a toy car or a button.", "Finds three things that are pulled, such as a drawer, a zipper, a wagon or a sock.", "Tries each one. Some things, such as a door, can be both pushed and pulled."],
          "I push the door shut, the light switch and my toy truck. I pull the drawer, my zipper and my blanket.", 'extension')

# A push is right five times, a pull five times, and no push and no pull two times. The words push and pull are not in the story.
KINDS = [("Beeper kicks a ball away.", 'push', "A kick moves the ball away from Beeper. That is a push."),
         ("Beeper opens a fridge door by its handle.", 'pull', "To open a fridge door, you move it toward you. That is a pull."),
         ("Beeper shoves a shopping cart ahead down the aisle.", 'push', "The cart moves away, ahead of Beeper. That is a push."),
         ("Beeper tugs a wagon along by its handle. The wagon comes along behind.", 'pull', "The wagon moves toward Beeper. That is a pull."),
         ("Beeper looks at a ball on the grass and does not touch it. The ball sits still.", 'none', "Nothing moved the ball. There was no push and no pull."),
         ("Beeper presses a doorbell with one finger.", 'push', "The finger moves the button away. That is a push."),
         ("Beeper holds a rope and drags a sled across the snow. The sled follows.", 'pull', "The sled moves toward Beeper. That is a pull."),
         ("Beeper shuts a drawer with one hand.", 'push', "To shut a drawer, you move it away from you. That is a push."),
         ("Beeper tugs a sock up over a foot.", 'pull', "The sock moves up toward Beeper. That is a pull."),
         ("Beeper thinks about a toy truck on the shelf. Nobody touches it. The truck does not move.", 'none', "Nothing moved the truck. There was no push and no pull."),
         ("Beeper stands behind a friend on a swing and sends the swing forward with two hands.", 'push', "The swing moves away from Beeper. That is a push."),
         ("Beeper reels in a kite by its string. The kite comes closer.", 'pull', "The kite moves toward Beeper. That is a pull.")]
for n, ((story, right, why), place) in enumerate(zip(KINDS, places(len(KINDS), 3, 81)), 1):
    kind(f'c-kind-{n}', story, right, place, why, 'pool:push-or-pull')

# Each of the five changes is the answer two times and is offered six times.
DIDS = [("A ball sits still on the grass. Beeper kicks it. Now the ball is rolling.", 'start', ['stop', 'slow'], "It was still, and now it is rolling. The push started it moving."),
        ("A ball is rolling to Beeper. Beeper catches it and holds it still.", 'stop', ['fast', 'turn'], "It was moving, and now it is still. Beeper stopped it."),
        ("A swing is going back and forth. Beeper shoves it from behind as it goes forward. Now it swings higher and quicker.", 'fast', ['slow', 'start'], "It was moving, and now it moves quicker. The push made it go faster."),
        ("A wagon is rolling down a hill fast. Beeper holds the handle and leans back. The wagon still rolls, but now it creeps.", 'slow', ['turn', 'fast'], "It was fast, and now it creeps. The pull made it go slower."),
        ("A ball rolls straight ahead. Beeper taps it on its side. Now it rolls off to the left.", 'turn', ['start', 'stop'], "It was going straight, and now it goes left. The push made it turn."),
        ("A toy boat floats still in the tub. Beeper tugs its string. Now the boat is gliding along.", 'start', ['turn', 'stop'], "It was still, and now it is gliding. The pull started it moving."),
        ("A toy truck rolls across the floor. Beeper puts a foot in front of it. The truck bumps the foot and sits still.", 'stop', ['slow', 'start'], "It was moving, and now it is still. Beeper stopped it."),
        ("A cart is rolling slowly. Beeper runs up behind it and shoves it the same way it is going. Now it zooms.", 'fast', ['stop', 'turn'], "It was slow, and now it zooms. The push made it go faster."),
        ("A sled zips down the hill with Beeper's rope trailing. Beeper tugs back on the rope. The sled keeps going, but not as quickly.", 'slow', ['start', 'stop'], "It was quick, and now it is not as quick. The pull made it go slower."),
        ("A toy boat glides straight across the tub. Beeper nudges its side with one finger. Now it glides off to the right, no faster and no slower.", 'turn', ['fast', 'slow'], "It was going straight, and now it goes to the right. The push on its side made it turn.")]
for n, ((story, right, others, why), place) in enumerate(zip(DIDS, places(len(DIDS), 3, 82)), 1):
    did(f'c-did-{n}', story, right, others, place, why, 'pool:what-the-push-or-pull-did')

HARD = [("Beeper wants a ball to roll all the way across the yard. What kind of push should Beeper give it?", "A hard push", ["A soft push", "No push"], "A hard push makes a thing go far."),
        ("Beeper wants a toy car to roll just one tiny bit. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], "A soft push makes a thing go a little way."),
        ("Beeper wants a block to stay just where it is. What kind of push should Beeper give it?", "No push", ["A hard push", "A soft push"], "A thing that is sitting still stays still when nothing pushes it."),
        ("Beeper wants a friend's swing to go very high and fast. What kind of push should Beeper give it?", "A hard push", ["A soft push", "No push"], "A hard push makes a thing go faster."),
        ("Beeper wants a doll's cradle to rock gently and slowly. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], "A soft push makes a thing move gently and slowly."),
        ("Two toy cars are the same. Beeper gives the red car a hard push and the blue car a soft push. Which car goes farther?", "The red car", ["The blue car", "They go the same"], "A hard push makes a thing go farther than a soft push."),
        ("Two toy cars are the same. Beeper gives the yellow car a soft push and the green car a hard push. Which car goes farther?", "The green car", ["The yellow car", "They go the same"], "A hard push makes a thing go farther than a soft push."),
        ("Two balls are the same. Beeper gives the black ball a hard push and the white ball a soft push. Which ball stops first?", "The white ball", ["The black ball", "They go the same"], "A soft push does not send a thing as far, so the white ball stops first."),
        ("Two balls are the same. Beeper gives the pink ball and the brown ball the very same push. Which ball goes farther?", "They go the same", ["The pink ball", "The brown ball"], "The same push on the same kind of ball sends each one the same way."),
        ("Two toy trucks are the same. Beeper gives the orange truck a soft push and the purple truck a hard push. Which truck goes slower?", "The orange truck", ["The purple truck", "They go the same"], "A soft push makes a thing go slower than a hard push.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(HARD, places(len(HARD), 3, 83)), 1):
    hard(f'c-hard-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:hard-push-soft-push')
L.check({"push-or-pull": 3, "what-the-push-or-pull-did": 3, "hard-push-soft-push": 2}, {"push-or-pull": 1, "what-the-push-or-pull-did": 2, "hard-push-soft-push": 1},
        ['push-or-pull', 'what-the-push-or-pull-did', 'hard-push-soft-push'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a ball, a toy car, a small box with a string tied to it, and a clear bit of floor.",
        "Start with the body: \"Push my hands away. Now pull my hands toward you.\" Away is a push. Toward is a pull.",
        "Then show the five changes with the ball: start it, stop it, make it go faster, make it go slower, make it turn. Say what changed each time.",
        "Ask before each try: \"What do you think will happen?\" Then try it and talk about what you both saw.",
        "Safety: roll, do not throw. Keep pushes on toys and not on people or pets.",
        "The questions on the screen cannot see your child's hands. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who cannot push or pull with the hands can use a foot, an elbow or a stick, or tell you what to do and say what will happen.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a thing moves by itself, with no push or pull.", "coachingPrompt": "The ball is still. Watch it. Does it move? What do we have to do?"},
        {"misconception": "Thinking stopping a thing is not a push.", "coachingPrompt": "Feel the ball bump your hand. Your hand pushed back on the ball."},
        {"misconception": "Mixing up push and pull.", "coachingPrompt": "Did it go away from you or come toward you?"},
        {"misconception": "Thinking pushes only start things.", "coachingPrompt": "The ball is rolling. Tap its side. What happened to the way it was going?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Beeper did, without the words push or pull, and ask if it was a push, a pull, or no push and no pull.",
        "Three questions tell what a thing was doing before and after Beeper pushed or pulled it, and ask what changed: started, stopped, faster, slower or turned.",
        "Two questions are about hard and soft pushes.",
        "The check shows that your child knows what pushes and pulls do. It cannot see real ones. Changing the motion of a real thing is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
