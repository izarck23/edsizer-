# Edsizer V23.3 — Kenya hosting release guide

## Recommended provider: Truehost Kenya

Edsizer is a static HTML/CSS/JavaScript PWA. It does not require Node.js, a database or a build command. The contact form now uses a small PHP endpoint (`contact.php`), so hosting must support PHP 8.1 or later and configured outbound mail. A cPanel shared-hosting plan with PHP/mail support is sufficient; confirm both with the provider.

Truehost's published Kenya hosting information lists cPanel, automated SSL, daily backups and static-site file management. Confirm current plan limits, renewal prices, backup retention, support terms and domain charges with the provider before payment; promotions and package terms can change.

- Hosting plans: https://truehost.co.ke/hosting/
- cPanel hosting: https://truehost.co.ke/hosting/cpanel/
- Provider: https://truehost.co.ke/

## Before purchase

1. Choose a plan with enough storage and traffic for the site and image assets.
2. Confirm that cPanel File Manager or FTP access is included.
3. Confirm automated SSL, backup frequency and restore policy.
4. Register or connect the final domain. A `.co.ke` domain is optional, not technically required.
5. Keep a local copy of the release ZIP and a separate backup of the source repository.

## Deploy through cPanel

1. In Truehost's client area, open the hosting service and launch cPanel.
2. Open **Domains** and confirm the intended domain's document root.
3. Open **File Manager** and enter that domain's document root (commonly `public_html/` for the primary domain).
4. Back up any existing site files before replacing them.
5. Upload the release ZIP and extract it into the document root. Ensure `index.html` is directly in the document root, not nested inside an extra project folder.
6. Confirm the `assets/`, `licenses/`, `manifest.json`, `sw.js`, `.htaccess`, `_headers`, `robots.txt` and `sitemap.xml` files are present.
7. Enable/issue SSL in cPanel and wait until the site loads over HTTPS.
8. Update the canonical URL, Open Graph URL/image, JSON-LD URL, sitemap and robots sitemap directive to the final domain before launch.
9. Test the website on Android Chrome and desktop browsers.

## Release configuration

- Static root: project root (the directory containing `index.html`).
- Build command: none.
- Database: none.
- Runtime: modern browser; HTTPS required for service worker and PWA installation (localhost is allowed for development).
- Apache rules: `.htaccess` applies on compatible Apache hosting. `_headers` is not universal and should not be assumed active on cPanel Apache.
- Cache busting: update asset query versions in `index.html` and `sw.js`, and update `CACHE_VERSION` for every release.
- PWA scope: verify `manifest.json` start URL and scope on the final domain and any subdirectory deployment.

## Acode local preview check

For Android development, extract the ZIP first and open the extracted project root in Acode. Run the local preview/server over localhost. The document-level CSP no longer forces localhost assets to HTTPS. Direct `file://` opening may show the static UI but does not support service-worker/PWA install behaviour.

## Post-deployment smoke test

- Open the homepage, refresh and confirm no 404s for CSS, JS, images, icons, manifest or service worker.
- Test the intro screen and skip/enter actions.
- Open every workspace using desktop navigation, mobile bottom navigation and footer links.
- Import an image into the Image Editor; edit, save, reload and export.
- Create a Store Studio set, upload multiple PNG/JPEG/WebP/browser-decodable AVIF images, confirm thumbnails and canvas previews, replace a screenshot, save, reload and export. If canvas preview rendering fails, confirm the original uploaded screen remains visible in the fallback preview.
- Test Icon Packs loading, search, filters, icon customization and SVG export.
- Test privacy, terms, WhatsApp links and the contact form using a real hosted submission; verify the server acceptance response and receipt in the destination mailbox. A local PHP syntax check does not verify mail delivery.
- Test PWA installation and offline reload after the first successful online visit.
- Inspect browser console, network requests, security headers and sitemap.
- Verify backup and restore before removing the previous live release.

## Important limitations

The application stores projects in the user's browser. The contact endpoint is a separate PHP mail handler and does not add accounts, cloud project storage or a database. It has no server-side accounts, cloud synchronization, payment processing, or server-side backup. Local browser storage is not an encrypted vault. Do not advertise those capabilities until a secure backend is designed and independently tested.

No hosting account, domain DNS, payment, or live deployment was accessed or changed during this release preparation. Browser automation was blocked in the build environment, so the Android/Acode and live-domain smoke tests remain owner-side release gates.
