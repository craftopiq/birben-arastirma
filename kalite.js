// Çekim sırasında canlı kalite kontrolü (tarayıcıda ve Node testlerinde çalışır).
//
// Geometri, sunucudaki birben_backend/api/services/skin_regions.py ile aynı mantıkta:
// göz hattına hizalı yüz çerçevesi, birim = göz merkezleri arası mesafe (IOD).
// Eşikler sunucudakinden biraz sıkıdır: çekimde düzeltmek, sonra elemekten kolay.

export const GOZ_SOL = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
export const GOZ_SAG = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
export const BURUN_UCU = 1;
export const CENE_ALT = 152;
export const ALIN_UST = 10;
export const YUZ_KENAR_SOL = 234;
export const YUZ_KENAR_SAG = 454;

export const ESIKLER = {
  iodMin: 0.16, // IOD / kısa kenar: altı → uzak
  iodMax: 0.32, // üstü → çok yakın
  merkezX: 0.12, // göz ortası yatayda 0.5 ± bu
  merkezYMin: 0.28,
  merkezYMax: 0.55,
  egimDerece: 7,
  yanDonukluk: 0.12,
  egilmeMin: 0.28, // burun ucu yüksekliği / çene yüksekliği (göz hattından)
  egilmeMax: 0.55,
  parlaklikMin: 80, // yüz ortalama parlaklığı (0–255)
  parlaklikMax: 215,
  yanIsikOrani: 0.3, // iki yanak parlaklık farkı / büyük olan
  alinKoyuOrani: 0.25, // alnın bu kadarı koyu (saç) ise
  keskinlikMin: 18, // Laplace varyansı (320 px genişlikte)
};

const ort = (noktalar) => {
  let x = 0;
  let y = 0;
  for (const p of noktalar) {
    x += p[0];
    y += p[1];
  }
  return [x / noktalar.length, y / noktalar.length];
};

/** Normalleştirilmiş MediaPipe noktaları → piksel ve göz hattına hizalı çerçeve. */
export function cerceve(lm, w, h) {
  const p = (i) => [lm[i].x * w, lm[i].y * h];
  const sol = ort(GOZ_SOL.map(p));
  const sag = ort(GOZ_SAG.map(p));
  const dx = sag[0] - sol[0];
  const dy = sag[1] - sol[1];
  const iod = Math.hypot(dx, dy);
  const ux = [dx / iod, dy / iod];
  const uy = [-ux[1], ux[0]];
  const merkez = [(sol[0] + sag[0]) / 2, (sol[1] + sag[1]) / 2];
  const yuze = (q) => {
    const d = [q[0] - merkez[0], q[1] - merkez[1]];
    return [(d[0] * ux[0] + d[1] * ux[1]) / iod, (d[0] * uy[0] + d[1] * uy[1]) / iod];
  };
  const goruntuye = (u, v) => [
    merkez[0] + iod * (u * ux[0] + v * uy[0]),
    merkez[1] + iod * (u * ux[1] + v * uy[1]),
  ];
  return { p, iod, ux, uy, merkez, yuze, goruntuye };
}

export function geometri(lm, w, h) {
  const c = cerceve(lm, w, h);
  const burun = c.yuze(c.p(BURUN_UCU));
  const cene = c.yuze(c.p(CENE_ALT));
  const kSol = c.yuze(c.p(YUZ_KENAR_SOL))[0];
  const kSag = c.yuze(c.p(YUZ_KENAR_SAG))[0];
  const yarim = (kSag - kSol) / 2;
  return {
    iodOrani: c.iod / Math.min(w, h),
    merkezX: c.merkez[0] / w,
    merkezY: c.merkez[1] / h,
    egimDerece: (Math.atan2(c.ux[1], c.ux[0]) * 180) / Math.PI,
    yanDonukluk: yarim > 0 ? (burun[0] - (kSol + kSag) / 2) / yarim : 1,
    egilme: cene[1] > 0 ? burun[1] / cene[1] : 0,
  };
}

/** Gri tonlu (0–255) Float32Array; ImageData'dan. */
export function griTon(goruntu) {
  const { data, width, height } = goruntu;
  const gri = new Float32Array(width * height);
  for (let i = 0, j = 0; j < gri.length; i += 4, j++) {
    gri[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return gri;
}

function dikdortgenOrnekle(gri, w, h, c, u0, u1, v0, v1, adim = 2) {
  const degerler = [];
  const nu = Math.max(4, Math.round(((u1 - u0) * c.iod) / adim));
  const nv = Math.max(4, Math.round(((v1 - v0) * c.iod) / adim));
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      const [x, y] = c.goruntuye(u0 + ((u1 - u0) * a) / nu, v0 + ((v1 - v0) * b) / nv);
      const xi = Math.round(x);
      const yi = Math.round(y);
      if (xi >= 0 && yi >= 0 && xi < w && yi < h) degerler.push(gri[yi * w + xi]);
    }
  }
  return degerler;
}

const ortalama = (d) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0);

function medyan(d) {
  if (!d.length) return 0;
  const s = Float32Array.from(d).sort();
  return s[Math.floor(s.length / 2)];
}

