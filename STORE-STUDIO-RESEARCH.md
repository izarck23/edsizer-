# Store Studio UX research and asset provenance

Research reviewed 28 November 2026. These are product/UX references only; no proprietary templates, source code, device models or graphics were copied.

- AppMockUp Studio — https://app-mockup.com/ — documents template-first sets, real/clay/color device frames, reusable style changes, panoramic backgrounds and store preview. Research reference only; no assets imported.
- Screenhance — https://screenhance.com/app-store-screenshot-generator — documents complete multi-slide story templates, per-slide captions, device frames, Apple/Google Play size presets and localization. Research reference only; no assets imported.
- ButterKit — https://butterkit.app/templates/ and https://butterkit.app/docs/getting-started/quickstart/ and https://butterkit.app/docs/design/ — documents artboards, real app screenshots, editable text, device framing and batch export. Research reference only; no assets imported.
- Appscreens — https://appscreens.com/ — documents a guided flow: choose app, template, import screens, customize, preview device sizes, export/upload. Research reference only; no assets imported.
- AppScreenStudio — https://www.appscreenstudio.com/en — documents template-led store screenshot workflows and multi-size export. Research reference only; no assets imported.
- AppScreenStudio — https://www.appscreenstudio.com/en/templates/ — supplied template library reference. Research reference only; no assets imported.
- Previewed — https://previewed.app/app-store-screenshot-generator/ — documents device categories, text/image placement, positioning and export choices. Research reference only; no assets imported.
- Screenhance editor guide — https://screenhance.com/help/app-store-screenshot-editor-complete-guide — documents set-level platform/size/locale and per-slide copy/layout model. Research reference only; no assets imported.

## Third-party asset inventory

No external device frames, photographs, templates, fonts or mock-up assets were imported. All device-frame shapes, metallic shading, screen masks, gradients and decorative geometry in V17 are generated at runtime by original Edsizer canvas drawing code. There are therefore no new third-party asset licenses or attribution obligations for Store Studio. The user-supplied screenshot reference was inspected as product context only and is not bundled into the application.

## User-supplied visual reference

The supplied mobile page screenshot (`103727.png`) was inspected to understand Edsizer's original phone mock-up direction: pale neutral page surfaces, teal brand accents, real in-app screen content and a clean device-centered presentation. It is not bundled or reused as a template asset.

## Store-format policy references used for presets

- Apple App Store Connect screenshot table: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/ — up to 10 screenshots per device size; JPEG/PNG with no alpha; includes current iPhone 6.9-inch, 6.5-inch, 6.3-inch and iPad 13-inch dimensions.
- Google Play Console preview assets: https://support.google.com/googleplay/android-developer/answer/9866151 — phone screenshot count/size limits, large-screen 9:16 or 16:9 requirements, 4-image large-screen minimum, and 1024 × 500 feature graphic guidance.
- Huawei AppGallery asset specifications: https://developer.huawei.com/consumer/en/doc/app/agc-help-app-visual-asset-spec-0000002277607976/ — 1080 × 1920 portrait, 5 MB PNG/JPEG and 200 KB WebP option (verify app type and console).

Presets are based on the above official tables as checked 28 November 2026. Store rules can change and device-specific slots differ; the in-app notes link to official documentation and do not guarantee store approval. Samsung Galaxy Store uses a clearly labelled generic canvas because a current public screenshot-dimension table was not verified; creators must confirm the current Seller Portal rules.

## Store Studio project model

The dedicated workspace persists one local project record in the existing IndexedDB `workspace` object store under key `store-studio-v17`:

- Project: `version`, `name`, `format` preset key, `theme`, `template`, default `device`, `finish`, and `savedAt`.
- Slide: stable `id`, source `screenshot` and optional `secondaryScreenshot` data URLs, `screenFit`, `headline`, `subtitle`, optional `callout`, `layout`, `angle`, `device`, `finish`, `accent`, `background`, text alignment/size/weight/width/line-height/letter-spacing/position controls, and creation timestamp.
- Store presets resolve to metadata for platform, device category, exact pixel dimensions, orientation, export MIME types, known per-format file-size caps, and recommended safe-area margins.

Source uploads are limited to 15 MB each and 30 MB of source image data per local project. A single screenshot set is capped by platform (Google Play up to 8, Huawei up to 5, Apple up to 10; feature graphic is a single asset). PNG exports are encoded as opaque RGB/24-bit PNG, rather than a transparent RGBA canvas PNG, to meet store slots that prohibit alpha. JPEG is available everywhere in the selected preset; WebP is exposed only for the Huawei preset and only if the browser encoder supports it.
