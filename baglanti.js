/* Boyut Lazer – WhatsApp ve Instagram butonlarını her ortamda açar.
   Telefon (Safari, Chrome, Instagram içi tarayıcı, ana ekrana eklenmiş uygulama):
     doğrudan WhatsApp / Instagram uygulamasını açar; uygulama yoksa web sayfasına düşer.
   Bilgisayar: WhatsApp Web'i ve Instagram profilini yeni sekmede açar. */
(function () {
  var IG_KULLANICI = "boyutlazer02";
  var ua = navigator.userAgent || "";
  var mobil = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));

  function waBilgi(href) {
    var m = /wa\.me\/(\d+)(?:\?text=([^#]*))?/.exec(href || "");
    return m ? { tel: m[1], metin: m[2] || "" } : null;
  }
  function igMi(href) { return /instagram\.com\/[^/?#]+/i.test(href || ""); }

  // Test için dışarı açık: hangi adrese gidileceğini döndürür
  window.blHedef = function (href, mobilMi) {
    var w = waBilgi(href);
    if (w) {
      var q = "phone=" + w.tel + (w.metin ? "&text=" + w.metin : "");
      return mobilMi ? { uyg: "whatsapp://send?" + q, yedek: "https://wa.me/" + w.tel + (w.metin ? "?text=" + w.metin : "") }
                     : { yeni: "https://web.whatsapp.com/send?" + q };
    }
    if (igMi(href)) {
      return mobilMi ? { uyg: "instagram://user?username=" + IG_KULLANICI, yedek: "https://www.instagram.com/" + IG_KULLANICI + "/" }
                     : { yeni: "https://www.instagram.com/" + IG_KULLANICI + "/" };
    }
    return null;
  };

  function uygulamayiAc(uyg, yedek) {
    var gitti = false;
    function gizlendi() { if (document.hidden) gitti = true; }
    document.addEventListener("visibilitychange", gizlendi);
    window.addEventListener("pagehide", gizlendi);
    location.href = uyg;
    setTimeout(function () {
      document.removeEventListener("visibilitychange", gizlendi);
      if (!gitti && !document.hidden) location.href = yedek; // uygulama açılmadıysa web adresi
    }, 1600);
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var h = window.blHedef(a.href, mobil);
    if (!h) return;
    e.preventDefault();
    if (h.yeni) {
      var w = window.open(h.yeni, "_blank", "noopener");
      if (!w) location.href = h.yeni; // açılır pencere engellendiyse aynı sekmede aç
    } else {
      uygulamayiAc(h.uyg, h.yedek);
    }
  }, true);
})();
