# Family subscription with Stripe, test mode only

Asked for by the parent in Claude's own session on 2026-12-15: "Build the stripe payments in test
mode", with the Idle Athlete commerce Worker as the model for the structure. Version 2: the parent's decisions of the same day, and Codex's
four findings on version 1 (`docs/reviews/codex/PAYMENTS_DESIGN_V1_REVIEW.md`), written in.
Nothing here uses a live key or puts anything online.

The parent decided on 2026-12-15: without a subscription only new things stop (section 3); one price,
**$25 a month, flat, for the family**, with no yearly plan; the Stripe account is the one Idle Athlete uses.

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
- No subscription: the price each month, and **Subscribe**, which opens Stripe's page. Both only if the price
  at Stripe is the one decided: active, a test price, 25.00 US dollars, charged once every month. The server checks
  that for showing it and again before it gives out any address to pay on. A new price is a change of the code.
- Subscribed: paid until when, and **Manage or cancel**, which opens Stripe's customer portal
  (card, receipts, cancel). Cancelling lasts to the end of the time already paid for.
- A payment failed: what is wrong, and the same button. "Everything still works" is said only while it does.
- An end set for later than the month already paid: the day, and that the monthly payments go on until then.
- Coming back from Stripe: "Checking with Stripe…", then the true state. The address the parent
  returns to proves nothing; the server asks Stripe.
While `BILLING` is `off` none of this is shown and everything works as it does today.
A child never sees prices, a payment state or a link to Stripe.

## 3. Who has access

| Stripe's state of the subscription | Access |
|---|---|
| `active`, `trialing` | yes |
| `past_due` (a payment failed; Stripe may try again) | yes, and the parent is told. It lasts until Stripe changes the state, so the account must be set to end a subscription when its tries are used up; P15 checks that setting |
| `unpaid`, `paused`, `canceled`, `incomplete`, `incomplete_expired`, none, or a state we do not know | no |

`active` says that Stripe counts the subscription as going on, not that every invoice was paid. There is
no trial; `trialing` counts because one could be given by hand at Stripe.

A family may also have **free access**, set by the operator. Every family that exists when the
migration runs is given it, so nobody loses anything by the upgrade.

**Without access** (agreed by the parent on 2026-12-15): the parent signs in, sees and prints
everything already given and all the work done, manages children and subscribes; a child finishes what
was already given. What stops is *new*: giving a child a lesson, in the old format or the new
(`lessons/approve`, `child-lessons/give`), and starting a step, check or review of an old-format lesson
that is not already begun. A worksheet already given can be finished. Nothing is deleted. The child's page says only "Ask your grown-up to look at their page."

## 4. The server

