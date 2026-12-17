/* Boyut Lazer — uygulama olarak kurulabilmesi için basit servis çalışanı.
   Bilerek önbellek tutmuyor: site her açılışta en güncel haliyle gelir. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function () { /* ağdan normal yükle */ });
