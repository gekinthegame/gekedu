# Architecture (Phases 1, 2a, and 2b slice 0)

What exists after Phase 1, how it runs on this computer, and how the same logic is intended to run
when hosted. Hosting is **not** set up or tested; see "Not yet verified" at the end.

## Layout

| Folder | What it is | Published? |
| --- | --- | --- |
| `site/` | The public site: static HTML, CSS, and ES modules. No build step, no dependencies. | Only this folder can ever be published |
| `api/src/` | The private API. `app.js` is the whole application (`handle(request, env)`). | Never |
| `api/migrations/` | Numbered SQL files that create the database. | Never |
| `content/` | Lesson packs and theme references (empty until Phase 2a). | Never directly |
| `publish/allowlist.json` | The rule for what may be published. | Never |
| `tools/` | Development server, standards check, publish check. | Never |
| `tests/` | HTTP tests, unit tests, the Chrome check, the clean-checkout check. | Never |
| `inputs/standards/` | Retained standards reference data. | Never |
| `docs/` | Plans, contracts, and recorded results. | Never |
| `.local-data-v2/` | This computer's private data: database, setup code, caches. Ignored by Git. | Never |
| `.local-data/`, `.archive/` | The superseded build's data and source. Not opened by this application. | Never |

## Two origins, as when hosted

`npm start` runs two servers on this computer only (`127.0.0.1`):

- **Site** at `http://localhost:8090`: serves the allowlisted files in `site/`, nothing else.
- **API** at `http://localhost:8787`: the private API.

They are separate origins on purpose, because the hosted arrangement is too: the public site on
`gekeducation.ninja` and the API on `api.gekeducation.ninja`. Cross-origin behaviour (cookies sent with
credentials, CORS, the `Origin` check) is therefore exercised locally instead of being discovered at
deployment. Both local servers refuse requests whose `Host` header is not their own name.

The site finds the API through `site/config.js`. The published file names the hosted API; the
development server replaces that one file with its own address. Nothing else differs.

## The same logic locally and hosted

| Concern | Local (`tools/dev-server.mjs`) | Hosted (intended: Cloudflare Worker) |
| --- | --- | --- |
| Application | `handle(request, env)` from `api/src/app.js` | The same function, called from `api/src/worker.js` |
| Database | `tools/lib/sqlite-d1.mjs`: Node's SQLite behind the D1 call surface (`prepare/bind/first/all/run/batch`) | D1 itself (`env.DB`) |
| Atomic writes | `batch()` wrapped in one SQLite transaction | D1 `batch()`, which is transactional |
| Migrations | `tools/lib/migrate.mjs` applies `api/migrations/*.sql` once each and refuses edited files | `wrangler d1 migrations apply` on the same files |
| Settings | `validateConfig()` on environment values | `validateConfig()` on Worker variables and secrets |
| Site origin | `http://localhost:<port>` | `https://gekeducation.ninja` |
| Cookies | No `Secure` flag (plain http on localhost) | `Secure` set automatically when every site origin is https |
| Setup code | Generated once into `.local-data-v2/setup-code.txt` and shown in the terminal | A Worker secret |
| Files / media | Not built yet (Phase 3) | R2 (Phase 3 / Phase 9) |

The application uses only Web-standard APIs (`Request`, `Response`, `URL`, Web Crypto), so it has no
Node-only code. `tools/` is Node-only and never runs when hosted.

## Sign-in and access model

Since family slice F1 the server holds many families ([FAMILY_TRACK.md](FAMILY_TRACK.md)). The
rules below are what the code does today; the plan and its checks are in that document.

- **Families, children, the operator.** A family has one parent account and any number of
  children. The operator is a separate account that belongs to no family.
- **Sign-up** creates a family: a passkey and a recovery code, in one atomic write. No email
  address, name, or child details are asked for. It works only while two gates are both open: the
  deployment setting `SIGNUP=allowed` (the local server sets it; anywhere else it is closed unless
  set) and the operator's switch (off by default, on a new and on an upgraded database). Both are
  checked when a sign-up starts and again inside the write that creates the family. Limits, each
  enforced inside the statement that takes the place: per network address 5 starts an hour and 3
  families a day; for the whole service 30 unfinished sign-ups at once and 50 families a day.
- **The caller's address** comes from the host (`env.clientAddress`): the connection locally, the
  platform's value when hosted. No request header is read for it.
