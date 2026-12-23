# Edsizer v24.3.0 — Store Studio and onboarding UX pass

## Store Studio
- Reworked the editing workspace into a horizontal screenshot filmstrip, a dedicated live artboard, and a separately scrollable inspector.
- Kept the artboard fixed inside its preview region so editing controls do not move the artwork off-screen.
- Reduced toolbar and action button heights and tightened configuration spacing.
- Grouped inspector fields into compact cards with stronger visual separation and clearer input sizing.
- Added responsive layouts for desktop, tablet, portrait mobile, and landscape mobile.
- Moved official store publishing references and device mockup links out of the main workspace and into the global footer.

## Intro / onboarding
- Expanded the intro from three to six feature slides: Template Studio, Image Editor, Smart Resizer, Store Studio, Icon Studio, and Projects.
- Added desktop feature overview layout with a three-column, two-row card grid.
- Kept a swipe-first horizontal carousel for mobile and compact tablet widths.
- Added accessible labels and six working pagination controls.

## Release hygiene
- Bumped app package version and service-worker cache version to v24.3.0.
- Updated cache-busting references for changed CSS and onboarding script.
- Updated automated source checks for the new footer and six-slide intro.
