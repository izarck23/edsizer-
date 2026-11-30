# Starter template source and licence review — V18

Reviewed: 28 November 2026

## Decision

The current 24 starter designs remain original Edsizer-authored layouts assembled from editable editor layers. This release does **not** replace them with third-party template packs. The sources reviewed below either restrict redistribution/integration into a competing end-user template service, have unclear rights for redistribution, or are software projects rather than reusable design-template libraries. Importing them into Edsizer without a clear redistribution grant would create avoidable licensing risk.

## Sources reviewed

### unDraw — https://undraw.co/license

The current licence permits free commercial and non-commercial use of individual illustrations in projects without attribution. It explicitly excludes compiling assets to replicate a similar or competing service, distributing assets in packs, and linking/embedding/scraping/searching/downloading assets in bulk without consent. Since Edsizer is an editor with a template/asset library, its assets are not included in the bundled starter templates.

### SVG Backgrounds — https://www.svgbackgrounds.com/license/

The licence allows graphics in end products subject to restrictions, but expressly prohibits use in automated systems or templates that allow end-users to create their own graphics or end products. It also requires attribution for free graphics. Not suitable for Edsizer's editable user-facing template library; excluded.

### Haikei — https://haikei.app/pricing/ and https://haikei.app/terms/

The pricing FAQ says generated designs may be used in personal and professional projects without attribution, but it also states a limitation against using the designs to provide a similar design-generator service. Edsizer is an editor/template product, so generated Haikei assets are not bundled as a reusable built-in template pack. Users may create their own designs at Haikei and use them in their own projects subject to Haikei's current terms.

### Hero Patterns — https://heropatterns.com/

The official site identifies its patterns as CC BY 4.0. This permits reuse and adaptation with attribution and indication of changes. It is a background-pattern library, not a complete editable template collection. V18 links it as a user resource but does not bundle any pattern files. If a future release includes selected patterns, it must include attribution to Steve Schoger, link to CC BY 4.0, and note any modifications.

### Open-source screenshot editors

- AppShots: https://github.com/TheProductArchitect/appshots — repository page identifies MIT licence and provides useful reference patterns for app-store screenshot layouts and device-frame rendering.
- Shotluma: https://shotluma.com/ — its public page describes the editor as MIT-licensed and open source.
- Screenshot Studio: https://github.com/opennookorg/screenshot-studio — repository page identifies Apache-2.0.

These are software/editor projects, not a blanket licence for all external templates, artwork, fonts, or device images. Edsizer used them as UX research references only in V18; no source code or assets were copied. Any future code reuse must include the complete applicable licence and notices, preserve attribution/copyright notices, and be reviewed for dependencies and compatibility with Edsizer's static vanilla-JS architecture.

## What is included in V18

- The existing 24 Edsizer-authored editable starter designs are retained.
- Store Studio's four visual systems remain original Edsizer compositions.
- No third-party stock templates, illustrations, photos, fonts, device mockups, or template packs are bundled.
- External source links are offered as references; users must download and use external assets under each provider's current terms.

## Future approval checklist

Before importing any third-party template, retain the exact source URL, author, file, licence version/date, attribution requirements, commercial-use grant, modification rights, redistribution rights, sublicensing rights, and explicit permission for inclusion in an end-user template editor. A free download or free personal-use licence is not sufficient.


## V22.0 — ten additional starter designs
The ten V22.0 additions are original Edsizer-authored layout definitions made from the app's existing editable text, shape and photo-placeholder layers. They do not bundle downloaded third-party HTML themes, photos, font files or template packs. This distinction matters: website starter themes are not directly compatible with the canvas template data model, and a source repository's licence must explicitly permit redistribution in an end-user product before its assets can be bundled.
