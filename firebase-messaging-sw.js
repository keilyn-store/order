// keilyn kawai store — Firebase Cloud Messaging service worker.
// File ini WAJIB diupload sejajar index.html di root repo GitHub order
// (keilyn-store/order), namanya persis: firebase-messaging-sw.js
// Salinan di assets/ ini buat didownload dari panel admin.
//
// ISI config publik Firebase Keilyn di bawah ini, sama persis dengan
// FCM_CONFIG di index.html. Config publik memang aman tampil di web.
// Yang rahasia cuma service account JSON di secret Supabase
// (FIREBASE_SERVICE_ACCOUNT), tidak pernah ada di file ini.
var FCM_CONFIG = {
  apiKey: "AIzaSyCU8kgZiQPZ_NkSFVpWlpi_QNqpA_0GxXg",
  authDomain: "keilyn-3ba76.firebaseapp.com",
  projectId: "keilyn-3ba76",
  storageBucket: "keilyn-3ba76.firebasestorage.app",
  messagingSenderId: "867594709228",
  appId: "1:867594709228:web:bf717bee17c1b5b65b1dc9"
};

var ROOT = self.registration.scope.replace(/assets\/$/, "");
var ICON = ROOT + "icon-192.png";
// Badge status bar Android hanya membaca bentuk (alpha), jadi wajib
// siluet putih transparan — ikon opak full-color tampil kotak putih.
var BADGE = ROOT + "icon-192.png";

function tampilkanNotif(d) {
  d = d || {};
  var badge = parseInt(d.badge, 10);
  if (!(badge > 0)) badge = 1;
  var jobs = [];
  if (self.navigator && self.navigator.setAppBadge) {
    jobs.push(self.navigator.setAppBadge(badge).catch(function () {}));
  }
  // Badge + notifikasi panel + getar ditunggu bareng (waitUntil di
  // pemanggil), biar SW tidak dimatikan sebelum badge kepasang.
  // Sama persis dengan handler foreground di index.html.
  jobs.push(self.registration.showNotification(d.title || "keilyn kawai store ♡", {
    body: d.body || "Ada order / chat baru di keilyn kawai store.",
    icon: ICON,
    badge: BADGE,
    tag: (d.type || "order") + "-" + (d.code || d.thread || "keilyn"),
    renotify: true,
    silent: false,
    vibrate: [200, 80, 200, 80, 200],
    timestamp: Date.now(),
    data: { url: d.url || "./?admin=1", code: d.code || "", type: d.type || "order", thread: d.thread || "" }
  }));
  return Promise.all(jobs);
}

if (FCM_CONFIG.apiKey) {
  importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
  firebase.initializeApp(FCM_CONFIG);
  // Pesan dari server sengaja data-only (tanpa field notification),
  // jadi yang menampilkan notifikasi selalu kode ini, tidak dobel.
  firebase.messaging().onBackgroundMessage(function (payload) {
    return tampilkanNotif((payload && payload.data) || {});
  });
} else {
  // Config belum diisi: tetap tangani push mentah kalau ada, biar
  // tidak error. Push asli baru jalan setelah config diisi.
  self.addEventListener("push", function (event) {
    var d = {};
    try {
      var raw = (event.data && event.data.json()) || {};
      d = Object.assign({}, raw.notification || {}, raw.data || raw);
    } catch (e) {}
    event.waitUntil(tampilkanNotif(d));
  });
}

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  if (self.navigator && self.navigator.clearAppBadge) {
    self.navigator.clearAppBadge().catch(function () {});
  }
  var target = (event.notification.data && event.notification.data.url) || "./?admin=1";
  var url = new URL(target, ROOT).href;
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(ROOT) === 0 && "focus" in list[i]) {
          if ("navigate" in list[i]) list[i].navigate(url).catch(function () {});
          return list[i].focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
