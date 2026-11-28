# Edsizer V12 — Responsive editor and direct template editing

## Template editing
- Tap a text layer on an opened library template to replace its wording immediately.
- Text remains a separate editable layer and can be styled, resized, positioned, rotated, duplicated and deleted from Layers.
- Photo-ready layouts now contain independent photo slots. Tap a slot to add a photo; tap it again to replace the photo.
- Photo layers remain separate from typography and shapes and are preserved by project save/backup.

## Responsive interface
- Reworked application width and content grids for wide desktop and ultra-wide displays.
- Improved tablet, phone and compact-screen spacing and touch target sizes.
- Added large touch-display / Android TV sizing rules and safe-area spacing.
- Kept the mobile bottom navigation and made the editor tools and inspector flow vertically on touch screens.

## Installation
- The in-app Install app control is shown when the app is not already running in standalone mode.
- Uses the browser's install prompt when available and otherwise explains the platform's Add to Home Screen / Install app steps.
- iOS/iPadOS guidance uses Share → Add to Home Screen.
- This is a Progressive Web App installation, not an APK download. Native Android APK packaging and signing is a separate build process.

## Cache
- Service worker shell cache advanced to `edsizer-shell-v12`.
- HTML stylesheet and script URLs use `?v=12` to bypass stale browser assets.
- Activation removes older Edsizer shell caches; user IndexedDB project data is not cleared.

## Verification performed
- JavaScript syntax check passed.
- HTML parse and duplicate-ID check passed.
- Literal DOM reference check passed.
- CSS brace-balance checks passed.
- Project structural smoke checks passed.
- ZIP integrity check performed after packaging.

Real device and browser QA is still required across target Android, Fire OS, iOS/iPadOS, tablet, desktop and TV browsers. Responsive rules alone do not certify every OS/browser combination.
