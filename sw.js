const CACHE_NAME = "ejazati-2027-gh-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./src/core/constants.js",
  "./src/core/leaveEngine.js",
  "./src/core/egyptCalendarLite.js",
  "./src/core/timeLogsEngine.js",
  "./src/core/reportsEngine.js",
  "./src/data/holidays2027.js",
  "./src/db/backup.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
