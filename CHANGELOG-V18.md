# Edsizer V18 — Store Studio repair and launch preparation

Date: 28 November 2026

## Store Studio
- Hardened screenshot import with MIME/extension normalization, file-size checks, actual image decoding and clearer per-file import feedback.
- Fixed image decode timing by attaching load/error handlers before assigning the image source and using `HTMLImageElement.decode()` where available.
- Fixed the screen-fit selector remaining disabled after a slide was imported.
- Added per-slide screen zoom and horizontal/vertical crop controls so users can fit different source screenshot ratios into each target store format.
- Added original generic laptop frame artwork and a phone + tablet + laptop multi-device composition, alongside phone, Android, tablet, duo and frameless options.
- Kept store-size export presets and existing local IndexedDB project data. Existing `store-studio-v17` projects remain readable.

## Navigation and layout
- Confirmed the top header and footer remain separate sibling regions outside the page shell/main content.
- Kept Projects & Brand Kit as a separate workspace from image editing controls.
- Improved touch scrolling, slide strip navigation, mobile artboard sizing, inspector controls and landscape layout.

## Legal and licensing
- Replaced short placeholder privacy/terms copy with expanded launch drafts in the app and standalone Markdown files.
- Added third-party device mockup source and template licence reviews.
- Kept the 24 original Edsizer-authored editable templates. Third-party template packs were not imported because the reviewed free sources did not provide a safe redistribution grant for bundling into an end-user editor.
- Added source links and licence caveats for users to obtain external device assets themselves.

## PWA/cache
- Bumped the app-shell cache to `edsizer-shell-v18` and all versioned CSS/JS query strings to `v18`.
- Service worker continues to remove only old `edsizer-*` Cache Storage entries; it does not clear IndexedDB or localStorage project data.
- Added revalidation/no-store hosting headers for the HTML entry point, service worker and manifest.

## Remaining launch gates
- Replace legal operator/address/jurisdiction placeholders and confirm hosting provider, hosting region and log-retention details.
- Obtain local legal review of the policies.
- Complete interactive browser tests on real Android, iOS, tablet and desktop devices, including large-image memory tests and screen-reader/keyboard checks.
- Confirm production HTTPS, CSP, host headers and deployed service-worker update behavior on the actual hosting provider.
