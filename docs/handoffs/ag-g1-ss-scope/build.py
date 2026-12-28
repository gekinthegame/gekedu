#!/usr/bin/env python3
"""Build Grade 1 Social Studies scope candidate from archived CPALMS HTML.

Reads source/cpalms/p*.html (verbatim CPALMS LoadBenchmarkDetails snapshots),
verifies every record is Grade 1 and State Board Approved, and writes:
  - candidate/inputs/standards/grade-1/social-studies-standards.json
  - candidate/inputs/standards/grade-1/social-studies-kinds.json
  - candidate/content/curriculum/grade-1/social-studies-scope.json
  - SOURCES.json
  - SS_GAME_PLANNING.json
"""
import glob
import hashlib
import html as html_mod
import json
import os
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
CPALMS_DIR = HERE / "source" / "cpalms"
EXPECTED_IDS = sorted(list(range(2904, 2925)) + list(range(16036, 16045)) + [116276])


def parse_benchmark(path: Path) -> dict:
    raw_bytes = path.read_bytes()
    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    cpalms_id = int(re.fullmatch(r"p(\d+)\.html", path.name).group(1))
    s = raw_bytes.decode("utf-8", "replace")
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", s, flags=re.S | re.I)
    txt = html_mod.unescape(re.sub(r"<[^>]+>", "\n", s))
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in txt.splitlines() if ln.strip()]

    code = lines[1]
    if not re.fullmatch(r"SS\.1\.(A|AA|CG|E|G)\.\d+\.\d+", code):
        raise ValueError(f"{path.name}: unexpected code {code!r}")

    i_share = lines.index("Share")
    i_info = lines.index("Information")
    stmt = " ".join(lines[i_share + 1 : i_info]).strip()

    def get_val(label: str) -> str:
        idx = lines.index(label)
        return lines[idx + 1]

    grade = get_val("Grade:")
    strand = get_val("Strand:")
    cluster = get_val("Standard:")
    date_rev = get_val("Date Adopted or Revised:")
    status = get_val("Status:")
    if grade != "1":
        raise ValueError(f"{code}: expected Grade 1, got {grade!r}")
    if status != "State Board Approved":
        raise ValueError(f"{code}: expected State Board Approved, got {status!r}")

    clarifications = []
    examples = []
    if "Related Courses" in lines:
        start = lines.index("Related Courses") + 2
        end = len(lines)
        for marker in ("Related Access Points", "General Information"):
            for j in range(start, len(lines)):
                if lines[j].startswith(marker):
                    end = min(end, j)
                    break
        extras = lines[start:end]
        # Combine label ("Clarification 1:" / "Example:") with its body line(s).
        mode = None
        buf = []

        def flush():
            nonlocal buf
            if not buf:
                return
            joined = re.sub(r"\s+([,.;:])", r"\1", " ".join(buf)).strip()
            if mode == "clar":
                clarifications.append(joined)
            elif mode == "ex":
                examples.append(joined)
            buf = []

        for ex in extras:
            if ex in ("Clarifications", "Remarks/Examples", "Examples"):
                flush()
                mode = None
                continue
            m_cl = re.match(r"^Clarification\s+\d+\s*:?\s*(.*)$", ex)
            m_ex = re.match(r"^Examples?\s*:?\s*(.*)$", ex)
            if m_cl:
                flush()
                mode = "clar"
                if m_cl.group(1) and m_cl.group(1) != ":":
                    buf.append(m_cl.group(1).lstrip(": ").strip())
                continue
            if m_ex:
                flush()
                mode = "ex"
                if m_ex.group(1) and m_ex.group(1) != ":":
                    buf.append(m_ex.group(1).lstrip(": ").strip())
                continue
            if ex == ":":
                continue
            if mode is None:
                mode = "clar"
            buf.append(ex)
        flush()

    return {
        "cpalmsId": cpalms_id,
        "code": code,
        "strand": strand,
        "cluster": cluster,
        "text": stmt,
        "clarifications": clarifications,
        "examples": examples,
        "dateAdoptedOrRevised": date_rev,
        "status": status,
        "sourceFile": f"source/cpalms/{path.name}",
        "sourceSha256": sha256,
        "sourceBytes": len(raw_bytes),
        "cpalmsUrl": f"https://www.cpalms.org/PreviewStandard/Preview/{cpalms_id}",
        "loadUrl": f"https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id={cpalms_id}",
    }


