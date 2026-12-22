/* keilyn kawai store — service worker PWA.
   File pendamping index.html di hosting toko (GitHub Pages),
   sejajar manifest.webmanifest. Tugasnya cuma bikin web bisa
   dipasang ke layar utama + shell-nya tetap kebuka saat sinyal
   jelek. Data katalog/rekapan/loyalty tetap langsung dari
   Supabase (tidak di-cache), dan halaman selalu diambil versi
   terbaru dulu dari jaringan supaya update toko langsung tampil. */
var CACHE_NAME = "keilyn-store-v3";
var SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        return name === CACHE_NAME ? null : caches.delete(name);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  /* Hanya file toko sendiri yang diurus; Supabase, font, dan
     layanan luar lewat apa adanya. */
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    /* Halaman: jaringan dulu (selalu versi terbaru), cache cuma
       cadangan kalau lagi offline. */
    event.respondWith(
      fetch(request).then(function (response) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put("./index.html", copy);
        });
        return response;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true });
      })
    );
    return;
  }

  /* Aset toko (ikon, logo): cache dulu biar cepat, sambil
     diperbarui diam-diam dari jaringan. */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return cached;
      });
      return cached || network;
    })
  );
});
