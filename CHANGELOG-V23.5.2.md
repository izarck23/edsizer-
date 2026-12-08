# Edsizer V23.5.2 — Welcome-flow and PWA install hotfix

## Fixed
- Intro Start creating / Skip now dismiss synchronously; the welcome action no longer waits for an app-ready event, font readiness, or artificial progress delays.
- Intro state is normalized on every page load, so a session-marked welcome screen cannot leave `intro-open`/overlay state behind after reload or viewport/orientation changes.
- Keyboard Escape dismisses the welcome screen; native Enter/Space activation on buttons remains available.

## Added
- A visible Install Edsizer action when not already running as an installed PWA.
- Uses the browser's `beforeinstallprompt` prompt where supported and gives Safari/other browsers their native Add to Home Screen instructions as a fallback.
- Removes the install action after app installation.

## Cache / hosting
- Bumped static asset query strings and service-worker cache name to `edsizer-shell-v23-5-2`; activation removes prior `edsizer-*` caches.
- PWA installation requires HTTPS (GitHub Pages provides HTTPS), a valid manifest, icons and a registered service worker. Local file previews cannot install as a PWA.

## Validation
- `python tests/verify_source.py` passed.
- JavaScript syntax checks passed.
- Static validation only; real install prompts and reload/orientation behavior still require testing in supported browsers/devices.
