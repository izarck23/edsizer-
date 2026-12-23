# Edsizer v23.6.1 — Store Studio Pro Upgrade

## Store Studio changes
- Added Titanium, Midnight and Clay White device frame finishes while retaining compatibility with legacy `light` and `dark` project values.
- Added Flat, Left Tilt and Right Tilt perspective settings, persisted per slide and included in style synchronization.
- Added layered ambient device shadows and retained vector-rendered bezel, camera and Dynamic Island-style cutout details.
- Added up to six glass-style floating callout overlays per slide, with rating, feature and zoom callout presets and remove controls.
- Added a panoramic filmstrip view toggle that expands the slide strip horizontally across the workspace.
- Added direct artboard text editing: clicking the headline/subheadline region while Edit Screen is active opens an in-place contenteditable overlay on the artboard.
- Preserved existing theme/layout thumbnail pickers, local project persistence, slide exports and multi-store ZIP export.
- Added responsive sticky toolbar, touch-sized callout inputs and safe-area spacing.

## Export implementation note
The project retains its existing dependency-free local ZIP writer (`assets/js/core/zip-utils.js`) rather than adding a remote JSZip runtime dependency. Multi-store export continues to render all slides at the exact configured native dimensions and packages them in organized folders with a JSON manifest.

## Verification
- JavaScript syntax checks: passed.
- Source structural and DOM-reference checks: passed.
- ZIP creation smoke test: passed.
- Static production build: passed.
- Manual visual verification in real mobile/desktop browsers: not performed in this environment.
