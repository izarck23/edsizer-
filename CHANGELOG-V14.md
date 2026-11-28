# Edsizer V14 — launch focus

- Removed App Flow Builder and Mobile Mockups pages from navigation, dashboard and shipped application code.
- Reworked the first-run welcome into a motion-led brand reveal with real Edsizer workspace screenshots (templates, editor, projects/brand) and reduced-motion support.
- Replaced the rounded legacy app badge with a full-bleed square store icon; regenerated 64/180/192/512/1024 px app assets and the matching SVG favicon.
- Expanded Store Studio presets for Google Play phone/large-screen and feature-graphic canvases, Huawei Android portrait/landscape sizes, and current Apple iPhone/iPad examples.
- Added concise store policy reminders and exported screenshot-board manifest metadata. Presets are sizing aids, not compliance certification.
- Added Google Play, Samsung Galaxy Store, Huawei AppGallery and Apple App Store icon exports with file-size guards; modern iOS single-size 1024 px RGB asset catalog output; updated Android adaptive-icon safe-zone placement.
- Bumped all static asset versions and service-worker cache to v14; activation removes all prior Edsizer-owned caches and precaches the welcome screenshots.
- Updated structural verification for the reduced launch scope.

## Important

This is a source-level launch candidate. It still requires browser testing on real Android/iOS devices, checking store export dimensions/alpha/size, and verifying the latest platform policies before submission.
