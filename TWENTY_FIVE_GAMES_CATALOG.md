# GEK Education — The 25 Reusable Lesson Game Styles (Fast Arcade/Action + Slow Board/Card)

Prepared: 2026-12-01 | Author: `antigravity-assets-gek1` (Creative Artist)
Inspired by top browser mechanics across CrazyGames (`Arcade`, `Action`, `Board`, and `Card`) and aligned to `NEW_PLAN.md`

> **Design Balance — Fast Thrills + Slow Strategy (`NEW_PLAN.md` Library of 25 Games):**
> Instead of only fast twitch games, the 25-game Phaser library splits deliberately into **two equal halves**:
> - **13 Fast Arcade & Action/Defense Games** (inspired by `/c/arcade` & `/c/action` — *every one includes a 1-click Turn-Based Calm Mode*).
> - **12 Naturally Slow, Thoughtful Board & Card Games** (inspired by `/c/board` & `/c/card` — *cozy, untimed, turn-based by nature for deep thinking and strategy*).
>
> **Universal Guardrails Across All 25 Games:**
> - **Zero violence, zero blood, zero zombies, zero gambling, and zero shooting people, monsters, or villains.** Targets, tiles, and cards are numbers, shapes, colors, words, and friendly gadgets.
> - **Every answer/play is graded and saved by the server** (including wrong plays and retries).
> - **Wrong plays cost something inside the current round/turn** (e.g., losing a round shield pip, forfeiting a column drop, or letting an orb slip past), **never** taking away already-earned track, vehicles, or stars.
> - **A complete worksheet lesson for every lesson:** printable by the parent at any time or completable on the device, sharing the game’s world and learning actions while teaching enough to follow the curriculum without games; separate parent teaching notes and answer key.
> - **100% K–5 Reusable:** All 25 engines take their standards, values, word lists, and world art skin (`superheroes`, `monsters`, `dinosaurs`, etc.) as data.

---

## Worksheet companion for every lesson — parent requirement, December 1

**AG creates all worksheets**: complete lesson content, print layout, on-device interaction design
and separate parent teaching notes/answer key. Claude implements the app support and Codex reviews.

Each lesson using these styles needs its own matching worksheet in **both print and on-device
formats**, rather than one generic worksheet for an entire style. Carry the game's theme and
problem-solving actions into learning the child recognizes after playing. Also teach the full
lesson independently: a goal, explanation, worked examples, guided practice, independent tasks
and application. Families can follow the same curriculum with worksheets alone. Fast and calm
modes share the same worksheet; neither mode is a prerequisite. Parents can print any available
lesson at any time from the curriculum sequence, regardless of game progress or map locks.

| Game action | Matching worksheet activity, on paper or device |
| --- | --- |
| Crane & Forge constructs a number | Use the same block shapes and forge blueprint to draw/build, label and regroup a number |
| Filter Towers classify blimps | Apply the same filter rule to familiar numbered blimps and record the choices |
| Equivalence Dominoes connects values | Join matching domino ends and fill in missing equivalent values |
| Sequence Run orders cards | Number, connect or rearrange the same style of cards into a valid sequence |

Every design handoff includes the full printable lesson, interactive version, parent teaching notes/key and
explicit links between game actions and worksheet tasks. Print works in black and white; device
answers save and resume. See [worksheet requirements](docs/WORKSHEET_DESIGN.md). These are planned
lesson deliverables, not completed worksheets or approval of the catalog's coverage examples.

## Part 1: Fast Arcade Games (Styles 1–7 · Inspired by `crazygames.com/c/arcade`)
*All 7 include a Turn-Based / Untimed Calm Mode toggle.*

