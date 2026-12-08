# Edsizer V23.5.3 — Mobile welcome action and PWA cache hotfix

## Fixed
- Kept the existing welcome-screen and workspace layouts unchanged.
- Preserved native click activation for mouse, keyboard and assistive technology.
- Added a touch-event fallback for browsers without Pointer Events, while retaining a Pointer Events path for modern Android browsers.
- Kept intro dismissal idempotent and synchronized the hidden, display and accessibility states.
- Corrected service-worker precache URLs to match the V23.5.3 asset URLs declared by `index.html`; the prior cache name had been bumped while precache URLs still referenced V23.5.2.

## Preserved
- Existing editor, Store Studio, templates, projects, Brand Kit, Icon Studio, Batch Studio, IconPark integration, local project storage, export formats and legal/licence files.
- Existing service-worker storage policy; user project storage is not cleared.

## Verification
- Existing source verification suite passed after the patch.
- JavaScript syntax checks passed for all application scripts and the service worker.
- CSS brace-balance and HTML/service-worker asset-version alignment checks passed.
- No physical Android browser test was available in this environment. The actual Start creating tap must still be confirmed on the target phone before production release.
