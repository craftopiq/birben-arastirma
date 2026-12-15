// BirBen araştırma çekim sayfası: rıza → bilgiler → yönlendirmeli kamera → yükleme.
import * as A from "./ayar.js";
import { degerlendir, geometri, isikOlc } from "./kalite.js";
import { QR_KUTUPHANESI, davetLinki } from "./paylas.js";
import { METINLER, SECENEK_ETIKETLERI, SUNUCU_HATALARI_EN, YONERGELER, dilSec } from "./metinler.js";
import {
  ACIK_RIZA_ONAYI,
  ACIK_RIZA_ONAYI_EN,
  ILETISIM,
  RIZA_PARAGRAFLARI,
  RIZA_PARAGRAFLARI_EN,
  RIZA_SURUMU,
  SECENEKLER,
} from "./riza.js";
const KAYIT_ANAHTARI = "birben-cekim-kaydi";
const DAVET_ANAHTARI = "birben-cekim-davet";
const DIL_ANAHTARI = "birben-cekim-dil";
const DENEME = !A.KAYIT_ADRESI;

const $ = (id) => document.getElementById(id);
const BOLUMLER = ["giris", "riza", "bilgiler", "hazirlik", "kamera", "onizleme", "bitti", "qr"];

// Dil, davet kodu adresten silinmeden ÖNCE okunur (?dil=en ile İngilizce link verilebilir).
const adres = new URLSearchParams(location.search);
function kayitliDil() {
  try {
    return localStorage.getItem(DIL_ANAHTARI);
  } catch {
    return null;
  }
}

const durum = {
  dil: dilSec(adres.get("dil") || adres.get("lang"), kayitliDil(), navigator.languages || [navigator.language]),
  modelDurumu: "", // metin anahtarı: dil değişince yeniden yazılır
  riza: null,
  kayit: kayitOku(),
  davet: davetOku(),
  landmarker: null,
  modelSozu: null,
  akis: null,
  kareler: [], // {blob, url, kalite}
  oturum: null,
};

// ── Dil ─────────────────────────────────────────────────────────────────────

function t(anahtar, degerler = {}) {
  const metin = METINLER[durum.dil][anahtar] ?? METINLER.tr[anahtar] ?? anahtar;
  return metin.replace(/\{(\w+)\}/g, (_, ad) => String(degerler[ad] ?? ""));
}

function secenekEtiketi(deger) {
  return SECENEK_ETIKETLERI[durum.dil]?.[deger] ?? deger;
}

function rizaMetniniYaz() {
  const paragraflar = durum.dil === "en" ? RIZA_PARAGRAFLARI_EN : RIZA_PARAGRAFLARI;
  $("riza-metni").replaceChildren(
    ...paragraflar.map(([baslik, metin]) => {
      const p = document.createElement("p");
      const b = document.createElement("b");
      b.textContent = baslik + ": ";
      p.append(b, metin);
      return p;
    })
  );
  $("acik-riza-metni").textContent = durum.dil === "en" ? ACIK_RIZA_ONAYI_EN : ACIK_RIZA_ONAYI;
}

function metinleriUygula() {
  document.documentElement.lang = durum.dil;
  document.title = t("sayfa_basligi");
  document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t)));
  $("dil").lang = durum.dil === "tr" ? "en" : "tr"; // düğme diğer dilin adını gösterir
  rizaMetniniYaz();
  document.querySelectorAll("[data-secenek]").forEach((e) => (e.textContent = " " + secenekEtiketi(e.dataset.secenek)));
  $("model-durumu").textContent = durum.modelDurumu ? t(durum.modelDurumu) : "";
  document.querySelectorAll(".hata, .paylasim-durum").forEach((e) => (e.textContent = "")); // eski dildeki mesajlar kalmasın
  if (!$("qr").hidden) qrCiz(); // QR linki dili de taşır
}

function modelDurumu(anahtar) {
  durum.modelDurumu = anahtar;
  $("model-durumu").textContent = t(anahtar);
}

$("dil").addEventListener("click", () => {
  durum.dil = durum.dil === "tr" ? "en" : "tr";
  try {
    localStorage.setItem(DIL_ANAHTARI, durum.dil);
  } catch {
    /* gizli sekme: yalnızca bu oturum için geçerli */
  }
  metinleriUygula();
});

function sunucuHatasi(mesaj) {
  if (durum.dil !== "en") return mesaj;
  return SUNUCU_HATALARI_EN[mesaj] ?? `${t("kaydedilemedi")} (${mesaj})`;
}

