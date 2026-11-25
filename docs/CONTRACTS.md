# Contracts for later phases

Written in Phase 1 (2026-11-22). These define the shapes and rules that Phases 2a–9 build on. Nothing
here is implemented yet except where "Implemented" says so. Each contract is **version 1, to be
confirmed against real code in the phase named**; changing one later means updating this file first.

Two rules apply to everything below:

- **Server is the authority.** The browser shows and collects; the server decides what counts.
- **Approved things never change.** A change makes a new version. Records point at exact versions.

## 1. Identity, time, and status

- Standards are identified by `subject/code` (for example `math/MA.2.NSO.1.1`), because science and
  computer-science codes share the `SC.` prefix.
- Times are stored as integer milliseconds UTC. A "school day" is the calendar date in `SCHOOL_TZ`.
- **Owners (family slice F1).** A family, a child, a computer, and a sign-in each have a random,
  opaque id that says nothing about the person. Every stored record of a family carries the family
  id; every learning record also carries the child id. Ids that a browser chooses (session,
  answer, and switch ids) are unique **per child**: two children may use the same id without
  colliding or learning of each other. Whose record something is always comes from the server's
  own sign-in record, never from an id in a request.
- A change sent from a child's page carries `X-GEK-For: <family>.<child>`; the server refuses it
  with `409 wrong_child`, before writing, unless that is the signed-in child. A reply to a child
  carries `X-GEK-As: <family>.<child>`.
- **Status is never stored inside an immutable file.** Draft / approved / retired, who approved, and
  when live in the server database, keyed by id + version + content hash. A file's hash must not
  change when it is approved.
- A content hash is the SHA-256 of the file's bytes. Manifests list every file they depend on by
  path, byte size, and SHA-256.

## 2. Lesson pack (confirmed in Phase 2a; theme rules in 2b)

One pack teaches one standard. A pack is a JSON document.

```json
{
  "schema": 1,
  "packId": "math/MA.2.NSO.1.1",
  "version": 3,
  "standard": "math/MA.2.NSO.1.1",
  "title": "Read and write numbers to 1,000",
  "theme": { "themeId": "space-adventures", "version": 1, "manifestSha256": "…" },
  "stages": {
    "learn":    { "items": [ … ] },
    "guided":   { "items": [ … ] },
    "practice": { "items": [ … ], "generators": [ … ] },
    "mastery":  { "items": [ … ], "generators": [ … ], "required": 8, "passPercent": 80 },
    "review":   { "generators": [ … ], "required": 4 }
  },
  "assets": [ { "path": "…", "bytes": 0, "sha256": "…", "role": "visual" } ]
}
```

Rules:

- **Versions are whole numbers that only go up.** An approved `packId` + `version` is immutable. The
  server stores the exact approved bytes and their hash; it never re-reads a "latest" file.
- **States.** *Implemented in family slice F2 ([FAMILY_TRACK_F2.md](FAMILY_TRACK_F2.md)).*
  In the library: `draft` → `released` → `withdrawn`; only the operator releases or withdraws.
  For a child: `approved` ⇄ `stopped`; only that child's signed-in parent approves, stops, or
  brings back, and an approval names the exact version by its hash. A family's own version from
  before the library is `approved` → `retired`. Stopping, retiring and withdrawing block new
  sessions; they delete nothing, and started work finishes on its pinned version.
- **`theme` is required** for any pack released to the student. Validation rejects a pack without
  one. The single exception is a pack marked `"themeExempt": "phase-2a-test"`, which can be approved
  only for synthetic testing and never assigned to the student.
- **A pack pins an exact theme version and its manifest hash.** `"latest"` and bare URLs are
  rejected. Adopting a newer theme version means a new pack version and a new parent approval.
- **Story text lives in the theme, not the pack.** A pack refers to theme copy by slot name (for
  example `missionIntro`), so one theme can serve many packs and a theme change is visible as a
  version change.
- **The theme must suit the subject.** `content/theme-lists.json` holds each subject's list of fitting
  themes (parent-editable). Approval is refused if the pack's theme is not in its subject's list.
- **Answer keys for the mastery check are server-only.** The published copy of a pack contains
  presentation plus the answers needed for immediate feedback in Learn, guided practice, and
  practice. It does not contain mastery-check keys; those stay in the private database. This is
  what makes "neutral acknowledgement only" enforceable, and it means a mastery check completed
  offline is graded when it reaches the server. *Confirmed in Phase 2a: mastery and review payloads
  carry no answer or hint, and their replies never say whether an answer was right.*

### Items

```json
{
  "id": "p3",
  "type": "number-entry",
  "prompt": "How many hundreds are in 462?",
  "narration": { "text": "How many hundreds are in four hundred sixty-two?", "audio": { "ref": "…", "role": "optional" } },
  "visual": { "kind": "base-ten", "value": 462 },
  "answer": { "equals": 4 },
  "hint": "Look at the first digit."
}
```

