/* Boyut Lazer — siteye ilk girişte açılan karşılama formu (ad soyad + telefon + izin).
   Üç sayfada da aynı dosya kullanılır. Bir kez dolduran (ya da geçen) müşteriye tekrar gösterilmez.
   Kayıtlar Supabase'deki "boyutlazer" projesinin "musteriler" tablosuna gider.
   Buradaki anahtar tarayıcı için yapılmış "publishable" anahtardır: ziyaretçi sadece kayıt
   EKLEYEBİLİR, listeyi okuyamaz (tablo kuralı). Listeyi Supabase panelinden görürsün. */
(function () {
  var ANAHTAR = "bl_karsilama_v1";
  try { if (localStorage.getItem(ANAHTAR)) return; } catch (e) {}

  var SUPABASE_URL = "https://evgbhtruknidqgtnhfij.supabase.co";
  var SUPABASE_KEY = "sb_publishable_XQWv_J2WvNse4CRw1wO70Q_XhGcy8ni";

  function musteriKaydet(veri) {
    return fetch(SUPABASE_URL + "/rest/v1/musteriler", {
      method: "POST",
      headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify({ ad_soyad: veri.ad_soyad, telefon: veri.telefon, izin: true, sayfa: (veri.sayfa || "").slice(0, 100) })
    }).then(function (r) { if (!r.ok) throw new Error("kayit " + r.status); return veri; });
  }

  var css = ''
  + '.blk{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px;'
  + 'background:rgba(8,9,12,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);'
  + 'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:blkAc .35s ease}'
  + '@keyframes blkAc{from{opacity:0}to{opacity:1}}'
  + '.blk-kart{width:100%;max-width:400px;max-height:calc(100dvh - 36px);overflow:auto;background:#14161c;color:#f3f3f5;'
  + 'border:1px solid rgba(255,196,40,.35);border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.6);animation:blkYuk .45s cubic-bezier(.2,.8,.2,1)}'
  + '@keyframes blkYuk{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}'
  + '.blk-gorsel{position:relative;height:clamp(90px,16vh,150px);border-radius:22px 22px 0 0;overflow:hidden;background:#0b0c10}'
  + '.blk-gorsel img{width:100%;height:100%;object-fit:cover;object-position:center;display:block;filter:brightness(1.45) contrast(1.1)}'
  + '.blk-gorsel:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 75%,#14161c)}'
  + '.blk-ic{padding:4px 22px 22px}'
  + '.blk-rozet{display:inline-flex;align-items:center;gap:6px;font-size:.7rem;font-weight:800;letter-spacing:.1em;color:#ffc428;'
  + 'background:rgba(255,196,40,.12);border:1px solid rgba(255,196,40,.3);border-radius:99px;padding:5px 11px;margin-top:-6px;position:relative}'
  + '.blk-rozet:before{content:"";width:6px;height:6px;border-radius:50%;background:#ffc428}'
  + '.blk h2{font-size:1.45rem;line-height:1.2;margin:12px 0 6px;color:#fff}'
  + '.blk p.blk-alt{color:#a9abb3;font-size:.92rem;margin:0 0 16px;line-height:1.45}'
  + '.blk label.blk-et{display:block;font-size:.8rem;font-weight:700;color:#cfd0d6;margin:10px 0 5px}'
  + '.blk input[type=text],.blk input[type=tel]{width:100%;box-sizing:border-box;font-size:16px;padding:12px 14px;border-radius:12px;'
  + 'border:1.5px solid #2c2f38;background:#0e1015;color:#fff;outline:none;transition:border-color .2s}'
  + '.blk input:focus{border-color:#ffc428}'
  + '.blk-hata{color:#ff7a7a;font-size:.78rem;min-height:1em;margin-top:4px}'
  + '.blk-izin{display:flex;gap:10px;align-items:flex-start;margin:14px 0 4px;font-size:.82rem;color:#b9bac1;line-height:1.4;cursor:pointer}'
  + '.blk-izin input{width:22px;height:22px;flex:none;margin:1px 0 0;accent-color:#ffc428}'
  + '.blk-btn{display:block;width:100%;margin-top:16px;padding:15px;border:0;border-radius:14px;font-size:1.05rem;font-weight:800;'
  + 'background:#ffc428;color:#111;cursor:pointer;box-shadow:0 8px 24px rgba(255,196,40,.25);transition:opacity .2s,transform .1s}'
  + '.blk-btn:active{transform:scale(.98)}'
  + '.blk-btn:disabled{opacity:.4;box-shadow:none;cursor:not-allowed}'
  + '.blk-gec{display:block;margin:12px auto 0;background:none;border:0;color:#8d8f98;font-size:.82rem;text-decoration:underline;cursor:pointer}'
  + '.blk-not{font-size:.72rem;color:#7d7f88;text-align:center;margin-top:10px;line-height:1.4}';

  var html = ''
  + '<div class="blk-kart">'
  + '  <div class="blk-gorsel"><img src="gorseller/arkaplan-2.jpg" alt="Boyut Lazer Atölyesi"></div>'
  + '  <div class="blk-ic">'
  + '    <span class="blk-rozet">HOŞ GELDİN</span>'
  + '    <h2 id="blkBaslik">Boyut Lazer\'e hoş geldin 👋</h2>'
  + '    <p class="blk-alt">İndirim ve kampanyalardan ilk sen haberdar ol. Adını ve telefonunu bırak, alışverişe başla.</p>'
  + '    <label class="blk-et" for="blkAd">Ad Soyad</label>'
  + '    <input id="blkAd" type="text" autocomplete="name" placeholder="Örn. Ayşe Yılmaz" maxlength="60">'
  + '    <label class="blk-et" for="blkTel">Telefon numarası</label>'
  + '    <input id="blkTel" type="tel" inputmode="numeric" autocomplete="tel" placeholder="05xx xxx xx xx" maxlength="14">'
  + '    <div class="blk-hata" id="blkHata"></div>'
  + '    <label class="blk-izin"><input type="checkbox" id="blkIzin">'
  + '      <span>Boyut Lazer\'in indirim ve kampanyalarını WhatsApp\'tan almak istiyorum. Bilgilerim yalnızca bunun için kullanılır, istediğim zaman "İPTAL" yazarak çıkabilirim.</span></label>'
  + '    <button class="blk-btn" id="blkBasla" disabled>Alışverişe Başla</button>'
  + '    <button class="blk-gec" id="blkGec" type="button">Şimdilik geç</button>'
  + '  </div>'
  + '</div>';

  function kur() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var kutu = document.createElement("div");
    kutu.className = "blk"; kutu.setAttribute("role", "dialog"); kutu.setAttribute("aria-modal", "true");
    kutu.setAttribute("aria-labelledby", "blkBaslik"); kutu.innerHTML = html;
    document.body.appendChild(kutu);
    var eskiTasma = document.body.style.overflow; document.body.style.overflow = "hidden";

    var ad = kutu.querySelector("#blkAd"), tel = kutu.querySelector("#blkTel"),
        izin = kutu.querySelector("#blkIzin"), btn = kutu.querySelector("#blkBasla"),
        hata = kutu.querySelector("#blkHata");

    function rakamlar() {
      var d = tel.value.replace(/\D/g, "");
      if (d.indexOf("90") === 0 && d.length > 11) d = d.slice(2);
      if (d.length === 10 && d[0] === "5") d = "0" + d;
      return d;
    }
    function telGecerli() { return /^05\d{9}$/.test(rakamlar()); }
    function adGecerli() { return ad.value.trim().split(/\s+/).filter(Boolean).length >= 2; }
    function guncelle() { btn.disabled = !(adGecerli() && telGecerli() && izin.checked); }

    tel.addEventListener("input", function () {
      var d = tel.value.replace(/\D/g, "");
      if (d.indexOf("90") === 0 && d.length > 11) d = d.slice(2);
      if (d[0] === "5") d = "0" + d;
      d = d.slice(0, 11);
      var p = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
      tel.value = p.filter(Boolean).join(" ");
      hata.textContent = (d.length >= 11 && !telGecerli()) ? "Numara 05 ile başlamalı ve 11 haneli olmalı." : "";
      guncelle();
    });
    tel.addEventListener("blur", function () {
      if (tel.value && !telGecerli()) hata.textContent = "Numara 05 ile başlamalı ve 11 haneli olmalı.";
    });
    ad.addEventListener("input", guncelle);
    ad.addEventListener("blur", function () {
      if (ad.value.trim() && !adGecerli()) hata.textContent = "Lütfen adını ve soyadını yaz.";
      else if (hata.textContent.indexOf("adını") > -1) hata.textContent = "";
    });
    izin.addEventListener("change", guncelle);

    function kapat(durum) {
      try { localStorage.setItem(ANAHTAR, durum); } catch (e) {}
      document.body.style.overflow = eskiTasma;
      kutu.style.transition = "opacity .25s"; kutu.style.opacity = "0";
      setTimeout(function () { kutu.remove(); }, 260);
    }
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = "Kaydediliyor…";
      musteriKaydet({ ad_soyad: ad.value.trim(), telefon: rakamlar(), izin: true, sayfa: location.pathname, tarih: new Date().toISOString() })
        .then(function () { kapat("kayit"); })
        .catch(function () { btn.textContent = "Alışverişe Başla"; guncelle(); hata.textContent = "Kaydedilemedi, tekrar dene."; });
    });
    kutu.querySelector("#blkGec").addEventListener("click", function () { kapat("gecildi"); });
    if (matchMedia("(pointer:fine)").matches) setTimeout(function () { ad.focus({ preventScroll: true }); }, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", kur); else kur();
})();
