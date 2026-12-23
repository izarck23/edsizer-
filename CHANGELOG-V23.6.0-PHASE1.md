# Edsizer v23.6.0 — Phase 1 Store Studio Pro

## Implemented
- Horizontal multi-slide filmstrip and single-slide focus mode.
- Visual composition presets: top headline, bottom headline, tilted/editorial device, and split panoramic.
- Visual theme swatches for eight existing palettes plus original vector pattern overlays (dots, grid, waves and diagonal) that do not redistribute third-party artwork.
- Optional floating rating pill and existing feature callout pill rendered into artwork.
- Global style sync for layout, typography, frame, and color properties.
- Batch ZIP export of every slide at iPhone 6.9-inch (1320×2868), iPad 13-inch (2064×2752), and Google Play (1080×1920) dimensions, with a JSON manifest.
- Live picture-in-picture preview while inspector fields are focused.
- Explicit Edit Screen / Save Screen workflow. Save Screen persists the local Store Studio project.
- Thumb-friendly mobile preset pills (Fit / Standard / Close-up and S / M / L / XL) plus accessible +/- steppers for range controls.
- Android WebView / standalone install CTA suppression.
- Updated service-worker cache version and production source checks.

## Implementation notes
- Existing project schema is extended compatibly; `rating` is optional and old projects default to an empty rating pill.
- ZIP creation uses Edsizer's existing dependency-free browser ZIP utility to preserve offline operation and avoid a runtime CDN dependency.
- Batch export is sequential to limit peak canvas memory use.

## Verification
- `node --check` passed for all 15 JavaScript source files.
- `python3 tests/verify_source.py` passed: 310 unique HTML IDs, 225 literal DOM references, JSON/CSS checks, and service-worker asset checks.
- Browser viewport testing could not be completed in this environment because local browser navigation is blocked by the execution sandbox. This remains a release gate.
