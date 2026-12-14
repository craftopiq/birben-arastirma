// BirBen araştırma çekim sayfası: rıza → bilgiler → yönlendirmeli kamera → yükleme.
import * as A from "./ayar.js";
import { degerlendir, geometri, isikOlc } from "./kalite.js";
import { ACIK_RIZA_ONAYI, ILETISIM, RIZA_PARAGRAFLARI, RIZA_SURUMU, SECENEKLER } from "./riza.js";
const KAYIT_ANAHTARI = "birben-cekim-kaydi";
const DAVET_ANAHTARI = "birben-cekim-davet";
const DENEME = !A.KAYIT_ADRESI;

const $ = (id) => document.getElementById(id);
const BOLUMLER = ["giris", "riza", "bilgiler", "hazirlik", "kamera", "onizleme", "bitti"];

const durum = {
  riza: null,
  kayit: kayitOku(),
  davet: davetOku(),
  landmarker: null,
  modelSozu: null,
  akis: null,
  kareler: [], // {blob, url, kalite}
  oturum: null,
};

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
      throw new Error((govde.hata || "Kaydedilemedi") + (govde.ayrinti ? ` (ayrıntı: ${govde.ayrinti})` : ""));
    }
    return govde;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Bağlantı zaman aşımına uğradı; tekrar dene");
    if (e instanceof TypeError) throw new Error("İnternet bağlantısını kontrol edip tekrar dene");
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
  goster("giris");
}

$("basla").addEventListener("click", () => goster("riza"));
$("yeni-oturum").addEventListener("click", hazirlik);
$("kaydi-unut").addEventListener("click", () => {
  if (!confirm("Bu cihazdaki kod silinsin mi? Fotoğrafların silinmez; sonraki çekimde yeni bir kod alırsın.")) return;
  localStorage.removeItem(KAYIT_ANAHTARI);
  durum.kayit = null;
  giris();
});

// ── 2. Rıza ─────────────────────────────────────────────────────────────────

for (const [baslik, metin] of RIZA_PARAGRAFLARI) {
  const p = document.createElement("p");
  const b = document.createElement("b");
  b.textContent = baslik + ": ";
  p.append(b, metin);
  $("riza-metni").appendChild(p);
}
$("acik-riza-metni").textContent = ACIK_RIZA_ONAYI;

$("riza-ileri").addEventListener("click", () => {
  const ad = $("ad-soyad").value.trim();
  const iletisim = $("iletisim").value.trim();
  const video = document.querySelector('input[name="video"]:checked')?.value;
  let hata = "";
  if (ad.length < 3) hata = "Ad soyad yaz.";
  else if (iletisim.length < 5) hata = "Telefon veya e-posta yaz.";
  else if (!$("yas18").checked) hata = "Katılmak için 18 yaşından büyük olmak gerekiyor.";
  else if (!$("acik-riza").checked) hata = "Devam etmek için açık rıza onayı gerekiyor.";
  else if (!video) hata = "Video ve sunum izni için bir seçim yap.";
  $("riza-hata").textContent = hata;
  if (hata) return;
  durum.riza = { surum: RIZA_SURUMU, ad_soyad: ad, iletisim, yas18: true, acik_riza: true, video_izni: video };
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
    girdi.value = secenek;
    etiket.append(girdi, " " + secenek);
    alan.appendChild(etiket);
  }
}

$("kaydol").addEventListener("click", async () => {
  const bilgiler = {};
  for (const alan of Object.keys(SECENEKLER)) {
    bilgiler[alan] = document.querySelector(`input[name="${alan}"]:checked`)?.value;
    if (!bilgiler[alan]) {
      $("bilgi-hata").textContent = "Lütfen üç soruyu da yanıtla.";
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
  $("model-durumu").textContent = "Yüz modeli hazırlanıyor…";
  modeliYukle().then(
    () => ($("model-durumu").textContent = "Yüz modeli hazır."),
    () => ($("model-durumu").textContent = "Yüz modeli yüklenemedi; bağlantını kontrol et.")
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
      e?.name === "NotAllowedError"
        ? "Kamera izni verilmedi. Tarayıcı ayarlarından bu site için kameraya izin ver."
        : "Kamera açılamadı. Linki Safari ya da Chrome'da açmayı dene.";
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
        $("yonerge").textContent = sorunlar[0].mesaj;
      } else if (durum.kareler.length === 0) {
        uygunBaslangic ??= simdi;
        if (simdi - uygunBaslangic >= A.HAZIR_BEKLEME_MS) {
          geriSayimBitis ??= simdi + A.GERI_SAYIM * 1000;
          const kalan = Math.ceil((geriSayimBitis - simdi) / 1000);
          $("geri-sayim").hidden = kalan <= 0;
          $("geri-sayim").textContent = String(kalan);
          $("yonerge").textContent = "Harika, sabit dur";
          if (kalan <= 0) sonrakiKare = simdi;
        } else {
          $("yonerge").textContent = "Harika, sabit dur";
        }
      } else {
        $("yonerge").textContent = "Sabit dur, çekiliyor…";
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
      img.alt = "Çekilen fotoğraf";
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
      $("yukleme-durumu").textContent = `Gönderiliyor… (${A.KARE_SAYISI - toplam + 1}/${A.KARE_SAYISI})`;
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
    goster("bitti");
  } catch (e) {
    $("yukleme-hata").textContent = e.message + " Gönderilmeyen fotoğraflar için tekrar “Gönder”e bas.";
    $("yukle").disabled = false;
  }
});

$("tekrar-cek").addEventListener("click", () => {
  durum.kareler.forEach((k) => URL.revokeObjectURL(k.url));
  durum.kareler = [];
  hazirlik();
});

$("bastan").addEventListener("click", giris);

giris();
