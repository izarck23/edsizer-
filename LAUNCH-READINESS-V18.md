# Edsizer V18 launch and real-user testing checklist

**Build status:** Release candidate for supervised testing — not yet approved for unrestricted public launch.

## Completed in V18

- Store Studio screenshot import hardened with file type normalization, image decoding, size checks, and clearer import errors.
- Store screenshot zoom and crop-position controls added per slide.
- Original generic phone, Android, tablet, laptop and multi-device vector presentations added.
- Projects remain a separate workspace from the image editor.
- Header and footer are independent page regions.
- PWA shell cache bumped to V18; older `edsizer-*` Cache Storage entries are removed on service-worker activation without deleting IndexedDB or localStorage.
- Hosting cache revalidation rules added for `index.html`, `sw.js` and `manifest.json`.
- Privacy and Terms drafts published in-app and as standalone Markdown files.
- Device mockup and template licensing decisions documented.

## Required before public launch

### Legal and ownership
- [ ] Replace `[INSERT LEGAL NAME / BUSINESS NAME]` in the privacy and terms pages.
- [ ] Add the operator's postal/registered address and governing jurisdiction.
- [ ] Confirm the person/entity operating Edsizer owns or is licensed to use the code, brand, logo and bundled assets.
- [ ] Confirm hosting provider, hosting region, server logs, log retention and any subprocessors; update the privacy policy.
- [ ] Obtain legal review for the countries where the service will be offered.
- [ ] Confirm contact email is monitored and the contact route works on desktop and mobile.

### Hosting and security
- [ ] Deploy only over HTTPS and verify redirects/canonical domain.
- [ ] Verify actual response headers on the production host: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame protections and Cache-Control.
- [ ] Confirm `https://esm.sh` is allowed by both the CSP response header and the in-page CSP for the pinned IconPark package.
- [ ] Confirm the production host serves `.webp`, `.svg`, `.js`, `.css`, `.json`, `.md`, `.zip` with correct MIME types.
- [ ] Confirm service-worker update on a real installed PWA, including upgrade from V17 and no loss of IndexedDB/localStorage projects.
- [ ] Confirm old app-shell caches are removed while local project data survives.
- [ ] Review hosting access logs and error reporting; do not add analytics or ads without updating the privacy policy and consent controls where required.

### Functional and device testing
- [ ] Android Chrome: import PNG, JPEG and WebP; test multiple files, very tall screenshots, rotated screens and a 15 MB boundary.
- [ ] Android Chrome: change Google Play, Huawei and custom output sizes; inspect zoom, fit/contain and horizontal/vertical crop controls.
- [ ] Android Chrome: test phone, Android, tablet, laptop and multi-device presentations; verify export dimensions and image quality.
- [ ] iOS Safari: test file picker, canvas rendering, ZIP download, share sheet and PWA installation/update behavior.
- [ ] Desktop Chrome, Firefox and Safari: test full-width layouts, drag reorder, keyboard reorder, save/reopen and exports.
- [ ] Tablet portrait and landscape: test navigation, artboard sizing, inspector reachability and scroll behavior.
- [ ] Test with reduced motion, keyboard only, screen reader, 200% zoom and narrow viewport.
- [ ] Test low-memory devices with several large images and monitor for tab reloads or canvas allocation failures.
- [ ] Confirm export formats are actually encoded as selected; verify PNG/JPEG/WebP MIME and file sizes.
- [ ] Confirm all errors are visible and do not silently drop imported screenshots.

## Suggested supervised user test (5–8 people)

Ask testers to complete these tasks without coaching:

1. Open Store Studio and create a new listing project.
2. Import three real app screenshots from their device.
3. Choose a target store format and explain what the dimensions mean.
4. Adjust the screenshot zoom and crop until important UI is visible.
5. Switch between phone, tablet, laptop and multi-device layouts.
6. Reorder a slide, edit its headline, save the project and reopen it.
7. Export one slide and the complete ZIP set.
8. Find Projects, Privacy, Terms and Contact without assistance.

Record task completion, time, confusion points, upload failures, export failures, device/browser, and severity of bugs. Do not collect passwords, real account screenshots, or sensitive personal information. Ask permission before recording a session or retaining submitted files.

## Release gate

Do not describe the app as bug-free or fully launch-ready until the functional/device checklist passes on real target devices and the legal/hosting items above are completed. V18 has passed static source checks and local HTTP asset checks, but a full interactive browser run was not completed in this environment.
