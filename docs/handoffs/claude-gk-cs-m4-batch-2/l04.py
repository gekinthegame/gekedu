"""Kindergarten Computer Science M4-L04, SC.K.CO.1.4 (parent-reviewed mission): python3 l04.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(4, 4, "My Project: Showing a Thought or an Idea",
           {"skill": 'gk.computer-science.co.create_a_project', "standard": 'SC.K.CO.1.4', "prerequisites": ['SC.K.CO.1.3']})

L.text('goal', 'g-world', "The Magnifier Club is having a show. Everyone will bring a project. Nora thinks hard. \"My idea is that looking closely is fun,\" she says. She chooses markers. She draws a huge magnifying glass with a tiny ant under it. \"There,\" says Nora. \"Now you can see my idea.\"")
L.text('goal', 'g-goal', "Goal: I can make a project of my own that shows a thought or an idea, and tell what it shows.")
L.items('goal', 'g-before', ["Think of the tools for making: for pictures, for sounds, for building, for words.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Project', "Something you plan and make, such as a drawing, a model or a recording.")
L.word('g-word2', 'Idea', "A thought in your head, such as a story, a feeling or something you like.")
L.word('g-word3', 'Show', "Here, to make your idea so that other people can see it or hear it.")
L.word('g-word4', 'Share', "To let someone see or hear what you made and tell them about it.")

L.text('teach', 't-head', "Four Steps to a Project")
L.items('teach', 't-chart', [
    "Think: what is my idea?",
    "Choose: which tool fits my idea?",
    "Make: make it my own way. Fix it if I need to.",
    "Tell: say what my project shows.",
])
L.text('teach', 't-idea1', "1. A project is something you plan and make. It can be a drawing, a painting, a model, a block building, a recording or a picture made with a drawing app.")
L.text('teach', 't-idea2', "2. A project starts with an idea. An idea is a thought in your head. \"I love my grandma.\" \"Rain is noisy.\" \"A cat went to the moon.\" Those are ideas.")
L.text('teach', 't-idea3', "3. The idea is yours. You choose it. Nobody else has to have the same one.")
L.text('teach', 't-idea4', "4. Choose a tool that fits. For an idea about a sound, a recording fits. For an idea about how something looks, a picture or a model fits.")
L.text('teach', 't-idea5', "5. Make it your own way. Put in the parts that show your idea. Nora's idea was about looking closely, so she drew a magnifying glass and a tiny ant.")
L.text('teach', 't-idea6', "6. If a part does not work, fix it or try another way. A tower that falls can be built again with a wider bottom.")
L.text('teach', 't-idea7', "7. When it is done, tell about it. Say what your project shows. \"This is my grandma and me. It shows that I love her.\"")
L.text('teach', 't-idea8', "8. If your tool is a tablet, a phone or a computer, ask a grown-up first. You share your project with the people at home. A grown-up decides if anyone else sees it.")

L.text('worked', 'w1-intro', "Worked Example 1: Nora drew a huge magnifying glass with a tiny ant under it. What idea does her drawing show?")
L.step('w1-s1', "Look at the parts. A magnifying glass is for looking closely. The ant is tiny.")
L.step('w1-s2', "Her drawing shows that looking closely is fun.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip's idea is \"rain is noisy.\" Which project fits best: a clay cup, or a recording of fingers tapping like rain?")
L.step('w2-s1', "The idea is about a sound.")
L.step('w2-s2', "The recording fits best. You can hear the noisy rain.")
L.text('worked', 'w3-intro', "Worked Example 3: Jo's block bridge falls down. What can Jo do?")
L.step('w3-s1', "A part did not work. Jo looks at where it fell.")
L.step('w3-s2', "Jo builds it again with more blocks under each end. Fixing is part of making.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What does a project start with?", "An idea", ["A nap", "A snack"], 1,
    "A project starts with an idea.", 'guided', hint="Look at the first step on the chart.")
ask('gp2', "Who chooses the idea for your project?", "You do", ["The crayons do", "Nobody does"], 3,
    "The idea is yours. You choose it.", 'guided', hint="Whose idea is it?")
ask('gp3', "Nora finishes her drawing. What does she do next?", "She tells what it shows", ["She hides it", "She tears it up"], 2,
    "When a project is done, tell what it shows.", 'guided', hint="Look at the last step on the chart.")

ask('ip1', "What is a project?", "Something you plan and make", ["Something you find in a puddle", "A kind of weather"], 2, "A project is something you plan and make.", 'independent')
ask('ip2', "What is an idea?", "A thought in your head", ["A tool in a box", "A block on the rug"], 1, "An idea is a thought in your head.", 'independent')
ask('ip3', "Pip's idea is \"rain is noisy.\" Which project fits best?", "A recording of tapping", ["A clay cup", "A paper hat"], 3, "The idea is about a sound, so a recording fits.", 'independent')
ask('ip4', "Jo's block bridge falls down. What can Jo do?", "Build it again another way", ["Give up for good", "Blame the blocks"], 1, "If a part does not work, fix it or try another way.", 'independent')
ask('ip5', "Does your idea have to be the same as your friend's idea?", "No. My idea is my own", ["Yes. All ideas must match", "Yes. Or it is wrong"], 2, "The idea is yours. Nobody else has to have the same one.", 'independent')
ask('ip6', "You want to make your project on a tablet. What do you do first?", "Ask a grown-up", ["Start right away", "Take the tablet to bed"], 3, "Ask a grown-up before you use a tablet, a phone or a computer.", 'independent')
ask('ip7', "Sam drew his dog with a big smile and a wagging tail. What idea does it show?", "His dog is happy", ["His dog is lost", "He has no dog"], 1, "A smile and a wagging tail show a happy dog.", 'independent')
ask('ip8', "Who decides if people outside your home see your project?", "A grown-up at home", ["The tablet", "Anyone at all"], 2, "A grown-up decides if anyone else sees it.", 'independent')

L.written('ae1', "Mission: make a project of your own. One: think of an idea. It can be a feeling, a story, something you like or something you wonder about. Two: choose your tool: drawing, painting, clay, blocks, cut paper, a recording or a drawing app. Ask first if it needs a device. Three: make it, your own way. Four: tell your grown-up what your project shows. Your grown-up does not choose the idea and does not do the making. Keep your project for the next lesson. A grown-up may type what you say about it. On the printed page, you may draw it.",
          ["The child chose the idea. You did not suggest it.", "The child chose the tool and did the making. Holding the paper still, or working the device as the child directs, is fine.",
           "The project is a real thing: a drawing, a model, a building, a recording or a picture made with a drawing tool.", "The child says, signs or shows what idea the project expresses.",
           "You keep the project, or a photo of it, for the next lesson. How neat or pretty it is does not matter."],
          "I made a clay snail. My idea is that slow is OK. It has a big shell so it can go slow and be safe.", 'apply')
L.written('ext1', "Make your project better, or make it a second way. Look at your project. Is there one more part that would help show your idea? Add it. Or show the same idea with another kind of tool. Tell what you changed and why. A grown-up may type what you say. On the printed page, you may draw the new part.",
          ["Looks at the project again.", "Adds a part or makes a second version.", "The change helps to show the idea.", "Says what changed and why."],
          "I made a leaf for my snail to eat. Now you can see he is not in a hurry. He is having lunch.", 'extension')

# A finished project is described by its parts; the child picks the idea it shows.
SHOWS = [("Sam drew his family holding hands. Everyone has a big smile. What idea does his drawing show?", "His family is happy together", ["It is a cold, wet day", "He lost a shoe"], "Holding hands and smiling show a happy family."),
         ("Mia made a clay bird sitting on three clay eggs. What idea does her model show?", "A bird takes care of its eggs", ["Birds like to swim", "Eggs are good for breakfast with toast"], "A bird sitting on eggs is taking care of them."),
         ("Ben recorded himself roaring, then laughing. He calls it \"The Lion Who Was Not Scary.\" What idea does it show?", "A lion can be fun", ["Lions are very quiet", "A lion ate his lunch and his hat"], "A roar and then a laugh show a lion who is fun, not scary."),
         ("Ana built a block house with a tall wall all the way around it. What idea does her building show?", "A house can keep you safe", ["A house can fly up to the moon", "Blocks taste good with ketchup"], "A tall wall all around shows a safe place."),
         ("Leo painted a big yellow sun over a garden full of flowers. What idea does his painting show?", "The sun helps the flowers grow tall and bright", ["It is the middle of the night", "Flowers are sad"], "A big sun over many flowers shows the sun helping them grow."),
         ("Tam drew herself with a cape, lifting a car over her head. What idea does her drawing show?", "She feels strong", ["She feels sleepy", "She does not like drawing at all"], "Lifting a car shows feeling strong."),
         ("Nora made a paper card with a heart on it and wrote \"Gran\" inside. What idea does her card show?", "She loves her gran", ["She has lost her gran's hat", "She is hungry"], "A heart and her gran's name show love."),
         ("Sam used a drawing app to draw a fish with legs, walking a dog. What idea does his picture show?", "A funny story he made up", ["A fish he saw at the park", "How to wash a dog"], "A fish with legs walking a dog is a made-up, funny story."),
         ("Mia recorded drips, then taps, then a loud rumble. She calls it \"The Storm Is Coming.\" What idea does it show?", "A storm gets louder as it comes near", ["A storm is silent", "The sun is out"], "The sounds get louder, like a storm coming near."),
         ("Ben built two block towers with a bridge from one to the other. Two toy people are on the bridge. What idea does it show?", "Friends can meet in the middle", ["Bridges are only for fish to swim on", "He has no blocks left in his toy box"], "Two people on a bridge between two towers shows friends meeting."),
         ("Ana drew a tiny seed, then a little sprout, then a tall tree. What idea does her drawing show?", "Small things can grow big", ["Trees turn into seeds at night", "She ate a seed"], "A seed, a sprout and a tree show growing."),
         ("Leo made a clay turtle and a clay rabbit side by side at a finish line. What idea does his model show?", "Slow and fast can both get there", ["Turtles can fly over a line", "Rabbits live in shells"], "Both animals are at the finish line.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SHOWS, places(len(SHOWS), 3, 441)), 1):
    ask(f'c-shows-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-idea-it-shows')

# An idea is given; the child picks the project that shows it. Each wrong choice is a real project about something
# else.
PICK = [("Mia's idea is \"I love the beach.\" Which project shows her idea?", "A painting of waves and sand", ["A clay truck", "A drawing of a snowman"], "Waves and sand are the beach."),
        ("Sam's idea is \"my baby brother is loud.\" Which project shows his idea?", "A recording of Sam saying \"WAAAH!\"", ["A block garage", "A painting of a quiet pond"], "A loud sound shows a loud baby."),
        ("Ben's idea is \"I want to be a builder.\" Which project shows his idea?", "A block house he made", ["A drawing of a fish", "A song about the rain"], "Building a house shows wanting to be a builder."),
        ("Ana's idea is \"night is beautiful.\" Which project shows her idea?", "A dark blue painting with stars", ["A clay sandwich", "A drawing of a bus at noon"], "A dark sky with stars shows a beautiful night."),
        ("Leo's idea is \"my cat is soft.\" Which project shows his idea?", "A cat picture with cotton-ball fur", ["A block tower as tall as his dad's knee", "A recording of a truck"], "Soft cotton balls show soft fur."),
        ("Tam's idea is \"sharing is kind.\" Which project shows her idea?", "A drawing of two children sharing a cookie", ["A clay rocket that is flying to the moon alone", "A drum beat that is as loud as a thunderstorm"], "Two children sharing a cookie shows that sharing is kind."),
        ("Nora's idea is \"clues are everywhere.\" Which project shows her idea?", "A drawing of footprints all over a room", ["A clay apple", "A painting of a plain blue wall"], "Footprints all over a room are clues everywhere."),
        ("Sam's idea is \"I am brave at the doctor.\" Which project shows his idea?", "A drawing of Sam standing tall", ["A block boat with a tall paper sail", "A recording of birds"], "Standing tall by the doctor shows being brave."),
        ("Mia's idea is \"spring is here.\" Which project shows her idea?", "A cut-paper picture of new flowers", ["A clay snowball", "A drawing of bare trees in the snow"], "New flowers come in spring."),
        ("Ben's idea is \"trains are fast.\" Which project shows his idea?", "A train drawing with zoom lines", ["A clay snail going up a very steep hill", "A painting of a long nap in the sun"], "Zoom lines show going fast."),
        ("Ana's idea is \"my grandpa tells good stories.\" Grandpa says she may record him. Which project shows her idea?", "A recording of one of Grandpa's stories", ["A block wall that goes around the whole rug", "A clay worm with a little hat on its head"], "A recording of a story shows Grandpa's storytelling."),
        ("Leo's idea is \"I miss my old house.\" Which project shows his idea?", "A drawing of his old house with a heart", ["A drum beat for a big marching band parade", "A clay robot with a hat on its square head"], "His old house and a heart show that he misses it.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PICK, places(len(PICK), 3, 442)), 1):
    ask(f'c-pick-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-project-shows-it')

# About making a project: the four steps, and whose idea it is.
IDEAS = [("What is the first step of a project?", "Think of my idea", ["Tell what it shows", "Put it away"], "Think comes first: what is my idea?"),
         ("What is the last step of a project?", "Tell what my project shows", ["Think of an idea", "Choose a tool"], "Tell comes last: say what your project shows."),
         ("Mia has an idea. What does she do next?", "She chooses a tool that fits", ["She forgets the idea", "She tells what her project shows"], "After Think comes Choose."),
         ("Ben's clay dog keeps tipping over. What can Ben do?", "Give it thicker legs and try again", ["Throw all of the clay into the trash can", "Stop making things"], "If a part does not work, fix it or try another way."),
         ("Ana's idea is about a sound. Which kind of project fits best?", "A recording", ["A silent painting", "A block wall"], "For an idea about a sound, a recording fits."),
         ("Leo and Tam both draw. Leo draws a dragon. Tam draws a boat. Is one of them wrong?", "No. Each has their own idea", ["Yes. Leo is wrong to draw a dragon", "Yes. Tam is"], "The idea is yours. Nobody else has to have the same one."),
         ("Why does Nora tell about her project when it is done?", "So people know what idea it shows", ["So the markers dry out", "So it will rain"], "Telling helps people understand your idea."),
         ("Sam's drawing is not very neat. It shows his idea, and he can tell about it. Is it a project?", "Yes. It shows his idea", ["No. It has to be very neat", "No. Drawings do not count"], "A project shows your idea. It does not have to be neat."),
         ("Which one is a project?", "A model of a boat that Mia planned and made", ["A stick that fell from a tree", "A cloud"], "A project is something you plan and make."),
         ("Tam's grown-up offers to draw the picture for her. What does Tam say?", "No, thank you. I will make it my way", ["Yes, please. You make all of it for me", "Yes. And please choose my idea as well"], "The project is yours. You do the making.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 443)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-making-a-project')
L.check({"what-idea-it-shows": 3, "which-project-shows-it": 3, "about-making-a-project": 2}, {"what-idea-it-shows": 1, "which-project-shows-it": 2, "about-making-a-project": 1},
        ['what-idea-it-shows', 'which-project-shows-it', 'about-making-a-project'])

NOTES = {
    "estimatedTimeMinutes": "30 minutes or more: about 10 for the lesson and 20 or more for the project, over one or two days",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This lesson is a mission that you review. The standard asks children to create a project that expresses thoughts and ideas. The questions on the screen are practice. The project is what completes the lesson.",
        "The mission: your child makes a project of their own that shows a thought or an idea. It can be a drawing, a model, a building, a recording or a picture made with a drawing tool. Your child chooses the idea and the tool, and tells you what the project shows.",
        "What you check: that your child made it, and that your child can say what idea it expresses. Then keep it. The next lesson needs it.",
        "Let the idea be your child's. If they are stuck, ask open questions: \"What do you love? What made you laugh this week? What do you wonder about?\" Do not offer an idea of your own.",
        "Do not do the making. You may hold, tape, open lids, work a device as your child directs, and keep things safe. A child who cannot use their hands for this directs you step by step; the choices are still theirs.",
        "Neatness does not matter. A scribble with an idea behind it that your child can tell you about is a project. A neat picture with no idea your child can name is not there yet.",
        "If the project is on a device, your child asks first and you stay close. Nothing is posted or sent. A recording of another person is made only with that person's say-so.",
        "Block buildings and clay do not keep. Take a photo for the next lesson, or let your child draw it.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it. If a line is missing, the mission stays open; try again another day.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a project has to look good to count.", "coachingPrompt": "What is your idea? Can I see it in what you made? Then it is a good project."},
        {"misconception": "Copying someone else's picture or idea.", "coachingPrompt": "That one is theirs. What is a thought that is yours?"},
        {"misconception": "Making something with no idea in mind, then stopping.", "coachingPrompt": "Tell me about it. What does it make you think of?"},
        {"misconception": "Giving up when a part does not work.", "coachingPrompt": "Which part did not work? What is another way to do that part?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions describe a finished project and ask what idea it shows.",
        "Three questions give an idea and ask which project shows it.",
        "Two questions ask about the steps of a project and whose idea it is.",
        "The check is practice in linking a project to an idea. It does not show that your child can create one. The mission in \"Apply and explain\" does, and it is what completes this lesson.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
