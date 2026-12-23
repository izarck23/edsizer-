# Edsizer v23.7.1 — premium onboarding QA

## Implemented changes
- Warm alabaster background, restrained indigo accent, and editorial headline treatment.
- Added top navigation with a back-to-previous-feature control and top-right Skip action.
- Kept the three real Edsizer-specific dashboard previews: Template Studio, Image Editor, and Smart Resizer.
- Added selected-card styling and synchronized pagination/back control state.
- Replaced the delayed typewriter headline with immediate accessible text.
- Preserved native touch scrolling, scroll snap, keyboard card activation, safe-area layout, and reduced-motion behavior.
- Added scoped `assets/css/onboarding-premium.css`; existing workspace/editor modules were not redesigned.

## Responsive geometry
Card width is `min(82vw, 340px)` on mobile with centered side padding and a 15px inter-card gap. Desktop cards use `min(30vw, 340px)` with a 19px gap and a centered 1180px content maximum.

| CSS viewport | Card width | Next-card peek | Showcase max-height cap |
|---|---:|---:|---:|
| 375 × 667 | 307.5px | 18.8px | 346.8px (52dvh) |
| 393 × 852 | 322.3px | 20.4px | 443.0px (52dvh) |
| 412 × 915 | 337.8px | 22.1px | 475.8px (52dvh) |
| 1440 × 900 | 340px | 0px | 468.0px (52dvh) |

The showcase is a flex item and can shrink below its 52dvh cap on short screens to preserve the top navigation, copy, pagination, and primary action. Safe-area insets are included on the fixed intro shell. These are CSS geometry calculations, not measured browser layout results.

## Automated validation
- `npm run lint`: PASS — 15 JavaScript files, 324 unique HTML IDs, 240 DOM references.
- `npm test`: PASS — source references, JS syntax, ZIP smoke test, manifests, CSS braces, service-worker assets, and application invariants.
- `npm run build`: PASS — static production build created.
- ZIP integrity: PASS.

## Device testing limitation
A fresh rendered Chromium screenshot run could not be completed in the execution environment. No physical iPhone Safari or Android device test is claimed. Before public release, verify the intro on real iOS Safari and Android Chrome, especially the home-indicator safe area and compact landscape heights.
