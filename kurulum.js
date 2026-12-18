/* Boyut Lazer — "Ana ekrana ekle" (uygulama gibi kurma). Sol üstteki indir simgesi (#indirBtn) ile açılır.
   Android/Chrome: tarayıcının kendi kurulum penceresini açar.
   iPhone/Safari: Paylaş → Ana Ekrana Ekle adımlarını gösterir. */
(function () {
  var bekleyen = null;
  var kurulu = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {}
  }

  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); bekleyen = e; });
  window.addEventListener("appinstalled", function () { gizle(); });

  function gizle() { var b = document.getElementById("indirBtn"); if (b) b.classList.remove("on"); }

  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function rehber() {
    var css = ".kurR{position:fixed;inset:0;z-index:1100;background:rgba(8,9,12,.75);display:flex;align-items:flex-end;justify-content:center;padding:14px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}"
      + ".kurR>div{width:100%;max-width:420px;background:#14161c;color:#f3f3f5;border:1px solid rgba(255,196,40,.35);border-radius:20px;padding:20px 20px 16px}"
      + ".kurR h3{margin:0 0 12px;font-size:1.15rem}.kurR ol{margin:0;padding-left:22px;line-height:1.7;color:#d6d7dc}"
      + ".kurR b{color:#ffc428}.kurR button{display:block;width:100%;margin-top:16px;padding:13px;border:0;border-radius:12px;background:#ffc428;color:#111;font:inherit;font-weight:800;cursor:pointer}";
    var adimlar = ios
      ? "<li>Safari'de alttaki <b>Paylaş</b> simgesine dokun (kare ve yukarı ok).</li><li>Listeyi kaydırıp <b>Ana Ekrana Ekle</b>'yi seç.</li><li>Sağ üstte <b>Ekle</b>'ye dokun.</li>"
      : "<li>Tarayıcının sağ üstündeki <b>⋮</b> menüsünü aç.</li><li><b>Ana ekrana ekle</b> veya <b>Uygulamayı yükle</b>'ye dokun.</li><li><b>Ekle / Yükle</b> ile onayla.</li>";
    var k = document.createElement("div"); k.className = "kurR";
    k.innerHTML = "<style>" + css + "</style><div role='dialog' aria-modal='true' aria-label='Ana ekrana ekle'><h3>📲 Boyut Lazer'i ana ekrana ekle</h3><ol>" + adimlar + "</ol><button type='button'>Tamam</button></div>";
    document.body.appendChild(k);
    k.addEventListener("click", function (e) { if (e.target === k || e.target.tagName === "BUTTON") k.remove(); });
  }

  function kur() {
    var btn = document.getElementById("indirBtn");
    if (!btn || kurulu) return;
    btn.classList.add("on");
    btn.addEventListener("click", function () {
      if (bekleyen) {
        bekleyen.prompt();
        bekleyen.userChoice.then(function (r) { if (r.outcome === "accepted") gizle(); bekleyen = null; });
      } else rehber();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", kur); else kur();
})();
