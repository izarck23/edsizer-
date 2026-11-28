# Device mockup source and licence review — V18

Reviewed: 28 November 2026

Edsizer's bundled device frames are original, generic canvas drawings and are not intended to reproduce exact Apple hardware. The generic phone frame avoids Apple-specific sensor housing details; users preparing Apple marketing artwork should use official Apple product bezels as supplied. No third-party device PNG, PSD, Figma file, or rendered product image is redistributed in the application.

## Sources users can open themselves

| Source | Platforms/devices | What was verified | Edsizer handling |
|---|---|---|---|
| Apple Design Resources — https://developer.apple.com/design/resources/ | Official Apple product bezels, iPhone, iPad, Mac and other devices | Apple links to official product bezel downloads. Apple's marketing guidelines require Apple product images to be used as supplied; do not tilt, crop, add effects, or simulate Apple hardware. | Link only. User downloads from Apple. Do not bundle or modify the official files. |
| Apple Marketing Resources and Identity Guidelines — https://developer.apple.com/app-store/marketing/guidelines/ | Apple product marketing | Official policy says Apple product images must be used as-is; generic device illustrations must avoid Apple-unique details. | Guidance link only. |
| Mobile FIRST mockup library — https://www.webmobilefirst.com/en/mockups/ | iPhone, Samsung, Pixel, iPad, Galaxy Tab, MacBook and other devices | Library advertises free transparent PNG/PSD mockups. Individual product pages can impose narrower terms: the inspected generic Android asset page expressly says personal use only. The general library search snippet and the product-specific page are not fully consistent, so per-asset terms must control. | Link only, with an explicit warning to inspect each asset's licence. Not bundled, and not presented as a blanket commercial-use source. |
| StoreGlow mockup generator — https://storeglow.app/mockups/ | iPhone, Android, tablets, Mac | Public page describes free device mockups and generated PNGs, but a sufficiently clear standalone asset licence was not verified during this review. | Optional external tool link only; no files bundled and no commercial licence claim. |
| Boxmock — https://github.com/boxcreate/boxmock | Pixel-style Android phone mockup | Repository describes itself as GPL-3.0 open source and says generated outputs can be used commercially. GPL obligations apply to code distribution; generated output and included assets still need review against repository notices. | Research reference only; no code or files copied into Edsizer. |
| AppShots — https://github.com/TheProductArchitect/appshots | iPhone, Android and iPad screenshot compositions | Repository page identifies MIT licence and documents device frame rendering, background, zoom and batch export patterns. | Research reference only; no code or files copied into Edsizer. |
| AppShots — https://github.com/TheProductArchitect/appshots | iPhone, Android and iPad app-store screenshot generator | Repository page identifies the project as MIT-licensed and documents device frame rendering and screenshot composition features. | UX/code research only; no source files copied. |

## Apple compliance note

Apple's official guidance: https://developer.apple.com/app-store/marketing/guidelines/ . Apple product images are not generic mockups. Use official Apple product bezels as-is. If a user chooses Edsizer's editable generic frame, it must remain visually generic and must not reproduce Apple-specific housing details in marketing artwork.

## Safe-use policy

- Do not scrape or bulk-download third-party device libraries.
- Do not bundle third-party device frames into Edsizer unless a clear licence expressly permits redistribution inside an end-user editor/template product.
- Do not describe a free download as commercially licensed unless the specific asset's terms support that use.
- Keep the source URL and licence text/date with any future asset that is explicitly approved for inclusion.
- Users are responsible for checking trademark and product-image rules for the platform and the target marketing context.
