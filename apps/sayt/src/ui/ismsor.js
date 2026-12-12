// Q7 (12.12): Telegramda familiya yo'q (ism bitta so'z) — bir marta «Ism Familiya» so'raladi. Tasdiqlangani hamma joyga yoziladi (web.fio).
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { tugma } from './komponent.js';
import { ikon } from './ikon.js';

const K = 'dy_ism_sor';

export function ismSora() {
  if (!S.ism1 || sessionStorage.getItem(K)) return;
  sessionStorage.setItem(K, '1');
  const inp = h('input.kiritma', { id: 'ism-sor', name: 'fio', maxlength: 60, autocomplete: 'name', required: true, placeholder: 'Masalan: Ali Valiyev', value: S.ism || '' });
  const xat = h('p.maydon-xato', { hidden: true, role: 'alert' });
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
          const r = await api('web.fio', { token: S.token, name: n });
          if (r.ok) {
            S.ism = r.name;
            S.ism1 = false;
            d.close();
            document.querySelectorAll('.avatar').forEach(a => (a.title = r.name));
            return;
          }
          xat.hidden = false;
          xat.textContent = r.err === 'name' ? 'Ism va familiyani to‘liq yozing' : r.err === 'once' ? 'Ism avval tasdiqlangan' : 'Saqlanmadi. Qayta urinib ko‘ring';
          if (r.err === 'once') setTimeout(() => d.close(), 1200);
        },
      },
      h('div.coin-varaq__bosh', h('div', h('span.kichik', 'Bir marta'), h('strong.h3#ism-sor-nom', 'Ism va familiyangiz')), h('button.ibtn', { type: 'button', 'aria-label': 'Keyinroq', onclick: () => d.close() }, ikon('yop'))),
      h('label.maydon', { for: 'ism-sor' }, h('span', 'Reyting, guruh va sertifikatlarda shunday ko‘rinadi'), inp),
      xat,
      tugma('Saqlash', { type: 'submit', keng: true }),
    ),
  );
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
