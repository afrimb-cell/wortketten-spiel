// Barcode-Scanner: native BarcodeDetector (Android/Chrome) oder ZXing (iOS/Safari, Firefox)
import { html, sheet, toast } from '../ui.js';

let zxingLoad = null;
function loadZxing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  zxingLoad ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/zxing/index.min.js';
    s.onload = () => resolve(window.ZXing);
    s.onerror = () => { zxingLoad = null; reject(new Error('Scanner konnte nicht geladen werden')); };
    document.head.appendChild(s);
  });
  return zxingLoad;
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

/** Öffnet die Kamera und liefert den erkannten Barcode (oder null bei Abbruch / manueller Eingabe leer). */
export function scanBarcode() {
  return new Promise((resolve) => {
    let stream = null, stopped = false, raf = 0, zxReader = null, done = false;
    const finish = (code) => {
      if (done) return;
      done = true; stop(); s.close(); resolve(code);
    };
    const s = sheet('Barcode scannen', html`
      <div class="scanner"><video playsinline muted autoplay></video><div class="frame"></div></div>
      <p class="small muted" id="scanMsg" style="margin-top:10px">Halte den Strichcode der Verpackung in den Rahmen.</p>
      <form id="manual" class="row" style="margin-top:8px"><input name="code" inputmode="numeric" pattern="[0-9]{6,14}" placeholder="Oder Nummer eingeben (EAN)" style="flex:1" aria-label="Barcode-Nummer"><button class="btn" type="submit">OK</button></form>`,
    { onClose: () => { stop(); if (!done) { done = true; resolve(null); } } });
    const video = s.el.querySelector('video');
    const msg = s.el.querySelector('#scanMsg');
    s.el.querySelector('#manual').onsubmit = (e) => {
      e.preventDefault();
      const code = String(new FormData(e.target).get('code') || '').replace(/\D/g, '');
      if (code.length >= 6) finish(code); else toast('Bitte gültige Nummer eingeben', 'err');
    };
    function stop() {
      stopped = true; cancelAnimationFrame(raf);
      try { zxReader?.reset(); } catch { /* ignore */ }
      stream?.getTracks().forEach((t) => t.stop());
    }
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { msg.textContent = 'Kamera nicht verfügbar – bitte Nummer manuell eingeben.'; return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      } catch {
        msg.textContent = 'Kein Kamerazugriff (Berechtigung verweigert?) – bitte Nummer manuell eingeben.'; return;
      }
      if (stopped) return stop();
      video.srcObject = stream;
      await video.play().catch(() => {});
      if ('BarcodeDetector' in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats?.() || FORMATS;
          const det = new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
          const tick = async () => {
            if (stopped) return;
            try {
              const codes = video.readyState >= 2 ? await det.detect(video) : [];
              if (codes[0]?.rawValue) return finish(codes[0].rawValue);
            } catch { /* weiter */ }
            raf = requestAnimationFrame(() => setTimeout(tick, 120));
          };
          return tick();
        } catch { /* Fallback auf ZXing */ }
      }
      try {
        const ZX = await loadZxing();
        if (stopped) return;
        const hints = new Map();
        hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.EAN_13, ZX.BarcodeFormat.EAN_8, ZX.BarcodeFormat.UPC_A, ZX.BarcodeFormat.UPC_E]);
        zxReader = new ZX.BrowserMultiFormatReader(hints, 300);
        zxReader.decodeFromStream(stream, video, (res) => { if (res && !stopped) finish(res.getText()); });
      } catch (e) {
        msg.textContent = `${e.message} – bitte Nummer manuell eingeben.`;
      }
    })();
  });
}
