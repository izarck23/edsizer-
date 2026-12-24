/* Edsizer Current service worker — lean versioned shell cache and safe upgrades. */
"use strict";
const CACHE_VERSION = "edsizer-shell-v24-5-3-real-icon-studio-css-cleanup";
const APP_SHELL = [
  "./index.html", "./manifest.json",
  "./assets/css/style.css?v=23.5.3", "./assets/css/launch.css?v=24.5.3-css-organization", "./assets/css/responsive.css?v=23.5.3", "./assets/css/polish.css?v=24.5.2-critical-css", "./assets/css/home-refresh.css?v=24.5.3-real-icon-studio-footer", "./assets/css/onboarding-premium.css?v=24.5.3-real-icon-studio",
  "./assets/js/app.js?v=24.5.3-navigation-footer", "./assets/js/home-refresh.js?v=24.5.3-navigation-footer", "./assets/js/core/canvas-utils.js?v=23.5.3", "./assets/js/core/file-utils.js?v=23.5.3", "./assets/js/core/zip-utils.js?v=23.5.3", "./assets/js/export/image-exports.js?v=23.5.3", "./assets/js/editor/pixel-processing.js?v=23.5.3", "./assets/js/editor/history.js?v=23.5.3", "./assets/js/editor/image-adjustments.js?v=23.5.3", "./assets/js/editor/layer-renderer.js?v=23.5.3", "./assets/js/store/formats.js?v=24.4.0-games", "./assets/js/pwa.js?v=24.5.0-project-library-autosave", "./assets/js/iconpark.js?v=23.5.3-r12", "./assets/css/iconpark.css?v=23.5.3", "./assets/css/store-studio.css?v=24.4.0-store-focus-game", "./assets/css/icon-studio.css?v=24.2.0-workspace-ux", "./assets/js/icon-studio.js?v=24.5.0-icon-project-autosave",
  "./assets/icons/brand-mark-64.webp", "./assets/icons/edsizer.svg", "./assets/icons/google-play-lockup.svg", "./assets/icons/app-store-lockup.svg", "./assets/icons/apkpure-lockup.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/favicon-64.png", "./assets/icons/apple-touch-icon-180.png",
  "./assets/previews/templates.webp", "./assets/previews/editor.webp?v=24.5.2", "./assets/previews/projects-showcase.svg", "./assets/previews/store-studio.svg",
  "./assets/images/edsizer-workspace.webp", "./assets/images/edsizer-contact-bg.webp", "./assets/images/intro-dashboard-templates.webp?v=24.5.2", "./assets/images/intro-dashboard-store.webp?v=24.5.2", "./assets/previews/projects.webp", "./assets/images/intro-dashboard-icons.webp?v=24.5.3-real-icon-studio",
  "./assets/images/edsizer-template-showcase.webp", "./assets/images/template-wellness-coach.webp", "./assets/images/template-coffee.webp", "./assets/images/template-live-music.webp", "./assets/images/template-santorini.webp", "./assets/images/template-facial.webp", "./assets/images/template-burger.webp", "./assets/images/template-businessman.webp", "./assets/images/template-grand-opening.webp", "./assets/images/template-workspace.webp", "./assets/images/template-wellness.webp", "./assets/images/template-skincare.webp", "./assets/images/template-resort.webp", "./assets/images/template-webinar.webp", "./assets/images/template-creative-desk.webp", "./assets/images/template-wedding-invite.webp", "./assets/images/template-property.webp", "./assets/images/template-fine-dining.webp", "./assets/images/template-coffee-special.webp", "./assets/images/template-live-stage.webp", "./assets/images/template-santorini-escape.webp", "./assets/images/template-spa-treatment.webp", "./assets/images/template-burger-special.webp", "./assets/images/template-business-consultant.webp", "./assets/images/template-grand-opening-scene.webp", "./assets/images/template-modern-workspace.webp", "./assets/images/template-wellness-lifestyle.webp", "./assets/images/template-skincare-product.webp", "./assets/images/template-resort-pool.webp", "./assets/images/template-webinar-host.webp", "./assets/images/template-creative-studio.webp", "./assets/images/template-wedding-suite.webp", "./assets/images/template-modern-interior.webp", "./assets/images/template-fine-dining.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("edsizer-") && key !== CACHE_VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) client.postMessage({ type: "EDSIZER_UPDATE_READY", version: CACHE_VERSION });
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
      return response;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok && response.type === "basic") {
      const copy = response.clone();
      caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
    }
    return response;
  })));
});
