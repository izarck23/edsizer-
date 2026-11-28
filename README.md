# Edsizer — Asset Studio

> **Latest update — V20:** workspace scroll positions are independent, Store Studio has a compact desktop layout, and Icon Packs includes expanded categories. See `CHANGELOG-V20.md`.

A local-first browser workspace for preparing images, app icons, store artwork and reusable project files. Image editing and export are performed in the browser; there is no connected account or cloud upload service in this version.

## Project structure

```text
edsizer/
├── index.html
├── manifest.json
├── sw.js
├── README.md
└── assets/
    ├── css/
    │   ├── style.css
    │   └── responsive.css
    ├── js/
    │   ├── app.js
    │   └── pwa.js
    └── icons/
        ├── edsizer.svg
        ├── icon-192.png
        └── icon-512.png
```

## Current features

- Image import through file picker, drag-and-drop and clipboard paste.
- Image resizing, fit modes, crop and rotation.
- Image adjustments including brightness, contrast, saturation, exposure, shadows, highlights, temperature, tint, vibrance, blur, sharpen, vignette, grain and pixelation.
- Visual effects and editable text/shape layers, layer selection/order/opacity/blending, and brush erase.
- Undo/redo history and zoom controls.
- Export to PNG, JPEG, WebP, AVIF (browser-dependent), raster-backed SVG and ICO.
- Export quality/size target controls, preflight checks and native share when supported.
- Batch processing for up to 20 images, including resize, format conversion and optional text watermark.
- Store listing/screenshot board creation and ZIP export.
- Icon artwork output and web/favicon, Android resource and iOS AppIcon package generation.
- Editable project JSON backup/import and one local working project using IndexedDB.
- Local Brand Kit colors saved with localStorage.
- Keyboard shortcuts: Ctrl/Cmd+Z for undo, Ctrl/Cmd+Shift+Z for redo, Ctrl/Cmd+S for project backup.
- Responsive workspace layout and accessible focus/status patterns.
- **Home dashboard** with focused workspace shortcuts.
- **Built-in template gallery** with six editable starter canvases: fintech, fitness, commerce, travel, creator community and product launch.
- **Mobile mockup gallery** with four in-app screen concepts (finance, wellness, shopping and travel); selecting a concept opens its matching editable starter artwork.
- **Responsive device preview** for phone, compact phone and tablet frames.
- **Screen-set ZIP export** containing numbered PNG screens, a JSON navigation manifest with hotspot positions/destinations/transitions, and a handoff README. This is a design handoff package, not compiled native app code.


The prototype editor currently uses a fixed 360 × 640 logical screen canvas. Imported images are proportionally contained on a white background. Hotspots are navigation overlays; they do not edit the underlying artwork or generate native controls. Transition styles are visual preview effects, and the exported JSON is a handoff manifest rather than an executable app. Prototype state is held in the current page session; export the ZIP to keep a durable copy.

## Not implemented in this first version

AI image processing, background/object removal, AI generation, cloud accounts, subscription payments, team collaboration, PSD parsing, editable vector conversion, video editing, RAW development and ICC-managed print output are not connected. The Integrations workspace documents these boundaries; no fake AI or billing result is presented.

## Run locally

1. Extract the project folder.
2. Serve it from `localhost` using an editor preview/server or a local development server.
3. Open `http://localhost:<port>/` in a modern browser.
4. For installation and service-worker testing, use `localhost` or deploy over HTTPS. Opening `index.html` directly with `file://` will not enable service workers.

Google Fonts are loaded from Google when online. The application itself does not send image files to a server. Browser storage can be cleared, so download project backups for important work.

## GitHub Pages deployment

Upload the contents of this folder to the repository root (so `index.html` is at the root), then open **Settings → Pages** and deploy from the `main` branch and `/ (root)`. Wait for the Pages deployment to complete, then test the published HTTPS URL. Keep paths relative so the app also works when hosted under a repository subpath.

## Important release checks

- Test import, editing, undo/redo, batch ZIP, project restore and every export format on desktop and Android browsers.
- Test large images on low-memory phones; current pixel filters run on the main thread.
- Confirm browser support for AVIF, Web Share, IndexedDB and canvas encoders.
- Verify generated Android/iOS resources in their official build tools; generated assets do not guarantee store acceptance.
- Add a production privacy policy and terms only after the actual hosting/data practices are finalized.
- Review security headers, CSP, accessibility, storage limits and service-worker update behavior before public launch.

## Updating the service worker

When deploying a release, change `CACHE_VERSION` in `sw.js` (for example, `edsizer-shell-v3`). This causes old Edsizer shell caches to be removed on activation.

## License

No license was included in the supplied archive. Add a license file only after choosing the terms under which you want others to use, modify and redistribute this project.

## Premium direction and boundaries

