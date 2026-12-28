/* Harbor Time-Chronicle: History Expedition — Grade 2 Social Studies Data (FL Standards) */
window.HISTORY_TIME_CHRONICLE_DATA = {
  gameId: 'history-time-chronicle',
  title: 'Harbor Time-Chronicle: History Expedition',
  grade: 2,
  subject: 'History & Social Studies',
  guideName: 'Samuel',
  mapTitle: 'Map 3 · Harbor Chronology',
  themeAssets: {
    backdrop: '../../themes/colonial-times/v1/backdrop.webp',
    guideIdle: '../../themes/colonial-times/v1/guide-idle.png',
    guideEncourage: '../../themes/colonial-times/v1/guide-encourage.png',
    guideCelebrate: '../../themes/colonial-times/v1/guide-celebrate.png',
    badge: '../../themes/colonial-times/v1/badge.svg'
  },
  chapters: [
    {
      id: 'ss-sources-time',
      code: 'SS.2.A.3.1 · SS.2.A.1.1',
      shortLabel: 'Sources & Time',
      title: 'Time Words & Primary vs. Secondary Sources',
      goal: 'Use time-sequence words and tell firsthand primary sources from secondary sources.',
      items: [
        {
          id: 'ss-a11-01', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'Samuel opens a sea chest and finds a handwritten diary written in 1898 by a girl sailing across the ocean. What kind of source is it?',
          choices: ['Primary source (firsthand account)', 'Secondary source (written later)', 'A fictional comic'], correctIndex: 0,
          hint: 'Was the diary written by someone who actually lived through the voyage?',
          explanation: 'A diary written by someone who was actually there is a primary source.'
        },
        {
          id: 'ss-a11-02', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'A Grade 2 history textbook printed in 2026 explains how ships sailed into New York Harbor in the 1890s. What kind of source is the textbook?',
          choices: ['Primary source', 'Secondary source', 'An original ship ticket'], correctIndex: 1,
          hint: 'Did the textbook writer live in the 1890s, or study older records to summarize them later?',
          explanation: 'Textbooks, encyclopedias, and modern summaries written later are secondary sources.'
        },
        {
          id: 'ss-a11-03', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'At the harbor museum, you look at a real photograph snapped in 1905 showing families stepping onto Ellis Island. What kind of source is this photo?',
          choices: ['Primary source', 'Secondary source', 'A modern movie poster'], correctIndex: 0,
          hint: 'Photographs taken at the time an event happened capture the event firsthand.',
          explanation: 'An original photograph taken when the event happened is a primary source.'
        },
        {
          id: 'ss-a11-04', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'An author living today writes a biography book about George Washington after reading his old letters. What kind of source is the new biography?',
          choices: ['Primary source', 'Secondary source', 'An artifact from 1776'], correctIndex: 1,
          hint: 'Notice the author is writing today using other people\'s letters from long ago.',
          explanation: 'A biography written later from older records is a secondary source; the letters themselves are primary sources.'
        },
        {
          id: 'ss-a11-05', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'A museum records a spoken interview with a grandparent telling about her own arrival in America in 1952. What is her spoken story?',
          choices: ['Primary source (oral history)', 'Secondary source', 'A calendar'], correctIndex: 0,
          hint: 'She is telling about an experience she lived through herself.',
          explanation: 'An eyewitness interview or oral history from someone who lived through an event is a primary source.'
        },
        {
          id: 'ss-a11-06', kind: 'choice', badge: 'Historical Sources', focusSkill: 'Source Check',
          prompt: 'Which item in a library is a SECONDARY source about colonial towns?',
          choices: ['A 1740 town map drawn by a settler', 'A wooden lantern from a 1750 workshop', 'A 2025 encyclopedia article about colonial life'], correctIndex: 2,
          hint: 'Look for the item created long after colonial times to explain what happened.',
          explanation: 'The 2025 encyclopedia article summarizes history later, making it a secondary source.'
        },
        {
          id: 'ss-a31-07', kind: 'choice', badge: 'Time Words', focusSkill: 'Time Units',
          prompt: 'Samuel marks ten years on the harbor chart. What time word means a period of 10 years?',
          choices: ['A decade', 'A century', 'A week'], correctIndex: 0,
          hint: 'Think of the prefix "dec-" like ten.',
          explanation: 'One decade equals 10 years.'
        },
        {
          id: 'ss-a31-08', kind: 'choice', badge: 'Time Words', focusSkill: 'Time Units',
          prompt: 'The old lighthouse has stood on the harbor point for 100 years! What time word means 100 years?',
          choices: ['A decade', 'A century', 'A season'], correctIndex: 1,
          hint: 'Think of "cent" like 100 cents in a dollar.',
          explanation: 'One century equals 100 years.'
        },
        {
          id: 'ss-a31-09', kind: 'choice', badge: 'Time Words', focusSkill: 'Time Clues',
          prompt: 'Read Samuel\'s log: "Next year, our town will plant ten new harbor oak trees." Which time word describes "next year"?',
          choices: ['The past', 'The present', 'The future'], correctIndex: 2,
          hint: 'Has next year happened yet, or is it still ahead?',
          explanation: 'Events that have not happened yet belong to the future.'
        },
        {
          id: 'ss-a31-10', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Order Events',
          prompt: 'Order these lengths of time from shortest (1) to longest (3).',
          cards: ['1 Year (12 months)', '1 Decade (10 years)', '1 Century (100 years)'],
          hint: 'Compare 1 year, 10 years, and 100 years.',
          explanation: 'A year is 1 year, a decade is 10 years, and a century is 100 years.'
        },
        {
          id: 'ss-a31-11', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Order Events',
          prompt: 'Arrange Samuel\'s three harbor log entries in chronological order from Earliest (1) to Most Recent (3).',
          cards: [
            '1750: Wooden sailboats unloaded crates at the timber pier.',
            'Today: Visitors read signs at the restored harbor pier.',
            '2050: Grandchildren will celebrate the pier\'s 300th birthday.'
          ],
          hint: 'Start in 1750, put Today in the middle, and put 2050 last.',
          explanation: 'Timelines move forward in order: Past (1750) → Present (Today) → Future (2050).'
        },
        {
          id: 'ss-a31-12', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Order Events',
          prompt: 'Put these three daily time words in order from Earliest (1) to Latest (3).',
          cards: [
            'Yesterday (the day behind us)',
            'Today (the day happening now)',
            'Tomorrow (the day ahead)'
          ],
          hint: 'Start with the day behind us and end with the day ahead.',
          explanation: 'Yesterday comes first (past), then Today (present), then Tomorrow (future).'
        }
      ]
    },
    {
      id: 'ss-colonial-daily-life',
      code: 'SS.2.A.2.4',
      shortLabel: 'Colonial Life',
      title: 'Colonial Daily Life: Then and Now',
      goal: 'Explore how daily lighting, travel, schools, food, and tools changed from Colonial America to today.',
      items: [
        {
          id: 'ss-a24-01', kind: 'choice', badge: 'Colonial Lighting', focusSkill: 'Home Life Then & Now',
          prompt: 'In Colonial America, families had no electric wall switches. How did they light a dark room after sunset?',
          choices: ['With beeswax candles, tallow candles, or oil lamps', 'With solar LED flashlights', 'With ceiling fluorescent tubes'], correctIndex: 0,
          hint: 'Think about what burned with a small flame before electricity.',
          explanation: 'Colonial homes used candles, fireplace light, and oil lamps before electric lights were invented.'
        },
        {
          id: 'ss-a24-02', kind: 'choice', badge: 'Colonial Food Storage', focusSkill: 'Keeping Food Fresh',
          prompt: 'Before electric refrigerators existed, how did colonial families keep meat, fish, and vegetables from spoiling?',
          choices: ['By salting, drying, smoking, or storing in cool root cellars', 'By plugging in a freezer in the kitchen', 'By ordering daily groceries by phone'], correctIndex: 0,
          hint: 'Salt, drying in air, and cool underground cellars slowed spoilage.',
          explanation: 'Colonial families salted, dried, pickled, or smoked foods and used cool underground root cellars.'
        },
        {
          id: 'ss-a24-03', kind: 'choice', badge: 'Colonial Travel', focusSkill: 'Transportation Change',
          prompt: 'How did travelers cross the ocean from Europe to Colonial America in the 1700s?',
          choices: ['In wooden sailing ships powered by wind', 'On high-speed airplanes', 'On diesel highway buses'], correctIndex: 0,
          hint: 'Tall masts and cloth sails caught ocean winds.',
          explanation: 'Ocean crossings in the 1700s took weeks or months aboard wind-powered wooden sailing ships.'
        },
        {
          id: 'ss-a24-04', kind: 'choice', badge: 'Colonial Messages', focusSkill: 'Communication Change',
          prompt: 'How did a letter travel from Boston to Williamsburg in Colonial times?',
          choices: ['Carried by riders on horseback and stagecoaches over days or weeks', 'Sent instantly as a text message', 'Delivered by cargo jet overnight'], correctIndex: 0,
          hint: 'Without phones or engines, mail traveled as fast as horses and boats.',
          explanation: 'Colonial post riders carried letters on horseback along dirt roads, taking days or weeks.'
        },
        {
          id: 'ss-a24-05', kind: 'choice', badge: 'Colonial Schools', focusSkill: 'Learning Tools',
          prompt: 'Many colonial children practiced their ABCs using a wooden paddle board covered with a thin sheet of horn. What was it called?',
          choices: ['A hornbook', 'A laptop tablet', 'A smartboard'], correctIndex: 0,
          hint: 'Its name combines the clear horn sheet and the word book!',
          explanation: 'A hornbook protected a printed alphabet and reading sheet on a wooden paddle.'
        },
        {
          id: 'ss-a24-06', kind: 'choice', badge: 'Colonial Clothing', focusSkill: 'Making Cloth',
          prompt: 'How was much of the cloth for everyday colonial shirts and aprons made?',
          choices: ['Spun into thread on spinning wheels and woven on hand looms', 'Ordered online and shipped by truck', 'Printed by a 3D factory robot'], correctIndex: 0,
          hint: 'Families turned wool and flax fibers into yarn and cloth at home or local weavers.',
          explanation: 'Colonial families often spun yarn and wove wool or linen cloth by hand before modern factories.'
        },
        {
          id: 'ss-a24-07', kind: 'choice', badge: 'Water & Chores', focusSkill: 'Daily Chores',
          prompt: 'Where did many colonial townspeople get fresh water for cooking and washing?',
          choices: ['By hauling buckets from a town well, spring, or stream', 'By turning a metal kitchen faucet', 'From an electric ice maker'], correctIndex: 0,
          hint: 'Indoor pipes and electric pumps were not in colonial homes.',
          explanation: 'Without indoor plumbing, families carried heavy buckets of water from wells or springs.'
        },
        {
          id: 'ss-a24-08', kind: 'choice', badge: 'Then & Now', focusSkill: 'What Stayed Similar',
          prompt: 'Even though tools changed a lot since Colonial times, what do families STILL share today?',
          choices: ['Working together, sharing meals, learning, and caring for neighbors', 'Using quill pens for every school lesson', 'Traveling only by wooden wagon'], correctIndex: 0,
          hint: 'Think about family and community values that stay important in every era.',
          explanation: 'Tools and machines change over time, while families still learn, work, eat together, and help neighbors.'
        },
        {
          id: 'ss-a24-09', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Lighting Through Time',
          prompt: 'Order how home and street lighting changed from Earliest (1) to Most Recent (3).',
          cards: [
            '1700s: Beeswax candles and fireplace light',
            '1800s: Gas streetlamps and kerosene lamps',
            'Today: Electric LED bulbs at the flip of a switch'
          ],
          hint: 'Candles came before gas lamps, and electric LEDs are used today.',
          explanation: 'Lighting progressed from candles to gas/kerosene lamps to modern electric LEDs.'
        },
        {
          id: 'ss-a24-10', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Travel Through Time',
          prompt: 'Order how crossing the ocean changed from Earliest (1) to Most Recent (3).',
          cards: [
            '1700s: Wooden sailing ships powered by wind',
            'Late 1800s: Coal-powered steamships crossing on schedules',
            'Today: Jet airplanes crossing the ocean in hours'
          ],
          hint: 'Wind sails came first, then steam engines, then jet airplanes.',
          explanation: 'Ocean travel moved from wooden sailing ships to steamships to modern jet airplanes.'
        },
        {
          id: 'ss-a24-11', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Writing Tools',
          prompt: 'Order how people wrote and typed messages from Earliest (1) to Most Recent (3).',
          cards: [
            'Colonial Times: Feather quill pen dipped in ink on paper',
            '1900s: Mechanical typewriter pressing keys onto paper',
            'Today: Computers and tablets sending digital messages'
          ],
          hint: 'Quill pens came before mechanical typewriters and modern computers.',
          explanation: 'Writing tools evolved from ink quills to typewriters to today\'s computers and tablets.'
        },
        {
          id: 'ss-a24-12', kind: 'sequence', badge: 'Timeline Builder', focusSkill: 'Messages Across Distance',
          prompt: 'Order how news traveled between towns from Earliest (1) to Most Recent (3).',
          cards: [
            '1700s: Horseback post rider carrying paper letters',
            '1840s: Telegraph tapping coded pulses along wires',
            'Today: Instant video calls and messages over the internet'
          ],
          hint: 'Horses came before telegraph wires, and the internet came last.',
          explanation: 'Long-distance messages sped up from horseback riders to telegraphs to instant digital calls.'
        }
      ]
    },
    {
      id: 'ss-immigration-ellis',
      code: 'SS.2.A.2.5 · SS.2.A.2.6',
      shortLabel: 'Ellis Island',
      title: 'Why People Came, Ellis Island & Statue of Liberty',
      goal: 'Understand why people came to the U.S. and the role of Ellis Island and the Statue of Liberty (1892–1954).',
      items: [
        {
          id: 'ss-a26-01', kind: 'choice', badge: 'New York Harbor', focusSkill: 'Ellis Island Dates',
          prompt: 'From what years did Ellis Island serve as the main federal immigration inspection station in New York Harbor?',
          choices: ['1892 to 1954', '1492 to 1520', '2001 to 2020'], correctIndex: 0,
          hint: 'It opened in the 1890s and closed in the mid-1950s.',
          explanation: 'Ellis Island welcomed and inspected millions of newcomers from 1892 to 1954.'
        },
        {
          id: 'ss-a26-02', kind: 'choice', badge: 'Harbor Landmark', focusSkill: 'Statue of Liberty Gift',
          prompt: 'Which country gave the Statue of Liberty to the United States as a symbol of friendship and freedom?',
          choices: ['France', 'Spain', 'Japan'], correctIndex: 0,
          hint: 'French sculptor Frédéric Auguste Bartholdi designed Lady Liberty.',
          explanation: 'The people of France gifted the Statue of Liberty, dedicated in New York Harbor in 1886.'
        },
        {
          id: 'ss-a25-03', kind: 'choice', badge: 'Why People Came', focusSkill: 'Reasons for Immigration',
          prompt: 'Why did many families pack their trunks and move to the United States?',
          choices: ['For jobs, safety, freedom, and to reunite with family', 'Because no other country had oceans', 'To avoid ever eating bread'], correctIndex: 0,
          hint: 'Think about hopes for work, fairness, safety, and loved ones.',
          explanation: 'People came to find work and opportunity, seek safety or freedom, and join relatives.'
        },
        {
          id: 'ss-a26-04', kind: 'choice', badge: 'Arrival Experience', focusSkill: 'Statue of Liberty Symbol',
          prompt: 'When steamships sailed into New York Harbor, passengers crowded the deck to cheer at the Statue of Liberty. What did she represent to them?',
          choices: ['Hope, freedom, and a welcome to a new home', 'A warning to turn ships around', 'A train station ticket booth'], correctIndex: 0,
          hint: 'Notice the torch held high above the harbor.',
          explanation: 'Lady Liberty\'s torch stood as a beacon of hope, freedom, and welcome.'
        },
        {
          id: 'ss-a26-05', kind: 'choice', badge: 'Ellis Island Steps', focusSkill: 'The Great Hall',
          prompt: 'Inside Ellis Island\'s Great Hall, what did inspectors and doctors check before newcomers boarded ferries to the city?',
          choices: ['Passenger names, papers, health, and where they planned to stay or work', 'How fast passengers could swim across the bay', 'Whether everyone wore matching hats'], correctIndex: 0,
          hint: 'Inspectors checked ship lists, basic health, and travel plans.',
          explanation: 'Inspectors checked passenger ship manifests, health, and plans for meeting family or finding work.'
        },
        {
          id: 'ss-a25-06', kind: 'choice', badge: 'Then & Today', focusSkill: 'Continuing Story',
          prompt: 'After Ellis Island closed in 1954, did immigration to the United States stop or continue?',
          choices: ['It continued—people still arrive by plane, boat, and land today', 'It stopped forever in 1954', 'Only horses could enter after 1954'], correctIndex: 0,
          hint: 'Think about classmates, neighbors, and families moving from other countries today.',
          explanation: 'Ellis Island closed in 1954, but immigration to the United States continues today.'
        },
        {
          id: 'ss-a25-07', kind: 'choice', badge: 'Community Gifts', focusSkill: 'Cultural Contributions',
          prompt: 'How do immigrants enrich American towns and cities?',
          choices: ['Through foods, music, languages, businesses, inventions, and community service', 'By erasing every recipe and tradition', 'By closing all neighborhood shops'], correctIndex: 0,
          hint: 'Think about music, bakery recipes, science, and neighborhood helpers.',
          explanation: 'Newcomers share diverse foods, music, languages, skills, businesses, and civic service.'
        },
        {
          id: 'ss-a26-08', kind: 'choice', badge: 'Ellis Island Today', focusSkill: 'Preserving History',
          prompt: 'What is Ellis Island used for today?',
          choices: ['A national museum where families explore immigration history and records', 'A coal mining quarry', 'A rocket launchpad'], correctIndex: 0,
          hint: 'Visitors take ferries there to see the Great Hall and family arrival logs.',
          explanation: 'Today Ellis Island is a museum preserving the stories and records of millions of immigrants.'
        },
        {
          id: 'ss-a26-09', kind: 'sequence', badge: 'Harbor Timeline', focusSkill: 'Key Harbor Milestones',
          prompt: 'Order these New York Harbor milestones from Earliest (1) to Most Recent (3).',
          cards: [
            '1886: The Statue of Liberty is dedicated in New York Harbor.',
            '1892: Ellis Island opens as a federal immigration station.',
            '1954: Ellis Island closes and later becomes a museum.'
          ],
          hint: 'Compare the years 1886, 1892, and 1954.',
          explanation: 'The Statue of Liberty came first (1886), Ellis Island opened in 1892, and it closed in 1954.'
        },
        {
          id: 'ss-a26-10', kind: 'sequence', badge: 'Voyage Sequence', focusSkill: 'Arrival Journey',
          prompt: 'Put a newcomer\'s 1900 arrival journey in order from Start (1) to Finish (3).',
          cards: [
            'Pack a trunk and board a steamship across the ocean.',
            'Sail past the Statue of Liberty into New York Harbor.',
            'Complete inspection at Ellis Island and take the ferry to meet family.'
          ],
          hint: 'First cross the ocean, then enter the harbor, then pass inspection.',
          explanation: 'Travelers crossed by ship, sighted Lady Liberty in the harbor, and completed inspection at Ellis Island.'
        },
        {
          id: 'ss-a25-11', kind: 'sequence', badge: 'American Eras', focusSkill: 'Long-Term Timeline',
          prompt: 'Order these chapters of U.S. history from Earliest (1) to Most Recent (3).',
          cards: [
            '1700s: Colonial towns and harbors grow along the coast.',
            '1892–1954: Millions of newcomers pass through Ellis Island.',
            'Today: Newcomers still arrive and enrich communities nationwide.'
          ],
          hint: 'Start in the 1700s, put 1892–1954 in the middle, and Today last.',
          explanation: 'Colonial towns (1700s) came before the Ellis Island era (1892–1954) and modern immigration today.'
        },
        {
          id: 'ss-a25-12', kind: 'choice', badge: 'Why People Came', focusSkill: 'Push & Pull Reasons',
          prompt: 'Suppose a family leaves a place where crops failed and moves to a town with steady factory jobs. Which word best describes the steady jobs?',
          choices: ['An opportunity (pull reason) drawing them to a new home', 'A primary source diary', 'A century timeline'], correctIndex: 0,
          hint: 'Steady jobs and safety attract people toward a new community.',
          explanation: 'Hopes for steady jobs, education, and safety are opportunities that draw newcomers to a new home.'
        }
      ]
    }
  ]
};
