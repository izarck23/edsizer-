# EDSIZER V24.1.1 — Icon upload rendering fix

- Reworked imported-image decoding to wait for image load before optional decode confirmation.
- Added Blob URL first-pass loading with a self-contained data-URL fallback for mobile browsers.
- Validated decoded dimensions and actual canvas paintability before adding an image layer.
- Preserved source data URL on the layer for reliable redraw and export.
- Added upload busy-state feedback and clear error messages.
- Added high-quality canvas image smoothing and a visible fallback for unavailable image layers.

Automated source tests, lint, and production build are required before release. Physical Android browser QA remains necessary.