KINDS = {
    # Civics & Government (9)
    "SS.1.CG.1.1": "review",
    "SS.1.CG.1.2": "review",
    "SS.1.CG.2.1": "review",
    "SS.1.CG.2.2": "review",
    "SS.1.CG.2.3": "review",
    "SS.1.CG.2.4": "review",
    "SS.1.CG.2.5": "review",
    "SS.1.CG.3.1": "review",
    "SS.1.CG.3.2": "hands-on",
    # Geography (6)
    "SS.1.G.1.1": "hands-on",
    "SS.1.G.1.2": "review",
    "SS.1.G.1.3": "hands-on",
    "SS.1.G.1.4": "review",
    "SS.1.G.1.5": "hands-on",
    "SS.1.G.1.6": "review",
    # Economics (6)
    "SS.1.E.1.1": "auto",
    "SS.1.E.1.2": "review",
    "SS.1.E.1.3": "auto",
    "SS.1.E.1.4": "auto",
    "SS.1.E.1.5": "review",
    "SS.1.E.1.6": "review",
    # American History (9)
    "SS.1.A.1.1": "review",
    "SS.1.A.1.2": "hands-on",
    "SS.1.A.2.1": "review",
    "SS.1.A.2.2": "review",
    "SS.1.A.2.3": "review",
    "SS.1.A.2.4": "review",
    "SS.1.A.2.5": "review",
    "SS.1.A.3.1": "review",
    "SS.1.A.3.2": "hands-on",
    # African American History (1)
    "SS.1.AA.1.1": "review",
}

