"""Kindergarten Computer Science M1-L04, SC.K.CO.1.7: python3 l04.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 4, "Gentle Hands: Taking Care of Devices",
           {"skill": 'gk.computer-science.co.care_for_devices', "standard": 'SC.K.CO.1.7', "prerequisites": ['SC.K.CO.1.1']})

L.text('goal', 'g-world', "Beeper the robot loves the laptop in Sprocket Lab. One day Beeper sets a cup of oil next to it. Bump! The cup tips. The oil runs toward the keys. \"Stop!\" says Ana. \"Step back, Beeper. Do not touch it.\" They get a grown-up, and the grown-up takes care of the spill. \"Beeper,\" says Ana, \"a computer needs care.\"")
L.text('goal', 'g-goal', "Goal: I can tell how to take care of a computer, a tablet and other devices, and why.")
L.items('goal', 'g-before', ["You know the parts of a computer: screen, keyboard, mouse and more.", "Ask a grown-up before you touch a computer, a tablet or a phone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Device', "A computer, a tablet, a phone, a printer or another machine like these.")
L.word('g-word2', 'Care', "Keeping a thing safe, clean and working.")
L.word('g-word3', 'Shut down', "To turn a computer off the right way.")
L.word('g-word4', 'Log off', "To tell the computer you are done, so it closes your things.")

L.text('teach', 't-head', "Six Ways to Care for a Device")
L.items('teach', 't-chart', [
    "Keep food and drinks away.",
    "Use clean, dry hands, and touch gently.",
    "Carry it with two hands. Walk.",
    "Put it away in a safe place.",
    "Keep magnets away.",
    "Log off or shut down the right way.",
])
L.text('teach', 't-idea1', "1. Keep food and drinks away from every device: computers, keyboards, screens, mice, printers and tablets. A spilled drink can get inside and break it. Crumbs get stuck under the keys.")
L.text('teach', 't-idea2', "2. Use clean, dry hands. Sticky fingers make the keys and the screen dirty. Press the keys gently. Touch a screen softly. Never hit, poke or pull.")
L.text('teach', 't-idea3', "3. Carry a laptop or a tablet with two hands, and hold it close to you. Walk. Do not run. Close a laptop before you carry it. Never carry it by the screen.")
L.text('teach', 't-idea4', "4. When you are done, put the device away in a safe place: flat, on a table or a shelf. Not on the floor, where someone can step on it. Not on the edge, where it can fall. Put nothing heavy on top.")
L.text('teach', 't-idea5', "5. Keep magnets away from computers and screens. A magnet can harm the parts inside.")
L.text('teach', 't-idea6', "6. When you are done, save your work with a grown-up. Then log off or shut down the right way. A grown-up shows you how. Do not pull the plug. Shutting down the right way lets the computer close safely.")
L.text('teach', 't-idea7', "7. Before you close a laptop, look at the keys. A pencil or a toy left on the keys can crack the screen when the lid shuts. Close the lid gently.")
L.text('teach', 't-idea8', "8. If something spills, breaks or looks wrong, stop. Step away. Tell a grown-up right away. Do not touch the spill, and do not try to fix it yourself.")

L.text('worked', 'w1-intro', "Worked Example 1: Ana has a bowl of soup. She wants to watch a video on the tablet. What should she do?")
L.step('w1-s1', "Soup is food. Food and drinks stay away from devices.")
L.step('w1-s2', "Ana eats her soup at the table first. Then she washes her hands and watches the video.")
L.text('worked', 'w2-intro', "Worked Example 2: Beeper needs to take the laptop to the next room. How should Beeper carry it?")
L.step('w2-s1', "Beeper closes the laptop gently.")
L.step('w2-s2', "Beeper holds it with two hands, close to the body, and walks.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper finds a strong magnet and wants to stick it on the side of the computer. Is that good care?")
L.step('w3-s1', "A magnet can harm the parts inside a computer.")
L.step('w3-s2', "It is not good care. Beeper keeps the magnet far from the computer and the screen.")

RULE = {'food': "Keep food and drinks away", 'hands': "Use clean hands and touch gently", 'carry': "Carry it with two hands", 'store': "Put it away in a safe place", 'magnet': "Keep magnets away",
        'shut': "Shut down the right way"}


def rule(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} Which rule was forgotten?", put(RULE[right], [RULE[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


rule('gp1', "Beeper eats a cracker over the keyboard. Crumbs fall between the keys.", 'food', ['magnet', 'carry'], 1,
     "A cracker is food. Food and drinks stay away from devices.", 'guided', hint="What fell on the keys?")
tell('gp2', "Ana is done with the tablet. Where should she put it?", "Flat on a shelf", ["On the floor by the door", "On the edge of the bathtub"], 2,
     "A safe place is flat, on a table or a shelf, where it cannot fall, get wet or be stepped on.", 'guided', hint="Where can nobody step on it?")
tell('gp3', "Beeper has a magnet. Why must it stay far from the laptop?", "A magnet can harm the parts inside", ["A magnet makes the screen too loud", "A magnet makes the keys taste bad"], 3,
     "A magnet can harm the parts inside a computer.", 'guided', hint="Look at step 5.")

rule('ip1', "Ana runs down the hall with the tablet in one hand.", 'carry', ['food', 'shut'], 2, "Carry a tablet with two hands, and walk.", 'independent')
rule('ip2', "Beeper leaves the laptop on the floor in the dark hall.", 'store', ['magnet', 'hands'], 3, "Put a device away in a safe place, not on the floor.", 'independent')
rule('ip3', "Ana is done. She pulls the plug out of the wall while the computer is still on.", 'shut', ['carry', 'food'], 1, "Do not pull the plug. Shut down the right way.", 'independent')
tell('ip4', "Beeper has jam on both hands and wants to type. What should Beeper do first?", "Wash and dry the hands", ["Wipe the jam on the keys", "Type very fast"], 2, "Use clean, dry hands on a device.", 'independent')
tell('ip5', "Ana wants a drink of water while she uses the computer. What should she do?", "Leave the computer and drink in the kitchen", ["Hold the cup over the keyboard", "Set the cup on the laptop"], 1,
     "Drinks stay away from devices. Ana can drink somewhere else and come back.", 'independent')
tell('ip6', "Beeper wants to close the laptop. A crayon is lying on the keys. What should Beeper do?", "Take the crayon off, then close the lid gently", ["Close the lid hard on the crayon", "Leave the laptop open on the floor"], 3,
     "A crayon left on the keys can crack the screen when the lid shuts.", 'independent')
tell('ip7', "Why do we carry a laptop with two hands?", "So it does not slip and fall", ["So it gets louder", "So it turns on"], 2, "Two hands hold it safely, so it does not slip and fall.", 'independent')
tell('ip8', "Juice spills on the keyboard. What should you do?", "Stop and tell a grown-up right away", ["Keep typing so nobody knows", "Hide the keyboard under a bed"], 1,
     "If something spills, stop and tell a grown-up right away.", 'independent')

L.written('ae1', "Work with a grown-up. Ask first. Show and tell how you take care of a device, such as a laptop or a tablet. One: check that no food or drink is near, and that your hands are clean and dry. Two: carry it to a table with two hands, walking. If carrying it is not safe for you, carry a closed book the same way, or tell a grown-up how to carry it and watch. Three: touch the screen or keys gently. Four: put it away in a safe place. Tell a grown-up why for at least two of the steps. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Asks a grown-up before touching the device.", "Checks for food and drink, and has clean, dry hands.",
           "Carries the device with two hands, walking; or carries a closed book the same way; or tells you how to carry it and watches you do it. Any of the three counts.", "Touches gently.",
           "Puts the device away flat in a safe place, or tells you where it should go and why.", "Gives a reason for at least two of the steps."],
          "I asked first. I moved my milk to the kitchen so it cannot spill on the tablet. I washed my hands. I carried it with two hands so it would not fall. I put it on the shelf so nobody steps on it.", 'apply')
L.written('ext1', "Make a care poster for your home with a grown-up. Draw three care rules, one picture for each. Tell a grown-up what each picture means. Hang the poster near the place where the device is kept. On a screen, a grown-up may type what you say. On the printed page, draw your poster.",
          ["Draws three different care rules from the lesson.", "Tells what each picture means.", "Each rule is a real way to care for a device, such as no drinks, two hands, gentle touch, a safe place, no magnets or shutting down."],
          "My poster has a cup with an X on it for no drinks. It has two hands holding a tablet. It has a tablet on a shelf.", 'extension')

# Something goes wrong and the rule is not named; the child picks the rule. Each rule is right twice and wrong four times.
RULES = [("Beeper sets a cup of oil beside the laptop. The cup tips over.", 'food', ['carry', 'magnet'], "A drink beside a laptop can spill. Food and drinks stay away."),
         ("Ana swings the laptop by its screen as she skips to her room.", 'carry', ['hands', 'shut'], "Carry a laptop closed, with two hands, and walk. Never carry it by the screen."),
         ("Beeper sticks a toy magnet on the side of the computer.", 'magnet', ['store', 'food'], "Magnets stay away from computers and screens."),
         ("Ana bangs on the keys with her fists because the game is slow.", 'hands', ['magnet', 'store'], "Press the keys gently. Never hit."),
         ("Beeper leaves the tablet on a chair, and someone sits down on it.", 'store', ['shut', 'carry'], "A safe place is flat on a table or a shelf, not where someone can sit or step on it."),
         ("Ana is done with the game. She holds the power button down until the screen goes black, without closing anything.", 'shut', ['food', 'hands'], "Log off or shut down the right way, so the computer can save and close safely."),
         ("Ana eats a jelly sandwich right over the keyboard. A blob of jelly drops on the keys.", 'food', ['store', 'shut'], "Food and drinks stay away from devices."),
         ("Beeper carries the tablet in one hand and a box of gears in the other, running.", 'carry', ['magnet', 'food'], "Carry a tablet with two hands, and walk."),
         ("Ana lays a magnet from the fridge door on top of the screen.", 'magnet', ['hands', 'carry'], "Magnets stay away from computers and screens."),
         ("Beeper pokes the screen hard with a screwdriver to pick a game.", 'hands', ['shut', 'food'], "Touch a screen softly. Never poke it."),
         ("Ana leaves the laptop on the edge of the couch with heavy books on top.", 'store', ['carry', 'hands'], "A safe place is flat, away from the edge, with nothing heavy on top."),
         ("Beeper pulls the plug out of the wall while the computer is still on.", 'shut', ['magnet', 'store'], "Do not pull the plug. Shut down the right way.")]
for n, ((story, right, others, why), place) in enumerate(zip(RULES, places(len(RULES), 3, 141)), 1):
    rule(f'c-rule-{n}', story, right, others if n % 2 else others[::-1], place, why, 'pool:which-rule-was-forgotten')

# A moment at home or in the lab; the child picks what to do.
DOS = [("Ana has a glass of milk. She wants to play a game on the laptop. What should she do?", "Finish the milk first", ["Hold the milk in one hand and type", "Set the milk down next to the mouse"], "Drinks stay away from devices."),
       ("Beeper must take the laptop to the next room. What should Beeper do?", "Close it and carry it with two hands", ["Carry it by the screen", "Slide it on the floor"], "Close a laptop and carry it with two hands."),
       ("Ana is done with the computer for today. What should she do?", "Log off the way she was shown", ["Pull the plug", "Leave it on and go out to play all day"], "Log off or shut down the right way when you are done."),
       ("Beeper is done with the tablet. Where should it go?", "Flat on the table", ["On the floor by the couch", "On the top step of the stairs"], "A safe place is flat, on a table or a shelf, where nobody can step on it."),
       ("Ana's little brother brings a magnet to the computer desk. What should Ana do?", "Ask him to keep it away from the computer", ["Stick it on the screen", "Put it under the keys"], "Magnets stay away from computers and screens."),
       ("Beeper's fingers are sticky with glue. Beeper wants to use the touch screen. What should Beeper do?", "Clean and dry them first", ["Use it now", "Wipe the glue off on the touch screen"], "Use clean, dry hands on a device."),
       ("A key on the keyboard is stuck. What should Ana do?", "Tell a grown-up", ["Hit the key a lot harder", "Pull the key off with a fork"], "If something looks wrong, stop and tell a grown-up. Do not try to fix it yourself."),
       ("Beeper wants to close the laptop. A pencil is lying on the keys. What should Beeper do?", "Take the pencil away, then close it gently", ["Shut the lid fast", "Push it under the keys"], "A pencil left on the keys can crack the screen when the lid shuts."),
       ("Ana is eating grapes. The printer starts printing her picture. What should she do?", "Put the grapes far away first", ["Eat by the printer", "Rest the grapes on top of the printer"], "Food stays away from printers too."),
       ("Water spills near the tablet. What should Beeper do?", "Tell a grown-up now", ["Shake the tablet until it is dry", "Hide the tablet under a pillow"], "If something spills, stop, step away and tell a grown-up right away."),
       ("The game is loading slowly. Ana feels cross. What should she do?", "Wait, and keep her hands gentle", ["Shake the laptop", "Tap the screen very hard"], "Touch gently, even when the computer is slow."),
       ("Beeper wants to move the mouse, and its cable is caught. What should Beeper do?", "Free it gently or ask for help", ["Cut it", "Pull the cable as hard as Beeper can"], "Never pull hard on a part. Be gentle, or ask a grown-up.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DOS, places(len(DOS), 3, 142)), 1):
    tell(f'c-do-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-to-do')

# The reason behind a rule.
WHYS = [("Why do we keep drinks away from a keyboard?", "A spill can break it", ["A drink makes the keys too cold", "The keyboard might drink it all"], "A spilled drink can get inside and break the keyboard."),
        ("Why do we keep snacks away from a keyboard?", "Crumbs get stuck under the keys", ["Snacks make it dark", "It gets too heavy"], "Crumbs get stuck under the keys."),
        ("Why do we walk, and not run, when we carry a tablet?", "We could trip and drop it", ["It turns off", "Walking fills up the battery faster"], "If you run you could trip and drop it."),
        ("Why do we use clean hands on a screen?", "Sticky fingers make it dirty", ["Clean hands make the sound louder", "Dirty hands make the screen too bright"], "Sticky fingers make the keys and the screen dirty."),
        ("Why do we press keys gently?", "Hitting hard can break them", ["It is faster", "Hard hits type no letters"], "Hitting hard can break the keys."),
        ("Why should a tablet not be left on the floor?", "Someone could step on it", ["It gets loud", "The floor makes the battery run out"], "On the floor, someone could step on it."),
        ("Why do we keep magnets away from a computer?", "It can harm the parts inside", ["A magnet makes the mouse run away fast", "A magnet uses up all the printer paper"], "A magnet can harm the parts inside a computer."),
        ("Why do we shut a computer down the right way and not pull the plug?", "So it can close everything safely", ["So the plug stays warm", "So the wall is clean"], "Shutting down the right way lets the computer close safely. Save your work with a grown-up first."),
        ("Why do we look at the keys before we close a laptop?", "A thing left there can crack the screen", ["The keys like it", "The lid will not shut at all if it is dark"], "A pencil or a toy left on the keys can crack the screen when the lid shuts."),
        ("Why do we tell a grown-up when something breaks?", "A grown-up can fix it safely", ["Then it was never really broken at all", "So that the device can have a snack"], "Do not try to fix it yourself. A grown-up can fix it safely.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(WHYS, places(len(WHYS), 3, 143)), 1):
    tell(f'c-why-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:why-we-do-it')
L.check({"which-rule-was-forgotten": 3, "what-to-do": 3, "why-we-do-it": 2}, {"which-rule-was-forgotten": 2, "what-to-do": 1, "why-we-do-it": 1},
        ['which-rule-was-forgotten', 'what-to-do', 'why-we-do-it'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes handling a real device",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Keep the habit: your child asks you before touching a computer, a tablet or a phone, and you say yes out loud.",
        "Talk through the six rules with a real device in front of you, turned off. For each rule ask, \"What could go wrong if we forget this one?\" The standard asks children to discuss care, so the reasons matter as much as the rules.",
        "Practise carrying with something that cannot break first, such as a closed book: two hands, held close, walking. Then, if it is safe, let your child carry the real device a short way while you walk beside them. If your child cannot carry it safely, the book counts, and so does your child telling you how to carry it while you do it. The standard asks children to discuss care.",
        "Show your own way of saving, then logging off or shutting down, on your own device. A computer may ask whether to save before it closes, so save first. Your child watches today. Do not share a password while you do it.",
        "Magnets: the rule is to keep them away from computers and screens. Fridge magnets, magnetic toys and some toy building tiles all count.",
        "Spills and breaks: agree now that your child stops, steps away and tells you right away, and will not be in trouble for telling. Keep your child away from the spill. Cleaning up is an adult's job. Devices differ, so follow the safety instructions from the maker of your own device, and do not rely on a general recipe from this lesson.",
        "The questions on the screen cannot see how your child handles a device. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a drink is fine near a device as long as you are careful.", "coachingPrompt": "What happens if someone bumps the table? Where is a safer place for the cup?"},
        {"misconception": "Thinking that pressing or tapping harder makes a slow computer work.", "coachingPrompt": "Does hitting make it faster? What can we do while we wait?"},
        {"misconception": "Thinking that turning off means pulling the plug or holding the power button.", "coachingPrompt": "What does the computer need time to do before it turns off?"},
        {"misconception": "Hiding a spill or a break.", "coachingPrompt": "What is our rule when something spills? You will not be in trouble for telling me."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell a short story where something goes wrong and ask which care rule was forgotten.",
        "Three questions describe a moment at home or in the lab and ask what to do.",
        "Two questions ask for the reason behind a rule.",
        "The check shows that your child knows the rules and the reasons. It cannot see your child carry, touch and put away a real device. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
