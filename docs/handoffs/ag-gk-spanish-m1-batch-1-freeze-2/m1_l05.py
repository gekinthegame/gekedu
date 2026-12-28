"""Kindergarten Spanish M1-L05 (WL.K12.NM.1.6): Move and Listen: Simple Action Directions.

Listening benchmark: D14/D15 audio pending (unrecorded). Adult or fluent speaker reads cues aloud.
"""
import sys
from gksp import Lesson, places, put

L = Lesson(
    1,
    5,
    'Move and Listen: Simple Action Directions',
    'gk.spanish.nm.k_follow_directions',
    'WL.K12.NM.1.6',
    [],
)

L.text(
    'goal',
    'g-world',
    'Mateo plays a gentle copycat game in the courtyard—stand up, sit down, jump, clap, and stop! '
    'Today a grown-up or fluent Spanish speaker calls out short Spanish action directions aloud, and you listen carefully and follow each move! '
    'If a fluent speaker is not with you today, practice these moves together playfully and save the listening check for later.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can listen to and follow short, simple action directions in Spanish.',
)
L.items(
    'goal',
    'g-before',
    [
        'Clear a safe small space next to your chair so you can stand, sit, clap, or hop safely.',
        'A grown-up calls each Spanish command aloud slowly before checking the English match.',
    ],
)
L.word('g-word1', 'Levántate [leh-BAHN-tah-teh]', 'Stand up!')
L.word('g-word2', 'Siéntate [SYEHN-tah-teh]', 'Sit down!')
L.word('g-word3', 'Salta [SAHL-tah] / Camina [kah-MEE-nah]', 'Jump / Walk.')
L.word('g-word4', 'Aplaude [ah-PLOW-deh] / Para [PAH-rah]', 'Clap / Stop!')
L.word('g-word5', 'Escucha [eh-SKOO-chah] / Mira [MEE-rah]', 'Listen / Look!')

L.text('teach', 't-head', 'Listen First, Then Move!')
L.text('teach', 't-1', '1. Up and down: Levántate (stand up!) and siéntate (sit down!). Practice both slowly next to your chair.')
L.text('teach', 't-2', '2. Move and pause: Salta (jump gently!), camina (walk slowly!), aplaude (clap your hands!), and para (freeze and stop!).')
L.text('teach', 't-3', '3. Ready ears and eyes: Escucha (listen quietly!) and mira (look carefully!).')
L.text('teach', 't-4', 'Sound tip: Spanish v in levántate sounds soft, close to a gentle b (leh-BAHN-tah-teh). Have fun playing calmly!')

L.text('worked', 'w1-intro', 'Worked Example 1: Your grown-up says "Aplaude" [ah-PLOW-deh]. What action do you do?')
L.step('w1-s1', 'Remember: aplaude sounds a bit like the English word "applaud"!')
L.step('w1-s2', 'Clap your hands gently—aplaude means clap!')

L.text('worked', 'w2-intro', 'Worked Example 2: You are marching slowly and hear "Para" [PAH-rah]. What should you do?')
L.step('w2-s1', 'Salta means jump; camina means walk; para means stop.')
L.step('w2-s2', 'Freeze right where you are—para means stop!')

# Guided (3)
L.one(
    'gp1',
    'A grown-up says "Salta." What gentle move matches?',
    ['Jump up', 'Fall asleep', 'Sit still'],
    1,
    'Salta [SAHL-tah] means jump.',
    'guided',
    hint='Bounce gently upward like a frog.',
)
L.one(
    'gp2',
    'A grown-up says "Escucha." What should you do?',
    ['Run fast', 'Listen well', 'Hide shoes'],
    2,
    'Escucha [eh-SKOO-chah] means listen.',
    'guided',
    hint='Cup one hand gently near your ear.',
)
L.one(
    'gp3',
    'A grown-up says "Siéntate." What should you do?',
    ['Wave high', 'Clap loud', 'Sit down'],
    3,
    'Siéntate [SYEHN-tah-teh] means sit down.',
    'guided',
    hint='Rest safely on a chair or floor mat.',
)

