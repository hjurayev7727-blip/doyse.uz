// Kod bilan kirish (F14, L5): bitta maydon — 6 raqam = jonli o'yin xonasi, 5 belgi = seminar. Tur o'zi aniqlanadi.
// K21 + 11.12 qarori: jonli o'yinga ham faqat kirgan foydalanuvchi qo'shiladi.
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha } from '../ui/komponent.js';
import { api } from '../core/api.js';
import { ikon } from '../ui/ikon.js';
import { kodTur, qrTugma } from '../core/qr.js';
import { konfetti } from '../ui/maskot.js';
import { petKayfiyat } from '../ui/pet.js';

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
  // S13 (12.12): 6 ta alohida katak — yozganda keyingisiga o'tadi, o'chirganda orqaga, nusxa (paste) hammasiga tarqaladi
  let kataklar = null;
  if (!ixcham) {
    const yoz = () => {
      inp.value = kataklar.map(k => k.value).join('');
      jonli();
      if (/^\d{6}$/.test(inp.value)) forma.requestSubmit();
    };
    const tarqat = (v, dan = 0) => {
      const c = String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6 - dan);
      [...c].forEach((x, i) => (kataklar[dan + i].value = x));
      kataklar[Math.min(5, dan + c.length)].focus();
      yoz();
    };
    kataklar = Array.from({ length: 6 }, (_, i) =>
      h('input.kod-katak', {
        inputmode: 'numeric',
        maxlength: 1,
        autocomplete: i ? 'off' : 'one-time-code',
        'aria-label': i + 1 + '-belgi',
        oninput: e => {
          const v = e.target.value;
          if (v.length > 1) return tarqat(v, i);
          e.target.value = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (e.target.value && i < 5) kataklar[i + 1].focus();
          yoz();
        },
        onkeydown: e => {
          if (e.key === 'Backspace' && !e.target.value && i > 0) (kataklar[i - 1].focus(), (kataklar[i - 1].value = ''), yoz());
        },
        onpaste: e => (e.preventDefault(), tarqat(e.clipboardData.getData('text'), i)),
      }),
    );
    if (qiymat) setTimeout(() => tarqat(qiymat, 0));
    inp.hidden = true;
  }
  const forma = h(
    'form.kod-forma',
    {
      class: ixcham ? 'kod-forma--ixcham' : '',
      // P8 (12.12): noto'g'ri kod — xato shu maydon ostida (alohida sahifa emas); kod serverda oldindan tekshiriladi
      onsubmit: async e => {
        e.preventDefault();
        const xatoKor = m => {
          inp.dataset.holat = 'xato';
          // 18.12 (Sultan): xato kodda kataklar silkinadi
          const kk = forma.querySelector('.kod-kataklar') || inp;
          kk.classList.remove('silkin');
          void kk.offsetWidth;
          kk.classList.add('silkin');
          navigator.vibrate?.(60);
          xatoEl.textContent = m;
          xatoEl.hidden = false;
          (kataklar?.[0] || inp).focus();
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
        // 18.12 (Sultan): to'g'ri kod — konfetti va Doysecha quvonadi, ~0.7 s dan keyin darsga
        forma.dataset.holat = 'ok';
        konfetti(btn);
        petKayfiyat?.('quvonch', 2500);
        await new Promise(r => setTimeout(r, 700));
        if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent(url));
        if (url.startsWith('/r/')) location.assign(url); // seminar sahifasi — alohida (eski r.html, K10)
        else bor(url);
      },
    },
    inp,
    kataklar && h('div.kod-kataklar', kataklar),
    h('button.btn.btn--sariq', { type: 'submit', class: ixcham ? 'btn--kichik' : '' }, 'Kirish'),
    ixcham ? null : izoh,
    xatoEl,
  );
  /** Skaner o'qigan kod: maydonga yoziladi va o'zi yuboriladi. */
  forma.qoy = kod => {
    kataklar?.forEach((k, i) => (k.value = kod[i] || ''));
    inp.value = kod;
    jonli();
    forma.requestSubmit();
  };
  forma.fokus = () => (kataklar?.[0] || inp).focus();
  return forma;
}

export default function kod({ query }) {
  const forma = kodForma({ qiymat: query.get('k') || '' });
  return {
    title: 'Kod bilan kirish',
    node: h(
      'div.sahifa.kod-sahifa',
      sarlavha({
        yol: [{ nom: 'Kod bilan kirish' }],
        nom: 'Kod bilan kirish',
        izoh: "Ustoz doskada ko'rsatgan kodni yozing.",
      }),
      h('div.karta.kod-karta', forma, qrTugma(forma.qoy, forma.fokus)),
      !kirganmi() && h('p.kichik', "Eslatma: darsga qo'shilish uchun avval hisobingizga kirasiz — natijangiz profilingizga yoziladi."),
    ),
  };
}

/** P72 (12.12): header «Kod» va Dars'dagi kod maydoni — bitta oyna (pastdan chiqadi). */
export function kodOyna() {
  const forma = kodForma();
  document.querySelector('dialog.kod-oyna')?.remove();
  const d = h(
    'dialog.kod-oyna',
    { 'aria-label': 'Kod bilan kirish' },
    h('div.kod-oyna__bosh', h('strong.h3', 'Kod bilan kirish'), h('button.imt-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop', { o: 20 }))),
    h('p.kichik', 'Ustoz doskada ko‘rsatgan kodni yozing.'),
    forma,
    qrTugma(forma.qoy, forma.fokus),
  );
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => e.target === d && d.close());
  document.body.append(d);
  d.showModal();
  setTimeout(() => d.querySelector('input')?.focus(), 50);
}

/** 16.12 (Sultan): «Dars» tabidagi kod maydoni va QR yonma-yon; QR skaner faqat telefonda ko'rinadi (dars.css). */
export function kodIxcham() {
  const forma = kodForma({ ixcham: true });
  // 17.12 (Sultan 40A): QR belgisi kod maydoni ichida, o'ng chetda (telefonda; kompyuterda QR yo'q)
  const inp = forma.querySelector('.kiritma');
  const joy = h('span.kod-maydon');
  inp.replaceWith(joy);
  joy.append(inp, qrTugma(forma.qoy, forma.fokus));
  return [forma];
}