MAPS = [
    {
        "map": 1,
        "quarter": 1,
        "theme": {"id": "superheroes", "version": 1},
        "guide": "Nova",
        "focus": "Rules, laws, rights, citizenship, group decisions, U.S. and Florida symbols, and patriotism",
        "why": (
            "Nova and the Skybridge Helpers keep their community fair and safe. Starting with rules, laws, "
            "rights and responsibilities builds the idea of living together in a community before introducing "
            "the U.S. and Florida Constitutions, shared decision-making, civic symbols, historical figures and "
            "respectful patriotic observances (recognition and discussion only, never coerced recitation or assent)."
        ),
        "lessons": [
            {
                "id": "M1-L01",
                "code": "SS.1.CG.1.1",
                "skill": "g1.social-studies.cg.rules_and_laws_purpose",
                "prereqs": [],
                "game": 12,
                "mission": "Adult-observed explanation: child gives one home or school rule and one community law and tells how rules differ from laws and help in daily life.",
                "worksheet": "Nova's Helper Handbook: Rules and Laws Around Us",
            },
            {
                "id": "M1-L02",
                "code": "SS.1.CG.1.2",
                "skill": "g1.social-studies.cg.absence_of_rules_laws",
                "prereqs": ["SS.1.CG.1.1"],
                "game": 14,
                "mission": "Adult-observed explanation: child names a rule or law example and describes how disorder, unfairness or harm can happen when it is missing.",
                "worksheet": "Skybridge Safety Check: What Happens Without Rules?",
            },
            {
                "id": "M1-L03",
                "code": "SS.1.CG.2.1",
                "skill": "g1.social-studies.cg.rights_and_responsibilities",
                "prereqs": ["SS.1.CG.1.1"],
                "game": 15,
                "mission": "Adult-observed explanation: child sorts rights (protected freedoms, e.g. safe respectful learning space) from responsibilities (helping the community) in a school setting.",
                "worksheet": "Helper Badges: Rights and Responsibilities at School",
            },
            {
                "id": "M1-L04",
                "code": "SS.1.CG.2.2",
                "skill": "g1.social-studies.cg.school_citizenship",
                "prereqs": ["SS.1.CG.2.1"],
                "game": 16,
                "mission": "Adult-observed discussion: child identifies responsible citizenship traits (respect, kindness to people and animals, caring for property and environment) and contrasts them with irresponsible actions.",
                "worksheet": "Good Helper Choices: Citizenship in Action",
            },
            {
                "id": "M1-L05",
                "code": "SS.1.CG.3.1",
                "skill": "g1.social-studies.cg.us_florida_constitutions",
                "prereqs": ["SS.1.CG.1.1"],
                "game": 17,
                "mission": "Adult-observed check: child defines a constitution as an agreed-upon set of rules or laws, notes both the U.S. and Florida have one, and recognizes the U.S. Constitution begins with 'We the People.'",
                "worksheet": "Big Rule Books: The U.S. and Florida Constitutions",
            },
            {
                "id": "M1-L06",
                "code": "SS.1.CG.3.2",
                "skill": "g1.social-studies.cg.responsible_decision_making",
                "prereqs": ["SS.1.CG.2.2"],
                "game": 18,
                "mission": "Hands-on group decision: child practices choosing fairly with a partner or family group, listens to another viewpoint, and explains how multiple perspectives help a community stay united.",
                "worksheet": "Team Huddle: Making Fair Decisions Together",
            },
            {
                "id": "M1-L07",
                "code": "SS.1.CG.2.4",
                "skill": "g1.social-studies.cg.us_symbols_and_individuals",
                "prereqs": ["SS.1.CG.3.1"],
                "game": 19,
                "mission": "Adult-observed recognition: child recognizes 'In God We Trust' and 'We the People' plus verified factual cards for Benjamin Franklin, George Washington, Daniel Webster and Martin Luther King Jr.",
                "worksheet": "Stars of Our Nation: U.S. Symbols and Leaders",
            },
            {
                "id": "M1-L08",
                "code": "SS.1.CG.2.5",
                "skill": "g1.social-studies.cg.florida_symbols_and_governor",
                "prereqs": ["SS.1.CG.3.1"],
                "game": 20,
                "mission": "Adult-observed recognition: child recognizes Florida's motto ('In God We Trust'), Pascua Florida Day and the current Florida governor as a state representative (verify officeholder at publication time).",
                "worksheet": "Sunshine State Guide: Florida Symbols and Governor",
            },
            {
                "id": "M1-L09",
                "code": "SS.1.CG.2.3",
                "skill": "g1.social-studies.cg.patriotism_recognition",
                "prereqs": ["SS.1.CG.2.4"],
                "game": 21,
                "mission": "Adult-observed discussion only: child describes respectful behaviors for the Pledge of Allegiance, National Anthem, American flag care and patriotic holidays (no required recitation, gesture or assent).",
                "worksheet": "Showing Respect: Flags, Anthems and Patriotic Days",
            },
        ],
    },
    {
        "map": 2,
        "quarter": 2,
        "theme": {"id": "western-cowboys", "version": 1},
        "guide": "Sunny",
        "focus": "Map and globe elements, Florida maps, making a map, physical features and how place affects daily life",
        "why": (
            "Sunny the Canyon Trail Ranger reads compasses and trail maps every day. Learners master core map "
            "and globe elements first, then apply them to Florida maps, build a basic map, spot physical "
            "features, locate Florida's ocean neighbors (using CPALMS's current 'Gulf of America (formerly Gulf "
            "of Mexico)' wording) and connect weather and environment to how communities live."
        ),
        "lessons": [
            {
                "id": "M2-L01",
                "code": "SS.1.G.1.2",
                "skill": "g1.social-studies.g.map_and_globe_elements",
                "prereqs": [],
                "game": 13,
                "mission": "Adult-observed check on a map and globe: child points out the title, compass rose, cardinal directions (N/S/E/W) and key/legend with non-color-only symbols.",
                "worksheet": "Sunny's Trail Legend: Parts of Maps and Globes",
            },
            {
                "id": "M2-L02",
                "code": "SS.1.G.1.1",
                "skill": "g1.social-studies.g.florida_map_types",
                "prereqs": ["SS.1.G.1.2"],
                "game": 14,
                "mission": "Hands-on map use: with labeled physical, political and cultural Florida maps, child uses the key and compass rose to locate three requested places.",
                "worksheet": "Three Maps of Florida: Physical, Political and Cultural",
            },
            {
                "id": "M2-L03",
                "code": "SS.1.G.1.3",
                "skill": "g1.social-studies.g.construct_basic_map",
                "prereqs": ["SS.1.G.1.2"],
                "game": 15,
                "mission": "Hands-on drawing: child constructs a basic fictional park or neighborhood map with a title, compass rose, cardinal directions and labeled legend symbols.",
                "worksheet": "Draw the Trail: Build Your Own Map",
            },
            {
                "id": "M2-L04",
                "code": "SS.1.G.1.4",
                "skill": "g1.social-studies.g.physical_features_map_globe",
                "prereqs": ["SS.1.G.1.2"],
                "game": 16,
                "mission": "Adult-observed identification: using both a flat map and a globe, child identifies mountains, rivers, lakes, plains, islands and oceans.",
                "worksheet": "Mountains to Seas: Physical Features on Maps and Globes",
            },
            {
                "id": "M2-L05",
                "code": "SS.1.G.1.5",
                "skill": "g1.social-studies.g.locate_fl_atlantic_gulf",
                "prereqs": ["SS.1.G.1.2"],
                "game": 17,
                "mission": "Hands-on map/globe locating (privacy-safe): child locates Florida, the Atlantic Ocean and the Gulf of America (formerly Gulf of Mexico), plus their local community offline with a caregiver only (do not enter or store real town/address; worksheets use a fictional town).",
                "worksheet": "Coast to Coast: Finding Florida and Its Waters",
            },
            {
                "id": "M2-L06",
                "code": "SS.1.G.1.6",
                "skill": "g1.social-studies.g.environment_and_community_life",
                "prereqs": ["SS.1.G.1.4"],
                "game": 18,
                "mission": "Adult-observed explanation: child gives two examples of how location, weather or physical features shape clothes, homes, travel or outdoor work in a community.",
                "worksheet": "Sun, Rain and Land: How Place Shapes Daily Life",
            },
        ],
    },
    {
        "map": 3,
        "quarter": 3,
        "theme": {"id": "robots-and-inventors", "version": 1},
        "guide": "Beeper",
        "focus": "Goods and services, money exchange, buyers/sellers/producers, scarcity, opportunity cost and saving",
        "why": (
            "Beeper's Sprocket Lab runs a bustling workshop market. Learners distinguish goods from services "
            "first, then see how money exchanges for them and who buys, sells and produces. Scarcity, opportunity "
            "cost and saving close the map using concrete, everyday workshop choices."
        ),
        "lessons": [
            {
                "id": "M3-L01",
                "code": "SS.1.E.1.3",
                "skill": "g1.social-studies.e.goods_and_services",
                "prereqs": [],
                "game": 2,
                "worksheet": "Sprocket Shop: Goods You Hold and Services That Help",
            },
            {
                "id": "M3-L02",
                "code": "SS.1.E.1.1",
                "skill": "g1.social-studies.e.money_exchange",
                "prereqs": ["SS.1.E.1.3"],
                "game": 12,
                "worksheet": "Lab Tokens: Trading Money for Goods and Services",
            },
            {
                "id": "M3-L03",
                "code": "SS.1.E.1.4",
                "skill": "g1.social-studies.e.buyers_sellers_producers",
                "prereqs": ["SS.1.E.1.3"],
                "game": 19,
                "worksheet": "Who Runs the Market? Buyers, Sellers and Producers",
            },
            {
                "id": "M3-L04",
                "code": "SS.1.E.1.6",
                "skill": "g1.social-studies.e.scarcity_and_choices",
                "prereqs": ["SS.1.E.1.1"],
                "game": 22,
                "mission": "Adult-observed explanation: given a limited time, money or supply scenario, child explains why people cannot have everything and must make a choice.",
                "worksheet": "Not Enough Gears: Scarcity and Smart Choices",
            },
            {
                "id": "M3-L05",
                "code": "SS.1.E.1.2",
                "skill": "g1.social-studies.e.opportunity_cost",
                "prereqs": ["SS.1.E.1.6"],
                "game": 23,
                "mission": "Adult-observed explanation: after choosing one of two options, child names the thing given up as the opportunity cost.",
                "worksheet": "This or That? Understanding Opportunity Cost",
            },
            {
                "id": "M3-L06",
                "code": "SS.1.E.1.5",
                "skill": "g1.social-studies.e.saving_for_future",
                "prereqs": ["SS.1.E.1.1"],
                "game": 24,
                "mission": "Adult-observed explanation: child explains why saving money over time lets a person buy something bigger later instead of spending everything right away.",
                "worksheet": "Beeper's Coin Jar: Saving for a Future Goal",
            },
        ],
    },
    {
        "map": 4,
        "quarter": 4,
        "theme": {"id": "detectives", "version": 1},
        "guide": "Nora",
        "focus": "Primary sources, inquiry, past vs. present, fact vs. fiction, timelines, character, holidays and African American artists",
        "why": (
            "Nora and the Magnifier Club examine real clues from the past. Primary sources and library inquiry "
            "open the map, followed by stories from other times, comparing life then and now, sorting fact "
            "from fiction, ordering events and building a timeline. The map closes with past people of strong "
            "character, national holidays and the four African American artists named in SS.1.AA.1.1."
        ),
        "lessons": [
            {
                "id": "M4-L01",
                "code": "SS.1.A.1.1",
                "skill": "g1.social-studies.a.primary_sources",
                "prereqs": [],
                "game": 12,
                "mission": "Adult-observed identification: child sorts sample primary sources (old photo, letter, artifact) from retellings and explains what a primary source is.",
                "worksheet": "Clues from Long Ago: What Is a Primary Source?",
            },
            {
                "id": "M4-L02",
                "code": "SS.1.A.1.2",
                "skill": "g1.social-studies.a.media_center_inquiry",
                "prereqs": ["SS.1.A.1.1"],
                "game": 13,
                "mission": "Hands-on inquiry: child picks a simple historical question and, with adult help at a library/media center or approved book set, locates one source that answers it.",
                "worksheet": "Nora's Book Hunt: Finding Answers About the Past",
            },
            {
                "id": "M4-L03",
                "code": "SS.1.A.2.1",
                "skill": "g1.social-studies.a.history_other_times_places",
                "prereqs": [],
                "game": 14,
                "mission": "Adult-observed retell: after hearing a short verified historical vignette, child tells who the story is about, where it happened and why it is from another time.",
                "worksheet": "Time Detectives: Stories of Other Times and Places",
            },
            {
                "id": "M4-L04",
                "code": "SS.1.A.2.2",
                "skill": "g1.social-studies.a.life_now_vs_past",
                "prereqs": ["SS.1.A.2.1"],
                "game": 15,
                "mission": "Adult-observed comparison: child names at least one similarity and one difference between everyday life now and in the past (homes, travel, school or tools).",
                "worksheet": "Then and Now: Comparing Daily Life",
            },
            {
                "id": "M4-L05",
                "code": "SS.1.A.2.5",
                "skill": "g1.social-studies.a.historical_fact_vs_fiction",
                "prereqs": ["SS.1.A.1.1"],
                "game": 16,
                "mission": "Adult-observed check: given short passages or books, child tells which details are true historical facts and which are made-up fiction, giving one clue.",
                "worksheet": "Real Clue or Make-Believe? Fact and Fiction",
            },
            {
                "id": "M4-L06",
                "code": "SS.1.A.3.1",
                "skill": "g1.social-studies.a.sequence_time_terms",
                "prereqs": [],
                "game": 17,
                "mission": "Adult-observed ordering: child puts home, school or community events in order using words such as before, after, first, next, then, last, yesterday and today.",
                "worksheet": "First, Next, Last: Putting Events in Order",
            },
            {
                "id": "M4-L07",
                "code": "SS.1.A.3.2",
                "skill": "g1.social-studies.a.timeline_with_primary_sources",
                "prereqs": ["SS.1.A.1.1", "SS.1.A.3.1"],
                "game": 18,
                "mission": "Hands-on timeline (privacy-safe): child arranges a 3-4 event timeline using primary-source clues; worksheets use a fictional child's life/school events and any real family timeline stays strictly offline/unrecorded.",
                "worksheet": "Line Up the Clues: Building a Timeline",
            },
            {
                "id": "M4-L08",
                "code": "SS.1.A.2.4",
                "skill": "g1.social-studies.a.character_ideals_past",
                "prereqs": ["SS.1.A.2.1"],
                "game": 19,
                "mission": "Adult-observed explanation: child names a verified historical figure and matches an action they took to honesty, courage or responsibility.",
                "worksheet": "Shining Examples: Honesty, Courage and Responsibility",
            },
            {
                "id": "M4-L09",
                "code": "SS.1.A.2.3",
                "skill": "g1.social-studies.a.celebrations_and_holidays",
                "prereqs": ["SS.1.A.2.1"],
                "game": 20,
                "mission": "Adult-observed explanation: child identifies selected U.S. holidays and celebrations and explains how they honor past events, heritage, heroism or achievements.",
                "worksheet": "Why We Remember: Celebrations and National Holidays",
            },
            {
                "id": "M4-L10",
                "code": "SS.1.AA.1.1",
                "skill": "g1.social-studies.aa.african_american_artists",
                "prereqs": ["SS.1.A.2.1"],
                "game": 25,
                "mission": "Adult-observed recognition: child identifies Aretha Franklin (singer), Charles White (portrait artist, incl. Abraham Lincoln portrait), James Earl Jones (actor/voice) and Maya Angelou (poet/author) using verified biographies and licensed/original art.",
                "worksheet": "Voices, Lines and Words: African American Artists",
            },
        ],
    },
]

