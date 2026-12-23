# Edsizer source review and first-version plan

## What was changed

This was a behavior-preserving file-structure refactor of the supplied archive:

- Moved the original inline CSS into `assets/css/style.css` without intentionally rewriting its declarations.
- Moved the original inline JavaScript into `assets/js/app.js` without intentionally rewriting its application logic.
- Updated `index.html` to load the external CSS and deferred JavaScript files.
- Added `assets/css/responsive.css` for small-screen refinements while retaining the original breakpoints in `style.css`.
- Added a separate PWA registration script, web app manifest, service worker and app icons.
- Added README documentation and this audit/roadmap.

The original HTML element IDs were retained. The supplied archive had empty CSS files, an empty service worker, an empty manifest and an empty README; those missing pieces are now populated.

## Static checks completed

- JavaScript syntax checked with Node.js for `app.js`, `pwa.js` and `sw.js`.
- Confirmed there are no remaining inline `<style>` or inline `<script>` blocks in `index.html`.
- Confirmed all local `src`/`href` references in the HTML resolve to files in this project.
- Compared 119 literal JavaScript element lookups against the HTML IDs; no unmatched literal IDs were found.
- Confirmed 129 HTML IDs are unique.
- Confirmed the manifest parses as valid JSON.

These are static checks, not a substitute for running the app in Chrome/Firefox/Safari or testing each editing/export workflow on a physical Android phone. No claim is made that every browser-specific encoder or export path has been runtime-tested.

## Code review notes and known constraints found in the source

1. The editor is still a single JavaScript file with shared application state. This is intentional for the first safe split; converting it into ES modules would require a separate dependency/refactor pass.
2. Advanced image filters execute on the main thread. Large images may make low-memory phones or older devices feel slow or unresponsive.
3. The source enforces image dimension/pixel/file limits, but device memory and browser canvas limits still vary.
4. IndexedDB/localStorage are browser-local and can be cleared by the browser or the user. Downloaded backups remain important.
5. Screenshot-board page images are session-only and are not included in project backups, as the original UI explains.
6. AVIF, Web Share, canvas encoders, clipboard paste and some file APIs depend on browser support.
7. The generated Android and iOS resource packages are starter assets; they still require validation in Android build tools/Xcode and do not guarantee store acceptance.
8. Google Fonts are loaded externally. The editor's image processing is local, but font requests still require network access unless the font files are self-hosted.
9. AI, accounts, payments, cloud sync and team collaboration are not implemented. The existing Integrations workspace explicitly describes these as future integrations.
10. The service worker caches the same-origin application shell after first load. It does not cache external Google Fonts or promise that every browser API and every export operation will work offline.

## Recommended first-version priorities

Keep v1 local-first and avoid adding a backend until the core editor is stable.

### P0 — before public release

- Run a real-device test checklist for image import, crop, rotate, undo/redo, every export type, batch ZIP, project import/export and IndexedDB restore.
- Test with large photos on low-memory Android devices; show a clear busy/progress state for long operations and prevent duplicate export actions.
- Add a small automated smoke-test checklist and fix any runtime errors discovered in the browser console.
- Verify PWA install prompt, first-load cache, offline reload and service-worker update behavior on HTTPS hosting.
- Add a clear file-size/dimension warning and a recovery message if canvas memory limits are reached.

### P1 — useful, manageable improvements

- Add a few ready-made canvas presets for common social and app-store image sizes, with editable dimensions.
- Add a before/after preview toggle for image adjustments.
- Add visible autosave status and a one-click restore confirmation for the local project.
- Add a recent exports list for the current session, with filenames and dimensions.
- Improve batch progress reporting and identify which file failed without cancelling successful files.
- Add keyboard shortcut hints beside undo, redo and save controls.

### P2 — only after v1 is stable

