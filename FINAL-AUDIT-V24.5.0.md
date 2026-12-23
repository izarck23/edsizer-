# Edsizer V24.5.0 — Final source audit and release decision

**Audit date:** 23 December 2026  
**Source baseline:** `EDSIZER-V24.4.0-SOURCE.zip`  
**Updated source:** Edsizer V24.5.0  
**Audit type:** Static source review, automated regression tests and production-build check. This is not a third-party penetration test or physical-device certification.

## Changes made in V24.5.0

- Replaced the Image Editor and Projects onboarding card illustrations with existing Edsizer workspace captures. Template Studio and Store Studio keep their supplied workspace screenshots.
- Replaced the Premium pricing page and side-nav entry with an Advanced Features directory. It lists implemented capabilities and explicitly says “premium design” is a design-quality description, not a paid plan or subscription.
- Reworked Home → Recent Projects into a horizontal, scrollable project preview strip. Saved projects show an artwork thumbnail, type and date; users can open a larger preview or reopen the project.
- Added a persistent IndexedDB project index for multiple Image Editor, Store Studio and Icon Studio projects. Image Editor autosave writes into the index; Store Studio changes use a debounced local autosave; Icon Studio now saves/restores editable layer state and an image preview locally.
- Added open-from-Recent-Projects handling for Image Editor, Store Studio and Icon Studio.
- Upgraded desktop side navigation with clearer spacing, hover, active and keyboard-focus states.
- Updated SEO/social metadata, project cache-busting, service-worker cache version, package version and privacy/terms effective dates.

## Workspace review

| Workspace | Source-level evidence | Audit result |
|---|---|---|
| Image Editor | Canvas-based image workflow, local autosave, editable layers, adjustment pipeline, import/export and project JSON backup. | Core code and syntax checks pass; interactive import/edit/export still needs live browser QA. |
| Icon Studio | Dedicated 1024px canvas, editable layers, image import, undo/redo, size previews, platform preflight and PNG/SVG/ZIP exports; V24.5 adds local save/restore. | Static regression checks pass; new autosave/restore needs live browser verification with image layers. |
| Templates | 48 template definitions are present in the source and editable template paths are checked by the test suite. | Static library checks pass; manually verify every category, search, template opening and export. |
| Store Studio | Multi-slide project, device and layout controls, filmstrip/focus views, format registry, per-slide/set export and multi-size ZIP export. | Existing regression checks pass; V24.5 autosave/index integration needs live browser verification and large-file testing. |
| Batch Studio | Multi-file selection (up to 20 in current handler), resize/fit, optional adjustments/watermark, format conversion and ZIP packaging. | Source checks pass; verify real mixed-format batches, memory pressure and partial-failure reporting on target devices. |
| Icon Packs | Loads the open-source IconPark library through `esm.sh` when opened. | Online dependency; the pack browser is not guaranteed offline. Core local editing/export remains separate. |
| Home / Recent Projects | IndexedDB project index with preview images and reopen actions for Image Editor, Store Studio and Icon Studio. | Code path implemented; requires real browser test across reload, quota exhaustion and browser storage eviction. |

## Automated verification

- `npm test` — PASS.
- `npm run lint` — PASS.
- `npm run build` — PASS; static production output generated in `dist/`.
- JavaScript syntax checks — PASS (16 files).
- HTML duplicate-ID and literal DOM-reference checks — PASS (372 unique IDs; 228 references).
- ZIP creation smoke test — PASS.
- JSON manifest/package parsing and CSS brace/local asset checks — PASS.
- Service-worker local asset reference checks — PASS.
- Template-library regression check — PASS (48 template definitions).
- Icon Studio canvas/layer/export wiring regression checks — PASS.
- Store Studio controls, layout, game presets and export regression checks — PASS.
- Contact endpoint fail-closed behavior in the Node server — PASS.

## Security and privacy review

