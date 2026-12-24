# Edsizer v24.4.0 — Store Studio, intro and home polish

## Changes
- Fixed mutually exclusive Filmstrip and Single-slide focus mode switching.
- Expanded Store Studio filmstrip thumbnails, preview canvas and inspector layout across desktop and mobile breakpoints.
- Added Google Play Games phone portrait, phone landscape and tablet landscape export presets with game-specific guidance.
- Changed Google Play feature graphic composition to use the uploaded artwork full-bleed at 1024 × 500, without the small centered device treatment or overlay pills.
- Updated onboarding step counters to 01 / 06 through 06 / 06.
- Replaced the Template Studio and Store Studio intro mini-previews with actual workspace screenshots supplied by the project owner. Other intro feature cards remain illustrative previews pending supplied/captured dashboard screenshots.
- Updated the homepage device hero to show real bundled Edsizer template artwork inside phone mockups.
- Refined desktop intro sizing and footer palette.

## Verification
- `node --check` passed for the changed JavaScript modules.
- `npm test` passed: JavaScript syntax, ZIP smoke test, HTML IDs/references, CSS structure, asset paths and existing source regression checks.
- `npm run build` passed and generated the static production build.
- Full interactive browser/device QA is not certified in this report. Test the build on the target Android browser, laptop and desktop before public hosting.
