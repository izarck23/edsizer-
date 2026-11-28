# Changelog — V15

## IconPark vector library integration

- Added the Icon Packs workspace using the official `@icon-park/svg` package pinned to 1.4.2, loaded lazily when the workspace is opened.
- Added searchable/category-filtered icon grid and IconPark outline, filled, two-tone and multi-color themes.
- Added an SVG-preserving vector editor with per-shape fill/stroke/opacity, background, scale, rotation, flips, padding, alignment, undo/redo/reset and SVG/PNG/WebP exports.
- Added a strict SVG element/attribute allowlist sanitizer for IconPark artwork and SVG uploads through the existing image-open flow.
- Added IconPark attribution, NOTICE and Apache-2.0 license text/reference.
- Bumped the service worker cache to `edsizer-shell-v15` and added new IconPark files to the app shell.

The static application has no package manager or bundler. The official package is loaded on demand from esm.sh, so IconPark requires an internet connection and is not currently available offline. The rest of Edsizer remains local-first.
