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

// İngilizce çeviri: Türkçe metinle aynı içerik, aynı RIZA_SURUMU. Türkçe metin
// değişirse bu çeviri de aynı anda güncellenir. (Sunucuya "dil" ile birlikte gider.)
export const RIZA_PARAGRAFLARI_EN = [
  ["Data controller", `${VERI_SORUMLUSU} (contact: ${ILETISIM})`],
  [
    "Purpose",
    "To develop and test the skin analysis feature of the Birben app (assessment of " +
      "visible facial redness).",
  ],
  [
    "Data processed",
    "My makeup-free face photos (selfies), my gender, age range and skin tone; my full name " +
      "and contact details solely to record my consent.",
  ],
  [
    "Storage",
    "My photos are stored under a code instead of my name, in a private Google Drive folder " +
      "that only the project team can access. Google's servers are located abroad (outside " +
      "Türkiye); my data is therefore transferred abroad. My photos are not shared publicly " +
      "and are not used in advertising.",
  ],
  ["Retention", "My photos are deleted at the end of the project, by 31 December 2027 at the latest."],
  [
    "Model",
    "The model trained with my photos does not contain my photos; it may continue to be used " +
      "after my photos have been deleted.",
  ],
  [
    "My rights",
    "I can exercise my rights under Article 11 of the Turkish Personal Data Protection Law " +
      "(KVKK), such as requesting information, correction, deletion or objecting, by writing " +
      `to ${ILETISIM}. I can withdraw my consent at any time; my photos are then deleted. ` +
      "Not giving consent has no negative consequences for me.",
  ],
];

export const ACIK_RIZA_ONAYI_EN =
  "I have read the text above and give my explicit consent to the processing of my photos " +
  "and the stated information for this purpose and to their storage on servers abroad.";

// Kişi bilgisi seçenekleri: cekim_kaydi.gs ve kisi_bilgileri tablosundaki açılır listelerle aynı.
export const SECENEKLER = {
  cinsiyet: ["Kadın", "Erkek", "Belirtmek istemiyor"],
  yas_araligi: ["18–24", "25–34", "35–44", "45–54", "55+"],
  cilt_tonu: ["Açık", "Orta", "Koyu"],
};
