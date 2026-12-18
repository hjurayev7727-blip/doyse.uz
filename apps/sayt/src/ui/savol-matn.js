// 18.12 (Sultan: «kreativroq, lekin o'qish va belgilashga qiynalmaydigan, Studiodek»): test savoli matni.
// Savol, raqamlangan fikrlar (1) … / a) …) va manba qatori alohida bloklarga ajratiladi:
// fikrlar — chap chiziqli kartada, har biri o'z raqam belgisi bilan; manba — savol ostida kichik qator.
import { h } from '../core/dom.js';
import { manbaAjrat } from '../core/manba.js';
import { ikon } from './ikon.js';

const BAND = /^\s*(\d{1,2}|[a-e]|I{1,3}|IV|V)\)\s+/;

/** Matnni bo'laklarga ajratadi: { savol, fikrlar: [{ b: '1', t: '…' }], manba }. */
export function savolBolak(matn) {
  const [asosiy, manba] = manbaAjrat(String(matn || ''));
  const qatorlar = String(asosiy).split('\n');
  const savol = [],
    fikrlar = [];
  for (const q of qatorlar) {
    const m = BAND.exec(q);
    if (m) fikrlar.push({ b: m[1], t: q.slice(m[0].length).trim() });
    else if (fikrlar.length && q.trim()) fikrlar[fikrlar.length - 1].t += ' ' + q.trim();
    else savol.push(q);
  }
  // fikrlar faqat 2 tadan ko'p bo'lsa alohida ko'rsatiladi; aks holda matn o'zgarmaydi
  if (fikrlar.length < 2) return { savol: String(asosiy), fikrlar: [], manba };
  return { savol: savol.join('\n').trim(), fikrlar, manba };
}

/** Savol bloki: sarlavha, fikrlar ro'yxati, manba. */
export function savolMatn(matn) {
  const { savol, fikrlar, manba } = savolBolak(matn);
  return [
    h('p.imt-savol__matn', savol),
    fikrlar.length
      ? h(
          'ol.imt-fikrlar',
          { role: 'list' },
          fikrlar.map(f => h('li.imt-fikrlar__i', h('span.imt-fikrlar__b', { 'aria-hidden': 'true' }, f.b), h('span.imt-fikrlar__t', f.t))),
        )
      : null,
    manba ? h('p.imt-savol__manba', ikon('kitob', { o: 14 }), manba) : null,
  ];
}

/** Variantlar qisqa bo'lsa («1, 2, 4», «5 yil») telefonda 2×2 to'r — ekran uzun cho'zilmaydi. */
export const qisqaVariant = o => Array.isArray(o) && o.length >= 2 && o.length <= 4 && o.every(v => String(v).length <= 14);
