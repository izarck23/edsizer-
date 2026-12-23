# EDSizer V23.5.4 — Prioritized Bug & Gap Audit

**Audit date:** 20 December 2026  
**Input:** `edsizer-refined-v23.5.4.zip`  
**Decision:** Conditional release candidate; not yet approved for production.

## Scope and evidence

The ZIP was readable and passed the archive integrity check (122 entries; no corrupt entry). The source tree contains a static browser application, 14 page/workspace sections, the primary app module, editor/store/export modules, PWA/service worker, legal pages, deployment notes and a dependency-free Python verifier.

Static checks run during this audit:
- All JavaScript files under `assets/js` and `sw.js`: `node --check` passed.
- HTML parser: 296 IDs, all unique.
- Local HTML references: 27 checked, none missing.
- Service-worker precache: 35 entries, none missing.
- Existing `python tests/verify_source.py`: fails immediately at line 45 because it expects the exact Home section markup `<section id="home-page" class="page hub-page">`; the supplied HTML does not match that assertion. A follow-on run after relaxing that assertion fails at line 47 because the verifier expects obsolete `hub-grid-secondary` / `data-go="icons"` markup. The verifier is stale relative to this archive and must be rewritten against current markup; its failure is not evidence that those features are broken.
- No real browser automation or physical Android device was available in this execution, so rendered viewport, touch, export/download and offline update behavior are not certified.

## P0 — Release blockers / high risk

1. **Replace and expand the stale QA verifier.** Current test assumptions target an older Home/navigation structure. Add tests against the current 14 workspaces, live IDs, navigation actions, Store Studio project state, ZIP export, service-worker precache and legal links. Do not weaken tests simply to get a green result.
2. **Run browser/device end-to-end QA.** Required: 360×800 Android/WebView, 768×1024 tablet and 1440×900 desktop. Test image import, undo/redo, local autosave/recovery, project backup/restore, Store Studio create/edit/reorder/save/export, batch export, icon export, offline startup and worker upgrade.
3. **Verify hosting model before selecting platform.** `contact.php` requires PHP/outbound mail; `server.js` is an Express server; GitHub Pages and Cloudflare Pages static hosting do not execute either. For a static-only host, contact submission needs a supported external form endpoint or a separately hosted API. If retaining the PHP contact handler, use PHP-capable hosting. The current server.js contact route returns acceptance but logs to stdout rather than delivering email, so it must not be represented as mail delivery.
4. **Validate Store Studio output against live store specifications.** Current app presets are documented in `assets/js/store/formats.js`; actual acceptance must be checked against official App Store Connect and Play Console requirements before submission. Export dimensions alone are not proof of store compliance.

## P1 — Requested product gaps

1. **Mobile navigation:** current implementation is a fixed bottom bar plus a secondary “More” menu. The requested left-side drawer with backdrop, focus/escape handling and the full workspace list is not implemented.
2. **Header actions:** current top bar has share, open image and export. Undo/redo live in the editor document bar; save is contextually shown in the page heading. A compact, responsive global header action set is not yet present.
3. **Store Studio pro workflow:** current app has slide list, canvas, listing preview, slide reordering and export infrastructure. The requested horizontal filmstrip/focus toggle, visual layout/background swatches, overlay callout/rating components and global style-sync workflow need explicit verification/implementation. Existing multi-size/ZIP behavior should be retained and tested rather than assumed complete.
4. **Mobile ergonomics:** requested preset pills and +/- steppers, live floating mini-preview, and explicit Edit Mode/Save Screen workflow are not established by the inspected markup. Add these without removing precise desktop controls.
5. **PWA install suppression:** `pwa.js` already has a standalone check and removes the install CTA on `appinstalled`; verify Android WebView detection too. Standalone detection alone may not identify every embedded APK wrapper.
6. **Footer:** current footer is a compact single-row group of links and brand/copyright, not the requested multi-column SaaS footer. Current footer does include Privacy, Terms, Licenses, Help and About navigation.
7. **Home hero:** the current Home includes real HTML/CSS app UI preview cards, plus a WebP hero asset in the project. The requested no-AI, vector-sharp interactive device mockup showcase is only partially met; determine whether the WebP is used in the hero and replace raster hero art only where necessary.

## P2 — Design, legal and deployment polish

1. **Color tokens:** inspect and consolidate `:root` tokens across `style.css`, `responsive.css`, `polish.css`, `home-refresh.css` and `store-studio.css`. The current visual system has multiple layers of overrides; changing root tokens without cascade cleanup risks inconsistent UI.
2. **SEO/social metadata:** index includes a CSP meta policy and five Open Graph properties. Confirm canonical URL and absolute social image URL for the chosen production domain; confirm robots/sitemap values and subpath behavior for GitHub Pages.
3. **Manifest/service worker:** `manifest.json` uses relative `./` start URL and scope, a good basis for subpath deployment. `sw.js` precaches relative URLs and has cache cleanup/update messaging. Test install and update on HTTPS under both root and project subpath.
4. **Security headers:** `_headers` and `.htaccess` cannot configure GitHub Pages response headers. Configure CSP/HSTS/frame/referrer/permissions headers at a compatible CDN/host. Meta CSP is not equivalent to all response headers.
5. **Local-first disclosure:** privacy/legal materials explain local browser storage and third-party resources. Confirm the live policy accurately discloses actual analytics/AdMob use (or explicitly says none are active), IconPark's network dependency, contact form data flow, and storage limitations. Browser storage is not encrypted at rest and may be cleared by the browser.
6. **Dependency hygiene:** package.json has Express and TypeScript type packages, but no real build/lint scripts; current `build` and `lint` scripts only print success messages. Replace these placeholders with meaningful validation or remove misleading script names. The PHP and Express contact implementations must be reconciled with the chosen host.

## Competitive benchmark — product implications

- **AppScreens:** responsive multi-device projects, bulk upload, per-device preview, export/upload workflows and editable canvas elements. Edsizer should differentiate with local-only project persistence, no account requirement and batch ZIP output.
- **AppMockUp Studio:** templates, device positioning, panoramic backgrounds, pattern generator, bulk screenshot placement, global restyling and cross-slide continuity. This is the closest reference for the requested Store Studio filmstrip and shared style controls.
- **Canva:** broad multi-format creative suite and accessible template-led creation. Edsizer should avoid attempting to match Canva's breadth; emphasize focused app-store production, local privacy and fast exports.
- **Figma:** precise canvas editing, component/system consistency, collaboration and prototyping. Edsizer can borrow clear hierarchy and reusable style tokens without introducing cloud collaboration that conflicts with local-first positioning.
- **BrandBird:** device mockups, 3D transforms, annotation layers, brand kits, background presets and privacy redaction. High-value Edsizer additions are reusable callouts, brand-wide style sync and editable mockup presets.

## Recommended implementation order

1. Fix QA harness and establish regression baseline.
2. Complete Store Studio workflow and validate exports.
3. Replace mobile bottom navigation with accessible drawer; polish header and safe areas.
4. Add mobile editing ergonomics and APK/WebView install suppression.
5. Consolidate design tokens and rebuild Home hero with native HTML/CSS/SVG.
6. Expand footer/legal disclosures and resolve contact-hosting architecture.
7. Add deployment profiles for GitHub Pages, Cloudflare Pages and Vercel; run hosted HTTPS/PWA smoke tests.

## Release gate

**Current status: NOT APPROVED for official production hosting.** Source syntax and static asset integrity look sound, but the shipped test suite is stale, the requested mobile drawer and Store Studio upgrades are incomplete/unverified, and browser/device end-to-end tests have not been run. Do not claim 100% tested until those gates pass.
