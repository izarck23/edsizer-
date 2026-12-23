# Hostinger deployment — Edsizer V22.0

## Before connecting the repository
1. Keep the GitHub repository as the source of truth and retain the `main` branch.
2. Confirm the final public domain. The canonical URL, Open Graph URL, sitemap and robots file currently point to `https://izarck23.github.io/edsizer-/`; update these four references to your Hostinger domain before launch.
3. Add the domain to Hostinger and activate its SSL certificate. Test the HTTPS address before enabling HSTS.
4. Keep the site as a static HTML/CSS/JavaScript website. No Node.js build step or database is required for the current app.

## Deploy from GitHub
1. In hPanel, open Websites and select the target website.
2. Open Advanced → Git (or use Import site → Deploy from GitHub when available).
3. Connect GitHub using Hostinger's OAuth flow.
4. Select repository `izarck23/edsizer-`, branch `main`, and the repository root as the deployment directory.
5. Deploy, then verify `index.html`, `assets/`, `manifest.json`, `sw.js`, `.htaccess`, `robots.txt` and `sitemap.xml` are present in the public web root.
6. Enable HTTPS and test the site before sharing it.

## Important hosting notes
- Hostinger documents Git deployment for custom PHP/HTML sites on supported web and cloud plans. Plan availability may vary.
- Hostinger's Apache hosting supports `.htaccess`; this package includes security headers, compression and caching rules for that environment.
- GitHub Pages does not execute Apache `.htaccess`. The current GitHub Pages deployment will not receive those `.htaccess` security/cache headers.
- `_headers` is provided for compatible static hosts that support that file; it is not a universal standard and should not be assumed active on GitHub Pages.
- CSS and JavaScript URLs are versioned with `?v=22.0`; update the query version and service-worker cache name with every future asset release.
- The service worker requires HTTPS (or localhost during development). Do not test PWA installation on an insecure HTTP origin.
- The app currently stores projects in the user's browser. There is no server-side account, cloud sync, database, or remote backup.

## Post-deployment smoke test
- Open the homepage on Android Chrome in portrait and landscape.
- Open every workspace from the desktop sidebar and mobile navigation.
- Import, edit, save, reload and export a test image.
- Open a template, edit its text, replace its photo slot and export.
- Test Store Studio upload, slide navigation and export.
- Test PWA installation from the browser's native install menu/prompt.
- Verify Privacy, Terms, Contact, Help, robots.txt and sitemap.xml.
- Test a fresh browser profile and a returning profile with locally saved sample work.
