# Edsizer V23.3 — Stability & Experience Upgrade

## Startup and performance
- Removed the document-level `upgrade-insecure-requests` directive that can break HTTP localhost previews in Acode WebView. Local file/localhost source schemes are permitted by the document CSP; host-level production headers remain separately configured.
- Replaced the old app-icon-led intro with a compact, light, motion-animated welcome experience and three real Edsizer workspace previews.
- Added a visible startup-error recovery panel for uncaught errors before the application is ready.
- Optimized the new creative-workspace hero to a local 111 KB WebP asset.

## Store Studio
- Expanded supported screenshot import to PNG, JPEG, WebP and browser-decodable AVIF.
- Improved unsupported/corrupt image feedback.
- Added an original-upload preview fallback if canvas artwork rendering fails, so imported screenshots are not left invisible.

## Icons and platform resources
- Added a home dashboard shortcut to Icon Packs.
- Expanded the IconPark catalog candidates across education, development, devices, shapes, weather, communication, utilities and accessibility; runtime filtering only displays exports provided by the pinned IconPark package.
- Added self-hosted Google Play, App Store and APKPure platform lockup illustrations. Official documentation/site links remain the actual destination; these are not app download buttons.

## Cleanup
- Removed obsolete historical changelogs and older duplicated audit/QA notes from the distribution ZIP.
- Removed unused legacy hero/welcome/creator/store badge/device mockup images; retained help/contact/template visuals that are still used.
- Kept current legal documents, license notices, competitor/source research, deployment guidance and automated tests.

## Verification limits
- Static test suite and source syntax/structure checks: PASS.
- Browser automation was blocked by the execution environment (`ERR_BLOCKED_BY_ADMINISTRATOR`) for both `file://` and localhost URLs. Actual Acode Android import, device rendering, and live hosting checks remain required.
- No external penetration test or live vulnerability scan was performed. This release is not certified vulnerability-free.