Settings: `BILLING` (`off`, the default, or `test`), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`STRIPE_PRICE`, and a fixed `Stripe-Version` in the code (2025-03-31.basil,
in which the paid period is on the subscription's item, not on the subscription). With `test`,
a key that is not a test key stops the start. There is no `live` value: that is a later, separate change.
Keys come from the environment only: never the repository, a log, a reply, a backup or a room message.

| Route | Who | Does |
|---|---|---|
| `GET /api/parent/billing` | parent | state, prices, whether free access applies |
| `POST /api/parent/billing/checkout` | parent | replies with the address of the hosted page to pay on |
| `POST /api/parent/billing/portal` | parent | makes a portal page; replies with its address |
| `POST /api/parent/billing/refresh` | parent | asks Stripe for the state now |
| `POST /api/stripe/webhook` | Stripe, by signature | one notice |
| `PUT /api/operator/free-access {reference, on}` | operator | gives or takes free access, and is logged. The operator cannot see family ids; the reference is random and the parent reads it out from their page |

The page can never name a price or an amount. Addresses from Stripe
are passed on only if they are `https://checkout.stripe.com/` or `https://billing.stripe.com/`.

**One at a time (PAY-D1).** For one family only one request may speak with Stripe: the one that holds the
*turn*, a random word in the family's row, taken in one conditional write. It asks after taking the turn
and every write names it, so a holder that was overtaken writes nothing. Two answers are therefore
stored in the order in which their questions were put, whatever was delayed, and no clocks are compared. A turn
ends when its work ends, or after a minute if it was never given back. Whoever finds it taken gets 503 `billing_busy`.

**A notice is only a hint.** After the signature is verified the server takes only the customer's id from
it, notes durably that there is something to ask (`hints`), takes the turn and asks Stripe. The answer, the
number of hints it covers and the notice's id are stored in one write. If the turn is taken, Stripe does
not answer or the write fails, the reply is an error and Stripe sends the notice again. A notice for an unknown customer,
or of another kind, is accepted and changes nothing: the other shop on this account has such customers. A notice marked live is refused.

**What counts (PAY-D4).** All subscriptions of the customer are read (`status=all`, a hundred at a time, at
most ten answers; more is "no answer"). Every one must be for this customer and not live, or the whole
answer is refused. *Ours* is one with exactly one item, at `STRIPE_PRICE`. Anything else gives no access and is
ignored. Of several of ours the order is: gives access, still standing (`unpaid`, `paused`), paid for
longest, newest, id. `paid_until` is the item's `current_period_end`; the end is `ended_at`, else `cancel_at`, else
the paid time if `cancel_at_period_end`. More than one standing is shown to the operator, to be repaired by hand.

**One page to pay on (PAY-D2).** The family's random reference is stored before Stripe hears of the
family. The customer is made under an idempotency key from that reference and stored before any page is made. If that reply
is lost for more than a day, Stripe makes a second customer; the first has no page and no subscription and never will.
Nobody can pay on a page whose address was never given out. An address is given out only after the page was
stored, in our turn. So the only page that can be paid is the stored one. In its turn, Subscribe looks at
that page first and at the subscriptions second, so a payment made in between is seen:
- a standing subscription: refused, `already_subscribed`;
- the page is still open: the same address again, and no new page;
- the page was paid, but its subscription is not in the answer: refused, `payment_being_checked`;
- the page has expired, or its subscription has ended: a new page.
A page whose reply or storing was lost was shown to nobody, and expires at Stripe within a day. No key is needed for it.

**When nothing is heard (PAY-D3).** Notices are tried only for a limited time, so access never rests on them
alone. Before anything *new* is begun, by the parent or the child, and when the parent's page is opened, the stored answer must be fresh:
no unanswered hint, less than a day old, the paid time not over; and a refusal less than a minute old.
Otherwise Stripe is asked there and then. If it does not answer, it is asked again after ten minutes at the earliest, and meanwhile the last answer
holds, but **never longer than three days after the paid time** (agreed by the parent on 2026-12-15). After that new things stop until Stripe can be asked. A family that just paid is let in the same way. `answered_at` and `tried_at` are kept apart.

The route is the only one without an `Origin`. It takes no cookie, reads the body as it came (up to
256 KB), and can do nothing except cause that question to Stripe.

## 5. What is stored, and what is sent

Migration `0012_billing.sql`:
- `family_billing` (family data, through `scoped()`): `family_id`, `billing_ref`, `customer_id`,
  `checkout_id`, `subscription_id`, `status`, `paid_until`, `ends_at`, `doubled`, `answered_at`, `tried_at`,
  `hints`, `hints_answered`, `turn`, `turn_until`, `free_access`.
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
| P5 | The question held before Stripe sees it, and held after; a hint meanwhile; equal clocks; a turn that runs out, and its old holder finishing last |
| P6 | The access table, every row, and an unknown state |
| P7 | Family A can neither see nor change B's billing, whatever ids it sends; a child and a signed-out caller get none of it |
| P8 | Two presses at once: one customer, one page. Expired, paid and not yet told of, paid in between; every reply or write lost; overtaken: no second payable page |
| P9 | The page cannot set an amount or price; an address that is not Stripe's is not passed on |
| P10 | Without access: what stops is stopped on the server, what stays works, nothing is deleted; with access again it goes on |
| P11 | Existing families keep access over the upgrade; a failed upgrade changes nothing |
| P12 | What is sent to Stripe is the list in section 5 and no more; the log holds no key and no customer data |
| P13 | Real Chrome: subscribe, come back, cancel, failed payment, Stripe not answering; the child's page shows none of it; 320 px with doubled text |
| P14 | Each safeguard taken out in turn is noticed |
| P16 | All notices lost and only the child comes back: the cancellation is found; so is a payment; Stripe not reachable: asked at most every ten minutes, and three days after the paid time new things stop |
| P17 | 23 subscriptions over several answers, another shop's active price, a mixed one, two of ours, and answers that make no sense |
| P15 | With the parent's test account: one real run in Stripe's test mode with test cards |

## 7. Still open

1. For P15: the account's test keys, put on this computer by the parent. Never in a chat.
Before anything live, separately: the account is shared with Idle Athlete, so parents would see that
business's name on the page to pay on and perhaps on their card statement, and Idle Athlete's own route would be sent notices about
GEK families; terms and refunds; tax; Stripe's notices reaching a server that is online.
