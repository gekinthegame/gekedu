/* Magnifier Club: Mystery Clue Hunter — Grade 2 ELA Data (FL Standards) */
window.READING_CLUE_HUNTER_DATA = {
  gameId: 'reading-clue-hunter',
  title: 'Magnifier Club: Mystery Clue Hunter',
  grade: 2,
  subject: 'Reading & ELA',
  guideName: 'Nora',
  mapTitle: 'Map 1 · Magnifier Club',
  themeAssets: {
    backdrop: '../../themes/detectives/v1/backdrop.webp',
    guideIdle: '../../themes/detectives/v1/guide-idle.png',
    guideEncourage: '../../themes/detectives/v1/guide-encourage.png',
    guideCelebrate: '../../themes/detectives/v1/guide-celebrate.png',
    badge: '../../themes/detectives/v1/badge.svg'
  },
  chapters: [
    {
      id: 'm1-l01',
      code: 'ELA.2.F.1.3',
      shortLabel: 'L01 · Vowel Clues',
      title: 'Sound Clues: Vowel Teams & Diphthongs',
      worksheetHref: 'm1-l01-ela-worksheet-studio.html',
      worksheetLabel: 'M1-L01 Worksheet',
      goal: 'Decode words with oo, ea, oi, oy, ou, and ow and check that the word makes sense.',
      items: [
        {
          id: 'ela-f13-01', kind: 'choice', badge: 'OO Sound Clue', focusWord: 'spoon',
          prompt: 'Read Nora\'s clue: "Stir the warm soup with a silver spoon." How does the oo in spoon sound?',
          choices: ['Like the oo in moon', 'Like the oo in book', 'Like the oa in boat'], correctIndex: 0,
          hint: 'Say the word out loud. A spoon is something you eat soup with!',
          explanation: 'In spoon, oo makes the long sound you hear in moon and pool.'
        },
        {
          id: 'ela-f13-02', kind: 'choice', badge: 'OO Sound Clue', focusWord: 'wood',
          prompt: 'Read the map note: "The old cabin door is made of oak wood." How does the oo in wood sound?',
          choices: ['Like the oo in moon', 'Like the oo in book', 'Like the ow in snow'], correctIndex: 1,
          hint: 'Try both oo sounds. Only one makes a real word for trees and planks.',
          explanation: 'In wood, oo makes the shorter sound you hear in book, good, and foot.'
        },
        {
          id: 'ela-f13-03', kind: 'choice', badge: 'EA Sound Clue', focusWord: 'bread',
          prompt: 'Nora spots a picnic clue: "Someone left warm bread in the basket." Which sound does ea make in bread?',
          choices: ['Long e like eat', 'Short e like bed', 'Long a like cake'], correctIndex: 1,
          hint: 'If you try long e first ("breed"), does that fit a picnic basket?',
          explanation: 'In bread, ea makes the short e sound, just like in head and feather.'
        },
        {
          id: 'ela-f13-04', kind: 'choice', badge: 'EA Sound Clue', focusWord: 'great',
          prompt: 'Read Leo\'s note: "You did a great job cracking that code!" Which sound does ea make in great?',
          choices: ['Long a like cake', 'Short e like bread', 'Long e like eat'], correctIndex: 0,
          hint: 'Try all three ea sounds until you hear a real praise word.',
          explanation: 'A few words like great, break, and steak use ea for the long a sound.'
        },
        {
          id: 'ela-f13-05', kind: 'choice', badge: 'EA Sound Clue', focusWord: 'leaf',
          prompt: 'Read the park clue: "A bright red leaf fell onto Nora\'s notebook." Which word shares the ea sound in leaf?',
          choices: ['bread', 'seat', 'steak'], correctIndex: 1,
          hint: 'Listen to the long e sound in the middle of leaf.',
          explanation: 'Leaf and seat both use ea for the long e sound you hear in eat.'
        },
        {
          id: 'ela-f13-06', kind: 'choice', badge: 'Sliding Sound: OI / OY', focusWord: 'coin',
          prompt: 'Nora shines her flashlight under the bench and finds a shiny coin. Which word has the same sliding vowel sound as coin?',
          choices: ['boy', 'boat', 'book'], correctIndex: 0,
          hint: 'Listen for the sliding "oy" sound inside coin.',
          explanation: 'Oi in coin and oy in boy spell the same sliding diphthong sound.'
        },
        {
          id: 'ela-f13-07', kind: 'choice', badge: 'Spelling Pattern: OI / OY', focusWord: 'boil',
          prompt: 'Pick the word that fits the detective note: "Wait for the kettle water to ___ before making tea."',
          choices: ['boyl', 'boil', 'bowl'], correctIndex: 1,
          hint: 'When the sliding oi/oy sound comes in the middle of a word, we usually write oi.',
          explanation: 'Boil uses oi in the middle of the word, just like coin and soil.'
        },
        {
          id: 'ela-f13-08', kind: 'choice', badge: 'OW Sound Clue', focusWord: 'grow',
          prompt: 'Read the garden clue: "Small seeds grow tall in the spring sun." How does ow sound in grow?',
          choices: ['Like the ow in cow', 'Like the ow in snow', 'Like the oi in coin'], correctIndex: 1,
          hint: 'Say the word in the sentence so it means getting bigger.',
          explanation: 'In grow, ow makes the long o sound, just like in snow and crow.'
        },
        {
          id: 'ela-f13-09', kind: 'choice', badge: 'OW Sound Clue', focusWord: 'clown',
          prompt: 'Read the circus poster: "The funny clown dropped a red hat." Which word has the same ow sound as clown?',
          choices: ['snow', 'brown', 'crow'], correctIndex: 1,
          hint: 'Listen for the sliding "ow" sound you hear in cow.',
          explanation: 'Clown and brown both use ow for the sliding sound in cow and down.'
        },
        {
          id: 'ela-f13-10', kind: 'choice', badge: 'OU Sound Clue', focusWord: 'cloud',
          prompt: 'Nora looks up: "A dark cloud floated over the clock tower." Which word shares the ou sound in cloud?',
          choices: ['soup', 'house', 'you'], correctIndex: 1,
          hint: 'Say cloud out loud and match the middle sound.',
          explanation: 'Cloud and house both use ou for the sliding sound you hear in out.'
        },
        {
          id: 'ela-f13-11', kind: 'choice', badge: 'OU Sound Clue', focusWord: 'soup',
          prompt: 'Read the lunch clue: "Leo warmed up tomato soup in a mug." How does ou sound in soup?',
          choices: ['Like the ou in out', 'Like the oo in moon', 'Like the ow in cow'], correctIndex: 1,
          hint: 'Remember that ou sometimes borrows the long oo sound.',
          explanation: 'In soup and group, ou makes the same sound as oo in moon.'
        },
        {
          id: 'ela-f13-12', kind: 'choice', badge: 'OO Sound Clue', focusWord: 'foot',
          prompt: 'Nora checks the mud: "Here is one small foot print by the gate!" Which word shares the oo sound in foot?',
          choices: ['good', 'pool', 'boot'], correctIndex: 0,
          hint: 'Say foot, then test each word to hear which oo matches.',
          explanation: 'Foot and good both have the short oo sound you hear in book.'
        }
      ]
    },
    {
      id: 'm1-l05',
      code: 'ELA.2.V.1.3',
      shortLabel: 'L05 · Context Clues',
      title: 'Mystery Word Clues: Context & Glossaries',
      worksheetHref: 'm1-l05-ela-worksheet-studio.html',
      worksheetLabel: 'M1-L05 Worksheet',
      goal: 'Use clues in surrounding sentences—or a glossary—to solve unknown words.',
      items: [
        {
          id: 'ela-v13-01', kind: 'choice', badge: 'Action Clue', focusWord: 'drenched',
          prompt: 'Read the case file: "The kitten was drenched. Water dripped from its fur after the storm." What does drenched mean?',
          choices: ['Very wet', 'Very sleepy', 'Very loud'], correctIndex: 0,
          hint: 'Look at the second sentence: water dripped from its fur!',
          explanation: 'Water dripping from fur after a storm shows drenched means very wet.'
        },
        {
          id: 'ela-v13-02', kind: 'choice', badge: 'Opposite Clue', focusWord: 'tidy',
          prompt: 'Read the note: "Nora\'s desk was tidy, but Leo\'s desk was messy with papers everywhere." What does tidy mean?',
          choices: ['Dark', 'Neat', 'Tiny'], correctIndex: 1,
          hint: 'The word "but" signals an opposite meaning to messy.',
          explanation: 'Because the clue contrasts tidy with messy using "but", tidy means neat.'
        },
        {
          id: 'ela-v13-03', kind: 'choice', badge: 'Definition Clue', focusWord: 'crevice',
          prompt: 'Read Nora\'s log: "The brass key was hidden inside a crevice, a narrow crack in the stone wall." What is a crevice?',
          choices: ['A narrow crack', 'A tall window', 'A wooden shelf'], correctIndex: 0,
          hint: 'Read the words right after the comma.',
          explanation: 'The sentence defines crevice directly right after the comma: a narrow crack.'
        },
        {
          id: 'ela-v13-04', kind: 'choice', badge: 'Example Clue', focusWord: 'provisions',
          prompt: 'Read the packing list: "Nora packed provisions, such as apples, crackers, and bottles of water." What are provisions?',
          choices: ['Mystery maps', 'Food and drink supplies', 'Winter coats'], correctIndex: 1,
          hint: 'Look at the three examples after "such as".',
          explanation: 'Apples, crackers, and water are all food and drink supplies.'
        },
        {
          id: 'ela-v13-05', kind: 'choice', badge: 'Action Clue', focusWord: 'famished',
          prompt: 'Read the story: "The puppy was famished. It had not eaten all day and gobbled every crumb." What does famished mean?',
          choices: ['Very hungry', 'Very brave', 'Very noisy'], correctIndex: 0,
          hint: 'Notice what the puppy had not done all day and what it did with every crumb.',
          explanation: 'Not eating all day and gobbling food show that famished means very hungry.'
        },
        {
          id: 'ela-v13-06', kind: 'choice', badge: 'Opposite Clue', focusWord: 'timid',
          prompt: 'Read the clue: "Leo felt timid at first, not bold like the older detectives." What does timid mean?',
          choices: ['Shy or fearful', 'Fast or rushed', 'Tall or strong'], correctIndex: 0,
          hint: 'The word "not" shows timid is the opposite of bold.',
          explanation: '"Not bold" is an opposite clue showing timid means shy or hesitant.'
        },
        {
          id: 'ela-v13-07', kind: 'choice', badge: 'Cause & Action Clue', focusWord: 'scalding',
          prompt: 'Read carefully: "The soup was scalding, so Nora waited for it to cool before taking a sip." What does scalding mean?',
          choices: ['Very salty', 'Very hot', 'Very thick'], correctIndex: 1,
          hint: 'Why did Nora have to wait for the soup to cool?',
          explanation: 'Waiting for something to cool before sipping shows scalding means very hot.'
        },
        {
          id: 'ela-v13-08', kind: 'choice', badge: 'Motion Clue', focusWord: 'scurried',
          prompt: 'Read the porch note: "The tiny mouse scurried across the floorboards and slipped behind the crate." What does scurried mean?',
          choices: ['Slept quietly', 'Ran fast with quick steps', 'Sang a high note'], correctIndex: 1,
          hint: 'Think about how a small mouse crosses a floor to hide behind a crate.',
          explanation: 'Moving quickly across the floor to hide shows scurried means ran fast with small steps.'
        },
        {
          id: 'ela-v13-09', kind: 'choice', badge: 'Glossary / Reference Clue', focusWord: 'ravine',
          prompt: 'Nora reads: "The map showed a ravine." There are no context clues around the word. Where should she check?',
          choices: ['Guess from the page number', 'Look it up in the glossary or dictionary', 'Skip the whole chapter'], correctIndex: 1,
          hint: 'Where are unknown words listed with their definitions in ABC order?',
          explanation: 'When surrounding sentences do not give enough clues, use a glossary or dictionary.'
        },
        {
          id: 'ela-v13-10', kind: 'choice', badge: 'Emotion Clue', focusWord: 'elated',
          prompt: 'Read the ending: "Nora was elated when she solved the riddle. She jumped up and cheered!" What does elated mean?',
          choices: ['Thrilled and joyful', 'Bored and sleepy', 'Confused and lost'], correctIndex: 0,
          hint: 'Jumping up and cheering show how Nora felt!',
          explanation: 'Jumping and cheering after solving a riddle show elated means very happy and excited.'
        },
        {
          id: 'ela-v13-11', kind: 'choice', badge: 'Size Clue', focusWord: 'enormous',
          prompt: 'Read the treehouse clue: "The oak tree was enormous. Its branches stretched higher than the barn." What does enormous mean?',
          choices: ['Very small', 'Very big', 'Very dry'], correctIndex: 1,
          hint: 'Compare the tree\'s height to the barn.',
          explanation: 'Stretching higher than a barn tells you enormous means huge or very big.'
        },
        {
          id: 'ela-v13-12', kind: 'choice', badge: 'Definition Clue', focusWord: 'burrow',
          prompt: 'Read the trail card: "Nora spotted a burrow, an underground tunnel dug by a rabbit, beside the fence." What is a burrow?',
          choices: ['A rabbit\'s underground tunnel', 'A wooden fence post', 'A basket of carrots'], correctIndex: 0,
          hint: 'Check the definition tucked between the commas.',
          explanation: 'The words between the commas directly define burrow as an underground tunnel.'
        }
      ]
    },
    {
      id: 'm1-l06',
      code: 'ELA.2.R.1.1',
      shortLabel: 'L06 · Story Plot',
      title: 'The Missing Map: Story Elements & Plot',
      worksheetHref: 'm1-l06-ela-worksheet-studio.html',
      worksheetLabel: 'M1-L06 Worksheet',
      goal: 'Identify characters, setting, problem, solution, and Beginning → Middle → Ending order.',
      items: [
        {
          id: 'ela-r11-01', kind: 'choice', badge: 'Setting Clue', focusWord: 'Setting',
          prompt: 'Story: "On a rainy Saturday morning, Nora unlocked the dusty clubhouse attic. She needed to find her brass compass." What is the setting?',
          choices: ['Clubhouse attic on a rainy Saturday morning', 'A sunny beach at noon', 'The school gym on Monday night'], correctIndex: 0,
          hint: 'Setting tells BOTH where and when the story happens.',
          explanation: 'The setting is where (the clubhouse attic) and when (a rainy Saturday morning).'
        },
        {
          id: 'ela-r11-02', kind: 'choice', badge: 'Plot Problem', focusWord: 'Problem',
          prompt: 'Story: "Leo baked muffins for the club meeting, but the bakery box blew open in the wind and scattered crumbs down the steps." What is the problem?',
          choices: ['Leo forgot what day it was', 'The wind blew open the box and spilled the muffins', 'Nora lost her magnifying glass'], correctIndex: 1,
          hint: 'Look for what went wrong for the character in the story.',
          explanation: 'The problem is the trouble Leo faces: the wind blew the box open and spilled the muffins.'
        },
        {
          id: 'ela-r11-03', kind: 'choice', badge: 'Plot Solution', focusWord: 'Solution',
          prompt: 'Story: "The library lantern flickered out during reading club. Maya fetched spare batteries from the supply drawer so everyone could finish the chapter." What is the solution?',
          choices: ['Maya replaced the dead batteries with spares', 'Everyone went home early in the dark', 'The lantern fell off the desk'], correctIndex: 0,
          hint: 'How was the flickering lantern problem fixed at the end?',
          explanation: 'Fetching spare batteries fixed the lantern so reading club could continue.'
        },
        {
          id: 'ela-r11-04', kind: 'choice', badge: 'Main Character', focusWord: 'Character',
          prompt: 'Story: "Pip the squirrel drew chalk arrows along the oak branch so lost hikers could find the park trail before sunset." Who is the main character?',
          choices: ['The oak tree', 'Pip the squirrel', 'The park sign'], correctIndex: 1,
          hint: 'A character is the person or talking animal who takes action in the story.',
          explanation: 'Pip the squirrel is the character doing the actions and helping hikers.'
        },
        {
          id: 'ela-r11-05', kind: 'sequence', badge: 'Plot Sequence', focusWord: 'Order Events',
          prompt: 'Put the three events of "The Missing Map" in order from Beginning (1) to Middle (2) to Ending (3).',
          cards: [
            'Nora opens the club desk and sees the map is gone.',
            'She follows muddy boot prints past the garden shed.',
            'Nora finds the map tucked under the porch bench and brings it back.'
          ],
          hint: 'First a mystery appears, next clues are followed, and last the map is found.',
          explanation: 'Stories flow in order: problem discovered first, search in the middle, and solution at the end.'
        },
        {
          id: 'ela-r11-06', kind: 'sequence', badge: 'Plot Sequence', focusWord: 'Order Events',
          prompt: 'Order the three events of "The Rainy Kite Rescue" from Beginning (1) to Ending (3).',
          cards: [
            'Leo\'s red kite catches on a low pine branch in the park.',
            'Nora brings a long wooden reach-pole from the shed.',
            'Together they lift the kite free and fly it in the breeze.'
          ],
          hint: 'What had to happen before Nora fetched the reach-pole?',
          explanation: 'First the kite got stuck, next Nora brought the pole, and finally they freed and flew the kite.'
        },
        {
          id: 'ela-r11-07', kind: 'sequence', badge: 'Plot Sequence', focusWord: 'Order Events',
          prompt: 'Order the three events of "The Library Key Mystery" from Beginning (1) to Ending (3).',
          cards: [
            'The librarian notices the reading-room key is missing before story hour.',
            'Nora checks under the return cart and spots a silver glint.',
            'She hands back the key just in time to unlock story hour.'
          ],
          hint: 'Match the problem first, the clue search second, and the unlock last.',
          explanation: 'First the key is missed, next Nora spots it under the cart, and last story hour opens.'
        },
        {
          id: 'ela-r11-08', kind: 'choice', badge: 'Setting Change', focusWord: 'When & Where',
          prompt: 'Story: "At dusk, fireflies blinked above the quiet meadow while Nora wrote her final note." Which detail tells WHEN the scene happens?',
          choices: ['At dusk', 'Above the quiet meadow', 'Wrote her final note'], correctIndex: 0,
          hint: 'Look for the time-of-day words in the sentence.',
          explanation: '"At dusk" tells when the event happens; "the quiet meadow" tells where.'
        },
        {
          id: 'ela-r11-09', kind: 'sequence', badge: 'Plot Sequence', focusWord: 'Order Events',
          prompt: 'Order the three events of "The Lost Puppy Tag" from Beginning (1) to Ending (3).',
          cards: [
            'Nora finds a friendly puppy wearing no collar near the bakery.',
            'She checks the neighborhood lost-pet board and calls the owner.',
            'The puppy\'s owner arrives with a fresh tag and thanks the club.'
          ],
          hint: 'First Nora finds the puppy, then she searches for clues, and last the owner arrives.',
          explanation: 'Finding the puppy starts the problem; checking the board is the middle; the reunion is the ending.'
        },
        {
          id: 'ela-r11-10', kind: 'choice', badge: 'Story Elements', focusWord: 'Characters vs Setting',
          prompt: 'Story: "In a cozy kitchen before breakfast, Sam and Nora mixed pancake batter for Dad." Which pair names ONLY the characters?',
          choices: ['Cozy kitchen and before breakfast', 'Sam, Nora, and Dad', 'Pancake batter and kitchen'], correctIndex: 1,
          hint: 'Characters are the people in the story, not the room or food.',
          explanation: 'Sam, Nora, and Dad are the characters; the cozy kitchen before breakfast is the setting.'
        }
      ]
    }
  ]
};