PRACTICE_IDEAS = {
    "M1-L01": "Sort home/school rules vs. community laws on a helper board.",
    "M1-L02": "Pick what problem happens when a safety rule or law is missing.",
    "M1-L03": "Sort school rights cards from responsibility cards.",
    "M1-L04": "Spot responsible vs. irresponsible citizenship choices in short read-aloud scenes.",
    "M1-L05": "Match U.S./Florida Constitution clues, including 'We the People.'",
    "M1-L06": "Choose a fair group-decision move when characters want different things.",
    "M1-L07": "Match mottos, 'We the People' and Franklin, Washington, Webster and MLK Jr. cards.",
    "M1-L08": "Identify Florida motto, Pascua Florida Day and governor role cards.",
    "M1-L09": "Choose respectful flag/anthem/holiday care descriptions (recognition only, no recitation).",
    "M2-L01": "Tap title, compass rose, N/S/E/W and non-color-only legend symbols on sample maps.",
    "M2-L02": "Read fictional physical, political and cultural Florida map keys to locate features.",
    "M2-L03": "Pick the best legend symbol and compass direction to finish a park map.",
    "M2-L04": "Identify mountains, rivers, lakes, islands and oceans on flat map & globe views.",
    "M2-L05": "Locate Florida, Atlantic Ocean and Gulf of America (formerly Gulf of Mexico) using fictional local-town pin.",
    "M2-L06": "Match weather/landform clue to clothing, home or activity choice.",
    "M3-L01": "Sort concrete goods vs. helpful services in Beeper's shop.",
    "M3-L02": "Choose the exchange step where money trades for a good or service.",
    "M3-L03": "Label character roles as buyer, seller or producer.",
    "M3-L04": "Pick why characters must choose when supplies or tokens run short.",
    "M3-L05": "Name the item given up (opportunity cost) in two-option scenarios.",
    "M3-L06": "Track tokens saved vs. spent to reach a future workshop purchase.",
    "M4-L01": "Sort sample primary sources vs. modern retellings.",
    "M4-L02": "Pick the best library book or source clue to answer a history question.",
    "M4-L03": "Match a read-aloud vignette to 'who, where and long ago.'",
    "M4-L04": "Sort everyday objects into 'long ago' vs. 'today' (and similarities).",
    "M4-L05": "Sort clues into historical fact vs. make-believe fiction.",
    "M4-L06": "Order three everyday events using before, after, first, next and last.",
    "M4-L07": "Place fictional sample primary-source cards along a timeline.",
    "M4-L08": "Match short actions to honesty, courage or responsibility.",
    "M4-L09": "Match holiday cards to the event, heritage or achievement honored.",
    "M4-L10": "Match Aretha Franklin, Charles White, James Earl Jones and Maya Angelou to their art form and clue.",
}


