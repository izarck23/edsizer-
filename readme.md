# Edsizer — Asset Studio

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
- **App Flow Builder** with three starter screens, up to 30 screens per prototype, six starter screen styles, image import (25 MB / 16 MP guardrails), screen rename/duplicate/delete, up to 12 hotspots per screen, hotspot repositioning by drag or directional controls, screen-to-screen destinations, slide/fade/modal/instant transition styles, and interactive tap-through preview.
- **Responsive device preview** for phone, compact phone and tablet frames.
- **Screen-set ZIP export** containing numbered PNG screens, a JSON navigation manifest with hotspot positions/destinations/transitions, and a handoff README. This is a design handoff package, not compiled native app code.
- Page-based navigation for Home, Templates, Mobile mockups, App Flow Builder, Image editor, Store Studio, Icon Studio, Batch Studio, Projects & brand, and Integrations; a consistent workspace footer is included.

## App Flow Builder boundaries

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