// ── Paylaşma ve QR ──────────────────────────────────────────────────────────

function paylasimLinki() {
  return davetLinki(location.href, durum.davet || (DENEME ? "deneme" : null), durum.dil);
}

async function paylas(dugme) {
  const link = paylasimLinki();
  const metin = t("paylasim_metni");
  const mesaj = dugme.closest(".paylasim").querySelector(".paylasim-durum");
  mesaj.textContent = "";
  if (navigator.share) {
    try {
      await navigator.share({ title: t("sayfa_basligi"), text: metin, url: link });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // kişi paylaşmaktan vazgeçti
    }
  }
  try {
    await navigator.clipboard.writeText(`${metin} ${link}`);
    mesaj.textContent = t("link_kopyalandi");
  } catch {
    mesaj.textContent = `${t("link_kopyalanamadi")} ${link}`;
  }
}

function qrKutuphanesi() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  durum.qrSozu ??= new Promise((coz, reddet) => {
    const betik = document.createElement("script");
    betik.src = QR_KUTUPHANESI.url;
    betik.integrity = QR_KUTUPHANESI.integrity;
    betik.crossOrigin = "anonymous";
    betik.onload = () => (window.qrcode ? coz(window.qrcode) : reddet(new Error("qrcode")));
    betik.onerror = () => {
      durum.qrSozu = null;
      betik.remove();
      reddet(new Error("qrcode"));
    };
    document.head.appendChild(betik);
  });
  return durum.qrSozu;
}

async function qrCiz() {
  $("qr-hata").textContent = "";
  try {
    const qrcode = await qrKutuphanesi();
    const kod = qrcode(0, "M");
    kod.addData(paylasimLinki());
    kod.make();
    $("qr-resim").src = kod.createDataURL(8, 4);
    $("qr-resim").alt = t("qr_baslik");
  } catch {
    $("qr-hata").textContent = t("qr_yuklenemedi");
  }
}

document.querySelectorAll(".paylas-dugme").forEach((d) => d.addEventListener("click", () => paylas(d)));
document.querySelectorAll(".qr-dugme").forEach((d) =>
  d.addEventListener("click", () => {
    durum.qrDonus = BOLUMLER.find((b) => !$(b).hidden) || "giris";
    $("qr-resim").removeAttribute("src");
    goster("qr");
    qrCiz();
  })
);
$("qr-kapat").addEventListener("click", () => goster(durum.qrDonus || "giris"));

function paylasimiGoster() {
  const linkVar = Boolean(paylasimLinki());
  document.querySelectorAll(".paylasim").forEach((e) => (e.hidden = !linkVar));
}

function goster(ad) {
  for (const b of BOLUMLER) $(b).hidden = b !== ad;
  window.scrollTo(0, 0);
}

function kayitOku() {
  try {
    return JSON.parse(localStorage.getItem(KAYIT_ANAHTARI) || "null");
  } catch {
    return null;
  }
}

function davetOku() {
  const parametre = new URLSearchParams(location.search).get("d");
  if (parametre) {
    sessionStorage.setItem(DAVET_ANAHTARI, parametre);
    // Davet kodu adres çubuğunda kalmasın (ekran görüntüsü, geçmiş).
    history.replaceState(null, "", location.pathname);
    return parametre;
  }
  return sessionStorage.getItem(DAVET_ANAHTARI);
}

function platform() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  return "Diğer";
}

function uygulamaIciTarayici() {
  return /Instagram|FBAN|FBAV|Line\/|WhatsApp|Snapchat|TikTok/i.test(navigator.userAgent);
}

async function sunucuya(veri) {
  if (DENEME) {
    await new Promise((r) => setTimeout(r, 300));
    if (veri.islem === "kayit") return { tamam: true, kod: "K-DENEME", anahtar: "deneme-anahtari-0000000000" };
    return { tamam: true, dosya: "deneme.jpg" };
  }
  const iptal = new AbortController();
  const zamanlayici = setTimeout(() => iptal.abort(), 60000);
  try {
    // text/plain: Apps Script ön kontrol (CORS preflight) isteğini desteklemez.
    const yanit = await fetch(A.KAYIT_ADRESI, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(veri),
      signal: iptal.signal,
    });
    const govde = await yanit.json();
    if (!govde.tamam) {
      // ayrinti: sunucu kurulum sorununu teşhis etmek için (ekran görüntüsüyle bize iletilebilir).
      const mesaj = govde.hata ? sunucuHatasi(govde.hata) : t("kaydedilemedi");
      throw new Error(mesaj + (govde.ayrinti ? ` (${t("ayrinti")}: ${govde.ayrinti})` : ""));
    }
    return govde;
  } catch (e) {
    if (e.name === "AbortError") throw new Error(t("zaman_asimi"));
    if (e instanceof TypeError) throw new Error(t("baglanti_yok"));
    throw e;
  } finally {
    clearTimeout(zamanlayici);
  }
}

