# Home Wi-Fi link (CL-10)

Status: source and synthetic tests only. Nothing here has been switched on, and no real network,
name, certificate or device has been used. Switching it on, making a certificate and setting up a
phone or tablet each need the owner's word.

## What it is

The local server (`tools/dev-server.mjs`) can open one extra door so that a phone or tablet on the
home Wi-Fi reaches the same server, the same database and the same family as the computer. It is
off unless all four settings are given. With none of them the server is exactly as before.

| Setting | Meaning |
| --- | --- |
| `GEK_WIFI_HOST` | The one name the link answers to, a plain `.local` name |
| `GEK_WIFI_ADDRESS` | This computer's own private home-network address (10.x, 172.16-31.x, 192.168.x); the link listens on it and nowhere else |
| `GEK_WIFI_CERT`, `GEK_WIFI_KEY` | Full paths of the certificate and key for that name; the key readable by its owner only |
| `GEK_WIFI_PORT` | Optional, 1024 to 65535; 8443 if not given |

Some settings without the others, a public or foreign address, a name that is not `.local`, a
certificate for another name, out of date, or not matching its key, a key others can read, or
payments switched on: the server refuses to start, says why, and creates nothing.

## What the link is

- One HTTPS listener (TLS 1.2 or newer) bound to that one address. The two listeners on
  `localhost` are unchanged and stay on the computer only.
- The door (`tools/lib/wifi-link.mjs`): a caller whose address is outside the home network of that
  address gets 403; a request whose `Host` is not exactly `name:port` gets 421. Both before
  anything else is looked at.
- One origin, `https://name:port`, serves the pages and the API together. That origin is the
  link's only allowed origin and its passkey name (RP). A request from any other origin is refused
  as everywhere else in the API.
- Test controls and the `x-test-address` header are never read on the link.

## What is not offered over the link

These answer 404 `not_found` over the link, signed in or not (`closedOnHomeLink` in
`api/src/home-link.js`):

- `/api/signup/…` (new families), `/api/operator/…` (the operator), `/api/parent/recover`
  (recovery code), `/api/stripe/…` and `/api/parent/billing/…` (payments),
  `/api/parent/home-link/code` (asking for a code).
- `/api/parent/export` (downloading the family's data), `/api/parent/family/delete/…` and
  `/api/parent/children/:id/delete/…` (deleting a family or a child): these stay on the computer
  itself. The parent's page over the link shows no download card, no delete card and no
  "Delete child" button.
- `/api/parent/game-previews…` (game previews). The game server listens on this computer alone
  (`127.0.0.1`), so over the link the pages are given no game address (`GAME_ORIGIN` is `null`)
  and `play.html` is served with `frame-src 'none'`. Games over the link would need a design of
  their own.

`/api/session` says `signupOpen: false` over the link whatever the operator has set.

## Adding a phone or tablet

A passkey made on `localhost` cannot be used under the link's name, and the parent's existing
sign-in, passkeys and recovery code must not change. So a device is added with a one-time code.

1. On the computer, the signed-in parent chooses "Add a phone or tablet" on the parent's page
   (`POST /api/parent/home-link/code`, parent only, computer only). The page shows the link's
   address and a code of ten letters and digits.
2. On the device, at the link's address, the parent sign-in page has "First time on this phone or
   tablet?". The parent types the code (`POST /api/home-link/begin`, then the device makes a
   passkey, then `POST /api/home-link/finish`). Both routes exist over the link only.
3. The device is signed in as that parent, with its own passkey for the link's name. From then on
   it signs in with "Sign in with passkey".

Rules of the code:

- It works once. Of two devices finishing with one code, one gets a passkey.
- It ends after five minutes, also for a device that began in time.
- It works only while the parent who asked is still signed in on the computer: sign-out or the
  idle limit ends it, even in the moment the device finishes (the passkey and the device's sign-in
  are written in one step that requires the asker's sign-in to still be there).
- Asking again ends the family's earlier code.
- After five wrong codes every waiting code is thrown away; the parent asks again.
- It is kept in the server's memory only, as a hash; a restart ends it. It is not in the database,
  the activity list, the server's output, any address, or the browser's storage. No migration.
- A refused passkey does not use the code up.

What is recorded: `home_link_code_made` and `home_link_passkey_added` in the family's activity
list, without the code.

## The pages

- `site/js/home-link.js`: the card on the computer (`#home-link-card`, `#home-link-ask`,
  `#home-link-address`, `#home-link-code`, `#home-link-hide`), the form over the link
  (`#home-link-form`, `#home-link-input`, `#home-link-submit`), and the notice shown instead of
  the operator's page over the link (`#home-link-closed`).
- `/api/session` carries `homeLink: 'computer' | 'link'` only when there is a link; the pages draw
  from that. Over the link the parent's page has no payments card and the sign-in page has no
  recovery form and no "create a family account".
- Adding a device is a sign-in like any other: `/api/home-link/finish` is in `SIGN_IN_CHANGES`
  (`site/js/api.js`), so other tabs of that browser are told before and after and clear themselves.
- The look of these screens is plain; styling is Antigravity's.

## Tests (all synthetic)

- `tools/lib/wifi-listener.mjs` opens the listener; `tools/lib/wifi-link.mjs` holds the settings and the door.
- `tests/unit/wifi-link.test.mjs` W1-W4: settings and the door.
- `tests/unit/home-link.test.mjs` H1-H8: the code and the routes, with an in-memory database.
- `tests/api/wifi-listener.test.mjs` L1-L5: the real server with the link on 127.0.0.1 (a switch
  that exists only together with the test controls) and a certificate made for the run.
- `tests/browser/home-link.e2e.mjs`: both screens in Chrome, the "phone" as a separate browser
  context reaching the test name on 127.0.0.1.
- `tests/wifi-removals.mjs`: each safeguard taken out in turn; a named test must fail.

## Not checked by any of this

- A real phone or tablet, a real `.local` name on the home network (whether a Pixel and an iPad
  find it), and a real certificate they trust.
- Whether each device's browser accepts a passkey for a `.local` name.
- That a real passkey is only offered for the name it was made on (the test passkey signs for any
  name; the server's own check of the name is tested).
- The 403 for a caller outside the home network against a real outside caller (it is tested with
  made-up addresses).
- That the tests' own `x-test-address` header is ignored over the link (it is by the code; it exists
  only together with the test controls, never in ordinary use, and no test observes it).
- The code leaving the screen by itself when its five minutes end (the server refuses it then; the
  page's timer is not tested).
