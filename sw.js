/* Fındık Kitabı — Service Worker (PWA, çevrimdışı önbellek) */
const CACHE = "finduk-v1";
const PRECACHE = [
  "./",
  "./index.html",
  "./app.js",
  "./styles.css",
  "./manifest.json",
  "./assets/pages/page-01.jpg",
  "./assets/pages/page-02.jpg",
  "./assets/pages/page-03.jpg",
  "./assets/pages/page-04.jpg",
  "./assets/pages/page-05.jpg",
  "./assets/pages/page-06.jpg",
  "./assets/pages/page-07.jpg",
  "./assets/pages/page-08.jpg",
  "./assets/pages/page-09.jpg",
  "./assets/pages/page-10.jpg",
  "./assets/pages/page-11.jpg",
  "./assets/pages/page-12.jpg",
  "./assets/pages/page-13.jpg",
  "./assets/pages/page-14.jpg",
  "./assets/parmak-izi.png",
  "./sounds/giris.mp3",
  "./sounds/orman_neseli.mp3",
  "./sounds/yol_ayrimi_gizem.mp3",
  "./sounds/kurtarma.mp3",
  "./sounds/kopru_oyun.mp3",
  "./sounds/bilge_agac_final.mp3",
  "./sounds/imza_sayfasi.mp3"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  /* sadece GET istekleri önbelleklenir */
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (!res || res.status !== 200 || res.type === "opaque") return res;
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      }).catch(() => cached);
    })
  );
});