// ── 1. Giriş ────────────────────────────────────────────────────────────────

function giris() {
  $("deneme-bandi").hidden = !DENEME;
  $("tarayici-uyarisi").hidden = !(uygulamaIciTarayici() || !navigator.mediaDevices?.getUserMedia);
  document.querySelectorAll(".iletisim-goster").forEach((e) => (e.textContent = ILETISIM));
  const donen = Boolean(durum.kayit);
  $("donen-kullanici").hidden = !donen;
  if (donen) $("donen-kod").textContent = durum.kayit.kod;
  const davetVar = DENEME || Boolean(durum.davet);
  $("davet-yok").hidden = donen || davetVar;
  $("basla").hidden = donen || !davetVar;
  paylasimiGoster();
  goster("giris");
}

$("basla").addEventListener("click", () => goster("riza"));
$("yeni-oturum").addEventListener("click", hazirlik);
$("kaydi-unut").addEventListener("click", () => {
  if (!confirm(t("kaydi_unut_onay"))) return;
  localStorage.removeItem(KAYIT_ANAHTARI);
  durum.kayit = null;
  giris();
});

// ── 2. Rıza ─────────────────────────────────────────────────────────────────

$("riza-ileri").addEventListener("click", () => {
  const ad = $("ad-soyad").value.trim();
  const iletisim = $("iletisim").value.trim();
  const video = document.querySelector('input[name="video"]:checked')?.value;
  let hata = "";
  if (ad.length < 3) hata = t("hata_ad");
  else if (iletisim.length < 5) hata = t("hata_iletisim");
  else if (!$("yas18").checked) hata = t("hata_yas");
  else if (!$("acik-riza").checked) hata = t("hata_riza");
  else if (!video) hata = t("hata_video");
  $("riza-hata").textContent = hata;
  if (hata) return;
  // dil: rızanın hangi dildeki metne verildiği (rıza listesine yazılır).
  durum.riza = {
    surum: RIZA_SURUMU,
    dil: durum.dil,
    ad_soyad: ad,
    iletisim,
    yas18: true,
    acik_riza: true,
    video_izni: video,
  };
  goster("bilgiler");
});

// ── 3. Bilgiler ─────────────────────────────────────────────────────────────

for (const alan of document.querySelectorAll("#bilgiler fieldset")) {
  for (const secenek of SECENEKLER[alan.dataset.alan]) {
    const etiket = document.createElement("label");
    etiket.className = "kutu";
    const girdi = document.createElement("input");
    girdi.type = "radio";
    girdi.name = alan.dataset.alan;
    girdi.value = secenek; // gönderilen değer her dilde Türkçe
    const yazi = document.createElement("span");
    yazi.dataset.secenek = secenek;
    etiket.append(girdi, yazi);
    alan.appendChild(etiket);
  }
}

$("kaydol").addEventListener("click", async () => {
  const bilgiler = {};
  for (const alan of Object.keys(SECENEKLER)) {
    bilgiler[alan] = document.querySelector(`input[name="${alan}"]:checked`)?.value;
    if (!bilgiler[alan]) {
      $("bilgi-hata").textContent = t("hata_sorular");
      return;
    }
  }
  $("bilgi-hata").textContent = "";
  $("kaydol").disabled = true;
  try {
    const yanit = await sunucuya({ islem: "kayit", davet: durum.davet, riza: durum.riza, bilgiler });
    durum.kayit = { kod: yanit.kod, anahtar: yanit.anahtar };
    if (!DENEME) localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(durum.kayit));
    durum.riza = null; // ad ve iletişim artık bellekte tutulmaz
    $("ad-soyad").value = "";
    $("iletisim").value = "";
    hazirlik();
  } catch (e) {
    $("bilgi-hata").textContent = e.message;
  } finally {
    $("kaydol").disabled = false;
  }
});

// ── 4. Hazırlık ve model ────────────────────────────────────────────────────

