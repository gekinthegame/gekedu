"""Kindergarten Science M3-L05, SC.K.E.5.6: python3 l05.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(3, 5, "Near and Far: Why Far Things Look Small",
           {"skill": 'gk.science.e.near_and_far', "standard": 'SC.K.E.5.6', "prerequisites": ['SC.K.E.5.5']})

L.text('goal', 'g-world', "Cosmo the space explorer waves goodbye to a friend. The friend walks down the long road. Step by step, the friend looks smaller and smaller, until Cosmo could cover the friend with one thumb! Did the friend shrink? No. The friend is far away now.")
L.text('goal', 'g-goal', "Goal: I can tell which things are near and which are far away, and tell that the same thing looks smaller when it is farther away.")
L.items('goal', 'g-before', ["You can tell which things look big and which look small from where you stand.", "Have a ball or a toy, and a long hall, yard or path.", "A grown-up or a partner works with you.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Near', "Close to you.")
L.word('g-word2', 'Far', "A long way from you.")
L.word('g-word3', 'Nearby', "Not far away.")
L.word('g-word4', 'Distance', "How far it is from one thing to another.")

L.text('teach', 't-head', "The Same Thing Looks Smaller Farther Away")
L.items('teach', 't-chart', [
    "Near things are close to you: your hand, your shoes, the tree beside you.",
    "Far things are a long way off: a hill across the valley, a plane high up, the Moon.",
    "A thing looks bigger when it is near.",
    "The same thing looks smaller when it is far away. It did not shrink.",
])
L.text('teach', 't-idea1', "1. Some things are near you and some are far away. Your shoes are near. The Moon is very far.")
L.text('teach', 't-idea2', "2. A thing looks big when it is near. A plane on the ground beside you looks huge.")
L.text('teach', 't-idea3', "3. The same thing looks small when it is far away. That plane, high in the sky, looks like a toy. It is still a big plane.")
L.text('teach', 't-idea4', "4. When a thing comes toward you, it looks bigger and bigger. When it goes away from you, it looks smaller and smaller.")
L.text('teach', 't-idea5', "5. Things in the sky are far away. Birds and clouds are far. The Moon is much, much farther than the clouds. Clouds can pass in front of the Moon.")
L.text('teach', 't-idea6', "6. Stars look like tiny dots because they are very, very far away. They are not tiny.")
L.text('teach', 't-idea7', "7. Stay safe. Never look at the Sun. Watch far things from a safe spot with a grown-up, away from roads.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo stands in the yard. Which is farthest from Cosmo: the tree in the yard, a cloud, or the Moon?")
L.step('w1-s1', "The tree is in the yard, so it is near. A cloud is far, up in the sky.")
L.step('w1-s2', "Clouds pass in front of the Moon, so the Moon is farther still. The Moon is farthest.")
L.text('worked', 'w2-intro', "Worked Example 2: A plane looks huge on the ground beside Cosmo. Later the same plane looks tiny in the sky. Why does it look tiny?")
L.step('w2-s1', "It is the same plane. It did not shrink.")
L.step('w2-s2', "Now it is far away. A thing looks smaller when it is farther away.")
L.text('worked', 'w3-intro', "Worked Example 3: A dog far down the road runs toward Cosmo. As it comes, how does it look?")
L.step('w3-s1', "It starts far, so it looks small. It gets nearer and nearer.")
L.step('w3-s2', "It looks bigger and bigger.")

WHY = {'far': "It is far away", 'near': "It is close by", 'size': "It changed its real size"}
LOOK = {'big': "Bigger and bigger", 'small': "Smaller and smaller", 'same': "The same size the whole time"}


def dist(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


def reason(id, story, right, place, why, where, **more):
    others = [k for k in ['far', 'near', 'size'] if k != right]
    L.one(id, f"{story} Why?", put(WHY[right], [WHY[o] for o in others], place), place, why, where, **more)


def change(id, story, right, place, why, where, **more):
    others = [k for k in ['big', 'small', 'same'] if k != right]
    L.one(id, f"{story} How does it look to Cosmo as it goes?", put(LOOK[right], [LOOK[o] for o in others], place), place, why, where, **more)


dist('gp1', "Cosmo ties a shoe on the front step. Which is nearest to Cosmo?", "The shoe", ["A cloud", "The Moon"], 1, "The shoe is on Cosmo's foot. The cloud and the Moon are far away in the sky.", 'guided', hint="Which one could Cosmo touch right now?")
reason('gp2', "A big truck looks as small as a toy to Cosmo.", 'far', 3, "A thing looks smaller when it is farther away. The truck is far away.", 'guided', hint="It is a big truck. When does a big thing look small?")
change('gp3', "A horse trots away from Cosmo down a long road.", 'small', 2, "Going away, the horse gets farther and looks smaller and smaller.", 'guided', hint="Is the horse getting nearer or farther?")

dist('ip1', "Cosmo puts a letter in the mailbox at night. Which is farthest from Cosmo?", "A star", ["The letter", "The mailbox"], 3, "The letter and the mailbox are right there. A star is very, very far away.", 'independent')
dist('ip2', "Cosmo reads on the porch. Which is nearest to Cosmo?", "The book in Cosmo's hands", ["A hill across the valley", "A plane high in the sky"], 2, "The book is in Cosmo's hands. The hill and the plane are far away.", 'independent')
reason('ip3', "A tiny ladybug fills up most of what Cosmo sees.", 'near', 1, "A thing looks bigger when it is nearer. The ladybug is very near, right by Cosmo's eye.", 'independent')
reason('ip4', "A tall ship looks no bigger than Cosmo's fingernail.", 'far', 2, "A thing looks smaller when it is farther away. The ship is far away.", 'independent')
change('ip5', "A bus drives toward Cosmo from far down the street.", 'big', 3, "Coming toward Cosmo, the bus gets nearer and looks bigger and bigger.", 'independent')
change('ip6', "A bird hops off Cosmo's hand and flies up and away.", 'small', 1, "Going away, the bird gets farther and looks smaller and smaller.", 'independent')
L.one('ip7', "A star looks like a tiny dot. Is a star really tiny?", ["Yes. It is as small as a pea", "No. It is very big and very far away", "Yes. It is as small as a grain of sand"], 2,
      "Stars look tiny because they are very, very far away.", 'independent')
L.one('ip8', "A friend walks far away and looks small. Did the friend shrink?", ["No. The friend only looks small from here", "Yes. Walking makes you shrink", "Yes. The road is magic"], 1,
      "The friend is the same size. A thing looks smaller when it is farther away.", 'independent')

L.written('ae1', "Work with a partner in a long hall or a yard. Your partner holds a ball right in front of you. Then your partner carries it far away and holds it up. Hold your thumb out at the end of your arm. Can your thumb cover the ball now? Tell what changed and what did not. Then look outside. Name three things that are near and three that are far away. Try to name one far thing in the sky. Never look at the Sun. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks at a real ball near and then far, and says it looked bigger when near and smaller when far. The thumb may or may not cover it: a big ball that is not very far can still look wider than a thumb.", "Says the ball did not change size; it only looked smaller because it was far away.",
           "Uses the thumb test, and never on the Sun.", "Names three real things that are near and three that are far away.",
           "One of the far things is in the sky, such as a cloud, a bird, a plane or the Moon, if the sky can be seen."],
          "Up close the ball was bigger than my thumb. Far away my thumb covered it. The ball did not shrink. It was far away. Near: my shoes, the door, the bush. Far: the hill, the tall tower, a cloud.", 'apply')
L.written('ext1', "Watch something come toward you or go away from you, such as a person on a path, a car seen from a window, or a plane in the sky. Watch with a grown-up from a safe spot. Tell how big it looked at the start and at the end. Draw it two times to show both. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Watches a real thing come nearer or go farther.", "Says how it looked at the start and at the end: small then big for coming nearer, big then small for going away.", "Draws it two times, at the two sizes it looked."],
          "I watched the mail truck. First it was far and looked tiny. Then it came to our house and looked big. It was the same truck.", 'extension')

# "Nearest" is asked six times and "farthest" six times. The choices are a thing Cosmo touches, a thing a walk away or up
# in the air, and a thing in space, so the same kind of thing is not always the answer.
DIST = [("Cosmo sits on the grass. Which is nearest to Cosmo?", "The grass", ["A cloud", "The Moon"], "Cosmo sits on the grass. The cloud and the Moon are far away."),
        ("Cosmo sits on the grass. Which is farthest from Cosmo?", "The Moon", ["A cloud", "The grass"], "Clouds pass in front of the Moon, so the Moon is farther than a cloud."),
        ("Cosmo stands at the gate. Which is farthest from Cosmo?", "A star", ["The gate", "A bird in the sky"], "A star is very, very far away, much farther than a bird."),
        ("Cosmo stands at the gate. Which is nearest to Cosmo?", "The gate", ["A star", "A bird in the sky"], "Cosmo is at the gate. The bird and the star are far away."),
        ("Cosmo holds a kite string. Which is nearest to Cosmo?", "The string", ["The kite high in the air", "The Moon"], "The string is in Cosmo's hand."),
        ("Cosmo holds a kite string. Which is farthest from Cosmo?", "The Moon", ["The kite high in the air", "The string"], "The Moon is much farther than any kite can fly."),
        ("Cosmo leans on a tree. Which is farthest from Cosmo: the tree, the hill across the valley, or a bug on Cosmo's arm?", "The hill", ["The tree", "The bug"], "The tree and the bug are touching Cosmo. The hill is across the valley."),
        ("Cosmo leans on a tree. Which is nearest to Cosmo: a plane high in the sky, the hill across the valley, or the tree?", "The tree", ["The plane", "The hill"], "Cosmo is touching the tree."),
        ("Cosmo looks out of the window at night. Which is nearest to Cosmo?", "The window", ["A street lamp down the road", "A star"], "Cosmo is at the window."),
        ("Cosmo looks out of the window at night. Which is farthest from Cosmo?", "A star", ["A street lamp down the road", "The window"], "A star is very, very far away."),
        ("Cosmo stands on the beach. Which is farthest from Cosmo: the sand, a boat far out at sea, or a shell in Cosmo's hand?", "The boat", ["The sand", "The shell"], "The sand and the shell are right there. The boat is far out at sea."),
        ("Cosmo stands on the beach. Which is nearest to Cosmo: a boat far out at sea, the Moon, or the sand?", "The sand", ["The boat", "The Moon"], "Cosmo stands on the sand.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DIST, places(len(DIST), 3, 151)), 1):
    dist(f'c-dist-{n}', prompt, right, wrongs if n % 4 < 2 else wrongs[::-1], place, why, 'pool:nearest-and-farthest')

# Five pairs. The thing looks small because it is far in one story of the pair, and looks big because it is near in the other.
WHYS = [("A big plane looks as small as a toy to Cosmo.", 'far', "A thing looks smaller when it is farther away. The plane is far away."),
        ("A little toy plane looks huge to Cosmo. It fills up most of what Cosmo sees.", 'near', "A thing looks bigger when it is nearer. The toy is very near."),
        ("A tall tree looks shorter than Cosmo's thumb.", 'far', "A thing looks smaller when it is farther away. The tree is far away."),
        ("A small leaf fills up most of what Cosmo sees.", 'near', "A thing looks bigger when it is nearer. The leaf is right by Cosmo's eye."),
        ("A huge ship looks like a speck to Cosmo.", 'far', "A thing looks smaller when it is farther away. The ship is far away."),
        ("A tiny toy boat looks so wide that Cosmo cannot see past it.", 'near', "A thing looks bigger when it is nearer. The toy boat is very near."),
        ("A grown-up looks no taller than Cosmo's finger.", 'far', "A thing looks smaller when it is farther away. The grown-up is far away."),
        ("Cosmo's own hand blocks nearly all of what Cosmo can see.", 'near', "A thing looks bigger when it is nearer. Cosmo's hand is very near."),
        ("A star, which is a huge ball of very hot gas, looks like a tiny dot to Cosmo.", 'far', "Stars look tiny because they are very, very far away."),
        ("A penny fills up most of what Cosmo sees with one eye.", 'near', "A thing looks bigger when it is nearer. The penny is very near, right by Cosmo's eye.")]
for n, ((story, right, why), place) in enumerate(zip(WHYS, places(len(WHYS), 3, 152)), 1):
    reason(f'c-why-{n}', story, right, place, why, 'pool:why-it-looks-that-size')

# Five pairs: one thing comes toward Cosmo and one goes away.
CHANGES = [("A train far down the track rolls toward the platform where Cosmo waits.", 'big', "Coming toward Cosmo, the train gets nearer and looks bigger and bigger."),
           ("A dog beside Cosmo runs off down the long road.", 'small', "Going away, the dog gets farther and looks smaller and smaller."),
           ("A boat at the dock sails off out to sea.", 'small', "Going away, the boat gets farther and looks smaller and smaller."),
           ("A boat far out at sea sails in to the dock where Cosmo stands.", 'big', "Coming toward Cosmo, the boat gets nearer and looks bigger and bigger."),
           ("A plane high in the sky comes down to land beside Cosmo.", 'big', "Coming toward Cosmo, the plane gets nearer and looks bigger and bigger."),
           ("A plane beside Cosmo takes off and climbs high into the sky.", 'small', "Going away, the plane gets farther and looks smaller and smaller."),
           ("A balloon slips from Cosmo's hand and floats up and away.", 'small', "Going away, the balloon gets farther and looks smaller and smaller."),
           ("A balloon high in the air drifts down into Cosmo's hands.", 'big', "Coming toward Cosmo, the balloon gets nearer and looks bigger and bigger."),
           ("A cow on a far hill walks all the way to Cosmo.", 'big', "Coming toward Cosmo, the cow gets nearer and looks bigger and bigger."),
           ("A cow next to Cosmo walks all the way to a far hill.", 'small', "Going away, the cow gets farther and looks smaller and smaller.")]
for n, ((story, right, why), place) in enumerate(zip(CHANGES, places(len(CHANGES), 3, 153)), 1):
    change(f'c-change-{n}', story, right, place, why, 'pool:coming-and-going')
L.check({"nearest-and-farthest": 3, "why-it-looks-that-size": 3, "coming-and-going": 2}, {"nearest-and-farthest": 2, "why-it-looks-that-size": 1, "coming-and-going": 1},
        ['nearest-and-farthest', 'why-it-looks-that-size', 'coming-and-going'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a ball or a toy and a long hall, a yard or a safe path, and a second person to carry the ball if you can.",
        "The last lesson was about how big things look. This one is about why: the same thing looks smaller when it is farther away and bigger when it is nearer.",
        "Do the ball walk first. Hold the ball close, then carry it far away. Ask, \"Did the ball get smaller? What changed?\"",
        "Then hold a coin or a fingertip near your child's eye and \"cover\" a far house or a tree with it. Near things can hide far things that are much bigger.",
        "For the sky: clouds pass in front of the Moon, so the Moon is farther than the clouds. Stars are very, very far, and that is why they look like dots.",
        "Safety: never look at the Sun, and watch cars and bikes only from a safe spot away from the road.",
        "\"Apply and explain\" needs a real ball seen near and far, and a real look around. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who is blind or has low vision can learn near and far with sound: a ringing phone is loud when near and soft when far, and it is the same phone. That shows near and far only. For how big a thing looks, have a partner stand at your child's spot and tell how much of a thumb the ball covers when near and when far, or use two tokens, a big one and a small one, to show the two looks.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a thing really gets smaller when it goes far away.", "coachingPrompt": "Walk to it and look. Is it the same ball? Did it change?"},
        {"misconception": "Thinking stars and planes are tiny because they look tiny.", "coachingPrompt": "The plane at the airport was huge. Why does it look like a toy now?"},
        {"misconception": "Thinking the Moon, the clouds and the birds are all the same distance away.", "coachingPrompt": "Watch a cloud go past the Moon. Which is in front? Which is farther?"},
        {"misconception": "Mixing up near and far with big and small.", "coachingPrompt": "Is it close to you or a long way off? Now tell me how big it looks."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions say where Cosmo is and ask which of three things is nearest, or farthest. Some of the things are in the sky.",
        "Three questions tell how big a thing looks and ask why: it is far away, it is near, or it changed its real size. They come in pairs.",
        "Two questions tell about a thing coming toward Cosmo or going away and ask how it looks as it goes.",
        "The check shows that your child knows the same thing looks smaller when it is farther away. Watching a real thing near and far is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
