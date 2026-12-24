# EDSIZER V24.2.0 — Icon Studio workspace and responsive UX

## Changes
- Rebuilt Icon Studio as a canvas-first responsive layout for desktop, laptop, tablet and mobile.
- Separated the tool rail from the canvas and styled each tool as a clear, accessible card with larger tap targets.
- Removed the properties panel's nested scrolling/sticky behavior so the canvas is not trapped by a separately scrolling tool column.
- Kept the canvas inside a stable, bounded stage; mobile uses a square canvas stage with controls in independent cards.
- Reduced oversized upload and action buttons to consistent compact controls.
- Moved official platform references out of the editing workspace and into the global footer.
- Removed the Fit action's forced page scroll.
- Fixed rectangle/circle/triangle drag geometry so drawing works in every direction.
- Bumped the service-worker cache and asset query versions to ensure browsers receive the new UI.

## Validation
- JavaScript syntax/lint, source smoke tests, CSS structure and local asset checks run as part of the release build.
- Automated checks do not replace physical-device visual QA; Android, iOS and desktop browser interaction should still be confirmed on target devices.