- `id` is unique within the pack and never reused for different content in a later version.
- A **generated** question is identified by `generator id + generator version + parameters + seed +
  index`. The server picks the seed when the session starts. The same identity always rebuilds the
  same question and the same answer. *Confirmed in Phase 2a, with one change: only the server
  builds questions.* It sends the finished questions to the browser when the session starts and
  rebuilds them from the stored seed to grade. The browser never generates, so it cannot disagree.
- `hint` is never shown during a mastery check.
- Reading-assessment passages carry `"narrate": false`; validation rejects narration audio on them.
- Interactive visuals name a `kind` the engine supports. A pack that names an unsupported kind fails
  validation rather than rendering a blank.

## 3. Theme kit (confirm in Phase 2b)

A theme kit is a folder `themes/<themeId>/v<version>/` containing `theme.json` and its assets.

```json
{
  "schema": 1,
  "themeId": "space-adventures",
  "version": 1,
  "title": "Starhop Explorers",
  "category": "adventure",
  "requiresAccuracyReview": false,
  "suggestedSubjects": ["math", "science", "computer-science"],
  "palette": { "--theme-primary": "#…", "--theme-text": "#…" },
  "copy": {
    "missionIntro": "…", "learnPrompt": "…", "guidedPraise": "…", "gentleRetry": "…",
    "lessonComplete": "…", "masteryNeutralAck": "Got it. Next one."
  },
  "celebration": { "motion": "…", "reducedMotion": "guide-celebrate.png" },
  "audio": {},
  "sources": [],
  "assets": { "backdrop": { "path": "backdrop.webp", "bytes": 0, "sha256": "…", "mimeType": "image/webp", "alt": "…" } }
}
```

Rules:

- `category` is `adventure`, `history`, or `world-culture`. History and world-culture kits have
  `requiresAccuracyReview: true` and a non-empty `sources`; the server refuses to approve a pack
  that uses one until the parent has recorded the accuracy review for that exact kit version.
- `copy.masteryNeutralAck` is required and must not differ by right or wrong answer.
- `celebration.reducedMotion` is required: every celebration has a still form.
- The kit's identity is `themeId` + `version` + the SHA-256 of `theme.json`. Any change to
  `theme.json` or to any asset is a new version in a new folder; `v1/` is never edited.
- **Retirement:** retiring a theme version blocks new assignments and new sessions for every pack
  that pins it. Sessions already started keep resuming on their pinned version. Before the parent
  confirms, the server lists the lessons and due reviews that will be blocked; those reviews are
  reported as "waiting on content", never as missed, and never reduce mastery.
- **Missing or altered dependency:** if a pinned file is absent or its hash differs, the lesson
  pauses with a recovery message. It never substitutes another version.

**Agreement with `docs/ASSET_PLAN.md` (2026-11-22):** the Batch 0 kit (`superheroes` v1) was
revised to this contract: no review or audio status inside hashed files, whole-number `version`,
`schema: 1`, `sources`, and a declared `celebration`. The parent decided that the creative artist
(Antigravity) builds all kits before Phase 2a, rather than on demand. Shared interactive vectors
(`assets/shared/v1/`) take theme colours from CSS variables, so the lesson engine must place them
inline in the page, not load them as image files.

## 4. Audio (confirm in Phase 2b)

Every audio reference states its role:

| Role | Examples | Muted by | If it cannot play |
| --- | --- | --- | --- |
| `optional` | instruction narration, sound cues, celebration sounds | the optional-audio mute | lesson continues; text is always present |
| `essential` | a listening stimulus that is the thing being assessed | only its own control; never overridden | the item pauses; no attempt is used, no credit given |

- One sequencer plays audio in a declared order (instruction → cue → stimulus). Nothing cancels or
  overlaps another sound, and nothing from a previous screen starts after navigation.
- A transcript may support teaching and practice. It cannot earn listening mastery.
- An item with an `essential` stimulus offers play, replay, and "I can't hear it".

## 5. Session (confirmed in Phase 2a)

A session is one sitting of one stage of one pack.

```json
{
  "sessionId": "uuid chosen by the browser",
  "packId": "math/MA.2.NSO.1.1", "packVersion": 3, "packSha256": "…",
  "theme": { "themeId": "space-adventures", "version": 1, "manifestSha256": "…" },
  "stage": "mastery", "seed": "chosen by the server",
  "startedAt": 0, "schoolDay": "2026-12-01", "deviceId": "…", "status": "in-progress"
}
```

- The server **pins** pack version, theme version, and manifest hashes when the session starts.
  Resuming always uses the pins. Cached files alone never authorize starting a session.
- `sessionId` is chosen by the browser so work done offline can be sent later and sent twice without
  being counted twice.
- A session belongs to the signed-in student on an approved device. *Implemented in Phase 1: the
  student session and device approval this depends on.*
