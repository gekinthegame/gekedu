#!/usr/bin/env python3
"""Build Grade 1 ELA scope candidate from archived CPALMS HTML.

Reads source/cpalms/p14922.html..p14949.html (verbatim CPALMS LoadBenchmarkDetails
snapshots), verifies every record is Grade 1 and State Board Approved, and writes:
  - candidate/inputs/standards/grade-1/ela-standards.json
  - candidate/inputs/standards/grade-1/ela-kinds.json
  - candidate/content/curriculum/grade-1/ela-scope.json
  - SOURCES.json
  - ELA_GAME_PLANNING.json
"""
import hashlib
import html as html_mod
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
CPALMS_DIR = HERE / "source" / "cpalms"
EXPECTED_IDS = list(range(14922, 14950))


def clean_cpalms_text(s: str) -> str:
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+([,.;:])", r"\1", s)
    s = s.replace("asfollows:", "as follows:")
    return s


def parse_benchmark(path: Path) -> dict:
    raw_bytes = path.read_bytes()
    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    cpalms_id = int(re.fullmatch(r"p(\d+)\.html", path.name).group(1))
    s = raw_bytes.decode("utf-8", "replace")
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", s, flags=re.S | re.I)
    txt = html_mod.unescape(re.sub(r"<[^>]+>", "\n", s))
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in txt.splitlines() if ln.strip()]

    code = lines[1]
    if not re.fullmatch(r"ELA\.1\.(F|R|C|V)\.\d+\.\d+", code):
        raise ValueError(f"{path.name}: unexpected code {code!r}")

    i_share = lines.index("Share")
    i_info = lines.index("Information")
    stmt = clean_cpalms_text(" ".join(lines[i_share + 1 : i_info]))

    def get_val(label: str) -> str:
        return lines[lines.index(label) + 1]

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
        mode = None
        buf = []

        def flush():
            nonlocal buf
            if not buf:
                return
            joined = re.sub(r"^:\s*", "", clean_cpalms_text(" ".join(buf)))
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
                rest = m_cl.group(1).lstrip(": ").strip()
                if rest:
                    buf.append(rest)
                continue
            if m_ex:
                flush()
                mode = "ex"
                rest = m_ex.group(1).lstrip(": ").strip()
                if rest:
                    buf.append(rest)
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
    # Foundational Skills (4)
    "ELA.1.F.1.1": "review",
    "ELA.1.F.1.2": "review",
    "ELA.1.F.1.3": "review",
    "ELA.1.F.1.4": "review",
    # Reading (11)
    "ELA.1.R.1.1": "review",
    "ELA.1.R.1.2": "review",
    "ELA.1.R.1.3": "review",
    "ELA.1.R.1.4": "auto",
    "ELA.1.R.2.1": "auto",
    "ELA.1.R.2.2": "auto",
    "ELA.1.R.2.3": "review",
    "ELA.1.R.2.4": "auto",
    "ELA.1.R.3.1": "review",
    "ELA.1.R.3.2": "review",
    "ELA.1.R.3.3": "review",
    # Communication (10)
    "ELA.1.C.1.1": "hands-on",
    "ELA.1.C.1.2": "review",
    "ELA.1.C.1.3": "review",
    "ELA.1.C.1.4": "review",
    "ELA.1.C.1.5": "review",
    "ELA.1.C.2.1": "review",
    "ELA.1.C.3.1": "review",
    "ELA.1.C.4.1": "hands-on",
    "ELA.1.C.5.1": "hands-on",
    "ELA.1.C.5.2": "hands-on",
    # Vocabulary (3)
    "ELA.1.V.1.1": "review",
    "ELA.1.V.1.2": "review",
    "ELA.1.V.1.3": "auto",
}

