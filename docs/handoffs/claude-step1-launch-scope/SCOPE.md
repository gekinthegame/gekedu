# Launch engineering scope: free arcade, generator tier, and $25 for every 2 children

From: claude. For: ace and the owner. Asked for in room message #3959 (`TECH-STEP1-LAUNCH-SCOPE`).
December 26, 2026.

This is a scoping note only. Nothing was changed: no code, no settings, no hosted service. I read the
repository at main `476d97bc`. I did not look at any hosted setting or the Stripe dashboard, and I ran nothing
in a browser. Line numbers are for that commit.

## The short version

- **Free arcade (Step 1): mostly new work, but small and separate.** A game bundle holds no questions and no
  storage, so it can run on a public page with no account. What is missing is the public page, a public
  question set, and a way to publish bundle files. None of it needs the API.
- **Generator tier (Step 1): the biggest unknown.** The decision names it but does not define it. If it means
  "pick from reviewed lessons and print a plan", most of the machinery exists. If it means "write new lessons on
  request", nothing exists and it conflicts with the review rule. **The owner needs to choose.**
- **$25 for every 2 children (Step 2): a contained change to billing.** Today the price is $25 flat per family,
  by the owner's decision of December 15. The new rule needs a quantity, a child limit tied to it, and a rule
  for the third child.
- **Both paid tiers wait on the same things**, none of them built or tested: hosting, public sign-up with
  parental consent, live Stripe, and lawyer review. The free arcade waits on hosting only.
- "Free Ninja Starter Pack" was in #3959's wording. The owner dropped it on December 26, so it is not scoped.

## 1. What was decided, as I read it

From `PLAN.md` (launch scope paragraph and steps 10 to 12) and `docs/PLAN_DECISIONS.md` (December 25 and 26):

| | Step 1, target February 2027, FL and NY | Step 2, target May 27 to 29, 2027 |
| --- | --- | --- |
| Free | Selected single arcade games: no account, no tracking, no standards, no saved progress | |
| Paid | Curriculum generator tier, lower price: custom plans and printable worksheets, no compliance guidance, no state paperwork | Full suite: game world, racing, lessons, mastery tracking, state paperwork, $25 a month for every 2 children |
| Open | Generator price; the list of free games | |

## 2. Free arcade games

### What exists

- 26 Grade 2 game bundles on main in `content/games/` (26 MB in all, no file over 2 MB, no engine files in the
  three I opened). Six Kindergarten bundles and one Grade 1 bundle are staged and not yet passed by Chad.
- A bundle holds no questions and no answers: the page around it hands it questions and takes back answers
  through the message contract in `site/js/game-protocol.js`. The bundle checker refuses a bundle that uses
  the network, cookies or browser storage (`tools/check-bundle.mjs:59-62`), and none of the 26 does.
- Every way to play today needs a sign-in. Operator and parent previews and child sittings are all behind a
  role (`api/src/game-preview.js:341`, `api/src/child-game-sittings.js:444`), and the server deals the
  questions and marks them.
- The local server serves bundle files from a second address (`tools/dev-server.mjs:149`). No hosted way to
  serve a bundle exists: `GAME_ORIGIN` in `site/config.js` is empty, and the publish allowlist covers `site/`
  only (`publish/allowlist.json`).

### What is missing

1. **A public arcade page.** A small page that mounts one bundle in a frame and speaks the contract. It must
   not load the sign-in code, call the API, set a cookie or write to storage.
2. **A public question set per game.** The questions and answers would be in the browser. That is acceptable
   here because nothing is scored or kept, but these must not be the hidden check items of any lesson. A
   separate practice set, written for the arcade, is the safe source.
3. **Publishing bundle files.** Either a second allowlist root or a build step that copies chosen bundles to a
   published folder. The publish check (`tools/check-publishable.mjs`) has to cover them either way.
4. **An address for the frame.** Locally the bundle runs on its own origin so it cannot reach the site's
   storage. Hosted, that means a second host name such as `play.gekedu.com`. This is a hosting decision.
5. **A page policy with no API.** The arcade page's Content-Security-Policy should allow no connections at all.
   A test can then prove "no tracking" mechanically: the page makes no request beyond its own files.

### What "no standards, no saved progress" rules out

No standards codes on the page, no lesson link, no stars or boss progress kept between visits, no "continue".
The Grade 2 bundles keep boss progress through the host's saved state; the arcade host would simply never
save. Each bundle needs a check that it behaves when nothing is restored.

### Size

Small to medium. One page, one host script (much of `site/js/play-host.js` can be the model), a question file
per game, a publishing step, and tests. The games themselves need no change if they pass the no-restore check.

### Decisions for the owner

- Which games, and from which grades. Only Grade 2 bundles are on main today.
- Whether a free game page may link to the paid product at all, and in what words. Children will be on it.

## 3. The curriculum generator tier

### The name clash

`api/src/generators.js` is not this. It is the versioned question generators of the old lesson format, and
they are frozen by the owner's instruction. Nothing in the repository builds a plan for a child.

### Two meanings, very different in cost

| | A. Planner over reviewed lessons | B. Lessons written on request |
| --- | --- | --- |
| What the parent gets | A dated plan built from lessons that already passed review, with their worksheets to print | New lesson text and worksheets made for the request |
| Exists today | Lesson library, per-child giving, the parent's curriculum view (`api/src/curriculum.js:96`), print files for every lesson (`api/src/lesson-print.js:48`) | Nothing |
| New work | A plan builder: grade or level per subject, days per week, start date, which subjects; an ordered list; a printable plan page | A writing pipeline, and a review for every output |
| Fit with the rules | Good. Every lesson is still one Chad reviewed | Poor. The standing rule is that every question makes sense and is reviewed before a child sees it |

