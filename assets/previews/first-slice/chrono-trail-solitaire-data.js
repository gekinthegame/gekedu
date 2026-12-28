(() => {
  'use strict';

  // Curriculum-aligned Grade 2 History & Social Studies data (FL SS.2.A.*, SS.2.CG.*, SS.2.AA.*)
  // Uses existing theme art packs (colonial-times v1, western-cowboys v1, superheroes v2).
  // Historical/cultural notes follow docs/GRADE_2_SOCIAL_STUDIES_SCOPE_AND_SEQUENCE.md (accuracy review draft).
  window.CHRONO_CHRONICLE_DATA = {
    chapters: [
      {
        id: 'time-sequence',
        label: 'Ch 1 · Timelines & Time Words (SS.2.A.3.1)',
        code: 'SS.2.A.3.1',
        mode: 'sequence',
        theme: 'western',
        guideName: 'Sunny',
        promptPrefix: 'Arrange these 4 history cards from EARLIEST (1) to LATEST (4):',
        decks: [
          {
            id: 'us-milestones',
            title: 'American Milestones',
            cards: [
              { label: '1776', title: 'Declaration of Independence', detail: 'Colonists declared independence on July 4, 1776.' },
              { label: '1787', title: 'U.S. Constitution Written', detail: 'Delegates wrote the supreme law of the United States in 1787.' },
              { label: '1892', title: 'Ellis Island Opens', detail: 'Millions of newcomers passed through New York Harbor starting in 1892.' },
              { label: '1969', title: 'First Moon Landing', detail: 'Astronauts landed on the Moon in July 1969.' }
            ]
          },
          {
            id: 'travel-time',
            title: 'How People Traveled',
            cards: [
              { label: '1700s', title: 'Wooden Sailing Ships', detail: 'Wind-powered wooden ships crossed oceans slowly.' },
              { label: '1830s', title: 'Steam Locomotives', detail: 'Coal-fired steam trains linked towns across land.' },
              { label: '1910s', title: 'Early Automobiles', detail: 'Gas-powered cars began replacing horse wagons on roads.' },
              { label: 'Today', title: 'Modern Jet Airplanes', detail: 'Passenger jets cross oceans in just a few hours.' }
            ]
          },
          {
            id: 'messages-time',
            title: 'Sending Messages Over Time',
            cards: [
              { label: '1770s', title: 'Quill Pen & Post Rider', detail: 'Letters written with feather quills traveled by horseback.' },
              { label: '1844', title: 'Electric Telegraph', detail: 'Morse code pulses carried news quickly along wires.' },
              { label: '1876', title: 'Early Telephone', detail: 'Voices could travel live across copper telephone lines.' },
              { label: 'Today', title: 'Instant Digital Messages', detail: 'Computers and phones share messages across the world.' }
            ]
          },
          {
            id: 'time-units',
            title: 'Words for Lengths of Time',
            cards: [
              { label: 'Shortest', title: '1 Year (365 Days)', detail: 'Earth makes one full trip around the Sun.' },
              { label: '10 Years', title: '1 Decade', detail: 'A decade is a period of ten years.' },
              { label: '100 Years', title: '1 Century', detail: 'A century is ten decades—one hundred years!' },
              { label: '1,000 Years', title: '1 Millennium', detail: 'A millennium spans ten centuries.' }
            ]
          },
          {
            id: 'home-light',
            title: 'Lighting Our Homes',
            cards: [
              { label: '1700s', title: 'Beeswax Candles & Hearth', detail: 'Colonial families read by fireplace glow or hand-dipped candles.' },
              { label: '1850s', title: 'Kerosene Oil Lamps', detail: 'Glass oil lamps burned brighter than tallow candles.' },
              { label: '1880s', title: 'Early Electric Light Bulbs', detail: 'Glass bulbs powered by electricity lit city streets and homes.' },
              { label: 'Today', title: 'Modern LED Lights', detail: 'Long-lasting LED bulbs light rooms with very little energy.' }
            ]
          }
        ]
      },
      {
        id: 'primary-secondary',
        label: 'Ch 2 · Primary vs. Secondary Sources (SS.2.A.1.1)',
        code: 'SS.2.A.1.1',
        mode: 'sort',
        theme: 'colonial',
        guideName: 'Samuel',
        bins: [
          { key: '1', label: 'Primary Source', sub: 'Made at the time of the event', color: '#38BDF8' },
          { key: '2', label: 'Secondary Source', sub: 'Written later about the event', color: '#FBBF24' }
        ],
        cards: [
          { title: '1777 Handwritten Diary', detail: 'A personal journal written during the winter of 1777.', bin: 0, why: 'A diary written by someone living through the event is a Primary Source.' },
          { title: '2025 History Textbook', detail: 'A school book summarizing events from 200 years ago.', bin: 1, why: 'A textbook written much later using other sources is a Secondary Source.' },
          { title: '1898 Ship Passenger List', detail: 'An official paper signed when newcomers arrived at Ellis Island.', bin: 0, why: 'Original records created at the time are Primary Sources.' },
          { title: '1908 Classroom Photograph', detail: 'An actual photo snapped inside a one-room schoolhouse in 1908.', bin: 0, why: 'Photographs taken at the time of the event are Primary Sources.' },
          { title: 'Encyclopedia Article on Colonial Towns', detail: 'An article written by modern historians in 2024.', bin: 1, why: 'An encyclopedia written later by historians is a Secondary Source.' },
          { title: 'Oral History Recording', detail: 'A grandmother speaking about her own childhood journey in 1950.', bin: 0, why: 'A firsthand eyewitness account is a Primary Source.' },
          { title: 'Biography of George Washington (2022)', detail: 'A chapter book written centuries after his lifetime.', bin: 1, why: 'A biography written by someone who was not there is a Secondary Source.' },
          { title: '1787 Printed Constitution Page', detail: 'An original printed copy of the Constitution from 1787.', bin: 0, why: 'An original document from the historical moment is a Primary Source.' },
          { title: 'Museum Summary Sign', detail: 'A sign made by museum staff this year explaining colonial tools.', bin: 1, why: 'A modern museum summary explains past objects later: Secondary Source.' },
          { title: 'Handwritten Letter from 1865', detail: 'A letter mailed by a family member describing news that week.', bin: 0, why: 'Letters written at the time by participants are Primary Sources.' }
        ]
      },
      {
        id: 'colonial-ellis',
        label: 'Ch 3 · Colonial Life & Ellis Island (SS.2.A.2.4 / 2.6)',
        code: 'SS.2.A.2.4 & SS.2.A.2.6',
        mode: 'sequence',
        theme: 'colonial',
        guideName: 'Samuel',
        promptPrefix: 'Order these 4 historical steps from EARLIEST (1) to LATEST (4):',
        decks: [
          {
            id: 'ellis-story',
            title: 'Ellis Island & Statue of Liberty (1886–1954)',
            cards: [
              { label: '1886', title: 'Statue of Liberty Dedicated', detail: 'A gift from France, dedicated in New York Harbor in 1886.' },
              { label: '1892', title: 'Ellis Island Station Opens', detail: 'Opened Jan 1, 1892 as the busiest U.S. immigration inspection station.' },
              { label: '1907', title: 'Peak Year at Ellis Island', detail: 'Over one million newcomers arrived in a single year (1907).' },
              { label: '1954', title: 'Ellis Island Station Closes', detail: 'Closed in 1954 and later became a national museum.' }
            ]
          },
          {
            id: 'north-america-timeline',
            title: 'Peoples & Towns in North America',
            cards: [
              { label: 'Long Before 1600', title: 'Native Nations Live Across North America', detail: 'Indigenous nations built towns, farms, and trade routes first.' },
              { label: '1600s–1700s', title: 'Colonial Coastal Towns Form', detail: 'European settlers built coastal towns; Native nations faced displacement and enslaved people endured forced labor.' },
              { label: '1892–1954', title: 'Newcomers Arrive via Ellis Island', detail: 'Families sailed to New York Harbor seeking work, safety, and freedom.' },
              { label: 'Today', title: 'Diverse Modern Communities', detail: 'People from many cultures and nations continue contributing to U.S. life.' }
            ]
          },
          {
            id: 'colonial-food',
            title: 'Keeping Food Fresh: Then to Now',
            cards: [
              { label: '1700s', title: 'Drying, Salting & Root Cellars', detail: 'Colonial families kept winter food cool underground or salted.' },
              { label: '1850s', title: 'Wooden Iceboxes', detail: 'Blocks of cut winter ice kept small kitchen cabinets cold.' },
              { label: '1920s', title: 'Home Electric Refrigerators', detail: 'Plug-in fridges cooled food without daily ice deliveries.' },
              { label: 'Today', title: 'Modern Smart Kitchens', detail: 'Energy-efficient fridges and freezers keep food fresh all year.' }
            ]
          },
          {
            id: 'harbor-arrival',
            title: 'A Newcomer Family Journey (1900)',
            cards: [
              { label: 'Step 1', title: 'Pack & Leave Home Country', detail: 'Families packed trunks seeking jobs, reunion, or freedom.' },
              { label: 'Step 2', title: 'Cross the Ocean by Steamship', detail: 'Passengers sailed across the Atlantic for days or weeks.' },
              { label: 'Step 3', title: 'Pass the Statue of Liberty', detail: 'Travelers spotted Lady Liberty shining in New York Harbor.' },
              { label: 'Step 4', title: 'Inspection at Ellis Island', detail: 'Officials recorded names and checked health before ferrying to land.' }
            ]
          }
        ]
      },
      {
        id: 'civic-symbols',
        label: 'Ch 4 · U.S. & Florida Symbols & Heroes (SS.2.CG & AA)',
        code: 'SS.2.CG.2.4 / 2.5 / 3.1 & SS.2.AA.1.1',
        mode: 'match',
        theme: 'superheroes',
        guideName: 'Nova',
        promptPrefix: 'Select a Card on the left, then click its matching Meaning on the right:',
        rounds: [
          {
            title: 'Founding Documents & U.S. Symbols',
            pairs: [
              { left: 'U.S. Constitution', right: 'The supreme law of the United States (written in 1787).' },
              { left: 'Declaration of Independence', right: 'The 1776 document announcing freedom from British rule.' },
              { left: 'Bald Eagle', right: 'The national bird symbolizing strength and freedom.' },
              { left: 'Statue of Liberty', right: 'A copper monument in New York Harbor given by France.' }
            ]
          },
          {
            title: 'Florida Symbols & Places',
            pairs: [
              { left: 'Tallahassee', right: 'The capital city of Florida where lawmakers meet.' },
              { left: 'Northern Mockingbird', right: 'Florida\'s official state bird, known for copying songs.' },
              { left: 'Florida Everglades', right: 'A famous grassy wetland home to herons and alligators.' },
              { left: 'Sabal Palm', right: 'Florida\'s tall state tree shown on the state seal.' }
            ]
          },
          {
            title: 'Citizenship & African American Civic Leaders',
            pairs: [
              { left: 'Carter G. Woodson', right: 'Historian who started Negro History Week, now Black History Month.' },
              { left: 'Willa Brown', right: 'Trailblazing pilot and aviation teacher who trained pilots.' },
              { left: 'Hiram Revels', right: 'First African American elected to serve in the U.S. Senate.' },
              { left: 'Colin Powell', right: 'Four-star general and U.S. Secretary of State.' }
            ]
          }
        ]
      }
    ]
  };
})();
