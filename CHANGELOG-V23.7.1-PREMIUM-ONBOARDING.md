# Edsizer v23.7.1 — premium onboarding polish

## Onboarding experience
- Refined the intro canvas to a warm alabaster palette with restrained indigo accents and editorial typography.
- Added a compact top navigation with a previous-feature control and Skip action.
- Moved the Skip action to the top-right to match the focused, step-by-step onboarding reference.
- Added active-card styling and synchronized the back control with the selected carousel card.
- Changed the primary action to a clean charcoal button while retaining Edsizer indigo as the interaction accent.
- Removed the typewriter delay so the headline is immediately available to assistive technology and visitors.
- Preserved all three product-specific dashboard previews and the existing workspace dismissal flow.

## Compatibility
- Added `assets/css/onboarding-premium.css` as a scoped layer; existing editor and workspace styles are unchanged.
- Added the stylesheet to the service-worker app shell and refreshed the cache version.
- Kept native horizontal touch scrolling, CSS scroll snap, pagination controls, keyboard activation, safe-area padding, and reduced-motion support.

## Validation
- `npm run lint`: pass.
- `npm test`: pass after updating stale V23.6.4 onboarding assertions to match the V23.7 onboarding structure.
- `npm run build`: pass.
- Physical-device iOS Safari and Android testing remains a recommended final release check.
