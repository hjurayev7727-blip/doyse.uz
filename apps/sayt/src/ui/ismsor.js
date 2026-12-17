// Q7 (12.12) → 17.12 (Sultan, kirish 6–7-karta): Telegram nik emas, haqiqiy «Ism Familiya». Tasdiqlanmagan bo'lsa HAMMADAN bir marta,
// majburiy (yopib bo'lmaydi), Telegram ismi oldindan yozilgan. Tasdiqlangani hamma joyga yoziladi (web.fio) va boshqa so'ralmaydi.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { tugma } from './komponent.js';

export function ismSora() {
  if (!S.ism1 || !S.token || document.getElementById('ism-sor')) return;
  const inp = h('input.kiritma', { id: 'ism-sor', name: 'fio', maxlength: 60, autocomplete: 'name', required: true, placeholder: 'Masalan: Ali Valiyev', value: S.ism || '' });
  const xat = h('p.maydon-xato', { hidden: true, role: 'alert' });
  const saqla = tugma('Saqlash', { type: 'submit', keng: true });
  const d = h(
    'dialog.coin-varaq',
    { 'aria-labelledby': 'ism-sor-nom' },
    h(
      'form',
      {
        method: 'dialog',
        onsubmit: async e => {
          e.preventDefault();
          const n = inp.value.trim().replace(/\s+/g, ' ');
          if (n.split(' ').length < 2) return ((xat.hidden = false), (xat.textContent = 'Ism va familiyani yozing'), inp.focus());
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
      h('div.coin-varaq__bosh', h('div', h('span.kichik', 'Bir marta'), h('strong.h3#ism-sor-nom', 'Ism va familiyangiz'))),
      h('label.maydon', { for: 'ism-sor' }, h('span', 'Telegram nik emas — haqiqiy ism va familiya. Reyting, guruh va sertifikatlarda shunday ko‘rinadi'), inp),
      xat,
      saqla,
    ),
  );
  d.addEventListener('cancel', e => e.preventDefault()); // majburiy: Esc/orqaga bilan yopilmaydi
  d.addEventListener('close', () => (S.ism1 && S.token ? d.showModal() : d.remove()));
  document.body.append(d);
  d.showModal();
}
