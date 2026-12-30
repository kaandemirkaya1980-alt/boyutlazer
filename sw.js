/* Boyut Lazer — uygulama olarak kurulabilmesi için basit servis çalışanı.
   Bilerek önbellek tutmuyor: site her açılışta en güncel haliyle gelir. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var v = {}; try { v = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(v.baslik || "Boyut Lazer", { body: v.metin || "", icon: "gorseller/simge/simge-192.png", badge: "gorseller/simge/simge-192.png" }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.openWindow("siparis-panel.html"));
});
self.addEventListener("fetch", function () { /* ağdan normal yükle */ });
