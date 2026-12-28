"""Grade 1 Math M4-L08, MA.1.M.2.1: python3 l08.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']


def nxt(h):
    return 1 if h == 12 else h + 1


def clock(h, half):
    """An analog clock in words."""
    if half:
        return f"The minute hand points to 6 and the hour hand is halfway between {h} and {nxt(h)}."
    return f"The minute hand points to 12 and the hour hand points to {h}."


def digital(h, half):
    return f"{h}:{'30' if half else '00'}"


def said(h, half):
    return f"half past {WORDS[h]}" if half else f"{WORDS[h]} o'clock"


L = Lesson(4, 8, 'The Tower Clock: Telling Time to the Hour and Half Hour',
           {"skill": 'g1.math.m.time_hours_half_hours', "standard": 'MA.1.M.2.1', "prerequisites": ['MA.1.FR.1.1'], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "The great clock on Lanternkeep's tower tells the whole town when to open the market, ring the bells and start the feast. Rowan keeps it running, and checks it against the little digital clock in his workshop.")
L.text('goal', 'g-goal', "Goal: I can tell and write time to the hour and half hour on a clock with hands and on a digital clock.")
L.items('goal', 'g-before', ["You can count to 12 and by 5s.", "You know what one half is.", "Have a clock with hands nearby if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Hour hand', "The short hand. It shows the hour.")
L.word('g-word2', 'Minute hand', "The long hand. It shows the minutes.")
L.word('g-word3', "O'clock", "On the hour. The minute hand points to 12. 4 o'clock is written 4:00.")
L.word('g-word4', 'Half past', "Half an hour after the hour. The minute hand points to 6. Half past 4 is written 4:30.")

L.text('teach', 't-head', "Rowan's Clock Rules")
L.items('teach', 't-chart', ["Look at the short hour hand first.", "Minute hand on 12: o'clock, written :00.",
                             "Minute hand on 6: half past, written :30.", "At half past, the hour hand is halfway between two numbers. Say the number it has passed."])
L.text('teach', 't-idea1', "1. At 3 o'clock, the minute hand points to 12 and the hour hand points to 3. A digital clock shows 3:00.")
L.text('teach', 't-idea2', "2. In one hour, the minute hand goes all the way around once. In half an hour, it goes halfway around, from 12 to 6, just like cutting a circle into halves. Half an hour is 30 minutes.")
L.text('teach', 't-idea3', "3. At half past 7, the minute hand points to 6 and the hour hand is halfway between 7 and 8. It has passed 7, so the time is 7:30.")
L.text('teach', 't-idea4', "4. On a digital clock, the number before the two dots is the hour and the number after them is the minutes: 7:30 is 7 hours and 30 minutes.")

L.text('worked', 'w1-intro', "Worked Example 1: The tower clock's minute hand points to 12 and its hour hand points to 3.")
L.step('w1-s1', "Minute hand on 12 means o'clock. The hour hand says 3.")
L.step('w1-s2', "It is 3 o'clock, written 3:00.")
L.text('worked', 'w2-intro', "Worked Example 2: The minute hand points to 6 and the hour hand is halfway between 7 and 8.")
L.step('w2-s1', "Minute hand on 6 means half past. The hour hand has passed 7 but not reached 8.")
L.step('w2-s2', "It is half past 7, written 7:30.")

# Each time is used in one part only, among teaching (3:00, 7:30), the worksheet and the checks. Game practice reuses the
# worksheet and teaching times only, never a check time.
L.one('gp1', clock(9, False) + " What time is it?", ['8:00', '9:00', '12:09'], 2, "Minute hand on 12: o'clock. Hour hand on 9: 9:00.", 'guided',
      hint="Read the short hour hand first.")
L.one('gp2', "Rowan's digital clock shows 4:30. Which words tell the time?", [said(4, True), said(4, False), said(5, True)], 1, "30 minutes after 4 is half past four.", 'guided',
      hint="What do the numbers after the dots tell you?")
L.one('gp3', "At half past any hour, where does the minute hand point?", ['to 12', 'to 6', 'to 3'], 2, "Halfway around the clock from 12 is 6.", 'guided', hint="Half of the way around.")
L.one('ip1', clock(2, True) + " What time is it?", ['3:30', '2:30', '2:00'], 2, "Minute hand on 6: half past. The hour hand has passed 2: 2:30.", 'independent')
L.one('ip2', "Rowan's digital clock shows 11:00. Which words tell the time?", [said(10, False), said(11, True), said(11, False)], 3, "11:00 is eleven o'clock.", 'independent')
L.number('ip3', "In one hour, how many times does the minute hand go all the way around the clock?", 1, "In one hour the minute hand goes around once.", 'independent')
L.one('ip4', clock(6, False) + " What time is it?", ['6:00', '12:06', '6:30'], 1, "Minute hand on 12, hour hand on 6: 6:00.", 'independent')
L.one('ip5', "At 8:30, where is the hour hand?", ['on 8', 'halfway between 8 and 9', 'on 9'], 2, "At half past 8 the hour hand has passed 8 and is halfway to 9.", 'independent')
L.one('ip6', "Which clock shows 10:30?", ['minute hand on 6, hour hand halfway between 10 and 11', 'minute hand on 12, hour hand on 10', 'minute hand on 10, hour hand on 6'], 1,
      "Half past 10: minute hand on 6, hour hand between 10 and 11.", 'independent')
L.one('ip7', "Which digital time is five o'clock?", ['5:30', '12:05', '5:00'], 3, "Five o'clock is written 5:00.", 'independent')
L.one('ip8', "When the minute hand goes from 12 halfway around to 6, how much time has passed?", ['half an hour', 'one hour', '6 hours'], 1,
      "Halfway around the clock is half an hour.", 'independent')

L.written('ae1', "Use a clock with hands, a toy clock, or draw a clock face with numbers 1 to 12. A grown-up says four times: two o'clock times and two half past times, such as 4 o'clock and half past 9. Show each time with the hands, then write it the digital way. Then tell one thing you do at a time on the hour and one thing you do at half past. On a screen, a grown-up may type for you. On the printed page, draw the hands and write each time.",
          ["Puts the minute hand on 12 for o'clock times and on 6 for half past times.", "Puts the hour hand on the hour, or halfway past it for half past times.",
           "Writes each time the digital way, such as 4:00 and 9:30.", "Names a daily event at an o'clock time and one at a half past time."],
          "4:00: minute hand on 12, hour hand on 4. 9:30: minute hand on 6, hour hand between 9 and 10. I eat lunch at 12:00 and go to bed at 7:30.", 'apply')
L.written('ext1', "Leo says a clock shows 4:30 because the hour hand is between 4 and 5. Mia says it shows 5:30. Who is right, and why? On a screen, a grown-up may type for you.",
          ["Says Leo is right.", "Explains the hour hand has passed 4 but not reached 5, so the hour is still 4."],
          "Leo. The hour hand has passed 4 and is on its way to 5, so it is half past 4.", 'extension')

# Clock to digital time. All three choices have the same minutes, so the hour must be read; the right hour is the
# smallest, middle and largest choice in turn.
ANALOG = [(4, False), (3, True), (7, False), (5, True), (8, False), (6, True), (10, False), (9, True)]
spots = places(len(ANALOG), 3, 'm4-l08-analog')
for i, ((h, half), at) in enumerate(zip(ANALOG, spots)):
    wrongs, _ = trio(h, i, near=(1, 2))
    labels = [digital(v, half) for v in put(h, wrongs, at)]
    L.one(f'c-clock-{i + 1:02d}', clock(h, half) + " What time is it?", labels, at,
          ("Minute hand on 6: half past." if half else "Minute hand on 12: o'clock.") + f" The hour is {h}: {digital(h, half)}.", 'pool:clock-to-digital')

# Minutes past the hour, typed (dilutes the three-choice position rules).
MINUTES = [(5, True), (12, True), (7, False)]
for i, (h, half) in enumerate(MINUTES, 1):
    L.number(f'c-minutes-{i:02d}', clock(h, half) + f" How many minutes past {WORDS[h]} o'clock is it?", 30 if half else 0,
             "Minute hand on 6 is half past: 30 minutes." if half else "Minute hand on 12 is o'clock: 0 minutes past.", 'pool:clock-to-digital')

# Saying the time: word choices, from a digital clock or a clock with hands.
SAY = [('digital', 12, False, [(11, False), (12, True)]), ('digital', 1, True, [(1, False), (2, True)]), ('digital', 11, True, [(12, True), (11, False)]),
       ('digital', 2, False, [(2, True), (1, False)]), ('clock', 12, True, [(1, True), (12, False)]), ('clock', 1, False, [(12, False), (1, True)]),
       ('digital', 8, False, [(8, True), (7, False)]), ('clock', 9, True, [(10, True), (9, False)]), ('digital', 10, False, [(10, True), (9, False)])]
spots = places(len(SAY), 3, 'm4-l08-say')
for i, ((kind, h, half, wrong), at) in enumerate(zip(SAY, spots), 1):
    prompt = (f"Rowan's digital clock shows {digital(h, half)}. Which words tell the time?" if kind == 'digital'
              else clock(h, half) + " Which words tell the time?")
    labels = put(said(h, half), [said(a, b) for a, b in wrong], at)
    L.one(f'c-say-{i:02d}', prompt, labels, at, f"It is {said(h, half)}, written {digital(h, half)}.", 'pool:say-time')
L.check({"clock-to-digital": 4, "say-time": 4}, {"clock-to-digital": 3, "say-time": 2}, ['clock-to-digital', 'say-time'])

PLAY_CLOCK = [(9, False), (4, True), (6, False), (8, True), (5, False), (3, False), (7, True)]
spots = places(12, 3, 'm4-l08-play')
for n, (h, half) in enumerate(PLAY_CLOCK):
    wrongs, _ = trio(h, n, near=(1, 2))
    L.one(f'play-m4-l08-{n + 1:02d}', clock(h, half) + " What time is it?", [digital(v, half) for v in put(h, wrongs, spots[n])], spots[n],
          f"It is {digital(h, half)}.", 'practice:clock-to-digital')
PLAY_SAY = [(2, True, [(3, True), (2, False)]), (11, False, [(11, True), (10, False)]), (10, True, [(11, True), (10, False)])]
for m, (h, half, wrong) in enumerate(PLAY_SAY, len(PLAY_CLOCK)):
    L.one(f'play-m4-l08-{m + 1:02d}', f"Rowan's digital clock shows {digital(h, half)}. Which words tell the time?", put(said(h, half), [said(a, b) for a, b in wrong], spots[m]),
          spots[m], f"It is {said(h, half)}.", 'practice:say-time')
EXTRA = [("Where does the minute hand point at any o'clock time?", 'to 12', ['to 6', 'to 1']),
         ("Which hand shows the hour?", 'the short hand', ['the long hand', 'both hands'])]
for k, (prompt, right, wrongs) in enumerate(EXTRA, len(PLAY_CLOCK) + len(PLAY_SAY)):
    L.one(f'play-m4-l08-{k + 1:02d}', prompt, put(right, wrongs, spots[k]), spots[k], f"The answer is: {right}.", 'practice:say-time')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud, including each clock description. Your child is not expected to read it alone.",
        "Use a real clock with hands, or make one from a paper plate with a short and a long hand. Move the hands as you read each clock.",
        "Start with the short hour hand. Then look at the long minute hand: on 12 means o'clock, on 6 means half past.",
        "Connect half past to halves: the minute hand goes halfway around the clock, like cutting a circle in half.",
        "Point out digital clocks on a microwave, phone or oven. The number before the two dots is the hour.",
        "In \"Apply and explain\" your child shows times on a clock and writes them the digital way. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Reading the hour as the next number at half past, such as 5:30 when the hour hand is between 4 and 5.", "coachingPrompt": "Which number has the hour hand passed? That is the hour."},
        {"misconception": "Mixing up the hour hand and the minute hand.", "coachingPrompt": "Which hand is shorter? The short hand tells the hour."},
        {"misconception": "Writing half past 4 as 4:50 or 4:6.", "coachingPrompt": "Half an hour is 30 minutes, so we write 4:30."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and clock aloud.",
        "There are three kinds of question. Some read a clock with hands (described in words) and choose the digital time. Some read a clock with hands and type how many minutes past the hour it is. The others choose the words for a time, such as half past one, from a digital clock or a clock with hands. How many of each kind come up changes from check to check.",
        "The worksheet and the checks use different times. Game practice uses only worksheet and teaching times.",
        "Showing times with clock hands and writing them is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
