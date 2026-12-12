/* Offline support: keep a copy of the app on the device.
   Opens from the saved copy (works with no internet), and quietly
   fetches a newer copy in the background when the internet is there. */
const CACHE = "teleprompter-v8";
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
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "vosk-models").map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin) return;
  if (/\/(models|lib)\//.test(u.pathname)) return;   // offline voice files: the app stores them itself
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const key = req.mode === "navigate" ? "./index.html" : req;
      const hit = await c.match(key, {ignoreSearch: true});
      const fresh = fetch(req.url, {cache: "no-cache"}).then(r => {   // always ask GitHub for the newest copy
        if (r && r.ok) c.put(key, r.clone());
        return r;
      }).catch(() => null);
      if (hit) { e.waitUntil(fresh); return hit; }
      return (await fresh) || new Response("Offline and not saved yet.", {status: 503});
    })
  );
});
