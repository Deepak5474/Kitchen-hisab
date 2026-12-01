const CACHE_NAME = "kitchen-hisaab-v2";
const APP_SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icons/logo-chef.svg",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/icons/categories/rice.svg",
  "/icons/categories/roti.svg",
  "/icons/categories/sabzi.svg",
  "/icons/categories/nonveg.svg",
  "/icons/categories/dal.svg",
  "/icons/categories/snacks.svg",
  "/icons/categories/sweets.svg",
  "/icons/categories/drinks.svg",
  "/icons/categories/plate.svg",
  "/illustrations/empty-plate.svg",
  "/illustrations/empty-tiffin.svg",
  "/illustrations/empty-pot.svg",
  "/illustrations/empty-thali.svg",
  "/illustrations/splash-thali.svg",
  "/illustrations/food-pattern.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve(true);
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Skip Next.js HMR / webpack hot-update endpoints in dev mode
  if (url.pathname.includes("webpack-hmr") || url.pathname.includes("_next/webpack")) {
    return;
  }

  // Network-first strategy with offline cache fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => undefined);
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          const fallback = await caches.match("/");
          if (fallback) return fallback;
        }
        return new Response("Offline", { status: 503, statusText: "Offline" });
      })
  );
});
