# V1.0.3 workspace refinement

- Footer moved into the scrolling main content (previously outside the fixed-height shell), full-width on mobile, with dark gradient and responsive columns.
- Sidebar and mobile drawer share action uses the existing share handler, sharing the app root rather than a project or workspace URL.
- Home tool cards include local preview artwork; Batch uses a new original illustration.
- Mobile workspace panels flow vertically without nested scrolling; Icon Studio has a live mini preview when editing properties. Existing Store Studio mini preview remains.
- APKPure-oriented 512px PNG preset and listing preview; verify current APKPure submission requirements independently.
- Store Studio photo mockup: upload your own licensed front-facing photo, adjust screen rectangle and corner radius. Photo and screenshot are composited in preview/export and stored per slide. No perspective warp or automatic screen detection; no stock photos included. Photo is center-cropped to the output format. Existing vector device options remain available.

## Verification
- Node syntax checks for all JavaScript files passed.
- HTML duplicate IDs, local script/style/image references and service-worker shell file existence checked.
- Browser interaction test attempted but navigation blocked by environment administrator policy. Mobile layout, photo mockup export, project persistence, sharing and real device behavior require manual testing before deployment. No new Lighthouse score measured.
- Keep V1.0.2 as rollback; test on staging. Monetization configuration unchanged and disabled.
