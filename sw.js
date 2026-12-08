/* Edsizer Current service worker — lean versioned shell cache and safe upgrades. */
"use strict";
const CACHE_VERSION = "edsizer-shell-v23-5-3-r12";
const APP_SHELL = [
  "./index.html", "./manifest.json",
  "./assets/css/style.css?v=23.5.3", "./assets/css/responsive.css?v=23.5.3", "./assets/css/polish.css?v=23.5.3-r11",
  "./assets/js/app.js?v=23.5.3-r11", "./assets/js/core/canvas-utils.js?v=23.5.3", "./assets/js/core/file-utils.js?v=23.5.3", "./assets/js/core/zip-utils.js?v=23.5.3", "./assets/js/export/image-exports.js?v=23.5.3", "./assets/js/editor/pixel-processing.js?v=23.5.3", "./assets/js/editor/history.js?v=23.5.3", "./assets/js/editor/image-adjustments.js?v=23.5.3", "./assets/js/editor/layer-renderer.js?v=23.5.3", "./assets/js/store/formats.js?v=23.5.3-r11", "./assets/js/pwa.js?v=23.5.3", "./assets/js/iconpark.js?v=23.5.3-r12", "./assets/css/iconpark.css?v=23.5.3", "./assets/css/store-studio.css?v=23.5.3",
  "./assets/icons/edsizer.svg", "./assets/icons/google-play-lockup.svg", "./assets/icons/app-store-lockup.svg", "./assets/icons/apkpure-lockup.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/favicon-64.png", "./assets/icons/apple-touch-icon-180.png",
  "./assets/previews/templates.webp", "./assets/previews/editor.webp", "./assets/previews/projects-showcase.svg",
  "./assets/images/edsizer-workspace.webp", "./assets/images/edsizer-contact-bg.webp",
  "./assets/images/edsizer-template-showcase.webp"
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
