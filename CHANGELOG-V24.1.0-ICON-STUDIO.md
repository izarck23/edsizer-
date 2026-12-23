# Edsizer V24.1.0 — Icon Studio import and UX repair

## Changes
- Reworked icon import to read selected files into a persistent data URL, decode before insertion, verify image dimensions, and show visible success/error feedback.
- Added a prominent Upload icon action in the canvas toolbar while retaining the import tool and source-upload panel.
- Added explicit support messaging for PNG, JPEG, WebP, SVG, GIF, BMP, and AVIF files up to 20 MB.
- Improved the icon workspace hierarchy: canvas-first workbench, stronger tool states, higher-contrast actions, clearer upload controls, and a scrollable properties panel on wide screens.
- Reworked tablet/mobile breakpoints so the canvas remains prominent and tools stay touch-accessible.
- Added responsive focus-visible states and larger interactive targets.
- Bumped service-worker cache and asset query versions to prevent stale Icon Studio code from being reused.

## Validation
- JavaScript syntax and lint checks.
- Source regression tests including import decoding, upload affordance, responsive layout and all prior V24.0.0 checks.
- Production static build.
- ZIP integrity.

## Limits
- Headless Chromium visual testing could not complete in this build environment; Android physical-device testing remains required.
- Store-specific exports are technical starting points, not guarantees of app-store approval. Review each platform's current official rules and complete native-project integration before submission.