# Independent (6)
L.one(
    'ip1',
    'You hear "Para!" during a game. What do you do?',
    ['Stop still', 'Jump high', 'Spin fast'],
    1,
    'Para [PAH-rah] means stop.',
    'independent',
)
L.one(
    'ip2',
    'You hear "Camina." How should you move across the room?',
    ['Hop backward', 'Walk calmly', 'Sit silently'],
    2,
    'Camina [kah-MEE-nah] means walk.',
    'independent',
)
L.one(
    'ip3',
    'You hear "Mira." Which part helps you follow that command?',
    ['Elbows', 'Knees', 'Eyes'],
    3,
    'Mira [MEE-rah] means look.',
    'independent',
)
L.one(
    'ip4',
    'You hear "Levántate." What do you do from your chair?',
    ['Stand up', 'Eat lunch', 'Close eyes'],
    1,
    'Levántate [leh-BAHN-tah-teh] means stand up.',
    'independent',
)
L.one(
    'ip5',
    'You hear "Aplaude." What sound can your hands make?',
    ['Quiet tap', 'Clapping sound', 'Rolling wheels'],
    2,
    'Aplaude [ah-PLOW-deh] means clap (like applaud!).',
    'independent',
)
L.one(
    'ip6',
    'Which word is the opposite of "Levántate" (stand up)?',
    ['Salta', 'Camina', 'Siéntate'],
    3,
    'Siéntate (sit down) is the opposite of levántate (stand up).',
    'independent',
)

L.written(
    'ae1',
    'Listen-and-move check: Cover the word list on this page and clear a small safe spot. Follow four spoken Spanish directions called aloud from the parent page!',
    'Fluent speaker observes unseen listening: child follows at least 3 of 4 spoken commands accurately without seeing written words or English translation. Without fluent delivery, keep this listening check paused.',
    'Child stood up, walked calmly, clapped gently, and froze on the four spoken cues.',
    'apply',
)
L.written(
    'ext1',
    'Take turns being the leader! Say two Spanish commands (like salta and para) while a grown-up or stuffed toy follows along.',
    'Verify the child says two clear Spanish action words matching the actions demonstrated.',
    'Child said "Escucha!" and "Aplaude!" while teddy bear clapped.',
    'extension',
)

