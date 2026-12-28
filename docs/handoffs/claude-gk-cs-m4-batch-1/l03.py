"""Kindergarten Computer Science M4-L03, SC.K.CO.1.3: python3 l03.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(4, 3, "Tools for Making: Drawing, Recording and Building",
           {"skill": 'gk.computer-science.co.tools_for_creative_expression', "standard": 'SC.K.CO.1.3', "prerequisites": ['SC.K.CO.1.1']})

L.text('goal', 'g-world', "The case of the missing muffin is solved! The Magnifier Club wants to tell the story. Nora draws the paw print with crayons. Pip builds the kitchen out of blocks. Jo sings a song about it, and Nora's dad records the song on a tablet. \"Three tools,\" says Nora, \"and three ways to show one idea.\"")
L.text('goal', 'g-goal', "Goal: I can name tools people use to make things that show their ideas, and tell what each tool makes.")
L.items('goal', 'g-before', ["Think of the parts of a computer: the screen, the camera, the microphone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Tool', "Something you use to do a job or to make something.")
L.word('g-word2', 'Create', "To make something new.")
L.word('g-word3', 'Idea', "A thought in your head, such as a story, a feeling or a plan.")
L.word('g-word4', 'Record', "To use a device to keep a sound or a video so you can play it again.")

L.text('teach', 't-head', "Tools for Making")
L.items('teach', 't-chart', [
    "For pictures: crayons, markers, paint and a brush, a camera, a drawing app.",
    "For sounds: a drum, a xylophone, your voice, a microphone and a recording app.",
    "For building: blocks, clay, paper, scissors and glue.",
    "For words: a pencil, a keyboard.",
])
L.text('teach', 't-idea1', "1. To create is to make something new. People create to show their thoughts and ideas.")
L.text('teach', 't-idea2', "2. A tool is something you use to make something. Different tools make different things.")
L.text('teach', 't-idea3', "3. Some tools make pictures. Crayons, markers and paint make drawings and paintings. A camera makes a photo. A drawing app makes a picture on the screen.")
L.text('teach', 't-idea4', "4. Some tools make sounds. A drum makes a beat. A xylophone makes a tune. A microphone and a recording app keep a sound so you can play it again.")
L.text('teach', 't-idea5', "5. Some tools are for building. Blocks make towers. Clay makes models you can hold. Scissors cut paper, and glue sticks it down.")
L.text('teach', 't-idea6', "6. Some tools are for words. A pencil writes on paper. A keyboard types letters on a computer.")
L.text('teach', 't-idea7', "7. Some tools need a tablet, a phone or a computer: a drawing app, a recording app, a camera app, a keyboard. Ask a grown-up before you use them. Other tools need no screen at all.")
L.text('teach', 't-idea8', "8. You can show one idea with many tools. Pick the tool that fits what you want to make. For a sound, pick a sound tool. For something to hold, pick a building tool.")

L.text('worked', 'w1-intro', "Worked Example 1: Jo wants Grandpa to hear her song next week. Which tool helps: crayons, blocks or a recording app?")
L.step('w1-s1', "A song is a sound. Jo needs a tool that keeps a sound.")
L.step('w1-s2', "A recording app keeps the song so Grandpa can play it. Jo asks a grown-up first.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip uses clay. What can Pip make with it?")
L.step('w2-s1', "Clay is a building tool. You can press it and shape it.")
L.step('w2-s2', "Pip can make a model, such as a little clay dog.")
L.text('worked', 'w3-intro', "Worked Example 3: Nora's idea is \"my dog is fast.\" Name two tools that could show it.")
L.step('w3-s1', "Nora could draw her dog running, with markers.")
L.step('w3-s2', "Or a grown-up could help her take a video of her dog running. One idea, two tools.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a tool?", "Something you use to make something", ["Something you eat", "A place to sleep"], 2,
    "A tool is something you use to do a job or to make something.", 'guided', hint="What did Nora use to draw the paw print?")
ask('gp2', "Which tool makes a photo?", "A camera", ["A drum", "Glue"], 3,
    "A camera makes a photo.", 'guided', hint="Look at the tools for pictures.")
ask('gp3', "Pip wants to build a tall tower. Which tool fits?", "Blocks", ["A microphone", "A crayon"], 1,
    "Blocks are for building.", 'guided', hint="Which one can you stack?")

ask('ip1', "What does \"create\" mean?", "To make something new", ["To break something", "To lose something"], 1, "To create is to make something new.", 'independent')
ask('ip2', "What does a drum make?", "A beat", ["A photo", "A tower"], 3, "A drum is a sound tool. It makes a beat.", 'independent')
ask('ip3', "Which tool keeps a sound so you can play it again?", "A recording app", ["Scissors", "A marker"], 2, "A recording app keeps a sound.", 'independent')
ask('ip4', "What can you make with clay?", "A model you can hold", ["A song", "A typed word"], 1, "Clay makes models you can hold.", 'independent')
ask('ip5', "Which tool needs a tablet, a phone or a computer?", "A drawing app", ["A box of crayons", "A ball of clay"], 2, "An app needs a tablet, a phone or a computer.", 'independent')
ask('ip6', "What do you do before you use a tablet to draw?", "Ask a grown-up", ["Hide the tablet", "Shake the tablet"], 3, "Ask a grown-up before you use a tablet, a phone or a computer.", 'independent')
ask('ip7', "Can you show one idea with more than one tool?", "Yes. You can draw it, or build it", ["No. Each idea has one tool", "No. Ideas cannot be shown"], 1, "You can show one idea with many tools.", 'independent')
ask('ip8', "Which tool types letters on a computer?", "A keyboard", ["A paintbrush", "A xylophone"], 2, "A keyboard types letters.", 'independent')

L.written('ae1', "Go on a tool hunt at home with a grown-up. One: find or name four tools for making. Try to find one for pictures, one for sounds and one for building. Two: for each tool, tell what you can make with it. Three: tell which of your tools need a tablet, a phone or a computer, and which do not. Four: choose one tool you would like to use for a project of your own, and tell why. A grown-up may type what you say. On the printed page, you may draw your tools.",
          ["Names four real tools for making, of more than one kind.", "Tells something each tool can make.", "Tells which need a tablet, phone or computer and which do not. None needing one is fine if the home has none.",
           "Chooses one tool for a project and gives a reason.", "Saying, signing, pointing to the tool or showing it all count."],
          "Crayons make a drawing. My shaker makes a sound. Blocks make a castle. Mom's phone takes a photo, and that one needs a phone. I pick blocks because I want to make a castle for my bear.", 'apply')
L.written('ext1', "Show one idea two ways. Pick a small idea, such as \"rain\" or \"my cat is sleepy.\" Show it with one tool. Then show the same idea with a tool of another kind, such as a picture and then a sound. Tell which tool showed your idea better, and why. A grown-up may type what you say. On the printed page, you may draw one of them.",
          ["Picks one idea.", "Shows it with one tool.", "Shows the same idea with a second tool of another kind.", "Says which showed the idea better, with a reason."],
          "Rain. I drew blue dots. Then I tapped my fingers on the table for the sound. The tapping was better because rain is noisy.", 'extension')

# A child wants to make something; the child picks the tool that fits. The wrong choices are making tools that
# cannot make that thing.
FIT = [("Nora wants to draw the paw print on paper. Which tool fits?", "Crayons", ["Bells", "A microphone"], "Crayons make drawings on paper."),
       ("Jo wants her grandma to hear her new song next week. Which tool fits? Jo asks a grown-up first.", "A recording app on a tablet", ["A paintbrush", "A ball of clay"], "A recording app keeps a sound so it can be played again."),
       ("Sam wants to make a dinosaur he can hold in his hand. Which tool fits?", "Clay", ["A phone camera", "A kazoo"], "Clay makes models you can hold."),
       ("Mia wants to keep a picture of the real rainbow in the sky right now. Which tool fits? Mia asks a grown-up first.", "A camera", ["A bell", "A set of blocks"], "A camera makes a photo of what is there."),
       ("Ben wants to make a loud beat for the parade. Which tool fits?", "A drum", ["A marker", "A glue stick"], "A drum makes a beat."),
       ("Ana wants to build a bridge for her toy cars. Which tool fits?", "Wooden blocks", ["A voice recorder", "A gong"], "Blocks are for building."),
       ("Leo wants to paint a big blue sea on paper. Which tool fits?", "Paint and a brush", ["A whistle", "A computer mouse"], "Paint and a brush make a painting."),
       ("Tam wants to cut paper stars for a card. Which tool fits?", "Scissors made for children", ["A harmonica", "A toy piano"], "Scissors cut paper."),
       ("Nora wants to make a video of the club's puppet show. Which tool fits? Nora asks a grown-up first.", "The video camera on a phone", ["A box of chalk", "A shaker"], "A video camera keeps moving pictures and sound."),
       ("Sam wants to stick paper shapes onto a card. Which tool fits?", "Glue", ["A camera app", "A flute"], "Glue sticks paper down."),
       ("Mia wants to type her name on the computer. Which tool fits? Mia asks a grown-up first.", "A keyboard", ["A lump of clay", "A tambourine"], "A keyboard types letters."),
       ("Ben wants to play a little tune with high notes and low notes. Which tool fits?", "A xylophone", ["Tape", "A box of markers"], "A xylophone makes a tune.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(FIT, places(len(FIT), 3, 431)), 1):
    ask(f'c-fit-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-tool-fits')

# A tool is named; the child picks what it makes.
MAKES = [("Nora uses a camera. What does she make?", "A photo", ["A song", "A clay pot"], "A camera makes a photo."),
         ("Sam uses crayons on paper. What does he make?", "A drawing", ["A beat", "A video of his dog"], "Crayons make a drawing."),
         ("Mia sings while her mom uses a recording app. What do they make?", "A recording of Mia's song", ["A painting", "A block tower"], "A recording app keeps a sound."),
         ("Ben presses and shapes clay. What does he make?", "A model", ["A photo of a bird", "A tune"], "Clay makes a model."),
         ("Ana stacks blocks. What does she make?", "A tower", ["A song about a frog", "A drawing"], "Blocks make a tower."),
         ("Leo uses paint and a brush. What does he make?", "A painting", ["A beat", "A typed word"], "Paint and a brush make a painting."),
         ("Tam draws with her finger in a drawing app. Where is her picture?", "On the screen", ["Inside a drum", "On a ball of clay"], "A drawing app makes a picture on the screen."),
         ("Nora cuts paper shapes and glues them on a card. What does she make?", "A picture made of cut paper", ["A tune", "A recording"], "Scissors and glue make a cut-paper picture."),
         ("Sam taps a drum again and again. What does he make?", "A beat", ["A photo", "A model of a boat"], "A drum makes a beat."),
         ("Mia's dad helps her use the video camera on a phone. What do they make?", "A video they can watch again", ["A clay cat", "A paper star"], "A video camera makes a video."),
         ("Ben presses the letter keys on a keyboard. What does he make?", "Typed letters on the screen", ["A loud beat", "A painting"], "A keyboard types letters."),
         ("Ana taps the bars of a xylophone. What does she make?", "A tune", ["A tower", "A photo of the bars"], "A xylophone makes a tune.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(MAKES, places(len(MAKES), 3, 432)), 1):
    ask(f'c-makes-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-the-tool-makes')

# About tools for making.
IDEAS = [("Which one is a tool for making?", "A paintbrush", ["A puddle", "A cloud in the sky"], "A paintbrush is a tool for making paintings."),
         ("Which tool works with no tablet, phone or computer?", "Clay", ["A drawing app", "A recording app"], "Clay needs no screen."),
         ("Which pair of tools both make pictures?", "Markers and a camera", ["A drum and a bell", "Blocks and a xylophone"], "Markers make drawings and a camera makes photos."),
         ("Which pair of tools both make sounds?", "A drum and a xylophone", ["Scissors and glue", "Chalk and crayons"], "A drum makes a beat and a xylophone makes a tune."),
         ("Why do people create with tools?", "To show their thoughts and ideas", ["To make the tools tired", "To hide ideas"], "People create to show their thoughts and ideas."),
         ("Ben wants to use the camera on his dad's phone. What does he do first?", "He asks his dad", ["He takes it quietly", "He picks a new password"], "Ask a grown-up before you use a phone, a tablet or a computer."),
         ("Mia's idea is \"a happy dog.\" Which is true?", "She can draw it, or make it out of clay", ["Only a camera can show it", "No tool can show an idea"], "You can show one idea with many tools."),
         ("Leo wants to make something you can hear. Which kind of tool does he pick?", "A sound tool", ["A building tool", "A picture tool, such as chalk"], "For a sound, pick a sound tool."),
         ("Tam has finished painting. What does she do with the brush?", "Wash it and put it away", ["Leave it in the paint to dry hard", "Throw it on the floor"], "Take care of tools so they work the next time."),
         ("Which one is a tool for building?", "A set of blocks", ["A whistle", "A microphone"], "Blocks are for building.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 433)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-tools-for-making')
L.check({"which-tool-fits": 3, "what-the-tool-makes": 3, "about-tools-for-making": 2}, {"which-tool-fits": 2, "what-the-tool-makes": 1, "about-tools-for-making": 1},
        ['which-tool-fits', 'what-the-tool-makes', 'about-tools-for-making'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with a short tool hunt",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to identify tools used for creative expression. The lesson covers tools with a screen and without one, in four groups: for pictures, for sounds, for building and for words.",
        "Your home will not have every tool named. That is fine. In the tool hunt, use what you have: a pencil, a spoon and a pot for a drum, paper to fold, a phone camera. A tool your child invents counts.",
        "Tools that need a phone, tablet or computer are used with you. Your child asks first, as in every lesson, and you decide. No lesson asks a child to record or photograph another person without that person's say-so, or to share anything online.",
        "Scissors here are child scissors, used with you nearby. Choose clay, glue and paint that are made for children.",
        "The idea to listen for is the match between what a child wants to make and the tool: a sound needs a sound tool, something to hold needs a building tool.",
        "This lesson sets up the next one, where your child makes a project of their own. In \"Apply and explain\" your child chooses a tool for it. Keep a note of the choice.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you hear or see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking creating only counts when it is on a screen, or only when it is on paper.", "coachingPrompt": "Nora used crayons and a tablet. Were both of them tools for making?"},
        {"misconception": "Thinking a camera can make anything, such as a song.", "coachingPrompt": "What does a camera keep: what you see or what you hear?"},
        {"misconception": "Thinking each idea has only one right tool.", "coachingPrompt": "How else could we show that idea?"},
        {"misconception": "Naming things that are not tools for making, such as a toy to play with.", "coachingPrompt": "What can you make with it?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions say what a child wants to make and ask which tool fits.",
        "Three questions name a tool and ask what it makes.",
        "Two questions ask about tools for making: kinds of tools, tools with and without a screen, and asking first.",
        "The check shows that your child can match tools and what they make. In \"Apply and explain\" you hear your child name real tools at home.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
