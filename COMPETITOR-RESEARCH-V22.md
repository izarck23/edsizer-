# Edsizer competitor and template-source review — 30 November 2026

This is a product-positioning review, not a claim that Edsizer matches every competitor feature.

## Competitor patterns observed
- Canva promotes a very large customizable template and asset library, brand management and multi-device availability.
- Adobe Express differentiates with quick actions, brand kits and cross-format resize/marketing workflows; some capabilities vary by plan.
- AppScreens focuses on app-store screenshot production, responsive layouts across device sizes, localization and store upload. Its free plan limits screenshot volume, projects and selected advanced features.
- Previewed focuses on 2D/3D device mockups and animated promo scenes; its free tier has attribution/personal-use restrictions described in its plan documentation.

## Edsizer differentiation to emphasize
1. Local-first browser editing: users can work without creating an account, and imported project images are processed in the browser according to the current app design.
2. Editable starter designs rather than flattened poster images.
3. App-store screenshot preparation combined with image editing, app-icon creation and batch processing in one installable PWA.
4. Current advanced features remain free in this release; no payment or subscription flow is introduced.
5. No cloud account or cloud project storage is promised; users should export backups because browser storage can be cleared.

## Template-source decision
The researched free template collections include website/HTML starter kits and UI kits (for example Template Foundation, Colorlib's Bootstrap templates and the 100-free-HTML-templates repository). These are not directly compatible with Edsizer's canvas-layer template format. Their licence terms and attribution requirements also differ. Rather than bundle unrelated website source code or redistribute assets without verifying every embedded asset/font/photo licence, V22.0 adds ten original Edsizer canvas designs using the existing editable layer system. The additions do not contain third-party photos, fonts or icon packs.

## Sources
- Canva Visual Suite: https://www.canva.com/visual-suite/
- Adobe Express plans: https://www.adobe.com/express/pricing.html
- AppScreens product: https://appscreens.com/
- AppScreens free plan: https://help.appscreens.com/getting-started/can-i-use-appscreens-for-free
- Previewed: https://previewed.app/
- Previewed plans: https://previewed.app/plans/
- Template Foundation licence: https://templatefoundation.com/index.html
- Colorlib open-source templates: https://github.com/ColorlibHQ/bootstrap-templates
- Free HTML template repository: https://github.com/mmrahmanbappi/100-free-html-templates
