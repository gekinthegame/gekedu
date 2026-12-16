# Payments: the page (P13) and the removals (P14)

Candidate: branch `stripe-payments-page`, commit a58bbbcff0a15a6e17d5ca9d0958f46f0a149888, on payments version 2 (1cfd871c). Design: docs/PAYMENTS.md, sections 2, 3 and 6; unchanged.
Everything ran against the stand-in for Stripe on this computer. Nothing was sent to Stripe.

| Run | Result |
|---|---|
| npm test | npm-test.log: 672 pass, 0 fail |
| browser check | browser.log: 13 steps pass; pictures/ |
| its first three runs (not kept) | stopped by mistakes of the test: Chrome's own request for a page's icon was counted as a page opened; a child picker was expected in a family of one child |
| removals, server | removals-server.log: 36 of 36 noticed |
| removals, page, attempt 1 | 9 of 10; "the page waits for Stripe" was not noticed, because in that step the server had a fresh answer and did not ask. The step was rewritten |
| removals, page, attempt 2 | 10 of 10 |

The whole browser suite has not been run on this branch; with billing off the page asks one thing more (GET /api/parent/billing, 404), and the last step of the check covers that nothing is shown.

tools/dev-server.mjs: GEK_TEST_STRIPE sends Stripe's requests to a port on this computer. It is read only under GEK_TEST_CONTROL, as the other test settings are.
Not shown to a parent: the three days after the paid time when Stripe does not answer are still the author's proposal.