- **Parent**: signs in with a passkey (WebAuthn). User verification is required. The server checks
  the challenge, origin, relying-party id, signature, and signature counter itself. Sign-in names
  no credentials: the authenticator finds its own passkey, and must return the account's user
  handle, which the server compares with the account the stored credential belongs to.
- **Passkeys from before families existed** may not be findable that way. On a computer a family
  approved, the parent may ask for the older path: the server names that family's pre-upgrade
  passkeys only, ties the challenge to that family and that list, and accepts a missing user
  handle there and nowhere else.
- **Recovery code**: shown once, stored only as a hash, unique across families; the code alone
  finds its family. It opens a 15-minute limited session that can do one thing: register a new
  passkey. Doing so replaces the code and ends that family's other parent sessions. Wrong codes
  are counted against the requester's address (5 in 15 minutes, then a wait that doubles up to an
  hour), never against a family; over the limit a request is refused before its code is looked at.
- **Child**: on a computer their family approved, picks their name (if there is more than one
  child), then four pictures in order. A computer belongs to one family; its approval is a
  long-lived HttpOnly cookie whose hash is stored. Without it the pictures are not checked and no
  names are shown. One child at a time is signed in per computer. Five wrong tries lock that child
  on that computer for 5 minutes or until their parent unlocks it.
- **Operator**: created with a one-time code printed in the terminal while no operator exists
  (15 minutes, single use, stored only as a hash). Its sign-in is a separate cookie (`gek_o`) from
  a family's (`gek_s`), so operator work never happens inside a family session. In F1 it can see
  how many families exist and turn sign-up on or off. It has no route to any family's data. This
  is an application rule, not encryption: whoever holds the database file can read it.
- **Sessions** are random tokens in HttpOnly, SameSite=Lax cookies; only their hashes are stored.
  Each session row states its family and, for a child, its child: that row is the only source of
  "who is asking". Parent 8 hours, student 12 hours, recovery 15 minutes (configurable).
- **Ownership below the routes.** Every family-owned table carries `family_id`; learning tables
  also carry `child_id`, their keys include it, and foreign keys include the owner. Ids chosen by a
  browser (sessions, answers, switches) are unique per child. Code reaches these tables only
  through `api/src/scope.js`, which refuses any statement on them that does not name its family
  (and child); `npm run check:scope` fails if a file prepares a statement any other way.
- **A change from a child's page says which child it is for** (header `X-GEK-For`). The server
  compares that with the signed-in child before the route runs and refuses a mismatch
  (`409 wrong_child`) with nothing written. Every reply to a child names that child
  (`X-GEK-As`), so a page showing someone else discards it.
- **Roles are deny-by-default.** Each route declares who may call it; the router enforces it before
  the route runs. `tests/api/families.test.mjs` holds the written list and fails if the server's
  routes differ from it.
- **Origins**: any request carrying an `Origin` that is not an exact configured site origin is
  refused. State-changing requests must carry an allowed `Origin`. CORS credentials are granted only
  to that exact origin. CORS is a browser courtesy, not the access control; the session is.
- **Audit**: sign-ins, refusals, device and passkey changes are recorded per family, without
  secrets. An event that names no family (a wrong recovery code, a refused sign-up) is in no
  family's log.
- **In the browser.** A child's name is returned only to that child's session, their parent, or
  the chooser on their family's approved computer. The browser keeps, per child: the stage in
  progress and answers not yet confirmed (question ids and answers, labelled with opaque family
  and child ids). It also keeps who is signed in here (opaque ids) and, after signing out with the
  server unreachable, a "signed out here" mark that every page load checks before anything else.
  Separate keys prevent mix-ups on a shared computer; they do not hide anything from someone
  using the same browser profile.
