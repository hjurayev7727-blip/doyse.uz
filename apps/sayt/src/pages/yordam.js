// Yordam: AI ustoz (P18) + mutaxassisga yozish + ko'p so'raladigan savollar.
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { sarlavha, blok, tugma, kirishKerak, qator } from '../ui/komponent.js';

export default function yordam() {
  const javob = h('div.ai-javob', { 'aria-live': 'polite' });
  const savol = h('textarea.kiritma', { rows: 3, placeholder: 'Savolingizni yozing: masalan, «Jinoyat tarkibi nima?»', 'aria-label': 'AI ustozga savol' });
  const yubor = async e => {
    e.preventDefault();
    const q = savol.value.trim();
    if (q.length < 3) return;
    javob.replaceChildren(h('p.kichik', 'AI ustoz javob yozmoqda…'));
    const r = await api('ai.explain', { token: S.token, q });
    javob.replaceChildren(r.err ? h('p.xato-matn', "Javob olinmadi. Qayta urinib ko'ring.") : h('div.karta', ...(String(r.text || r.answer || r.javob || '').split(/\n{2,}/).map(x => h('p', x)))));
  };
  return {
    title: 'Yordam',
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Yordam', izoh: "AI ustozdan so'rang yoki mutaxassisga yozing." }),
      blok('AI ustoz', { id: 'y-ai' }, kirganmi() ? h('form.karta', { onsubmit: yubor }, savol, tugma('Yuborish', { type: 'submit', ikonka: 'ai' }), javob) : kirishKerak('AI ustoz')),
      blok(
        'Mutaxassis',
        { id: 'y-mt' },
        h('div.ruyxat', qator({ url: 'https://t.me/doyse_uz_bot', nom: 'Telegram orqali yozish', ikonka: 'telegram' }), qator({ url: '/tariflar', nom: 'Tariflar haqida', ikonka: 'yulduz' }), qator({ url: '/maxfiylik', nom: 'Maxfiylik', ikonka: 'maqola' })),
      ),
    ),
  };
}