| # | GEK Game Style | CrazyGames Inspiration | Core Gameplay Loop | Best Standards Fit (Grade 2 Examples) |
| --- | --- | --- | --- | --- |
| **1** | **Gate-Run Squad Multiplier** | *Count Masters*, *Color Tunnel* | Steer a squad of helper bots down a 3-lane track through glowing choice gates (`Even` vs `Odd`, `+10`, `Noun` vs `Verb`) to grow your squad and power the finish gate. *(Calm: step 1 gate row per turn.)* | Mental math fluency, even/odd (`MA.2.AR.3.1`), parts of speech, Spanish `el/la` |
| **2** | **Cluster Bubble Launcher** | *Smarty Bubbles*, *Bubble Shooter Tournament* | Aim a bounce-wall launcher to pop overhead clusters of matching bubbles (`Make 20` sums, vowel-team words, Spanish vocabulary pairs) so whole connected clusters drop! *(Calm: untimed aim line, no ceiling drop.)* | Addition/subtraction within 20 (`MA.2.NSO.2.1`), phonics vowel teams, synonyms |
| **3** | **Number-Chain Snake Arena** | *Snake.io*, *Slither.io* | Steer a glowing energy-train around an arena collecting orbs **in sequence** (`105, 110, 115...`, ABC order, life-cycle steps) while avoiding wrong-value orbs and your own tail! *(Calm: grid-step turn movement.)* | Skip-counting & number patterns, alphabetical order, science life cycles, CS sequences |
| **4** | **Pinball Bumper Lab** | *Pinball Mania*, *Idle Pinball* | Launch energy balls and work twin flippers to hit lit target ramps and bumpers holding correct answers, opening the center Vault Ramp! *(Calm: aimed direct-shot mode.)* | Fact fluency, coin values, shape recognition, quick vocabulary |
| **5** | **Hexa-Column Stacker** | *Hexa Stack*, *Stack Colors* | Slide and stack color-coded value discs onto matching columns until each column hits its exact target sum, measurement, or word family! *(Calm: untimed column selector.)* | Coin/dollar combinations (`MA.2.M.2.2`), bar graphs, word families |
| **6** | **Rhythm Beat-Tapper** | *Friday Night Funkin’* | Cheerful musical notes glide into 4 lane rings; press the lane matching the prompt (sight words, syllable counts, skip-counts, spoken Spanish cues). *(Calm: untimed step-melody mode; 100% playable muted with visual rings.)* | Sight words, phonics decoding, spoken/written Spanish recognition |
| **7** | **Carrom Puck Striker** | *Disk Strike: Carrom Challenge* | Pull back a smooth tabletop striker puck and bank **only** the pucks matching the round rule (e.g., *"pocket all quadrilaterals"*) into the four corner pockets! *(Calm: untimed dotted bank-shot guide.)* | 2D/3D shape attributes (`MA.2.GR.1.1`), multiples, science matter sorting |

---

## Part 2: Action, Platform & Defense Games (Styles 8–13 · Inspired by `crazygames.com/c/action`)
*100% non-violent targets (numbered orbs, geometric blimps, blocks, switches); all 6 include Turn-Based Calm Mode.*

