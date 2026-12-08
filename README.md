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
4. If a previous blank screen persists, close the old preview tab, clear that site's cached data for the local preview origin, then reopen the project. the current service-worker release uses a versioned shell cache and removes older Edsizer cache namespaces during activation.
5. The application entry now uses native JavaScript modules. Use Acode local preview/server (localhost) or HTTPS for the full application. Opening `index.html` directly with `file://` may display static markup in some WebViews, but is not a supported full-runtime mode; service-worker installation and offline/PWA behaviour also require localhost or HTTPS.

If the app still fails to start, use the browser console and the visible startup error panel to identify the first script/resource error.

## Privacy and local projects

Images are processed in the browser. Projects and preferences may be stored in IndexedDB and localStorage. Edsizer does not currently provide user accounts, cloud project storage, payment processing or server-side backups. Browser storage is not an encrypted vault and may be cleared by device or browser settings. Download backups of important projects before clearing site data or changing devices.

Read the [Privacy Policy](PRIVACY-POLICY.md) and [Terms of Service](TERMS-OF-SERVICE.md).

## External services and licenses

The Icon Packs workspace loads the open-source IconPark library from `esm.sh` only when that workspace is opened. Review `licenses/ICONPARK-APACHE-2.0.txt`, `NOTICE-ICONPARK.txt` and `NOTICE-PLATFORM-MARKS.md`. External platform resource links open provider-operated pages. The contact form submits to the same-origin `contact.php` endpoint. It requires PHP 8.1+ and a host with working outbound mail; the endpoint reports mail-system acceptance, not guaranteed inbox delivery. GitHub Pages alone cannot execute this PHP endpoint.

## Hosting in Kenya

The static-site deployment guide is [KENYA-HOSTING-DEPLOYMENT.md](KENYA-HOSTING-DEPLOYMENT.md). It is prepared for Truehost Kenya cPanel hosting. Update canonical URLs, Open Graph URLs, JSON-LD, `robots.txt` and `sitemap.xml` after the final domain is selected.

## Current release

The supplied and current working source baseline is V23.5.3. The project owner has manually confirmed that the Start creating flow and navigation work on their Android device. This owner-confirmed smoke test does not replace the outstanding browser automation, full export/restore, live PWA and security testing; see [V23.5.3 Audit Status](V23.5.3-AUDIT-STATUS.md).

The static application is served over HTTPS. Image editing and supported exports run in the browser; no Edsizer upload backend is configured. The service worker maintains a versioned shell cache and purges older Edsizer-managed caches on activation.


## Release validation

See [V23.5 Release Audit](V23.5-RELEASE-AUDIT.md) for the current verification results and outstanding deployment gates. Search intent, competitor UX and affiliate research are in [Keyword & Affiliate Research](KEYWORD-AFFILIATE-RESEARCH.md).

The source verifier, JavaScript syntax checks, HTML/ID checks, local asset checks and CSS/service-worker checks are run before release packaging. Automated static checks do not replace a live Acode/Android browser test, accessibility review, external penetration test or a live hosting/SSL verification. Do not describe this build as vulnerability-free until those checks are completed.

## Contact

For questions or feedback, email **edsizer23tech@gmail.com**.
