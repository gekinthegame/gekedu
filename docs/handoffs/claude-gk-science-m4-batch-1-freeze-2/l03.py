"""Kindergarten Science M4-L03, SC.K.N.1.3: python3 l03.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(4, 3, "My Science Notebook: Keeping Picture Records",
           {"skill": 'gk.science.n.keep_picture_records', "standard": 'SC.K.N.1.3', "prerequisites": ['SC.K.N.1.4']})

L.text('goal', 'g-world', "On Monday Pip sees three birds at the feeder. On Tuesday Pip sees one. By Friday, Pip cannot remember which day had three! So Pip gets a notebook. Each day Pip draws the birds at the feeder and adds the day. Now Pip can look back and know. Pip is keeping a record.")
L.text('goal', 'g-goal', "Goal: I can keep a picture record of what I observe, and I can look back at it to tell what happened.")
L.items('goal', 'g-before', ["You can look closely at a thing and draw its main parts.", "Have paper folded into three parts, or a notebook, and crayons.", "Have an ice cube on a plate, ready when a grown-up says.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Record', "Something you draw or write to help you remember what you observed.")
L.word('g-word2', 'Picture record', "A record made with drawings.")
L.word('g-word3', 'Notebook', "A book of pages where you keep your records.")
L.word('g-word4', 'Look back', "To read an old record to find out what happened before.")

L.text('teach', 't-head', "Draw It, Mark It, Keep It, Look Back")
L.items('teach', 't-chart', [
    "Draw it: draw just what you observe, right away.",
    "Mark it: add the day, or first, next and last. Add a number or a label if it helps.",
    "Keep it: make a new picture each time. Keep the old ones.",
    "Look back: read your records to tell what happened and what changed.",
])
L.text('teach', 't-idea1', "1. Scientists keep records. A record helps you remember what you observed. It lets other people know too.")
L.text('teach', 't-idea2', "2. You can keep a picture record. Draw what you see. If you see three birds, draw three birds.")
L.text('teach', 't-idea3', "3. Draw right away, while you are looking. If you wait, you may forget.")
L.text('teach', 't-idea4', "4. Mark each picture. Add the day, or write 1, 2, 3 to show first, next and last. Then you know the order.")
L.text('teach', 't-idea5', "5. A number tells how many. A label tells the name of a part. Add them when they help.")
L.text('teach', 't-idea6', "6. When things change, make a new picture. Keep the old one too. Do not draw over it.")
L.text('teach', 't-idea7', "7. Look back at your records. They tell you what happened first, what happened next, and what changed.")

L.text('worked', 'w1-intro', "Worked Example 1: Pip sees four ducks on the pond. Which picture record matches: a picture of four ducks, a picture of two ducks, or a picture of four frogs?")
L.step('w1-s1', "Pip saw ducks, so the picture shows ducks, not frogs.")
L.step('w1-s2', "Pip saw four, so the picture shows four ducks.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip's record of a puddle has three pictures. Picture 1: a big puddle. Picture 2: a small puddle. Picture 3: dry ground. What did Pip see last?")
L.step('w2-s1', "Picture 3 is the last picture.")
L.step('w2-s2', "Picture 3 shows dry ground. Pip saw dry ground last.")
L.text('worked', 'w3-intro', "Worked Example 3: Pip's pictures of a bean plant are mixed up. Pip cannot tell which one was drawn first. What should Pip add to each picture next time?")
L.step('w3-s1', "Pip needs to know the order of the pictures.")
L.step('w3-s2', "Pip should add the day to each picture.")


def match(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} Which picture record matches?", put(right, wrongs, place), place, why, where, **more)


def read(id, record, ask, right, wrongs, place, why, where, **more):
    L.one(id, f"{record} {ask}", put(right, wrongs, place), place, why, where, **more)


def keep(id, story, right, wrongs, place, why, where, **more):
    L.one(id, story, put(right, wrongs, place), place, why, where, **more)


match('gp1', "Pip sees four ducks on the pond.", "A picture of four ducks", ["A picture of two ducks", "A picture of four frogs"], 2, "Pip saw four ducks, so the record shows four ducks.", 'guided', hint="What did Pip see? How many?")
read('gp2', "Pip's record of a puddle has three pictures. Picture 1: a big puddle. Picture 2: a small puddle. Picture 3: dry ground.", "What did Pip see last?", "Dry ground", ["A big puddle", "A small puddle"], 3,
     "Picture 3 is the last one. It shows dry ground.", 'guided', hint="Which picture is the last one?")
keep('gp3', "Pip's pictures of a bean plant are mixed up. Pip cannot tell which one was drawn first. What should Pip add to each picture next time?", "The day", ["A label", "A number of leaves"], 1,
     "The day on each picture tells the order.", 'guided', hint="What would tell Pip the order?")

match('ip1', "Pip sees two frogs on a log.", "A picture of two frogs", ["A picture of four frogs", "A picture of two ducks"], 3, "Pip saw two frogs, so the record shows two frogs.", 'independent')
match('ip2', "Pip sees a tall plant with one red flower.", "A tall plant with one red flower", ["A short plant with one red flower", "A tall plant with no flower"], 1, "The record shows what Pip saw: tall, with one red flower.", 'independent')
read('ip3', "Pip's record of a puddle has three pictures. Picture 1: a big puddle. Picture 2: a small puddle. Picture 3: dry ground.", "What did Pip see first?", "A big puddle", ["A small puddle", "Dry ground"], 2,
     "Picture 1 is the first one. It shows a big puddle.", 'independent')
read('ip4', "Pip's record of the bird feeder shows: Monday, 3 birds. Tuesday, 1 bird. Wednesday, 2 birds.", "Which day had the most birds?", "Monday", ["Tuesday", "Wednesday"], 1,
     "Monday shows 3 birds. That is the most.", 'independent')
keep('ip5', "Pip is watching a caterpillar eat a leaf right now. Pip wants a record of it. When should Pip draw?", "Right now, while looking", ["Next week", "After Pip forgets"], 2,
     "Draw right away, while you are looking.", 'independent')
keep('ip6', "Pip drew a bud on Monday. On Friday the bud is an open flower. Pip wants a record of both. What should Pip do?", "Make a new picture and keep the old one", ["Draw over the old picture", "Throw the old picture away"], 3,
     "A new picture for the change, and the old one kept, shows both.", 'independent')
keep('ip7', "Pip sees three snails. Pip draws ten snails because ten is more fun. Is that a good record?", "No. A record shows what Pip saw", ["Yes. More is always better", "Yes. Any picture is a record"], 1,
     "A record shows just what was observed. Pip saw three.", 'independent')
L.one('ip8', "Why do scientists keep records?", ["To make the paper pretty", "To remember what they observed", "To use up crayons"], 2,
      "A record helps you remember what you observed, and lets other people know too.", 'independent')

L.written('ae1', "Fold a sheet of paper into three parts and write 1, 2 and 3 on them. Put an ice cube on a plate. In part 1, draw the ice cube now. Wait about ten minutes. In part 2, draw what you see. Wait again. In part 3, draw what you see. Then put the ice away and look back at your record. Tell a grown-up what happened first, next and last. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Makes three pictures of the real ice cube, one at each time, in order. Stickers, raised shapes, things in three cups, or a drawing a grown-up makes as the child directs all count.", "Each picture is marked 1, 2 or 3, or first, next, last.",
           "Each picture shows what was really seen at that time, such as a smaller cube and more water.", "Makes a new picture each time and does not draw over an old one.",
           "Looks back at the record, not at the plate, and tells what happened first, next and last."],
          "1 is a big ice cube. 2 is a small ice cube with water around it. 3 is a puddle with a tiny bit of ice. The ice melted.", 'apply')
L.written('ext1', "Keep a picture record for three days or more. Pick one thing to watch each day: the weather, a plant, the Moon, or the birds outside. Draw it each day and add the day. At the end, look back and tell a grown-up what changed and what stayed the same. If nothing changed, say so. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Makes a record on three or more days of one real thing: a drawing, stickers, raised shapes, or a picture a grown-up draws as the child directs.", "Each picture has its day.", "Looks back at the record and tells one thing that changed, or says truly \"I saw no change\".", "Looks back at the record and tells one thing that stayed the same."],
          "Monday was sunny. Tuesday was rainy. Wednesday was sunny. The weather changed from sun to rain and back. The sky was light at lunchtime every day. That stayed the same.", 'extension')

# Four sets of three questions. The three questions of a set have the same three choices, and each is the answer once.
MATCH = [(["A picture of three birds", "A picture of two birds", "A picture of three fish"],
          ["Pip sees three birds at the feeder.", "Pip sees two birds at the feeder.", "Pip sees three fish in the pond."],
          ["Pip saw three birds.", "Pip saw two birds.", "Pip saw three fish."]),
         (["A tall plant with two leaves", "A short plant with two leaves", "A tall plant with no leaves"],
          ["Pip sees a tall plant. It has two leaves.", "Pip sees a short plant. It has two leaves.", "Pip sees a tall plant. All its leaves have dropped off."],
          ["Pip saw a tall plant with two leaves.", "Pip saw a short plant with two leaves.", "Pip saw a tall plant with no leaves."]),
         (["A sun with no clouds", "A sun and one cloud", "Rain falling from clouds"],
          ["Pip looks at the weather. The day is bright, and the sky is clear blue.", "Pip looks at the weather. The day is bright, with a single puffy white shape in the sky.", "Pip looks at the weather. The sky is gray, and drops of water fall from the clouds onto Pip's hand."],
          ["Pip saw a clear, bright day.", "Pip saw a bright day with one cloud.", "Pip saw rain falling from the clouds."]),
         (["One big snail and one small snail", "Two big snails", "Two small snails"],
          ["Pip sees a pair of snails. One is as wide as Pip's hand, and one is as tiny as a pea.", "Pip sees a pair of snails. Each one is as wide as Pip's hand.", "Pip sees a pair of snails. Each one is as tiny as a pea."],
          ["Pip saw one snail as wide as a hand and one as tiny as a pea: one big and one small.", "Pip saw two snails as wide as a hand: two big snails.", "Pip saw two snails as tiny as a pea: two small snails."])]
ROWS = [(stories[k], choices[k], [c for c in choices if c != choices[k]], whys[k]) for choices, stories, whys in MATCH for k in range(3)]
for n, ((story, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 181)), 1):
    match(f'c-match-{n}', story, right, wrongs if n % 2 else wrongs[::-1], place, f"{why} The record shows just that.", 'pool:which-record-matches')

# Four records, three questions each, with the same three choices.
READ = [("Pip's weather record shows: Monday, a sun. Tuesday, a cloud. Wednesday, rain.", ["Sunny", "Cloudy", "Rainy"],
         ["What was the weather on Monday?", "What was the weather on Tuesday?", "What was the weather on Wednesday?"],
         ["Monday shows a sun.", "Tuesday shows a cloud.", "Wednesday shows rain."]),
        ("Pip's record of a bean has three pictures. Picture 1: a seed. Picture 2: a little sprout. Picture 3: a plant with two leaves.", ["A seed", "A little sprout", "A plant with two leaves"],
         ["What did Pip see first?", "What did Pip see next, in the middle?", "What did Pip see last?"],
         ["Picture 1 shows a seed.", "Picture 2 shows a little sprout.", "Picture 3 shows a plant with two leaves."]),
        ("Pip's record of a walk shows: 3 birds, 1 squirrel, 2 bugs.", ["1", "2", "3"],
         ["How many squirrels did Pip see?", "How many bugs did Pip see?", "How many birds did Pip see?"],
         ["The record shows 1 squirrel.", "The record shows 2 bugs.", "The record shows 3 birds."]),
        ("Pip's record of a snowman has three pictures. Picture 1: a tall snowman. Picture 2: a short, drippy snowman. Picture 3: a hat in a puddle.", ["A tall snowman", "A short, drippy snowman", "A hat in a puddle"],
         ["What did Pip see first?", "What did Pip see next, in the middle?", "What did Pip see last?"],
         ["Picture 1 shows a tall snowman.", "Picture 2 shows a short, drippy snowman.", "Picture 3 shows a hat in a puddle."])]
ROWS = [(record, asks[k], choices[k], [c for c in choices if c != choices[k]], whys[k]) for record, choices, asks, whys in READ for k in range(3)]
for n, ((record, ask, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 182)), 1):
    read(f'c-read-{n}', record, ask, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:look-back-at-the-record')

# Three sets of three questions with the same three choices, each the answer once.
KEEP = [(["Draw what Pip sees now", "Look back at an old picture", "Make a new page for today"],
         ["Pip is watching a snail on a leaf. Pip has no record of it yet. What should Pip do?",
          "Pip wants to know what the seed looked like last week. Pip drew it then. What should Pip do?",
          "Pip's page for Monday is full, with Monday's drawing on it. Now it is Tuesday, and Pip is ready to draw again. What should Pip do first?"],
         ["Draw what you see right away to make a record.", "The old picture tells what the seed looked like last week.", "Each day gets its own page, so the old record is kept."]),
        (["The day", "A label", "A number"],
         ["Pip's pictures of the Moon are mixed up. Pip cannot tell which night each one was drawn. What should Pip add to each picture next time?",
          "Nobody can tell which part of Pip's plant drawing is the root. What should Pip add?",
          "Pip's picture shows a crowd of ants. Pip wants to remember just how many there were. What should Pip add?"],
         ["The day on each picture tells when it was drawn.", "A label tells the name of a part.", "A number tells how many."]),
        (["Draw three", "Draw one", "Draw none"],
         ["Pip looks in the nest and sees three eggs. How many eggs should Pip draw in the record?",
          "Pip looks in the nest and sees one egg. Pip wishes there were three. How many eggs should Pip draw in the record?",
          "Pip looks in the nest. It is empty today. Yesterday it had three eggs. How many eggs should Pip draw for today?"],
         ["A record shows what was seen. Pip saw three eggs.", "A record shows what was seen, not what Pip wishes. Pip saw one egg.", "A record for today shows what was seen today. The nest was empty."])]
ROWS = [(stories[k], choices[k], [c for c in choices if c != choices[k]], whys[k]) for choices, stories, whys in KEEP for k in range(3)]
for n, ((story, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 183)), 1):
    keep(f'c-keep-{n}', story, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-to-keep-a-record')
L.check({"which-record-matches": 3, "look-back-at-the-record": 3, "how-to-keep-a-record": 2}, {"which-record-matches": 1, "look-back-at-the-record": 2, "how-to-keep-a-record": 1},
        ['which-record-matches', 'look-back-at-the-record', 'how-to-keep-a-record'])

NOTES = {
    "estimatedTimeMinutes": "30 minutes with waiting time: about 10 minutes of reading and questions, and three short drawing times about ten minutes apart",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a sheet of paper folded into three parts (or a notebook), crayons, an ice cube and a plate. A warm room makes the ice change faster.",
        "Your child has drawn what they see before. The new idea is keeping the drawings in order and looking back at them to tell what happened.",
        "Teach four steps: draw it, mark it, keep it, look back.",
        "While you wait between ice drawings, do the worksheet questions. Do not let your child draw part 3 early from a guess. A record shows what was seen.",
        "At the end, cover or remove the plate and ask your child to tell the story from the three pictures alone.",
        "\"Apply and explain\" needs a real record made at three times. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the page.",
        "A child who cannot draw can make a record another way: stickers, a rubbing, shapes pressed in clay, or telling you what to draw. A child who is blind or has low vision can feel the ice each time and keep a record with raised shapes or objects in three cups.",
    ],
    "commonMisconceptions": [
        {"misconception": "Drawing what they wish they saw, or more than they saw.", "coachingPrompt": "How many are there really? A record shows just what you saw."},
        {"misconception": "Drawing over the old picture when things change.", "coachingPrompt": "If we draw over it, how will we know what it looked like before? Let's make a new one."},
        {"misconception": "Leaving off the day or the order.", "coachingPrompt": "Which of these did you draw first? How could the page tell us?"},
        {"misconception": "Thinking a record is finished once it is drawn, and never looking back.", "coachingPrompt": "Look at picture 1 and picture 3. What changed?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Pip saw and ask which picture record matches. The choices are told in words, such as \"a picture of three birds\".",
        "Three questions read out one of Pip's records and ask what it shows for one day or one picture.",
        "Two questions ask what Pip should do or add to keep a good record, or how many to draw.",
        "The check shows that your child knows what a record should show and can read one. Making a real picture record is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
