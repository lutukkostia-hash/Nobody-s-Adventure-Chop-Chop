// Работа без интернета. Страницу берём из сети, чтобы обновления приходили сразу, а без связи — из запаса.
const NAME = "peach-lumberjack-9";
const FILES = ["./", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("peach-lumberjack-") && k !== NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(request) {
  const cache = await caches.open(NAME);
  const net = fetch(request.url, { cache: "no-cache" }).then(r => {
    if (r.ok) cache.put("./", r.clone());
    return r;
  });
  // при плохой связи не ждём дольше 3 секунд
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(() => cache.match("./"));
  try {
    return (await Promise.race([net, slow])) || (await net);
  } catch (e) {
    return (await cache.match("./")) || Response.error();
  }
}

self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (request.mode === "navigate") e.respondWith(page(request));
  else e.respondWith(caches.match(request).then(r => r || fetch(request)));
});
