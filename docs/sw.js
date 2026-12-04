const prefix = "focus-inha:" + self.registration.scope + ":",
  version = prefix + "4";
const files = [
  "./",
  "index.html",
  "styles.css",
  "config.js",
  "forest.js",
  "app.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "maskable.png",
];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll(files.map((f) => new Request(f, { cache: "reload" }))),
      ),
  );
self.onmessage = (e) => {
  if (e.data === "activate") self.skipWaiting();
};
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    !files.some(
      (f) => new URL(f, self.registration.scope).href === u.origin + u.pathname,
    )
  )
    return;
  e.respondWith(
    caches
      .open(version)
      .then(
        async (c) => (await c.match(u.origin + u.pathname)) || fetch(e.request),
      ),
  );
};
