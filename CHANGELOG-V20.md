# Edsizer V20 — workspace and production-readiness refinement

## Changes
- Added independent scroll-position memory for each workspace when navigating between pages.
- Tightened desktop/tablet shell sizing for compact desktop-mode browser viewports.
- Reworked Store Studio at compact desktop widths into a bounded slide-list/artboard layout with a separate, scrollable inspector.
- Expanded Icon Packs categories with social, business, security and productivity symbols. Catalog entries are checked against the pinned IconPark module before display so unavailable exports are not presented as usable icons.
- Bumped static asset query versions and the service-worker cache to V20 to prevent stale V19 assets from masking the fixes.
- Extended source verification with V20 navigation, responsive layout and icon catalog checks.

## Compatibility and data safety
- Existing IndexedDB schema and V17 Store Studio project key are unchanged.
- Existing project migration, autosave and export paths are retained.
- No existing local project data is automatically deleted or reset.
- Edsizer remains a local-first app without account-level identity. Browser profiles on separate devices/users remain separate; people sharing the same browser profile can still share that profile's local storage.

## Verification
- `python tests/verify_source.py` — PASS (exit code 0).
- JavaScript syntax checks — run separately before release.
- Visual verification in real desktop, tablet and mobile browsers is still required before production release.
