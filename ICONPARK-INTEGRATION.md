# IconPark integration

Edsizer adds an **Icon Packs** workspace using the official ByteDance IconPark SVG package, `@icon-park/svg` **1.4.2**. The official package metadata identifies the package as Apache-2.0 and the official README documents the pure-SVG function API and the `outline`, `filled`, `two-tone`, and `multi-color` themes.

- Official project: https://github.com/bytedance/IconPark
- Official package: https://www.npmjs.com/package/@icon-park/svg
- Pinned package entry: `https://esm.sh/@icon-park/svg@1.4.2`
- License: Apache License 2.0; full license text is in `licenses/ICONPARK-APACHE-2.0.txt`.

## Loading and performance

This application is intentionally a static HTML/CSS/JavaScript project and has no package manager, bundler, or dependency manifest. To preserve that architecture and avoid adding a framework/build chain, the official package is imported lazily only when the user opens Icon Packs. The page renders a curated catalog of 30 named icons and only requests/render icons needed by the visible catalog. The package is pinned to 1.4.2. **An internet connection is required to load the IconPark package; the IconPark collection is not yet vendored for offline use.** The rest of Edsizer remains local-first.

## SVG security

`assets/js/iconpark.js` uses a strict SVG element/attribute allowlist before the SVG can be previewed, edited, exported, or passed to the existing image decoder. It rejects scripts, event-handler attributes, embedded HTML/foreign objects, unknown SVG elements, external URLs, unsafe data/javascript URLs, style attributes, and external references. This static project has no package manager; therefore no third-party sanitizer dependency was added. The sanitizer is deliberately restrictive and may remove advanced SVG features outside the IconPark artwork subset.

## Editor

The vector editor retains the SVG DOM and individual vector shapes. It supports selecting a path/shape, editing fill/stroke/opacity, background, scale, rotation, horizontal/vertical flip, padding, alignment, reset, undo/redo, and sanitized SVG/PNG/WebP export. WebP export is enabled only where the browser supports actual WebP encoding. The existing raster Icon Studio remains unchanged.

## Attribution

Icon artwork is created and maintained by ByteDance/IconPark. Edsizer is not the creator of the icons. Users may customize the icon artwork in Edsizer's vector editor. The attribution appears in the Icon Packs workspace and Licenses page.
