# Family subscription with Stripe, test mode only

Asked for by the parent in Claude's own session on 2026-12-15: "Build the stripe payments in test
mode", with the Idle Athlete commerce Worker as the model for the structure. Design, version 1, for
Codex's review. Nothing here sets a price, opens an account, uses a live key or puts anything online.

## 1. What is taken from Idle Athlete, and what is not

Taken: the Worker speaks to Stripe itself with `fetch` and form bodies, no library; secrets stay on the
server; the notice's signature is checked with HMAC and a five-minute limit; each notice is recorded
once; the browser is never believed about a payment; only a small, safe status is sent to the page.

Not taken:
- It records a notice as done *before* doing the work, so a failure half way loses it: Stripe's second
  delivery is answered "duplicate". Here the notice and its effect are written in one batch.
- It reads only one `v1` signature. Stripe sends several while a secret is being changed; any may match.
- It passes Stripe's own error text to the browser. Here the page gets a code, and the log no card data.
- Its payment form is on its own page, with Stripe's script. Here the parent goes to Stripe's hosted
  page, so no outside script ever runs on a site children use.

## 2. What the parent sees

On the parent's first screen, a "Subscription" part: the state in one sentence, and one button.
- No subscription: the price as Stripe holds it, monthly or yearly, and **Subscribe**, which opens Stripe's page.
- Subscribed: paid until when, and **Manage or cancel**, which opens Stripe's customer portal
  (card, receipts, cancel). Cancelling lasts to the end of the time already paid for.
- A payment failed: what is wrong, until when access lasts if known, and the same button.
- Coming back from Stripe: "Checking with Stripe…", then the true state. The address the parent
  returns to proves nothing; the server asks Stripe.
While `BILLING` is `off` none of this is shown and everything works as it does today.
A child never sees prices, a payment state or a link to Stripe.

## 3. Who has access

| Stripe's state of the subscription | Access |
|---|---|
| `active`, `trialing` | yes |
| `past_due` (Stripe is trying the card again) | yes, and the parent is told |
| `unpaid`, `paused`, `canceled`, `incomplete`, `incomplete_expired`, none, or a state we do not know | no |

A family may also have **free access**, set by the operator. Every family that exists when the
migration runs is given it, so nobody loses anything by the upgrade.

**Without access** (proposed, for the parent to decide): the parent signs in, sees and prints
everything already given and all the work done, manages children and subscribes; a child finishes what
was already given. What stops is *new*: giving a lesson, and starting a new day's lesson. Nothing is
deleted. The child's page says only "Ask your grown-up to look at their page."

## 4. The server

Settings: `BILLING` (`off`, the default, or `test`), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`, and a fixed `Stripe-Version` in the code. With `test`,
a key that is not a test key stops the start. There is no `live` value: that is a later, separate change.
Keys come from the environment only: never the repository, a log, a reply, a backup or a room message.

| Route | Who | Does |
|---|---|---|
| `GET /api/parent/billing` | parent | state, prices, whether free access applies |
| `POST /api/parent/billing/checkout {plan}` | parent | makes a hosted Checkout page; replies with its address |
| `POST /api/parent/billing/portal` | parent | makes a portal page; replies with its address |
| `POST /api/parent/billing/refresh` | parent | asks Stripe for the state now |
| `POST /api/stripe/webhook` | Stripe, by signature | one notice |
| `PUT /api/operator/families/:id/free-access {on}` | operator | gives or takes free access, and is logged |

`plan` is `monthly` or `yearly`; the page can never name a price or an amount. Addresses from Stripe
are passed on only if they are `https://checkout.stripe.com/` or `https://billing.stripe.com/`.

**One family, one customer, one subscription.** The customer is made with an idempotency key derived
from a random billing reference, and stored before Checkout is made. Checkout is refused with a
subscription that has not ended; the family's earlier open Checkout page is ended first. If two were
paid all the same, access follows the better one and the operator's overview shows it, to be repaired by hand.

**A notice is only a hint.** Stripe does not promise the order of notices. After the signature is
verified the server takes only the customer's id from it, asks Stripe for that customer's subscriptions,
and stores what it is told. Each answer carries the moment it was asked for, and an older answer never
replaces a newer one. The notice's id is stored in the same batch. If anything fails the reply is 500
and Stripe sends it again. A notice for an unknown customer, or of another kind, is accepted and changes nothing.
A notice marked live is refused.

The route is the only one without an `Origin`. It takes no cookie, reads the body as it came (up to
256 KB), and can do nothing except cause that question to Stripe.

**If Stripe cannot be reached**, access stays as last stored. If the paid time ended more than three
days ago and no newer answer exists, the server asks again when the parent's page is opened; it does
not take access away on its own guess.

## 5. What is stored, and what is sent

Migration `0012_billing.sql`:
- `family_billing` (family data, through `scoped()`): `family_id`, `billing_ref`, `customer_id`,
  `checkout_id`, `subscription_id`, `status`, `plan`, `paid_until`, `ends_at`, `asked_at`, `free_access`.
- `billing_notice`: notice id, kind, when. No content.
- One new reason to look across families, `find-billing-customer`, used in one place.

To Stripe go the random billing reference, the chosen price and the two return addresses. Never a
child's name or number, a family id, or anything learned. The parent types their email address, name and card on
Stripe's page. We do not ask Stripe for them, keep them or show them.

## 6. Checks

All without Stripe, against a stand-in that speaks the same protocol and can delay, repeat, reorder and fail.

| # | Check |
|---|---|
| P1 | `BILLING` off: no new part on any page, the routes answer 404, nothing is limited, no request leaves the computer |
| P2 | A live key, a missing setting or a malformed price id stops the start, and the message does not show the key |
| P3 | Signature: wrong, missing, too old, changed body, one right among several; a live notice is refused |
| P4 | A notice twice, two at once, and out of order give one right state; a failure half way is repaired by the second delivery |
| P5 | An older answer that arrives last does not replace a newer one |
| P6 | The access table, every row, and an unknown state |
| P7 | Family A can neither see nor change B's billing, whatever ids it sends; a child and a signed-out caller get none of it |
| P8 | Two presses of Subscribe make one customer and leave one open page; with a live subscription it is refused |
| P9 | The page cannot set an amount or price; an address that is not Stripe's is not passed on |
| P10 | Without access: what stops is stopped on the server, what stays works, nothing is deleted; with access again it goes on |
| P11 | Existing families keep access over the upgrade; a failed upgrade changes nothing |
| P12 | What is sent to Stripe is the list in section 5 and no more; the log holds no key and no customer data |
| P13 | Real Chrome: subscribe, come back, cancel, failed payment, Stripe not answering; the child's page shows none of it; 320 px with doubled text |
| P14 | Each safeguard taken out in turn is noticed |
| P15 | With the parent's test account: one real run in Stripe's test mode with test cards |

## 7. For the parent to decide

1. What stops without a subscription (section 3).
2. Prices; per family, as proposed here, or per child; a free trial or not. For the tests any amounts do.
3. For P15: opening the Stripe account and putting its test keys on this computer. Never in a chat.
Later and separately: live mode, terms and refunds, tax, and Stripe's notices reaching a server that is online.
