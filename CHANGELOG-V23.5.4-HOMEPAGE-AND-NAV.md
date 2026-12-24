# Edsizer v23.5.4 — Homepage, navigation and About refinement

## Changes
- Simplified the global header by removing redundant Share, Open Image and Export controls from its visible layout. Existing editor-level image selection and export controls remain available.
- Reworked the global footer with clearer brand treatment and direct Help, Contact, About, Licenses, Privacy Policy and Terms of Service navigation.
- Restored footer visibility on mobile and added safe-area spacing so it remains reachable above the fixed bottom navigation.
- Expanded the mobile More menu to include every secondary workspace plus About, Help, Contact, Privacy Policy, Terms of Service and Licenses.
- Made the mobile More menu scrollable on smaller screens; existing workspace navigation closes the menu after a destination is selected.
- Refined the homepage hero previews into layered, rotated device mockups with original sample app screens.
- Rebuilt About Edsizer with a stronger editorial hero, original CSS artwork, product/team identity cards, product principles and a clear integrations section.
- Bumped the service-worker cache version and precached the homepage refresh assets so deployed clients can receive the update.

## Compatibility
- Kept the existing HTML/CSS/JavaScript stack, app.js workspace routing, editor controls, project storage and existing workspace IDs.
- Header controls are retained in the DOM for existing event wiring but hidden from the global header; corresponding workspace controls remain available where needed.
