// Fan ichidagi shaxsiy bo'limlar: Notes (konspekt) va Dosye. Eski logika o'zgarmaydi — oynada ochiladi (K10).
import { h } from '../core/dom.js';
import { blok, tugma } from '../ui/komponent.js';

export default function fanShaxsiy({ fan, bolim }) {
  const notes = bolim === 'notes';
  return blok(
    notes ? 'Notes' : 'Dosye',
    { id: 'fs' },
    h(
      'div.karta.qator-amal',
      h('p', notes ? `${fan.n} bo'yicha konspektlaringiz: yozing, belgilang, takrorlang.` : `${fan.n} bo'yicha dosyelar: kazuslar, hujjat namunalari va ishlar.`),
      tugma('Ochish', { href: `/oyna/${notes ? 'notes' : 'dosye'}/${fan.id}` }),
    ),
  );
}
