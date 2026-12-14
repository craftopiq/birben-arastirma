// Apps Script web uygulamasının /exec ile biten adresi (docs/veri-toplama/cekim_kaydi.gs).
// Boş bırakılırsa sayfa "deneme modunda" çalışır: hiçbir şey yüklenmez.
export const KAYIT_ADRESI =
  "https://script.google.com/macros/s/AKfycbwQ3RaLchEkMlf8lsVdThUVncjNyZAfqIJTx0xX3DAYZbsTe5GWxi2QZPx-HtkfVwiI9w/exec";

export const MEDIAPIPE_SURUMU = "1.3.0";
export const MEDIAPIPE_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_SURUMU}/wasm`;
export const MEDIAPIPE_MODUL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_SURUMU}/vision_bundle.mjs`;
export const YUZ_MODELI =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export const KARE_SAYISI = 3; // bir oturumda çekilen fotoğraf
export const KARE_ARASI_MS = 900;
export const HAZIR_BEKLEME_MS = 1000; // koşullar bu kadar süre uygun kalınca geri sayım başlar
export const GERI_SAYIM = 3;
export const JPEG_KALITE = 0.92;