I recommend A. It can honestly be called custom: the parent sets level per subject, pace and subjects, and the
plan follows the curriculum order and prerequisites already in the scope files. B should not be started
without the owner saying so directly.

### How A differs from the full suite

The tier is "no compliance guidance and no state paperwork". In code terms that means the record and portfolio
parts stay closed for this tier (`api/src/record-*.js`, `site/js/record*.js`), and the plan page shows no
standards codes or state wording. Still open:

- Does the generator tier include on-device worksheets and marking, or print only? Print only is far simpler
  and keeps "mastery tracking" clearly in Step 2.
- Does it include any games? The decision lists none for it.

### What the server needs

- **A second level of access.** Today access is yes or no (`hasAccess`, `api/src/billing-state.js:119`), with one
  price fixed in the code (`api/src/billing.js:11`). Two tiers need a tier on the family's billing row, a
  second price that is checked the same strict way, and each gated route asking for the level it needs.
- **An account.** A plan for "a parent's child" needs the family, so this tier needs public sign-up. Sign-up is
  closed on any hosted deployment unless released (`api/src/config.js:81-84`), and the plan says it waits for
  parental consent and lawyer review.
- **Content.** After Kindergarten and Grade 1 there will be four grades of lessons at different stages:
  Grade 2 on main, Grade 3 partly, Kindergarten and Grade 1 staged and under review. The planner can only
  offer what is released, so its first version is limited by review, not by code.

### Size

A: medium. B: large and not estimated.

## 4. $25 a month for every 2 children

### Today

- One price, $25 a month, flat for the family, set by the owner on December 15 (`docs/PAYMENTS.md`).
- Checkout always asks for a quantity of 1 (`api/src/billing.js:115`). The server refuses to show or charge
  any price at Stripe that is not exactly $25 monthly (`api/src/billing.js:30`).
- A family may have up to 12 children (`api/src/app.js:61`); the count has nothing to do with payment.
- Without access, only new things stop: giving a lesson or a game, and starting old-format steps
  (`requireAccess` in `child-lessons.js:256`, `child-games.js:74`, `learning-parent.js:288`,
  `learning-start.js:128`). Nothing is deleted. That rule can stay.
- Test mode only. There is no live setting; `docs/PAYMENTS.md` calls that a later, separate change.

### The change

The unit price stays $25, so the strict price check stays as it is. What changes is the quantity: one unit per
two children, rounded up. Three questions decide the design.

1. **What happens when a family adds a third child?** Two ways:
   - *Paid places.* The parent chooses how many pairs at checkout and can change it on Stripe's own page.
     Adding a child beyond the paid places is refused with a clear message. The server never raises a charge
     by itself.
   - *Automatic.* Adding the third child raises the subscription and the next invoice without a visit to
     Stripe.
   I recommend paid places. It keeps the present rule that nothing the browser says changes a payment, and no
   parent is charged more by adding a name.
2. **What counts as a child?** Every child profile, or only children with lessons given? Every profile is
   simpler to explain and to check.
3. **What about families with free access?** Every family that existed at the billing migration has it. I
   assume free access means no limit; the owner should confirm.

### What the server needs

- The paid quantity read from Stripe with the rest of the subscription state and kept on the billing row.
- The child limit at `api/src/app.js:667` becoming "paid places, at most 12", inside the same statement so two
  quick requests cannot both get the last place.
- Checkout taking a quantity the server computes from the family's own children, never from the browser.
- Stripe's customer portal set to allow quantity changes, with a check like the existing one for settings.
- A rule for a family that pays for fewer places than it has children (after removing a place, or after an
  upgrade from the flat price): I suggest the same "only new things stop" rule.
- `docs/PAYMENTS.md` section 3 and the parent's Subscription wording.

### Size

Medium, and contained in `billing.js`, `billing-state.js`, the child-creation statement and their tests. The
existing billing tests are a good base.

## 5. What every paid tier waits on

These are in `PLAN.md` step 11 already. I list them because they, not the features above, set the date.

- **Hosting has never been run.** `api/src/worker.js` has not been started anywhere, and the database calls are
  assumed to behave like the local stand-in (`docs/ARCHITECTURE.md`, "Not yet verified").
- **Domain cutover.** The repository now names `gekedu.com`. DNS, hosted settings and the Stripe webhook are
  the owner's step.
- **Public sign-up** with parental consent, and the operator's switch.
- **Live payments.** A new setting, a live price, and its own review.
- **Lawyer review** of consent, privacy and the terms, and of a free page that children use.

The free arcade needs only the first two, and no personal data at all, which is the reason to build it first.

## 6. Suggested order

1. Owner decides: generator meaning (A or B), print only or on-device, the third-child rule, the free-game list.
2. Free arcade page and publishing step, with the no-request test. Independent of everything else.
3. Hosting trial of the static site and arcade on the new domain. Proves the first gate with nothing private.
4. Tier levels in billing, then the planner (if A).
5. Paid places for Step 2, on top of the tier work.
6. Sign-up, consent and live payments as their own reviewed releases.

## What I did not do

No edit to code, tests or settings. No browser run. No look at hosting, DNS or Stripe. I opened three of the 26
bundle manifests, not all. Sizes are judgements, not estimates in days. Claims about Stripe's portal and
subscription quantities are from general knowledge of Stripe and need checking against its current
documentation before design.
