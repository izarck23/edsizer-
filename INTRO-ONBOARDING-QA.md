# Edsizer V23.7.0 — Intro screen QA

## Scope
- Replaced the previous intro presentation with a mobile-first three-card onboarding showcase.
- Kept Edsizer's existing multi-file app structure, editor modules, assets, workspaces, and startup flow intact.
- Updated the intro markup in `index.html`, intro styles at the end of `assets/css/polish.css`, and carousel/dismissal behavior in `assets/js/pwa.js`.
- Updated service-worker cache version and cache-busted asset URLs so deployed clients receive the new intro code.

## Design reference review
The requested Pinterest-oriented searches were attempted. Search results did not surface a directly inspectable Pinterest pin, so the visual review used accessible Dribbble onboarding references and SaaS onboarding galleries instead:
- Dribbble, *Modern Mobile App Onboarding UI*: minimal hierarchy, restrained gradient treatment, clear step-by-step presentation.
- Dribbble, *Minimal Onboarding Web Screen UI*: bold value proposition, clear skip action, responsive layout.
- Dribbble, *Onboarding Card*: swipeable onboarding-card patterns.
- SaaS Interface onboarding gallery: real SaaS onboarding examples.
- Dribbble, *Onboarding Web App*: dashboard-led web onboarding references.

The implementation applies the transferable patterns while keeping each preview specific to Edsizer's real tools: template artboard and ratio presets, image crop/adjust controls, and multi-platform resize presets.

## Viewport audit
Chromium viewport emulation at device scale factor 1. Measurements taken after the intro entrance animation settled. `100vh` fallback and `100dvh` override are both present. No document-level vertical overflow was detected.

| Viewport | Header | Showcase | Card | Footer | Vertical result |
|---|---:|---:|---:|---:|---|
| 375 × 667 | 116.3 px | 346.8 px (52% vh) | 330.8 px | 104 px | PASS; CTA y=564–618, Skip y=622–647; document height 667 px |
| 393 × 852 | 132.8 px | 443 px (52% vh) | 417 px | 113 px | PASS; CTA y=744–798, Skip y=802–832; document height 852 px |
| 412 × 915 | 132.8 px | 475.8 px (52% vh) | 449.8 px | 113 px | PASS; CTA y=807–861, Skip y=865–895; document height 915 px |
| 1440 × 900 | 215.4 px | 468 px (52% vh) | 442 px | 115 px | PASS; three cards visible in a centered desktop row; document height 900 px |

### Horizontal carousel geometry
- 375 px: card width 307.5 px; next card begins at x=355.3 px, leaving a clean ~19.7 px peek.
- 393 px: card width 322.3 px; next card begins at x=371.6 px, leaving a ~21.4 px peek.
- 412 px: card width 337.8 px; next card begins at x=388.9 px, leaving a ~23.1 px peek.
- Desktop: all three 340 px cards fit in the centered showcase without awkward stretching.

### Interaction checks
- Clicking pagination dot 3 activates dot 3.
- Clicking card 2 activates dot 2.
- Programmatic horizontal carousel movement to card 3 updates dot 3 through IntersectionObserver.
- Start creating dismisses the intro.
- No JavaScript page errors in the browser harness.
- `node scripts/build.mjs` completed successfully; project lint reported 15 JavaScript files, 323 unique HTML IDs, and 240 DOM references.

## Browser/device limitation
This is a Chromium browser viewport simulation, not a physical iPhone/iPad or Android device lab. It verifies the layout math and interactions at the requested CSS viewport sizes, but does not claim a hands-on Safari/iOS hardware test. Safe-area padding uses `env()` and the fixed-height layout uses `100vh` followed by `100dvh`.
