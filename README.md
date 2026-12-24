# Edsizer V24.5.3 — Pre-launch review build

Edsizer is a static, browser-based creative workspace. Core editing and export workflows run locally in the user's browser.

## Deploy

Upload the contents of this directory to the static hosting document root. For the existing GitHub Pages project site, publish the contents to the configured Pages branch/folder and retain the repository's existing project-site base path.

## Included

- `index.html` — application shell and workspace markup
- `assets/` — stylesheets, JavaScript modules, icons, screenshots and templates
- `sw.js` — versioned service worker
- `manifest.json` — installable web app metadata
- `robots.txt` and `sitemap.xml` — crawl metadata
- `_redirects` and `_headers` — optional static-host configuration (host-dependent)
- `licenses/` — third-party license notices required by included assets

## Notes

- This is a review build, not a claim of a fresh hosted Lighthouse pass.
- GitHub Pages does not apply the `_headers` file. Use a host that supports static response headers if custom long-lived cache headers are required.
- The optional PHP contact endpoint is not part of this static build; GitHub Pages cannot execute PHP.
- User projects are stored locally in the browser; this build does not provide cloud accounts or cloud project sync.
