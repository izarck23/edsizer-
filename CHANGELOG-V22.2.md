# Edsizer V22.2 — Android portrait intro layout repair

- Fixed the root flexbox regression: portrait intro parent now uses a vertical column, preventing the content and footer from shrinking into side-by-side columns.
- Constrained the intro content to the full available mobile width.
- Kept the preview carousel inside the content width and hid its decorative scrollbar while preserving touch scrolling and snap points.
- Bounded preview image heights and retained portrait-friendly previews.
- Preserved the Enter and Skip actions and safe-area spacing.
- Bumped local asset URLs and service-worker shell cache to V22.2.
- Added regression assertions for the portrait flex direction and full-width layout.

Automated source checks are not a substitute for physical Android verification.