function modeliYukle() {
  if (durum.modelSozu) return durum.modelSozu;
  durum.modelSozu = (async () => {
    const { FaceLandmarker, FilesetResolver } = await import(A.MEDIAPIPE_MODUL);
    const dosyalar = await FilesetResolver.forVisionTasks(A.MEDIAPIPE_WASM);
    const secenekler = (delegate) => ({
      baseOptions: { modelAssetPath: A.YUZ_MODELI, delegate },
      runningMode: "VIDEO",
      numFaces: 2,
    });
    try {
      durum.landmarker = await FaceLandmarker.createFromOptions(dosyalar, secenekler("GPU"));
    } catch {
      durum.landmarker = await FaceLandmarker.createFromOptions(dosyalar, secenekler("CPU"));
    }
  })();
  durum.modelSozu.catch(() => (durum.modelSozu = null));
  return durum.modelSozu;
}

function hazirlik() {
  document.querySelectorAll(".kod-goster").forEach((e) => (e.textContent = durum.kayit?.kod || ""));
  document.querySelectorAll(".kontrol").forEach((k) => (k.checked = false));
  $("kamera-ac").disabled = true;
  $("hazirlik-hata").textContent = "";
  modelDurumu("model_yukleniyor");
  modeliYukle().then(
    () => modelDurumu("model_hazir"),
    () => modelDurumu("model_hata")
  );
  goster("hazirlik");
}

document.querySelectorAll(".kontrol").forEach((k) =>
  k.addEventListener("change", () => {
    $("kamera-ac").disabled = ![...document.querySelectorAll(".kontrol")].every((x) => x.checked);
  })
);

$("kamera-ac").addEventListener("click", async () => {
  $("hazirlik-hata").textContent = "";
  try {
    await modeliYukle();
    durum.akis = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1920 } },
      audio: false,
    });
  } catch (e) {
    $("hazirlik-hata").textContent =
      e?.name === "NotAllowedError" ? t("kamera_izin_yok") : t("kamera_acilamadi");
    return;
  }
  kamerayiBaslat();
});

// ── 5. Kamera ───────────────────────────────────────────────────────────────

const analiz = document.createElement("canvas");
const analizBaglam = analiz.getContext("2d", { willReadFrequently: true });
let dongu = null;

function kareNoktalari() {
  const k = $("kare-noktalari");
  k.replaceChildren();
  for (let i = 0; i < A.KARE_SAYISI; i++) {
    const s = document.createElement("span");
    if (i < durum.kareler.length) s.className = "dolu";
    k.appendChild(s);
  }
}

function olc(video, zaman) {
  const sonuc = durum.landmarker.detectForVideo(video, zaman);
  const yuzler = sonuc.faceLandmarks || [];
  if (yuzler.length !== 1) return { sorunlar: degerlendir(yuzler.length), kalite: null };
  const lm = yuzler[0];
  const w = video.videoWidth;
  const h = video.videoHeight;
  const geo = geometri(lm, w, h);
  analiz.width = 320;
  analiz.height = Math.round((320 * h) / w);
  analizBaglam.drawImage(video, 0, 0, analiz.width, analiz.height);
  const isik = isikOlc(analizBaglam.getImageData(0, 0, analiz.width, analiz.height), lm);
  return { sorunlar: degerlendir(1, geo, isik), kalite: { ...geo, ...isik } };
}

function kareAl(video, kalite) {
  return new Promise((coz) => {
    const tuval = document.createElement("canvas");
    tuval.width = video.videoWidth;
    tuval.height = video.videoHeight;
    tuval.getContext("2d").drawImage(video, 0, 0); // aynalanmamış: kişinin solu görüntünün sağı
    tuval.toBlob(
      (blob) => coz({ blob, url: URL.createObjectURL(blob), kalite: yuvarla(kalite) }),
      "image/jpeg",
      A.JPEG_KALITE
    );
  });
}

function yuvarla(nesne) {
  const sonuc = {};
  for (const [k, v] of Object.entries(nesne || {})) sonuc[k] = Math.round(v * 1000) / 1000;
  return sonuc;
}

