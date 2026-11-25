# Parent services portal — registration, records and submissions

Requested by the parent on 2026-11-23: make GEK Education a place where families can manage home-education registration and submit the necessary records through one parent portal. Prepared by Codex as a product and feasibility plan, with official sources checked on 2026-11-23. This document is not an implemented portal or a claim of an available government integration.

Florida is the initial planning assumption because the current project follows Florida standards. The first county/district is awaiting the parent's answer. Other states need their own verified workflows; Florida's rules must not be reused as nationwide requirements.

## What the service offers

One parent dashboard connects the learning product to the administrative work around home education: getting started, keeping records, preparing an evaluation, sending required documents, and keeping proof of receipt. Parents can include work done outside GEK, so the portfolio does not depend on using our lessons exclusively.

| Parent task | Proposed portal behavior |
| --- | --- |
| Get started | Identify state, county and education program; explain the relevant route and gather the information needed for that route. |
| Register for home education | Prepare the notice of intent, let the parent review/sign it, route it through a verified district method, and retain a copy and receipt. |
| Keep the work together | Combine GEK activity records with parent-entered reading titles, writing, photos, PDFs, projects and outside learning. |
| Prepare the annual evaluation | Help the parent choose the applicable evaluation route, assemble a selected portfolio packet, and securely share it with their chosen evaluator when needed. |
| Submit required documents | Preview the exact document and recipient, obtain the parent's send authorization, deliver through a supported channel, and track the result. |
| See what is due | Show each child's registration date, evaluation anniversary, outstanding steps, reminders and receipts. |
| Move or end a program | Provide a separate, verified transfer/termination workflow without erasing the child's history. |

## Florida requirements that shape the design

Florida district home education is registered with the superintendent of the parent's county. The written, parent-signed notice includes the children's legal names, addresses and birthdates and is filed within 30 days of establishing the program. Registration occurs upon receipt; a GEK account is not registration. Annual evaluation has five permitted routes, including a qualifying teacher's portfolio review and discussion with the student. GEK lesson scores are not automatically a substitute. Termination has its own notice/evaluation requirements. [Florida Statutes, section 1002.41](https://www.flsenate.gov/Laws/Statutes/2026/1002.41).

