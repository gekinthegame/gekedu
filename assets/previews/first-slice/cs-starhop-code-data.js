/* Starhop Code Lab: Bot & Cyber Mission — Grade 2 Computer Science Data (FL Standards) */
window.CS_STARHOP_CODE_DATA = {
  gameId: 'cs-starhop-code',
  title: 'Starhop Code Lab: Bot & Cyber Mission',
  grade: 2,
  subject: 'Computer Science',
  guideName: 'Cosmo',
  mapTitle: 'Map 4 · Starhop Code Lab',
  themeAssets: {
    backdrop: '../../themes/space-adventures/v1/backdrop.webp',
    guideIdle: '../../themes/space-adventures/v1/guide-idle.png',
    guideEncourage: '../../themes/space-adventures/v1/guide-encourage.png',
    guideCelebrate: '../../themes/space-adventures/v1/guide-celebrate.png',
    badge: '../../themes/space-adventures/v1/badge.svg'
  },
  chapters: [
    {
      id: 'cs-hardware-signals',
      code: 'SC.2.CO.1.1 · SC.2.CO.1.7 · SC.2.CO.1.8 · SC.2.CO.1.9',
      shortLabel: 'Hardware & Wi-Fi',
      title: 'Hardware, Software & Network Signals',
      goal: 'Tell physical hardware from software programs and read connection and signal bars.',
      items: [
        {
          id: 'cs-co11-01',
          kind: 'choice',
          badge: 'Hardware vs. Software',
          focusSkill: 'Physical Hardware',
          prompt: 'Cosmo points to parts on the lab bench. Which item is HARDWARE (a physical computer part you can touch)?',
          choices: ['A keyboard and monitor', 'A drawing app', 'A star-map webpage'],
          correctIndex: 0,
          hint: 'Hardware is any solid physical part you can pick up or tap.',
          explanation: 'Keyboards, screens, mice, and tablets are physical hardware; apps and webpages are software.'
        },
        {
          id: 'cs-co17-02',
          kind: 'choice',
          badge: 'Hardware vs. Software',
          focusSkill: 'Software Program',
          prompt: 'Which item on Cosmo\'s tablet is SOFTWARE (instructions and programs that run on a computer)?',
          choices: ['The Star-Math puzzle game app', 'The plastic charging cable', 'The speaker grille'],
          correctIndex: 0,
          hint: 'Software is code running inside the device, not a physical cord.',
          explanation: 'Apps and games are software programs that tell the hardware what to do.'
        },
        {
          id: 'cs-co16-03',
          kind: 'choice',
          badge: 'Running Programs',
          focusSkill: 'Program Is Running',
          prompt: 'You tap the Starhop Music icon, its window opens on screen, and a glowing dot appears under its dock icon. What does that show?',
          choices: ['The software program is currently running', 'The tablet battery is empty', 'The Wi-Fi antenna broke'],
          correctIndex: 0,
          hint: 'Open windows and active indicator dots tell you an app is running.',
          explanation: 'When a program launches and shows an open window or active indicator, it is running in memory.'
        },
        {
          id: 'cs-co18-04',
          kind: 'choice',
          badge: 'Network Symbol',
          focusSkill: 'Wi-Fi Connection',
          prompt: 'Cosmo checks the top corner of the screen and sees a curved fan-shaped Wi-Fi icon with NO slash or exclamation mark. What does it mean?',
          choices: ['The device is connected to a wireless network', 'The sound volume is muted', 'The camera lens is covered'],
          correctIndex: 0,
          hint: 'Think of the radio-wave arcs at the top of a tablet or laptop.',
          explanation: 'The curved Wi-Fi arcs without a slash show the device is connected to a wireless network.'
        },
        {
          id: 'cs-co19-05',
          kind: 'choice',
          badge: 'Signal Strength',
          focusSkill: 'Reading Bars',
          prompt: 'Tablet A shows 4 lit Wi-Fi bars. Tablet B shows only 1 lit Wi-Fi bar with 3 dim bars. Which tablet has the STRONGER signal?',
          choices: ['Tablet A (4 lit bars)', 'Tablet B (1 lit bar)', 'Both signals are completely off'],
          correctIndex: 0,
          hint: 'More filled signal bars mean a stronger wireless connection.',
          explanation: 'More filled bars mean a stronger connection; fewer filled bars mean a weaker signal.'
        },
        {
          id: 'cs-co18-06',
          kind: 'choice',
          badge: 'Network Symbol',
          focusSkill: 'Offline Sign',
          prompt: 'If a Wi-Fi icon has a diagonal slash line across it (or says "No Internet"), what happens when you try to load a new webpage?',
          choices: ['It will not load until the device reconnects to a network', 'It prints twice as fast', 'It turns the screen brightness up'],
          correctIndex: 0,
          hint: 'Webpages travel over a network connection.',
          explanation: 'A slashed Wi-Fi icon means the device is offline, so online webpages cannot load until reconnected.'
        },
        {
          id: 'cs-ti13-07',
          kind: 'choice',
          badge: 'AI vs. Regular Tools',
          focusSkill: 'AI Devices',
          prompt: 'Which device uses AI (artificial intelligence) to recognize spoken questions and respond, instead of following one simple on/off switch?',
          choices: ['A smart voice assistant answering spoken questions', 'A plain metal flashlight with one on/off button', 'A wooden ruler'],
          correctIndex: 0,
          hint: 'AI devices process patterns like speech or pictures to decide on responses.',
          explanation: 'Voice assistants use AI models to interpret speech, while a flashlight uses a simple mechanical switch.'
        },
        {
          id: 'cs-co12-08',
          kind: 'choice',
          badge: 'Device Care',
          focusSkill: 'Safe Handling',
          prompt: 'Cosmo needs to carry the lab tablet across the room. What is the safest way?',
          choices: ['Hold it firmly with two hands and keep drinks far away', 'Balance it on one finger while running', 'Set it on top of an open juice cup'],
          correctIndex: 0,
          hint: 'Think about preventing drops and liquid spills.',
          explanation: 'Using two hands while walking and keeping food and liquids away protects computer hardware.'
        },
        {
          id: 'cs-cc12-09',
          kind: 'choice',
          badge: 'Internet Basics',
          focusSkill: 'Internet vs. Website',
          prompt: 'What is the difference between the INTERNET and a WEBSITE?',
          choices: ['The internet is the big network connecting devices; a website is one place you visit on it', 'A website is a physical keyboard key', 'They are both brands of batteries'],
          correctIndex: 0,
          hint: 'Think of roads (network) versus one shop you visit along the road.',
          explanation: 'The internet connects computers worldwide; websites and apps run over that network.'
        },
        {
          id: 'cs-co19-10',
          kind: 'sequence',
          badge: 'Signal Order',
          focusSkill: 'Weakest → Strongest',
          prompt: 'Order these three Wi-Fi signal readings from Weakest (1) to Strongest (3).',
          cards: [
            '0 bars (Disconnected / Offline)',
            '1 bar (Weak signal far from router)',
            '4 bars (Full strong signal near router)'
          ],
          hint: 'Count the filled bars from 0 up to 4.',
          explanation: '0 bars is disconnected, 1 bar is weak, and 4 bars is the strongest connection.'
        },
        {
          id: 'cs-co16-11',
          kind: 'sequence',
          badge: 'App Lifecycle',
          focusSkill: 'Start → Use → Close',
          prompt: 'Order the steps to safely use a program on a shared family tablet from First (1) to Last (3).',
          cards: [
            'Tap the app icon to launch the program.',
            'Complete your lesson and save your work.',
            'Close the app cleanly and carry the tablet with two hands.'
          ],
          hint: 'Start the program first, do your work second, and close cleanly last.',
          explanation: 'Open the program, save your work, and close cleanly when finished.'
        }
      ]
    },
    {
      id: 'cs-cyber-safety',
      code: 'SC.2.HS.1.1 · SC.2.HS.1.2 · SC.2.HS.1.3 · SC.2.HS.1.4 · SC.2.HS.2.1',
      shortLabel: 'Cyber Safety',
      title: 'Online Safety, Practice Passwords & Screen Balance',
      goal: 'Protect private logins, recognize strong practice passwords, ask consent, and balance screen time.',
      items: [
        {
          id: 'cs-hs12-01',
          kind: 'choice',
          badge: 'Keep Logins Private',
          focusSkill: 'Never Share Passwords',
          prompt: 'A friendly player in an online game asks, "Hey, tell me your account password so I can help you level up!" What should you do?',
          choices: ['Refuse, keep your password private, and tell a parent or trusted adult', 'Type your password into the chat box', 'Email your password to everyone in the room'],
          correctIndex: 0,
          hint: 'Passwords stay private between you and your parents—never share them online.',
          explanation: 'Never share passwords with friends or strangers online; always tell a trusted adult if someone asks.'
        },
        {
          id: 'cs-hs13-02',
          kind: 'choice',
          badge: 'Practice Passwords Only',
          focusSkill: 'Strong Practice Password',
          prompt: 'Which made-up PRACTICE password is strongest for a classroom robot account (never use a real personal password)?',
          choices: ['BlueComet!42', '123456', 'password'],
          correctIndex: 0,
          hint: 'Stronger passwords mix upper/lowercase letters, numbers, and symbols instead of easy words.',
          explanation: 'BlueComet!42 mixes letters, capitalization, a symbol, and numbers, whereas 123456 and "password" are easily guessed.'
        },
        {
          id: 'cs-hs13-03',
          kind: 'choice',
          badge: 'Practice Passwords Only',
          focusSkill: 'Weak Practice Password',
          prompt: 'Why is a made-up practice password like "abcd" or "1111" WEAK?',
          choices: ['It is very short and follows an obvious pattern anyone can guess', 'It has too many capital letters', 'It uses a space symbol'],
          correctIndex: 0,
          hint: 'Think about how fast someone could guess "1111" or "abcd".',
          explanation: 'Short, repeating, or alphabetical passwords are easy to guess quickly.'
        },
        {
          id: 'cs-hs11-04',
          kind: 'choice',
          badge: 'Safe Messaging',
          focusSkill: 'Private Information',
          prompt: 'Which detail is SAFE to share in a parent-approved school robotics club bio?',
          choices: ['Your favorite color and favorite planet', 'Your home street address and phone number', 'Your parent\'s bank card number'],
          correctIndex: 0,
          hint: 'Never share real addresses, phone numbers, or financial details online.',
          explanation: 'Favorite colors or hobbies are harmless, while street addresses, phone numbers, and financial details stay private.'
        },
        {
          id: 'cs-hs14-05',
          kind: 'choice',
          badge: 'Ask Permission',
          focusSkill: 'Consent Before Posting',
          prompt: 'You take a funny photo of your friend building a Lego robot. What must you do BEFORE posting it anywhere online?',
          choices: ['Ask your friend AND a parent/adult for permission first', 'Post it immediately without asking', 'Add your friend\'s home address to the caption'],
          correctIndex: 0,
          hint: 'Always get consent from the people in a photo—and a parent—before sharing.',
          explanation: 'Asking permission shows respect and keeps everyone\'s photos and privacy safe.'
        },
        {
          id: 'cs-hs21-06',
          kind: 'choice',
          badge: 'Healthy Habits',
          focusSkill: 'Screen Time Balance',
          prompt: 'After finishing 25 minutes on a coding tablet, Cosmo\'s eyes feel tired. What is the healthiest next step?',
          choices: ['Take a screen break—stretch, drink water, or play outside', 'Turn brightness to 100% in a dark room', 'Skip sleep and play for 4 more hours'],
          correctIndex: 0,
          hint: 'Balancing screen time with movement and rest keeps eyes and bodies healthy.',
          explanation: 'Taking regular breaks to move, rest your eyes, and play offline builds healthy digital habits.'
        },
        {
          id: 'cs-hs11-07',
          kind: 'choice',
          badge: 'Safe vs. Unsafe Links',
          focusSkill: 'Unknown Pop-Ups',
          prompt: 'A flashing pop-up says, "CLICK HERE NOW TO WIN A FREE JETPACK!" What should you do?',
          choices: ['Do not click it—close it or ask a parent to check', 'Click every flashing button right away', 'Type your full name and birthday into the pop-up'],
          correctIndex: 0,
          hint: 'Too-good-to-be-true pop-ups can be traps or unsafe links.',
          explanation: 'Never click suspicious pop-ups or enter personal details; check with a parent first.'
        },
        {
          id: 'cs-ti21-08',
          kind: 'choice',
          badge: 'Checking Facts',
          focusSkill: 'Verify Information',
          prompt: 'A random video claims "Mars is made of green cheese!" How should Cosmo check if that information is accurate?',
          choices: ['Compare with trusted science books, NASA/museum pages, or ask a teacher/parent', 'Believe it because the video had loud music', 'Share it immediately as a fact'],
          correctIndex: 0,
          hint: 'Check reliable reference sources rather than trusting one random video.',
          explanation: 'Reliable sources like science books, museums, and NASA help verify whether online claims are true.'
        },
        {
          id: 'cs-cc13-09',
          kind: 'choice',
          badge: 'Keyword Search',
          focusSkill: 'Choosing Keywords',
          prompt: 'You want to look up what sea otters eat on a kid-safe encyclopedia with a parent. Which search keywords work BEST?',
          choices: ['sea otter diet food', 'tell me everything about every animal in the world please', 'blue water splash'],
          correctIndex: 0,
          hint: 'Use short, specific words naming the topic!',
          explanation: 'Focused keywords like "sea otter diet food" help search engines find exact answers.'
        },
        {
          id: 'cs-hs14-10',
          kind: 'sequence',
          badge: 'Sharing Safely',
          focusSkill: 'Photo Permission Flow',
          prompt: 'Order the safe steps for sharing a science fair project photo from First (1) to Last (3).',
          cards: [
            'Ask anyone in the photo if they are okay being photographed.',
            'Check with a parent that no private info (address/last name) shows.',
            'Post only with parent approval on a safe family/school page.'
          ],
          hint: 'Ask consent first, check privacy details second, post only with parent approval last.',
          explanation: 'Safe sharing follows: Consent → Privacy check → Parent-approved post.'
        },
        {
          id: 'cs-hs22-11',
          kind: 'choice',
          badge: 'Unplug & Play',
          focusSkill: 'Healthy Sleep',
          prompt: 'Why do families often put tablets away 30 to 60 minutes before bedtime?',
          choices: ['Bright screens right before bed can make it harder to fall asleep', 'Tablets freeze if used after 8 PM', 'Pillows block Wi-Fi waves'],
          correctIndex: 0,
          hint: 'Think about how bright blue light affects sleepy brains.',
          explanation: 'Putting screens away before bedtime helps your brain wind down for healthy sleep.'
        }
      ]
    },
    {
      id: 'cs-code-logic',
      code: 'SC.2.PE.1.1 · SC.2.PE.3.1 · SC.2.PE.3.3',
      shortLabel: 'Block Code & Loops',
      title: 'Starhop Rover Code, Loops & If/Then Logic',
      goal: 'Guide the Starhop Rover using block-code steps, REPEAT loops, and IF/THEN conditionals.',
      items: [
        {
          id: 'cs-pe11-01',
          kind: 'grid',
          badge: 'Block Code Path',
          focusSkill: 'Step Sequence',
          prompt: 'Program the Rover (🤖) to reach the Star (⭐) without hitting an asteroid (🪨). Pick the working code!',
          grid: { rows: 4, cols: 4, start: [3, 0], goal: [1, 2], rocks: [[2, 0], [1, 1]] },
          choices: [
            { label: 'RIGHT · RIGHT · UP · UP', steps: ['R', 'R', 'U', 'U'] },
            { label: 'UP · UP · RIGHT · RIGHT', steps: ['U', 'U', 'R', 'R'] },
            { label: 'RIGHT · UP · UP · RIGHT', steps: ['R', 'U', 'U', 'R'] }
          ],
          correctIndex: 0,
          hint: 'Watch out for the asteroid right above the Rover at row 2, col 0!',
          explanation: 'Moving RIGHT twice clears the bottom lane, then UP twice reaches the Star safely!'
        },
        {
          id: 'cs-pe31-02',
          kind: 'grid',
          badge: 'Repeat Loop',
          focusSkill: 'Loops Save Steps',
          prompt: 'Use a REPEAT loop so the Rover (🤖) reaches the Star (⭐) on the right!',
          grid: { rows: 4, cols: 4, start: [2, 0], goal: [2, 3], rocks: [[1, 1], [3, 2]] },
          choices: [
            { label: 'REPEAT 3: [ RIGHT ]', steps: ['R', 'R', 'R'] },
            { label: 'REPEAT 2: [ RIGHT ]', steps: ['R', 'R'] },
            { label: 'REPEAT 3: [ UP ]', steps: ['U', 'U', 'U'] }
          ],
          correctIndex: 0,
          hint: 'Count how many squares lie between column 0 and column 3.',
          explanation: 'REPEAT 3: [RIGHT] moves 3 squares right from (2,0) straight onto (2,3)!'
        },
        {
          id: 'cs-pe31-03',
          kind: 'grid',
          badge: 'Staircase Loop',
          focusSkill: 'Pattern Loop',
          prompt: 'Which REPEAT pattern climbs the diagonal step path from 🤖 to ⭐?',
          grid: { rows: 4, cols: 4, start: [3, 0], goal: [1, 2], rocks: [[3, 2], [0, 1]] },
          choices: [
            { label: 'REPEAT 2: [ UP, RIGHT ]', steps: ['U', 'R', 'U', 'R'] },
            { label: 'REPEAT 2: [ RIGHT, RIGHT ]', steps: ['R', 'R', 'R', 'R'] },
            { label: 'REPEAT 2: [ UP, UP ]', steps: ['U', 'U', 'U', 'U'] }
          ],
          correctIndex: 0,
          hint: 'Each staircase hop goes 1 UP then 1 RIGHT, repeated twice.',
          explanation: 'REPEAT 2: [UP, RIGHT] steps (3,0)→(2,0)→(2,1)→(1,1)→(1,2) right onto the Star!'
        },
        {
          id: 'cs-pe11-04',
          kind: 'grid',
          badge: 'Asteroid Detour',
          focusSkill: 'Avoid Obstacles',
          prompt: 'An asteroid blocks the top lane! Guide the Rover (🤖) down and around to the Star (⭐).',
          grid: { rows: 4, cols: 4, start: [0, 0], goal: [2, 2], rocks: [[0, 1], [1, 2]] },
          choices: [
            { label: 'RIGHT · RIGHT · DOWN · DOWN', steps: ['R', 'R', 'D', 'D'] },
            { label: 'DOWN · DOWN · RIGHT · RIGHT', steps: ['D', 'D', 'R', 'R'] },
            { label: 'DOWN · RIGHT · DOWN', steps: ['D', 'R', 'D'] }
          ],
          correctIndex: 1,
          hint: 'Since a rock sits right beside Start, go DOWN twice first.',
          explanation: 'DOWN, DOWN, RIGHT, RIGHT avoids both asteroids and lands on (2,2)!'
        },
        {
          id: 'cs-pe11-05',
          kind: 'grid',
          badge: 'Westward Hop',
          focusSkill: 'Direction Blocks',
          prompt: 'Steer the Rover (🤖) from the right side down to the Star (⭐) safely!',
          grid: { rows: 4, cols: 4, start: [1, 3], goal: [3, 1], rocks: [[2, 3], [0, 2]] },
          choices: [
            { label: 'DOWN · DOWN · LEFT · LEFT', steps: ['D', 'D', 'L', 'L'] },
            { label: 'LEFT · LEFT · DOWN', steps: ['L', 'L', 'D'] },
            { label: 'LEFT · LEFT · DOWN · DOWN', steps: ['L', 'L', 'D', 'D'] }
          ],
          correctIndex: 2,
          hint: 'A rock sits right below Start, so head LEFT twice first!',
          explanation: 'LEFT, LEFT, DOWN, DOWN clears the rock and reaches (3,1)!'
        },
        {
          id: 'cs-pe31-06',
          kind: 'grid',
          badge: 'Loop + Final Step',
          focusSkill: 'Combine Loop & Step',
          prompt: 'Combine a REPEAT loop and a final move to steer 🤖 from the bottom-right corner to ⭐!',
          grid: { rows: 4, cols: 4, start: [3, 3], goal: [0, 2], rocks: [[3, 2], [1, 1]] },
          choices: [
            { label: 'REPEAT 3: [ UP ], then LEFT', steps: ['U', 'U', 'U', 'L'] },
            { label: 'LEFT, then REPEAT 3: [ UP ]', steps: ['L', 'U', 'U', 'U'] },
            { label: 'REPEAT 2: [ UP ], then LEFT', steps: ['U', 'U', 'L'] }
          ],
          correctIndex: 0,
          hint: 'A rock blocks LEFT at row 3, col 2—climb UP 3 rows first!',
          explanation: 'Climbing UP 3 times reaches row 0, then one LEFT lands right on (0,2)!'
        },
        {
          id: 'cs-pe33-07',
          kind: 'choice',
          badge: 'If / Then Logic',
          focusSkill: 'Conditional Rule',
          prompt: 'Rover rule: "IF battery < 20%, THEN dock at solar pad; ELSE explore crater." Cosmo\'s battery is 15%. What does the Rover do?',
          choices: ['Dock at the solar pad', 'Explore the crater', 'Spin in circles forever'],
          correctIndex: 0,
          hint: 'Check if 15% is less than 20%.',
          explanation: 'Because 15% < 20% is TRUE, the Rover runs the THEN branch and docks at the solar pad.'
        },
        {
          id: 'cs-pe33-08',
          kind: 'choice',
          badge: 'If / Then Logic',
          focusSkill: 'ELSE Branch',
          prompt: 'Door rule: "IF badge is Gold, THEN open Lab; ELSE beep politely." Nia scans a Silver badge. What happens?',
          choices: ['The door beeps politely (ELSE branch)', 'The Lab opens', 'Both happen'],
          correctIndex: 0,
          hint: 'Is a Silver badge equal to Gold? If false, run the ELSE branch!',
          explanation: 'Since Silver is not Gold, the IF condition is FALSE, so the program runs the ELSE action.'
        },
        {
          id: 'cs-pe31-09',
          kind: 'choice',
          badge: 'Spot the Pattern',
          focusSkill: 'Loop Compression',
          prompt: 'Which shorter loop runs the EXACT same moves as: JUMP, CLAP, JUMP, CLAP, JUMP, CLAP?',
          choices: ['REPEAT 3: [ JUMP, CLAP ]', 'REPEAT 2: [ JUMP, CLAP ]', 'REPEAT 3: [ JUMP ]'],
          correctIndex: 0,
          hint: 'Count how many times the pair [JUMP, CLAP] repeats.',
          explanation: 'Repeating [JUMP, CLAP] 3 times matches all 6 moves cleanly.'
        },
        {
          id: 'cs-pe11-10',
          kind: 'sequence',
          badge: 'Debug Algorithm',
          focusSkill: 'Step-by-Step Code',
          prompt: 'Order how Cosmo fixes a buggy robot program from First (1) to Last (3).',
          cards: [
            'Run the blocks and notice which step goes the wrong way.',
            'Swap the wrong block with the right direction block.',
            'Re-run the code to confirm the Rover reaches the Star.'
          ],
          hint: 'Find the bug first, fix the block second, and test again last.',
          explanation: 'Debugging follows: Find the bug → Fix the step → Test again.'
        },
        {
          id: 'cs-pe32-11',
          kind: 'sequence',
          badge: 'Mission Plan',
          focusSkill: 'Flowchart Order',
          prompt: 'Order a simple bedtime-reminder robot algorithm from Start (1) to End (3).',
          cards: [
            'Check the clock: Is it 8:00 PM yet?',
            'IF yes, chime softly and display "Book Time!"',
            'Wait for child tap, then dim the desk lamp.'
          ],
          hint: 'Check the time first, show the message second, and dim the lamp last.',
          explanation: 'Algorithms check inputs first, make decisions with IF/THEN, and run outputs in order.'
        },
        {
          id: 'cs-cc14-12',
          kind: 'choice',
          badge: 'Simulations',
          focusSkill: 'Why Simulate?',
          prompt: 'Why do space engineers test a Rover\'s path in a computer simulation BEFORE launching to the Moon?',
          choices: ['To spot bugs and obstacles safely without crashing a real rover', 'Because real moon rovers dissolve in sunlight', 'To make the rover heavier'],
          correctIndex: 0,
          hint: 'Testing in a virtual model finds mistakes safely before real hardware launches.',
          explanation: 'Simulations let scientists and coders test ideas safely and fix problems before real missions.'
        }
      ]
    }
  ]
};
