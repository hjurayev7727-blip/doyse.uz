// A1/S1 (15.12, Sultan): «Bir gap yozing» — markazdagi bitta AI maydon (Claude Studio uslubi).
// Yozilgan gap /studiya/ai?q=… ga o'tadi: chapda suhbat, o'ngda jonli natija (S4). Mehmon avval kiradi.
import { h } from '../core/dom.js';
import { bor } from '../core/router.js';
import { kirganmi } from '../core/sessiya.js';
import { ikon } from './ikon.js';

export const MISOLLAR = [
  ['Test tuzish', 'imtihon', 'Jinoyat tarkibi bo‘yicha 10 ta qiyin test, 3-kurs uchun'],
  ['Kazus savollari', 'kazus', 'Mehnat huquqidan 6 ta kazus: holat va 4 variantli javob'],
  ['Millioner o‘yini', 'aqlli', 'Konstitutsiya bo‘yicha 12 ta savollik Millioner o‘yini'],
  ['Kartochkalar', 'kartochka', 'Fuqarolik huquqi atamalari bo‘yicha 8 ta savol'],
];

export const aiUrl = matn => '/studiya/ai?q=' + encodeURIComponent(matn);
const yubor = matn => {
  matn = matn.trim();
  if (matn.length < 6) return false;
  if (!kirganmi()) return location.assign('/kirish?qayt=' + encodeURIComponent(aiUrl(matn)));
  bor(aiUrl(matn));
  return true;
};

/** Katta yozish maydoni. {katta} — bosh sahifadagi; {misol} — ostidagi tez tugmalar. */
export function aiQuti({ katta = true, misol = true, qiymat = '', joy = 'Bir gap yozing: “Jinoyat tarkibi bo‘yicha 10 ta qiyin savol”' } = {}) {
  const t = h('textarea.aiq__matn', {
    rows: katta ? 2 : 1,
    placeholder: joy,
    'aria-label': 'Nima yaratamiz? Bir gap yozing',
    value: qiymat,
    enterkeyhint: 'send',
    oninput: e => ((e.target.style.height = 'auto'), (e.target.style.height = Math.min(e.target.scrollHeight, 220) + 'px')),
    onkeydown: e => {
      if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), yubor(t.value));
    },
  });
  const forma = h(
    'form.aiq',
    { class: katta ? 'aiq--katta' : '', onsubmit: e => (e.preventDefault(), yubor(t.value)) },
    t,
    h(
      'div.aiq__past',
      h('span.aiq__tur', ikon('studiya', { o: 16 }), 'Test, kazus yoki o‘yin'),
      h('span.aiq__tur', '3–15 savol'),
      h('button.aiq__yub', { type: 'submit', 'aria-label': 'Yaratish' }, '↑'),
    ),
  );
  const tez = misol
    ? h(
        'div.aiq-tez',
        { role: 'list', 'aria-label': 'Namunalar' },
        ...MISOLLAR.map(([nom, rasm, matn]) =>
          h('button.aiq-tez__b', { type: 'button', role: 'listitem', onclick: () => ((t.value = matn), t.focus(), t.dispatchEvent(new Event('input'))) }, h('img', { src: '/rasm/mashq/' + rasm + '.webp', alt: '', width: 22, height: 22, loading: 'lazy' }), nom),
        ),
        h('a.aiq-tez__b', { href: '/jonli/yangi' }, h('img', { src: '/rasm/oyin/court.webp', alt: '', width: 22, height: 22, loading: 'lazy' }), 'Jonli o‘yin'),
      )
    : null;
  return h('div.aiq-blok', forma, tez);
}
