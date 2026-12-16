# Payments, repaired after Codex's review (PAY-R1 to PAY-R3)

Candidate: `faf6f32` on `stripe-payments-r1`. It is the reviewed payments work, the repair `00cf0f4`, and the
accepted idle sign-out (`e6cdaf0`) merged in. Reviewer: Codex. The sign-out was accepted by Chad and is not for
review again. The report answered here is `docs/reviews/codex/PAYMENTS_V2_IMPLEMENTATION_REVIEW.md`.

| Finding | What changed |
|---|---|
| PAY-R1 | `checkout` asks for the right price before it gives out any address, a stored open page's included. The price must be a test price, active, 2500 usd, once every month, licensed. Otherwise 503 `price_unavailable`; if Stripe cannot answer, 502, and nothing is made at Stripe |
| PAY-R2 | "Everything still works" is said only while access holds. Without access, a failed payment and an unconfirmed renewal each have a sentence of their own |
| PAY-R3 | An end later than the paid month gives the day and says the monthly payments go on until then. Only an end within the paid time says that no more monthly payments will be taken |

The question left open under PAY-R1, whether amount and currency belong in the check, is settled as yes: the
parent decided 25 dollars a month, and a new price is a change of the code (`PROMISED` in `api/src/billing.js`).
A right price is kept for ten minutes, so a price changed at Stripe can still be used for that long.

## Checks, all run by the builder

- `npm test`: 673 passed, 0 failed. Scope and publish checks passed.
- `billing.e2e.mjs`: 15 steps passed, first attempt. Pictures in `pictures/`.
- The whole browser suite: 19 of 19 files passed, each on its first run (`browser-suite.txt`).
- Removals: 50 of 50 noticed, 2 controls passed (`removals.attempt1.log`). The earlier run without Chrome is `removals-server.log`.
- AIslop 0.16.1 over the files changed since `e6cdaf0`: product 96 (18 files), tests 93 (16 files). File lists are beside the results.

## Not shown

No request has gone to the real Stripe and no key was used: Stripe is a stand-in in every check. The run with
Stripe's test mode (P15) comes after acceptance, with test keys the parent puts on the computer. Live payments
need a separate decision by the parent. AG's new stylesheet is not in this candidate.