- **Lesson packs: the library (F2).** `library_pack` belongs to no family: lesson files are its
  drafts, the operator releases an exact version, and may withdraw it. A family's `pack_version`
  row means "this family has taken this version": an *own copy* (the text; approved before the
  library) or a *pointer* (no text; the library's hash). What each child may work on is in
  `child_lesson` (`approved` or `stopped`, per child and version). Starting work needs, at the
  moment of writing: the child's row approved, the family's row approved, and no library version
  with the same pack, version and hash withdrawn. Only `api/src/library.js` writes the library,
  and it registers operator routes only (`tools/check-scope.mjs`). Details and checks:
  [FAMILY_TRACK_F2.md](FAMILY_TRACK_F2.md). Migration: `0007_library.sql`.
- **Upgrade.** Before a migration changes an existing database, the local server takes a verified
  backup ([RESTORE.md](RESTORE.md)).

## The lesson (Phase 2a)

- **Packs** are JSON files in `content/packs/`. The local server imports them as library drafts
  at start. The operator reviews and releases a draft; each parent previews and approves a
  released version for the children they choose. Release and approval each name the exact text by
  its hash. A released version, and a family's version, can never change (the database refuses),
  and an edit needs a new version number.
- **Sessions.** Starting a stage pins the pack version and its hash, and the server chooses a seed.
  One unfinished session per lesson, so "Keep going" always returns to the same work.
- **Grading.** The server builds the questions from the pinned pack and seed and grades every
  answer itself. Anything the browser says about correctness is ignored. Mastery and review
  payloads contain no answers.
- **Completion** is one atomic write: stage result, mastery day, mastery, review schedule, and
  activity log together or not at all. A repeat describes the committed result.
- **Mastery** needs a passed check on two different school days (the school time zone's date when
  the server receives the completed check). Reviews then come due after 1, 3, 7, 14, and 30 days.
- **In the browser**, every answer goes into an outbox first and is called "saved" only when the
  server confirms it. Offline means the API cannot be reached; the site itself must still load.
- Code: `api/src/packs.js` (validation, questions, grading), `api/src/generators.js`,
  `api/src/learning.js` (routes), `site/js/lesson.js`, `site/js/outbox.js`, `site/js/studio.js`.

### The open mastery check (Phase 2b slice 0)

- The student's lesson list carries two separate offers: the lesson's next step, and the check.
  The check can be started whatever steps have been done; a pass makes the steps optional.
- Unfinished work is **open** (one per lesson) or **set aside** (one unfinished session per step).
  Starting, returning, and switching go through one route, `POST /api/student/sessions`, as one
  atomic write that ends by recording the switch (`session_switch`). The record's `applied` column
  only accepts 1 and is computed as "the destination is now open", so a write that did not line up
  is undone as a whole.
- Answers and completion are accepted for set-aside work, so nothing arriving late is refused.
- Two new checks per school day per standard, counted in the write that creates the check.
- Every answer to a start, return, or switch request is recorded under the request's own id
  (`session_switch`, or `session_switch_refused` for a refusal), so a repeated request only
  describes its first outcome. A request id can have only one of the two: triggers on both tables
  enforce it inside the write, so two overlapping copies of one request get the same outcome.
- Details and checks: [PHASE_2B.md](PHASE_2B.md), slice 0. Migrations: `0003_open_check.sql`,
  `0004_switch_outcomes.sql`, `0005_one_switch_outcome.sql`.
- Since `0006_families.sql` every rule above holds per child: one open piece of work per lesson
  per child, two checks a day per child, one outcome per switch id per child.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Run the site and API locally; prints the setup code on first run |
| `npm test` | Unit tests and HTTP tests against a freshly started server |
| `npm run test:browser` | Seven Chrome checks: sign-in with a virtual passkey, one whole lesson, two for the open mastery check, two children on one computer, late replies, and the lesson library (needs Google Chrome) |
| `npm run test:clean` | Copy tracked files to an empty folder; start and test there |
| `npm run check:standards` | Validate the standards inventory (`-- --live` compares with CPALMS and rewrites the recorded report) |
| `npm run check:publish` | List what is eligible for publishing; fail on anything unsafe under `site/` |

## Not yet verified

These are assumptions about hosting. None has been tested, and Phase 9 owns them.

1. `api/src/worker.js` has never been run. D1's `batch()`, `RETURNING`, and `ON CONFLICT` are assumed
   to behave like the local SQLite stand-in.
2. Passkeys are bound to the site's domain. Passkeys created on `localhost` will not work on
   `gekeducation.ninja`; the parent re-registers there, and the recovery code path for a restored
   database on a new origin must be designed and tested (Phase 3 and Phase 9).
3. Cookies between `gekeducation.ninja` and `api.gekeducation.ninja` are same-site, so SameSite=Lax
   cookies should be sent. This is believed true and is exercised locally across two ports, but not
   on the real domains.
4. Whether a site published through UCP/IPFS gets a stable https origin on `gekeducation.ninja`, which
   passkeys and the service worker both require.
5. The Content-Security-Policy in `site/index.html` allows `http://localhost:*` for local use; decide
   at Phase 9 whether the published file should drop it.
6. No rate limiting exists beyond the per-action throttles above; hosted abuse protection is undecided.
7. Phone capture needs the site reachable from a phone over https. The local server listens on this
   computer only, so phone capture cannot be tried until that is designed (Phase 3/4).