/** Laplace varyansı (bulanıklık): yüz kutusunun içinde. */
function keskinlik(gri, w, h, x0, y0, x1, y1) {
  x0 = Math.max(1, Math.floor(x0));
  y0 = Math.max(1, Math.floor(y0));
  x1 = Math.min(w - 2, Math.ceil(x1));
  y1 = Math.min(h - 2, Math.ceil(y1));
  let n = 0;
  let toplam = 0;
  let kare = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      const lap = gri[i - 1] + gri[i + 1] + gri[i - w] + gri[i + w] - 4 * gri[i];
      toplam += lap;
      kare += lap * lap;
      n++;
    }
  }
  if (!n) return 0;
  const m = toplam / n;
  return kare / n - m * m;
}

/** Işık, alın ve bulanıklık ölçüleri. goruntu: ~320 px genişliğe küçültülmüş ImageData. */
export function isikOlc(goruntu, lm) {
  const { width: w, height: h } = goruntu;
  const gri = griTon(goruntu);
  const c = cerceve(lm, w, h);
  const burun = c.yuze(c.p(BURUN_UCU));
  const alinUst = c.yuze(c.p(ALIN_UST))[1];
  const cene = c.yuze(c.p(CENE_ALT))[1];
  const kSol = c.yuze(c.p(YUZ_KENAR_SOL))[0];
  const kSag = c.yuze(c.p(YUZ_KENAR_SAG))[0];

  const yuz = dikdortgenOrnekle(gri, w, h, c, 0.7 * kSol, 0.7 * kSag, 0.85 * alinUst, cene * 0.9);
  const sol = dikdortgenOrnekle(gri, w, h, c, 0.8 * kSol, burun[0] - 0.38, 0.3, burun[1]);
  const sag = dikdortgenOrnekle(gri, w, h, c, burun[0] + 0.38, 0.8 * kSag, 0.3, burun[1]);
  const alin = dikdortgenOrnekle(gri, w, h, c, -0.45, 0.45, 0.85 * alinUst, 0.45 * alinUst);

  const yuzMedyan = medyan(yuz);
  const solOrt = ortalama(sol);
  const sagOrt = ortalama(sag);
  const koyu = alin.filter((v) => v < 0.6 * yuzMedyan).length;

  const kose = [c.goruntuye(0.7 * kSol, 0.85 * alinUst), c.goruntuye(0.7 * kSag, cene * 0.9)];
  return {
    yuzParlaklik: ortalama(yuz),
    yanIsik: Math.abs(solOrt - sagOrt) / Math.max(solOrt, sagOrt, 1),
    alinKoyuOrani: alin.length ? koyu / alin.length : 0,
    keskinlik: keskinlik(
      gri, w, h,
      Math.min(kose[0][0], kose[1][0]), Math.min(kose[0][1], kose[1][1]),
      Math.max(kose[0][0], kose[1][0]), Math.max(kose[0][1], kose[1][1])
    ),
  };
}

/**
 * Sorunları öncelik sırasıyla döndürür; boş liste = çekime hazır.
 * yuzSayisi: tespit edilen yüz sayısı. geo/isik: geometri() ve isikOlc() çıktıları.
 */
export function degerlendir(yuzSayisi, geo, isik, e = ESIKLER) {
  if (yuzSayisi === 0) return [{ kod: 'yuz_yok', mesaj: 'Yüzünü çerçeveye getir' }];
  if (yuzSayisi > 1) return [{ kod: 'coklu_yuz', mesaj: 'Çerçevede yalnızca bir yüz olsun' }];
  const s = [];
  if (geo.iodOrani < e.iodMin) s.push({ kod: 'uzak', mesaj: 'Telefonu biraz yaklaştır' });
  else if (geo.iodOrani > e.iodMax) s.push({ kod: 'yakin', mesaj: 'Telefonu biraz uzaklaştır' });
  if (Math.abs(geo.merkezX - 0.5) > e.merkezX || geo.merkezY < e.merkezYMin || geo.merkezY > e.merkezYMax) {
    s.push({ kod: 'merkez', mesaj: 'Yüzünü çerçevenin ortasına al' });
  }
  if (Math.abs(geo.egimDerece) > e.egimDerece) s.push({ kod: 'egik', mesaj: 'Başını düz tut' });
  if (Math.abs(geo.yanDonukluk) > e.yanDonukluk) s.push({ kod: 'yan', mesaj: 'Kameraya tam karşıdan bak' });
  if (geo.egilme < e.egilmeMin || geo.egilme > e.egilmeMax) {
    s.push({ kod: 'egilme', mesaj: 'Çeneni ne kaldır ne indir; kameraya düz bak' });
  }
  if (isik) {
    if (isik.yuzParlaklik < e.parlaklikMin) s.push({ kod: 'karanlik', mesaj: 'Daha aydınlık bir yere geç' });
    else if (isik.yuzParlaklik > e.parlaklikMax) s.push({ kod: 'parlak', mesaj: 'Işık çok sert; doğrudan güneşten uzaklaş' });
    if (isik.yanIsik > e.yanIsikOrani) s.push({ kod: 'yan_isik', mesaj: 'Işık yüzüne karşıdan gelsin (pencereye dön)' });
    if (isik.alinKoyuOrani > e.alinKoyuOrani) s.push({ kod: 'alin', mesaj: 'Saçını alnından geri çek' });
    if (isik.keskinlik < e.keskinlikMin) s.push({ kod: 'bulanik', mesaj: 'Sabit dur; görüntü bulanık' });
  }
  return s;
}
