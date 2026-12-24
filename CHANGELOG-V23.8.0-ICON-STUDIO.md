# Edsizer V23.8.0 — Dedicated Icon Studio

## Replacement
- Replaced the previous Icon Studio controls embedded in the Image Editor sidebar with a dedicated workspace and icon-only tool rail.
- Preserved the Image Editor page and the existing navigation destinations.
- Added editable vector-style shapes, text, freehand pen paths, image layers, layer ordering/deletion, selection/move, undo/redo, reset, grid and safe-area guides.
- Added image import with non-destructive fit/fill placement, centering and scaling.
- Added live small-size, home-screen, store-listing and adaptive-mask previews.
- Added platform-aware validation notes and PNG/SVG plus platform bundle ZIP export, including Android adaptive foreground/background starter assets.

## Platform sources checked (2026-12-22)
- Google Play listing icon: 512 × 512, 32-bit PNG with alpha, maximum 1,024 KB — [Google Play Console Help](https://support.google.com/googleplay/android-developer/answer/9866151).
- Google Play design details: sRGB, 512 × 512, 32-bit PNG, 1,024 KB, full-square artwork with store-applied mask — [Android Developers](https://developer.android.com/distribute/google-play/resources/icon-design-specifications).
- Apple icon guidance: iOS/iPadOS/macOS square 1,024 × 1,024 artwork; sRGB is supported and Xcode asset catalogs are the documented integration path — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/app-icons/) and [Xcode asset catalog](https://developer.apple.com/documentation/xcode/configuring-your-app-icon).
- Apple documentation does not establish a single universal asset catalog payload for every Apple platform; export remains an artwork master and must be validated in the target Xcode project.

## Verification
- `node --check` passed for the main app and Icon Studio modules.
- `python3 tests/verify_source.py` passed, including HTML ID/reference checks, CSS structure, local service-worker assets, JS syntax and ZIP smoke test.
- Build output is generated from source using `npm run build`.
- Store submission is not certified by the in-browser preflight; Android OEM masks, Apple Xcode integration and each store's current seller portal checks remain final validation steps.