# Pool A: movement-commands (12)
pA_slots = places(12, 3, 4051)
pA_items = [
    ('mc-01', 'You hear "Levántate." Meaning?', 'Stand up', ['Tap toes', 'Clap now'], 'Levántate means stand up.'),
    ('mc-02', 'You hear "Siéntate." Meaning?', 'Sit down', ['Wave bye', 'Spin now'], 'Siéntate means sit down.'),
    ('mc-03', 'You hear "Salta." Meaning?', 'Jump', ['Wave', 'Snap'], 'Salta means jump.'),
    ('mc-04', 'You hear "Camina." Meaning?', 'Walk', ['Read', 'Sing'], 'Camina means walk.'),
    ('mc-05', 'You hear "Aplaude." Meaning?', 'Clap', ['Turn', 'Roll'], 'Aplaude means clap.'),
    ('mc-06', 'You hear "Para." Meaning?', 'Stop', ['Spin', 'Draw'], 'Para means stop.'),
    ('mc-07', 'Which word tells you to freeze?', 'Para', ['Mira', 'Hola'], 'Para means stop.'),
    ('mc-08', 'Which word tells you to hop up?', 'Salta', ['Para', 'Mira'], 'Salta means jump.'),
    ('mc-09', 'Which word tells you to take calm steps?', 'Camina', ['Escucha', 'Aplaude'], 'Camina means walk.'),
    ('mc-10', 'Which word sounds like "applaud"?', 'Aplaude', ['Camina', 'Escucha'], 'Aplaude means clap.'),
    ('mc-11', 'Which move rises from a seat?', 'Levántate', ['Siéntate', 'Escúchame'], 'Levántate means stand up.'),
    ('mc-12', 'Which move rests down on a chair?', 'Siéntate', ['Levántate', 'Aplaudir'], 'Siéntate means sit down.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:movement-commands')

# Pool B: attention-and-opposites (12)
pB_slots = places(12, 3, 4052)
pB_items = [
    ('ao-01', 'You hear "Escucha." Meaning?', 'Listen', ['Wiggle', 'Freeze'], 'Escucha means listen.'),
    ('ao-02', 'You hear "Mira." Meaning?', 'Look', ['Clap', 'Wave'], 'Mira means look.'),
    ('ao-03', 'Which sense follows "Mira"?', 'Eyes', ['Arms', 'Toes'], 'You look with your eyes.'),
    ('ao-04', 'Which sense follows "Escucha"?', 'Ears', ['Chin', 'Toes'], 'You listen with your ears.'),
    ('ao-05', 'Opposite of "camina" (walk) in freeze play?', 'Para', ['Mira', 'Salta'], 'Para stops walking.'),
    ('ao-06', 'Opposite of "siéntate" (sit down)?', 'Levántate', ['Aplaude', 'Buenos días'], 'Levántate means stand up.'),
    ('ao-07', 'Opposite of "levántate" (stand up)?', 'Siéntate', ['Escucha', 'Levántate'], 'Siéntate means sit down.'),
    ('ao-08', 'Grown-up says "Mira el sol!" You look at:', 'The sun', ['The rug', 'The cup'], 'Mira means look; sol is sun.'),
    ('ao-09', 'Grown-up says "Escucha!" Best habit?', 'Quiet ears', ['Loud drums', 'Fast skipping'], 'Listening works best with quiet ears.'),
    ('ao-10', 'First step: "Levántate." Next: "Camina." Order?', 'Stand, walk', ['Sleep, jump', 'Wave, whistle'], 'Stand up first, then walk.'),
    ('ao-11', 'First step: "Salta." Next: "Para." Order?', 'Jump, stop', ['Walk, clap', 'Sit, smile'], 'Jump first, then stop.'),
    ('ao-12', 'How does "v" sound inside "levántate"?', 'Gentle b', ['Strong z', 'Loud hiss'], 'Spanish v sounds soft, close to b.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:attention-and-opposites')

# Practice (6 + 6)
prA_slots = places(6, 3, 4053)
prA_items = [
    ('play-mc-1', 'Command for "Stand up":', 'Levántate', ['Siéntate', 'Escucha'], 'Levántate means stand up.'),
    ('play-mc-2', 'Command for "Sit down":', 'Siéntate', ['Levántate', 'Caminar'], 'Siéntate means sit down.'),
    ('play-mc-3', 'Command for "Jump":', 'Salta', ['Para', 'Mira'], 'Salta means jump.'),
    ('play-mc-4', 'Command for "Walk":', 'Camina', ['Aplaude', 'Escucha'], 'Camina means walk.'),
    ('play-mc-5', 'Command for "Clap":', 'Aplaude', ['Salta', 'Camina'], 'Aplaude means clap.'),
    ('play-mc-6', 'Command for "Stop":', 'Para', ['Mira', 'Salta'], 'Para means stop.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:movement-commands')

prB_slots = places(6, 3, 4054)
prB_items = [
    ('play-ao-1', 'Command for "Listen":', 'Escucha', ['Aplaude', 'Camina'], 'Escucha means listen.'),
    ('play-ao-2', 'Command for "Look":', 'Mira', ['Para', 'Hola'], 'Mira means look.'),
    ('play-ao-3', 'Part used for "Mira":', 'Eyes', ['Ears', 'Feet'], 'Mira uses your eyes.'),
    ('play-ao-4', 'Part used for "Escucha":', 'Ears', ['Hands', 'Toes'], 'Escucha uses your ears.'),
    ('play-ao-5', 'Freeze after "Camina":', 'Stop', ['Jump', 'Look'], 'Para means stop.'),
    ('play-ao-6', 'Sound of v in levántate:', 'Soft b', ['Hard z', 'Loud s'], 'Spanish v sounds close to b.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:attention-and-opposites')

L.set_checks('movement-commands', 'attention-and-opposites')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'LISTENING CONDITION: Full credit for this listening check requires a fluent Spanish speaker reading aloud (without showing written words). If no fluent speaker is available today, enjoy the movement words as warm practice and keep the listening check paused until a fluent speaker can read the prompts.',
        'ADULT-ONLY PROMPT SEQUENCE (keep this page hidden from your child while reading): (1) Say "levántate" — child stands up. (2) Say "camina" — child walks calmly. (3) Say "aplaude" — child claps gently. (4) Say "para" — child freezes still. Wait 2 seconds after each cue; do not act out the move first.',
        'Clear a safe spot next to a sturdy chair. Keep jumping gentle and calm.',
        'Key sounds: levántate (leh-BAHN-tah-teh), siéntate (SYEHN-tah-teh), salta (SAHL-tah), camina (kah-MEE-nah), aplaude (ah-PLOW-deh), para (PAH-rah), escucha (eh-SKOO-chah), mira (MEE-rah).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Mixing up levántate (stand up) and siéntate (sit down).',
            'coachingPrompt': 'Pair the words with big arrows: "Levántate = lift up!" and "Siéntate = sit on your seat!"',
        },
        {
            'misconception': 'Mixing up mira (look) and escucha (listen).',
            'coachingPrompt': 'Point gently to eyes on mira and cup ears on escucha.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on movement commands and 4 on attention/opposites. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on movement commands and 3 on attention/opposites. Passing is 4 of 5 (80%).',
        'Apply and Extension are observed live by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