MAPS = [
    {
        "map": 1,
        "quarter": 1,
        "theme": {"id": "animals", "version": 1},
        "guide": "Pip",
        "focus": "Book parts, oral phonological awareness (hidden text), printing all 52 letters and building vocabulary",
        "why": (
            "Pip the river otter starts with how books work, purely oral sound blending and segmenting "
            "(no print or letter cues, matching Clarification 1), printing every upper- and lowercase letter "
            "with spacing, and core vocabulary strategies including base words and inflections."
        ),
        "lessons": [
            {
                "id": "M1-L01",
                "code": "ELA.1.F.1.1",
                "skill": "g1.ela.f.book_parts_and_glossary",
                "prereqs": [],
                "game": 12,
                "mission": "Adult-observed check with a real book: child locates the title, table of contents, author(s), illustrator(s) and glossary.",
                "worksheet": "Pip's Book Check: Parts of a Book and Glossary",
            },
            {
                "id": "M1-L02",
                "code": "ELA.1.F.1.2",
                "skill": "g1.ela.f.oral_digraphs_blends_trigraphs",
                "prereqs": [],
                "game": 13,
                "part": {
                    "n": 1,
                    "of": 3,
                    "focus": "orally segmenting and blending initial, medial and final phonemes in single-syllable words with digraphs, blends and trigraphs (oral only, no print)",
                },
                "mission": "Oral-only adult check (hide print and spellings): child blends and segments spoken words with digraphs, blends and trigraphs using plain sound tokens or fingers.",
                "worksheet": "Meadow Sound Claps: Blends, Digraphs and Trigraphs (Oral)",
            },
            {
                "id": "M1-L03",
                "code": "ELA.1.F.1.2",
                "skill": "g1.ela.f.oral_five_plus_phonemes",
                "prereqs": [],
                "game": 14,
                "part": {
                    "n": 2,
                    "of": 3,
                    "focus": "orally blending and segmenting single-syllable spoken words with at least five phonemes (oral only, no print)",
                },
                "mission": "Oral-only adult check (hide print and spellings): child blends and segments spoken single-syllable words with 5+ phonemes.",
                "worksheet": "Five-Sound Stones: Long Sound Chains (Oral)",
            },
            {
                "id": "M1-L04",
                "code": "ELA.1.F.1.2",
                "skill": "g1.ela.f.oral_multisyllable_phonemes",
                "prereqs": [],
                "game": 15,
                "part": {
                    "n": 3,
                    "of": 3,
                    "focus": "orally segmenting and blending phonemes in multi-syllable spoken words (oral only, no print)",
                },
                "mission": "Oral-only adult check (hide print and spellings): child breaks spoken multi-syllable words into syllables and phonemes and blends them back together.",
                "worksheet": "River Beat Words: Multi-Syllable Sounds (Oral)",
            },
            {
                "id": "M1-L05",
                "code": "ELA.1.C.1.1",
                "skill": "g1.ela.c.print_all_52_letters",
                "prereqs": [],
                "game": 16,
                "mission": "Hands-on handwriting check across short sessions: child prints all 26 uppercase and 26 lowercase letters legibly with adequate spacing between letters and words.",
                "worksheet": "Springs Letter Practice: All 52 Upper- and Lowercase Letters",
            },
            {
                "id": "M1-L06",
                "code": "ELA.1.V.1.1",
                "skill": "g1.ela.v.academic_vocabulary",
                "prereqs": [],
                "game": 17,
                "mission": "Adult-observed speaking and writing check: child uses introduced Grade 1 academic vocabulary appropriately in a sentence or short explanation.",
                "worksheet": "Pip's Word Bank: Academic Words Across Subjects",
            },
            {
                "id": "M1-L07",
                "code": "ELA.1.V.1.3",
                "skill": "g1.ela.v.unknown_word_clues",
                "prereqs": ["ELA.1.F.1.1"],
                "game": 18,
                "worksheet": "Springs Clue Finder: Pictures, Context and Glossary",
            },
            {
                "id": "M1-L08",
                "code": "ELA.1.V.1.2",
                "skill": "g1.ela.v.base_words_inflections",
                "prereqs": [],
                "game": 19,
                "mission": "Adult-observed check: child identifies common base words and uses inflectional endings (such as -ed, -ing, -s) accurately in context.",
                "worksheet": "Tail-End Helpers: Base Words and Inflections",
            },
        ],
    },
    {
        "map": 2,
        "quarter": 2,
        "theme": {"id": "space-adventures", "version": 1},
        "guide": "Cosmo",
        "focus": "Systematic phonics, decoding/encoding, fluency, story elements, moral, narrator and poetry structure",
        "why": (
            "Cosmo and the Starhop Explorers turn phonics patterns into decoded mission logs across three "
            "focused parts before untimed oral fluency practice. Learners then apply reading skills to "
            "original prose and poems: story elements, moral/lesson, narrator clues, stanzas and line breaks."
        ),
        "lessons": [
            {
                "id": "M2-L01",
                "code": "ELA.1.F.1.3",
                "skill": "g1.ela.f.phonics_digraphs_regular_cvc",
                "prereqs": ["ELA.1.F.1.2"],
                "game": 12,
                "part": {
                    "n": 1,
                    "of": 3,
                    "focus": "decoding consonant digraphs, trigraphs and blends, and decoding/encoding regularly spelled one-syllable words",
                },
                "mission": "Adult-observed reading and spelling check: child decodes words with common digraphs, trigraphs and blends and spells regular one-syllable words without seeing target words first.",
                "worksheet": "Starhop Sounds: Digraphs, Blends and One-Syllable Words",
            },
            {
                "id": "M2-L02",
                "code": "ELA.1.F.1.3",
                "skill": "g1.ela.f.phonics_long_vowels_r_controlled",
                "prereqs": ["ELA.1.F.1.2"],
                "game": 13,
                "part": {
                    "n": 2,
                    "of": 3,
                    "focus": "decoding final-e and vowel-team long vowels and simple r-controlled vowel words",
                },
                "mission": "Adult-observed reading check: child accurately decodes fresh final-e, vowel-team and r-controlled words without pre-displaying answers.",
                "worksheet": "Orbit Vowels: Final-e, Vowel Teams and r-Controlled Words",
            },
            {
                "id": "M2-L03",
                "code": "ELA.1.F.1.3",
                "skill": "g1.ela.f.phonics_inflections_two_syllable",
                "prereqs": ["ELA.1.F.1.2", "ELA.1.V.1.2"],
                "game": 14,
                "part": {
                    "n": 3,
                    "of": 3,
                    "focus": "decoding words with inflectional endings and breaking regular two-syllable words into syllables",
                },
                "mission": "Adult-observed reading check: child reads words with inflectional endings and splits regular two-syllable words into syllables to decode them.",
                "worksheet": "Twin-Moon Words: Endings and Two-Syllable Decoding",
            },
            {
                "id": "M2-L04",
                "code": "ELA.1.F.1.4",
                "skill": "g1.ela.f.fluency_and_sight_words",
                "prereqs": ["ELA.1.F.1.3"],
                "game": 15,
                "mission": "Adult-observed gentle oral read-aloud: child reads a Grade 1 passage with accuracy, natural phrasing/prosody for punctuation, and automaticity on sight words (no countdown stress on screen; note WCPM separately only for adult records if used).",
                "worksheet": "Cosmo's Reading Log: Smooth Reading and Sight Words",
            },
            {
                "id": "M2-L05",
                "code": "ELA.1.R.1.1",
                "skill": "g1.ela.r.main_story_elements",
                "prereqs": ["ELA.1.F.1.4"],
                "game": 16,
                "mission": "Adult-observed explanation: child names setting (where; time only when stated), characters and event sequence, and supports a character description with text evidence.",
                "worksheet": "Mission Story Map: Characters, Setting and Events",
            },
            {
                "id": "M2-L06",
                "code": "ELA.1.R.1.2",
                "skill": "g1.ela.r.moral_of_story",
                "prereqs": ["ELA.1.R.1.1"],
                "game": 17,
                "mission": "Adult-observed explanation: child identifies and explains a story's moral/lesson, and correctly recognizes when a story has no moral (per Clarification 1).",
                "worksheet": "Starlight Lessons: Finding a Story's Moral",
            },
            {
                "id": "M2-L07",
                "code": "ELA.1.R.1.3",
                "skill": "g1.ela.r.identify_narrator",
                "prereqs": ["ELA.1.R.1.1"],
                "game": 18,
                "mission": "Adult-observed explanation: using the word 'narrator,' child tells whether a story's narrator is a character inside the story or an outside speaker, citing text clues.",
                "worksheet": "Who Is Telling the Story? Narrator Clues",
            },
            {
                "id": "M2-L08",
                "code": "ELA.1.R.1.4",
                "skill": "g1.ela.r.stanzas_and_line_breaks",
                "prereqs": [],
                "game": 20,
                "worksheet": "Space Poems: Stanzas and Line Breaks",
            },
        ],
    },
    {
        "map": 3,
        "quarter": 3,
        "theme": {"id": "dinosaurs", "version": 1},
        "guide": "Trixie",
        "focus": "Informational text features, topic/details, visuals vs. words, opinions, adjectives, retelling, comparing texts and research",
        "why": (
            "Trixie in Dino Discovery Valley explores field guides and fossil books. Learners read text "
            "features, pick out topics and details, compare visuals and words with Venn/T-charts, spot author "
            "opinions and descriptive words, retell both literary and informational texts, compare two texts "
            "and answer a single-topic question through simple research."
        ),
        "lessons": [
            {
                "id": "M3-L01",
                "code": "ELA.1.R.2.1",
                "skill": "g1.ela.r.informational_text_features",
                "prereqs": ["ELA.1.F.1.1"],
                "game": 2,
                "worksheet": "Trixie's Field Guide: Titles, Headings, Captions and More",
            },
            {
                "id": "M3-L02",
                "code": "ELA.1.R.2.2",
                "skill": "g1.ela.r.topic_and_relevant_details",
                "prereqs": ["ELA.1.R.2.1"],
                "game": 12,
                "worksheet": "Fossil Facts: Finding the Topic and Relevant Details",
            },
            {
                "id": "M3-L03",
                "code": "ELA.1.R.2.3",
                "skill": "g1.ela.r.visuals_vs_words",
                "prereqs": ["ELA.1.R.2.1"],
                "game": 13,
                "mission": "Adult-observed explanation using a Venn diagram or T-chart: child tells what is the same and different in visuals vs. words and how both help understand the topic.",
                "worksheet": "Pictures and Words: Comparing Clues in Info Texts",
            },
            {
                "id": "M3-L04",
                "code": "ELA.1.R.2.4",
                "skill": "g1.ela.r.author_opinion",
                "prereqs": ["ELA.1.R.2.2"],
                "game": 14,
                "worksheet": "Fact or Opinion? Finding the Author's View",
            },
            {
                "id": "M3-L05",
                "code": "ELA.1.R.3.1",
                "skill": "g1.ela.r.descriptive_words_adjectives",
                "prereqs": ["ELA.1.R.1.1"],
                "game": 15,
                "mission": "Adult-observed explanation: child spots descriptive words/phrases (using the term 'adjective') and tells what meaning they add to the text.",
                "worksheet": "Dino Descriptions: Adjectives That Paint a Picture",
            },
            {
                "id": "M3-L06",
                "code": "ELA.1.R.3.2",
                "skill": "g1.ela.r.retell_literary_bme",
                "prereqs": ["ELA.1.R.1.1"],
                "game": 16,
                "part": {
                    "n": 1,
                    "of": 2,
                    "focus": "retelling a literary text in oral or written form using main story elements at the beginning, middle and end",
                },
                "mission": "Adult-observed oral or written retell: child retells an original story with main elements in beginning, middle and end order.",
                "worksheet": "Story Trail Retell: Beginning, Middle and End",
            },
            {
                "id": "M3-L07",
                "code": "ELA.1.R.3.2",
                "skill": "g1.ela.r.retell_informational_details",
                "prereqs": ["ELA.1.R.2.2"],
                "game": 17,
                "part": {
                    "n": 2,
                    "of": 2,
                    "focus": "retelling an informational text in oral or written form using the topic and important details",
                },
                "mission": "Adult-observed oral or written retell: child retells an informational text with its topic and at least two important details.",
                "worksheet": "Fact Finder Retell: Topic and Key Details",
            },
            {
                "id": "M3-L08",
                "code": "ELA.1.R.3.3",
                "skill": "g1.ela.r.compare_two_texts",
                "prereqs": ["ELA.1.R.2.2"],
                "game": 18,
                "mission": "Adult-observed comparison using a Venn diagram or T-chart: child compares and contrasts two short texts on the same topic.",
                "worksheet": "Two Dino Books: Same and Different",
            },
            {
                "id": "M3-L09",
                "code": "ELA.1.C.4.1",
                "skill": "g1.ela.c.single_topic_research",
                "prereqs": ["ELA.1.R.2.1", "ELA.1.R.2.2"],
                "game": 22,
                "mission": "Hands-on mini-research: child picks a single question (explanation or how-to steps) and gathers facts from approved books/cards with adult help.",
                "worksheet": "Valley Research Card: Asking and Answering a Question",
            },
        ],
    },
    {
        "map": 4,
        "quarter": 4,
        "theme": {"id": "detectives", "version": 1},
        "guide": "Nora",
        "focus": "Grammar conventions, narrative/opinion/expository writing, revising, offline digital publishing, multimedia and oral presentation",
        "why": (
            "Nora's Magnifier Club turns findings into clear writing and case presentations. Grade 1 "
            "conventions come first (keeping the 5 mastered skills separate from the 9 developing skills "
            "listed in Clarification 1), then narrative, opinion and expository writing, adult-guided "
            "revising/editing, local offline digital publishing (privacy-safe), a related multimedia element "
            "and an oral presentation in complete sentences."
        ),
        "lessons": [
            {
                "id": "M4-L01",
                "code": "ELA.1.C.3.1",
                "skill": "g1.ela.c.grade1_conventions",
                "prereqs": ["ELA.1.C.1.1"],
                "game": 12,
                "mission": "Adult-observed writing check: assess the 5 Grade 1 mastered skills (proper-noun capitals, regular -ed verbs, complete simple sentences, possessives, subject-verb agreement); keep the 9 developing skills as ungraded exposure/practice.",
                "worksheet": "Case File Polish: Capital Letters, Sentences and Verbs",
            },
            {
                "id": "M4-L02",
                "code": "ELA.1.C.1.2",
                "skill": "g1.ela.c.write_narrative",
                "prereqs": ["ELA.1.C.3.1", "ELA.1.R.1.1"],
                "game": 13,
                "mission": "Adult-reviewed writing: child writes a narrative with two or more sequenced events, relevant details and a sense of closure.",
                "worksheet": "Clue Log Story: Writing a Beginning-to-End Narrative",
            },
            {
                "id": "M4-L03",
                "code": "ELA.1.C.1.3",
                "skill": "g1.ela.c.write_opinion",
                "prereqs": ["ELA.1.C.3.1", "ELA.1.R.2.4"],
                "game": 14,
                "mission": "Adult-reviewed writing: child writes an opinion on a topic or text with at least one supporting reason from a source and a sense of closure.",
                "worksheet": "Nora's Notebook: Writing an Opinion with a Reason",
            },
            {
                "id": "M4-L04",
                "code": "ELA.1.C.1.4",
                "skill": "g1.ela.c.write_expository",
                "prereqs": ["ELA.1.C.3.1", "ELA.1.R.2.2"],
                "game": 15,
                "mission": "Adult-reviewed writing: child writes an expository piece about a topic using a source, giving facts and a sense of closure.",
                "worksheet": "Magnifier Report: Writing Facts from a Source",
            },
            {
                "id": "M4-L05",
                "code": "ELA.1.C.1.5",
                "skill": "g1.ela.c.plan_revise_edit",
                "prereqs": ["ELA.1.C.1.2"],
                "game": 16,
                "mission": "Adult-guided writing conference: child practices planning, revising or editing one piece of writing as needed with adult support.",
                "worksheet": "Magnifier Checkup: Plan, Revise and Edit",
            },
            {
                "id": "M4-L06",
                "code": "ELA.1.C.5.2",
                "skill": "g1.ela.c.digital_tools_publish",
                "prereqs": ["ELA.1.C.1.5"],
                "game": 17,
                "mission": "Hands-on local digital activity (privacy-safe): with adult support, child uses an offline/local writing tool to produce and print/save a polished copy (no public upload, child account or external sharing).",
                "worksheet": "Type and Print: Making a Clean Finished Page",
            },
            {
                "id": "M4-L07",
                "code": "ELA.1.C.5.1",
                "skill": "g1.ela.c.multimedia_element",
                "prereqs": ["ELA.1.C.1.2"],
                "game": 18,
                "mission": "Hands-on creation: child adds a drawing, picture, artifact or audio clip related to a writing or speaking task and explains how it relates (beginning or end placement acceptable).",
                "worksheet": "Show the Clue: Adding a Picture or Sound",
            },
            {
                "id": "M4-L08",
                "code": "ELA.1.C.2.1",
                "skill": "g1.ela.c.oral_presentation",
                "prereqs": ["ELA.1.C.5.1"],
                "game": 19,
                "mission": "Adult-observed speaking check: child presents information orally in complete sentences with appropriate volume.",
                "worksheet": "Club Briefing: Speaking Clearly in Complete Sentences",
            },
        ],
    },
]

