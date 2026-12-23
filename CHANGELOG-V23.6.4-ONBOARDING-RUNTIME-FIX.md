# Edsizer v23.6.4 — onboarding and startup runtime fix

## Runtime correction
- Removed the stale `moreTrigger` reference from `switchWorkspace()`. The More trigger had been removed from the current DOM, leaving a free identifier that caused `ReferenceError` during workspace navigation.
- Kept active workspace state represented by the existing `[data-workspace]` navigation controls.

## Intro/onboarding correction
- Rebuilt the intro screen as a full-viewport flex column using `100dvh` and bottom safe-area padding.
- Removed the faded workspace photograph in favor of a high-contrast CSS radial mesh on `#F8FAFC`.
- Added a centered, scroll-snapping mobile carousel with three accessible pagination controls.
- Switched tablet and desktop layouts to a three-column grid.
- Replaced the third card's projects image with a dedicated vector Store Studio preview.
- Grouped Start creating and Skip to workspace, with both continuing into the existing workspace flow.
- Applied the requested royal indigo `#4F46E5` CTA styling.

## Cache and regression protection
- Bumped CSS and JavaScript asset versions and the service-worker cache key.
- Added source checks for the retired identifier, onboarding content, carousel breakpoints, viewport sizing, CTA styling and Store Studio preview asset.
