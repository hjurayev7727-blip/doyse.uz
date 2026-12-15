// Yordam: AI ustoz (P18) + mutaxassisga yozish + ko'p so'raladigan savollar.
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { sarlavha, blok, tugma, kirishKerak, qator } from '../ui/komponent.js';

export default function yordam() {
  const tarix = [];
  const javob = h('div.ai-javob', { 'aria-live': 'polite' });
  const savol = h('textarea.kiritma', { rows: 3, placeholder: 'Savolingizni yozing: masalan, «Jinoyat tarkibi nima?»', 'aria-label': 'AI ustozga savol' });
  const yubor = async e => {
    e.preventDefault();
    const q = savol.value.trim();
    if (q.length < 3) return;
    javob.replaceChildren(h('p.kichik', 'AI ustoz javob yozmoqda…'));
    const r = await api('web.ai.ask', { token: S.token, q, h: tarix.slice(-8) });
    if (r.err) return javob.replaceChildren(h('p.xato-matn', r.err === 'limit' ? `Bugungi limit tugadi (${r.max || 10} ta savol). Ertaga yana so'rang yoki Premium oling.` : "Javob olinmadi. Qayta urinib ko'ring."));
    tarix.push({ r: 'u', t: q }, { r: 'a', t: r.answer || '' });
    savol.value = '';
    javob.replaceChildren(
      h('div.karta', ...String(r.answer || '').split(/\n{2,}/).map(x => h('p', x)), r.m && h('p.kichik', 'Manba: ' + r.m), r.left != null && h('p.kichik', `Bugun yana ${r.left} ta savol`)),
      r.next && tugma(r.next, { tur: 'oq', kichik: true, onclick: () => ((savol.value = r.next), savol.form.requestSubmit()) }),
    );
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
        h('div.ruyxat', qator({ url: 'https://t.me/doyse_uz_bot', nom: 'Telegram orqali yozish', ikonka: 'telegram' }), qator({ url: '/tariflar', nom: 'Tariflar haqida', ikonka: 'yulduz' }), qator({ url: '/maxfiylik', nom: 'Maxfiylik', ikonka: 'maqola' }), qator({ url: '/shartlar', nom: 'Foydalanish shartlari (oferta)', ikonka: 'maqola' }), qator({ url: 'https://t.me/huquq_juraev', nom: 'Telegram kanal', ikonka: 'telegram' })), // V5: telefonda footer o'rniga
      ),
    ),
  };
}
