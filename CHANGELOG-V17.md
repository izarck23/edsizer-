# Edsizer V17 — Store Studio Production Workflow

- Added a dedicated multi-slide Store Studio workspace while preserving the existing image editor and Icon Studio.
- Added local screenshot batch import (PNG/JPEG/WebP), per-slide replacement, duplication, reset, delete, drag reorder and keyboard reorder.
- Added platform/device format presets (Apple iPhone/iPad, Google Play phone/tablet/feature graphic, Huawei AppGallery, Samsung generic and custom), four coordinated composition systems, eighteen shared color themes and original vector device frame artwork.
- Added an opaque 24-bit PNG encoder for store slots that prohibit alpha channels; JPEG and supported WebP remain selectable according to preset policy.
- Added editable per-slide headline, supporting copy, optional callout text block, typography weight/size/width/alignment/spacing, layout, device angle, accent and background.
- Added optional two-device compositions using two real screenshot inputs and light/dark original device-frame finishes.
- Added mobile crop reset/cancel/fit actions and large keyboard/touch-operable corner handles.
- Added full-set preview, basic text/contrast checks, individual export and ZIP set export with a manifest.
- Store projects persist in the existing IndexedDB workspace under a separate versioned key; no project records are cleared.
- Separated the global footer from main content and added responsive Store Studio layout.
- No third-party mock-up assets or dependencies added.

## Known boundaries

- Device frames are original 2D vector/canvas artwork, not photorealistic 3D hardware renders.
- Local browser storage only; no cloud accounts, collaboration, upload or server-side project authorization.
- Presets are helpful dimensions, not a store approval guarantee.
- Updated preset metadata from current official store guidance: Apple 6.9/6.5/6.3-inch iPhone and 13-inch iPad classes; Google Play phone/tablet/feature graphic; Huawei 1080 × 1920 and WebP/JPEG/PNG file caps; Samsung remains a generic canvas with an explicit verification note.
- Added import progress, preview loading, export success/error feedback, 15 MB per-source and 30 MB per-project import guards, and store-specific slide count limits.
- Added a dismissible service-worker update notice with an explicit reload confirmation; first-time installation does not show a false update prompt.
