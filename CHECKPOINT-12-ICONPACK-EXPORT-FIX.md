# Edsizer V23.5.3 — Checkpoint 12 Icon Packs Export Fix

**Prepared:** 8 December 2026  
**Baseline:** Checkpoint 11 hosting candidate  
**Scope:** Icon Packs workspace SVG, PNG and WebP exports only.

## Root cause found

`transformedExportSvg()` referenced an undefined variable named `scale` while building the SVG transform string. The variable caused a `ReferenceError` before an export file could be created. Both raster formats depend on this same transformed SVG, so PNG and WebP exports were affected as well as SVG.

## Fixes applied

- Replaced the undefined `scale` reference with the in-scope `contentScale` value, applying requested size, padding, rotation and flip settings consistently.
- Added a clear guard when no icon is selected.
- Improved download handling by attaching the download anchor to the document before clicking it.
- Kept the generated object URL alive for 30 seconds to reduce premature revocation on mobile browsers.
- Added non-empty Blob validation and clear export-ready/error status messages.
- Advanced the IconPark script URL and service-worker cache namespace to `edsizer-shell-v23-5-3-r12`, ensuring installed PWAs request the corrected module.
- Added regression assertions for the undefined-variable regression, transform output, download lifecycle and cache refresh.

## Verification completed

- Full included `tests/verify_source.py`: PASS.
- `node --check assets/js/iconpark.js`: PASS.
- Focused transform-expression runtime test covering scale, horizontal flip and rotation: PASS.
- Existing HTML IDs (288) and literal DOM references (211): preserved and verifier PASS.
- Existing IndexedDB, modularization, CSS and service-worker source checks: PASS.
- `php -l contact.php`: PASS.

## Limitations

The browser automation environment has not been used to complete an end-to-end click/download test in a real browser or Android device. The IconPark package itself is loaded at runtime from `esm.sh`, so a live network-enabled test is still required to verify the third-party library loads and that a browser actually saves the resulting SVG, PNG and WebP files. WebP remains dependent on browser encoder support; the UI reports unsupported encoding rather than silently substituting another format.

No GitHub commit, push, deployment, hosting change or DNS change was performed.
