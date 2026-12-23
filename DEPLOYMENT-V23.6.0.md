# Edsizer v23.6.0 — Static Hosting & Deployment

## Build

Requirements: Node.js 22 or newer. The static build has no runtime npm dependencies.

```bash
npm run lint
npm test
npm run build
```

The production website is written to `dist/`. Deploy the contents of `dist`, not the repository root. The build includes `index.html`, local assets, manifest, service worker, SEO files, licence notices, `_headers`, `_redirects`, and `.nojekyll`.

## GitHub Pages

- Push the repository to the `main` branch.
- In repository Settings → Pages, select **GitHub Actions** as the source.
- The included `.github/workflows/pages.yml` runs lint, tests and the static build, then deploys `dist`.
- The workflow builds canonical/OG URLs for `https://izarck23.github.io/edsizer-`.
- Asset and service-worker URLs are relative, so the project subpath is supported.

## Cloudflare Pages

Create a Pages project from the Git repository:

- Build command: `npm run build`
- Build output directory: `dist`
- Environment: `NODE_VERSION=22`
- Set `EDSIZER_SITE_URL` to the final HTTPS origin, including any path prefix and ending in `/`, for example `https://studio.example.com/`.

Cloudflare Pages reads the `_headers` and `_redirects` files copied into `dist`.

## Vercel

Import the repository and keep the included `vercel.json`:

- Build command: `npm run build`
- Output directory: `dist`
- Node.js: 22
- Set `EDSIZER_SITE_URL` to the final HTTPS site URL.

## Hostinger / Apache

Upload the contents of `dist/` into the web root. Then upload the repository-root `contact.php` separately into that same web root on PHP-enabled hosting; it is intentionally excluded from the generic static build so static hosts do not publish PHP source as a downloadable file. The repository's `.htaccess` is also retained in the source project but is not copied into the generic static build. If Apache-specific security headers and caching are required, copy `.htaccess` separately after reviewing it for the target domain and host configuration. Configure outbound mail and verify actual delivery before relying on server-side contact submissions.

## Contact form behaviour

The bundled contact form first attempts `contact.php`. A static-only host such as GitHub Pages cannot execute PHP or the Express server, so the form falls back to a prefilled `mailto:` message. The visitor must review and send that message in their email application. For server-side contact delivery on Cloudflare Pages or Vercel, configure a separate function/API and mail provider, then update the client endpoint and privacy disclosures before enabling it. Do not add mail credentials to browser code.

## Local-first and offline

- Core editing, project storage and exports run in the browser.
- The service worker caches the app shell and local assets; external IconPark loading still needs a network connection when that workspace is opened.
- Browser storage is not an encrypted vault. Users should export project backups.
- Keep `sw.js`, `index.html` and `manifest.json` revalidation-friendly. Hashed/versioned asset URLs can be cached for long periods.
- Use HTTPS in production for service-worker registration and secure browser capabilities.

## SEO configuration

`EDSIZER_SITE_URL` rewrites the canonical URL, Open Graph URL/image, JSON-LD URL, sitemap and robots sitemap reference during build. Always rebuild with the final production URL before deployment. The default is the existing GitHub Pages project URL.

## Release gate still requiring manual verification

Open the deployed HTTPS URL in current Chrome/Android WebView and desktop Chromium/Firefox/Safari. Verify the 360×800, 768×1024 and 1440×900 layouts, install/standalone behaviour, IndexedDB persistence, offline reload, contact fallback or server delivery, and full-resolution exports. This execution environment did not permit browser navigation to local files or local test servers, so those checks are not claimed as passed.
