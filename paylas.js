// Davetli linki paylaşma ve QR kodu.

// QR kodu kütüphanesi (MIT, Kazuhiko Arase): yalnızca "QR kodu göster"e basılınca
// yüklenir. Sürüm sabit; integrity, dosya değişirse tarayıcının yüklemeyi reddetmesini sağlar.
export const QR_KUTUPHANESI = {
  url: "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js",
  integrity: "sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k",
};

/** Katılım linki: sayfanın adresi + davet kodu (+ İngilizceyse dil). */
export function davetLinki(adres, davet, dil) {
  if (!davet) return null;
  const link = new URL(adres);
  link.search = "";
  link.hash = "";
  link.searchParams.set("d", davet);
  if (dil === "en") link.searchParams.set("dil", "en");
  return link.toString();
}