This release adds usable starter templates and page-based navigation without introducing a backend or pretending to provide AI/cloud functionality. Recommended next investments are: (1) responsive multi-screen app prototype flows with tap-through interactions, (2) exportable device-frame mockup compositions, (3) reusable brand kits with logo/font assets, (4) design tokens and accessibility checks, (5) batch template population from CSV, (6) optional private cloud collaboration, and (7) AI tools behind explicit consent and a secured server-side integration.

The mobile mockup gallery currently previews concept layouts in the app UI and opens editable artwork. It does not generate native app code, produce a photorealistic licensed handset render, or validate a production UI. Template artwork is intentionally a starter, not a complete design system.

## Responsive navigation update (v5)

- Mobile and compact tablet layouts (viewport width up to 860px) use a fixed bottom navigation bar with Home, Templates, and Editor.
- Less frequently used workspaces are grouped under the accessible More menu: Store Studio, Icon Studio, Batch Studio, Projects & Brand, and Integrations.
- The More menu closes after navigation, outside click, or Escape; the current workspace is reflected in the active navigation state.
- Desktop browser layouts (861px and wider) retain the full vertical workspace sidebar.
- The mobile bar respects device safe-area insets and the page reserves bottom space so content is not hidden behind it.
- Service worker cache version is v5. After deploying, refresh once; if an old shell remains, clear the site's cached data and reload.


## v6 visual refresh and cache recovery

The v6 release adds `assets/css/polish.css` as the final visual layer. It restores the intended card-based Home dashboard, gives Templates consistent visual cards, hides the desktop sidebar on touch-sized viewports, and displays the fixed primary mobile navigation below 861 CSS pixels. The Home workspace uses its in-page hero as the primary heading to avoid repeating the same heading twice.

All CSS and JavaScript assets are referenced with a `?v=6` cache-busting query, and the service-worker cache is `edsizer-shell-v6`. When deploying, replace the full project folder (not only `index.html`) so the versioned stylesheet and scripts are present. If an older installed PWA still shows stale content, close all Edsizer tabs, clear the site's stored data once, then reopen the hosted URL.

### v6 validation

Run `python tests/verify_source.py` from this folder. This checks HTML structure, unique IDs, DOM references, JavaScript syntax, flow-builder hooks, responsive navigation, stylesheet structure, and the service-worker version. These are source-level checks; perform a final visual check on a real Android phone and a desktop browser after deployment.

## v7 workspace update (27 Nov 2026)

- Image editor uses a sticky canvas preview with a bounded preview viewport; tool settings are separate card panels and can be opened/closed from the tool selector.
- Added Help, Contact, Privacy Policy and Terms of Service pages. Legal copy is a launch template and must be reviewed for the operator's jurisdiction and actual hosting/data practices.
- Contact details: WhatsApp +254 768 014 559 (`https://wa.me/254768014559`) and `edsizer23tech@gmail.com`. The contact form opens the visitor's email application; it does not submit to a server.
- Added native app sharing with clipboard fallback and a browser PWA install prompt. A PWA install is not an Android APK. Publishing a standalone APK requires a Trusted Web Activity or a native Android wrapper, signing keys and release testing.
- Added SEO description, keyword hints, Open Graph basics and WebApplication structured data. Search ranking is not guaranteed; deploy a real domain, sitemap, robots policy and Search Console verification as part of launch.
- Free and future premium capabilities are labelled separately. Premium labels are informational only: no billing, user accounts or entitlement enforcement is active. Implement server-side billing and authorization before accepting payment.
- Added advertising/affiliate readiness guidance. AdSense is not connected and no affiliate links are active. Add publisher IDs, disclosures, consent controls where required and approved placements only after program approval.
- Service worker cache bumped to `edsizer-shell-v7`; asset URLs use `?v=7` to avoid stale CSS/JS.

### v7 verification

Run `python tests/verify_source.py` from the project root. This validates HTML parsing, unique IDs, literal DOM references, JavaScript syntax (when Node is installed), CSS brace balance, key workspace hooks, new policy/contact/share/install surfaces and cache version. A local Chromium runtime session was attempted in the build environment but local navigation was blocked by its administrator policy; do not interpret static checks as full device QA.


## v8 workspace reliability update

- The image canvas is kept in a bounded, sticky preview area on mobile and desktop.
- Tool settings live in a separate independently scrollable inspector; selecting a tool opens its settings card.
- The editor now debounces local autosave to IndexedDB and offers recovery of the last saved working project on startup.
- IndexedDB schema version 2 adds a `projects` object store while preserving the existing `workspace` store and `current` recovery key.
- The app requests persistent browser storage where supported. This is a browser request, not a guarantee against user-cleared data or device loss.
- Download a portable `.edsizer.json` backup for important work and before clearing browser data.

Autosave currently covers the image editor's working project. It does not yet provide multi-user cloud sync, a full version-history timeline, or autosave for every independent workspace (such as batch queues).

## V10 editable template library

The template studio now includes 18 original starter layouts across social media, flyers and posters, business, presentations, documents, and app/web design. Use the category filters or search field to find a starting point. Each starter opens in the editor as a layered project: typography, decorative shapes, and the canvas background are independent editable layers. The designs are original Edsizer starters and are not copied Canva templates or licensed Canva assets.