The ordinary annual filing is the evaluation, not every worksheet. Parents keep an activity/reading-title log and work samples, preserve the portfolio for two years, and make it available upon the required inspection notice. Retain both the filings and proof of district receipt. A transfer between Florida districts is distinct from ending home education. [FLDOE Parent FAQs, revised July 2024](https://www.fldoe.org/core/fileparse.php/4866/urlt/ParentHomeEdFAQ.pdf).

Program selection matters: PEP participants register with a scholarship-funding organization and have a different learning-plan/testing submission route. The portal must not direct every family who says "homeschool" into a district notice of intent. PEP support would be a separately specified workflow. [FLDOE PEP FAQs](https://www.fldoe.org/schools/school-choice/k-12-scholarship-programs/ftc/pep-faqs.stml).

For an example of district-specific delivery, Orange County links to separate online registration and annual-evaluation forms and bases evaluation timing on the registration anniversary. These pages establish available parent-facing forms, not an API or permission for GEK to submit on a family's behalf. [OCPS enrollment](https://www.ocps.net/enrollment), [OCPS annual evaluation](https://www.ocps.net/annual-evaluation).

This research has not confirmed a statewide submission API, an authorized third-party filing interface, or any particular district's acceptance of GEK-originated submissions. Those are open integration questions, not features to advertise as working.

## Registration and submission experience

1. The parent chooses the child's jurisdiction and current program/status. A family already registered can add its existing record instead of filing again. Registration and evaluation dates belong to that child and district; they do not come from GEK's lesson calendar.
2. The portal shows the verified procedure, source date, recipient and needed fields. It collects only what the chosen procedure needs, distinguishing statutory fields from any additional district-service questions.
3. The parent reviews the completed document and attachments, corrects details, and signs using a method accepted for that route. Store that exact signed version; later edits create a new version.
4. The submission screen names the recipient, document, attachments and delivery method. Only the parent can authorize a real filing or disclosure of work. An evaluator may supply a report but cannot silently register or terminate the family's program.
5. The portal records what was sent, when, by whom, the document hashes and any delivery/receipt evidence. A successful upload to GEK or acceptance by a mail provider is not district receipt.
6. Reminders and follow-up tasks continue until the appropriate evidence is recorded. Parent-reported receipt and independently verified receipt are labeled distinctly.

Use understandable states: **Draft → Ready for your review → Sent / awaiting receipt → Receipt recorded**. Failed delivery, uncertain delivery and district requests for corrections remain visible. Use "Registered" only when supported by receipt/registration evidence appropriate to that district; do not imply that GEK approves a family or its curriculum.

## Delivery capability, by district

| Available capability | What GEK can honestly offer |
| --- | --- |
| Verified API or permitted integration | Submit the parent's approved packet from GEK, retain the returned reference, and check its status where supported. |
| Verified acceptance of submissions by email | Send the exact approved document/attachments through an authenticated service and retain delivery evidence; district acknowledgment remains a separate event. |
| District requires its own web form/account | Prepare the packet, guide the parent to the official form, and let them attach the resulting receipt to GEK. Show clearly that final submission takes place with the district. |
| Current method not verified | Offer preparation/export and the official contact; do not expose a misleading direct-submit button. |

Do not infer automation permission from a publicly accessible form. Integration verification includes accepted signatures, delegated filing, authentication, attachments, size limits, acknowledgment behavior, and how uncertain delivery is reconciled before retrying. Never require parents to give GEK their district account password merely to simulate an integration.

## Portfolio and evaluator service

Build on the existing Phase 3 evidence/export work. Keep originals, dates, reading titles, and corrections with provenance. Let the parent select a child, date range, subjects and work samples for an export or evaluator invitation. The downloaded packet includes the actual files and a readable index, not only links.

The annual evaluation workflow supports an uploaded report from a parent's existing evaluator and, later, an optional directory or booking arrangement with qualified evaluators. For a teacher-review route, credentials and the required student interaction need a real evaluator workflow; an automatic GEK progress summary does not perform that evaluation. Parent choice of other valid evaluation routes remains available.

Sharing grants access only to the chosen packet, expires when appropriate, and can be revoked. Revoking portal access cannot recall an already downloaded file; explain this when the parent chooses to share. Store the final evaluation separately from the wider private portfolio. Send only the documents needed for the chosen filing or an explicitly approved records request.

## Expansion beyond the existing family pilot

The current application and PLAN.md explicitly serve one child and one parent. A service for other families requires its own account and data-isolation work before public signup:

- Family-scoped parent accounts and child profiles; explicit guardian/evaluator roles and permissions.
- Server-enforced ownership for every record, attachment, export, shared packet and submission job. Knowing a file ID/hash is not access.
- Private authenticated storage and downloads. No children's records, signed forms or receipts in public site assets, IPFS publishing, or Concierge coordination messages.
- Evidence of consent for each disclosure, an audit trail, account recovery, export, retention and deletion behavior, and a privacy review suitable for a public service handling children's records.
- Backups that restore each family's records and files without leaking another family's data; failure/retry handling that never silently duplicates a filing.

This is an explicit product expansion, not something the existing single-family authentication can be assumed to support.

## Delivery sequence and acceptance checks

The parent-service direction is recorded now. It does not change the currently authorized Phase 2b slice 0 work. Claude should link this addendum from the main plan and propose a separate service track rather than silently add public registration to the lesson slice.

| Milestone | Concrete outcome | Required evidence |
| --- | --- | --- |
| P0 — Verify one jurisdiction | County/program selected; current forms, accepted methods and signature/receipt requirements documented | Official sources dated; unresolved integration assumptions listed; no fabricated API |
| P1 — Private records and packet preparation | Parent dashboard, existing-registration record, reminders, selected portfolio export and draft paperwork | Correct child/dates; real attachments; off-site work included; prepared document never shown as filed |
| P2 — Family accounts | Other families can safely create accounts and keep their own records | Cross-family access tests on every data path, evaluator revocation, recovery and restore tests |
| P3 — Pilot a supported filing route | One district's registration/evaluation submission process works end to end | Parent approval of exact packet, accepted delivery method, receipt handling, no duplicate send after retry, failed/uncertain states tested |
| P4 — Evaluation coordination and expansion | Optional evaluator arrangements and additional districts/programs | Verified evaluator workflow; each added jurisdiction independently checked; operational support ownership |

The public service also depends on the project's hosted-authentication, private-storage, backup and operational-readiness work. A local demonstration cannot certify a live government filing. Use synthetic records for development; any real pilot filing needs the parent's specific authorization for that document and recipient.

## Open product decisions

- First county/district (question already sent to the parent); Florida remains an assumption until confirmed.
- Initial service boundary: district home education first; PEP, other states and private-school routes need separate specifications.
- Whether evaluation support starts with parents uploading their own evaluator reports or includes a staffed/partner booking service.
- Who maintains district rules, handles returned/uncertain submissions and supports families; pricing, if any.

No government or evaluator was contacted, no personal information was sent, and no registration or submission was made while preparing this plan.
