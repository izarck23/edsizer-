# QA Report — Edsizer v23.6.2

## Issue from user screenshot
The blocking “Edsizer could not finish loading” card was injected by a global `window.error` listener in `assets/js/pwa.js` before the app readiness flag was checked after any error. The card was not removed when the SPA subsequently became ready, so it could remain visible across workspace navigation.

## Fix implemented
- Recovery card is delayed until 9 seconds after a qualifying JavaScript startup error.
- The app-ready event cancels the timer and removes the card.
- Resource errors and non-fatal background promise rejections do not independently trigger a blocking recovery card.
- Retry button reloads the app.

## Footer
- Added a deep navy/indigo studio footer with high-contrast link colours, hover/focus states and mobile two-column layout.
- Verified the original five required workspace destinations remain present in the HTML.

## Checks performed
- Lint: PASS (15 JS files, 323 unique HTML IDs, 240 literal DOM references).
- Source verification: PASS.
- JavaScript syntax: PASS.
- ZIP smoke test: PASS.
- Footer link preservation: PASS.
- Service-worker cache reference/version checks: PASS.
- Real Android device and Chromium viewport QA: NOT VERIFIED.
