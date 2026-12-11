// Kod bilan kirish (F14, L5): bitta maydon — 6 raqam = jonli o'yin xonasi, 5 belgi = seminar. Tur o'zi aniqlanadi.
// K21 + 11.12 qarori: jonli o'yinga ham faqat kirgan foydalanuvchi qo'shiladi.
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, xabarnoma } from '../ui/komponent.js';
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
    placeholder: ixcham ? 'Masalan: 482913' : '······',
    'aria-label': "Seminar yoki jonli o'yin kodi",
    value: qiymat,
    oninput: () => jonli(),
  });
  // jonli tekshiruv (real-time input feedback): yozayotganda turi va qolgan belgilar ko'rinadi
  const izoh = h('p.kiritma-izoh', { 'aria-live': 'polite' });
  const jonli = () => {
    const v = inp.value.replace(/\s/g, '');
    const k = kodTur(v);
    const holat = k.tur ? 'ok' : '';
    inp.dataset.holat = holat;
    izoh.dataset.holat = holat;
    izoh.textContent = !v ? '' : k.tur === 'jonli' ? "✓ Jonli o'yin kodi" : k.tur ? '✓ Seminar kodi' : /^\d+$/.test(v) ? 'Jonli o‘yin: yana ' + Math.max(0, 6 - v.length) + ' ta raqam' : 'Seminar: 5 ta belgi';
  };
  return h(
    'form.kod-forma',
    {
      class: ixcham ? 'kod-forma--ixcham' : '',
      onsubmit: e => {
        e.preventDefault();
        const k = kodTur(inp.value);
        if (!k.tur) {
          xabarnoma("Kod noto'g'ri: 6 ta raqam (jonli o'yin) yoki 5 ta belgi (seminar) bo'lishi kerak.", 'xato');
          inp.focus();
          return;
        }
        const url = kodManzil(k);
        if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent(url));
        if (url.startsWith('/r/')) location.assign(url); // seminar sahifasi — alohida (eski r.html, K10)
        else bor(url);
      },
    },
    inp,
    h('button.btn.btn--sariq', { type: 'submit', class: ixcham ? 'btn--kichik' : '' }, 'Kirish'),
    ixcham ? null : izoh,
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
        izoh: "Ustoz doskada ko'rsatgan kodni yozing: 6 ta raqam — jonli o'yin, 5 ta belgi — seminar. Turi o'zi aniqlanadi.",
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
