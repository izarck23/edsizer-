# Edsizer V13 — Brand, welcome experience, contact and hardening

## Included
- New Edsizer app icon family and favicon, generated from a dedicated visual identity.
- Animated, skippable welcome screen with reduced-motion support and session-level dismissal.
- More prominent editor tool cards and clearer inspector cards; mobile canvas and tools no longer remain sticky over controls.
- Redesigned contact page with WhatsApp and email routes plus a validated email-draft form. The form opens the visitor’s email app; it does not submit to a server.
- Removed the Google Fonts network dependency; system font stacks reduce external requests and improve cold-load privacy.
- V13 service-worker cache version and asset cache refresh.
- Security header deployment examples and monetization readiness notes.

## Important production boundaries
- Static frontend hardening is not a substitute for server-side authorization, rate limiting, secure upload handling, payment verification or a security assessment.
- AdSense is not active. Apply with a verified publisher account after policy and content review; add the official publisher code and `ads.txt` only when Google provides the publisher details.
- Affiliate tracking is not active. Use only approved program links and disclose material connections near recommendations.
- PWA installation is not APK generation. Native Android APKs require a separate build/signing pipeline.

## Verification
Run `python tests/verify_source.py` from the project root. Real device/browser QA and deployed-header verification remain necessary before production launch.


## Hosting notes
The HTML includes a conservative Content Security Policy meta tag. `_headers` is intended for hosts that support static header files (such as Cloudflare Pages/Netlify), while `.htaccess` is an Apache example. GitHub Pages does not apply either of those files as response-header configuration; use a host/CDN that supports response headers for full header enforcement. Verify the deployed CSP in browser developer tools before enabling third-party integrations.
