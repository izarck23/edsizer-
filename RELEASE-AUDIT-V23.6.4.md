# Edsizer v23.6.4 — Release preparation audit

## Source inspected
- Input: `EDSIZER-V23.6.4-FIXED-SOURCE.zip`
- SHA-256: `8d22223c250519137f95ecd4c5b57b41b587dc6c6e9eb689cd62cb2d8b3311e9`
- Project: static HTML/CSS/JavaScript application with Node development server, PHP contact endpoint, IndexedDB/localStorage persistence and service worker.

## Fixes made
1. Aligned `package.json` version to `23.6.4` and updated the README release heading/current release reference.
2. Updated the static build to publish `DEVICE-MOCKUP-SOURCES.md` and `TEMPLATE-LICENSE-REVIEW.md`, both linked from the application. Added regression assertions.
3. Changed the Node contact endpoint to return HTTP 503 with an explicit unavailable message when no mail transport is configured. It no longer logs submitted personal message contents or claims mail acceptance.
4. Clarified Hostinger deployment instructions: upload `contact.php` separately to PHP hosting. It is intentionally not copied into generic static output because publishing PHP source on static hosting is unsafe.

## Checks run
- `npm run lint` — PASS (15 JavaScript files; 323 unique HTML IDs; 240 literal DOM references).
- `npm test` — PASS (JavaScript syntax, ZIP smoke test, HTML/ID integrity, Store Studio source assertions, persistence hooks, JSON/CSS structure, service-worker references, new contact-endpoint and linked-document assertions).
- `npm run build` — PASS.
- Built HTML local reference check — PASS (30 local references; 0 missing).
- `php -l contact.php` — PASS (no syntax errors).

## Not verified / release blockers
- Browser navigation to the local app is blocked by the available Chromium environment (`ERR_BLOCKED_BY_ADMINISTRATOR` for local HTTP; file navigation did not produce a usable browser session). Therefore route interaction, console/network behaviour, keyboard flows and responsive visual QA were not completed.
- Express dependencies were not installed in this environment; Node HTTP integration testing was not run. `server.js` syntax was checked by the lint script.
- No live PHP mail transport or inbox delivery test was performed.
- No deployed HTTPS host, DNS, SSL, cache headers, PWA install or offline reload was verified.
- No Lighthouse or automated WCAG 2.2 AA audit was run.

## Release status
The source checks and static build pass, and the identified packaging/contact-reporting defects are fixed. This is a production-build preparation, not a certified final release. Do not describe browser, accessibility, mail delivery or live-host verification as passed until those checks are performed against the selected production host and supported devices.

## Follow-up mobile intro layout correction

The portrait onboarding screen was adjusted after reviewing the supplied 686 × 1536 screenshot. The prior mobile rule top-aligned the intro content, leaving a large unused area below it. The updated rule uses safe vertical centering so the content remains reachable when it exceeds the viewport, increases the showcase card width/height, and gives preview images a taller responsive area. The CSS is included in both source and rebuilt `dist` output.

Verification after this change: `npm run lint`, `npm test`, `npm run build`, `php -l contact.php`, 78 local HTML asset references resolved with zero missing, and explicit assertions for the new intro CSS all passed. This does not change the earlier browser/device and live-host verification limitations in this report.
