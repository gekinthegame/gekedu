# Audit regressions the rebuild must prevent

These requirements come from the superseded implementation's audit. They are acceptance criteria,
not claims that the new application already passes. Tests should exercise the rebuilt system's real
boundaries with synthetic data. Keep each check pending until its phase supplies reproducible evidence.

Every implementation audit also follows the [audit checklist](AUDIT_CHECKLIST.md), including an
`aislop` scan with saved evidence and contextual review of its findings. The scanner supplements
the acceptance checks below; its score does not replace them.

| ID | Failure to prevent | Phase | Status |
| --- | --- | --- | --- |
| A1 | A partial stage commit makes retries skip mastery or portfolio writes | 2a (re-run in 2b) | 2a: passed and audited 2026-11-22. Re-run for the open mastery check (2b slice 0), including switching and completion from set-aside work: passed (automated, 2026-11-23); awaiting audit. Portfolio writes are Phase 3 |
| A2 | Client-supplied correctness or incomplete/unapproved work earns mastery | 2a (grading), 2b (theme dependencies and re-run) | Grading portion passed (automated, 2026-11-22); awaiting audit. Theme portion pending |
| A3 | Anonymous or student loopback access can preview/approve/retire drafts | 2a (re-run in 2b) | 2a: passed (automated, 2026-11-22); awaiting audit |
| A4 | A backup contains database references but omits the referenced media | 3 | Pending |
| A5 | Parent requests redo but the standard stays mastered | 3 | Pending |
| A6 | Exported portfolio omits photos/PDFs or relies on expiring links | 3 | Pending |
| A7 | A session with multiple reading passages logs only the first title | 3 | Pending |
| A8 | Interrupted stages lose attempts, retries disappear, or Keep going restarts work | 2a (re-run in 2b) | 2a: passed and audited 2026-11-22. Re-run with set-aside work (2b slice 0): answers kept through switching, a second tab, and return: passed (automated, 2026-11-23); awaiting audit. Captured evidence is Phase 3 |
| A9 | Instruction narration cancels the listening stimulus | 2b (general audio ordering), 7 (Spanish listening) | Pending |

## A1 — Atomic completion and retry

Force a database failure during mastery, review, or portfolio persistence. Verify that no completed
stage or partial related state remains. Retry the same request: exactly one complete stage and its
related records must exist. Repeat the request and send concurrent requests; neither duplicate credit
nor a lost mastery update is acceptable. A duplicate response must describe a committed result.

## A2 — Authoritative grading

Submit wrong answers marked `correct: true`; unknown item IDs; an unapproved or nonexistent pack
version; duplicate questions; and fewer distinct answers than the stage requires. Verify that none can
earn a passing assessment. The server must grade the approved canonical content. Generated questions
must be reproducible from a versioned definition, seed, and parameters. Preserve valid offline versions
under an explicit version policy. Test legitimate fixed and generated stages as well as rejected ones.

Theme-dependency checks begin in Phase 2b. Start a session on an approved pack that pins theme v1 and
its hashed assets, then create theme v2. Verify the old pack and resumed session still use v1, and that
adopting v2 requires a new pack version and parent approval of that lesson. Reject attempts to overwrite
approved versions or resolve them through "latest". Retire v1: new assignments/sessions using it are
blocked, while the existing session and historical records retain v1. Test missing/hash-mismatched
assets: the lesson pauses with a recovery message rather than silently substituting content. The grading
portion can pass in Phase 2a; A2 is marked passed only after both portions have evidence in Phase 2b.

## A3 — Parent-only studio

Exercise draft list/read, preview, approve, and retire endpoints as anonymous, student, and parent
clients on loopback. Only the authenticated parent may use them. Verify that mutations reject missing
or invalid origins. Localhost location is an additional restriction, not authentication.

## A4 — Complete recovery

Create typed writing, a photo, an audio clip, a video, and a PDF with linked learning/review records.
Back up, restore into an empty environment, and compare records plus media bytes/checksums. Open each
restored file. Verify account recovery and exclusion of old active sessions. Missing/corrupt payloads
must be detected. Exercise scheduled backups as well as the parent download; retained snapshots must
remain restorable after originals are removed from active storage.

## A5 — Redo withdraws mastery

Complete two passing days for a review standard, approve evidence, and confirm mastery. Request a redo
on another related sample and verify mastery is withdrawn, its review schedule is cleared, and fresh
evidence is required. Verify that retries and multiple pending review tasks cannot silently reinstate
an obsolete approval. Document whether valid prior pass days are retained and test that policy.

## A6 — Portable evaluator packet

Export a date/subject selection containing typed writing, photos, and PDF attachments. Disconnect from
the application and open the packet: its index/log and the actual selected files must be usable. Verify
that other subjects/dates are excluded, and state which files appear in print versus accompanying
originals. A button or temporary signed URL is not an included work sample.

## A7 — Every reading title

Display two different titled passages in one stage, including repeated visits to one passage. Verify
that both titles appear exactly once in the saved reading record and the exported packet. Do not log
unseen passages or double-count the session duration when recording multiple titles.

## A8 — Durable in-progress work

Answer incorrectly and then correctly. Verify that both attempts persist and the first attempt remains
the score-bearing one. Test Keep going, Stop for now, reload, close/reopen, offline work, and reconnect.
Retain the session identity, completed questions, question parameters, attempts, and captured evidence.
Prevent duplicate credit on synchronization. Force storage failure and verify the UI does not claim the
work was saved. Test the actual browser storage integration in addition to state transition functions.

## A9 — Listening audio ordering

Start an item with an English instruction and a Spanish listening stimulus. Verify instruction →
stimulus playback, including delayed audio loading, replay, mute behavior, and navigation away during
playback. No stale item should begin playing after navigation, and no instruction should cancel the
stimulus. Separately verify that reading-assessment passage text is never narrated.

Distinguish optional effects/narration from essential listening stimuli. Muting optional audio must
leave the stimulus available through its own controls. Essential-audio mute, blocked playback, missing
files, playback errors, and "I can't hear it" pause the listening item without consuming a scored
attempt, losing prior attempts, or granting completion/mastery. Test explicit unmute/replay and
stop/resume, including interruption during playback; never override mute. A transcript-supported
practice alternative must not count as a passing listening assessment. Lessons that do not assess
listening must remain completable with all audio muted.

A9 is checked in two parts. Phase 2b proves the general rule on the first lesson: narration, sound
cues, and any stimulus play in order through one sequencer, with the delayed-loading, replay, mute,
and navigation cases above; a synthetic listening fixture exercises the essential-audio pause/resume
rules. Phase 7 repeats those cases with a real Spanish listening stimulus on the actual devices. A9 is
recorded as passed only when both parts have evidence.