async function kamerayiBaslat() {
  const video = $("video");
  video.srcObject = durum.akis;
  await video.play();
  durum.kareler = [];
  durum.oturum = (crypto.randomUUID?.() || String(Date.now())).slice(0, 8);
  $("yonerge").textContent = t("kamera_aciliyor");
  kareNoktalari();
  goster("kamera");

  let uygunBaslangic = null;
  let geriSayimBitis = null;
  let sonrakiKare = 0;
  let sonOlcum = 0;
  let cekiliyor = false;

  const adim = async () => {
    if (!durum.akis) return;
    const simdi = performance.now();
    if (video.readyState >= 2 && simdi - sonOlcum > 100 && !cekiliyor) {
      sonOlcum = simdi;
      const { sorunlar, kalite } = olc(video, simdi);
      const uygun = sorunlar.length === 0;
      $("oval").classList.toggle("hazir", uygun);

      if (!uygun) {
        uygunBaslangic = null;
        geriSayimBitis = null;
        $("geri-sayim").hidden = true;
        $("yonerge").textContent = YONERGELER[durum.dil][sorunlar[0].kod] ?? sorunlar[0].mesaj;
      } else if (durum.kareler.length === 0) {
        uygunBaslangic ??= simdi;
        if (simdi - uygunBaslangic >= A.HAZIR_BEKLEME_MS) {
          geriSayimBitis ??= simdi + A.GERI_SAYIM * 1000;
          const kalan = Math.ceil((geriSayimBitis - simdi) / 1000);
          $("geri-sayim").hidden = kalan <= 0;
          $("geri-sayim").textContent = String(kalan);
          $("yonerge").textContent = t("sabit_dur");
          if (kalan <= 0) sonrakiKare = simdi;
        } else {
          $("yonerge").textContent = t("sabit_dur");
        }
      } else {
        $("yonerge").textContent = t("cekiliyor");
      }

      if (uygun && sonrakiKare && simdi >= sonrakiKare) {
        cekiliyor = true;
        durum.kareler.push(await kareAl(video, kalite));
        cekiliyor = false;
        kareNoktalari();
        sonrakiKare = simdi + A.KARE_ARASI_MS;
        if (durum.kareler.length >= A.KARE_SAYISI) {
          kamerayiKapat();
          onizleme();
          return;
        }
      }
    }
    dongu = requestAnimationFrame(adim);
  };
  dongu = requestAnimationFrame(adim);
}

function kamerayiKapat() {
  if (dongu) cancelAnimationFrame(dongu);
  dongu = null;
  durum.akis?.getTracks().forEach((t) => t.stop());
  durum.akis = null;
  $("video").srcObject = null;
  $("geri-sayim").hidden = true;
}

$("kamera-iptal").addEventListener("click", () => {
  kamerayiKapat();
  hazirlik();
});

// ── 6. Önizleme ve yükleme ──────────────────────────────────────────────────

function onizleme() {
  const k = $("kucukler");
  k.replaceChildren(
    ...durum.kareler.map((kare) => {
      const img = document.createElement("img");
      img.src = kare.url;
      img.alt = t("foto_alt");
      return img;
    })
  );
  $("yukleme-durumu").textContent = "";
  $("yukleme-hata").textContent = "";
  $("yukle").disabled = false;
  goster("onizleme");
}

function base64(blob) {
  return new Promise((coz, reddet) => {
    const okuyucu = new FileReader();
    okuyucu.onload = () => coz(String(okuyucu.result).split(",")[1]);
    okuyucu.onerror = reddet;
    okuyucu.readAsDataURL(blob);
  });
}

$("yukle").addEventListener("click", async () => {
  $("yukle").disabled = true;
  $("yukleme-hata").textContent = "";
  try {
    while (durum.kareler.length) {
      const kare = durum.kareler[0];
      const toplam = durum.kareler.length;
      $("yukleme-durumu").textContent = t("gonderiliyor", { sira: A.KARE_SAYISI - toplam + 1, toplam: A.KARE_SAYISI });
      await sunucuya({
        islem: "foto",
        kod: durum.kayit.kod,
        anahtar: durum.kayit.anahtar,
        jpeg: await base64(kare.blob),
        oturum: durum.oturum,
        platform: platform(),
        kalite: kare.kalite,
      });
      URL.revokeObjectURL(kare.url);
      durum.kareler.shift(); // yalnızca başarılı olanı çıkar: hata olursa kalanlar yeniden denenir
    }
    paylasimiGoster();
    goster("bitti");
  } catch (e) {
    $("yukleme-hata").textContent = `${e.message} ${t("yukleme_tekrar")}`;
    $("yukle").disabled = false;
  }
});

$("tekrar-cek").addEventListener("click", () => {
  durum.kareler.forEach((k) => URL.revokeObjectURL(k.url));
  durum.kareler = [];
  hazirlik();
});

$("bastan").addEventListener("click", giris);

metinleriUygula();
giris();
