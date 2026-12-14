// Açık rıza metni: docs/veri-toplama/riza_formu_olustur.gs'teki Google Form metniyle aynı.
// Metin değişirse RIZA_SURUMU artırılır ve cekim_kaydi.gs'teki RIZA_SURUMU da güncellenir.

export const RIZA_SURUMU = "riza-v1";

const VERI_SORUMLUSU =
  "CRAFTOPİQ YAZILIM VE BİLİŞİM TEKNOLOJİLERİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ";
export const ILETISIM = "craftopiq@gmail.com";
const SILME_TARIHI = "31 Aralık 2027";

export const RIZA_PARAGRAFLARI = [
  ["Veri sorumlusu", `${VERI_SORUMLUSU} (iletişim: ${ILETISIM})`],
  [
    "Amaç",
    "Birben uygulamasının cilt analizi özelliğini (yüzdeki görünür kızarıklığın " +
      "değerlendirilmesi) geliştirmek ve test etmek.",
  ],
  [
    "İşlenecek veriler",
    "Makyajsız yüz fotoğraflarım (selfie), cinsiyetim, yaş aralığım, cilt tonum; " +
      "yalnızca rıza kaydı için ad soyadım ve iletişim bilgim.",
  ],
  [
    "Saklama",
    "Fotoğraflarım adım yerine bir kodla, yalnızca proje ekibinin erişebildiği kapalı bir " +
      "Google Drive klasöründe tutulur. Google'ın sunucuları yurt dışındadır; bu nedenle " +
      "verilerim yurt dışına aktarılmış olur. Fotoğraflarım herkese açık paylaşılmaz ve " +
      "reklamda kullanılmaz.",
  ],
  ["Süre", `Fotoğraflarım proje sonunda, en geç ${SILME_TARIHI} tarihinde silinir.`],
  [
    "Model",
    "Fotoğraflarımla eğitilen model fotoğraflarımı içermez; fotoğraflarım silindikten sonra " +
      "da kullanılmaya devam edebilir.",
  ],
  [
    "Haklarım",
    "KVKK 11. madde kapsamındaki haklarımı (bilgi isteme, düzeltme, silme, itiraz vb.) " +
      `${ILETISIM} adresine yazarak kullanabilirim. Rızamı istediğim an geri alabilirim; o ` +
      "durumda fotoğraflarım silinir. Rıza vermemem hiçbir olumsuz sonuç doğurmaz.",
  ],
];

export const ACIK_RIZA_ONAYI =
  "Yukarıdaki metni okudum; fotoğraflarımın ve belirtilen bilgilerimin bu amaçla " +
  "işlenmesine ve yurt dışındaki sunucularda saklanmasına açık rıza veriyorum.";

// Kişi bilgisi seçenekleri: cekim_kaydi.gs ve kisi_bilgileri tablosundaki açılır listelerle aynı.
export const SECENEKLER = {
  cinsiyet: ["Kadın", "Erkek", "Belirtmek istemiyor"],
  yas_araligi: ["18–24", "25–34", "35–44", "45–54", "55+"],
  cilt_tonu: ["Açık", "Orta", "Koyu"],
};