To ship an update, keep the HTML asset query versions and service-worker cache version in sync. V10 uses `edsizer-shell-v10` and `?v=10` asset URLs so browsers replace the previous app-shell cache after the updated service worker activates.

Run `python tests/verify_source.py` from the project root for the dependency-free structural smoke checks.


## V12 responsive editing and install notes

- Tap a text object on an opened template to replace its wording; use the Layers panel for detailed text styling and positioning.
- Photo-ready template areas can be tapped to choose or replace a photo.
- Layouts adapt across phone, tablet, desktop and large touch displays; actual compatibility still depends on the browser engine and device testing.
- Install uses the browser PWA installation flow where supported. On iOS/iPadOS use Share → Add to Home Screen. A PWA install is not an Android APK; a native APK requires a separate Android packaging and signing workflow.


## V13 deployment and security notes
- V13 uses local system font stacks and a versioned service-worker cache.
- The welcome screen supports reduced-motion preferences and can be skipped.
- Deploy over HTTPS. Review the CSP before adding external services.
- `_headers` and `.htaccess` are examples for compatible hosts; GitHub Pages does not configure response headers from these files.
- Static frontend controls do not replace server-side authentication, authorization, rate limiting, secure storage or payment verification.
- AdSense and affiliate integrations are documented in `MONETIZATION-READINESS.md` but are not active.


## V14 launch scope

App Flow Builder and Mobile Mockups are intentionally removed from the launch build. The first-run welcome is motion-led and responsive. Store Studio includes Google Play and Apple screenshot sizing presets and policy reminders; Icon Studio exports Google Play and Samsung Galaxy Store 512 px PNGs, Huawei AppGallery 512 px PNG, and an Apple 1024 px opaque RGB PNG, plus Android and modern iOS development packages. Presets are not policy certification: check the linked official requirements before publishing.

## IconPark (V15)

Open **Icon Packs** from the workspace navigation to browse a curated selection from the official ByteDance IconPark SVG package (`@icon-park/svg` 1.4.2). Select an icon to edit its vector paths and export SVG, PNG or browser-supported WebP. Attribution and license details are available from the footer's **Licenses** link. See `ICONPARK-INTEGRATION.md` for technical and security details.


## V16 editor and project privacy

The editor uses independent tools, canvas and inspector regions on desktop and touch-oriented panels on mobile. Save Project stores the editable document in the current browser profile using IndexedDB. The application has no authentication backend; local browser persistence is not account-level authorization. The Share action shares the public Edsizer app URL only. Installation UI is delegated to the browser; no custom install button is displayed.


## V17 Store Studio

V17 adds a dedicated local-first multi-slide Store Studio. Import up to 10 real app screenshots, reorder with drag/drop or arrow keys, edit each slide headline and supporting copy, apply a shared template/theme, choose an original vector device frame, inspect basic quality warnings, preview the full listing, save in IndexedDB and export individual PNG/JPEG/WebP files or a complete ZIP set. Store projects use the separate `store-studio-v17` IndexedDB key and are not cleared by service-worker cache updates. See `STORE-STUDIO-RESEARCH.md` for UX references and asset provenance.

## V18 release notes

V18 repairs Store Studio screenshot decoding/import feedback, enables per-slide image zoom and crop positioning, adds original generic laptop and multi-device mockups, improves touch scrolling, refreshes the PWA cache version, and adds launch-draft Privacy/Terms pages. Existing V17 Store Studio IndexedDB projects remain readable. See `CHANGELOG-V18.md`, `DEVICE-MOCKUP-SOURCES.md`, `TEMPLATE-LICENSE-REVIEW.md`, and `LAUNCH-READINESS-V18.md`.

**Template licensing decision:** the 24 starter designs remain original Edsizer-authored editable layouts. The reviewed third-party free template sites did not grant safe redistribution rights for embedding their assets in an end-user editor, so those packs were not imported. Review `TEMPLATE-LICENSE-REVIEW.md` before adding any third-party pack.

**Before launch:** complete the operator name/address/jurisdiction placeholders in `PRIVACY-POLICY.md` and `TERMS-OF-SERVICE.md`, confirm hosting/logging details, and obtain local legal review.


## V19 release notes

V19 fixes Store Studio live preview visibility and screenshot import feedback, improves image decoding, and prevents empty/new projects or opening tools from triggering unnecessary unsaved-work warnings. The Help page is now a guided onboarding centre. The Contact page has a branded WhatsApp-first support card, a message-preparation form, and Facebook/YouTube icons marked as not yet linked. Static asset URLs and the service-worker shell cache are versioned V19. See `CHANGELOG-V19.md`.

Community push notifications are not active in this static release: a secure push subscription service, VAPID public key and sender backend are required before the app can request permission and deliver community announcements. No notification permission is requested and no unsolicited notifications are sent.
