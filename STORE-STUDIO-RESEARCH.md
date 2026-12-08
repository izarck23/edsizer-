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

- Apple App Store Connect screenshot table: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/ — up to 10 screenshots per device size; JPEG/PNG with no alpha. Current documented sizes include iPhone 18 Pro Max 1260 × 2736, iPhone Air 1290 × 2796, iPhone 18 Pro 1179 × 2556, iPhone 16 Pro Max 1320 × 2868, and iPad 13-inch 2064 × 2752 or 2048 × 2732.
- Google Play Console preview assets: https://support.google.com/googleplay/android-developer/answer/9866151 — publication minimum is at least two screenshots across different device types; 4+ high-resolution screenshots (minimum 1080 px) in 9:16 portrait or 16:9 landscape are recommended for recommendation surfaces. Standard phone/tablet dimensions must be 320–3840 px per side, with the long side no more than 2.3× the short side. The feature graphic is 1024 × 500.
- Huawei AppGallery mobile asset specifications: https://developer.huawei.com/consumer/en/doc/agc-release_app — 3–8 screenshots, reference sizes 450 × 800 portrait or 800 × 450 landscape, PNG/JPG/JPEG/WEBP up to 5 MB; app category and device class can affect requirements.
- Huawei HarmonyOS asset specifications are documented separately: https://developer.huawei.com/consumer/en/doc/app/agc-help-app-visual-asset-spec-0000002277607976/ . Do not assume these HarmonyOS limits apply to every AppGallery Android app.

Presets are based on the above official tables as checked 8 December 2026. Store rules can change and device-specific slots differ; the in-app notes link to official documentation and do not guarantee store approval. Samsung Galaxy Store uses a clearly labelled generic canvas because a current public screenshot-dimension table was not verified; creators must confirm the current Seller Portal rules.

Orientation behaviour: the selected Store Studio preset determines the final canvas width, height and orientation. Uploaded source-image orientation does not switch the preset automatically. Source images are fitted or cropped into the chosen device/composition layout; preflight can flag likely crop issues. The fixed `custom` preset is 1080 × 1920 portrait and does not expose arbitrary width/height fields.

## Store Studio project model

The dedicated workspace persists one local project record in the existing IndexedDB `workspace` object store under key `store-studio-v17`:

- Project: `version`, `name`, `format` preset key, `theme`, `template`, default `device`, `finish`, and `savedAt`.
- Slide: stable `id`, source `screenshot` and optional `secondaryScreenshot` data URLs, `screenFit`, `headline`, `subtitle`, optional `callout`, `layout`, `angle`, `device`, `finish`, `accent`, `background`, text alignment/size/weight/width/line-height/letter-spacing/position controls, and creation timestamp.
- Store presets resolve to metadata for platform, device category, exact pixel dimensions, orientation, export MIME types, known per-format file-size caps, and recommended safe-area margins.

Source uploads are limited to 15 MB each and 30 MB of source image data per local project. A single screenshot set is capped by platform (Google Play up to 8, Huawei AppGallery up to 8, Apple up to 10; feature graphic is a single asset). PNG exports are encoded as opaque RGB/24-bit PNG, rather than a transparent RGBA canvas PNG, to meet store slots that prohibit alpha. JPEG is available everywhere in the selected preset; WebP is exposed only for the Huawei preset and only if the browser encoder supports it.
