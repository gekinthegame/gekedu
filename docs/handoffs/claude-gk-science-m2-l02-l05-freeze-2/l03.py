"""Kindergarten Science M2-L03, SC.K.P.13.1: python3 l03.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 3, "Push It, Pull It: Changing How a Thing Moves",
           {"skill": 'gk.science.p.push_and_pull', "standard": 'SC.K.P.13.1', "prerequisites": ['SC.K.P.12.1']})

L.text('goal', 'g-world', "Beeper the robot has a wagon full of gears. The wagon sits still. Beeper pushes from behind, and it rolls. Beeper pushes harder, and it rolls faster. Beeper grabs the handle and pulls back, and it stops. Pushes and pulls change how the wagon moves!")
L.text('goal', 'g-goal', "Goal: I can tell a push from a pull, and tell how a push or a pull changes the way a thing moves.")
L.items('goal', 'g-before', ["You can tell how a thing moves: fast, slow, straight, or round and round.", "Have a ball and a toy car, and a box with a string tied to it.", "Have a clear bit of floor.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Push', "A press on a thing, away from you. A push can start a thing, and it can slow or stop a moving thing.")
L.word('g-word2', 'Pull', "A tug on a thing, toward you. A pull can start a thing, and it can slow or stop a moving thing.")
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
L.text('teach', 't-idea1', "1. A push presses a thing away from you. You push a cart, a door and a doorbell. A kick is a push with your foot.")
L.text('teach', 't-idea2', "2. A pull tugs a thing toward you. You pull a wagon by its handle, a drawer to open it, and your socks to get them on.")
L.text('teach', 't-idea3', "3. A thing sitting still on a flat floor does not start to move by itself. It takes a push or a pull to get it going.")
L.text('teach', 't-idea4', "4. A push or a pull can start a thing moving. It can also stop a moving thing, like when you catch a rolling ball.")
L.text('teach', 't-idea5', "5. A push or a pull can make a moving thing go faster or slower. Push a rolling toy car from behind, the same way it is going, and it goes faster. Push against the way it is going and it slows down.")
L.text('teach', 't-idea6', "6. A push or a pull can make a moving thing turn. Tap a rolling ball on its side and it goes a new way.")
L.text('teach', 't-idea7', "7. Try a soft push and a hard push on the same toy car. Start it from still each time, on the same floor, and push the same way for just as long. After the hard push the car can go faster and farther. Watch and tell what really happens.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper opens a drawer by its handle. Is that a push or a pull?")
L.step('w1-s1', "To open a drawer, you move it toward you.")
L.step('w1-s2', "Moving a thing toward you is a pull.")
L.text('worked', 'w2-intro', "Worked Example 2: A ball is rolling across the floor. Beeper puts a hand in front of it. Now the ball is still. What did Beeper's push do?")
L.step('w2-s1', "The ball was moving. Now it is not moving.")
L.step('w2-s2', "The push stopped it.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper wants a toy car to roll all the way across the room. What kind of push should Beeper give it?")
L.step('w3-s1', "On the same floor, a soft push can make it go a little way. A hard push can make it go farther.")
L.step('w3-s2', "Beeper should give it a hard push.")

KIND = {'push': "Beeper pushed", 'pull': "Beeper pulled", 'none': "Beeper did neither"}
DID = {'start': "Started it moving", 'stop': "Stopped it", 'fast': "Made it go faster", 'slow': "Made it go slower", 'turn': "Made it turn"}


def kind(id, story, right, place, why, where, **more):
    others = [k for k in ['push', 'pull', 'none'] if k != right]
    L.one(id, f"{story} What did Beeper do?", put(KIND[right], [KIND[o] for o in others], place), place, why, where, **more)


def did(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} What did Beeper do to it?", put(DID[right], [DID[o] for o in others], place), place, why, where, **more)


JUST = "They are just as fast"


def match(things, where, how, ask):
    return f"Two {things} are the same. They sit still, side by side, {where}. Beeper pushes both the same way for just as long: {how}. {ask}"


def hard(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


kind('gp1', "Beeper kicks a can down the path.", 'push', 2, "A kick presses the can away from Beeper. Beeper pushed.", 'guided', hint="Does the can go away from Beeper or toward Beeper?")
did('gp2', "A toy car sits still. Beeper taps it from behind. Now it is rolling.", 'start', ['stop', 'slow'], 1, "It was still, and now it is rolling. The push started it moving.", 'guided', hint="Was it moving before? Is it moving now?")
hard('gp3', "Beeper wants a ball to roll just a little way. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], 3,
     "A soft push makes a thing go a little way.", 'guided', hint="A hard push sends it far.")

kind('ip1', "Beeper tows a toy duck along by its string. The duck comes along behind Beeper.", 'pull', 1, "The string tugs the duck toward Beeper. Beeper pulled.", 'independent')
kind('ip2', "Beeper presses a button on a toy with one finger.", 'push', 3, "Beeper's finger presses the button away. Beeper pushed.", 'independent')
kind('ip3', "Beeper looks at a block on the rug. Beeper does not touch it. The block sits still.", 'none', 2, "Beeper did not touch the block, so Beeper did not push and did not pull.", 'independent')
did('ip4', "A toy train rolls along. Beeper puts a hand on it and holds it still.", 'stop', ['fast', 'start'], 3, "It was moving, and now it is still. Beeper stopped it.", 'independent')
did('ip5', "A toy car rolls slowly. Beeper taps it from behind, the same way it is going. Now it rolls quicker.", 'fast', ['stop', 'turn'], 2,
    "It was moving, and now it moves quicker. The push made it go faster.", 'independent')
did('ip6', "A toy car rolls straight ahead. Beeper taps it on its side. Now it rolls off to the right.", 'turn', ['slow', 'stop'], 1, "It was going straight, and now it goes right. The push made it turn.", 'independent')
hard('ip7', match('toy boats', 'in the same tub', "the silver boat hard and the tan boat softly", "Which boat is faster just after the push?"), "The silver boat", ["The tan boat", JUST], 2,
     "Same boat, same water, same kind of push, but harder. The harder push makes the silver boat faster.", 'independent')
L.one('ip8', "A box sits still on a flat floor. Nobody touches it, and nothing bumps it. What will the box do?", ["Roll away", "Stay still", "Jump up"], 2,
      "A thing sitting still on a flat floor does not start to move by itself. It takes a push or a pull to get it going.", 'independent')

L.written('ae1', "Work with a grown-up on a clear bit of floor. Push a toy car to start it. Pull a box toward you by its string. Roll a ball, then stop it with your hand. Roll it again, and tap its side to make it turn. Push the car softly, then push it hard. Each time, tell a grown-up if you used a push or a pull, and how the thing's motion changed. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Uses a real push and a real pull, and names each one correctly.", "Starts a thing moving and stops a moving thing, and says so.",
           "Makes a rolling thing turn, and says that it went a new way.", "Compares a soft push with a hard push on the same toy from the same spot, and tells what really happened. Most often the hard push sends it faster or farther.",
           "Says that a push or a pull changed how the thing moved."],
          "I pushed the car and it started to roll. I pulled the box to me. I stopped the ball with my hand. That was a push. I tapped the ball and it turned. The hard push made the car go far.", 'apply')
L.written('ext1', "Go on a push and pull hunt at home with a grown-up. Find three things you push and three things you pull. Try each one. Tell a grown-up what you found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds three things that are pushed, such as a door, a light switch, a toy car or a button.", "Finds three things that are pulled, such as a drawer, a zipper, a wagon or a sock.", "Tries each one. Some things, such as a door, can be both pushed and pulled."],
          "I push the door shut, the light switch and my toy truck. I pull the drawer, my zipper and my blanket.", 'extension')

# A push is right five times, a pull five times, and no push and no pull two times. The words push and pull are not in the story.
KINDS = [("Beeper kicks a ball away.", 'push', "A kick presses the ball away from Beeper. Beeper pushed."),
         ("Beeper opens a fridge door by its handle.", 'pull', "To open a fridge door, you tug it toward you. Beeper pulled."),
         ("Beeper shoves a shopping cart ahead down the aisle.", 'push', "Beeper presses the cart away, ahead. Beeper pushed."),
         ("Beeper tugs a wagon along by its handle. The wagon comes along behind.", 'pull', "The handle tugs the wagon toward Beeper. Beeper pulled."),
         ("Beeper looks at a ball on the grass and does not touch it. The ball sits still.", 'none', "Beeper did not touch the ball, so Beeper did not push and did not pull."),
         ("Beeper presses a doorbell with one finger.", 'push', "The finger presses the button away. Beeper pushed."),
         ("Beeper holds a rope and drags a sled across the snow. The sled follows.", 'pull', "The rope tugs the sled toward Beeper. Beeper pulled."),
         ("Beeper shuts a drawer with one hand.", 'push', "To shut a drawer, you press it away from you. Beeper pushed."),
         ("Beeper tugs a sock up over a foot.", 'pull', "Beeper tugs the sock up toward Beeper. Beeper pulled."),
         ("Beeper thinks about a toy truck on the shelf. Beeper does not touch it. The truck does not move.", 'none', "Beeper did not touch the truck, so Beeper did not push and did not pull."),
         ("Beeper stands behind a toy cart on a clear floor and sends it forward with two hands.", 'push', "Beeper presses the cart away, forward. Beeper pushed."),
         ("Beeper reels in a kite by its string. The kite comes closer.", 'pull', "The string tugs the kite toward Beeper. Beeper pulled.")]
for n, ((story, right, why), place) in enumerate(zip(KINDS, places(len(KINDS), 3, 81)), 1):
    kind(f'c-kind-{n}', story, right, place, why, 'pool:push-or-pull')

# Each of the five changes is the answer two times and is offered six times.
DIDS = [("A ball sits still on the grass. Beeper kicks it. Now the ball is rolling.", 'start', ['stop', 'slow'], "It was still, and now it is rolling. The push started it moving."),
        ("A ball is rolling to Beeper. Beeper catches it and holds it still.", 'stop', ['fast', 'turn'], "It was moving, and now it is still. Beeper stopped it."),
        ("An empty swing is going back and forth. Beeper shoves it from behind as it goes forward. Now it swings higher and quicker.", 'fast', ['slow', 'start'], "It was moving, and now it moves quicker. The push made it go faster."),
        ("A wagon is rolling down a hill fast. Beeper holds the handle and leans back. The wagon still rolls, but now it creeps.", 'slow', ['turn', 'fast'], "It was fast, and now it creeps. The pull made it go slower."),
        ("A ball rolls straight ahead. Beeper taps it on its side. Now it rolls off to the left.", 'turn', ['start', 'stop'], "It was going straight, and now it goes left. The push made it turn."),
        ("A toy boat floats still in the tub. Beeper tugs its string. Now the boat is gliding along.", 'start', ['turn', 'stop'], "It was still, and now it is gliding. The pull started it moving."),
        ("A toy truck rolls across the floor. Beeper puts a foot in front of it. The truck bumps the foot and sits still.", 'stop', ['slow', 'start'], "It was moving, and now it is still. Beeper stopped it."),
        ("A cart is rolling slowly. Beeper runs up behind it and shoves it the same way it is going. Now it zooms.", 'fast', ['stop', 'turn'], "It was slow, and now it zooms. The push made it go faster."),
        ("A sled zips down the hill with Beeper's rope trailing. Beeper tugs back on the rope. The sled keeps going, but not as quickly.", 'slow', ['start', 'stop'], "It was quick, and now it is not as quick. The pull made it go slower."),
        ("A toy boat glides straight across the tub. Beeper nudges its side with one finger. Now it glides off to the right, no faster and no slower.", 'turn', ['fast', 'slow'], "It was going straight, and now it goes to the right. The push on its side made it turn.")]
for n, ((story, right, others, why), place) in enumerate(zip(DIDS, places(len(DIDS), 3, 82)), 1):
    did(f'c-did-{n}', story, right, others, place, why, 'pool:what-the-push-or-pull-did')

HARD = [("Beeper wants a ball to roll all the way across the yard. What kind of push should Beeper give it?", "A hard push", ["A soft push", "No push"], "A hard push can send a thing far."),
        ("Beeper wants a toy car to roll just one tiny bit. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], "A soft push can make a thing go just a little way."),
        ("Beeper wants a block to stay just where it is on a flat floor. What kind of push should Beeper give it?", "No push", ["A hard push", "A soft push"], "A block sitting still on a flat floor does not start to move by itself."),
        ("Beeper wants a toy truck to zoom fast across a clear floor. What kind of push should Beeper give it?", "A hard push", ["A soft push", "No push"], "A hard push can make a thing go fast."),
        ("Beeper wants a doll's cradle to rock gently and slowly. What kind of push should Beeper give it?", "A soft push", ["A hard push", "No push"], "A soft push can make a thing move gently and slowly."),
        (match('toy cars', 'on the same flat floor', "the red car hard and the blue car softly", "Which car is faster just after the push?"), "The red car", ["The blue car", JUST], "Same car, same floor, same kind of push, but harder. The harder push makes the red car faster."),
        (match('toy cars', 'on the same flat floor', "the yellow car softly and the green car hard", "Which car is faster just after the push?"), "The green car", ["The yellow car", JUST], "Same car, same floor, same kind of push, but harder. The harder push makes the green car faster."),
        (match('balls', 'on the same flat floor', "the black ball hard and the white ball softly", "Which ball is slower just after the push?"), "The white ball", ["The black ball", JUST], "Same ball, same floor, same kind of push, but softer. The softer push leaves the white ball slower."),
        (match('balls', 'on the same flat floor', "the pink ball and the brown ball just as hard", "Which ball is faster just after the push?"), JUST, ["The pink ball", "The brown ball"], "Same ball, same floor and the very same push, so they are just as fast."),
        (match('toy trucks', 'on the same flat floor', "the orange truck softly and the purple truck hard", "Which truck is slower just after the push?"), "The orange truck", ["The purple truck", JUST], "Same truck, same floor, same kind of push, but softer. The softer push leaves the orange truck slower.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(HARD, places(len(HARD), 3, 83)), 1):
    hard(f'c-hard-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:hard-push-soft-push')
L.check({"push-or-pull": 3, "what-the-push-or-pull-did": 3, "hard-push-soft-push": 2}, {"push-or-pull": 1, "what-the-push-or-pull-did": 2, "hard-push-soft-push": 1},
        ['push-or-pull', 'what-the-push-or-pull-did', 'hard-push-soft-push'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a ball, a toy car, a small box with a string tied to it, and a clear bit of floor.",
        "Start with a toy car on the floor: \"Push the car away from you. Now pull it back toward you.\" Away is a push. Toward is a pull.",
        "For soft and hard pushes, use the same toy from the same spot on the same floor each time, and let your child tell what really happened, even if it is not what you expected.",
        "Then show the five changes with the ball: start it, stop it, make it go faster, make it go slower, make it turn. Say what changed each time.",
        "Ask before each try: \"What do you think will happen?\" Then try it and talk about what you both saw.",
        "Safety: roll, do not throw. Keep pushes and pulls on toys and not on people or pets. Use a clear floor.",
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
        "Three questions tell what Beeper did, without the words push or pull, and ask if Beeper pushed, pulled or did neither.",
        "Three questions tell what a thing was doing before and after Beeper pushed or pulled it, and ask what changed: started, stopped, faster, slower or turned.",
        "Two questions are about hard and soft pushes. Some ask what kind of push to use. Some tell about two same things pushed the same way from still on the same floor, one hard and one softly, and ask which is faster or slower just after.",
        "The check shows that your child knows what pushes and pulls do. It cannot see real ones. Changing the motion of a real thing is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