| # | GEK Game Style | CrazyGames Inspiration | Core Gameplay Loop | Best Standards Fit (Grade 2 Examples) |
| --- | --- | --- | --- | --- |
| **8** | **Orb-Wave Tower Defense** *(Skybridge benchmark: **Skybridge UFO Skyline Defense**)* | *Bloons Tower Defense*, *Endless Siege* | Numbered/worded **energy blimps** roll along a winding map path; place & tune **Filter Towers** (e.g., *"Zap Numbers > 500"*, *"Pop Irregular Plurals"*) and aim a manual beam turret so wrong hits let blimps slip past! *(Calm: waves advance 1 step per turn.)* | Comparing 3-digit numbers (`MA.2.NSO.1.3`), odd/even, grammar rules, CS conditionals (`if/else`) |
| **9** | **Swap-and-Fortify Defense** | *Tower Swap* *(Match-3 + TD Hybrid)* | Swap and match 3 equivalent tiles on your courtyard grid between waves to build & upgrade lantern-turrets before the next wave of number-spheres steps forward! *(Naturally turn-paced!)* | Equivalent expressions (`8+6 = 7+7`), fractions, vocabulary matching |
| **10** | **Arc-Shot Trajectory Catapult** | *Ragdoll Archers* *(non-violent target physics)* | Adjust angle & power on a **Starlight Slingshot / Trebuchet** over hills and windmills to arc glowing beacons onto exact number-line markers, ruler measurements, or map regions! *(Calm: stationary arc picker.)* | Number-line estimation & rounding (`MA.2.NSO.1.4`), measurement (`MA.2.M.1.1`), geography |
| **11** | **Dual-Switch Puzzle Temple** | *Fireboy and Watergirl* | Side-view 2D puzzle-platformer where levers, pressure plates, and elevators only open when the player activates **both** matching conditions (`Cause` + `Effect`, `Length` + `Perimeter`, `Input` + `Output`)! *(Calm: zero hazards, untimed puzzle rooms.)* | Two-step word problems (`MA.2.AR.1.1`), reading cause/effect, CS debugging |
| **12** | **Crane & Forge Constructor** *(First Slice Game #1: **Skybridge Drone Drop**, formerly Skybridge Crane Conveyor; route `play-skybridge-crane-conveyor.html` preserved; Game #2: **Skybridge Number Forge**)* | Physics Crane / Factory Builders | Slide an overhead **Sky-Crane** + **Split-Beam** (`100 ↔ 10 Tens`) to construct exact numbers, arrays, and fraction bars before the wave shield drains! *(Calm: stationary +/- & Split trays.)* | Place value to 1,000 & flexible regrouping (`MA.2.NSO.1.1` & `1.2`), arrays (`MA.2.AR.3.2`), fractions |
| **13** | **Sky-Tile Stepping Obby** | *Obby Platformers*, *Helix Jump* | Hop row-by-row across floating sky-stones where **only stones satisfying the rule stay solid** (wrong stones wobble and cost a shield pip!) all the way to the summit chest! *(Calm: untimed path-chooser.)* | True/false equations (`MA.2.AR.2.1`), fact vs. opinion, science properties |

---

## Part 3: Slow, Thoughtful Strategy Board Games (Styles 14–19 · Inspired by `crazygames.com/c/board`)
*Naturally untimed, cozy tabletop pacing — built for kids who love planning, logic, and board games.*

| # | GEK Game Style | CrazyGames Inspiration | Core Gameplay Loop | Best Standards Fit (Grade 2 Examples) |
| --- | --- | --- | --- | --- |
| **14** | **Connect-4 Quiz Drop** | *Connect 4* | Classic 7×6 vertical drop grid against a friendly guide bot! Every column displays a live question—solve that column's card correctly to drop your disc and block or win 4-in-a-row! | Any standard: 2-digit +/- (`MA.2.NSO.2.3`), reading comprehension, social studies civics |
| **15** | **Equivalence Dominoes** | *Domino Battle* | Tactile wooden/stone dominoes where ends connect **equivalent pairs** (`400+20+5` ↔ `425`, `half past 3` ↔ `3:30`, `gato` ↔ `cat`, `1/4` ↔ quarter-circle) to empty your rack first! | Expanded/word form, telling time (`MA.2.M.2.1`), fractions (`MA.2.FR.1.1`), Spanish |
| **16** | **Mahjong Pyramid Tiles** | *Mahjongg Solitaire*, *Piles of Mahjong* | Calm, layered 3D-style tile stacks; select any two **unblocked outer tiles** that form a valid pair (`Make 100`, antonyms, U.S. symbols + meanings) to uncover hidden layers below! | Mental complements to 100, prefixes/suffixes, social studies landmarks & civics |
| **17** | **Sonar Grid Treasure Hunt** | *Battleship* *(non-military Reef/Fossil Sonar)* | Read coordinate clues, pictographs, bar graphs, or word-problem clues to ping exact `(Row, Column)` cells and uncover hidden reef chests or dino fossils within your sonar budget! | Data tables, pictographs & bar graphs (`MA.2.DP.1.1` & `1.2`), map grids & compasses |
| **18** | **Hex-Honeycomb Territory** | *Hexxagon* | Turn-based hexagonal board! Jump or clone your piece onto an empty hex by solving its prompt—flipping adjacent rival tiles to your world's color! Rewards thinking 2 moves ahead. | Mixed unit review, multi-digit addition/subtraction, science habitats & adaptations |
| **19** | **Shortcut Trail Board** | *Ludo Hero*, *Snakes and Ladders* | Cozy illustrated tabletop board with Skybridge shortcuts! Each turn deals **3 movement cards (e.g., Move 2, Move 4, Move 6)**—solve the problem on the exact distance card you want so *strategy + math* beat pure dice luck! | Every subject (ideal mixed-standard review board at the end of a map!) |

---

## Part 4: Slow, Addictive Card & Deck Games (Styles 20–25 · Inspired by `crazygames.com/c/card`)
*Naturally untimed, crisp card-flip/snap tactile feel, 100% kid-safe (zero gambling/betting).*

| # | GEK Game Style | CrazyGames Inspiration | Core Gameplay Loop | Best Standards Fit (Grade 2 Examples) |
| --- | --- | --- | --- | --- |
| **20** | **Four-Colors Shedding** | *Four Colors* *(UNO-style — CrazyGames mega-hit!)* | Play against 2–3 silly guide bots by matching either the **Color** OR the **Academic Value/Category** (`45` matches `40+5`; *Verb* matches *Verb*; *Solid* matches *Ice*), complete with fun **Skip, Reverse, and Wild-Category** cards! | Equivalent numbers/fractions, parts of speech, science classification, Spanish categories |
| **21** | **TriPeaks Step-Chain Solitaire** | *Kings & Queens Solitaire TriPeaks* | Clear 3 scenic peaks of cards by tapping exposed cards that are **`+1 / -1`**, **`+10 / -10`**, or **`+100 / -100`** from your active card—building satisfying long combo chains before drawing from the deck! | `+10 / -10` and `+100 / -100` mental math (`MA.2.NSO.2.2`), counting across hundreds |
| **22** | **Gadget Deckbuilder Tower** | *Card Heroes*, *Dungeon Deck* *(zero gore, friendly gadgets)* | Draft a hand of **Number, Operation, or Word Cards** each turn and play combinations that hit the exact target number/sentence needed to power up friendly inventions across a 3-floor workshop! | Missing-addend equations (`14 + ? = 31`), building complete sentences, CS logic chains |
| **23** | **Sequence Run Solitaire** | *Classic & Spider Solitaire* | Drag and stack shuffled columns of illustrated cards into clean ordered runs (least-to-greatest 3-digit numbers, historical chronology, story beginning→middle→end, algorithm steps)! | Ordering numbers to 1,000 (`MA.2.NSO.1.3`), history timelines, story retelling, CS algorithms |
| **24** | **Make-Target Pyramid Clear** | *Pyramid Solitaire* | Tap any **two** exposed pyramid cards (or a single bullseye card) whose values combine to the target (`Make 20`, `Make 100`, `Make $1.00`, or `Compound Words` like `sun + flower`) to clear the golden pyramid! | Addition fluency, money to \$1.00, compound words & contractions |
| **25** | **Tactile Memory Super-Pairs** | *Card Memory / Concentration* | Crisp tabletop card-flip grid (with earnable "Magnifier Peek" tokens so it never feels like blind guessing!) matching cross-modal pairs: spoken audio ↔ word, analog clock ↔ digital time, rectangular array ↔ equation! | Telling time (`MA.2.M.2.1`), arrays (`3+3+3+3`), phonics/audio Spanish vocabulary |

---

## Summary: How a 7- to 10-Lesson Quarterly Map Uses This Variety

Because `NEW_PLAN.md` states *"A map of 10 lessons can have 10 different games"*, a single **Grade 2 Math Quarter 1 Map** can mix **fast** and **slow** styles naturally so every day feels fresh:
- **Building 1 (`MA.2.NSO.1.1 & 1.2`):** *#12 Crane & Forge Constructor* (Build)
- **Building 2 (`MA.2.NSO.1.3` Compare/Order):** *#8 Orb-Wave Tower Defense* (Action) **or** *#23 Sequence Run Solitaire* (Slow Card)
- **Building 3 (`MA.2.NSO.1.4` Rounding):** *#10 Arc-Shot Trajectory Catapult* (Action)
- **Building 4 (`MA.2.NSO.2.2` ±10 / ±100):** *#21 TriPeaks Step-Chain Solitaire* (Slow Card)
- **Building 5 (`MA.2.AR.3.1` Even/Odd):** *#1 Gate-Run Squad Multiplier* (Fast Arcade)
- **Building 6 (`MA.2.NSO.2.1` Fluency to 20):** *#20 Four-Colors Shedding* (Slow Card) **or** *#2 Cluster Bubble Launcher* (Fast Arcade)
- **Building 7 (Quarter Boss Review):** *#19 Shortcut Trail Board* (Slow Strategy Board) **or** *#14 Connect-4 Quiz Drop* (Slow Strategy Board)
