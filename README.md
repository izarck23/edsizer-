# Edsizer — Creative Asset Studio

**Edsizer** is an independent creative software project founded by **Codertech** and developed by **Isaac**. It is a browser-based workspace for editing images, creating icons, preparing app-store screenshot sets and exporting reusable creative assets.

## Workspaces

- **Image Editor** — resize, crop, rotate, adjust and refine images.
- **Templates** — customize 34 editable starter designs.
- **Store Studio** — build multi-slide app listing visuals, import real screenshots, adjust layouts and export individual images or a ZIP set.
- **Icon Studio** — prepare app icons, favicons and platform asset packages.
- **Icon Packs** — browse and customize open-source IconPark SVG artwork.
- **Batch Studio** — process multiple images in one workflow.
- **Projects & Brand Kit** — download project backups and save reusable brand colors locally.
- **Premium Studio** — a directory of advanced capabilities currently included free.

## Run in Acode on Android

1. Extract the complete ZIP into one project folder. Do not open `index.html` from inside the ZIP viewer.
2. Open the extracted folder in Acode. Keep `index.html`, `assets/`, `manifest.json` and `sw.js` together.
3. Start Acode's local preview/server and open the project root (the folder containing `index.html`).
4. If a previous blank screen persists, close the old preview tab, clear that site's cached data for the local preview origin, then reopen the project. V23.3 uses a new service-worker cache version.
5. `file://` can display the static interface in supported WebViews, but service-worker installation and offline/PWA behaviour require localhost or HTTPS.

If the app still fails to start, use the browser console and the visible startup error panel to identify the first script/resource error.

## Privacy and local projects

Images are processed in the browser. Projects and preferences may be stored in IndexedDB and localStorage. Edsizer does not currently provide user accounts, cloud project storage, payment processing or server-side backups. Browser storage is not an encrypted vault and may be cleared by device or browser settings. Download backups of important projects before clearing site data or changing devices.

Read the [Privacy Policy](PRIVACY-POLICY.md) and [Terms of Service](TERMS-OF-SERVICE.md).

## External services and licenses

The Icon Packs workspace loads the open-source IconPark library from `esm.sh` only when that workspace is opened. Review `licenses/ICONPARK-APACHE-2.0.txt`, `NOTICE-ICONPARK.txt` and `NOTICE-PLATFORM-MARKS.md`. External platform resource links open provider-operated pages. The contact form opens the user's email application; it does not submit to an Edsizer server.

## Hosting in Kenya

The static-site deployment guide is [KENYA-HOSTING-DEPLOYMENT.md](KENYA-HOSTING-DEPLOYMENT.md). It is prepared for Truehost Kenya cPanel hosting. Update canonical URLs, Open Graph URLs, JSON-LD, `robots.txt` and `sitemap.xml` after the final domain is selected.

## V23.3 stability and experience upgrade

- Removed `upgrade-insecure-requests` from the document-level CSP so Acode's local HTTP preview is not forced to HTTPS; retained production HTTPS hardening in host configuration.
- Rebuilt the intro as a light, image-led Edsizer welcome screen with a short animated headline, no app icon and three genuine product workspace previews.
- Replaced the home hero image with a generated creative-workspace scene optimized as local WebP.
- Added an Icon Packs shortcut to the home dashboard and expanded the IconPark catalog with additional development, education, device, accessibility, communication, weather and utility icon candidates. The library still loads its official package on demand and only displays exports actually available in that package.
- Improved Store Studio import support for browser-decodable AVIF, better error messaging and an original-image fallback when the canvas preview renderer fails.
- Added locally bundled platform lockup illustrations and linked Google Play, Apple App Store and APKPure cards to official information pages. APKPure is linked to its official website; no unverified submission workflow is claimed.
- Removed obsolete historical changelogs and unused duplicate/legacy visual assets while retaining current legal, licence, deployment and research references.
- Updated the service-worker cache to `edsizer-shell-v23-3`.

## Testing status

See `FINAL-AUDIT-V23.3.md` and `V23.3-QA-REPORT.md` for the source audit and release gates. Image provenance is recorded in `IMAGE-SOURCES-V23.3.md`.

The included source verifier, JavaScript syntax checks, HTML/ID checks, local asset checks, SVG parsing, image decoding, CSS balance and service-worker precache checks are run before release packaging. Automated static checks do not replace a live Acode/Android browser test, accessibility review, external penetration test or a live hosting/SSL verification. Do not describe this build as vulnerability-free until those checks are completed.

## Contact

For questions or feedback, email **edsizer23tech@gmail.com**.
