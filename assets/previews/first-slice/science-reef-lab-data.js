/* Coral Reef Lab: Matter & Force Explorer — Grade 2 Science Data (FL Standards) */
window.SCIENCE_REEF_LAB_DATA = {
  gameId: 'science-reef-lab',
  title: 'Coral Reef Lab: Matter & Force Explorer',
  grade: 2,
  subject: 'Science',
  guideName: 'Marina',
  mapTitle: 'Map 3 · Coral Reef Lab',
  themeAssets: {
    backdrop: '../../themes/ocean-explorers/v1/backdrop.webp',
    guideIdle: '../../themes/ocean-explorers/v1/guide-idle.png',
    guideEncourage: '../../themes/ocean-explorers/v1/guide-encourage.png',
    guideCelebrate: '../../themes/ocean-explorers/v1/guide-celebrate.png',
    badge: '../../themes/ocean-explorers/v1/badge.svg'
  },
  chapters: [
    {
      id: 'sc-observe',
      code: 'SC.2.N.1.5 · SC.2.N.1.3 · SC.2.N.1.4',
      shortLabel: 'Observe & Test',
      title: 'Observation, Evidence & Repeated Tests',
      goal: 'Distinguish direct observations from guesses, use evidence, and check repeated tests.',
      items: [
        {
          id: 'sc-n15-01',
          kind: 'choice',
          badge: 'Observe vs. Infer',
          focusSkill: 'Direct Observation',
          prompt: 'Marina looks into the reef tank and sees three bubbles rising from a clam shell. Which statement is a DIRECT observation?',
          choices: ['Three bubbles are rising from the clam shell', 'The clam must be singing a happy song', 'A crab put the bubbles there yesterday'],
          correctIndex: 0,
          hint: 'Pick only what you can see or measure right now with your senses.',
          explanation: 'Seeing three bubbles rise is a direct observation; guessing why is an inference.'
        },
        {
          id: 'sc-n15-02',
          kind: 'choice',
          badge: 'Observe vs. Infer',
          focusSkill: 'Inference',
          prompt: 'You feel a damp rock on the reef deck and see dark puddles nearby, so you say, "A wave splashed over the rail!" That sentence is:',
          choices: ['An inference explaining what happened', 'A ruler measurement', 'A magnet test'],
          correctIndex: 0,
          hint: 'You felt the damp rock and saw puddles, then reasoned out what caused them.',
          explanation: 'Using clues to explain what happened when you did not see the wave splash is an inference.'
        },
        {
          id: 'sc-n13-03',
          kind: 'choice',
          badge: 'Evidence Check',
          focusSkill: 'How Do You Know?',
          prompt: 'Marina asks, "How do you know this coral rock is heavier than that sponge?" What is the best scientific answer?',
          choices: ['We measured both on a balance scale and recorded their weights', 'Blue rocks always look heavier in pictures', 'I guessed because the rock is shiny'],
          correctIndex: 0,
          hint: 'Scientists back up ideas with real measurements and observations.',
          explanation: 'Measurements from a balance scale give direct evidence to support a scientific claim.'
        },
        {
          id: 'sc-n14-04',
          kind: 'choice',
          badge: 'Repeated Tests',
          focusSkill: 'Why Repeat?',
          prompt: 'Two students measure how far a shell slides across a smooth tray using the same ramp three times. If the test is fair, what should happen?',
          choices: ['Repeated tests should give closely matching results', 'Every test should give a completely random number', 'You should change the ramp height each time without telling anyone'],
          correctIndex: 0,
          hint: 'When you keep the test fair and repeat the exact steps, results should agree.',
          explanation: 'Repeating a fair investigation under the same conditions should produce results that agree.'
        },
        {
          id: 'sc-n14-05',
          kind: 'choice',
          badge: 'Fair Investigation',
          focusSkill: 'Compare Observations',
          prompt: 'Marina tests whether fresh water or salt water freezes faster, but uses a huge cup of salt water and a tiny drop of fresh water. Why is that unfair?',
          choices: ['The two cups do not hold the same amount of water', 'Salt water is blue in the ocean', 'Ice is cold to touch'],
          correctIndex: 0,
          hint: 'To compare fairly, only one thing (salt vs. fresh) should differ.',
          explanation: 'Using different amounts changes two variables at once; a fair test keeps the water amounts equal.'
        },
        {
          id: 'sc-n15-06',
          kind: 'choice',
          badge: 'Using Tools',
          focusSkill: 'Thermometer',
          prompt: 'Which tool helps Marina accurately measure whether reef tank water warmed up in the sun?',
          choices: ['A thermometer', 'A hand lens', 'A tuning fork'],
          correctIndex: 0,
          hint: 'Think of the tool marked in degrees for temperature.',
          explanation: 'A thermometer measures temperature accurately rather than relying on hand guesses.'
        },
        {
          id: 'sc-n16-07',
          kind: 'choice',
          badge: 'Problem Solving',
          focusSkill: 'How Scientists Work',
          prompt: 'A sea turtle tag keeps slipping off a model shell. What is the BEST way Marina should solve the problem?',
          choices: ['Test safer strap shapes, observe what holds best, and record results', 'Stop observing and paint the shell gold', 'Throw away all data notes'],
          correctIndex: 0,
          hint: 'Scientists test ideas, observe carefully, and compare results.',
          explanation: 'Scientists solve problems by testing designs, observing results, and using evidence to improve.'
        },
        {
          id: 'sc-n13-08',
          kind: 'choice',
          badge: 'Evidence Check',
          focusSkill: 'Sinking vs Floating',
          prompt: 'Before dropping a wooden driftwood block into the test tank, Leo predicts it will float. What proves whether his prediction is right?',
          choices: ['Placing the wood in water and observing whether it floats or sinks', 'Asking a friend to vote', 'Checking the color of the wood'],
          correctIndex: 0,
          hint: 'Test the prediction directly in water!',
          explanation: 'Testing the block in water gives direct observation evidence to check the prediction.'
        },
        {
          id: 'sc-n14-09',
          kind: 'choice',
          badge: 'Repeated Tests',
          focusSkill: 'Checking Differences',
          prompt: 'Sam measured a starfish as 12 cm and Nia measured the same starfish as 14 cm. What should they do next?',
          choices: ['Measure the starfish again together from the zero mark of the ruler', 'Ignore both numbers', 'Pick the bigger number because it sounds better'],
          correctIndex: 0,
          hint: 'Check the tool alignment and measure again carefully.',
          explanation: 'When measurements disagree, scientists re-check how the ruler was lined up and repeat the test.'
        },
        {
          id: 'sc-n11-10',
          kind: 'sequence',
          badge: 'Science Steps',
          focusSkill: 'Investigation Order',
          prompt: 'Put Marina\'s reef investigation steps in order from Start (1) to Finish (3).',
          cards: [
            'Ask a question: Does a foil boat hold more shells than a flat foil sheet?',
            'Test & observe: Float both shapes in water and count shells carefully.',
            'Explain with evidence: Compare the recorded counts to answer the question.'
          ],
          hint: 'First ask the question, then test and record data, then explain.',
          explanation: 'Investigations start with a question, continue with testing and observations, and end with evidence-based answers.'
        },
        {
          id: 'sc-n14-11',
          kind: 'sequence',
          badge: 'Fair Test Order',
          focusSkill: 'Repeated Trials',
          prompt: 'Order how scientists confirm a bouncy-ball test from First (1) to Last (3).',
          cards: [
            'Drop the ball from the 50 cm mark and record the bounce height.',
            'Repeat the exact same 50 cm drop two more times.',
            'Check whether all three bounce heights closely agree.'
          ],
          hint: 'Measure once, repeat the same drop, then compare the set of measurements.',
          explanation: 'Running the same test multiple times and comparing results shows whether findings are reliable.'
        }
      ]
    },
    {
      id: 'sc-matter',
      code: 'SC.2.P.8.2 · SC.2.P.8.3 · SC.2.P.8.4',
      shortLabel: 'States of Matter',
      title: 'Solids, Liquids, Gases & Water States',
      goal: 'Identify solids, liquids, and gases by how their shape and volume behave.',
      items: [
        {
          id: 'sc-p82-01',
          kind: 'choice',
          badge: 'Solid Property',
          focusSkill: 'Definite Shape',
          prompt: 'Marina moves a solid brass diving weight from a round bowl into a square tray. What happens to the brass weight\'s shape?',
          choices: ['It keeps its own shape', 'It spreads flat to fill the square tray', 'It floats away as a gas'],
          correctIndex: 0,
          hint: 'Do solid blocks change shape just because you set them on a different tray?',
          explanation: 'A solid keeps its own shape and size unless a force bends or breaks it.'
        },
        {
          id: 'sc-p83-02',
          kind: 'choice',
          badge: 'Liquid Property',
          focusSkill: 'Takes Container Shape',
          prompt: 'You pour 1 cup of seawater from a tall narrow bottle into a wide flat pan. What changes?',
          choices: ['The water\'s shape changes to match the pan, while its volume stays 1 cup', 'The water turns into a hard rock', 'The water keeps a tall bottle shape standing in the pan'],
          correctIndex: 0,
          hint: 'Liquids flow to take the shape of their container, without changing how much water there is.',
          explanation: 'A liquid has a definite volume (1 cup) but flows to take the shape of whatever container holds it.'
        },
        {
          id: 'sc-p82-03',
          kind: 'choice',
          badge: 'Gas Property',
          focusSkill: 'Spreads to Fill',
          prompt: 'Inside a scuba tank or blown-up balloon, air spreads out to fill the whole space inside. What state of matter is air?',
          choices: ['Gas', 'Solid', 'Liquid'],
          correctIndex: 0,
          hint: 'This state has no fixed shape and spreads to fill its container.',
          explanation: 'Gases like air and water vapor have no fixed shape and spread out to fill available space.'
        },
        {
          id: 'sc-p84-04',
          kind: 'choice',
          badge: 'Water States',
          focusSkill: 'Solid Water',
          prompt: 'On a freezing morning, water in a bucket turns solid. What do we call water in its solid state?',
          choices: ['Ice', 'Steam', 'Mist'],
          correctIndex: 0,
          hint: 'Think of frozen cubes you put in a cold drink.',
          explanation: 'Ice is water in its solid state.'
        },
        {
          id: 'sc-p84-05',
          kind: 'choice',
          badge: 'Water States',
          focusSkill: 'Water Vapor',
          prompt: 'A shallow tide-pool puddle dries up in the warm afternoon sun. Where did the liquid water go?',
          choices: ['It changed into invisible water vapor (a gas) in the air', 'It turned into solid sand grains', 'It turned into metal'],
          correctIndex: 0,
          hint: 'Sunlight warms liquid water so it evaporates into the air as a gas.',
          explanation: 'Warming turns liquid water into water vapor, an invisible gas in the air.'
        },
        {
          id: 'sc-p82-06',
          kind: 'choice',
          badge: 'Classify Matter',
          focusSkill: 'Three States',
          prompt: 'Which list shows one SOLID, one LIQUID, and one GAS in that order?',
          choices: ['Seashell, ocean water, air in a bubble', 'Juice, milk, water', 'Pencil, rock, wooden block'],
          correctIndex: 0,
          hint: 'Look for three different states, not three liquids or three solids.',
          explanation: 'A seashell is solid, ocean water is liquid, and air inside a bubble is gas.'
        },
        {
          id: 'sc-p84-07',
          kind: 'choice',
          badge: 'Cooling Water',
          focusSkill: 'Condensation',
          prompt: 'Drops of liquid water form on the outside of an ice-cold glass on a warm reef boat. Where did those drops come from?',
          choices: ['Water vapor gas in the warm air cooled and turned into liquid drops', 'The glass melted', 'Ice pushed through solid glass walls'],
          correctIndex: 0,
          hint: 'Warm air holds invisible water vapor that cools when it touches the cold glass.',
          explanation: 'When water vapor gas touches a cold surface, it cools into liquid water droplets.'
        },
        {
          id: 'sc-p83-08',
          kind: 'choice',
          badge: 'Liquid Volume',
          focusSkill: 'Same Volume',
          prompt: 'Marina pours 200 mL of blue water from a short jar into a tall cylinder without spilling a drop. How much water is in the tall cylinder?',
          choices: ['Still 200 mL, just taller in shape', '400 mL because it looks taller', '0 mL because it changed shape'],
          correctIndex: 0,
          hint: 'Did any water get added or spilled?',
          explanation: 'Changing the container changes a liquid\'s shape, not its volume (amount).'
        },
        {
          id: 'sc-p84-09',
          kind: 'choice',
          badge: 'Melting',
          focusSkill: 'Warming Ice',
          prompt: 'An ice cube sits on a warm sunny rock. What change of state happens as it warms up?',
          choices: ['Solid ice melts into liquid water', 'Liquid water freezes into solid ice', 'Solid ice turns into dry sand'],
          correctIndex: 0,
          hint: 'Adding heat warms solid ice above freezing.',
          explanation: 'Warming causes solid ice to melt into liquid water.'
        },
        {
          id: 'sc-p82-10',
          kind: 'choice',
          badge: 'Compare Properties',
          focusSkill: 'Identify Liquid',
          prompt: 'Which clue proves a mystery sample inside a clear bottle is a LIQUID rather than a solid marble?',
          choices: ['It pours smoothly and flattens to match the bottle when tilted', 'It is shiny', 'It has weight'],
          correctIndex: 0,
          hint: 'Think about what happens when you tilt a liquid versus a solid marble.',
          explanation: 'Both solids and liquids have weight, but liquids flow and change shape to match the container.'
        },
        {
          id: 'sc-p84-11',
          kind: 'sequence',
          badge: 'Heating Sequence',
          focusSkill: 'Ice → Water → Vapor',
          prompt: 'Order water\'s three states as heat is ADDED from Coldest (1) to Warmest (3).',
          cards: [
            'Solid ice cube (keeps its own cube shape)',
            'Liquid water (flows and pours into a cup)',
            'Water vapor gas (spreads unseen into warm air)'
          ],
          hint: 'Start frozen, then melt to liquid, then warm into gas.',
          explanation: 'Adding heat warms water from solid ice to liquid water to gaseous water vapor.'
        },
        {
          id: 'sc-p84-12',
          kind: 'sequence',
          badge: 'Cooling Sequence',
          focusSkill: 'Vapor → Water → Ice',
          prompt: 'Order what happens as water COOLS step by step from Start (1) to End (3).',
          cards: [
            'Warm water vapor gas floats in the air.',
            'Cooling turns the vapor into liquid water drops.',
            'Freezing turns the liquid water into solid ice.'
          ],
          hint: 'Start as warm gas, cool to liquid, then freeze solid.',
          explanation: 'Cooling changes water from gas (vapor) to liquid drops, and freezing turns liquid into solid ice.'
        }
      ]
    },
    {
      id: 'sc-forces-earth',
      code: 'SC.2.P.13.1 · SC.2.P.13.2 · SC.2.P.13.3 · SC.2.E.6.2',
      shortLabel: 'Forces & Earth',
      title: 'Pushes, Pulls, Gravity, Magnets & Soil',
      goal: 'Explore how pushes, pulls, gravity, and magnets move objects and how rock forms soil.',
      items: [
        {
          id: 'sc-p133-01',
          kind: 'choice',
          badge: 'Gravity',
          focusSkill: 'Pulled Toward Ground',
          prompt: 'Marina drops a waterproof notebook over the edge of the deck. Why does it fall downward toward the ground?',
          choices: ['Gravity pulls objects toward the ground', 'Air magnets blow things down', 'Notebooks always point south'],
          correctIndex: 0,
          hint: 'Think of the invisible pull Earth exerts on all objects.',
          explanation: 'Earth\'s gravity pulls objects downward toward the ground unless something holds them up.'
        },
        {
          id: 'sc-p132-02',
          kind: 'choice',
          badge: 'Magnets',
          focusSkill: 'Move Without Touching',
          prompt: 'Marina slides a strong magnet under a cardboard sheet and a steel paper clip glides across the top! What does this show?',
          choices: ['Magnets can pull certain metals without touching them', 'Cardboard makes steel grow', 'Paper clips run on batteries'],
          correctIndex: 0,
          hint: 'Did the magnet have to touch the paper clip directly?',
          explanation: 'Magnetic force can act through thin materials like paper or cardboard without touching.'
        },
        {
          id: 'sc-p132-03',
          kind: 'choice',
          badge: 'Magnet Test',
          focusSkill: 'Magnetic Materials',
          prompt: 'Which object on the lab table will a bar magnet attract and pull toward itself?',
          choices: ['An iron or steel bolt', 'A wooden ruler', 'A plastic beach shell'],
          correctIndex: 0,
          hint: 'Magnets attract metals containing iron or steel, not wood or plastic.',
          explanation: 'Magnets pull objects made of iron or steel, while wood and plastic are not attracted.'
        },
        {
          id: 'sc-p131-04',
          kind: 'choice',
          badge: 'Pushes & Pulls',
          focusSkill: 'Push vs. Pull',
          prompt: 'You tug a rope to haul a supply basket up onto the reef pier. Is your force a push or a pull?',
          choices: ['A pull (moving something toward you)', 'A push (moving something away)', 'No force at all'],
          correctIndex: 0,
          hint: 'When you haul on a rope, does the basket move toward you or away from you?',
          explanation: 'Tugging a rope brings the basket toward you, which is a pull.'
        },
        {
          id: 'sc-p134-05',
          kind: 'choice',
          badge: 'Strength of Force',
          focusSkill: 'Greater Force',
          prompt: 'Leo gives a toy sub a gentle tap and it glides 20 cm. Then he gives the SAME toy sub a strong push. What happens?',
          choices: ['It moves faster and travels farther across the floor', 'It stops before moving 1 cm', 'It shrinks in size'],
          correctIndex: 0,
          hint: 'A stronger force produces a greater change in motion.',
          explanation: 'The greater the force on an object, the greater the change in its motion.'
        },
        {
          id: 'sc-e61-06',
          kind: 'choice',
          badge: 'Earth Materials',
          focusSkill: 'Earth Is Rock',
          prompt: 'Underneath sandy beaches, grassy parks, and deep oceans, what solid material makes up Earth\'s outer crust?',
          choices: ['Rock', 'Plastic foam', 'Solid ice cream'],
          correctIndex: 0,
          hint: 'Even where sand or soil covers the top, what is underneath everywhere on Earth?',
          explanation: 'Earth is made of rock—found as mountains, pebbles, ocean floors, and bedrock under soil.'
        },
        {
          id: 'sc-e63-07',
          kind: 'choice',
          badge: 'Soil Types',
          focusSkill: 'Sandy vs. Clay Soil',
          prompt: 'Marina pours water through coarse sandy beach soil and fine dark garden soil. Which holds MORE water for plant roots?',
          choices: ['Dark garden soil with humus and fine bits', 'Coarse loose pebbles only', 'Dry glass marbles'],
          correctIndex: 0,
          hint: 'Big gaps between sand grains let water drain straight through quickly.',
          explanation: 'Soils with fine particles and decaying plant matter (humus) hold more water than coarse sand.'
        },
        {
          id: 'sc-p101-08',
          kind: 'choice',
          badge: 'Using Energy',
          focusSkill: 'Energy at Home',
          prompt: 'Which example shows people using electrical energy on the research boat?',
          choices: ['Running a lamp and refrigerator in the cabin', 'Letting a rock sit still on the ground', 'Looking at a paper map in daylight'],
          correctIndex: 0,
          hint: 'Look for appliances powered by electricity to give light or cooling.',
          explanation: 'People use energy every day for lighting, cooling food, heating, and moving vehicles.'
        },
        {
          id: 'sc-e62-09',
          kind: 'sequence',
          badge: 'Earth Processes',
          focusSkill: 'How Soil Forms',
          prompt: 'Order how soil slowly forms on Earth from Earliest (1) to Last (3).',
          cards: [
            'Solid rock is weathered by wind, water, and ice into small grains.',
            'Dead leaves and plant pieces decay and mix with the rock bits.',
            'Rich soil forms that can hold water and help new plants grow.'
          ],
          hint: 'First big rock breaks down, then organic plant bits mix in, forming soil.',
          explanation: 'Soil forms over time from weathered rock bits mixed with decaying plant and animal matter.'
        },
        {
          id: 'sc-p134-10',
          kind: 'sequence',
          badge: 'Force Order',
          focusSkill: 'Compare Push Forces',
          prompt: 'Order these three pushes on the same toy boat from Shortest glide (1) to Longest glide (3).',
          cards: [
            'A tiny finger tap',
            'A medium steady push',
            'A strong two-handed launch push'
          ],
          hint: 'Smaller force gives less motion; bigger force gives more motion.',
          explanation: 'Increasing force increases how fast and how far the same object moves.'
        },
        {
          id: 'sc-p133-11',
          kind: 'choice',
          badge: 'Gravity & Support',
          focusSkill: 'Why Things Stay Up',
          prompt: 'If gravity pulls Marina\'s seashell toward the ground, why does the seashell stay on the lab table instead of falling to the floor?',
          choices: ['The solid table pushes back up and holds the seashell in place', 'Gravity turns off indoors', 'The seashell has zero weight'],
          correctIndex: 0,
          hint: 'Gravity still pulls down—what is blocking the fall?',
          explanation: 'Gravity still pulls down on the seashell, and the sturdy table supports it from below.'
        }
      ]
    }
  ]
};
