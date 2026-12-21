/* Anonim ziyaret sayacı. Kişisel bilgi tutulmaz: rastgele bir cihaz kimliği,
   açılan bölüm ve bakılan ürün. Rakamları sadece işletme istatistik.html'de görür. */
(function () {
  var URL_ = "https://evgbhtruknidqgtnhfij.supabase.co/rest/v1/olaylar";
  var KEY = "sb_publishable_XQWv_J2WvNse4CRw1wO70Q_XhGcy8ni";
  if (!/(^|\.)boyutlazer\.tr$/.test(location.hostname)) return;
  var kimlik;
  try {
    if (localStorage.getItem("bl_sahip")) return; // işletmenin kendi cihazı sayılmaz
    kimlik = localStorage.getItem("bl_ziyaretci");
    if (!kimlik) { kimlik = crypto.randomUUID(); localStorage.setItem("bl_ziyaretci", kimlik); }
  } catch (e) { return; }

  function yaz(tur, deger, gorsel) {
    fetch(URL_, {
      method: "POST", keepalive: true,
      headers: { "apikey": KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify({ ziyaretci: kimlik, tur: tur, deger: String(deger).slice(0, 120), gorsel: gorsel || null })
    }).catch(function () {});
  }
  function urun(tur, img, ad) {
    if (img) yaz(tur, ad || img.alt || "Ürün", img.getAttribute("src"));
  }

  yaz("sayfa", location.pathname.split("/").pop() || "index.html");

  // yakalama aşamasında dinlenir; sayfanın kendi tıklama kodlarını etkilemez
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var b = t.closest("#cats button");
    if (b) { yaz("bolum", b.lastChild.textContent.trim()); return; }
    var f = t.closest(".ft .buyut, .ft .al");
    if (f) { urun(f.classList.contains("al") ? "satinal" : "urun", f.closest(".ft").querySelector("img")); return; }
    if (t.closest("#lbAl")) urun("satinal", document.querySelector("#lb img"), document.getElementById("lbAd").textContent);
  }, true);
})();
