/* Sipariş sistemi – ortak kodlar. Veriler Supabase'de; paneli sadece yönetici hesabı kullanır. */
const SB = "https://evgbhtruknidqgtnhfij.supabase.co";
const SB_KEY = "sb_publishable_XQWv_J2WvNse4CRw1wO70Q_XhGcy8ni";
const SITE = "https://boyutlazer.tr/";
const WA_NO = "905374316811";

const oturum = () => { try { return JSON.parse(localStorage.getItem("bl_oturum") || "null"); } catch (e) { return null; } };

// giris:true ise istatistik sayfasındaki oturum kullanılır, süresi dolduysa yenilenir
async function cagir(yol, { method = "GET", govde, giris = true, prefer } = {}) {
  const gonder = () => {
    const h = { apikey: SB_KEY, "Content-Type": "application/json" };
    if (giris && oturum()) h.Authorization = "Bearer " + oturum().a;
    if (prefer) h.Prefer = prefer;
    return fetch(SB + yol, { cache: "no-store", method, headers: h, body: govde ? JSON.stringify(govde) : undefined });
  };
  let y = await gonder();
  if (y.status === 401 && giris && oturum()) {
    const t = await fetch(SB + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: oturum().r }) });
    if (t.ok) { const j = await t.json(); localStorage.setItem("bl_oturum", JSON.stringify({ a: j.access_token, r: j.refresh_token })); y = await gonder(); }
  }
  if (!y.ok) throw Object.assign(new Error("istek " + y.status), { kod: y.status });
  const m = await y.text();
  return m ? JSON.parse(m) : null;
}

// eski sayfadan onaylanmış siparişler ("odeme") yeni akışta ödeme bekliyor sayılır
const yeniDurum = s => (s && s.durum === "odeme" ? { ...s, durum: "onay" } : s);

const Depo = {
  bildirimAnahtari: async () => (await (await fetch(SB + "/functions/v1/dekont-bildir", { cache: "no-store" })).json()).anahtar,
  aboneEkle: a => cagir("/rest/v1/bildirim_abone", { method: "POST", govde: { uc: a.endpoint, veri: a, user_id: JSON.parse(atob(oturum().a.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub }, prefer: "resolution=merge-duplicates,return=minimal" }),
  yetki: () => cagir("/rest/v1/rpc/yetki", { method: "POST", govde: {} }),
  liste: async () => (await cagir("/rest/v1/siparisler?select=*&order=olusturma.desc&limit=100")).map(yeniDurum),
  ekle: s => cagir("/rest/v1/siparisler", { method: "POST", govde: s, prefer: "return=minimal" }),
  // yalnız sipariş hâlâ kartta görünen durumdaysa değiştirir; false: bu arada değişmiş
  guncelle: async (no, d, eski) => (await cagir("/rest/v1/siparisler?no=eq." + encodeURIComponent(no) + "&durum=" + (eski === "onay" ? "in.(onay,odeme)" : "eq." + eski), { method: "PATCH", govde: d, prefer: "return=representation" })).length > 0,
  iban: async () => ((await cagir("/rest/v1/ayarlar?select=deger&anahtar=eq.iban"))[0] || {}).deger || {},
  ibanKaydet: v => cagir("/rest/v1/ayarlar", { method: "POST", govde: { anahtar: "iban", deger: v }, prefer: "resolution=merge-duplicates,return=minimal" }),
  getir: async no => yeniDurum(await cagir("/rest/v1/rpc/siparis_getir", { method: "POST", govde: { p_no: no }, giris: false })),
  odemeBildir: (no, ad, dekont) => cagir("/rest/v1/rpc/siparis_odeme", { method: "POST", govde: { p_no: no, p_ad: ad, p_dekont: dekont }, giris: false }),
  dekont: async no => ((await cagir("/rest/v1/dekontlar?select=veri&no=eq." + encodeURIComponent(no)))[0] || {}).veri,
  yanitla: (no, ad, onay) => cagir("/rest/v1/rpc/siparis_yanitla", { method: "POST", govde: { p_no: no, p_ad: ad, p_onay: onay }, giris: false })
};

const $ = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tl = n => "₺" + Number(n).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
const toplam = s => s.urunler.reduce((t, u) => t + u.adet * u.fiyat, 0);
const pesin = s => s.tur === "toplu" ? Math.round(toplam(s) * 50) / 100 : toplam(s);
const tarih = t => new Date(t).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });

const siparisNo = s => s.no.slice(0, 6).toUpperCase();


const DURUMLAR = {
  onay:    { ad: "Ödeme bekleniyor",       renk: "#9aa0ac" },
  kontrol: { ad: "Ödeme kontrolü",         renk: "#ff9f43" },
  uretim:  { ad: "Üretimde",             renk: "#4ea8ff" },
  hazir:   { ad: "Hazır",                  renk: "#b48cff" },
  kalan:   { ad: "Kalan ödeme bekliyor", renk: "#ff6b6b" },
  teslim:  { ad: "Teslim edildi",        renk: "#3ecf7a" },
  iptal:   { ad: "İptal edildi",                renk: "#666" }
};

const sartlar = s => [
  s.tur === "toplu"
    ? "Siparişin %50'si ön ödeme olarak alınır, kalan %50 ürünlerin tamamı teslim edilirken ödenir."
    : "Kişiye özel ürünlerde ödemenin tamamı peşin alınır.",
  "Ödeme hesabımıza geçmeden üretime başlanmaz.",
  "Kişiye özel hazırlanan ürünlerde üretime başlandıktan sonra iptal ve ücret iadesi yapılmaz.",
  "Ürün, bu sayfadaki görsel ve açıklamaya göre hazırlanır. Yanlış bir bilgi varsa onaylamadan önce bize yazın."
];
