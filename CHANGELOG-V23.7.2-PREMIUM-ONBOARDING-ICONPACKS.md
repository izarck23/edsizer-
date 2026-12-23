# Edsizer V23.7.2 — sequential onboarding, desktop fit and Icon Packs access

## Changes
- Reworked the welcome experience into three sequential, swipeable feature screens using the existing Edsizer mini-workspace previews as the hero visuals.
- Added feature-specific headline and description copy, back/next progression, active pagination, and a final Start Creating action. Skip still dismisses onboarding immediately.
- Constrained the desktop intro to a centered 430px app-like frame instead of stretching the onboarding across wide desktop viewports.
- Retained responsive safe-area handling, reduced-motion support, and horizontal scroll-snap.
- Added Icon Packs to the mobile workspace drawer; the existing IconPark page and editor/export controls remain available through the same workspace route.

## QA
- JavaScript lint passed.
- Source verification passed.
- Production static build passed.
- ZIP integrity checked after packaging.
- Browser screenshot capture was attempted but Chromium did not complete in this environment; physical-device visual verification remains outstanding.