def main():
    files = sorted(CPALMS_DIR.glob("p*.html"), key=lambda p: int(re.search(r"p(\d+)", p.name).group(1)))
    found_ids = [int(re.search(r"p(\d+)", p.name).group(1)) for p in files]
    if found_ids != EXPECTED_IDS:
        raise SystemExit(f"Expected IDs {EXPECTED_IDS}, found {found_ids}")

    records = [parse_benchmark(p) for p in files]
    by_code = {r["code"]: r for r in records}
    if set(by_code) != set(KINDS):
        raise SystemExit(f"KINDS mismatch: {set(by_code) ^ set(KINDS)}")

    # Sort standards rows cleanly by code
    standards_rows = []
    kinds_map = {}
    sources_index = []
    for r in sorted(records, key=lambda x: x["code"]):
        code = r["code"]
        key = f"social-studies/{code}"
        kind = KINDS[code]
        standards_rows.append(
            {
                "key": key,
                "subject": "social-studies",
                "subjectName": "Social Studies",
                "grade": 1,
                "code": code,
                "text": r["text"],
                "kind": kind,
                "strand": r["strand"],
                "cluster": r["cluster"],
                "clarifications": r["clarifications"],
                "examples": r["examples"],
                "cpalmsId": r["cpalmsId"],
                "cpalmsUrl": r["cpalmsUrl"],
            }
        )
        kinds_map[key] = kind
        sources_index.append(
            {
                "code": code,
                "cpalmsId": r["cpalmsId"],
                "grade": 1,
                "status": r["status"],
                "dateAdoptedOrRevised": r["dateAdoptedOrRevised"],
                "strand": r["strand"],
                "cluster": r["cluster"],
                "cpalmsUrl": r["cpalmsUrl"],
                "loadUrl": r["loadUrl"],
                "sourceFile": r["sourceFile"],
                "sourceBytes": r["sourceBytes"],
                "sourceSha256": r["sourceSha256"],
                "textSha256": hashlib.sha256(r["text"].encode("utf-8")).hexdigest(),
                "clarificationCount": len(r["clarifications"]),
            }
        )

    scope = {
        "schema": 1,
        "subject": "social-studies",
        "subjectName": "Social Studies",
        "grade": 1,
        "author": "ag",
        "status": "draft for review; not approved by the parent",
        "intro": [
            (
                "This assigns all 31 active Grade 1 Florida Social Studies benchmarks (SS.1.*) to four maps "
                "(9, 6, 6 and 10 lessons): 9 Civics and Government (SS.1.CG.*), 6 Geography (SS.1.G.*), "
                "6 Economics (SS.1.E.*), 9 American History (SS.1.A.*) and 1 African American History "
                "(SS.1.AA.1.1). Every record was downloaded verbatim from the public CPALMS "
                "LoadBenchmarkDetails endpoint on 2026-12-24 and archived in source/cpalms/ with SHA-256 "
                "digests in SOURCES.json. All 31 report Grade 1 and State Board Approved; archived SS.1.C.* "
                "rows (e.g. id 2925) are excluded as superseded by SS.1.CG.*."
            ),
            (
                "Revisions reflected verbatim include November 2025 updates (SS.1.A.1.2, SS.1.A.2.1, "
                "SS.1.A.2.3, SS.1.G.1.5 'Gulf of America (formerly Gulf of Mexico)', SS.1.CG.2.4, "
                "SS.1.AA.1.1), May 2024 Civics benchmarks (SS.1.CG.1.2, 2.1, 2.2, 2.3, 2.5, 3.1, 3.2) "
                "and April 2026 updates (SS.1.G.1.1, SS.1.G.1.2, SS.1.E.1.1, SS.1.CG.1.1)."
            ),
            (
                "All four themes (superheroes@v1, western-cowboys@v1, robots-and-inventors@v1, "
                "detectives@v1) require no cultural accuracy review and use their exact theme.json guide "
                "names (Nova, Sunny, Beeper, Nora). Classifications follow the conservative Kindergarten "
                "Social Studies precedent: 3 objective game lessons (SS.1.E.1.1, SS.1.E.1.3, SS.1.E.1.4), "
                "22 parent-reviewed missions and 6 hands-on missions; every lesson still has a separate "
                "practice-game idea in SS_GAME_PLANNING.json. Game style numbers are provisional placeholders "
                "pending the Grade 1 game policy decision (room #3842/#3852)."
            ),
        ],
        "openQuestions": [
            "Grade 1 game policy (#3842/#3852): keep game fields null in lesson drafts until the owner and Ace choose among reusing Kindergarten k-* calm bundles, Grade 2 L5 games, or new Grade 1 bundles (see docs/handoffs/ag-g1-game-plan/).",
            "World sharing across Grade 1: superheroes@v1 (Nova) appears in both G1 Math Map 2 and G1 SS Map 1. AG or the parent may swap a world if distinct per-subject worlds within Grade 1 are preferred.",
            "Privacy rules: SS.1.G.1.5 (local community) and SS.1.A.3.2 (student's life/school timeline) MUST use fictional examples on worksheets/device; real home town, school dates or family photos stay strictly offline and unrecorded with a trusted caregiver.",
            "Non-coercion rule: SS.1.CG.2.3 covers recognition and respectful discussion of the Pledge of Allegiance, National Anthem, flag and holidays only — never required recitation, gestures or assent.",
            "Factual/image verification before lesson drafting: verify the current Florida governor for SS.1.CG.2.5 at publication time; verify biographies, portraits and licensed/original art for SS.1.CG.2.4, SS.1.A.2.4, SS.1.A.2.3 and SS.1.AA.1.1 (Aretha Franklin, Charles White, James Earl Jones, Maya Angelou).",
            "Map accessibility: every map lesson (SS.1.G.1.1–1.5) must include labeled keys and non-color-only symbols so color vision never blocks answers.",
            "Cross-grade prerequisites name only Grade 1 codes because Kindergarten inputs are staged and not yet installed in main. Review whether SS.1.G.1.2 should stay 'review' (globe check) or become 'auto' (flat-map key check) with globe handling as an offline extension.",
            "Florida course #5021030 cross-check: CPALMS PreviewCourse HTML shells load benchmark lists dynamically; verify zero additional Grade 1 SS codes exist beyond the contiguous ranges checked (2904–2924, 16036–16044, 116276) during independent review.",
        ],
        "maps": MAPS,
    }

    # Verify exact coverage once
    seen = []
    for m in MAPS:
        for les in m["lessons"]:
            seen.append(les["code"])
    if sorted(seen) != sorted(KINDS) or len(seen) != 31:
        raise SystemExit(f"Coverage error: {len(seen)} lessons, diff={set(seen) ^ set(KINDS)}")

    planning_rows = []
    for m in MAPS:
        for les in m["lessons"]:
            code = les["code"]
            flags = []
            if code == "SS.1.G.1.5":
                flags.append("privacy-offline-local-community")
            if code == "SS.1.A.3.2":
                flags.append("privacy-offline-personal-timeline")
            if code == "SS.1.CG.2.3":
                flags.append("pledge-recognition-discussion-only-no-recitation")
            if code == "SS.1.CG.2.5":
                flags.append("verify-current-fl-governor-at-publish")
            if code == "SS.1.AA.1.1":
                flags.append("verify-four-artist-bios-and-art")
            if code in ("SS.1.CG.2.4", "SS.1.A.2.3", "SS.1.A.2.4"):
                flags.append("verify-historical-facts-and-art")
            if code.startswith("SS.1.G.1."):
                flags.append("map-non-color-key-required")
            planning_rows.append(
                {
                    "lessonId": les["id"],
                    "map": m["map"],
                    "themeId": m["theme"]["id"],
                    "guide": m["guide"],
                    "code": code,
                    "skill": les["skill"],
                    "kind": KINDS[code],
                    "provisionalCatalogStyle": les["game"],
                    "bundleId": None,
                    "manifestSha256": None,
                    "practiceIdea": PRACTICE_IDEAS[les["id"]],
                    "flags": flags,
                }
            )

    std_dir = HERE / "candidate" / "inputs" / "standards" / "grade-1"
    cur_dir = HERE / "candidate" / "content" / "curriculum" / "grade-1"
    std_dir.mkdir(parents=True, exist_ok=True)
    cur_dir.mkdir(parents=True, exist_ok=True)

    (std_dir / "social-studies-standards.json").write_text(json.dumps(standards_rows, indent=2) + "\n")
    (std_dir / "social-studies-kinds.json").write_text(json.dumps(kinds_map, indent=2) + "\n")
    (cur_dir / "social-studies-scope.json").write_text(json.dumps(scope, indent=2) + "\n")
    (HERE / "SOURCES.json").write_text(
        json.dumps(
            {
                "subject": "social-studies",
                "grade": 1,
                "courseNumber": "5021030",
                "fetchedDate": "2026-12-24",
                "count": len(sources_index),
                "archivedExcluded": [{"code": "SS.1.C.1.1", "cpalmsId": 2925, "status": "State Board Approved - Archived"}],
                "records": sources_index,
            },
            indent=2,
        )
        + "\n"
    )
    (HERE / "SS_GAME_PLANNING.json").write_text(
        json.dumps(
            {
                "schema": 1,
                "grade": 1,
                "subject": "social-studies",
                "note": "Provisional planning only. All bundleId/manifestSha256 remain null pending the Grade 1 game policy decision (#3842/#3852) and independent bundle review.",
                "lessonCount": len(planning_rows),
                "lessons": planning_rows,
            },
            indent=2,
        )
        + "\n"
    )
    print(f"Built G1 Social Studies scope: {len(standards_rows)} standards, {len(planning_rows)} lessons (9/6/6/10)")


if __name__ == "__main__":
    main()
