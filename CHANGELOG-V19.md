# Edsizer V19 — Store preview, Help and Contact polish

- Fixed Store Studio preview visibility by ensuring hidden canvas/empty-state elements respect the hidden attribute despite authored canvas display rules.
- Hardened screenshot decoding and import feedback; successful imports are counted and individual failures are reported after the batch.
- New empty Store Studio projects no longer trigger an unsaved-work warning until a real edit is made.
- Removed editor click-based dirty marking; opening tools or navigating does not mark work as changed. Brush gestures autosave after an actual stroke.
- Rebuilt Help into a practical onboarding guide covering the main workspaces, step-by-step workflow and common issues.
- Rebuilt Contact to match Edsizer branding with a prominent WhatsApp icon/linked phone number, an email-preparation form, and Facebook/YouTube icons clearly marked as not yet linked.
- Bumped static asset versions and service-worker cache to V19. Cache cleanup remains limited to Edsizer app-shell caches; IndexedDB/local projects are preserved.

## Notification delivery note
This static build has no community announcement backend, push subscription endpoint or VAPID configuration. It does not request notification permission or send unsolicited notifications. Real community push notifications require a secured push service and explicit opt-in UI; they must not be represented as active until that infrastructure exists.
