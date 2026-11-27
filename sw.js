/* Edsizer service worker — bump CACHE_VERSION when shipping a new release. */
"use strict";
const CACHE_VERSION = "edsizer-shell-v8";
const APP_SHELL = [
  "./index.html", "./manifest.json",
  "./assets/css/style.css?v=8", "./assets/css/responsive.css?v=8", "./assets/css/polish.css?v=8",
  "./assets/js/app.js?v=8", "./assets/js/pwa.js?v=8",
  "./assets/icons/edsizer.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith("edsizer-shell-") && key !== CACHE_VERSION)
      .map((key) => caches.delete(key))
  )));
  self.clients.claim();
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
