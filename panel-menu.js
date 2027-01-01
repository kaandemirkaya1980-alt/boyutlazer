/* Panel sayfalarının üst menüsü. y: yetki() sonucu; Onay sekmesi yalnızca işletme sahibinde. */
function panelMenu(y, aktif) {
  var nav = document.getElementById("ust"); if (!nav) return;
  var sekmeler = [];
  if (y.sahip) sekmeler.push(["onay.html", "onay", "✅ Onay" + (y.bekleyen ? " (" + y.bekleyen + ")" : "")]);
  sekmeler.push(["istatistik.html", "istatistik", "📊 İstatistik"]);
  if (y.siparis) sekmeler.push(["siparis-panel.html", "siparis", "🧾 Siparişler"]);
  if (y.siparis) sekmeler.push(["lazer.html", "lazer", "🔥 Lazer BMP"]);
  nav.style.cssText = "display:grid;grid-template-columns:repeat(" + sekmeler.length + ",1fr);gap:6px;margin-bottom:12px";
  nav.innerHTML = sekmeler.map(function (s) {
    var sec = s[1] === aktif;
    return '<a href="' + s[0] + '" style="padding:11px 2px;border-radius:10px;border:1px solid ' + (sec ? "#ffc428" : "#333845") +
      ";color:" + (sec ? "#ffc428" : "#eee") + ';background:#15171d;text-align:center;text-decoration:none;font-weight:700;font-size:.92rem">' + s[2] + "</a>";
  }).join("");
  nav.hidden = false;
}
