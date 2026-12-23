# Edsizer V24.5.0 — Production-readiness pass

## Implemented
- Replaced the Image Editor and Projects onboarding illustrations with existing real Edsizer workspace captures. Template Studio and Store Studio retain the owner-supplied real captures.
- Replaced the Premium pricing page with an Advanced Features directory. It describes capabilities already present in this release and makes clear that “premium design” is not a paid plan.
- Rebuilt Recent Projects as a horizontal preview strip with saved artwork thumbnails, preview dialog and direct workspace actions.
- Added refresh events after editor autosave and project saves so the home preview strip updates when supported work is saved.
- Added debounced local autosave for Store Studio and Icon Studio edits, while retaining the explicit Save Project control where available. Image Editor autosaves into the multi-project local index.
- Updated service-worker cache version and added new preview assets to the app shell.
- Updated search/social metadata to describe the current product accurately.

## Still requiring owner captures / live device QA
- Smart Resizer and Icon Studio onboarding cards still use their existing illustrative UI because this environment could not capture a running browser workspace. Do not describe all six onboarding cards as real screenshots until those two captures are supplied or taken in a local browser.
- The app is local-first, not a cloud-sync service. Browser storage can be cleared or evicted; users should export backups.
- No third-party security penetration test, accessibility certification, store-policy certification or physical-device QA is claimed.
