# Edsizer V16 — Editor, privacy and PWA refinement

- Reworked desktop editor into a bounded three-column workspace with independent tools, canvas and inspector scrolling.
- Added touch-oriented mobile portrait and landscape editor layouts.
- Converted the header brand into an accessible home navigation control.
- Replaced the text-only share control with an accessible share icon; sharing remains explicit and shares only the public app URL.
- Removed the custom install button and delegated installation UI to the browser.
- Replaced “Save backup” with “Save Project”, saving the current editable document to this device's existing IndexedDB workspace. Project download remains available separately.
- Versioned the service-worker cache to V16 and retained safe Edsizer-namespace-only cleanup; user IndexedDB/localStorage are not cleared.

## Security boundary
This static application has no authentication server or backend project API. Local browser storage is isolated to the browser profile, but it is not account-level security. No private project is automatically shared.