- Move expensive pixel processing into a Web Worker or OffscreenCanvas where supported.
- Add optional self-hosted fonts for a more fully offline experience.
- Add more tested store-size presets and a reusable local template library.
- Consider cloud accounts or AI only after defining privacy, consent, server-side key protection, costs and a real backend. Do not put secret API keys in frontend JavaScript.

## Suggested release definition

Call the first release a local image and app-asset studio. Do not market it as an AI editor, cloud workspace, vector editor or full offline desktop replacement until those capabilities are actually implemented and tested.


## Product experience upgrade in this archive

The upgraded build adds:
- A Home dashboard with direct workspace shortcuts.
- A dedicated Templates page with six inbuilt starter designs.
- A Mobile mockups page with four screen concept previews.
- Template actions that generate editable canvas artwork and route into the existing editor.
- Page-based navigation and a shared workspace footer.

The new template generator uses the browser canvas and existing local editor state. It does not upload user images or call an AI service. The mobile screen mockups are illustrative previews; they are not licensed device renders or native app prototypes.

## Competitor landscape review (public product pages, 27 Nov 2026)

A limited public-source scan covered Canva, Adobe Express, Pixlr and Figma. This is not an exhaustive scan of every competitor, plan, regional release or logged-in feature. Public feature pages are used as directional evidence only.

- Canva promotes large template/content libraries, Brand Kits, AI-assisted creation and social publishing/scheduling.
- Adobe Express promotes quick actions, resize workflows, brand management, branded templates, collaboration and content scheduling.
- Pixlr exposes a broad raster-editor toolset including layers, masks, selection tools, AI-assisted operations, adjustment and effects.
- Figma emphasizes UI design, interactive prototyping, variables, reusable libraries, collaboration and developer handoff.

Edsizer should not claim any proposed feature is globally unique without a deeper market and patent/product review. Its strongest positioning opportunity is the focused combination of local-first asset preparation, platform-specific app-store outputs, reusable mobile screen starters, multi-size exports and a clear privacy boundary.

Research links:
- Canva: https://www.canva.com/pricing/
- Adobe Express: https://www.adobe.com/express/pricing
- Pixlr: https://pixlr.com/editor/
- Figma: https://www.figma.com/prototyping/
- Figma Dev Mode: https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode-in-Figma

## Verification status

- JavaScript syntax check: passed with Node.js.
- HTML ID uniqueness and local asset references: checked after the page additions.
- Browser interaction, canvas rendering, mobile device testing, offline PWA, accessibility and export workflows: not runtime-verified in a real browser in this environment. Complete the release checklist before production use.


## App Flow Builder implementation update

Added a dedicated App Flow Builder workspace to the premium-upgrade source. It creates three starter screens on first open and supports up to 30 screens, built-in screen templates, image import with file/dimension guards, rename/duplicate/delete, up to 12 hotspots per screen, screen destinations, four transition styles, responsive phone/compact/tablet preview frames, hotspot pointer dragging plus directional positioning controls, tap-through preview, navigation overview, and ZIP export of PNG screen assets plus a JSON flow manifest.

### Verification performed

- JavaScript parser check (`node --check`) passed.
- HTML ID uniqueness check passed (166 unique IDs at time of check).
- Static JavaScript `getElementById` reference check passed (149 literal IDs; none missing).
- Browser runtime automation was attempted with the available Chromium/Playwright environment but navigation to both local HTTP and file URLs was blocked by the execution environment (`ERR_BLOCKED_BY_ADMINISTRATOR`). Therefore browser interaction, visual layout, download behavior and mobile runtime behavior remain unverified here and must be tested in a real browser before release.

### Known boundaries

The prototype canvas uses a 360 × 640 logical coordinate system. Imported images are proportionally contained. Hotspots are navigation overlays and transitions are preview animations; this module does not compile native apps or generate production code. Prototype state is in-memory for the active page session; users should export the ZIP for durable handoff.


## V14 launch scope note

The App Flow Builder and Mobile Mockups described in earlier audit sections are deferred and are not included in the V14 launch build. See CHANGELOG-V14.md for the current scope.
