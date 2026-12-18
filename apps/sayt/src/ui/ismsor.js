// Q7 (12.12) → 17.12 (Sultan, kirish 6–7-karta): Telegram nik emas, haqiqiy «Ism Familiya». Tasdiqlanmagan bo'lsa HAMMADAN bir marta,
// majburiy (yopib bo'lmaydi), Telegram ismi oldindan yozilgan. Tasdiqlangani hamma joyga yoziladi (web.fio) va boshqa so'ralmaydi.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { tugma } from './komponent.js';
import { maskot } from './maskot.js';
import './ismsor.css';

export function ismSora() {
  if (!S.ism1 || !S.token || document.getElementById('ism-sor')) return;
  // 17.12 (Sultan): pastdagi kichik varaq emas — to'liq ekran, markazda, katta; ism va familiya alohida maydonda.
  // Telegram nikidan faqat harfli so'zlar oldindan yoziladi (emoji/raqam tushmaydi)
  const sozlar = String(S.ism || '')
    .split(/\s+/)
    .filter(w => /^[\p{L}][\p{L}'ʻʼ‘’-]*$/u.test(w));
  const maydon = (id, nom, value, ph) => h('label.maydon.ism-ekran__m', { for: id }, h('span', nom), h('input.kiritma', { id, maxlength: 30, autocomplete: id === 'ism-sor' ? 'given-name' : 'family-name', required: true, placeholder: ph, value }));
  const mIsm = maydon('ism-sor', 'Ism', sozlar[0] || '', 'Masalan: Ali');
  const mFam = maydon('fam-sor', 'Familiya', sozlar[1] || '', 'Masalan: Valiyev');
  const inp = mIsm.querySelector('input');
  const fam = mFam.querySelector('input');
  const xat = h('p.maydon-xato', { hidden: true, role: 'alert' });
  const saqla = tugma('Saqlash', { type: 'submit', keng: true });
  const d = h(
    'dialog.ism-ekran',
    { 'aria-labelledby': 'ism-sor-nom' },
    h(
      'form',
      {
        class: 'ism-ekran__ichi',
        method: 'dialog',
        onsubmit: async e => {
          e.preventDefault();
          const n = (inp.value.trim() + ' ' + fam.value.trim()).replace(/\s+/g, ' ').trim();
          if (!inp.value.trim()) return ((xat.hidden = false), (xat.textContent = 'Ismingizni yozing'), inp.focus());
          if (!fam.value.trim()) return ((xat.hidden = false), (xat.textContent = 'Familiyangizni yozing'), fam.focus());
          saqla.disabled = true;
          const r = await api('web.fio', { token: S.token, name: n });
          if (r.ok) {
            S.ism = r.name;
            S.ism1 = false;
            d.close();
            document.querySelectorAll('.avatar').forEach(a => (a.title = r.name));
            return;
          }
          saqla.disabled = false;
          if (r.err === 'once') return ((S.ism1 = false), d.close());
          xat.hidden = false;
          xat.textContent = r.err === 'name' ? 'Ism va familiyani to‘liq yozing' : r.err === 'once' ? 'Ism avval tasdiqlangan' : 'Saqlanmadi. Qayta urinib ko‘ring';
        },
      },
      h('div.ism-ekran__maskot', maskot({ kay: 'salom', o: 96 })),
      h('h1.ism-ekran__nom#ism-sor-nom', 'Ismingiz va familiyangiz'),
      h('p.ism-ekran__izoh', 'Telegram nik emas — haqiqiy ism va familiya. Reyting, guruh va sertifikatlarda shunday ko‘rinadi. Bir marta so‘raladi.'),
      mIsm,
      mFam,
      xat,
      saqla,
    ),
  );
  d.addEventListener('cancel', e => e.preventDefault()); // majburiy: Esc/orqaga bilan yopilmaydi
  d.addEventListener('close', () => (S.ism1 && S.token ? d.showModal() : d.remove()));
  document.body.append(d);
  d.showModal();
}