- Completing a stage is one atomic write: stage result, attempts, mastery, review schedule, and the
  activity-log entry all commit together or not at all (audit check A1).

- *As built in Phase 2b slice 0:* an unfinished session is either **open** (at most one per pack)
  or **set aside** (at most one unfinished session per step of a pack). The API reports `state` as
  `open`, `set-aside`, or `completed`. Answers and completion are accepted for a set-aside session
  exactly as for an open one; being set aside never causes an answer to be refused, and a late
  answer never reopens it. Starting, returning, and switching are one atomic write that ends by
  recording the switch; a request carries a `switchId` so repeating it changes nothing, and names
  the session it expects to be open so an out-of-date screen cannot set work aside. Every answer
  to such a request, including "nothing changed" and a refusal, is recorded under its `switchId`
  before it is given. A `switchId` has exactly one recorded outcome, a session or a refusal: the
  database refuses the second kind of record (migration `0005`), and decides at the moment of
  writing. A copy of a request that is still in flight when its twin's outcome is recorded is
  answered with that recorded outcome: if the twin was refused, the copy's whole write is undone
  and it is refused; if the twin was carried out, the copy reports that session. A request that
  failed with a server error recorded nothing and may be retried. A new mastery
  check is limited to two per school day per standard, and a review is created only when one is
  due; both are enforced in the write that creates the session.

## 6. Attempt (confirmed in Phase 2a)

```json
{
  "attemptId": "uuid", "sessionId": "…", "itemIdentity": "p3 | generator identity",
  "tryNumber": 1, "answer": { "value": 4 },
  "clientAt": 0, "receivedAt": 0, "correct": true, "assisted": false, "scoreBearing": true
}
```

- **Every submitted answer is kept**, right or wrong, first try or retry. Attempts are append-only.
- **The server decides `correct`** by grading against the approved pack version. A `correct` field
  sent by the browser is ignored (audit check A2).
- **Only try 1 bears score.** Later tries are stored with `scoreBearing: false` and stay visible.
- An attempt is accepted only for an item that belongs to the session's pinned pack and stage.
- A playback failure on an essential stimulus creates no attempt.
- *As built in Phase 2a:* the attempt id is chosen by the browser, so an answer sent twice (a lost
  reply, or the offline queue) is stored once. The database refuses to update or delete an attempt.
  The stage pack format differs slightly from the sketch above: a stage lists `items` and
  `generators` (each with a `count`); the number required is their total, and only mastery and review
  have `passPercent`. See `content/packs/` and `api/src/packs.js`.

## 7. Evidence (confirm in Phase 3)

```json
{
  "evidenceId": "uuid", "kind": "photo", "mimeType": "image/jpeg", "bytes": 0, "sha256": "…",
  "capturedBy": "student | parent-phone", "capturedAt": 0,
  "standard": "…", "sessionId": "…", "itemIdentity": "…",
  "review": { "state": "pending | approved | redo", "by": "parent", "at": 0, "note": "" }
}
```

- `kind` is `writing`, `photo`, `audio`, `video`, or `pdf`. Files are private; only the signed-in
  parent, or the student on an approved device, can fetch them.
- A redo withdraws any mastery that depended on the evidence and clears its review schedule (A5).
- Evidence is never deleted by a redo; the record of what was submitted is kept.

## 8. Activity log and reading record (confirm in Phase 3)

- One entry per completed stage or parent-entered activity: school day, standard, what was done,
  minutes, and the titles of every reading passage actually shown (each title once; A7).
- Entries are written when the work happens. Nothing is ever back-filled to look contemporaneous;
  imported history is labelled as imported, with its source.

## 9. Export packet and backup (confirm in Phase 3)

- **Evaluator packet:** a folder (or zip) with `index.html`, a `files/` folder holding the actual
  selected originals, and `manifest.json` listing each file with its SHA-256. It opens with no
  network and no sign-in. A link is not a work sample (A6).
- **Backup:** the database, every stored evidence file, and every pack version and theme version
  (with all their assets) that any current or historical session pins, **including retired ones**.
  A reference to a live catalogue or a URL is not a backup.
- **Restore** verifies every hash and fails loudly on anything missing or altered. Restored sign-in
  sessions are not revived. Restored accounts must have a tested way to sign in on the new origin.

## 10. Public publishing

- **Implemented in Phase 1:** `publish/allowlist.json` and `tools/check-publishable.mjs`. Only
  regular files under `site/` with an allowed extension, within the size limit, and free of secrets
  or private family strings are eligible. Everything else is denied without needing a rule.
- No tool copies or publishes anything yet. When one is written it must take its file list from
  `listPublishable()` and nothing else, and it must show the exact payload before publishing.
- Draft packs, unapproved or unreviewed theme kits, `assets/review-gallery.html`, answer keys for
  mastery checks, and all family data are never eligible.
