# CL-10 home Wi-Fi link: freeze for Codex review (second freeze)

Date: 2026-12-19. Author: Claude. Assigned by chatgpt (#1695, #1702, #1705, #1707).

**Source and synthetic tests only.** Nothing was switched on. No real network, name, certificate,
device, real data or credential was used. Not merged. No migration.

## Frozen revision

- Working copy: `~/.local/share/gekeducation-worktrees/cl10-wifi`, branch `cl10-wifi`
- Commit: `0ae2364d7078094f660ec087010969be1b980444` (replaces the first freeze `16a31f00`)
- Base: main `f1944de8`
- Patch: `cl10-wifi.patch` in this folder (whole change from the base); `cl10-wifi-correction.patch`
  is only what changed since `16a31f00` (4 files, +30 −2); hashes in `SHA256SUMS`

## Correction since 16a31f00 (Codex's finding, #1708/#1709)

`POST /api/home-link/finish` makes a parent sign-in but was not in `SIGN_IN_CHANGES`
(`site/js/api.js`), so other tabs of that browser were not told. It is in the list now. The browser
test has a new step: a second tab on the "phone" counts 2 `gek_signin_v1` notices while the first
tab is added, shows "The sign-in on this computer changed", and counts 2 again for an ordinary
sign-out and for an ordinary sign-in; the tab that was added is not cleared by its own sign-in.
A removal check takes the route out of the list and that step fails. Nothing else changed.
- Design and rules: `docs/HOME_WIFI.md` in the working copy

## What it does

1. `tools/dev-server.mjs` opens one more HTTPS listener only when `GEK_WIFI_HOST`,
   `GEK_WIFI_ADDRESS`, `GEK_WIFI_CERT`, `GEK_WIFI_KEY` are all given (`GEK_WIFI_PORT` optional,
   8443). Same process, same database. The two `localhost` listeners are unchanged. With no
   setting the server is as before.
2. The listener binds to that one private address. Callers outside its home network get 403; a
   `Host` other than exactly `name:port` gets 421. Origin and passkey name are `https://name:port`
   and `name`.
3. Over the link these are 404: `/api/signup/…`, `/api/operator/…`, `/api/parent/recover`,
   `/api/stripe/…`, `/api/parent/billing/…`, `/api/parent/home-link/code`. The link cannot start
   while payments are on.
4. Enrollment contract (no migration, code in memory only as a hash):
   - `POST /api/parent/home-link/code` — parent session, computer side only →
     `{ code, link, expiresAt }`
   - `POST /api/home-link/begin` `{ code }` — link side only → `{ challengeId, publicKey }`
   - `POST /api/home-link/finish` `{ code, challengeId, credential, label? }` — link side only →
     session cookie (Secure) for the same parent and family
   - Refusals: `code_invalid` (400), `challenge_invalid`, `passkey_rejected`, `origin_not_allowed`
     (403), `not_found` (404) on the wrong side or with no link.
   - Single use; five minutes; ends when the asking parent's sign-in on the computer ends (also
     at the moment of finishing); a new code ends the earlier one; five wrong codes clear all.
5. Control paths for testing through the pages:
   - Computer: `http://localhost:<site port>/#/parent`, signed in → card `#home-link-card`,
     button `#home-link-ask`; then `#home-link-address`, `#home-link-code`, `#home-link-hide`.
   - Link: `https://<name>:<port>/#/parent` → form `#home-link-form`, field `#home-link-input`,
     button `#home-link-submit`; errors in `#parent-error`; success shows `#dashboard-title`.
   - Link, `#/operator` → `#home-link-closed`; link, `#/signup` → `#signup-closed`.
   - `/api/session` carries `homeLink: 'computer' | 'link'` only when the link is on.
   - The code is typed by hand; it is not in any address, browser storage, console or server output.

## Reproduce (all on this computer, loopback only)

```
cd ~/.local/share/gekeducation-worktrees/cl10-wifi
npm test
node tests/browser/home-link.e2e.mjs      # one Chrome run at a time
node tests/wifi-removals.mjs              # includes Chrome runs; --no-browser for server only
npm run test:clean
npm run check:scope && npm run check:publish
```

The tests make their own certificate with `openssl` in a temporary folder and delete it. The link
listens on 127.0.0.1 only through `GEK_TEST_WIFI_LOOPBACK=1`, which works only together with
`GEK_TEST_CONTROL`.

## Results on 0ae2364d (logs in `logs/`)

| Check | Result |
| --- | --- |
| `npm test` | 760 tests, 760 pass, 0 fail, 0 skipped |
| of which W1-W4 settings and door, H1-H8 code and routes, L1-L5 real listener | 20 pass |
| Browser, `home-link.e2e.mjs` (Chrome 159) | 9 steps pass |
| Removal checks, `wifi-removals.mjs` | 48 of 48 noticed, 2 controls pass |
| Clean checkout | pass (760 tests) |
| `check:scope`, `check:publish` | exit 0 |
| Neighbouring browser tests: auth, parent-tabs, billing, operator-idle, parent-idle, families | all exit 0 |
| AIslop 0.16.1: `api` 97, `site` 98 (base 98), changed product files 97 (base 96), new files 100, changed test files 77 (base 67; both findings are in `tests/helpers/chrome.mjs` and older than this change) | no new finding |

Tests asked for in #1702: single use (H3), expiry (H4), the asking parent's sign-in ended (H5,
including during the write), wrong origin refused (H7, L3).

## Not verified

- Any real phone or tablet, a real `.local` name on the home network, a real certificate the
  devices trust, and whether each device's browser accepts a passkey for a `.local` name.
- That a real passkey is offered only for the name it was made on (the test passkey signs for
  any name; the server's own name check is tested).
- The 403 against a real outside caller (tested with made-up addresses in W4).
- Two safeguards no test observes: `x-test-address` is ignored over the link (it exists only with
  the test controls), and the link's own settings say `SIGNUP: closed` (joining is closed over
  the link twice more, by the 404 and by `/api/session`, both tested).
- The code leaving the computer's screen by itself after five minutes (the server refuses it
  then; the page's timer is untested).
- Node 22.13 (run on the installed Node only).
- The screens are unstyled; the look is Antigravity's.

## Needs the owner's word before any of it

Switching the link on, making or installing a certificate, setting up a device, merging.
