# Edsizer V22.0 — production audit notes

## Source-level checks
- Existing V21.2 source verifier and JavaScript syntax checks are the baseline.
- V22 adds checks for 34 template definitions, metadata, sitemap/robots, local visual assets and cache version.
- Browser viewport regression checks are performed separately at 320, 360, 375, 390, 430, 600, 768, 900, 1024 and 1440 CSS pixels where a browser runtime is available.

## Security posture
- No user accounts, server-side project uploads, payment handling or analytics have been added.
- Existing SVG sanitization, local processing, CSP, frame denial, MIME sniffing protection, referrer policy and restricted permissions remain.
- `.htaccess` is intended for Hostinger Apache hosting. GitHub Pages does not apply Apache `.htaccess` directives; its response headers are controlled by the platform.
- HSTS is set for one year only (without includeSubDomains). Enable it only after the production domain is HTTPS-only.
- Browser IndexedDB/localStorage are not an encrypted vault; device access and backups remain the user's responsibility.

## Performance
- New backgrounds are locally hosted WebP files, not external image requests.
- Versioned CSS/JS are cacheable on Hostinger; HTML, service worker and manifest revalidate.
- Service-worker shell cache is versioned and includes the new backgrounds.

## SEO
- Canonical URL, title, meta description, Open Graph/Twitter preview metadata, WebApplication JSON-LD, robots.txt and sitemap.xml are present.
- Meta keywords are included as descriptive metadata, but search engines may ignore the keywords tag; visible page content, useful headings, accessibility, performance and external indexing matter more.

## Legal review
- Privacy Policy and Terms are available as both in-app pages and Markdown documents.
- No unresolved `[INSERT]`, `[YOUR]`, `TODO` or `REPLACE BEFORE` placeholders should remain in the public legal copy.
- These documents are operational drafts, not a legal opinion. Confirm the correct legal operator, business/contact address if required, governing law and consumer/data-protection obligations with a qualified local adviser before commercial launch.
