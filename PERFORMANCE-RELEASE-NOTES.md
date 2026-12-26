# Edsizer performance update

## Changes
- Responsive WebP onboarding preview variants; original screenshots retained for enlargement.
- First onboarding screenshot eager/high priority; removed unrelated workspace preload.
- Native screenshot preview buttons, larger carousel indicator targets, shorter first-session splash.
- Updated service-worker cache version and precached preview variants.
- Optional Apache cache headers: HTML/JSON and service worker revalidate; CSS/JS one hour; images one week. Verify headers on the actual host/CDN. No immutable caching for unversioned assets.

## Verification
- JavaScript syntax checked with Node for all JS files.
- Browser automation attempted but Chromium navigation was blocked by the execution environment. Interactive regression and Lighthouse scores have NOT been verified.
- Existing workspace code and storage logic retained. Large shared app.js and workspace CSS remain loaded on startup; splitting them safely requires further work and browser regression testing.

## Deployment
Back up the current live release first. Upload the contents of this ZIP to the existing document root, including hidden .htaccess and .nojekyll. Verify host support for Apache headers; CDN rules may override them. Test onboarding, screenshot enlargement, all workspaces, exports, saved projects, PWA/offline and mobile navigation. Run PageSpeed Insights again after deployment.
