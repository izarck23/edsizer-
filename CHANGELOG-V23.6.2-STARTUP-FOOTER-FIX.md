# Edsizer v23.6.2 — Startup recovery and footer refinement

## Changes
- Reworked the global startup recovery overlay so it does not appear immediately for transient or non-fatal errors.
- The overlay is only shown after a 9-second bootstrap timeout when the app has not set `data-edsizer-ready=true`.
- The `edsizer:ready` event clears any pending recovery timer and removes an already-created overlay.
- Resource-load errors without a JavaScript Error object are not treated as proof of a failed app bootstrap.
- Unhandled background promise rejections remain diagnostic warnings and do not block SPA navigation.
- Redesigned the existing footer with a deep ink/indigo SaaS palette, higher contrast, grouped columns and mobile safe-area spacing.
- Preserved Help, Contact, Privacy, Terms and Licenses buttons and their existing `data-workspace` navigation targets.
- Bumped PWA script/CSS cache-busting references and the service-worker cache version.

## Verification
- `node scripts/lint.mjs`: PASS
- `python3 tests/verify_source.py`: PASS
- `node --check assets/js/pwa.js`: PASS
- `node --check assets/js/app.js`: PASS
- Targeted startup recovery/footer/cache assertions: PASS
- Chromium interactive viewport test: NOT COMPLETED in this environment; browser process did not terminate within the execution timeout.

## Release status
Source-level checks pass. Do not treat this as device-certified until Android/Acode/WebView startup and navigation have been tested on the target device.
