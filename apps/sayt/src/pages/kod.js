// Kod bilan kirish (F14, L5): bitta maydon — 6 raqam = jonli o'yin xonasi, 5 belgi = seminar. Tur o'zi aniqlanadi.
// K21 + 11.12 qarori: jonli o'yinga ham faqat kirgan foydalanuvchi qo'shiladi.
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, xabarnoma } from '../ui/komponent.js';
import { api } from '../core/api.js';
import { ikon } from '../ui/ikon.js';

export function kodTur(v) {
  const c = String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (/^\d{6}$/.test(c)) return { tur: 'jonli', kod: c };
  if (c.length === 5) return { tur: 'seminar', kod: c };
  return { tur: null, kod: c };
}

export function kodManzil({ tur, kod }) {
  return tur === 'jonli' ? '/jonli/' + kod : '/seminar/' + kod;
}

export function kodForma({ ixcham = false, qiymat = '' } = {}) {
  const inp = h('input.kiritma', {
    class: ixcham ? '' : 'kiritma--katta',
    name: 'kod',
    inputmode: 'text',
    maxlength: 6,
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    placeholder: ixcham ? 'Kodni yozing' : '······',
    'aria-label': "Seminar yoki jonli o'yin kodi",
    value: qiymat,
    oninput: () => jonli(),
  });
  // jonli tekshiruv (real-time input feedback): yozayotganda turi va qolgan belgilar ko'rinadi
  const izoh = h('p.kiritma-izoh', { 'aria-live': 'polite' });
  const xatoEl = h('p.maydon-xato', { role: 'alert', hidden: true });
  const jonli = () => {
    xatoEl.hidden = true;
    const v = inp.value.replace(/\s/g, '');
    const k = kodTur(v);
    const holat = k.tur ? 'ok' : '';
    inp.dataset.holat = holat;
    izoh.dataset.holat = holat;
    izoh.textContent = !v ? '' : k.tur === 'jonli' ? "Jonli o'yin kodi ✓" : k.tur ? 'Seminar kodi ✓' : '';
  };
  return h(
    'form.kod-forma',
    {
      class: ixcham ? 'kod-forma--ixcham' : '',
      // P8 (12.12): noto'g'ri kod — xato shu maydon ostida (alohida sahifa emas); kod serverda oldindan tekshiriladi
      onsubmit: async e => {
        e.preventDefault();
        const xatoKor = m => {
          inp.dataset.holat = 'xato';
          xatoEl.textContent = m;
          xatoEl.hidden = false;
          inp.focus();
        };
        const k = kodTur(inp.value);
        if (!k.tur) return xatoKor(/^\d+$/.test(k.kod) ? "Jonli o'yin kodi 6 ta raqamdan iborat." : 'Seminar kodi 5 ta belgidan iborat.');
        const btn = e.currentTarget.querySelector('button[type=submit]');
        btn.disabled = true;
        const r = await (k.tur === 'jonli' ? api('live.state', { code: k.kod }) : api('room', { room: k.kod })).catch(() => ({}));
        btn.disabled = false;
        if (r.err === 'code' || r.err === 'room' || r.err === 'yoq') return xatoKor(k.tur === 'jonli' ? "Bunday jonli o'yin topilmadi yoki tugagan. Kodni tekshiring." : 'Seminar topilmadi yoki tugagan. Kodni tekshiring.');
        if (r.err === 'slow') return xatoKor("Juda ko'p urinish. Bir daqiqadan keyin qayta yozing.");
        const url = kodManzil(k);
        if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent(url));
        if (url.startsWith('/r/')) location.assign(url); // seminar sahifasi — alohida (eski r.html, K10)
        else bor(url);
      },
    },
    inp,
    h('button.btn.btn--sariq', { type: 'submit', class: ixcham ? 'btn--kichik' : '' }, 'Kirish'),
    ixcham ? null : izoh,
    xatoEl,
  );
}

export default function kod({ query }) {
  return {
    title: 'Kod bilan kirish',
    node: h(
      'div.sahifa.kod-sahifa',
      sarlavha({
        yol: [{ nom: 'Kod bilan kirish' }],
        nom: 'Kod bilan kirish',
        izoh: "Ustoz doskada ko'rsatgan kodni yozing.",
      }),
      h('div.karta.kod-karta', kodForma({ qiymat: query.get('k') || '' }), qrTugma()),
      !kirganmi() && h('p.kichik', "Eslatma: darsga qo'shilish uchun avval hisobingizga kirasiz — natijangiz profilingizga yoziladi."),
    ),
  };
}

// L6: telefonda QR kamera tugmasi (kamera API bo'lsa)
function qrTugma() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) return null;
  return h(
    'button.btn.btn--oq.btn--keng',
    {
      type: 'button',
      onclick: async e => {
        const btn = e.currentTarget;
        const video = h('video.qr-video', { playsinline: true, muted: true });
        btn.replaceWith(video);
        try {
          const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = s;
          await video.play();
          const det = new window.BarcodeDetector({ formats: ['qr_code'] });
          const tick = async () => {
            if (!video.isConnected) return s.getTracks().forEach(t => t.stop());
            const [k] = await det.detect(video).catch(() => []);
            if (k?.rawValue) {
              s.getTracks().forEach(t => t.stop());
              const m = /(?:\/r\/|\/live\/|\/jonli\/|[?&]k=)([A-Z0-9]{5,6})/i.exec(k.rawValue) || /^([A-Z0-9]{5,6})$/i.exec(k.rawValue);
              if (m) return bor('/kod?k=' + m[1].toUpperCase());
              if (/^https:\/\/(www\.)?doyse\.uz\//.test(k.rawValue)) return location.assign(k.rawValue);
              xabarnoma('Bu QR kod Doyse darsiga tegishli emas.', 'xato');
              return;
            }
            requestAnimationFrame(tick);
          };
          tick();
        } catch {
          xabarnoma("Kameraga ruxsat berilmadi. Kodni qo'lda yozing.", 'xato');
          video.remove();
        }
      },
    },
    ikon('qr', { o: 18 }),
    h('span', 'QR kodni skanerlash'),
  );
}

/** P72 (12.12): header «Kod» va Dars'dagi kod maydoni — bitta oyna (pastdan chiqadi). */
export function kodOyna() {
  document.querySelector('dialog.kod-oyna')?.remove();
  const d = h(
    'dialog.kod-oyna',
    { 'aria-label': 'Kod bilan kirish' },
    h('div.kod-oyna__bosh', h('strong.h3', 'Kod bilan kirish'), h('button.imt-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 20 }))),
    h('p.kichik', 'Ustoz doskada ko‘rsatgan kodni yozing.'),
    kodForma(),
    qrTugma(),
  );
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => e.target === d && d.close());
  document.body.append(d);
  d.showModal();
  setTimeout(() => d.querySelector('input')?.focus(), 50);
}

/** Dars bo'limidagi maydon ko'rinishidagi tugma — bosilsa o'sha oyna. */
export const kodTugma = () =>
  h('button.kiritma.kod-tugma', { type: 'button', onclick: kodOyna }, ikon('qr', { o: 18 }), h('span', 'Kodni yozing'));
