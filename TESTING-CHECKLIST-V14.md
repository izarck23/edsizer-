# Edsizer V14 — pre-release testing checklist

## Automated checks completed in this build workspace

- [x] JavaScript syntax checks (`node --check`)
- [x] HTML parser and DOM ID/reference checks (`tests/verify_source.py`)
- [x] CSS brace checks and CSS parser validation
- [x] Deferred App Flow and Mobile Mockups routes/pages/hooks removed from the shipped interface and app script
- [x] Service-worker cache version bumped to `edsizer-shell-v14`; old cache names beginning `edsizer-` are deleted on activation
- [x] New welcome preview images are included in the offline app shell
- [x] RGB-only PNG encoder tested against a sample image; output decoded as RGB with no alpha channel
- [x] Store screenshot board writes JPEG files and exports a JSON manifest with dimensions/preset guidance
- [x] Store icon exports have target-specific dimensions and size guards

## Manual tests still required before launch

### Android phone (Chrome)

- [ ] Open the deployed app in a fresh tab; confirm the animated welcome appears once for the new release.
- [ ] Check the icon reveal and screenshot cards; tap **Enter Edsizer** and **Skip introduction**.
- [ ] Enable Android's reduced-motion setting and confirm the welcome remains usable without motion.
- [ ] Confirm the bottom navigation has Home, Templates, Editor and More; confirm Store, Icons, Batch and Projects open from More.
- [ ] Open an image, use resize/adjust/layers, export PNG and JPEG, and verify the downloaded files open.
- [ ] Open a template, replace text and a photo, then export.
- [ ] In Store Studio, export one Google Play portrait screen, one landscape screen, one Apple screen, one Huawei screen and the 1024 × 500 feature graphic. Verify exact dimensions and JPEG output.
- [ ] Capture multiple board pages, reorder/delete one, export the ZIP, and inspect `board-manifest.json`.
- [ ] In Icon Studio, export Play, Galaxy Store, AppGallery and Apple icons. Verify dimensions, file sizes, and that Apple's PNG is RGB (no alpha).
- [ ] Test Android adaptive resources in a real Android project/launcher; check circular, squircle and themed-icon appearance.
- [ ] Save a project backup, clear site data, reopen Edsizer, and restore the backup.
- [ ] Install Edsizer as a PWA, relaunch it offline, and confirm the welcome screenshots and core shell load.

### Desktop / tablet / iOS

- [ ] Test 1280px desktop, 1920px desktop, tablet portrait/landscape, and iPhone Safari.
- [ ] Check editor inspector access, keyboard focus, dialog controls and touch targets.
- [ ] Confirm the first service-worker activation deletes previous Edsizer caches and that a reload serves V14 assets.
- [ ] Validate the iOS single-size AppIcon catalog in the target Xcode version and check dark/tinted appearance variants if required.

### Store submission review

- [ ] Verify every screenshot shows the real current app and contains no misleading claims, ratings, rankings or unsupported device chrome.
- [ ] Check the live store consoles for current device sizes, file size limits, screenshot counts, formats and localized asset rules.
- [ ] Upload test assets to each store's draft listing and resolve any validation warnings before production submission.

## Test limitations

The source and static asset checks pass. A headless Chromium launch could not be completed in the build environment, so this package is **prepared for manual device testing**, not yet certified by browser/device QA or actual store upload validation.
