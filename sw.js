/* Edsizer V23.3 service worker — lean versioned shell cache and safe upgrades. */
"use strict";
const CACHE_VERSION = "edsizer-shell-v23-3";
const APP_SHELL = [
  "./index.html", "./manifest.json",
  "./assets/css/style.css?v=23.3", "./assets/css/responsive.css?v=23.3", "./assets/css/polish.css?v=23.3",
  "./assets/js/app.js?v=23.3", "./assets/js/pwa.js?v=23.3", "./assets/js/iconpark.js?v=23.3", "./assets/css/iconpark.css?v=23.3", "./assets/css/store-studio.css?v=23.3",
  "./assets/icons/edsizer.svg", "./assets/icons/google-play-lockup.svg", "./assets/icons/app-store-lockup.svg", "./assets/icons/apkpure-lockup.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/favicon-64.png", "./assets/icons/apple-touch-icon-180.png",
  "./assets/previews/templates.webp", "./assets/previews/editor.webp", "./assets/previews/projects.webp",
  "./assets/images/edsizer-workspace-v23-3.webp", "./assets/images/edsizer-contact-bg.webp",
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