### Positive findings
- No obvious API keys or private credentials were found in the source scan.
- `.htaccess` and `_headers` set CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame restrictions and HSTS for HTTPS hosting.
- The PHP contact endpoint validates method, content type, host/origin, JSON size, fields and a honeypot; it rate-limits and does not write the raw IP address to its rate-limit file.
- The bundled Node contact endpoint deliberately returns an unavailable response when no mail transport is configured rather than claiming successful delivery.
- Supported image work and project storage are local-first; the current product has no user accounts or cloud project sync.

### Risks and deployment conditions
- IndexedDB/localStorage are not encrypted vaults. Anyone with access to the browser profile can access local work; storage may be evicted or cleared.
- Icon Packs requires an internet connection to fetch its external library. Do not promise complete offline access to that workspace.
- GitHub Pages/static-only hosting cannot execute `contact.php` or the Node endpoint. Configure a real mail transport on PHP-capable hosting or disable the form/route users to the published email address.
- The Node rate limiter is in-memory and is not a durable multi-process production rate-limit store. Use a shared rate-limit service if deploying multiple Node instances.
- HSTS must only be served after HTTPS is correctly enabled. Review the final host's CSP and response headers after deployment.
- No penetration test, dependency vulnerability assessment, external security review or legal review has been performed.

## SEO and hosting readiness

- Title, description, keywords, canonical, Open Graph, Twitter metadata and WebApplication JSON-LD are present.
- `robots.txt` and `sitemap.xml` exist. The sitemap currently lists the SPA root only, which is appropriate for the single-page route model but should be revisited if indexable standalone routes are added.
- `scripts/build.mjs` supports `EDSIZER_SITE_URL` so canonical/sitemap URLs can be rewritten for the production domain.
- Static build output includes the main app, assets, service worker, manifest, robots/sitemap, headers/redirects and the linked licensing references.
- For Hostinger/PHP hosting, configure the PHP mail transport and test contact delivery. For GitHub Pages, the PHP contact endpoint will not run.

## Known incomplete items

1. **Two onboarding previews remain illustrative:** Smart Resizer and Icon Studio still need fresh, genuine screenshots captured from the running current workspaces. The other four cards use existing workspace screenshots, but some captures may predate the newest visual polish.
2. **Live interactive browser QA was not completed in this environment.** Physical Android, tablet, laptop and desktop checks are still required, including the exact intro desktop issue reported by the owner.
3. **Recent Projects V24.5 data migration and restore paths need live testing** with old V24.4 data, multiple projects, image layers, large screenshots, quota errors and reloads.
4. **No formal accessibility audit** has been completed; verify keyboard navigation, screen readers, focus order, contrast and reduced-motion behavior.
5. **Competitor comparison is desk research, not hands-on benchmarking.** See `COMPETITOR-RESEARCH-V24.5.0.md`.
6. **Privacy/Terms are technical product disclosures, not legal advice.** Have them reviewed for the actual operating entity, jurisdiction, retention and contact-delivery configuration before public launch.

## Release decision

<em>Conditional release candidate — not yet certified as fully production-ready.</em>

The source, static tests and production build pass. V24.5.0 improves the requested project previews, local project persistence, feature navigation and metadata. Do not launch with claims of complete offline support, cloud sync, AI features, direct store publishing, all-real onboarding screenshots or production certification until the remaining manual/device checks and missing screenshot captures are complete.

### Required manual sign-off before public marketing

- Test Chrome Android on at least one small phone and one large phone, then tablet, laptop and desktop widths.
- Verify first-run onboarding, skip/continue/back/dots, desktop 3×2 layout, and that the mobile carousel remains unchanged.
- Import/edit/export real PNG/JPEG/WebP files in Image Editor; reload and restore an autosaved project.
- Create, edit, reload and reopen multiple Icon Studio projects, including imported image layers.
- Create multiple Store Studio projects; edit, wait for autosave, reload, preview, reopen and export full sets and multi-size ZIPs.
- Run mixed-format Batch Studio tests with large images and at least one invalid file.
- Test templates search/filter/open/edit/export and Icon Packs both online and offline.
- Verify offline launch and cached local workflows after the first successful online load.
- Verify actual production response headers, HTTPS, canonical domain, sitemap and contact delivery on the chosen host.
