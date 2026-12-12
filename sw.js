/* Offline support: keep a copy of the app on the device.
   Opens from the saved copy (works with no internet), and quietly
   fetches a newer copy in the background when the internet is there. */
const CACHE = "teleprompter-v6";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./fonts/Vazirmatn-Regular.woff2",
  "./fonts/Vazirmatn-Bold.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const key = req.mode === "navigate" ? "./index.html" : req;
      const hit = await c.match(key, {ignoreSearch: true});
      const fresh = fetch(req).then(r => {
        if (r && r.ok) c.put(key, r.clone());
        return r;
      }).catch(() => null);
      if (hit) { e.waitUntil(fresh); return hit; }
      return (await fresh) || new Response("Offline and not saved yet.", {status: 503});
    })
  );
});
