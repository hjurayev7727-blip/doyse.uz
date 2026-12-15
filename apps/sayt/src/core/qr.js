// Kod va QR (16.12): /kod, «Dars» tabi va «Kod» oynasi bitta mantiqdan foydalanadi.
// Skaner tartibi: Telegram telefon ilovasi → o'z skaneri; brauzerda BarcodeDetector; u yo'q bo'lsa (iPhone) — jsqr, faqat bosilganda yuklanadi.
import { h } from './dom.js';
import { telegramdami } from './tg.js';
import { ikon } from '../ui/ikon.js';

/** 6 raqam = jonli o'yin xonasi, 5 belgi = seminar. */
export function kodTur(v) {
  const c = String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (/^\d{6}$/.test(c)) return { tur: 'jonli', kod: c };
  if (c.length === 5) return { tur: 'seminar', kod: c };
  return { tur: null, kod: c };
}

/** QR matnidan kod: { tur, kod } yoki null. Havolaning o'zi hech qachon ochilmaydi — faqat Doyse manzilidan kod olinadi. */
export function qrKod(matn) {
  const t = String(matn || '').trim();
  let xom = '';
  if (/^[a-z0-9]{5,6}$/i.test(t)) xom = t;
  else {
    let u;
    try {
      u = new URL(t);
    } catch {
      return null;
    }
    if (!/^https?:$/.test(u.protocol)) return null;
    if (/^(?:[a-z0-9-]+\.)?doyse\.uz$/.test(u.hostname))
      xom = /^\/(?:(?:jonli|live)\/(\d{6})|(?:seminar|r)\/([a-z0-9]{5}))\/?$/i.exec(u.pathname)?.slice(1).find(Boolean) || (/^\/(?:kod|talaba|r|r\.html)\/?$/.test(u.pathname) && (u.searchParams.get('k') || u.searchParams.get('c') || u.searchParams.get('room'))) || '';
    else if (/^(?:t|telegram)\.me$/.test(u.hostname) && /^\/doyse_uz_bot(?:\/|$)/i.test(u.pathname)) xom = /^(?:r_|jonli__|seminar__)([a-z0-9]{5,6})$/i.exec(u.searchParams.get('startapp') || '')?.[1] || '';
  }
  const k = /^[a-z0-9]{5,6}$/i.test(xom) ? kodTur(xom) : null;
  return k?.tur ? k : null;
}

const BEGONA = 'Bu QR kodda dars kodi yo‘q.';
const YOQ = 'Bu brauzerda kamera ochilmadi. Kodni qo‘lda yozing.';

/** Bitta kadrdan QR matnini o'qiydigan funksiya. */
async function oquvchi() {
  try {
    if ((await window.BarcodeDetector?.getSupportedFormats())?.includes('qr_code')) {
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      return async v => (await det.detect(v).catch(() => []))[0]?.rawValue;
    }
  } catch {}
  const jsQR = (await import('jsqr')).default;
  const c = document.createElement('canvas');
  const x = c.getContext('2d', { willReadFrequently: true });
  return async v => {
    const m = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * m);
    c.height = Math.round(v.videoHeight * m);
    if (!c.width || !c.height) return null;
    x.drawImage(v, 0, 0, c.width, c.height);
    return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data;
  };
}

/** Skanerni ochadi. topildi(kod) — Doyse kodi o'qilganda; xato(matn) — kamera ochilmaganda. */
function skaner(topildi, xato) {
  const WA = telegramdami() ? window.Telegram?.WebApp : null;
  // Telegram'ning kompyuter va veb ilovalarida o'z skaneri yo'q — ular pastdagi kamera yo'lidan boradi
  if (WA?.showScanQrPopup && /^(android|ios)/.test(WA.platform || '') && WA.isVersionAtLeast?.('6.4')) {
    return WA.showScanQrPopup({ text: 'Doskadagi QR kodga tuting' }, matn => {
      const k = qrKod(matn);
      if (k) topildi(k.kod);
      else xato(BEGONA);
      return true; // oyna yopiladi
    });
  }
  if (!navigator.mediaDevices?.getUserMedia) return xato(YOQ);
  const video = h('video.qr-video', { playsinline: true, muted: true });
  video.muted = true;
  const izoh = h('p.kichik', { role: 'status' }, 'Doskadagi QR kodga tuting');
  let oqim = null;
  const toxta = () => oqim?.getTracks().forEach(t => t.stop());
  const tashqi = new AbortController();
  const d = h(
    'dialog.kod-oyna',
    { 'aria-label': 'QR skaner' },
    h('div.kod-oyna__bosh', h('strong.h3', 'QR skaner'), h('button.imt-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 20 }))),
    video,
    izoh,
  );
  d.addEventListener('close', () => (tashqi.abort(), toxta(), d.remove()));
  d.addEventListener('click', e => e.target === d && d.close());
  // ilova yashirilsa yoki «orqaga» bosilsa — kamera yoniq qolmasin
  document.addEventListener('visibilitychange', () => document.hidden && d.close(), { signal: tashqi.signal });
  addEventListener('popstate', () => d.close(), { signal: tashqi.signal });
  document.body.append(d);
  d.showModal();
  (async () => {
    try {
      oqim = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!d.open) return toxta(); // ruxsat so'ralayotganda yopilgan
      video.srcObject = oqim;
      await video.play();
      const oqi = await oquvchi();
      while (d.open) {
        const matn = await oqi(video);
        if (!d.open) return;
        const k = matn && qrKod(matn);
        if (k) return (d.close(), topildi(k.kod));
        if (matn) izoh.textContent = BEGONA;
        await new Promise(ok => setTimeout(ok, 150));
      }
    } catch (e) {
      if (!d.open) return;
      d.close();
      xato(e?.name === 'NotAllowedError' ? 'Kameraga ruxsat berilmadi. Kodni qo‘lda yozing.' : e?.name === 'NotFoundError' ? 'Kamera topilmadi. Kodni qo‘lda yozing.' : YOQ);
    }
  })();
}

/** «QR skaner» tugmasi; xato shu tugma ostida chiqadi. */
export function qrTugma(topildi, fokus) {
  const xatoEl = h('p.maydon-xato', { role: 'alert', hidden: true });
  const kor = m => ((xatoEl.textContent = m), (xatoEl.hidden = !m), m && fokus?.());
  return h('div.qr-skaner', h('button.btn.btn--oq.btn--keng', { type: 'button', onclick: () => (kor(''), skaner(topildi, kor)) }, ikon('qr', { o: 18 }), h('span', 'QR skanerlash')), xatoEl);
}