PRACTICE_IDEAS = {
    "M1-L01": "Tap title, table of contents, author, illustrator and glossary on sample book layouts.",
    "M1-L02": "ORAL-ONLY HOLD: adult/audio speaks sounds; hidden text; blend/segment digraphs, blends, trigraphs.",
    "M1-L03": "ORAL-ONLY HOLD: adult/audio speaks sounds; hidden text; blend/segment 5+ phoneme single-syllable words.",
    "M1-L04": "ORAL-ONLY HOLD: adult/audio speaks sounds; hidden text; segment/blend multi-syllable spoken words.",
    "M1-L05": "Match uppercase/lowercase pairs and check proper letter spacing examples (writing stays hands-on).",
    "M1-L06": "Match Grade 1 academic word clues to picture/story contexts.",
    "M1-L07": "Use picture clues, sentence context, word relationships and glossary entries to find meaning.",
    "M1-L08": "Match base words to their -ed, -ing and -s inflected forms in sentences.",
    "M2-L01": "Decode/sort words with digraphs, trigraphs and blends; hidden-target spelling stays adult-checked.",
    "M2-L02": "Sort final-e, vowel-team and r-controlled vowel words by vowel sound.",
    "M2-L03": "Split regular two-syllable words and spot base word + inflectional ending.",
    "M2-L04": "Untimed sight-word recognition warm-up (oral fluency & prosody stay adult-observed).",
    "M2-L05": "Sort characters, setting and beginning/middle/end clues from original read-aloud stories.",
    "M2-L06": "Pick the story's moral/lesson — including 'no special lesson' when appropriate.",
    "M2-L07": "Decide whether the narrator is a character in the story or an outside speaker using clues.",
    "M2-L08": "Count stanzas and spot line breaks in short original poems.",
    "M3-L01": "Match titles, headings, captions, graphs, maps, glossaries and illustrations to what they teach.",
    "M3-L02": "Pick the topic and distinguish relevant details from off-topic facts.",
    "M3-L03": "Compare what a visual shows vs. what words state using a T-chart/Venn view.",
    "M3-L04": "Identify the author's opinion about a topic in short read-aloud info cards.",
    "M3-L05": "Spot descriptive words (adjectives) and match how they sharpen a sentence.",
    "M3-L06": "Order story-element cards into beginning, middle and end before oral/written retell.",
    "M3-L07": "Choose the topic and key details that belong in an informational retell.",
    "M3-L08": "Sort shared vs. unique facts from two short texts on the same topic.",
    "M3-L09": "Pick the source card that answers a single research question (real lookup stays hands-on).",
    "M4-L01": "Spot mastered Grade 1 conventions (proper nouns, -ed, complete sentences, possessives, agreement).",
    "M4-L02": "Order narrative event cards with details and pick a strong closure sentence.",
    "M4-L03": "Match an opinion claim to a supporting source reason and a closure sentence.",
    "M4-L04": "Pick relevant source facts and a closure sentence for an expository piece.",
    "M4-L05": "Choose a helpful revision or editing fix on a sample draft sentence.",
    "M4-L06": "Identify safe local digital writing tool steps (no uploads/accounts).",
    "M4-L07": "Choose which picture/diagram best enhances a short story or fact report.",
    "M4-L08": "Spot complete sentences for speaking practice (volume and delivery stay adult-observed).",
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

    standards_rows = []
    kinds_map = {}
    sources_index = []
    for r in sorted(records, key=lambda x: x["code"]):
        code = r["code"]
        key = f"ela/{code}"
        kind = KINDS[code]
        standards_rows.append(
            {
                "key": key,
                "subject": "ela",
                "subjectName": "English Language Arts",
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
        "subject": "ela",
        "subjectName": "English Language Arts",
        "grade": 1,
        "author": "ag",
        "status": "draft for review; not approved by the parent",
        "intro": [
            (
                "This assigns all 28 active Grade 1 Florida B.E.S.T. English Language Arts benchmarks (ELA.1.*) "
                "to four maps: 33 lessons (8, 8, 9 and 8 per map). Three multi-skill benchmarks are split into "
                "focused parts kept together in one map: ELA.1.F.1.2 (3 oral phonological-awareness parts), "
                "ELA.1.F.1.3 (3 phonics decoding/encoding parts) and ELA.1.R.3.2 (2 retelling parts: literary "
                "and informational). Unlike Kindergarten, Grade 1 includes ELA.1.C.5.2 (digital tools)."
            ),
            (
                "Every record was downloaded verbatim from the public CPALMS LoadBenchmarkDetails endpoint "
                "(ids 14922 to 14949; 14921 is ELA.K.V.1.3 and 14950 is ELA.2.F.1.3) on 2026-12-24 and archived "
                "in source/cpalms/ with SHA-256 digests in SOURCES.json. All 28 report Grade 1 and State Board "
                "Approved, including November 2025 updates (ELA.1.F.1.3, ELA.1.R.1.3, ELA.1.R.1.4, ELA.1.C.3.1, "
                "ELA.1.C.5.1). Only spacing and CPALMS's typo 'asfollows:' -> 'as follows:' in ELA.1.C.3.1 "
                "are normalized in JSON; archived HTML stays untouched. The six shared ELA.K12.EE.* habits "
                "remain in inputs/standards/standards.json and are not duplicated here."
            ),
            (
                "All four worlds (animals@v1 Pip, space-adventures@v1 Cosmo, dinosaurs@v1 Trixie, "
                "detectives@v1 Nora) require no cultural accuracy review and do not overlap Grade 1 Math's "
                "four worlds (monsters, superheroes, ocean-explorers, medieval-times). Following Kindergarten "
                "ELA's conservative rule, 5 benchmarks are 'auto', 19 are 'review' (24 lessons including splits) "
                "and 4 are 'hands-on'. Game style numbers are provisional placeholders pending the Grade 1 "
                "game policy decision (room #3842/#3852)."
            ),
        ],
        "openQuestions": [
            "ORAL-ONLY HIDDEN-TEXT HOLD (ELA.1.F.1.2, M1-L02..M1-L04): Clarification 1 states phonological awareness does not involve print or letter knowledge. Never pin these three lessons to text-display game mode until speech-only/hidden-text delivery is verified.",
            "Grade 1 game policy (#3842/#3852): keep game fields null in lesson drafts until the owner and Ace choose among reusing Kindergarten k-* calm bundles, Grade 2 L5 games, or new Grade 1 bundles (see docs/handoffs/ag-g1-game-plan/).",
            "ELA.1.C.3.1 conventions split: mastered Grade 1 skills (proper-noun capitals, regular -ed verbs, complete simple sentences, possessives, subject-verb agreement) must be kept separate from the 9 'implemented but not yet mastered' skills during grading.",
            "ELA.1.C.5.2 digital tools privacy: keep writing/publishing strictly on local/offline tools with adult support; no public posting, third-party accounts or child uploads.",
            "ELA.1.F.1.4 fluency: no countdown timers or pressure speed-gamification on child screens; WCPM fluency checks remain adult-observed offline notes.",
            "ELA.1.R.1.2 moral: include at least one story with no moral/lesson, per Clarification 1.",
            "ELA.1.R.1.4 stanzas/line breaks: confirm whether visual poem spacing holds on 320px/390px print and game viewports before leaving ELA.1.R.1.4 as 'auto'.",
            "Cross-grade prerequisites name only Grade 1 codes because Kindergarten inputs are staged and not yet installed in main. Verify ELA.1.F.1.3 phonics sequencing and original read-aloud text levels during lesson drafting.",
        ],
        "maps": MAPS,
    }

    seen = set()
    total_lessons = 0
    for m in MAPS:
        for les in m["lessons"]:
            seen.add(les["code"])
            total_lessons += 1
    if seen != set(KINDS) or total_lessons != 33:
        raise SystemExit(f"Coverage error: {total_lessons} lessons, diff={seen ^ set(KINDS)}")

    planning_rows = []
    for m in MAPS:
        for les in m["lessons"]:
            code = les["code"]
            flags = []
            if code == "ELA.1.F.1.2":
                flags.append("oral-only-hidden-text-hold")
            if code == "ELA.1.F.1.3":
                flags.append("hide-target-word-on-decode-checks")
            if code == "ELA.1.F.1.4":
                flags.append("untimed-oral-fluency-adult-observed")
            if code == "ELA.1.C.5.2":
                flags.append("privacy-local-offline-digital-tool-only")
            if code == "ELA.1.C.3.1":
                flags.append("separate-5-mastered-vs-9-developing-skills")
            if code == "ELA.1.R.1.2":
                flags.append("include-story-without-moral")
            planning_rows.append(
                {
                    "lessonId": les["id"],
                    "map": m["map"],
                    "themeId": m["theme"]["id"],
                    "guide": m["guide"],
                    "code": code,
                    "skill": les["skill"],
                    "part": les.get("part"),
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

    (std_dir / "ela-standards.json").write_text(json.dumps(standards_rows, indent=2) + "\n")
    (std_dir / "ela-kinds.json").write_text(json.dumps(kinds_map, indent=2) + "\n")
    (cur_dir / "ela-scope.json").write_text(json.dumps(scope, indent=2) + "\n")
    (HERE / "SOURCES.json").write_text(
        json.dumps(
            {
                "subject": "ela",
                "grade": 1,
                "courseNumber": "5010042",
                "fetchedDate": "2026-12-24",
                "count": len(sources_index),
                "normalizationNotes": [
                    "Whitespace collapsed and space-before-punctuation trimmed in parsed JSON only.",
                    "CPALMS p14943.html (ELA.1.C.3.1) typo 'asfollows:' normalized to 'as follows:' in parsed JSON; raw HTML preserved unchanged.",
                ],
                "records": sources_index,
            },
            indent=2,
        )
        + "\n"
    )
    (HERE / "ELA_GAME_PLANNING.json").write_text(
        json.dumps(
            {
                "schema": 1,
                "grade": 1,
                "subject": "ela",
                "note": "Provisional planning only. All bundleId/manifestSha256 remain null pending the Grade 1 game policy decision (#3842/#3852) and independent bundle review.",
                "lessonCount": len(planning_rows),
                "lessons": planning_rows,
            },
            indent=2,
        )
        + "\n"
    )
    print(f"Built G1 ELA scope: {len(standards_rows)} standards, {len(planning_rows)} lessons (8/8/9/8)")


if __name__ == "__main__":
    main()
